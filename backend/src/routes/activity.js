import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import db from "../db.js";
import { encodeCursor, parsePagination } from "../pagination.js";

const router = Router();

router.get("/", requireAuth, requireRole("superadmin", "super_user"), async (req, res, next) => {
  let pagination;
  try {
    pagination = parsePagination(
      req.query,
      (cursor) => cursor.createdAt !== null && /^\d{1,20}$/.test(cursor.id),
    );
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const cursorCondition = pagination.cursor
    ? "WHERE (l.created_at < ? OR (l.created_at = ? AND l.id < ?))"
    : "";
  const cursorValues = pagination.cursor
    ? [pagination.cursor.createdAt, pagination.cursor.createdAt, pagination.cursor.id]
    : [];

  try {
    const [logs] = await db.query(
      `SELECT l.id, l.action, l.target_id, l.created_at,
              a.full_name AS actor_name, a.email AS actor_email,
              t.full_name AS target_name, t.email AS target_email,
              DATE_FORMAT(l.created_at, '%Y-%m-%d %H:%i:%s.%f') AS cursor_created_at
       FROM activity_logs l
       LEFT JOIN users a ON a.id = l.actor_id
       LEFT JOIN users t ON t.id = l.target_id
       ${cursorCondition}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ?`,
      [...cursorValues, pagination.limit + 1],
    );
    const hasMore = logs.length > pagination.limit;
    const pageLogs = hasMore ? logs.slice(0, pagination.limit) : logs;
    const lastLog = pageLogs[pageLogs.length - 1];
    const nextCursor = hasMore
      ? encodeCursor({
        createdAt: lastLog.cursor_created_at,
        id: String(lastLog.id),
      })
      : null;
    res.json({
      logs: pageLogs.map(({ cursor_created_at, ...log }) => log),
      nextCursor,
    });
  } catch (error) {
    next(error);
  }
});

export default router;