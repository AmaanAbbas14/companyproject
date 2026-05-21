const pool = require("../config/db");
const reportQueries = require("../queries/reportQueries");
const {
  classifyResidentRequest,
  generateDashboardInsights,
  generatePaymentReminder,
  residentAssistantReply,
  summarizeReport,
  translateNotice
} = require("../services/openai");

function toNumber(value) {
  return Number(value || 0);
}

function monthKey(date = new Date()) {
  return {
    month: date.getUTCMonth() + 1,
    year: date.getUTCFullYear()
  };
}

async function generateAdminPaymentReminder(req, res) {
  const { monthly_record_id, tone, language } = req.body;
  if (!monthly_record_id) {
    return res.status(400).json({ error: "monthly_record_id is required" });
  }

  const result = await pool.query(
    `SELECT
       mr.id AS monthly_record_id,
       mr.month,
       mr.year,
       mr.amount,
       f.flat_number,
       u.name AS resident_name,
       COUNT(CASE WHEN open_bill.status = 'PENDING' THEN 1 END) OVER (PARTITION BY mr.flat_id) AS pending_cycles,
       COUNT(prev.id) AS repeat_late_cycles
     FROM monthly_records mr
     JOIN flats f ON f.id = mr.flat_id
     LEFT JOIN users u ON u.flat_id = mr.flat_id AND u.role = 'resident'
     LEFT JOIN monthly_records prev
       ON prev.flat_id = mr.flat_id
      AND prev.status = 'PENDING'
      AND (prev.year < mr.year OR (prev.year = mr.year AND prev.month < mr.month))
     LEFT JOIN monthly_records open_bill ON open_bill.flat_id = mr.flat_id
     WHERE mr.id = $1
     GROUP BY mr.id, f.flat_number, u.name`,
    [monthly_record_id]
  );

  const row = result.rows[0];
  if (!row) {
    return res.status(404).json({ error: "Monthly record not found" });
  }

  const reminder = await generatePaymentReminder({
    residentName: row.resident_name,
    flatNumber: row.flat_number,
    amount: toNumber(row.amount),
    month: toNumber(row.month),
    year: toNumber(row.year),
    pendingCycles: toNumber(row.pending_cycles),
    repeatLateCycles: toNumber(row.repeat_late_cycles),
    tone,
    language
  });

  res.json({ reminder });
}

async function translateAdminNotice(req, res) {
  const { title, message, target_language } = req.body;
  const translation = await translateNotice({
    title,
    message,
    targetLanguage: target_language
  });

  res.json({ translation });
}

async function generateReportSummary(req, res) {
  const month = Number(req.body.month || req.query.month);
  const year = Number(req.body.year || req.query.year);
  if (!month || !year) {
    return res.status(400).json({ error: "month and year are required" });
  }

  const [monthlyResult, pendingRes, yearlyResult, trendResult, comparison, blockResult] = await Promise.all([
    pool.query(reportQueries.monthlyReport, [month, year]),
    pool.query(
      "SELECT COUNT(*) AS pending_count, COALESCE(SUM(amount),0) AS pending_amount FROM monthly_records WHERE month=$1 AND year=$2 AND status='PENDING'",
      [month, year]
    ),
    pool.query(reportQueries.yearlyReport, [year]),
    pool.query(
      `WITH monthly AS (
         SELECT month, COALESCE(SUM(amount), 0) AS total_collected
         FROM payments
         WHERE year = $1
         GROUP BY month
       )
       SELECT
         gs.month,
         COALESCE(monthly.total_collected, 0) AS total_collected
       FROM generate_series(1, 12) AS gs(month)
       LEFT JOIN monthly ON monthly.month = gs.month
       ORDER BY gs.month`,
      [year]
    ),
    pool.query(
      `SELECT
         current_month.total_collected AS current_total,
         previous_month.total_collected AS previous_total
       FROM
         (SELECT COALESCE(SUM(amount), 0) AS total_collected FROM payments WHERE year = $1 AND month = EXTRACT(MONTH FROM CURRENT_DATE)) current_month,
         (SELECT COALESCE(SUM(amount), 0) AS total_collected FROM payments WHERE year = $1 AND month = GREATEST(EXTRACT(MONTH FROM CURRENT_DATE)::int - 1, 1)) previous_month`,
      [year]
    ),
    pool.query(
      `SELECT
         COALESCE(NULLIF(SPLIT_PART(f.flat_number, '-', 1), ''), f.flat_number, 'Unknown') AS block,
         COUNT(*) FILTER (WHERE mr.status = 'PENDING') AS pending_flats,
         COUNT(*) AS total_flats,
         COALESCE(SUM(mr.amount), 0) AS billed_amount,
         COALESCE(SUM(CASE WHEN mr.status = 'PAID' THEN mr.amount ELSE 0 END), 0) AS collected_amount
       FROM monthly_records mr
       JOIN flats f ON f.id = mr.flat_id
       WHERE mr.month = $1 AND mr.year = $2
       GROUP BY block
       ORDER BY block ASC`,
      [month, year]
    )
  ]);

  const monthly = monthlyResult.rows[0] || { month, year, total_collected: 0, payments_count: 0 };
  monthly.pending_count = toNumber(pendingRes.rows[0].pending_count);
  monthly.pending_amount = toNumber(pendingRes.rows[0].pending_amount);
  monthly.total_collected = toNumber(monthly.total_collected);
  monthly.payments_count = toNumber(monthly.payments_count);
  monthly.cash_total = toNumber(monthly.cash_total);
  monthly.upi_total = toNumber(monthly.upi_total);
  monthly.bank_total = toNumber(monthly.bank_total);
  monthly.online_total = toNumber(monthly.online_total);

  const summary = await summarizeReport({
    month,
    year,
    monthly,
    yearly: yearlyResult.rows.map((row) => ({
      month: toNumber(row.month),
      total_collected: toNumber(row.total_collected)
    })),
    trend: {
      comparison: {
        current_total: toNumber(comparison.rows[0]?.current_total),
        previous_total: toNumber(comparison.rows[0]?.previous_total)
      },
      monthly: trendResult.rows.map((row) => ({
        month: toNumber(row.month),
        total_collected: toNumber(row.total_collected)
      }))
    },
    blockAnalytics: blockResult.rows.map((row) => ({
      block: row.block,
      pending_flats: toNumber(row.pending_flats),
      total_flats: toNumber(row.total_flats),
      billed_amount: toNumber(row.billed_amount),
      collected_amount: toNumber(row.collected_amount)
    }))
  });

  res.json({ summary });
}

async function generateAdminDashboardInsights(req, res) {
  const { month: currentMonth, year: currentYear } = monthKey();
  const [
    totalFlats,
    totalCollected,
    pendingPayments,
    pendingAmount,
    currentMonthCollected,
    currentMonthPending,
    paymentModes,
    societyOverview,
    tableHealth,
    assignmentHealth
  ] = await Promise.all([
    pool.query("SELECT COUNT(*) FROM flats WHERE is_active = true"),
    pool.query("SELECT COALESCE(SUM(amount),0) AS total FROM payments"),
    pool.query("SELECT COUNT(*) FROM monthly_records WHERE status = 'PENDING'"),
    pool.query("SELECT COALESCE(SUM(amount),0) AS total FROM monthly_records WHERE status = 'PENDING'"),
    pool.query(
      "SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE month = $1 AND year = $2",
      [currentMonth, currentYear]
    ),
    pool.query(
      "SELECT COUNT(*) AS bills, COALESCE(SUM(amount),0) AS total FROM monthly_records WHERE month = $1 AND year = $2 AND status = 'PENDING'",
      [currentMonth, currentYear]
    ),
    pool.query(
      `SELECT payment_mode, COALESCE(SUM(amount),0) AS total
       FROM payments GROUP BY payment_mode ORDER BY total DESC`
    ),
    pool.query(
      `SELECT
         s.name,
         s.code,
         COALESCE((
           SELECT SUM(mr.amount)
           FROM monthly_records mr
           JOIN flats f ON f.id = mr.flat_id
           WHERE f.society_id = s.id
             AND mr.status = 'PENDING'
         ), 0) AS pending_amount,
         COALESCE((
           SELECT SUM(p.amount)
           FROM payments p
           JOIN flats f ON f.id = p.flat_id
           WHERE f.society_id = s.id
         ), 0) AS collected_amount
       FROM societies s
       ORDER BY pending_amount DESC, s.name ASC
       LIMIT 5`
    ),
    pool.query(
      `SELECT
         (SELECT COUNT(*) FROM societies) AS societies,
         (SELECT COUNT(*) FROM users) AS users,
         (SELECT COUNT(*) FROM users WHERE role = 'resident') AS residents,
         (SELECT COUNT(*) FROM notification_tokens) AS notification_tokens,
         (SELECT COUNT(*) FROM notifications) AS notifications`
    ),
    pool.query(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'resident' AND flat_id IS NULL) AS unassigned_residents,
         (SELECT COUNT(*) FROM flat_resident_assignments WHERE ends_on IS NULL) AS active_resident_assignments`
    )
  ]);

  const thisMonthCollected = toNumber(currentMonthCollected.rows[0].total);
  const thisMonthPendingAmount = toNumber(currentMonthPending.rows[0].total);
  const stats = {
    totalFlats: toNumber(totalFlats.rows[0].count),
    totalCollected: toNumber(totalCollected.rows[0].total),
    pendingPayments: toNumber(pendingPayments.rows[0].count),
    pendingAmount: toNumber(pendingAmount.rows[0].total),
    currentMonth,
    currentYear,
    thisMonthCollected,
    thisMonthPendingAmount,
    thisMonthBills: toNumber(currentMonthPending.rows[0].bills),
    paymentModes: paymentModes.rows.map((row) => ({
      payment_mode: row.payment_mode || "UNKNOWN",
      total: toNumber(row.total)
    })),
    societies: societyOverview.rows.map((row) => ({
      name: row.name,
      code: row.code,
      pending_amount: toNumber(row.pending_amount),
      collected_amount: toNumber(row.collected_amount)
    })),
    tableHealth: {
      societies: toNumber(tableHealth.rows[0].societies),
      users: toNumber(tableHealth.rows[0].users),
      residents: toNumber(tableHealth.rows[0].residents),
      notificationTokens: toNumber(tableHealth.rows[0].notification_tokens),
      notifications: toNumber(tableHealth.rows[0].notifications)
    },
    assignmentHealth: {
      unassignedResidents: toNumber(assignmentHealth.rows[0].unassigned_residents),
      activeResidentAssignments: toNumber(assignmentHealth.rows[0].active_resident_assignments)
    }
  };

  const insights = await generateDashboardInsights(stats);
  res.json({ insights });
}

async function classifyUserRequest(req, res) {
  const { subject, description } = req.body;
  const classification = await classifyResidentRequest({ subject, description });
  res.json({ classification });
}

async function residentChat(req, res) {
  const { question } = req.body;
  if (!question) {
    return res.status(400).json({ error: "question is required" });
  }

  const userId = req.user.id;
  const { month, year } = monthKey();
  const userRes = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.flat_id, f.flat_number, f.flat_type
     FROM users u
     LEFT JOIN flats f ON f.id = u.flat_id
     WHERE u.id = $1`,
    [userId]
  );
  const user = userRes.rows[0];
  const pending = user?.flat_id
    ? await pool.query(
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount),0) AS total FROM monthly_records WHERE flat_id=$1 AND status='PENDING'",
      [user.flat_id]
    )
    : { rows: [{ count: 0, total: 0 }] };
  const currentBill = user?.flat_id
    ? await pool.query(
      `SELECT month, year, amount, status, payment_mode, payment_date
       FROM monthly_records
       WHERE flat_id = $1 AND month = $2 AND year = $3
       LIMIT 1`,
      [user.flat_id, month, year]
    )
    : { rows: [] };
  const recentPayments = user?.flat_id
    ? await pool.query(
      `SELECT month, year, amount, payment_mode, created_at
       FROM payments
       WHERE flat_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [user.flat_id]
    )
    : { rows: [] };
  const notifications = await pool.query(
    `SELECT title, message, created_at
     FROM notifications n
     LEFT JOIN notification_recipients nr
       ON nr.notification_id = n.id
      AND nr.user_id = $1
     WHERE n.audience_type = 'all' OR nr.user_id = $1
     ORDER BY created_at DESC
     LIMIT 4`,
    [userId]
  );

  const reply = await residentAssistantReply({
    question,
    residentContext: {
      resident: user ? {
        name: user.name,
        email: user.email,
        flat_number: user.flat_number,
        flat_type: user.flat_type
      } : null,
      pending: {
        count: toNumber(pending.rows[0].count),
        total: toNumber(pending.rows[0].total)
      },
      current_bill: currentBill.rows[0]
        ? {
          month: toNumber(currentBill.rows[0].month),
          year: toNumber(currentBill.rows[0].year),
          amount: toNumber(currentBill.rows[0].amount),
          status: currentBill.rows[0].status,
          payment_mode: currentBill.rows[0].payment_mode || null
        }
        : null,
      recent_payments: recentPayments.rows.map((row) => ({
        month: toNumber(row.month),
        year: toNumber(row.year),
        amount: toNumber(row.amount),
        payment_mode: row.payment_mode,
        created_at: row.created_at
      })),
      latest_notifications: notifications.rows
    }
  });

  res.json({ reply });
}

module.exports = {
  classifyUserRequest,
  generateAdminDashboardInsights,
  generateAdminPaymentReminder,
  generateReportSummary,
  residentChat,
  translateAdminNotice
};
