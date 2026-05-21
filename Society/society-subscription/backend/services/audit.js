const pool = require("../config/db");

async function logAudit(action, entityType, options = {}) {
  const {
    entityId = null,
    summary = null,
    metadata = {},
    actor = null,
    client = null
  } = options;

  const runner = client || pool;
  await runner.query(
    `INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, summary, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      actor?.id || null,
      actor?.role || null,
      action,
      entityType,
      entityId === undefined || entityId === null ? null : String(entityId),
      summary,
      JSON.stringify(metadata || {})
    ]
  );
}

async function logPaymentEvent(eventType, options = {}) {
  const {
    flatId = null,
    paymentId = null,
    source = "SYSTEM",
    status = "INFO",
    transactionId = null,
    amount = null,
    payload = {},
    actor = null,
    client = null
  } = options;

  const runner = client || pool;
  await runner.query(
    `INSERT INTO payment_event_logs
      (flat_id, payment_id, source, event_type, status, transaction_id, amount, payload, created_by_user_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      flatId,
      paymentId,
      source,
      eventType,
      status,
      transactionId,
      amount,
      JSON.stringify(payload || {}),
      actor?.id || null
    ]
  );
}

module.exports = { logAudit, logPaymentEvent };
