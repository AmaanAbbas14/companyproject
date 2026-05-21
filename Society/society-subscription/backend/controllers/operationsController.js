const pool = require("../config/db");
const { logAudit } = require("../services/audit");

function toNumber(value) {
  return Number(value || 0);
}

async function listAuditLogs(req, res) {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const result = await pool.query(
    `SELECT al.*, u.name AS actor_name, u.email AS actor_email
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.actor_user_id
     ORDER BY al.created_at DESC, al.id DESC
     LIMIT $1`,
    [limit]
  );
  res.json(result.rows);
}

async function listResidentRequests(req, res) {
  const status = req.query.status;
  const type = req.query.type;
  const values = [];
  const where = [];

  if (status) {
    values.push(status);
    where.push(`rr.status = $${values.length}`);
  }
  if (type) {
    values.push(type);
    where.push(`rr.request_type = $${values.length}`);
  }

  const result = await pool.query(
    `SELECT rr.*, u.name, u.email, f.flat_number
     FROM resident_requests rr
     JOIN users u ON u.id = rr.user_id
     LEFT JOIN flats f ON f.id = rr.flat_id
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY rr.created_at DESC, rr.id DESC`,
    values
  );
  res.json(result.rows);
}

async function createResidentRequest(req, res) {
  const { request_type, subject, description, priority } = req.body;
  if (!request_type || !subject) {
    return res.status(400).json({ error: "request_type and subject are required" });
  }

  const userRes = await pool.query("SELECT id, flat_id FROM users WHERE id = $1", [req.user.id]);
  const user = userRes.rows[0];

  const result = await pool.query(
    `INSERT INTO resident_requests (user_id, flat_id, request_type, subject, description, priority)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      req.user.id,
      user?.flat_id || null,
      String(request_type).toUpperCase(),
      String(subject).trim(),
      description ? String(description).trim() : null,
      priority ? String(priority).toUpperCase() : "NORMAL"
    ]
  );

  await logAudit("resident.request.created", "resident_request", {
    actor: req.user,
    entityId: result.rows[0].id,
    summary: `Created ${result.rows[0].request_type} request`,
    metadata: { flat_id: user?.flat_id || null, priority: result.rows[0].priority }
  });

  res.status(201).json(result.rows[0]);
}

async function listMyResidentRequests(req, res) {
  const result = await pool.query(
    `SELECT *
     FROM resident_requests
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC`,
    [req.user.id]
  );
  res.json(result.rows);
}

async function updateResidentRequestStatus(req, res) {
  const { id } = req.params;
  const { status, admin_note } = req.body;
  if (!status) {
    return res.status(400).json({ error: "status is required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const before = await client.query("SELECT * FROM resident_requests WHERE id = $1", [id]);
    if (!before.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Request not found" });
    }

    const result = await client.query(
      `UPDATE resident_requests
       SET status = $1, admin_note = COALESCE($2, admin_note), updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [String(status).toUpperCase(), admin_note || null, id]
    );

    await logAudit("resident.request.updated", "resident_request", {
      actor: req.user,
      entityId: id,
      summary: `Updated resident request ${id} to ${result.rows[0].status}`,
      metadata: { from_status: before.rows[0].status, to_status: result.rows[0].status },
      client
    });

    await client.query("COMMIT");
    res.json(result.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function listDefaulters(req, res) {
  const result = await pool.query(
    `SELECT
       mr.id AS monthly_record_id,
       mr.flat_id,
       mr.month,
       mr.year,
       mr.amount,
       mr.status,
       f.flat_number,
       f.flat_type,
       u.name AS resident_name,
       u.email AS resident_email,
       COUNT(CASE WHEN mr.status = 'PENDING' THEN 1 END) OVER (PARTITION BY mr.flat_id) AS pending_cycles,
       COUNT(prev.id) AS repeat_late_cycles,
       COALESCE(
         JSON_AGG(
           JSON_BUILD_OBJECT(
             'id', rn.id,
             'note', rn.note,
             'recovery_status', rn.recovery_status,
             'next_follow_up_on', rn.next_follow_up_on,
             'created_at', rn.created_at
           )
           ORDER BY rn.created_at DESC
         ) FILTER (WHERE rn.id IS NOT NULL),
         '[]'::json
       ) AS recovery_notes
     FROM monthly_records mr
     JOIN flats f ON f.id = mr.flat_id
     LEFT JOIN users u ON u.flat_id = mr.flat_id AND u.role = 'resident'
     LEFT JOIN monthly_records prev
       ON prev.flat_id = mr.flat_id
      AND prev.status = 'PENDING'
      AND (prev.year < mr.year OR (prev.year = mr.year AND prev.month < mr.month))
     LEFT JOIN recovery_notes rn ON rn.monthly_record_id = mr.id
     WHERE mr.status = 'PENDING'
     GROUP BY mr.id, f.id, u.id
     ORDER BY mr.year DESC, mr.month DESC, f.flat_number ASC`
  );

  res.json(result.rows.map((row) => ({
    ...row,
    amount: toNumber(row.amount),
    pending_cycles: toNumber(row.pending_cycles),
    repeat_late_cycles: toNumber(row.repeat_late_cycles)
  })));
}

async function addRecoveryNote(req, res) {
  const { flat_id, monthly_record_id, note, next_follow_up_on, recovery_status } = req.body;
  if (!flat_id || !note) {
    return res.status(400).json({ error: "flat_id and note are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const inserted = await client.query(
      `INSERT INTO recovery_notes (flat_id, monthly_record_id, created_by_user_id, note, next_follow_up_on, recovery_status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        flat_id,
        monthly_record_id || null,
        req.user.id,
        String(note).trim(),
        next_follow_up_on || null,
        recovery_status || "FOLLOW_UP"
      ]
    );

    await logAudit("defaulter.note.created", "recovery_note", {
      actor: req.user,
      entityId: inserted.rows[0].id,
      summary: `Added recovery note for flat ${flat_id}`,
      metadata: { flat_id, monthly_record_id: monthly_record_id || null },
      client
    });

    await client.query("COMMIT");
    res.status(201).json(inserted.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function listPaymentEventLogs(req, res) {
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const result = await pool.query(
    `SELECT pel.*, f.flat_number, u.name AS actor_name
     FROM payment_event_logs pel
     LEFT JOIN flats f ON f.id = pel.flat_id
     LEFT JOIN users u ON u.id = pel.created_by_user_id
     ORDER BY pel.created_at DESC, pel.id DESC
     LIMIT $1`,
    [limit]
  );
  res.json(result.rows);
}

module.exports = {
  addRecoveryNote,
  createResidentRequest,
  listAuditLogs,
  listDefaulters,
  listMyResidentRequests,
  listPaymentEventLogs,
  listResidentRequests,
  updateResidentRequestStatus
};
