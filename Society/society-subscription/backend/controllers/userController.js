const pool = require("../config/db");
const userQueries = require("../queries/userQueries");
const paymentQueries = require("../queries/paymentQueries");
const bcrypt = require("bcryptjs");

function currentBillingPeriod() {
  const now = new Date();
  return {
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear()
  };
}

function toNumber(value) {
  return Number(value || 0);
}

async function userDashboard(req, res) {
  const userId = req.user.id;
  const userRes = await pool.query(
    "SELECT id, name, email, role, phone, flat_id FROM users WHERE id = $1",
    [userId]
  );
  const user = userRes.rows[0];

  const flat = user?.flat_id
    ? (await pool.query(
      `SELECT f.id, f.flat_number, f.flat_type, f.owner_name, f.email, f.phone, f.society_id, s.name AS society_name, s.code AS society_code
       FROM flats f
       LEFT JOIN societies s ON s.id = f.society_id
       WHERE f.id = $1`,
      [user.flat_id]
    )).rows[0]
    : null;

  const pending = user?.flat_id
    ? await pool.query(
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount),0) AS total FROM monthly_records WHERE flat_id=$1 AND status='PENDING'",
      [user.flat_id]
    )
    : { rows: [{ count: "0", total: "0" }] };

  const paid = user?.flat_id
    ? await pool.query(
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount),0) AS total FROM monthly_records WHERE flat_id=$1 AND status='PAID'",
      [user.flat_id]
    )
    : { rows: [{ count: "0", total: "0" }] };

  const recentBills = user?.flat_id
    ? await pool.query(
      `SELECT mr.id, mr.month, mr.year, mr.amount, mr.status, mr.payment_mode, mr.payment_date,
              p.id AS payment_id, p.transaction_id, p.payment_mode AS payment_mode_paid, p.created_at AS payment_created_at
       FROM monthly_records mr
       LEFT JOIN payments p ON p.flat_id = mr.flat_id AND p.month = mr.month AND p.year = mr.year
       WHERE mr.flat_id=$1
       ORDER BY mr.year DESC, mr.month DESC
       LIMIT 6`,
      [user.flat_id]
    )
    : { rows: [] };

  const history = user?.flat_id ? await pool.query(paymentQueries.getPaymentsByFlat, [user.flat_id]) : { rows: [] };
  const { month: currentMonth, year: currentYear } = currentBillingPeriod();
  const currentBill = user?.flat_id
    ? await pool.query(
      `SELECT mr.id, mr.month, mr.year, mr.amount, mr.status, mr.payment_mode, mr.payment_date,
              p.id AS payment_id, p.transaction_id, p.payment_mode AS payment_mode_paid, p.created_at AS payment_created_at
       FROM monthly_records mr
       LEFT JOIN payments p ON p.flat_id = mr.flat_id AND p.month = mr.month AND p.year = mr.year
       WHERE mr.flat_id = $1 AND mr.month = $2 AND mr.year = $3
       LIMIT 1`,
      [user.flat_id, currentMonth, currentYear]
    )
    : { rows: [] };

  const extraData = user?.flat_id ? await Promise.all([
    pool.query(
      `SELECT
         fsa.id,
         fsa.starts_on,
         fsa.ends_on,
         fsa.move_reason,
         s.id AS society_id,
         s.name AS society_name,
         s.code AS society_code,
         s.address AS society_address,
         s.go_live_on
       FROM flat_society_assignments fsa
       JOIN societies s ON s.id = fsa.society_id
       WHERE fsa.flat_id = $1
       ORDER BY fsa.starts_on DESC, fsa.id DESC
       LIMIT 5`,
      [user.flat_id]
    ),
    pool.query(
      `SELECT
         fra.id,
         fra.assignment_type,
         fra.starts_on,
         fra.ends_on,
         fra.assignment_reason,
         u.id AS user_id,
         u.name,
         u.email,
         u.phone
       FROM flat_resident_assignments fra
       JOIN users u ON u.id = fra.user_id
       WHERE fra.flat_id = $1
       ORDER BY fra.starts_on DESC, fra.id DESC
       LIMIT 5`,
      [user.flat_id]
    ),
    pool.query(
      `SELECT
         foh.id,
         foh.owner_name,
         foh.owner_email,
         foh.owner_phone,
         foh.starts_on,
         foh.ends_on,
         foh.transfer_reason
       FROM flat_ownership_history foh
       WHERE foh.flat_id = $1
       ORDER BY foh.starts_on DESC, foh.id DESC
       LIMIT 5`,
      [user.flat_id]
    ),
    pool.query(
      `SELECT
         sp.id,
         sp.flat_type,
         sp.monthly_amount,
         sp.effective_from,
         sp.effective_to,
         spbv.version_no,
         spbv.breakdown,
         spbv.notification_snapshot,
         spbv.report_snapshot
       FROM subscription_plans sp
       LEFT JOIN subscription_plan_breakdown_versions spbv
         ON spbv.subscription_plan_id = sp.id
       WHERE sp.flat_type = $1
         AND sp.effective_from <= MAKE_DATE($2::int, $3::int, 1)
         AND (sp.effective_to IS NULL OR sp.effective_to >= MAKE_DATE($2::int, $3::int, 1))
       ORDER BY sp.effective_from DESC, spbv.version_no DESC
       LIMIT 1`,
      [flat.flat_type, currentYear, currentMonth]
    )
  ]) : [
    { rows: [] },
    { rows: [] },
    { rows: [] },
    { rows: [] }
  ];

  const [societyTimeline, residentTimeline, ownershipTimeline, activePlan] = extraData;
  const notifications = await pool.query(
    `SELECT
       n.id,
       n.title,
       n.message,
       n.audience_type,
       n.created_at
     FROM notifications n
     LEFT JOIN notification_recipients nr
       ON nr.notification_id = n.id
      AND nr.user_id = $1
     WHERE n.audience_type = 'all' OR nr.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT 5`,
    [userId]
  );
  const notificationTokenCount = await pool.query(
    "SELECT COUNT(*) AS count FROM notification_tokens WHERE user_id = $1",
    [userId]
  );

  const activePlanRow = activePlan.rows[0] || null;
  const planBreakdown = Array.isArray(activePlanRow?.breakdown) ? activePlanRow.breakdown : [];

  res.json({
    user,
    flat,
    pending: {
      count: toNumber(pending.rows[0].count),
      total: toNumber(pending.rows[0].total)
    },
    paid: {
      count: toNumber(paid.rows[0].count),
      total: toNumber(paid.rows[0].total)
    },
    currentMonth,
    currentYear,
    currentBill: currentBill.rows[0] ? {
      ...currentBill.rows[0],
      amount: toNumber(currentBill.rows[0].amount)
    } : null,
    recentBills: recentBills.rows.map((row) => ({
      ...row,
      amount: toNumber(row.amount)
    })),
    history: history.rows.map((row) => ({
      ...row,
      amount: toNumber(row.amount)
    })),
    societyTimeline: societyTimeline.rows,
    residentTimeline: residentTimeline.rows,
    ownershipTimeline: ownershipTimeline.rows,
    notifications: notifications.rows,
    notificationTokenCount: toNumber(notificationTokenCount.rows[0].count),
    activePlan: activePlanRow ? {
      id: activePlanRow.id,
      flat_type: activePlanRow.flat_type,
      monthly_amount: toNumber(activePlanRow.monthly_amount),
      effective_from: activePlanRow.effective_from,
      effective_to: activePlanRow.effective_to,
      version_no: toNumber(activePlanRow.version_no),
      breakdown: planBreakdown.map((item) => ({
        label: item.label,
        amount: toNumber(item.amount)
      })),
      notification_snapshot: activePlanRow.notification_snapshot || null,
      report_snapshot: activePlanRow.report_snapshot || null
    } : null
  });
}

async function subscriptionHistory(req, res) {
  const userId = req.user.id;
  const userRes = await pool.query(userQueries.findById, [userId]);
  const user = userRes.rows[0];
  if (!user?.flat_id) {
    return res.json([]);
  }

  const records = await pool.query(
    `SELECT mr.*, p.id AS payment_id, p.transaction_id, p.payment_mode AS payment_mode_paid, p.created_at AS payment_created_at
     FROM monthly_records mr
     LEFT JOIN payments p ON p.flat_id = mr.flat_id AND p.month = mr.month AND p.year = mr.year
     WHERE mr.flat_id=$1
     ORDER BY mr.year DESC, mr.month DESC`,
    [user.flat_id]
  );
  res.json(records.rows);
}

async function subscriptionDetail(req, res) {
  const userRes = await pool.query(userQueries.findById, [req.user.id]);
  const user = userRes.rows[0];
  if (!user?.flat_id) return res.status(400).json({ error: "Resident is not assigned to a flat" });

  const { year, month } = req.params;
  const result = await pool.query(
    `SELECT
       mr.*,
       f.flat_number,
       f.flat_type,
       f.owner_name,
       p.id AS payment_id,
       p.transaction_id,
       p.payment_mode AS payment_mode_paid,
       p.created_at AS payment_created_at
     FROM monthly_records mr
     JOIN flats f ON f.id = mr.flat_id
     LEFT JOIN payments p ON p.flat_id = mr.flat_id AND p.month = mr.month AND p.year = mr.year
     WHERE mr.flat_id = $1 AND mr.year = $2 AND mr.month = $3`,
    [user.flat_id, year, month]
  );

  const record = result.rows[0];
  if (!record) return res.status(404).json({ error: "Not found" });

  const breakdownVersionRes = await pool.query(
    `SELECT spbv.breakdown
     FROM subscription_plans sp
     JOIN subscription_plan_breakdown_versions spbv ON spbv.subscription_plan_id = sp.id
     WHERE sp.flat_type = $1
       AND sp.effective_from <= MAKE_DATE($2::int, $3::int, 1)
       AND (sp.effective_to IS NULL OR sp.effective_to >= MAKE_DATE($2::int, $3::int, 1))
     ORDER BY sp.effective_from DESC, spbv.version_no DESC
     LIMIT 1`,
    [record.flat_type, year, month]
  );

  const breakdown = Array.isArray(breakdownVersionRes.rows[0]?.breakdown) && breakdownVersionRes.rows[0].breakdown.length
    ? breakdownVersionRes.rows[0].breakdown.map((item) => ({
      label: item.label,
      amount: toNumber(item.amount)
    }))
    : [
      {
        label: `Monthly maintenance for ${record.flat_type || "flat"}`,
        amount: toNumber(record.amount)
      }
    ];

  res.json({
    summary: {
      month: toNumber(record.month),
      year: toNumber(record.year),
      flat_number: record.flat_number,
      flat_type: record.flat_type,
      owner_name: record.owner_name,
      status: record.status,
      amount: toNumber(record.amount),
      payment_mode: record.payment_mode_paid || record.payment_mode || null,
      payment_date: record.payment_created_at || record.payment_date || null,
      payment_id: record.payment_id || null,
      transaction_id: record.transaction_id || null
    },
    breakdown,
    totals: {
      subtotal: breakdown.reduce((sum, item) => sum + item.amount, 0),
      total: breakdown.reduce((sum, item) => sum + item.amount, 0)
    }
  });
}

async function paymentReceipt(req, res) {
  const userRes = await pool.query(userQueries.findById, [req.user.id]);
  const user = userRes.rows[0];
  if (!user?.flat_id) return res.status(400).json({ error: "Resident is not assigned to a flat" });

  const result = await pool.query(
    `SELECT
       p.*,
       f.flat_number,
       f.flat_type,
       u.name AS resident_name,
       u.email AS resident_email
     FROM payments p
     JOIN flats f ON f.id = p.flat_id
     LEFT JOIN users u ON u.flat_id = p.flat_id AND u.role = 'resident'
     WHERE p.id = $1 AND p.flat_id = $2`,
    [req.params.id, user.flat_id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(result.rows[0]);
}

async function accountStatement(req, res) {
  const userRes = await pool.query(userQueries.findById, [req.user.id]);
  const user = userRes.rows[0];
  if (!user?.flat_id) return res.status(400).json({ error: "Resident is not assigned to a flat" });

  const [payments, records] = await Promise.all([
    pool.query(
      `SELECT id, month, year, amount, payment_mode, transaction_id, created_at
       FROM payments
       WHERE flat_id = $1
       ORDER BY year DESC, month DESC, id DESC`,
      [user.flat_id]
    ),
    pool.query(
      `SELECT month, year, amount, status, payment_mode, payment_date
       FROM monthly_records
       WHERE flat_id = $1
       ORDER BY year DESC, month DESC`,
      [user.flat_id]
    )
  ]);

  const totalPaid = payments.rows.reduce((sum, row) => sum + toNumber(row.amount), 0);
  const totalPending = records.rows
    .filter((row) => row.status === "PENDING")
    .reduce((sum, row) => sum + toNumber(row.amount), 0);

  res.json({
    summary: {
      total_paid: totalPaid,
      total_pending: totalPending,
      payments_count: payments.rows.length,
      pending_cycles: records.rows.filter((row) => row.status === "PENDING").length
    },
    payments: payments.rows.map((row) => ({ ...row, amount: toNumber(row.amount) })),
    records: records.rows.map((row) => ({ ...row, amount: toNumber(row.amount) }))
  });
}

async function updateProfile(req, res) {
  const existing = await pool.query(userQueries.findById, [req.user.id]);
  const current = existing.rows[0];
  const { name, email, phone } = req.body;
  const result = await pool.query(userQueries.updateProfile, [
    name ?? current.name,
    email ?? current.email,
    phone ?? current.phone,
    req.user.id
  ]);
  res.json(result.rows[0]);
}

async function changePassword(req, res) {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: "Missing fields" });

  const userRes = await pool.query("SELECT * FROM users WHERE id = $1", [req.user.id]);
  const user = userRes.rows[0];
  const ok = await bcrypt.compare(current_password, user.password || "");
  if (!ok) return res.status(401).json({ error: "Invalid password" });

  const hash = await bcrypt.hash(new_password, 10);
  await pool.query("UPDATE users SET password=$1 WHERE id=$2", [hash, req.user.id]);
  res.json({ updated: true });
}

module.exports = { userDashboard, subscriptionHistory, subscriptionDetail, paymentReceipt, accountStatement, updateProfile, changePassword };
