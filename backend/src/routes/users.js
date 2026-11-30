import { Router } from "express";
import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { requireAuth, requireRole } from "../middleware/auth.js";
import db from "../db.js";
import { writeAuditLog } from "../audit.js";
import { isSmtpConfigured, sendAdminTemporaryPasswordEmail } from "../email.js";
import { encodeCursor, parsePagination } from "../pagination.js";

const router = Router();

const normalizeRole = (role) => {
  if (role === "superadmin") return "super_user";
  if (role === "staff") return "medium_user";
  return role;
};
const databaseRole = (role) => {
  if (role === "super_user") return "superadmin";
  if (role === "medium_user") return "staff";
  return role;
};

// Middleware gabungan untuk proteksi Super User
router.use(requireAuth, requireRole("super_user"));

function generateTemporaryPassword() {
  return randomBytes(16).toString("hex");
}

function getLoginUrl() {
  return new URL("/login", process.env.FRONTEND_URL || "http://localhost:5173").toString();
}

async function sendAdminPassword({ user, password, isReset }) {
  await sendAdminTemporaryPasswordEmail({
    to: user.email,
    fullName: user.full_name,
    department: user.institution,
    password,
    loginUrl: getLoginUrl(),
    isReset,
  });
}

router.get("/admin-departments", async (_req, res, next) => {
  try {
    const [departments] = await db.query(
      "SELECT name FROM admin_departments ORDER BY name ASC",
    );
    res.json({ departments: departments.map((department) => department.name) });
  } catch (error) {
    next(error);
  }
});

router.post("/admin-departments", async (req, res, next) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 255) {
    return res.status(400).json({ error: "Nama divisi wajib diisi dan maksimal 255 karakter." });
  }

  try {
    await db.query("INSERT INTO admin_departments (name) VALUES (?)", [name]);
    await writeAuditLog({
      actorId: req.user.id,
      action: "admin_department_created",
      details: { name },
    });
    res.status(201).json({ department: name });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Divisi tersebut sudah tersedia." });
    }
    next(error);
  }
});

router.delete("/admin-departments/:name", async (req, res, next) => {
  const name = req.params.name.trim();
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [departments] = await connection.query(
      "SELECT name FROM admin_departments WHERE name = ? FOR UPDATE",
      [name],
    );
    if (departments.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({ error: "Divisi tidak ditemukan." });
    }

    const [updatedAdmins] = await connection.query(
      "UPDATE users SET institution = '', updated_at = NOW() WHERE role = 'admin' AND institution = ?",
      [name],
    );
    await connection.query("DELETE FROM admin_departments WHERE name = ?", [name]);
    await connection.commit();
    transactionStarted = false;

    await writeAuditLog({
      actorId: req.user.id,
      action: "admin_department_deleted",
      details: { name, affectedAdmins: updatedAdmins.affectedRows },
    });

    res.json({
      message: `Divisi berhasil dihapus. Bagian dikosongkan pada ${updatedAdmins.affectedRows} akun admin.`,
      affectedAdmins: updatedAdmins.affectedRows,
    });
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    next(error);
  } finally {
    connection.release();
  }
});

router.post("/admins", async (req, res, next) => {
  const fullName = typeof req.body.fullName === "string" ? req.body.fullName.trim() : "";
  const email = typeof req.body.email === "string"
    ? req.body.email.trim().toLowerCase()
    : "";
  const department = typeof req.body.department === "string"
    ? req.body.department.trim()
    : "";
  if (fullName.length < 2 || fullName.length > 255) {
    return res.status(400).json({ error: "Nama admin harus berisi 2-255 karakter." });
  }
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Alamat email admin tidak valid." });
  }
  if (!department || department.length > 255) {
    return res.status(400).json({ error: "Bagian admin wajib diisi dan maksimal 255 karakter." });
  }
  if (!isSmtpConfigured()) {
    return res.status(503).json({
      error: "Layanan email belum dikonfigurasi. Akun admin belum dibuat.",
    });
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const userId = randomUUID();
  try {
    const [departments] = await db.query(
      "SELECT name FROM admin_departments WHERE name = ?",
      [department],
    );
    if (departments.length === 0) {
      return res.status(400).json({ error: "Pilih divisi yang tersedia." });
    }

    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email sudah digunakan akun lain." });
    }

    await db.query(
      `INSERT INTO users
       (id, full_name, email, institution, nip, password, role, status, password_change_required)
       VALUES (?, ?, ?, ?, '', ?, 'admin', 'approved', 1)`,
      [userId, fullName, email, department, passwordHash],
    );
    await writeAuditLog({
      actorId: req.user.id,
      action: "admin_created",
      targetId: userId,
      details: { department },
    });

    let notificationSent = true;
    let message = `Akun admin ${fullName} berhasil dibuat. Password sementara dikirim melalui email.`;
    try {
      await sendAdminPassword({
        user: { full_name: fullName, email, institution: department },
        password: temporaryPassword,
        isReset: false,
      });
    } catch (error) {
      notificationSent = false;
      message = "Akun admin berhasil dibuat, tetapi email password sementara gagal dikirim. Kirim ulang password dari daftar pengguna.";
      console.error("Email password sementara admin gagal dikirim:", error.message);
    }

    res.status(201).json({
      message,
      notificationSent,
      user: {
        id: userId,
        full_name: fullName,
        email,
        institution: department,
        role: "admin",
        status: "approved",
        password_change_required: true,
        app_access: [],
      },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email sudah digunakan akun lain." });
    }
    next(error);
  }
});

router.post("/admins/:id/send-temporary-password", async (req, res, next) => {
  if (!isSmtpConfigured()) {
    return res.status(503).json({ error: "Layanan email belum dikonfigurasi." });
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const connection = await db.getConnection();
  let targetUser;
  try {
    await connection.beginTransaction();
    const [users] = await connection.query(
      "SELECT id, full_name, email, institution, role FROM users WHERE id = ? FOR UPDATE",
      [req.params.id],
    );
    targetUser = users[0];
    if (!targetUser || targetUser.role !== "admin") {
      await connection.rollback();
      return res.status(404).json({ error: "Akun admin tidak ditemukan." });
    }

    await connection.query(
      "UPDATE users SET password = ?, password_change_required = 1, updated_at = NOW() WHERE id = ?",
      [passwordHash, targetUser.id],
    );
    await connection.query(
      "DELETE FROM auth_sessions WHERE subject_type = 'user' AND subject_id = ?",
      [targetUser.id],
    );
    await connection.query(
      "UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL",
      [targetUser.id],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }

  try {
    await sendAdminPassword({
      user: targetUser,
      password: temporaryPassword,
      isReset: true,
    });
  } catch (error) {
    console.error("Email reset password admin gagal dikirim:", error.message);
    return res.status(503).json({
      error: "Password sementara sudah direset tetapi email gagal dikirim. Coba kirim ulang.",
    });
  }

  await writeAuditLog({
    actorId: req.user.id,
    action: "admin_temporary_password_sent",
    targetId: targetUser.id,
  });
  res.json({ message: "Password sementara admin berhasil dikirim. Admin wajib menggantinya setelah login." });
});

// GET /api/users
router.get("/", async (req, res, next) => {
  let pagination;
  try {
    pagination = parsePagination(req.query, (cursor) => /^[A-Za-z0-9-]{1,36}$/.test(cursor.id));
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";
  if (query.length > 100) {
    return res.status(400).json({ error: "Kata pencarian maksimal 100 karakter." });
  }
  if (status && !["pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Filter status pengguna tidak valid." });
  }

  const conditions = [];
  const values = [];
  if (query) {
    const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push("(full_name LIKE ? OR email LIKE ? OR institution LIKE ?)");
    values.push(pattern, pattern, pattern);
  }
  if (status) {
    conditions.push("status = ?");
    values.push(status);
  }
  if (pagination.cursor) {
    if (pagination.cursor.createdAt === null) {
      conditions.push("created_at IS NULL AND id < ?");
      values.push(pagination.cursor.id);
    } else {
      conditions.push("(created_at < ? OR (created_at = ? AND id < ?) OR created_at IS NULL)");
      values.push(
        pagination.cursor.createdAt,
        pagination.cursor.createdAt,
        pagination.cursor.id,
      );
    }
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const [users] = await db.query(
      `SELECT id, full_name, email, institution, role, status, password_change_required,
              created_at, updated_at,
              DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s.%f') AS cursor_created_at
       FROM users
       ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT ?`,
      [...values, pagination.limit + 1],
    );

    const hasMore = users.length > pagination.limit;
    const pageUsers = hasMore ? users.slice(0, pagination.limit) : users;
    const lastUser = pageUsers[pageUsers.length - 1];
    const nextCursor = hasMore
      ? encodeCursor({
        createdAt: lastUser.cursor_created_at,
        id: lastUser.id,
      })
      : null;
    const [accessRows] = pageUsers.length > 0
      ? await db.query(
        "SELECT user_id, application_id FROM user_application_access WHERE user_id IN (?)",
        [pageUsers.map((user) => user.id)],
      )
      : [[]];
    const [pendingRows] = await db.query(
      "SELECT COUNT(*) AS total FROM users WHERE status = 'pending'",
    );

    const accessMap = new Map();
    accessRows.forEach((row) => {
      if (!accessMap.has(row.user_id)) accessMap.set(row.user_id, []);
      accessMap.get(row.user_id).push(row.application_id);
    });

    const formattedUsers = pageUsers.map(({ cursor_created_at, ...u }) => ({
      id: u.id,
      full_name: u.full_name || "Tanpa Nama",
      email: u.email || "-",
      institution: u.institution || "",
      role: normalizeRole(u.role || "staff"),
      status: u.status || "approved",
      password_change_required: Boolean(u.password_change_required),
      app_access: accessMap.get(u.id) || [],
      created_at: u.created_at,
      updated_at: u.updated_at,
    }));

    res.json({
      users: formattedUsers,
      nextCursor,
      pendingCount: Number(pendingRows[0]?.total || 0),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/users/:id
router.get("/:id", async (req, res, next) => {
  try {
    const userId = req.params.id;

    // 1. Ambil data user
    const [userRows] = await db.query(
      "SELECT id, full_name, email, institution, role, status, password_change_required, created_at, updated_at FROM users WHERE id = ?",
      [userId]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }

    const user = userRows[0];

    // 2. Ambil daftar aplikasi yang diakses user tersebut
    const [accessRows] = await db.query(
      "SELECT application_id FROM user_application_access WHERE user_id = ?",
      [userId]
    );

    res.json({
      user: {
        id: user.id,
        full_name: user.full_name || "Tanpa Nama",
        email: user.email || "-",
        institution: user.institution || "",
        role: normalizeRole(user.role || "staff"),
        status: user.status || "approved",
        password_change_required: Boolean(user.password_change_required),
        app_access: accessRows.map((row) => row.application_id),
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    });
    await writeAuditLog({ actorId: req.user.id, action: "user_approved", targetId: userId });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/users/:id/approve
router.patch("/:id/approve", async (req, res, next) => {
  try {
    const userId = req.params.id;

    const [result] = await db.query(
      "UPDATE users SET status = 'approved', updated_at = NOW() WHERE id = ?",
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }

    const [updatedRows] = await db.query(
      "SELECT id, full_name, email, role, status, created_at, updated_at FROM users WHERE id = ?",
      [userId]
    );

    res.json({
      message: "Akun pengguna berhasil disetujui (Approved).",
      user: updatedRows[0],
    });
    await writeAuditLog({ actorId: req.user.id, action: "user_rejected", targetId: userId });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/users/:id/reject
router.patch("/:id/reject", async (req, res, next) => {
  try {
    const userId = req.params.id;

    const [result] = await db.query(
      "UPDATE users SET status = 'rejected', updated_at = NOW() WHERE id = ?",
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }

    const [updatedRows] = await db.query(
      "SELECT id, full_name, email, role, status, created_at, updated_at FROM users WHERE id = ?",
      [userId]
    );

    res.json({
      message: "Akun pengguna telah ditolak (Rejected).",
      user: updatedRows[0],
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/users/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user.id) {
      return res.status(400).json({ error: "Anda tidak dapat menghapus akun Anda sendiri." });
    }

    // Hapus data akses aplikasi milik user terlebih dahulu (Foreign Key constraint)
    await db.query("DELETE FROM user_application_access WHERE user_id = ?", [targetId]);

    // Hapus user dari tabel users
    const [result] = await db.query("DELETE FROM users WHERE id = ?", [targetId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }

    res.json({ message: "Akun pengguna berhasil dihapus secara permanen.", userId: targetId });
    await writeAuditLog({ actorId: req.user.id, action: "user_deleted", targetId });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/users/:id/role
router.patch("/:id/role", async (req, res, next) => {
  try {
    if (!["superadmin", "super_user"].includes(req.user.role)) {
      return res.status(403).json({ error: "Hanya Super Admin yang dapat mengubah role." });
    }
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: "Role akun Super Admin yang sedang digunakan tidak dapat diubah." });
    }
    const { role } = req.body;
    if (!["super_user", "medium_user", "superadmin", "admin", "staff"].includes(role)) {
      return res.status(400).json({ error: "Role tidak valid." });
    }

    const [result] = await db.query(
      "UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?",
      [databaseRole(role), req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }

    const [rows] = await db.query(
      "SELECT id, full_name, role, status, updated_at FROM users WHERE id = ?",
      [req.params.id]
    );

    res.json({ user: { ...rows[0], role: normalizeRole(rows[0].role) } });
    await writeAuditLog({ actorId: req.user.id, action: "role_changed", targetId: req.params.id, details: { role } });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/admin-profile", async (req, res, next) => {
  const department = typeof req.body.department === "string"
    ? req.body.department.trim()
    : "";
  if (!department || department.length > 255) {
    return res.status(400).json({ error: "Bagian admin wajib diisi dan maksimal 255 karakter." });
  }

  try {
    const [departments] = await db.query(
      "SELECT name FROM admin_departments WHERE name = ?",
      [department],
    );
    if (departments.length === 0) {
      return res.status(400).json({ error: "Pilih divisi yang tersedia." });
    }

    const [result] = await db.query(
      "UPDATE users SET institution = ?, updated_at = NOW() WHERE id = ? AND role = 'admin'",
      [department, req.params.id],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Akun admin tidak ditemukan." });
    }

    await writeAuditLog({
      actorId: req.user.id,
      action: "admin_department_updated",
      targetId: req.params.id,
      details: { department },
    });
    res.json({ message: "Bagian admin berhasil diperbarui.", department });
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/:id/app-access
router.put("/:id/app-access", async (req, res, next) => {
  const connection = await db.getConnection(); // Gunakan transaksi database agar sinkron
  try {
    const { applicationIds } = req.body;
    const userId = req.params.id;

    if (!Array.isArray(applicationIds) || applicationIds.some((id) => typeof id !== "string")) {
      return res.status(400).json({ error: "applicationIds harus berupa array string." });
    }

    // Mulai transaksi
    await connection.beginTransaction();

    // 1. Cek keberadaan user
    const [userRows] = await connection.query("SELECT id FROM users WHERE id = ?", [userId]);
    if (userRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }

    // 2. Hapus seluruh hak akses aplikasi yang ada untuk user ini
    await connection.query("DELETE FROM user_application_access WHERE user_id = ?", [userId]);

    // 3. Masukkan hak akses aplikasi yang baru
    if (applicationIds.length > 0) {
      const insertValues = applicationIds.map((appId) => [userId, appId]);
      await connection.query(
        "INSERT INTO user_application_access (user_id, application_id) VALUES ?",
        [insertValues]
      );
    }

    // Commit transaksi
    await connection.commit();

    res.json({ userId, applicationIds });
    await writeAuditLog({ actorId: req.user.id, action: "app_access_changed", targetId: userId, details: { applicationIds } });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

export default router;