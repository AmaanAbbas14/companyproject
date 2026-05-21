const pool = require("../config/db");
const { sendEmails } = require("./email");
const { sendToTokens } = require("./fcm");
const { logAudit } = require("./audit");
const { renderTemplate } = require("./promptTemplates");

function getDueDay() {
  const configured = Number(process.env.REMINDER_DUE_DAY || 10);
  return Math.min(Math.max(configured, 1), 28);
}

function computeReminderDate(year, month, phase) {
  const dueDay = getDueDay();
  const dueDate = new Date(Date.UTC(Number(year), Number(month) - 1, dueDay, 9, 0, 0));
  if (phase === "BEFORE_DUE") {
    dueDate.setUTCDate(dueDate.getUTCDate() - 3);
  } else if (phase === "AFTER_DUE") {
    dueDate.setUTCDate(dueDate.getUTCDate() + 3);
  }
  return dueDate;
}

function buildReminderMessage(row, phase) {
  const monthLabel = `${String(row.month).padStart(2, "0")}/${row.year}`;
  const amount = `Rs. ${Number(row.amount || 0).toLocaleString("en-IN")}`;
  return renderTemplate("reminders", phase, {
    flat_number: row.flat_number,
    amount,
    month_label: monthLabel
  });
}

async function syncScheduledReminders(options = {}) {
  const client = options.client || pool;
  const channels = ["EMAIL", "PUSH", "WHATSAPP"];
  const phases = ["BEFORE_DUE", "ON_DUE", "AFTER_DUE"];

  const result = await client.query(
    `SELECT mr.id AS monthly_record_id, mr.flat_id, mr.month, mr.year, mr.amount
     FROM monthly_records mr
     WHERE mr.status = 'PENDING'`
  );

  let createdCount = 0;
  for (const row of result.rows) {
    for (const phase of phases) {
      const scheduledFor = computeReminderDate(row.year, row.month, phase);
      for (const channel of channels) {
        const insertResult = await client.query(
          `INSERT INTO scheduled_reminders
             (flat_id, monthly_record_id, channel, reminder_phase, scheduled_for, message)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (monthly_record_id, channel, reminder_phase) DO NOTHING
           RETURNING id`,
          [
            row.flat_id,
            row.monthly_record_id,
            channel,
            phase,
            scheduledFor.toISOString(),
            `${phase} reminder for ${String(row.month).padStart(2, "0")}/${row.year}`
          ]
        );
        if (insertResult.rows[0]) {
          createdCount += 1;
        }
      }
    }
  }

  return { createdCount, pendingBills: result.rows.length };
}

async function processDueReminders(limit = Number(process.env.REMINDER_BATCH_SIZE || 50)) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const due = await client.query(
      `WITH due_rows AS (
         SELECT id
         FROM scheduled_reminders
         WHERE status = 'PENDING'
           AND scheduled_for <= CURRENT_TIMESTAMP
         ORDER BY scheduled_for ASC, id ASC
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       SELECT
         sr.*,
         mr.month,
         mr.year,
         mr.amount,
         f.flat_number,
         u.id AS resident_user_id,
         u.email AS resident_email,
         u.name AS resident_name
       FROM due_rows dr
       JOIN scheduled_reminders sr ON sr.id = dr.id
       JOIN monthly_records mr ON mr.id = sr.monthly_record_id
       JOIN flats f ON f.id = sr.flat_id
       LEFT JOIN users u ON u.flat_id = sr.flat_id AND u.role = 'resident'
       ORDER BY sr.scheduled_for ASC, sr.id ASC`,
      [limit]
    );

    let sentCount = 0;
    let failedCount = 0;

    for (const row of due.rows) {
      const payload = buildReminderMessage(row, row.reminder_phase);
      let status = "SENT";
      let lastError = null;

      if (row.channel === "EMAIL") {
        const emailResult = await sendEmails(
          row.resident_email ? [{ id: row.resident_user_id, email: row.resident_email }] : [],
          payload
        );
        if (!emailResult.skipped && emailResult.failureCount === 0) {
          sentCount += 1;
        } else if (emailResult.skipped && row.resident_email) {
          status = "FAILED";
          lastError = "Email provider not configured";
          failedCount += 1;
        } else if (!row.resident_email) {
          status = "FAILED";
          lastError = "Resident email missing";
          failedCount += 1;
        } else {
          status = "FAILED";
          lastError = emailResult.error || "Email failed";
          failedCount += 1;
        }
      } else if (row.channel === "PUSH") {
        const tokens = await client.query("SELECT token FROM notification_tokens WHERE user_id = $1", [row.resident_user_id]);
        const pushResult = await sendToTokens(tokens.rows.map((item) => item.token), payload);
        if (!pushResult.skipped && pushResult.failureCount === 0) {
          sentCount += 1;
        } else if (pushResult.skipped && tokens.rows.length > 0) {
          status = "FAILED";
          lastError = "Push provider not configured";
          failedCount += 1;
        } else if (!tokens.rows.length) {
          status = "FAILED";
          lastError = "No push tokens registered";
          failedCount += 1;
        } else {
          status = "FAILED";
          lastError = pushResult.error || "Push delivery failed";
          failedCount += 1;
        }
      } else if (row.channel === "WHATSAPP") {
        status = "FAILED";
        lastError = "WhatsApp provider not configured";
        failedCount += 1;
      }

      await client.query(
        `UPDATE scheduled_reminders
         SET status = $1, last_error = $2
         WHERE id = $3`,
        [status, lastError, row.id]
      );

      if (row.resident_user_id) {
        const notificationResult = await client.query(
          `INSERT INTO notifications (title, message, audience_type)
           VALUES ($1, $2, 'selected')
           RETURNING id`,
          [payload.title, payload.message]
        );
        await client.query(
          "INSERT INTO notification_recipients (notification_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [notificationResult.rows[0].id, row.resident_user_id]
        );
      }
    }

    if (due.rows.length) {
      await logAudit("reminders.processed", "scheduled_reminder_batch", {
        entityId: `batch-${Date.now()}`,
        summary: `Processed ${due.rows.length} due reminders`,
        metadata: { sentCount, failedCount },
        client
      });
    }

    await client.query("COMMIT");
    return { processedCount: due.rows.length, sentCount, failedCount };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  buildReminderMessage,
  computeReminderDate,
  processDueReminders,
  syncScheduledReminders
};
