const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const { upsertResidentAssignment, normalizeDate } = require("../services/history");
const { logAudit } = require("../services/audit");
const { normalizeRole } = require("../services/access");
const { compareValues, paginateItems, parseListingParams } = require("../services/listing");

const MANAGEABLE_ROLES = ["resident", "accountant", "manager", "admin", "super_admin"];
const DEFAULT_IMPORT_PASSWORD = "pass123";

function normalizeName(name) {
  return String(name || "").trim().replace(/\s+/g, " ");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "").slice(0, 10);
}

function validateResidentInput({ name, email, phone }) {
  const normalizedName = normalizeName(name);
  const normalizedEmail = normalizeEmail(email);
  const normalizedPhone = normalizePhone(phone);

  if (!/^[A-Za-z ]+$/.test(normalizedName)) {
    return "Name must contain letters only";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return "Enter a valid email address";
  }
  if (phone !== undefined && normalizedPhone.length !== 10) {
    return "Phone must be exactly 10 digits";
  }

  return null;
}

function parseCsvLine(line) {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current);
  return values.map((value) => value.trim());
}

function parseCsv(content) {
  const lines = String(content || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return [];
  }

  const headers = parseCsvLine(lines[0]).map((header) => header.toLowerCase());
  return lines.slice(1).map((line, rowIndex) => {
    const values = parseCsvLine(line);
    const row = { __line: rowIndex + 2 };
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    return row;
  });
}

function serializeCsvValue(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

async function resolveFlatId(client, flatNumber) {
  if (!flatNumber) return null;
  const result = await client.query("SELECT id FROM flats WHERE flat_number = $1 AND is_active = TRUE", [String(flatNumber).trim()]);
  return result.rows[0]?.id || null;
}

async function persistUserRecord({ client, actor, userId = null, data = {} }) {
  const requestedRole = normalizeRole(data.role || "resident");
  if (!MANAGEABLE_ROLES.includes(requestedRole)) {
    throw new Error(`role must be one of ${MANAGEABLE_ROLES.join(", ")}`);
  }

  const validationError = validateResidentInput({ name: data.name, email: data.email, phone: data.phone });
  if (validationError) {
    throw new Error(validationError);
  }

  const normalizedName = normalizeName(data.name);
  const normalizedEmail = normalizeEmail(data.email);
  const normalizedPhone = normalizePhone(data.phone);
  const existing = userId ? await client.query("SELECT * FROM users WHERE id = $1", [userId]) : null;

  if (userId && !existing.rows[0]) {
    throw new Error("User not found");
  }

  const duplicate = userId
    ? await client.query("SELECT id FROM users WHERE email = $1 AND id <> $2", [normalizedEmail, userId])
    : await client.query("SELECT id FROM users WHERE email = $1", [normalizedEmail]);
  if (duplicate.rows[0]) {
    throw new Error("Email already exists");
  }

  let nextFlatId = null;
  if (requestedRole === "resident") {
    if (data.flat_id) {
      nextFlatId = data.flat_id;
    } else if (data.flat_number) {
      nextFlatId = await resolveFlatId(client, data.flat_number);
    } else if (userId && data.preserve_existing_flat) {
      nextFlatId = existing.rows[0].flat_id || null;
    }
  }

  if (requestedRole === "resident" && nextFlatId) {
    const conflict = userId
      ? await client.query("SELECT id FROM users WHERE flat_id = $1 AND id <> $2", [nextFlatId, userId])
      : await client.query("SELECT id FROM users WHERE flat_id = $1", [nextFlatId]);
    if (conflict.rows[0]) {
      throw new Error("Flat already assigned");
    }
  }

  if (userId) {
    const nextPassword = data.password ? await bcrypt.hash(data.password, 10) : existing.rows[0].password;
    const result = await client.query(
      `UPDATE users
       SET name = $1, email = $2, phone = $3, role = $4, flat_id = $5, password = $6
       WHERE id = $7
       RETURNING id, name, email, role, phone, flat_id, google_id`,
      [normalizedName, normalizedEmail, normalizedPhone || null, requestedRole, nextFlatId, nextPassword, userId]
    );

    if (requestedRole === "resident" && nextFlatId) {
      await upsertResidentAssignment(client, {
        flatId: nextFlatId,
        userId: Number(userId),
        startsOn: normalizeDate(data.resident_start_date),
        assignmentReason: data.assignment_reason || null
      });
    }

    await logAudit("user.updated", "user", {
      actor,
      entityId: userId,
      summary: `Updated ${result.rows[0].email}`,
      metadata: { role: requestedRole, flat_id: nextFlatId, password_changed: Boolean(data.password), source: data.source || "manual" },
      client
    });
    return { mode: "updated", user: result.rows[0] };
  }

  const hash = await bcrypt.hash(data.password || DEFAULT_IMPORT_PASSWORD, 10);
  const result = await client.query(
    "INSERT INTO users (name, email, password, role, phone, flat_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, name, email, role, phone, flat_id",
    [normalizedName, normalizedEmail, hash, requestedRole, normalizedPhone || null, requestedRole === "resident" ? (nextFlatId || null) : null]
  );

  if (requestedRole === "resident" && nextFlatId) {
    await upsertResidentAssignment(client, {
      flatId: nextFlatId,
      userId: result.rows[0].id,
      startsOn: normalizeDate(data.resident_start_date),
      assignmentReason: data.assignment_reason || null
    });
  }

  await logAudit(requestedRole === "resident" ? "resident.created" : "staff.created", "user", {
    actor,
    entityId: result.rows[0].id,
    summary: `Created ${requestedRole} account for ${result.rows[0].email}`,
    metadata: { flat_id: requestedRole === "resident" ? (nextFlatId || null) : null, role: requestedRole, source: data.source || "manual" },
    client
  });

  return { mode: "created", user: result.rows[0] };
}

async function updateUser(req, res) {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await persistUserRecord({
      client,
      actor: req.user,
      userId: Number(id),
      data: req.body
    });
    await client.query("COMMIT");
    res.json(result.user);
  } catch (err) {
    await client.query("ROLLBACK");
    const status = err.message === "User not found" ? 404 : err.message === "Email already exists" || err.message === "Flat already assigned" ? 409 : 400;
    return res.status(status).json({ error: err.message || "User update failed" });
  } finally {
    client.release();
  }
}

async function createResident(req, res) {
  if (!req.body.name || !req.body.email || !req.body.password) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await persistUserRecord({
      client,
      actor: req.user,
      data: req.body
    });
    await client.query("COMMIT");
    res.status(201).json(result.user);
  } catch (err) {
    await client.query("ROLLBACK");
    const status = err.message === "Email already exists" || err.message === "Flat already assigned" ? 409 : 400;
    return res.status(status).json({ error: err.message || "User create failed" });
  } finally {
    client.release();
  }
}

async function listResidents(req, res) {
  const unassigned = req.query.unassigned === "true";
  const role = req.query.role;
  const sql = role
    ? (unassigned
        ? "SELECT id, name, email, phone, flat_id, role, google_id FROM users WHERE role = $1 AND flat_id IS NULL ORDER BY id DESC"
        : "SELECT id, name, email, phone, flat_id, role, google_id FROM users WHERE role = $1 ORDER BY id DESC")
    : (unassigned
        ? "SELECT id, name, email, phone, flat_id, role, google_id FROM users WHERE flat_id IS NULL ORDER BY id DESC"
        : "SELECT id, name, email, phone, flat_id, role, google_id FROM users ORDER BY id DESC");
  const result = role ? await pool.query(sql, [role]) : await pool.query(sql);
  const { paginated, page, pageSize, q, sortBy, sortDir } = parseListingParams(req.query);

  if (!paginated) {
    return res.json(result.rows);
  }

  const flatState = String(req.query.flatState || "all").toLowerCase();
  const allowedSorts = new Set(["name", "email", "role", "flat_id"]);
  const activeSort = allowedSorts.has(sortBy) ? sortBy : "name";
  const normalizedQuery = q.toLowerCase();

  const filtered = result.rows
    .filter((row) => {
      const matchesQuery = !normalizedQuery || [
        row.name,
        row.email,
        row.role,
        row.phone
      ].some((value) => String(value || "").toLowerCase().includes(normalizedQuery));

      const matchesFlatState = flatState === "assigned"
        ? Boolean(row.flat_id)
        : flatState === "unassigned"
          ? !row.flat_id
          : true;

      return matchesQuery && matchesFlatState;
    })
    .sort((left, right) => compareValues(left[activeSort], right[activeSort], sortDir));

  const payload = paginateItems(filtered, page, pageSize);
  return res.json({
    items: payload.items,
    pagination: payload.pagination
  });
}

async function updateUserRole(req, res) {
  const { id } = req.params;
  const role = normalizeRole(req.body.role);
  if (!MANAGEABLE_ROLES.includes(role)) {
    return res.status(400).json({ error: `role must be one of ${MANAGEABLE_ROLES.join(", ")}` });
  }
  if (Number(id) === Number(req.user.id) && !["admin", "super_admin"].includes(role)) {
    return res.status(409).json({ error: "You cannot remove protected admin access from your own account" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const before = await client.query("SELECT id, role, email FROM users WHERE id = $1", [id]);
    if (!before.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "User not found" });
    }

    const result = await client.query(
      "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, phone, flat_id, role, google_id",
      [role, id]
    );
    await logAudit("user.role.updated", "user", {
      actor: req.user,
      entityId: id,
      summary: `Changed ${result.rows[0].email} from ${before.rows[0].role} to ${role}`,
      metadata: { from_role: before.rows[0].role, to_role: role },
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

async function deleteResident(req, res) {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const user = await client.query("SELECT flat_id FROM users WHERE id = $1", [id]);
    if (!user.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "User not found" });
    }

    const flatId = user.rows[0].flat_id;
    if (flatId) {
      // Check payments/bills
      const payments = await client.query("SELECT 1 FROM payments WHERE flat_id = $1 LIMIT 1", [flatId]);
      const bills = await client.query("SELECT 1 FROM monthly_records WHERE flat_id = $1 LIMIT 1", [flatId]);
      if (payments.rows[0] || bills.rows[0]) {
        await client.query("ROLLBACK");
        return res.status(409).json({ error: "Cannot delete user for flat with bills or payments - subscription history preserved" });
      }
    }

    await logAudit("resident.deleted", "user", {
      actor: req.user,
      entityId: id,
      summary: `Deleted user ${id}`,
      metadata: { flat_id: flatId || null },
      client
    });
    await client.query("DELETE FROM users WHERE id = $1", [id]);
    await client.query("COMMIT");
    res.json({ deleted: true });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function exportUsersCsv(req, res) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.flat_id, f.flat_number
     FROM users u
     LEFT JOIN flats f ON f.id = u.flat_id
     ORDER BY u.id DESC`
  );

  const headers = ["name", "email", "phone", "role", "flat_number", "password", "resident_start_date", "assignment_reason"];
  const rows = [
    headers.join(","),
    ...result.rows.map((row) =>
      [
        row.name,
        row.email,
        row.phone || "",
        row.role,
        row.flat_number || "",
        "",
        "",
        ""
      ].map(serializeCsvValue).join(",")
    )
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="users-import-template.csv"');
  res.send(rows.join("\n"));
}

async function importUsersCsv(req, res) {
  const { csv_content } = req.body || {};
  if (!csv_content) {
    return res.status(400).json({ error: "csv_content is required" });
  }

  const rows = parseCsv(csv_content);
  if (!rows.length) {
    return res.status(400).json({ error: "CSV must include at least one data row" });
  }

  const client = await pool.connect();
  const summary = { created: 0, updated: 0, failed: 0, errors: [] };

  try {
    await client.query("BEGIN");
    for (const row of rows) {
      try {
        const existing = await client.query("SELECT id FROM users WHERE email = $1", [normalizeEmail(row.email)]);
        const result = await persistUserRecord({
          client,
          actor: req.user,
          userId: existing.rows[0]?.id || null,
          data: {
            name: row.name,
            email: row.email,
            phone: row.phone,
            role: row.role || "resident",
            flat_number: row.flat_number,
            password: row.password || undefined,
            resident_start_date: row.resident_start_date,
            assignment_reason: row.assignment_reason,
            preserve_existing_flat: true,
            source: "csv_import"
          }
        });
        summary[result.mode] += 1;
      } catch (error) {
        summary.failed += 1;
        summary.errors.push(`Line ${row.__line}: ${error.message}`);
      }
    }

    await client.query("COMMIT");
    res.json(summary);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { createResident, listResidents, updateUser, updateUserRole, deleteResident, exportUsersCsv, importUsersCsv };
