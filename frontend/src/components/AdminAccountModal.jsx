import { useState } from "react";
import { AlertCircle, ShieldPlus, X } from "../material-icons";
import AdminDepartmentSelect from "./AdminDepartmentSelect";
import api from "../api";

export default function AdminAccountModal({ onClose, onCreated }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const { data } = await api.post("/api/users/admins", {
        fullName: fullName.trim(),
        email: email.trim(),
        department: department.trim(),
      });
      onCreated?.(data);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Gagal membuat akun admin.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={() => !isSubmitting && onClose()}>
      <section
        className="modal-card admin-account-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-account-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div className="admin-account-heading">
            <ShieldPlus size={22} />
            <div>
              <h3 id="admin-account-title">Buat Akun Admin</h3>
              <p>Password sementara akan dikirim ke email.</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <form className="admin-account-form" onSubmit={handleSubmit}>
          <label>
            Nama lengkap
            <input
              type="text"
              autoComplete="name"
              minLength={2}
              maxLength={255}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Contoh: Budi Santoso"
              required
              disabled={isSubmitting}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              maxLength={255}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@contoh.go.id"
              required
              disabled={isSubmitting}
            />
          </label>
          <AdminDepartmentSelect
            value={department}
            onChange={setDepartment}
            disabled={isSubmitting}
          />
          <p className="admin-account-note">
            Admin baru aktif setelah dibuat dan wajib mengganti password sementara saat login pertama.
            Admin dapat menambah aplikasi dan mengubah statusnya, tetapi tidak dapat mengelola akun sekolah.
          </p>
          {error && (
            <div className="form-error" role="alert">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          <div className="admin-account-footer">
            <button type="button" className="btn-cancel" disabled={isSubmitting} onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn-save-changes" disabled={isSubmitting}>
              <ShieldPlus size={16} />
              {isSubmitting ? "Membuat akun..." : "Buat Akun Admin"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
