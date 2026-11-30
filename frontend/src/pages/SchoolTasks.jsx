import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "../material-icons";
import { useApp } from "../context/AppContext";
import Button from "../components/ui/Button";
import api from "../api";

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;
const LIST_PAGE_SIZE = 50;
const allowedAttachmentTypes = {
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";
}

async function serializeAttachment(file) {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error("Ukuran file maksimal 2 MB.");
  }
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (allowedAttachmentTypes[extension] !== file.type) {
    throw new Error("Jenis file tidak didukung. Gunakan PDF, dokumen Office, teks, CSV, atau gambar PNG/JPG.");
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("File lampiran gagal dibaca."));
    reader.readAsDataURL(file);
  });
  if (typeof dataUrl !== "string") {
    throw new Error("File lampiran gagal dibaca.");
  }
  return {
    name: file.name,
    mimeType: file.type,
    data: dataUrl.split(",")[1],
  };
}

function SchoolTasks() {
  const { user, apps } = useApp();
  const { id: taskId } = useParams();
  const navigate = useNavigate();
  const isSchool = user?.type === "school";
  const isSuperUser = ["super_user", "superadmin"].includes(user?.role);
  const [tasks, setTasks] = useState([]);
  const [tasksCursor, setTasksCursor] = useState(null);
  const [taskSearchInput, setTaskSearchInput] = useState("");
  const [taskSearch, setTaskSearch] = useState("");
  const [loadedTaskSearch, setLoadedTaskSearch] = useState(null);
  const [taskListRefresh, setTaskListRefresh] = useState(0);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [isLoadingMoreTasks, setIsLoadingMoreTasks] = useState(false);
  const [task, setTask] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [attachment, setAttachment] = useState(null);
  const attachmentInputRef = useRef(null);
  const [editingTask, setEditingTask] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editApplicationId, setEditApplicationId] = useState("");
  const [editTargetUrl, setEditTargetUrl] = useState("");
  const [editAttachment, setEditAttachment] = useState(null);
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [editTaskError, setEditTaskError] = useState("");
  const [isUpdatingTask, setIsUpdatingTask] = useState(false);
  const editAttachmentInputRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [detailError, setDetailError] = useState({ id: null, message: "" });
  const isTaskListLoading = isLoading
    || (isSuperUser && loadedTaskSearch !== taskSearch);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setTaskSearch(taskSearchInput.trim());
    }, 250);
    return () => window.clearTimeout(timeoutId);
  }, [taskSearchInput]);

  useEffect(() => {
    let active = true;
    api.get("/api/school-tasks", {
      params: isSuperUser && taskSearch ? { search: taskSearch } : undefined,
    })
      .then((response) => {
        if (active) {
          setTasks(response.data.tasks || []);
          setTasksCursor(response.data.nextCursor || null);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setTasks([]);
          setTasksCursor(null);
          setError(requestError.response?.data?.error || "Gagal memuat daftar tugas.");
        }
      })
      .finally(() => {
        if (active) {
          setLoadedTaskSearch(taskSearch);
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isSchool, isSuperUser, taskId, taskSearch, taskListRefresh]);

  useEffect(() => {
    if (!taskId) return undefined;

    let active = true;
    api.get(`/api/school-tasks/${taskId}`)
      .then((response) => {
        if (active) {
          setTask(response.data.task);
          setDetailError({ id: null, message: "" });
        }
      })
      .catch((requestError) => {
        if (active) {
          setDetailError({
            id: taskId,
            message: requestError.response?.data?.error || "Gagal memuat detail tugas.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [taskId]);

  const handleCreateTask = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    if (!applicationId && !targetUrl.trim()) {
      setFormError("Pilih aplikasi tujuan atau isi tautan tugas.");
      return;
    }

    let attachmentPayload = null;
    if (attachment) {
      try {
        attachmentPayload = await serializeAttachment(attachment);
      } catch (readError) {
        setFormError(readError.message);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const response = await api.post("/api/school-tasks", {
        title,
        description,
        applicationId,
        targetUrl: targetUrl.trim(),
        attachment: attachmentPayload,
      });
      setSuccess(response.data.message || "Tugas berhasil dikirim ke sekolah.");
      setTitle("");
      setDescription("");
      setApplicationId("");
      setTargetUrl("");
      setAttachment(null);
      if (attachmentInputRef.current) {
        attachmentInputRef.current.value = "";
      }
      setIsLoading(true);
      setTaskListRefresh((current) => current + 1);
    } catch (requestError) {
      setFormError(requestError.response?.data?.error || "Gagal mengirim tugas.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditTask = (item) => {
    setEditingTask(item);
    setEditTitle(item.title);
    setEditDescription(item.description || "");
    setEditApplicationId(item.application_id || "");
    setEditTargetUrl(
      item.application_id && item.target_url === item.application_url
        ? ""
        : item.target_url || "",
    );
    setEditAttachment(null);
    setRemoveExistingAttachment(false);
    setEditTaskError("");
    if (editAttachmentInputRef.current) {
      editAttachmentInputRef.current.value = "";
    }
  };

  const handleUpdateTask = async (event) => {
    event.preventDefault();
    setEditTaskError("");
    if (!editApplicationId && !editTargetUrl.trim()) {
      setEditTaskError("Pilih aplikasi tujuan atau isi tautan tugas.");
      return;
    }

    let attachmentPayload;
    if (editAttachment) {
      try {
        attachmentPayload = await serializeAttachment(editAttachment);
      } catch (readError) {
        setEditTaskError(readError.message);
        return;
      }
    } else if (removeExistingAttachment) {
      attachmentPayload = null;
    }

    const payload = {
      title: editTitle,
      description: editDescription,
      applicationId: editApplicationId,
      targetUrl: editTargetUrl.trim(),
    };
    if (typeof attachmentPayload !== "undefined") {
      payload.attachment = attachmentPayload;
    }

    setIsUpdatingTask(true);
    try {
      const response = await api.patch(`/api/school-tasks/${editingTask.id}`, payload);
      setSuccess(response.data.message || "Tugas berhasil diperbarui.");
      setEditingTask(null);
      setIsLoading(true);
      setTaskListRefresh((current) => current + 1);
    } catch (requestError) {
      setEditTaskError(requestError.response?.data?.error || "Gagal memperbarui tugas.");
    } finally {
      setIsUpdatingTask(false);
    }
  };

  const handleLoadMoreTasks = async () => {
    if (!tasksCursor || isLoadingMoreTasks) return;
    setIsLoadingMoreTasks(true);
    setError("");
    try {
      const response = await api.get("/api/school-tasks", {
        params: {
          limit: LIST_PAGE_SIZE,
          cursor: tasksCursor,
          ...(isSuperUser && taskSearch ? { search: taskSearch } : {}),
        },
      });
      setTasks((current) => [...current, ...(response.data.tasks || [])]);
      setTasksCursor(response.data.nextCursor || null);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Gagal memuat tugas berikutnya.");
    } finally {
      setIsLoadingMoreTasks(false);
    }
  };

  const handleDeleteTask = async (item) => {
    if (!window.confirm(
      `Hapus tugas "${item.title}"? Tugas ini dan status pengerjaan dari semua sekolah akan dihapus.`,
    )) {
      return;
    }

    setDeletingTaskId(item.id);
    setError("");
    setSuccess("");
    try {
      const response = await api.delete(`/api/school-tasks/${item.id}`);
      setSuccess(response.data.message || "Tugas berhasil dihapus.");
      setIsLoading(true);
      setTaskListRefresh((current) => current + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Gagal menghapus tugas.");
    } finally {
      setDeletingTaskId(null);
    }
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
    setFormError("");
    if (attachmentInputRef.current) {
      attachmentInputRef.current.value = "";
    }
  };

  const handleCompleteTask = async () => {
    if (!task) return;
    setIsCompleting(true);
    setError("");
    try {
      await api.patch(`/api/school-tasks/${task.id}/complete`);
      navigate("/tasks");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Gagal memperbarui status tugas.");
    } finally {
      setIsCompleting(false);
    }
  };

  const handleDownloadAttachment = async () => {
    if (!task) return;
    setIsDownloading(true);
    setError("");
    try {
      const response = await api.get(`/api/school-tasks/${task.id}/attachment`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = task.attachment_name || "lampiran-tugas";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Gagal mengunduh lampiran.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (!isSchool && !isSuperUser) {
    return (
      <div className="page-content">
        <div className="empty-state"><h3>Fitur tugas hanya tersedia untuk sekolah dan superadmin.</h3></div>
      </div>
    );
  }

  if (taskId) {
    return (
      <div className="page-content school-task-page">
        <Link className="school-task-back" to="/tasks"><ArrowLeft size={17} /> Kembali ke daftar tugas</Link>
        {detailError.id === taskId ? (
          <div className="empty-state"><h3>{detailError.message}</h3></div>
        ) : error ? (
          <div className="empty-state"><h3>{error}</h3></div>
        ) : !task || String(task.id) !== taskId ? (
          <div className="empty-state"><h3>Memuat tugas...</h3></div>
        ) : (
          <article className="school-task-detail">
            <div className="school-task-detail-heading">
              {isSchool ? (
                <span className={`school-task-status ${task.status === "completed" ? "completed" : "pending"}`}>
                  {task.status === "completed" ? "Selesai" : "Perlu dikerjakan"}
                </span>
              ) : (
                <span className="school-task-status pending">Instruksi tugas</span>
              )}
              <span className="school-task-date">Dikirim {formatDate(task.created_at)}</span>
            </div>
            <h1>{task.title}</h1>
            {task.application_name && <p className="school-task-app">Aplikasi: {task.application_name}</p>}
            {task.description && <p className="school-task-description">{task.description}</p>}

            {task.attachment_name && (
              <button
                type="button"
                className="school-task-attachment"
                onClick={handleDownloadAttachment}
                disabled={isDownloading}
              >
                <FileText size={20} />
                <span>{task.attachment_name}<small>{isDownloading ? "Mengunduh..." : "Unduh lampiran instruksi"}</small></span>
                <Download size={18} />
              </button>
            )}

            {task.target_url && (
              <a className="button button-primary school-task-open" href={task.target_url} target="_blank" rel="noreferrer">
                Buka tempat pengerjaan <ExternalLink size={17} />
              </a>
            )}

            {error && <div className="form-error">{error}</div>}
            {isSchool && task.status === "pending" && (
              <div className="school-task-complete-row">
                <p>Setelah menyelesaikan tugas di aplikasi tujuan, tandai tugas ini selesai.</p>
                <Button type="button" disabled={isCompleting} onClick={handleCompleteTask}>
                  <CheckCircle2 size={17} />
                  {isCompleting ? "Menyimpan..." : "Tandai selesai"}
                </Button>
              </div>
            )}
            {isSchool && task.status === "completed" && (
              <div className="school-task-complete-message"><CheckCircle2 size={18} /> Tugas ini sudah ditandai selesai.</div>
            )}
          </article>
        )}
      </div>
    );
  }

  return (
    <div className="page-content school-task-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">{isSuperUser ? "Administrasi sekolah" : `Akun Sekolah · NPSN ${user.npsn}`}</span>
          <h1>{isSuperUser ? "Kelola Tugas Sekolah" : "Notifikasi Tugas"}</h1>
          <p>
            {isSuperUser
              ? "Kirim pengingat tugas dan instruksi ke semua sekolah aktif."
              : "Tugas yang belum selesai akan tetap muncul sebagai pengingat."}
          </p>
        </div>
      </div>

      {error && <div className="form-error school-task-message">{error}</div>}
      {success && <div className="form-success school-task-message"><CheckCircle2 size={17} /> {success}</div>}

      {isSuperUser && (
        <form className="school-task-form" onSubmit={handleCreateTask}>
          <div className="school-task-section-title"><Plus size={19} /><h2>Buat tugas baru</h2></div>
          {formError && <div className="form-error">{formError}</div>}

          <label className="school-task-field">
            Judul tugas <span>*</span>
            <input maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} required disabled={isSubmitting} placeholder="Contoh: Lengkapi data laporan semester" />
          </label>

          <label className="school-task-field">
            Deskripsi / instruksi <small>Opsional</small>
            <textarea maxLength={10000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} disabled={isSubmitting} placeholder="Jelaskan apa yang perlu dikerjakan sekolah." />
          </label>

          <label className="school-task-field">
            Aplikasi tujuan <small>Opsional jika tautan tugas diisi</small>
            <select value={applicationId} onChange={(event) => setApplicationId(event.target.value)} disabled={isSubmitting}>
              <option value="">Pilih aplikasi</option>
              {apps.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}
            </select>
          </label>

          <label className="school-task-field">
            Tautan khusus ke tugas <small>Opsional; jika diisi akan menggantikan URL aplikasi</small>
            <input type="url" value={targetUrl} onChange={(event) => setTargetUrl(event.target.value)} disabled={isSubmitting} placeholder="https://contoh.go.id/form-tugas" />
          </label>

          <div className="school-task-field">
            <label htmlFor="school-task-attachment">
              File instruksi / lampiran <small>Opsional, maksimal 2 MB</small>
            </label>
            <input
              ref={attachmentInputRef}
              id="school-task-attachment"
              type="file"
              accept=".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg"
              onChange={(event) => {
                setAttachment(event.target.files?.[0] || null);
                setFormError("");
              }}
              disabled={isSubmitting}
            />
            {attachment && (
              <div className="school-task-selected-file">
                <small>{attachment.name}</small>
                <button
                  type="button"
                  onClick={handleRemoveAttachment}
                  disabled={isSubmitting}
                  aria-label={`Hapus file ${attachment.name}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Hapus file
                </button>
              </div>
            )}
          </div>

          <div className="school-task-form-footer">
            <p>Tugas akan dikirim ke semua sekolah berstatus aktif. Judul dan tujuan (aplikasi atau tautan) wajib tersedia.</p>
            <Button type="submit" disabled={isSubmitting}>
              <Bell size={17} /> {isSubmitting ? "Mengirim..." : "Kirim tugas"}
            </Button>
          </div>
        </form>
      )}

      <section className="school-task-list-section">
        <div className="school-task-section-title">
          <ClipboardList size={19} />
          <h2>{isSuperUser ? "Tugas terkirim" : "Daftar tugas"}</h2>
        </div>
        {isSuperUser && (
          <label className="school-task-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              maxLength={200}
              value={taskSearchInput}
              onChange={(event) => {
                setTaskSearchInput(event.target.value);
                setError("");
              }}
              placeholder="Cari judul, deskripsi, atau aplikasi..."
              aria-label="Cari tugas terkirim"
            />
          </label>
        )}
        {isTaskListLoading ? (
          <div className="empty-state"><h3>Memuat daftar tugas...</h3></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <Bell size={25} />
            <h3>{isSuperUser
              ? taskSearch ? "Tugas tidak ditemukan" : "Belum ada tugas yang dikirim"
              : "Belum ada tugas untuk sekolah"}</h3>
            <p>{isSuperUser
              ? taskSearch ? "Coba kata kunci pencarian lain." : "Tugas yang dikirim akan muncul di sini."
              : "Tugas baru dari superadmin akan muncul di sini."}</p>
          </div>
        ) : (
          <div className="school-task-list">
            {tasks.map((item) => {
              const taskContents = (
                <>
                  <span className={`school-task-list-icon ${item.status === "completed" ? "completed" : "pending"}`}>
                    {item.status === "completed" ? <CheckCircle2 size={19} /> : <Bell size={19} />}
                  </span>
                  <span className="school-task-list-copy">
                    <strong>{item.title}</strong>
                    <span>{isSuperUser
                      ? `${item.completed_count || 0} dari ${item.recipient_count || 0} sekolah menandai selesai`
                      : `${item.application_name ? `${item.application_name} · ` : ""}${formatDate(item.created_at)}${item.attachment_name ? " · Ada lampiran" : ""}`}</span>
                  </span>
                  {isSchool && (
                    <span className={`school-task-status ${item.status === "completed" ? "completed" : "pending"}`}>
                      {item.status === "completed" ? "Selesai" : "Belum selesai"}
                    </span>
                  )}
                  <ArrowRight size={17} />
                </>
              );

              return isSchool ? (
                <div className="school-task-list-item" key={item.id}>
                  <a className="school-task-list-primary" href={item.target_url} target="_blank" rel="noreferrer">
                    {taskContents}
                  </a>
                  <Link className="school-task-detail-link" to={`/tasks/${item.id}`} aria-label={`Lihat instruksi ${item.title}`} title="Lihat instruksi dan tandai selesai">
                    <ClipboardList size={18} />
                  </Link>
                </div>
              ) : (
                <div className="school-task-list-item" key={item.id}>
                  <Link className="school-task-list-primary" to={`/tasks/${item.id}`}>
                    {taskContents}
                  </Link>
                  <button
                    type="button"
                    className="school-task-edit-button"
                    onClick={() => handleOpenEditTask(item)}
                    disabled={deletingTaskId !== null}
                    aria-label={`Edit tugas ${item.title}`}
                    title="Edit tugas"
                  >
                    <Pencil size={18} aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="school-task-delete-button"
                    onClick={() => handleDeleteTask(item)}
                    disabled={deletingTaskId !== null}
                    aria-label={`Hapus tugas ${item.title}`}
                    title="Hapus tugas"
                  >
                    <Trash2 size={18} aria-hidden="true" />
                    {deletingTaskId === item.id ? "Menghapus..." : "Hapus"}
                  </button>
                </div>
              );
            })}
            {tasksCursor && (
              <div className="pagination-footer">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isLoadingMoreTasks}
                  onClick={handleLoadMoreTasks}
                >
                  {isLoadingMoreTasks ? "Memuat..." : "Muat lebih banyak"}
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      {editingTask && (
        <div
          className="modal-overlay school-task-edit-overlay"
          onClick={() => !isUpdatingTask && setEditingTask(null)}
        >
          <section
            className="modal-card school-task-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="school-task-edit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header school-task-edit-heading">
              <div>
                <h3 id="school-task-edit-title">Edit tugas</h3>
                <p>{editingTask.title}</p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setEditingTask(null)}
                disabled={isUpdatingTask}
                aria-label="Tutup edit tugas"
              >
                <X size={20} />
              </button>
            </div>
            <form className="school-task-edit-form" onSubmit={handleUpdateTask}>
              <div className="school-task-edit-body">
                {editTaskError && <div className="form-error" role="alert">{editTaskError}</div>}
                <label className="school-task-field">
                  Judul tugas <span>*</span>
                  <input
                    maxLength={255}
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    required
                    disabled={isUpdatingTask}
                  />
                </label>
                <label className="school-task-field">
                  Deskripsi / instruksi <small>Opsional</small>
                  <textarea
                    maxLength={10000}
                    rows={4}
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    disabled={isUpdatingTask}
                  />
                </label>
                <label className="school-task-field">
                  Aplikasi tujuan <small>Opsional jika tautan tugas diisi</small>
                  <select
                    value={editApplicationId}
                    onChange={(event) => setEditApplicationId(event.target.value)}
                    disabled={isUpdatingTask}
                  >
                    <option value="">Pilih aplikasi</option>
                    {apps.map((app) => (
                      <option key={app.id} value={app.id}>{app.name}</option>
                    ))}
                  </select>
                </label>
                <label className="school-task-field">
                  Tautan khusus ke tugas <small>Opsional</small>
                  <input
                    type="url"
                    value={editTargetUrl}
                    onChange={(event) => setEditTargetUrl(event.target.value)}
                    disabled={isUpdatingTask}
                    placeholder="https://contoh.go.id/form-tugas"
                  />
                </label>
                <div className="school-task-field">
                  <label htmlFor="edit-school-task-attachment">
                    Lampiran <small>Opsional, maksimal 2 MB</small>
                  </label>
                  {editingTask.attachment_name && (
                    <div className="school-task-selected-file">
                      <small>
                        {removeExistingAttachment
                          ? `Lampiran akan dihapus: ${editingTask.attachment_name}`
                          : `Lampiran saat ini: ${editingTask.attachment_name}`}
                      </small>
                      <button
                        type="button"
                        onClick={() => setRemoveExistingAttachment((current) => !current)}
                        disabled={isUpdatingTask}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        {removeExistingAttachment ? "Batal hapus" : "Hapus lampiran"}
                      </button>
                    </div>
                  )}
                  <input
                    ref={editAttachmentInputRef}
                    id="edit-school-task-attachment"
                    type="file"
                    accept=".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg"
                    onChange={(event) => {
                      setEditAttachment(event.target.files?.[0] || null);
                      setRemoveExistingAttachment(false);
                      setEditTaskError("");
                    }}
                    disabled={isUpdatingTask}
                  />
                  {editAttachment && (
                    <div className="school-task-selected-file">
                      <small>{editAttachment.name}</small>
                      <button
                        type="button"
                        onClick={() => {
                          setEditAttachment(null);
                          if (editAttachmentInputRef.current) {
                            editAttachmentInputRef.current.value = "";
                          }
                        }}
                        disabled={isUpdatingTask}
                        aria-label={`Batalkan file pengganti ${editAttachment.name}`}
                      >
                        <X size={16} aria-hidden="true" />
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="school-task-edit-footer">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setEditingTask(null)}
                  disabled={isUpdatingTask}
                >
                  Batal
                </button>
                <Button type="submit" disabled={isUpdatingTask}>
                  {isUpdatingTask ? "Menyimpan..." : "Simpan perubahan"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default SchoolTasks;
