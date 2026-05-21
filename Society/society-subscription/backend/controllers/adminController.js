const pool = require("../config/db");
const userQueries = require("../queries/userQueries");
const bcrypt = require("bcryptjs");

function monthKey(date = new Date()) {
  return {
    month: date.getUTCMonth() + 1,
    year: date.getUTCFullYear()
  };
}

function toNumber(value) {
  return Number(value || 0);
}

async function dashboardStats(req, res) {
  const { month: currentMonth, year: currentYear } = monthKey();
  const [
    totalFlats,
    totalCollected,
    pendingPayments,
    pendingAmount,
    pendingList,
    recentPayments,
    currentMonthCollected,
    currentMonthPending,
    paymentModes,
    monthlyTrend,
    societyOverview,
    tableHealth,
    assignmentHealth,
    ownershipChanges,
    societyMoves,
    planSnapshots,
    latestNotifications
  ] = await Promise.all([
    pool.query("SELECT COUNT(*) FROM flats WHERE is_active = true"),
    pool.query("SELECT COALESCE(SUM(amount),0) AS total FROM payments"),
    pool.query("SELECT COUNT(*) FROM monthly_records WHERE status = 'PENDING'"),
    pool.query("SELECT COALESCE(SUM(amount),0) AS total FROM monthly_records WHERE status = 'PENDING'"),
    pool.query(
      `SELECT mr.id, mr.month, mr.year, mr.amount, mr.status, f.flat_number, f.owner_name
       FROM monthly_records mr
       JOIN flats f ON f.id = mr.flat_id
       WHERE mr.status = 'PENDING'
       ORDER BY mr.year DESC, mr.month DESC
       LIMIT 10`
    ),
    pool.query(
      `SELECT p.id, p.month, p.year, p.amount, p.payment_mode, p.transaction_id, p.created_at, f.flat_number
       FROM payments p
       JOIN flats f ON f.id = p.flat_id
       ORDER BY p.created_at DESC
       LIMIT 10`
    ),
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
       FROM payments
       GROUP BY payment_mode
       ORDER BY total DESC, payment_mode ASC`
    ),
    pool.query(
      `WITH month_series AS (
         SELECT generate_series(
           DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
           DATE_TRUNC('month', CURRENT_DATE),
           INTERVAL '1 month'
         )::date AS month_start
       )
       SELECT
         EXTRACT(MONTH FROM ms.month_start)::int AS month,
         EXTRACT(YEAR FROM ms.month_start)::int AS year,
         TO_CHAR(ms.month_start, 'Mon YYYY') AS label,
         COALESCE(SUM(p.amount), 0) AS total_collected
       FROM month_series ms
       LEFT JOIN payments p
         ON p.year = EXTRACT(YEAR FROM ms.month_start)::int
        AND p.month = EXTRACT(MONTH FROM ms.month_start)::int
       GROUP BY ms.month_start
       ORDER BY ms.month_start`
    ),
    pool.query(
      `SELECT
         s.id,
         s.name,
         s.code,
         s.created_on,
         COALESCE((
           SELECT COUNT(*)
           FROM flats f
           WHERE f.society_id = s.id
             AND f.deleted_at IS NULL
         ), 0) AS flat_count,
         COALESCE((
           SELECT COUNT(*)
           FROM users u
           JOIN flats f ON f.id = u.flat_id
           WHERE f.society_id = s.id
             AND u.role = 'resident'
         ), 0) AS resident_count,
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
       ORDER BY pending_amount DESC, flat_count DESC, s.name ASC`
    ),
    pool.query(
      `SELECT
         (SELECT COUNT(*) FROM societies) AS societies,
         (SELECT COUNT(*) FROM users) AS users,
         (SELECT COUNT(*) FROM users WHERE role = 'resident') AS residents,
         (SELECT COUNT(*) FROM notification_tokens) AS notification_tokens,
         (SELECT COUNT(*) FROM notifications) AS notifications,
         (SELECT COUNT(*) FROM notification_recipients) AS targeted_recipients,
         (SELECT COUNT(*) FROM subscription_plans) AS subscription_plans,
         (SELECT COUNT(*) FROM subscription_plan_breakdown_versions) AS plan_versions,
         (SELECT COUNT(*) FROM flat_society_assignments) AS society_assignments,
         (SELECT COUNT(*) FROM flat_ownership_history) AS ownership_rows,
         (SELECT COUNT(*) FROM flat_resident_assignments) AS resident_assignments`
    ),
    pool.query(
      `SELECT
         (SELECT COUNT(*) FROM flat_society_assignments WHERE ends_on IS NULL) AS active_society_assignments,
         (SELECT COUNT(*) FROM flat_ownership_history WHERE ends_on IS NULL) AS active_ownerships,
         (SELECT COUNT(*) FROM flat_resident_assignments WHERE ends_on IS NULL) AS active_resident_assignments,
         (SELECT COUNT(*) FROM users WHERE role = 'resident' AND flat_id IS NOT NULL) AS residents_with_flats,
         (SELECT COUNT(*) FROM users WHERE role = 'resident' AND flat_id IS NULL) AS unassigned_residents`
    ),
    pool.query(
      `SELECT
         foh.id,
         foh.flat_id,
         f.flat_number,
         foh.owner_name,
         foh.owner_email,
         foh.starts_on,
         foh.ends_on,
         foh.transfer_reason
       FROM flat_ownership_history foh
       JOIN flats f ON f.id = foh.flat_id
       ORDER BY foh.starts_on DESC, foh.id DESC
       LIMIT 8`
    ),
    pool.query(
      `SELECT
         fsa.id,
         f.flat_number,
         s.name AS society_name,
         fsa.starts_on,
         fsa.ends_on,
         fsa.move_reason
       FROM flat_society_assignments fsa
       JOIN flats f ON f.id = fsa.flat_id
       JOIN societies s ON s.id = fsa.society_id
       ORDER BY fsa.starts_on DESC, fsa.id DESC
       LIMIT 8`
    ),
    pool.query(
      `SELECT
         sp.id,
         sp.flat_type,
         sp.monthly_amount,
         sp.effective_from,
         sp.effective_to,
         COALESCE(MAX(spbv.version_no), 0) AS latest_version,
         COALESCE((
           SELECT jsonb_array_length(version_row.breakdown)
           FROM subscription_plan_breakdown_versions version_row
           WHERE version_row.subscription_plan_id = sp.id
           ORDER BY version_row.version_no DESC
           LIMIT 1
         ), 0) AS latest_breakdown_items
       FROM subscription_plans sp
       LEFT JOIN subscription_plan_breakdown_versions spbv ON spbv.subscription_plan_id = sp.id
       GROUP BY sp.id
       ORDER BY sp.flat_type ASC, sp.effective_from DESC
       LIMIT 8`
    ),
    pool.query(
      `SELECT
         n.id,
         n.title,
         n.message,
         n.audience_type,
         n.created_at,
         COUNT(nr.user_id) AS targeted_users
       FROM notifications n
       LEFT JOIN notification_recipients nr ON nr.notification_id = n.id
       GROUP BY n.id
       ORDER BY n.created_at DESC
       LIMIT 6`
    )
  ]);

  const totalPendingAmount = toNumber(pendingAmount.rows[0].total);
  const thisMonthCollected = toNumber(currentMonthCollected.rows[0].total);
  const thisMonthPendingAmount = toNumber(currentMonthPending.rows[0].total);
  const thisMonthBills = toNumber(currentMonthPending.rows[0].bills);
  const thisMonthExpected = thisMonthCollected + thisMonthPendingAmount;
  const collectionRate = thisMonthExpected > 0
    ? Math.round((thisMonthCollected / thisMonthExpected) * 100)
    : 100;

  res.json({
    totalFlats: toNumber(totalFlats.rows[0].count),
    totalCollected: toNumber(totalCollected.rows[0].total),
    pendingPayments: toNumber(pendingPayments.rows[0].count),
    pendingAmount: totalPendingAmount,
    currentMonth,
    currentYear,
    thisMonthCollected,
    thisMonthPendingAmount,
    thisMonthBills,
    collectionRate,
    paymentModeBreakdown: paymentModes.rows.map((row) => ({
      payment_mode: row.payment_mode || "UNKNOWN",
      total: toNumber(row.total)
    })),
    monthlyTrend: monthlyTrend.rows.map((row) => ({
      month: toNumber(row.month),
      year: toNumber(row.year),
      label: row.label,
      total_collected: toNumber(row.total_collected)
    })),
    pendingList: pendingList.rows.map((row) => ({
      ...row,
      amount: toNumber(row.amount)
    })),
    recentPayments: recentPayments.rows.map((row) => ({
      ...row,
      amount: toNumber(row.amount)
    })),
    societyOverview: societyOverview.rows.map((row) => ({
      ...row,
      flat_count: toNumber(row.flat_count),
      resident_count: toNumber(row.resident_count),
      pending_amount: toNumber(row.pending_amount),
      collected_amount: toNumber(row.collected_amount)
    })),
    tableHealth: {
      societies: toNumber(tableHealth.rows[0].societies),
      users: toNumber(tableHealth.rows[0].users),
      residents: toNumber(tableHealth.rows[0].residents),
      notificationTokens: toNumber(tableHealth.rows[0].notification_tokens),
      notifications: toNumber(tableHealth.rows[0].notifications),
      targetedRecipients: toNumber(tableHealth.rows[0].targeted_recipients),
      subscriptionPlans: toNumber(tableHealth.rows[0].subscription_plans),
      planVersions: toNumber(tableHealth.rows[0].plan_versions),
      societyAssignments: toNumber(tableHealth.rows[0].society_assignments),
      ownershipRows: toNumber(tableHealth.rows[0].ownership_rows),
      residentAssignments: toNumber(tableHealth.rows[0].resident_assignments)
    },
    assignmentHealth: {
      activeSocietyAssignments: toNumber(assignmentHealth.rows[0].active_society_assignments),
      activeOwnerships: toNumber(assignmentHealth.rows[0].active_ownerships),
      activeResidentAssignments: toNumber(assignmentHealth.rows[0].active_resident_assignments),
      residentsWithFlats: toNumber(assignmentHealth.rows[0].residents_with_flats),
      unassignedResidents: toNumber(assignmentHealth.rows[0].unassigned_residents)
    },
    ownershipChanges: ownershipChanges.rows,
    societyMoves: societyMoves.rows,
    planSnapshots: planSnapshots.rows.map((row) => ({
      ...row,
      monthly_amount: toNumber(row.monthly_amount),
      latest_version: toNumber(row.latest_version),
      latest_breakdown_items: toNumber(row.latest_breakdown_items)
    })),
    latestNotifications: latestNotifications.rows.map((row) => ({
      ...row,
      targeted_users: toNumber(row.targeted_users)
    }))
  });
}

async function updateAdminProfile(req, res) {
  const existing = await pool.query("SELECT name, email, phone FROM users WHERE id = $1", [req.user.id]);
  const current = existing.rows[0];
  if (!current) return res.status(404).json({ error: "Admin not found" });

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
  if (!current_password || !new_password) return res.status(400).json({ error: "Current password and new password are required" });

  const userRes = await pool.query("SELECT * FROM users WHERE id = $1", [req.user.id]);
  const user = userRes.rows[0];
  const ok = await bcrypt.compare(current_password, user?.password || "");
  if (!ok) return res.status(401).json({ error: "Invalid current password" });

  const hash = await bcrypt.hash(new_password, 10);
  await pool.query("UPDATE users SET password=$1 WHERE id=$2", [hash, req.user.id]);
  res.json({ updated: true });
}

module.exports = { dashboardStats, updateAdminProfile, changePassword };
