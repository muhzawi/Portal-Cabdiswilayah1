import { useCallback, useEffect, useId, useState } from "react";
import { Plus, X } from "../material-icons";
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
  const [isSaving, setIsSaving] = useState(false);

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
    onChange(previousDepartment);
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
    </div>
  );
}
