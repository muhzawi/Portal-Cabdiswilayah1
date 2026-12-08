import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import db from "../db.js";

const router = Router();
const MAX_RESULTS_PER_TYPE = 4;

function createSearchPattern(query) {
  const escapedQuery = query.replace(/[\\%_]/g, "\\$&");
  return `%${escapedQuery}%`;
}

function mapResults(type, rows, getSubtitle, getSearchTerm = (row) => row.title) {
  return rows.map((row) => ({
    type,
    id: String(row.id),
    title: row.title,
    subtitle: getSubtitle(row),
    searchTerm: getSearchTerm(row),
  }));
}

router.get("/", requireAuth, async (req, res, next) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (query.length < 2) {
    return res.json({ results: [] });
  }
  if (query.length > 100) {
    return res.status(400).json({ error: "Kata pencarian maksimal 100 karakter." });
  }

  const pattern = createSearchPattern(query);
  const results = [];
  const user = req.user;

  try {
    let applications;
    if (["super_user", "superadmin", "admin"].includes(user.role)) {
      [applications] = await db.query(
        `SELECT id, name AS title, category, status
         FROM applications
         WHERE name LIKE ? OR category LIKE ? OR description LIKE ?
         ORDER BY name ASC
         LIMIT ${MAX_RESULTS_PER_TYPE}`,
        [pattern, pattern, pattern],
      );
    } else if (user.type === "school") {
      if (user.status === "approved" && user.emailVerified) {
        const [schools] = await db.query(
          "SELECT app_access_mode FROM schools WHERE npsn = ?",
          [user.npsn],
        );
        if (schools[0]?.app_access_mode === "all") {
          [applications] = await db.query(
            `SELECT id, name AS title, category, status
             FROM applications
             WHERE name LIKE ? OR category LIKE ? OR description LIKE ?
             ORDER BY name ASC
             LIMIT ${MAX_RESULTS_PER_TYPE}`,
            [pattern, pattern, pattern],
          );
        } else {
          [applications] = await db.query(
            `SELECT a.id, a.name AS title, a.category, a.status
             FROM applications a
             INNER JOIN school_application_access saa ON saa.application_id = a.id
             WHERE saa.school_npsn = ?
               AND (a.name LIKE ? OR a.category LIKE ? OR a.description LIKE ?)
             ORDER BY a.name ASC
             LIMIT ${MAX_RESULTS_PER_TYPE}`,
            [user.npsn, pattern, pattern, pattern],
          );
        }
      } else {
        applications = [];
      }
    } else {
      [applications] = await db.query(
        `SELECT a.id, a.name AS title, a.category, a.status
         FROM applications a
         INNER JOIN user_application_access uaa ON uaa.application_id = a.id
         WHERE uaa.user_id = ?
           AND (a.name LIKE ? OR a.category LIKE ? OR a.description LIKE ?)
         ORDER BY a.name ASC
         LIMIT ${MAX_RESULTS_PER_TYPE}`,
        [user.id, pattern, pattern, pattern],
      );
    }

    results.push(...mapResults("apps", applications, (row) => `${row.category} · ${row.status}`));

    if (["super_user", "superadmin"].includes(user.role)) {
      const [[schools], [users], [tasks]] = await Promise.all([
        db.query(
          `SELECT npsn AS id, name AS title, status
           FROM schools
           WHERE name LIKE ? OR npsn LIKE ? OR email LIKE ? OR phone LIKE ?
           ORDER BY name ASC
           LIMIT ${MAX_RESULTS_PER_TYPE}`,
          [pattern, pattern, pattern, pattern],
        ),
        db.query(
          `SELECT id, full_name AS title, email, institution, role
           FROM users
           WHERE full_name LIKE ? OR email LIKE ? OR institution LIKE ?
           ORDER BY full_name ASC
           LIMIT ${MAX_RESULTS_PER_TYPE}`,
          [pattern, pattern, pattern],
        ),
        db.query(
          `SELECT t.id, t.title, a.name AS application_name, t.created_at
           FROM school_tasks t
           LEFT JOIN applications a ON a.id = t.application_id
           WHERE t.title LIKE ? OR t.description LIKE ? OR a.name LIKE ?
           ORDER BY t.created_at DESC
           LIMIT ${MAX_RESULTS_PER_TYPE}`,
          [pattern, pattern, pattern],
        ),
      ]);

      results.push(...mapResults(
        "schools",
        schools,
        (row) => `NPSN ${row.id} · ${row.status}`,
        (row) => row.id,
      ));
      results.push(...mapResults(
        "users",
        users,
        (row) => [row.email, row.role, row.institution].filter(Boolean).join(" · "),
        (row) => row.email,
      ));
      results.push(...mapResults("tasks", tasks, (row) => (
        [row.application_name, new Date(row.created_at).toLocaleDateString("id-ID")].filter(Boolean).join(" · ")
      )));
    } else if (user.type === "school") {
      const [tasks] = await db.query(
        `SELECT t.id, t.title, a.name AS application_name, r.status
         FROM school_task_recipients r
         INNER JOIN school_tasks t ON t.id = r.task_id
         LEFT JOIN applications a ON a.id = t.application_id
         WHERE r.school_npsn = ?
           AND (t.title LIKE ? OR t.description LIKE ? OR a.name LIKE ?)
         ORDER BY (r.status = 'pending') DESC, t.created_at DESC
         LIMIT ${MAX_RESULTS_PER_TYPE}`,
        [user.npsn, pattern, pattern, pattern],
      );
      results.push(...mapResults("tasks", tasks, (row) => (
        [row.application_name, row.status === "completed" ? "Selesai" : "Belum selesai"]
          .filter(Boolean)
          .join(" · ")
      )));
    }

    res.json({ results });
  } catch (error) {
    next(error);
  }
});

export default router;
