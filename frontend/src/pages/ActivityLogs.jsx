import React, { useEffect, useState } from "react";
import { Activity, AlertCircle } from "../material-icons";
import api from "../api";

const LIST_PAGE_SIZE = 50;

const labels = {
  login: "Masuk ke portal",
  staff_registered: "Staff mendaftar",
  user_registered: "Akun dibuat",
  user_approved: "Menyetujui akun",
  user_rejected: "Menolak akun",
  user_deleted: "Menghapus akun",
  role_changed: "Mengubah role",
  app_access_changed: "Mengubah akses aplikasi",
  password_changed: "Mengganti password",
  school_task_created: "Membuat tugas sekolah",
  school_task_deleted: "Menghapus tugas sekolah",
  school_task_updated: "Memperbarui tugas sekolah",
};

function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");

  useEffect(() => {
    api.get("/api/activity-logs")
      .then((res) => {
        setLogs(res.data?.logs || []);
        setNextCursor(res.data?.nextCursor || null);
      })
      .catch((err) => setError(err.response?.data?.error || "Gagal memuat log aktivitas."));
  }, []);

  const handleLoadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    setLoadMoreError("");
    try {
      const response = await api.get("/api/activity-logs", {
        params: { limit: LIST_PAGE_SIZE, cursor: nextCursor },
      });
      setLogs((current) => [...current, ...(response.data?.logs || [])]);
      setNextCursor(response.data?.nextCursor || null);
    } catch (requestError) {
      setLoadMoreError(
        requestError.response?.data?.error || "Gagal memuat log aktivitas berikutnya.",
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Audit trail</span>
          <h1>Log aktivitas</h1>
          <p>Riwayat aktivitas admin dan staff di portal.</p>
        </div>
      </div>
      {error ? <div className="inline-empty"><AlertCircle size={20} /> {error}</div> : logs.length === 0 ? (
        <div className="inline-empty"><Activity size={20} /> Belum ada aktivitas tercatat.</div>
      ) : (
        <>
          {loadMoreError && <div className="inline-empty"><AlertCircle size={20} /> {loadMoreError}</div>}
          <div className="activity-list">
            {logs.map((log) => (
              <div className="activity-row" key={log.id}>
                <div className="activity-icon"><Activity size={16} /></div>
                <div className="activity-copy">
                  <strong>{labels[log.action] || log.action}</strong>
                  <span>{log.actor_name || log.actor_email || "Sistem"}{log.target_name ? ` ke ${log.target_name}` : ""}</span>
                </div>
                <time>{new Date(log.created_at).toLocaleString("id-ID")}</time>
              </div>
            ))}
          </div>
          {nextCursor && (
            <div className="pagination-footer">
              <button type="button" className="button button-secondary" disabled={isLoadingMore} onClick={handleLoadMore}>
                {isLoadingMore ? "Memuat..." : "Muat lebih banyak"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ActivityLogs;