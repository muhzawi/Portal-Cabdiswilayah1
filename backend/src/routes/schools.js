import { Router } from "express";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import db from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { writeAuditLog } from "../audit.js";
import { isSmtpConfigured, sendSchoolTemporaryPasswordEmail } from "../email.js";
import { encodeCursor, parsePagination } from "../pagination.js";

const router = Router();

router.use(requireAuth, requireRole("super_user"));

function generateTemporaryPassword() {
  return randomBytes(16).toString("hex");
}

router.get("/", async (req, res, next) => {
  let pagination;
  try {
    pagination = parsePagination(
      req.query,
      (cursor) => cursor.createdAt !== null && /^\d{8}$/.test(cursor.id),
    );
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";
  if (query.length > 100) {
    return res.status(400).json({ error: "Kata pencarian maksimal 100 karakter." });
  }
  if (status && !["pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Filter status sekolah tidak valid." });
  }

  const conditions = [];
  const values = [];
  if (query) {
    const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push("(name LIKE ? OR npsn LIKE ?)");
    values.push(pattern, pattern);
  }
  if (status) {
    conditions.push("status = ?");
    values.push(status);
  }
  if (pagination.cursor) {
    conditions.push("(created_at < ? OR (created_at = ? AND npsn < ?))");
    values.push(
      pagination.cursor.createdAt,
      pagination.cursor.createdAt,
      pagination.cursor.id,
    );
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  try {
    const [schools] = await db.query(
      `SELECT npsn, name, email, phone, password_change_required, email_verified_at,
              status, app_access_mode, created_at, updated_at,
              DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s.%f') AS cursor_created_at
       FROM schools
       ${whereClause}
       ORDER BY created_at DESC, npsn DESC
       LIMIT ?`,
      [...values, pagination.limit + 1],
    );
    const hasMore = schools.length > pagination.limit;
    const pageSchools = hasMore ? schools.slice(0, pagination.limit) : schools;
    const nextCursor = hasMore
      ? encodeCursor({
        createdAt: pageSchools[pageSchools.length - 1].cursor_created_at,
        id: pageSchools[pageSchools.length - 1].npsn,
      })
      : null;
    const [accessRows] = pageSchools.length > 0
      ? await db.query(
        "SELECT school_npsn, application_id FROM school_application_access WHERE school_npsn IN (?)",
        [pageSchools.map((school) => school.npsn)],
      )
      : [[]];
    const [statusCounts] = await db.query(
      "SELECT status, COUNT(*) AS total FROM schools GROUP BY status",
    );
    const accessMap = new Map();
    for (const row of accessRows) {
      const appAccess = accessMap.get(row.school_npsn) || [];
      appAccess.push(row.application_id);
      accessMap.set(row.school_npsn, appAccess);
    }

    res.json({
      schools: pageSchools.map(({ email_verified_at, cursor_created_at, ...school }) => ({
        ...school,
        email_verified: Boolean(email_verified_at),
        app_access: accessMap.get(school.npsn) || [],
      })),
      nextCursor,
      stats: statusCounts.reduce((stats, row) => {
        stats[row.status] = Number(row.total);
        return stats;
      }, { pending: 0, approved: 0, rejected: 0 }),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  const npsn = typeof req.body.npsn === "string" ? req.body.npsn.trim() : "";
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
  if (!/^\d{8}$/.test(npsn)) {
    return res.status(400).json({ error: "NPSN harus berupa 8 digit angka." });
  }
  if (!name) {
    return res.status(400).json({ error: "Nama sekolah wajib diisi." });
  }
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Alamat email sekolah tidak valid." });
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (
    phone.length > 30
    || !/^\+?[0-9][0-9\s()-]*$/.test(phone)
    || phoneDigits.length < 8
    || phoneDigits.length > 15
  ) {
    return res.status(400).json({ error: "Nomor telepon harus berisi 8-15 digit yang valid." });
  }
  if (!isSmtpConfigured()) {
    return res.status(503).json({
      error: "Layanan email belum dikonfigurasi. Akun belum dibuat; hubungi administrator portal.",
    });
  }

  const connection = await db.getConnection();
  const temporaryPassword = generateTemporaryPassword();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.query(
      "SELECT npsn FROM schools WHERE npsn = ?",
      [npsn],
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ error: "NPSN sudah terdaftar di sistem." });
    }

    const [existingEmails] = await connection.query(
      "SELECT npsn FROM schools WHERE email = ? OR pending_email = ? LIMIT 1",
      [email, email],
    );
    if (existingEmails.length > 0) {
      await connection.rollback();
      return res.status(409).json({ error: "Email sudah digunakan oleh sekolah lain." });
    }

    const passwordHash = await bcrypt.hash(temporaryPassword, 10);
    await connection.query(
      "INSERT INTO schools (npsn, name, password_hash, password_change_required, status, email, phone) VALUES (?, ?, ?, 1, 'approved', ?, ?)",
      [npsn, name, passwordHash, email, phone],
    );
    await connection.commit();

    await writeAuditLog({
      actorId: req.user.id,
      action: "school_created",
      details: { name, npsn },
    });

    let notificationSent = true;
    let message = `Akun sekolah ${name} berhasil dibuat. Password sementara dikirim ke email sekolah.`;
    try {
      const loginUrl = new URL("/login", process.env.FRONTEND_URL || "http://localhost:5173");
      await sendSchoolTemporaryPasswordEmail({
        to: email,
        schoolName: name,
        npsn,
        password: temporaryPassword,
        loginUrl: loginUrl.toString(),
      });
    } catch (error) {
      notificationSent = false;
      message = "Akun sekolah berhasil dibuat, tetapi email password sementara gagal dikirim. Kirim ulang password dari daftar sekolah.";
      console.error("Email password sementara sekolah gagal dikirim:", error.message);
    }

    res.status(201).json({
      message,
      notificationSent,
      school: {
        npsn,
        name,
        email,
        phone,
        password_change_required: true,
        status: "approved",
        app_access_mode: "all",
        app_access: [],
      },
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

router.post("/:npsn/send-temporary-password", async (req, res, next) => {
  const { npsn } = req.params;
  if (!/^\d{8}$/.test(npsn)) {
    return res.status(400).json({ error: "NPSN tidak valid." });
  }
  if (!isSmtpConfigured()) {
    return res.status(503).json({ error: "Layanan email belum dikonfigurasi. Hubungi administrator portal." });
  }

  let school;
  let temporaryPassword;
  const isReset = true;
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [schools] = await connection.query(
      "SELECT npsn, name, email FROM schools WHERE npsn = ? FOR UPDATE",
      [npsn],
    );
    school = schools[0];
    if (!school) {
      await connection.rollback();
      return res.status(404).json({ error: "Sekolah tidak ditemukan." });
    }
    if (!school.email) {
      await connection.rollback();
      return res.status(409).json({ error: "Email sekolah belum terdaftar." });
    }

    temporaryPassword = generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);
    await connection.query(
      "UPDATE schools SET password_hash = ?, password_change_required = 1 WHERE npsn = ?",
      [passwordHash, npsn],
    );
    await connection.query(
      "UPDATE school_login_codes SET used_at = NOW() WHERE school_npsn = ? AND used_at IS NULL",
      [npsn],
    );
    await connection.query(
      "DELETE FROM auth_sessions WHERE subject_type = 'school' AND subject_id = ?",
      [npsn],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }

  try {
    await sendSchoolTemporaryPasswordEmail({
      to: school.email,
      schoolName: school.name,
      npsn,
      password: temporaryPassword,
      isReset,
    });
  } catch (error) {
    console.error("Email password sementara sekolah gagal dikirim:", error.message);
    return res.status(503).json({
      error: "Email password sementara gagal dikirim. Periksa konfigurasi SMTP, lalu kirim ulang.",
    });
  }

  await writeAuditLog({
    actorId: req.user.id,
    action: "school_temporary_password_sent",
    details: { npsn },
  });
  res.json({ message: "Password sementara berhasil dikirim ke email sekolah. Password baru wajib dibuat setelah login." });
});

router.patch("/:npsn", async (req, res, next) => {
  const { npsn } = req.params;
  const updates = [];
  const values = [];
  if (typeof req.body.name === "string") {
    const name = req.body.name.trim();
    if (!name) return res.status(400).json({ error: "Nama sekolah wajib diisi." });
    updates.push("name = ?");
    values.push(name);
  }
  if (req.body.status !== undefined) {
    if (!["pending", "approved", "rejected"].includes(req.body.status)) {
      return res.status(400).json({ error: "Status sekolah tidak valid." });
    }
    updates.push("status = ?");
    values.push(req.body.status);
  }
  if (!/^\d{8}$/.test(npsn) || updates.length === 0) {
    return res.status(400).json({ error: "Data perubahan sekolah tidak valid." });
  }

  try {
    values.push(npsn);
    const [result] = await db.query(
      `UPDATE schools SET ${updates.join(", ")} WHERE npsn = ?`,
      values,
    );
    if (result.affectedRows === 0) {
      const [existing] = await db.query("SELECT npsn FROM schools WHERE npsn = ?", [npsn]);
      if (existing.length === 0) {
        return res.status(404).json({ error: "Sekolah tidak ditemukan." });
      }
    }
    const [rows] = await db.query(
      "SELECT npsn, name, status, created_at, updated_at FROM schools WHERE npsn = ?",
      [npsn],
    );
    await writeAuditLog({
      actorId: req.user.id,
      action: "school_updated",
      details: req.body,
    });
    res.json({ message: "Data sekolah berhasil diperbarui.", school: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/:npsn/reset-password", async (req, res, next) => {
  const { npsn } = req.params;
  const password = req.body.password;
  if (!/^\d{8}$/.test(npsn)) {
    return res.status(400).json({ error: "NPSN tidak valid." });
  }
  if (
    typeof password !== "string"
    || password.length < 8
    || Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({ error: "Password baru harus 8-72 byte." });
  }

  const connection = await db.getConnection();
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    await connection.beginTransaction();
    const [result] = await connection.query(
      "UPDATE schools SET password_hash = ?, password_change_required = 1 WHERE npsn = ?",
      [passwordHash, npsn],
    );
    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Sekolah tidak ditemukan." });
    }
    await connection.query(
      "UPDATE school_login_codes SET used_at = NOW() WHERE school_npsn = ? AND used_at IS NULL",
      [npsn],
    );
    await connection.query(
      "DELETE FROM auth_sessions WHERE subject_type = 'school' AND subject_id = ?",
      [npsn],
    );
    await connection.commit();
    await writeAuditLog({
      actorId: req.user.id,
      action: "school_password_reset",
      details: { npsn },
    });
    res.json({ message: "Password sekolah berhasil direset." });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

router.delete("/:npsn", async (req, res, next) => {
  const { npsn } = req.params;
  if (!/^\d{8}$/.test(npsn)) {
    return res.status(400).json({ error: "NPSN tidak valid." });
  }
  try {
    const [rows] = await db.query("SELECT name FROM schools WHERE npsn = ?", [npsn]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Sekolah tidak ditemukan." });
    }
    await db.query("DELETE FROM schools WHERE npsn = ?", [npsn]);
    await writeAuditLog({
      actorId: req.user.id,
      action: "school_deleted",
      details: { npsn },
    });
    res.json({ message: `Akun sekolah ${rows[0].name} berhasil dihapus.` });
  } catch (error) {
    next(error);
  }
});

router.put("/:npsn/app-access", async (req, res, next) => {
  const { npsn } = req.params;
  const mode = req.body.mode === undefined ? "selected" : req.body.mode;
  const applicationIds = req.body.applicationIds === undefined ? [] : req.body.applicationIds;
  if (
    !/^\d{8}$/.test(npsn) ||
    !["all", "selected"].includes(mode) ||
    !Array.isArray(applicationIds) ||
    applicationIds.some((id) => typeof id !== "string")
  ) {
    return res.status(400).json({ error: "Mode atau daftar aplikasi tidak valid." });
  }

  const uniqueIds = [...new Set(applicationIds)];
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [schools] = await connection.query(
      "SELECT npsn FROM schools WHERE npsn = ?",
      [npsn],
    );
    if (schools.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Sekolah tidak ditemukan." });
    }
    if (mode === "selected" && uniqueIds.length > 0) {
      const [apps] = await connection.query(
        "SELECT id FROM applications WHERE id IN (?)",
        [uniqueIds],
      );
      if (apps.length !== uniqueIds.length) {
        await connection.rollback();
        return res.status(400).json({ error: "Satu atau beberapa aplikasi tidak ditemukan." });
      }
    }
    await connection.query(
      "DELETE FROM school_application_access WHERE school_npsn = ?",
      [npsn],
    );
    await connection.query(
      "UPDATE schools SET app_access_mode = ? WHERE npsn = ?",
      [mode, npsn],
    );
    if (mode === "selected" && uniqueIds.length > 0) {
      await connection.query(
        "INSERT INTO school_application_access (school_npsn, application_id) VALUES ?",
        [uniqueIds.map((id) => [npsn, id])],
      );
    }
    await connection.commit();

    await writeAuditLog({
      actorId: req.user.id,
      action: "school_app_access_changed",
      details: { mode, applicationIds: mode === "selected" ? uniqueIds : [] },
    });
    res.json({ npsn, mode, applicationIds: mode === "selected" ? uniqueIds : [] });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

export default router;
