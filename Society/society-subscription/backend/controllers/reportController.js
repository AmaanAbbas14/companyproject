const pool = require("../config/db");
const reportQueries = require("../queries/reportQueries");
const PDFDocument = require("pdfkit");

function sendCsv(res, filename, rows, headers) {
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
  res.write(headers.join(",") + "\n");
  for (const row of rows) {
    res.write(headers.map((h) => row[h]).join(",") + "\n");
  }
  res.end();
}

function sendPdf(res, title, rows, headers) {
  const doc = new PDFDocument();
  res.setHeader("Content-Type", "application/pdf");
  doc.pipe(res);
  doc.fontSize(16).text(title);
  doc.moveDown();
  doc.fontSize(10);
  doc.text(headers.join(" | "));
  doc.moveDown();
  rows.forEach((row) => {
    doc.text(headers.map((h) => row[h]).join(" | "));
  });
  doc.end();
}

async function monthlyReport(req, res) {
  const { month, year, format } = req.query;
  if (!month || !year) return res.status(400).json({ error: "month and year required" });
  const result = await pool.query(reportQueries.monthlyReport, [month, year]);
  const pendingRes = await pool.query(
    "SELECT COUNT(*) AS pending_count, COALESCE(SUM(amount),0) AS pending_amount FROM monthly_records WHERE month=$1 AND year=$2 AND status='PENDING'",
    [month, year]
  );
  const row = result.rows[0] || { month, year, total_collected: 0, payments_count: 0 };
  row.cash_total = row.cash_total || 0;
  row.upi_total = row.upi_total || 0;
  row.bank_total = row.bank_total || 0;
  row.online_total = row.online_total || 0;
  row.pending_count = Number(pendingRes.rows[0].pending_count);
  row.pending_amount = Number(pendingRes.rows[0].pending_amount);

  if (format === "csv") {
    return sendCsv(res, `monthly-${month}-${year}.csv`, [row], [
      "month",
      "year",
      "total_collected",
      "payments_count",
      "pending_count",
      "pending_amount",
      "cash_total",
      "upi_total",
      "bank_total",
      "online_total"
    ]);
  }
  if (format === "pdf") {
    return sendPdf(res, `Monthly Report ${month}/${year}`, [row], [
      "month",
      "year",
      "total_collected",
      "payments_count",
      "pending_count",
      "pending_amount",
      "cash_total",
      "upi_total",
      "bank_total",
      "online_total"
    ]);
  }

  res.json(row);
}

async function yearlyReport(req, res) {
  const { year, format } = req.query;
  if (!year) return res.status(400).json({ error: "year required" });
  const result = await pool.query(reportQueries.yearlyReport, [year]);
  const rows = result.rows;

  if (format === "csv") {
    return sendCsv(res, `yearly-${year}.csv`, rows, ["month", "total_collected"]);
  }
  if (format === "pdf") {
    return sendPdf(res, `Yearly Report ${year}`, rows, ["month", "total_collected"]);
  }

  res.json(rows);
}

async function collectionTrendReport(req, res) {
  const { year } = req.query;
  if (!year) return res.status(400).json({ error: "year required" });

  const result = await pool.query(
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
  );

  const comparison = await pool.query(
    `SELECT
       current_month.total_collected AS current_total,
       previous_month.total_collected AS previous_total
     FROM
       (SELECT COALESCE(SUM(amount), 0) AS total_collected FROM payments WHERE year = $1 AND month = EXTRACT(MONTH FROM CURRENT_DATE)) current_month,
       (SELECT COALESCE(SUM(amount), 0) AS total_collected FROM payments WHERE year = $1 AND month = GREATEST(EXTRACT(MONTH FROM CURRENT_DATE)::int - 1, 1)) previous_month`,
    [year]
  );

  res.json({
    comparison: {
      current_total: Number(comparison.rows[0]?.current_total || 0),
      previous_total: Number(comparison.rows[0]?.previous_total || 0)
    },
    monthly: result.rows.map((row) => ({
      month: Number(row.month),
      total_collected: Number(row.total_collected || 0)
    }))
  });
}

async function blockWiseAnalytics(req, res) {
  const { month, year } = req.query;
  if (!month || !year) return res.status(400).json({ error: "month and year required" });

  const result = await pool.query(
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
  );

  res.json(result.rows.map((row) => ({
    ...row,
    pending_flats: Number(row.pending_flats || 0),
    total_flats: Number(row.total_flats || 0),
    billed_amount: Number(row.billed_amount || 0),
    collected_amount: Number(row.collected_amount || 0),
    collection_rate: Number(row.billed_amount || 0) > 0
      ? Math.round((Number(row.collected_amount || 0) / Number(row.billed_amount || 0)) * 100)
      : 0
  })));
}

module.exports = { monthlyReport, yearlyReport, collectionTrendReport, blockWiseAnalytics };
