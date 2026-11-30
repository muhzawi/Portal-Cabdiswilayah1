import { useCallback, useEffect, useId, useState } from "react";
import { Plus, Trash2, X } from "../material-icons";
import api from "../api";

const ADD_DEPARTMENT_OPTION = "__add_department__";

export default function AdminDepartmentSelect({
  value,
  onChange,
  disabled = false,
}) {
  const selectId = useId();
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [previousDepartment, setPreviousDepartment] = useState("");
  const [newDepartment, setNewDepartment] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isManaging, setIsManaging] = useState(false);
  const [deletingDepartment, setDeletingDepartment] = useState("");

  const loadDepartments = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
      setLoadError("");
    }
    try {
      const { data } = await api.get("/api/users/admin-departments");
      setDepartments(data.departments || []);
    } catch (error) {
      setLoadError(error.response?.data?.error || "Gagal memuat daftar divisi.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/api/users/admin-departments")
      .then(({ data }) => {
        if (active) setDepartments(data.departments || []);
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.response?.data?.error || "Gagal memuat daftar divisi.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSelection = (event) => {
    if (event.target.value === ADD_DEPARTMENT_OPTION) {
      setPreviousDepartment(value);
      onChange("");
      setNewDepartment("");
      setSaveError("");
      setSaveMessage("");
      setIsAdding(true);
      return;
    }
    onChange(event.target.value);
  };

  const handleAddDepartment = async () => {
    const name = newDepartment.trim();
    if (!name || name.length > 255) {
      setSaveError("Nama divisi wajib diisi dan maksimal 255 karakter.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    setSaveMessage("");
    try {
      const { data } = await api.post("/api/users/admin-departments", { name });
      setDepartments((current) => [...current, data.department].sort((a, b) => a.localeCompare(b)));
      onChange(data.department);
      setIsAdding(false);
      setNewDepartment("");
    } catch (error) {
      setSaveError(error.response?.data?.error || "Gagal menambahkan divisi.");
      if (error.response?.status === 409) {
        await loadDepartments();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelAdd = () => {
    setIsAdding(false);
    setNewDepartment("");
    setSaveError("");
    setSaveMessage("");
    onChange(previousDepartment);
  };

  const handleDeleteDepartment = async (department) => {
    if (!window.confirm(
      `Hapus divisi "${department}"? Bagian akun admin yang memakai divisi ini akan dikosongkan.`,
    )) {
      return;
    }

    setDeletingDepartment(department);
    setSaveError("");
    setSaveMessage("");
    try {
      const { data } = await api.delete(
        `/api/users/admin-departments/${encodeURIComponent(department)}`,
      );
      setDepartments((current) => current.filter((item) => item !== department));
      if (value === department) {
        onChange("");
      }
      setSaveMessage(data.message);
    } catch (error) {
      setSaveError(error.response?.data?.error || "Gagal menghapus divisi.");
    } finally {
      setDeletingDepartment("");
    }
  };

  return (
    <div className="admin-department-picker">
      <label htmlFor={selectId}>Bagian / Bidang Admin</label>
      <select
        id={selectId}
        value={isAdding ? "" : value}
        onChange={handleSelection}
        disabled={disabled || isLoading || isAdding}
        required
      >
        <option value="">
          {isLoading ? "Memuat divisi..." : "Pilih divisi"}
        </option>
        {value && !departments.includes(value) && (
          <option value={value}>{value}</option>
        )}
        {departments.map((department) => (
          <option key={department} value={department}>{department}</option>
        ))}
        <option value={ADD_DEPARTMENT_OPTION}>+ Tambahkan divisi baru</option>
      </select>

      {loadError && (
        <div className="admin-department-error" role="alert">
          <span>{loadError}</span>
          <button type="button" onClick={() => loadDepartments(true)} disabled={isLoading}>
            Coba lagi
          </button>
        </div>
      )}

      <button
        type="button"
        className="admin-department-manage-toggle"
        onClick={() => setIsManaging((current) => !current)}
        disabled={disabled || isLoading || departments.length === 0}
        aria-expanded={isManaging}
      >
        {isManaging ? "Sembunyikan daftar divisi" : "Kelola / hapus divisi"}
      </button>

      {isManaging && departments.length > 0 && (
        <ul className="admin-department-list" aria-label="Daftar divisi">
          {departments.map((department) => (
            <li key={department}>
              <span>{department}</span>
              <button
                type="button"
                className="admin-department-delete"
                onClick={() => handleDeleteDepartment(department)}
                disabled={disabled || Boolean(deletingDepartment)}
                aria-label={`Hapus divisi ${department}`}
                title={`Hapus divisi ${department}`}
              >
                <Trash2 size={16} aria-hidden="true" />
                {deletingDepartment === department ? "Menghapus..." : "Hapus"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {isAdding && (
        <div className="admin-department-add">
          <input
            type="text"
            maxLength={255}
            autoFocus
            value={newDepartment}
            onChange={(event) => setNewDepartment(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleAddDepartment();
              }
            }}
            placeholder="Masukkan nama divisi baru"
            aria-label="Nama divisi baru"
            disabled={isSaving}
          />
          <button
            type="button"
            className="btn-save-changes"
            onClick={handleAddDepartment}
            disabled={isSaving || !newDepartment.trim()}
          >
            <Plus size={15} /> {isSaving ? "Menyimpan..." : "Tambah"}
          </button>
          <button
            type="button"
            className="btn-cancel"
            onClick={handleCancelAdd}
            disabled={isSaving}
            aria-label="Batal tambah divisi"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {saveError && <div className="admin-department-error" role="alert">{saveError}</div>}
      {saveMessage && <div className="admin-department-success" role="status">{saveMessage}</div>}
    </div>
  );
}
