const pool = require("../config/db");
const notificationQueries = require("../queries/notificationQueries");
const { sendToTokens } = require("../services/fcm");
const { sendEmails } = require("../services/email");
const { generateNotificationDraft: generateDraftWithAI } = require("../services/openai");
const { compareValues, paginateItems, parseListingParams } = require("../services/listing");

async function listNotifications(req, res) {
  const result = req.user?.role === "admin"
    ? await pool.query(notificationQueries.listAdminNotifications)
    : await pool.query(notificationQueries.listResidentNotifications, [req.user.id]);
  const { paginated, page, pageSize, q, sortBy, sortDir } = parseListingParams(req.query);

  if (!paginated || req.user?.role !== "admin") {
    return res.json(result.rows);
  }

  const audienceType = String(req.query.audienceType || "all").toLowerCase();
  const allowedSorts = new Set(["title", "created_at", "audience_type"]);
  const activeSort = allowedSorts.has(sortBy) ? sortBy : "created_at";
  const normalizedQuery = q.toLowerCase();

  const filtered = result.rows
    .filter((row) => {
      const matchesQuery = !normalizedQuery || [
        row.title,
        row.message,
        row.audience_type
      ].some((value) => String(value || "").toLowerCase().includes(normalizedQuery));

      const matchesAudience = audienceType === "all"
        ? true
        : audienceType === "all_residents"
          ? row.audience_type === "all"
        : row.audience_type === audienceType;

      return matchesQuery && matchesAudience;
    })
    .sort((left, right) => compareValues(left[activeSort], right[activeSort], sortDir));

  const payload = paginateItems(filtered, page, pageSize);
  return res.json({
    items: payload.items,
    pagination: payload.pagination
  });
}

async function createNotification(req, res) {
  const { title, message, audience_type, recipient_user_ids } = req.body;
  if (!title || !message) return res.status(400).json({ error: "Missing fields" });
  const audienceType = audience_type === "selected" ? "selected" : "all";
  const selectedUserIds = Array.isArray(recipient_user_ids)
    ? recipient_user_ids.map((id) => Number(id)).filter(Boolean)
    : [];

  if (audienceType === "selected" && selectedUserIds.length === 0) {
    return res.status(400).json({ error: "Select at least one resident" });
  }

  const client = await pool.connect();
  let notification;
  try {
    await client.query("BEGIN");
    const result = await client.query(notificationQueries.insertNotification, [title, message, audienceType]);
    notification = result.rows[0];

    if (audienceType === "selected") {
      const residentCheck = await client.query(
        "SELECT id FROM users WHERE role = 'resident' AND id = ANY($1::int[])",
        [selectedUserIds]
      );
      if (residentCheck.rows.length !== selectedUserIds.length) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "One or more selected users are invalid" });
      }

      for (const userId of selectedUserIds) {
        await client.query(notificationQueries.insertRecipients, [notification.id, userId]);
      }
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  const tokensRes = audienceType === "selected"
    ? await pool.query(
      "SELECT token FROM notification_tokens WHERE user_id = ANY($1::int[])",
      [selectedUserIds]
    )
    : await pool.query(
      "SELECT nt.token FROM notification_tokens nt JOIN users u ON u.id = nt.user_id WHERE u.role = 'resident'"
    );
  const tokens = tokensRes.rows.map((r) => r.token);
  const emailRes = audienceType === "selected"
    ? await pool.query(
      "SELECT id, email FROM users WHERE role = 'resident' AND id = ANY($1::int[]) AND email IS NOT NULL",
      [selectedUserIds]
    )
    : await pool.query(
      "SELECT id, email FROM users WHERE role = 'resident' AND email IS NOT NULL"
    );
  const pushResult = await sendToTokens(tokens, { title, message });
  const emailResult = await sendEmails(emailRes.rows, { title, message });
  res.status(201).json({
    notification,
    push: {
      success: pushResult.successCount,
      failure: pushResult.failureCount,
      skipped: Boolean(pushResult.skipped),
      error: pushResult.error || null
    },
    email: {
      success: emailResult.successCount,
      failure: emailResult.failureCount,
      skipped: Boolean(emailResult.skipped),
      error: emailResult.error || null
    }
  });
}

async function generateNotificationDraft(req, res) {
  const {
    prompt,
    tone,
    language,
    audience_type,
    recipient_user_ids
  } = req.body;

  const selectedUserIds = Array.isArray(recipient_user_ids)
    ? recipient_user_ids.map((id) => Number(id)).filter(Boolean)
    : [];

  try {
    const draft = await generateDraftWithAI({
      prompt,
      tone,
      language,
      audienceType: audience_type === "selected" ? "selected" : "all",
      selectedCount: selectedUserIds.length
    });

    res.json({ draft });
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Failed to generate AI draft"
    });
  }
}

async function saveNotificationToken(req, res) {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: "Missing token" });

  await pool.query(
    "INSERT INTO notification_tokens (user_id, token) VALUES ($1,$2) ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id",
    [req.user.id, token]
  );

  res.status(201).json({ saved: true });
}

module.exports = { listNotifications, createNotification, generateNotificationDraft, saveNotificationToken };
