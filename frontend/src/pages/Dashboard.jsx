import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Grid2X2,
  Search,
  CheckCircle,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Plus,
  PlusCircle,
  Pencil,
  Save,
  GraduationCap,
  KeyRound,
  FileSpreadsheet,
  BookOpen,
  ShieldPlus,
  AutoAwesome,
  Schedule,
} from "../material-icons";
import { useApp } from "../context/AppContext";
import AdminAccountModal from "../components/AdminAccountModal";
import AdminDepartmentSelect from "../components/AdminDepartmentSelect";
import AppCard from "../components/AppCard";
import AppFormModal from "../components/AppFormModal";
import SchoolExcelImportModal from "../components/SchoolExcelImportModal";
import SchoolImportGuideModal from "../components/SchoolImportGuideModal";
import Button from "../components/ui/Button";
import api from "../api";
import { getAppIcon } from "../constants";

const LIST_PAGE_SIZE = 50;

function Dashboard() {
  const { user, apps } = useApp();
  const [schoolEmail, setSchoolEmail] = useState("");
  const [schoolEmailMessage, setSchoolEmailMessage] = useState("");
  const [schoolEmailError, setSchoolEmailError] = useState("");
  const [sendingSchoolEmail, setSendingSchoolEmail] = useState(false);
  const location = useLocation();

  // Tab aktif disinkronkan dengan query parameter ?tab=monitoring atau ?tab=schools
  const tabParam = new URLSearchParams(location.search).get("tab");
  const activeTab = tabParam === "monitoring" ? "monitoring" 
    : tabParam === "schools" ? "schools" 
    : "overview";

  // State Monitoring Pengguna (Super User)
  const [usersList, setUsersList] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isLoadingMoreUsers, setIsLoadingMoreUsers] = useState(false);
  const [usersCursor, setUsersCursor] = useState(null);
  const [hasMoreUsers, setHasMoreUsers] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const usersRequestId = useRef(0);
  const [usersError, setUsersError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [selectedUser, setSelectedUser] = useState(null);
  const [toastMessage, setToastMessage] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [showAdminAccountModal, setShowAdminAccountModal] = useState(false);
  const [sendingAdminPasswordId, setSendingAdminPasswordId] = useState("");

  // State Kelola Sekolah (Super User)
  const [schoolsList, setSchoolsList] = useState([]);
  const [isLoadingSchools, setIsLoadingSchools] = useState(false);
  const [isLoadingMoreSchools, setIsLoadingMoreSchools] = useState(false);
  const [schoolsCursor, setSchoolsCursor] = useState(null);
  const [hasMoreSchools, setHasMoreSchools] = useState(false);
  const [schoolStats, setSchoolStats] = useState({
    approved: 0,
    pending: 0,
    rejected: 0,
  });
  const schoolsRequestId = useRef(0);
  const [schoolsError, setSchoolsError] = useState("");
  const [schoolSearchQuery, setSchoolSearchQuery] = useState("");
  const [debouncedSchoolSearch, setDebouncedSchoolSearch] = useState("");
  const [schoolStatusFilter, setSchoolStatusFilter] = useState("semua");
  
  // Modal Tambah Sekolah
  const [showAddSchoolModal, setShowAddSchoolModal] = useState(false);
  const [showSchoolExcelModal, setShowSchoolExcelModal] = useState(false);
  const [showSchoolImportGuide, setShowSchoolImportGuide] = useState(false);
  const [newSchoolNpsn, setNewSchoolNpsn] = useState("");
  const [newSchoolName, setNewSchoolName] = useState("");
  const [newSchoolEmail, setNewSchoolEmail] = useState("");
  const [newSchoolPhone, setNewSchoolPhone] = useState("");
  const [isAddingSchool, setIsAddingSchool] = useState(false);
  const [addSchoolError, setAddSchoolError] = useState("");
  
  // Modal Edit Sekolah
  const [editingSchool, setEditingSchool] = useState(null);
  const [editSchoolName, setEditSchoolName] = useState("");
  const [editSchoolStatus, setEditSchoolStatus] = useState("approved");
  const [editSchoolApps, setEditSchoolApps] = useState([]);
  const [editSchoolAppAccessMode, setEditSchoolAppAccessMode] = useState("all");
  const [isSavingSchool, setIsSavingSchool] = useState(false);
  
  const [sendingSchoolPasswordId, setSendingSchoolPasswordId] = useState("");
  
  // Modal Hapus Sekolah
  const [deletingSchool, setDeletingSchool] = useState(null);
  const [isDeletingSchool, setIsDeletingSchool] = useState(false);

  // State aplikasi untuk pilihan akses user
  const [allAppsList, setAllAppsList] = useState([]);

  // State Modal Tambah/Edit Aplikasi
  const [showAppModal, setShowAppModal] = useState(false);
  const [appToEdit, setAppToEdit] = useState(null);

  const handleOpenAddApp = () => {
    setAppToEdit(null);
    setShowAppModal(true);
  };

  const handleOpenEditApp = (app) => {
    setAppToEdit(app);
    setShowAppModal(true);
  };

  const isSuperUser = user?.role === "super_user";

  const submitSchoolEmail = async (event) => {
    event.preventDefault();
    setSendingSchoolEmail(true);
    setSchoolEmailError("");
    setSchoolEmailMessage("");
    try {
      const response = await api.post("/auth/school/request-link", { npsn: user.npsn, email: schoolEmail.trim() });
      setSchoolEmailMessage(response.data.message || "Tautan verifikasi dikirim ke email sekolah.");
    } catch (error) {
      setSchoolEmailError(error.response?.data?.error || "Tautan verifikasi gagal dikirim.");
    } finally {
      setSendingSchoolEmail(false);
    }
  };

  // Fetch users jika Super User berada di tab Monitoring
  const fetchUsers = useCallback(async ({ cursor = null, append = false } = {}) => {
    if (!isSuperUser) return;
    const requestId = ++usersRequestId.current;
    if (append) setIsLoadingMoreUsers(true);
    else setIsLoadingUsers(true);
    if (!append) setUsersError("");
    try {
      const res = await api.get("/api/users", {
        params: {
          limit: LIST_PAGE_SIZE,
          cursor: cursor || undefined,
          q: debouncedSearchQuery || undefined,
          status: statusFilter === "semua" ? undefined : statusFilter,
        },
      });
      if (requestId !== usersRequestId.current) return;
      const users = res.data?.users || [];
      setUsersList((current) => append ? [...current, ...users] : users);
      setUsersCursor(res.data?.nextCursor || null);
      setHasMoreUsers(Boolean(res.data?.nextCursor));
      setPendingCount(Number(res.data?.pendingCount || 0));
    } catch (err) {
      if (requestId === usersRequestId.current) {
        setUsersError(err.response?.data?.error || "Gagal memuat daftar pengguna.");
      }
    } finally {
      if (requestId === usersRequestId.current) {
        setIsLoadingUsers(false);
        setIsLoadingMoreUsers(false);
      }
    }
  }, [debouncedSearchQuery, isSuperUser, statusFilter]);

  // Fetch schools jika Super User
  const fetchSchools = useCallback(async ({ cursor = null, append = false } = {}) => {
    if (!isSuperUser) return;
    const requestId = ++schoolsRequestId.current;
    if (append) setIsLoadingMoreSchools(true);
    else setIsLoadingSchools(true);
    if (!append) setSchoolsError("");
    try {
      const res = await api.get("/api/schools", {
        params: {
          limit: LIST_PAGE_SIZE,
          cursor: cursor || undefined,
          q: debouncedSchoolSearch || undefined,
          status: schoolStatusFilter === "semua" ? undefined : schoolStatusFilter,
        },
      });
      if (requestId !== schoolsRequestId.current) return;
      const schools = res.data?.schools || [];
      setSchoolsList((current) => append ? [...current, ...schools] : schools);
      setSchoolsCursor(res.data?.nextCursor || null);
      setHasMoreSchools(Boolean(res.data?.nextCursor));
      setSchoolStats(res.data?.stats || { approved: 0, pending: 0, rejected: 0 });
    } catch (err) {
      if (requestId === schoolsRequestId.current) {
        setSchoolsError(err.response?.data?.error || "Gagal memuat daftar sekolah.");
      }
    } finally {
      if (requestId === schoolsRequestId.current) {
        setIsLoadingSchools(false);
        setIsLoadingMoreSchools(false);
      }
    }
  }, [debouncedSchoolSearch, isSuperUser, schoolStatusFilter]);

  // Debounce school search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSchoolSearch(schoolSearchQuery), 300);
    return () => clearTimeout(timer);
  }, [schoolSearchQuery]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const selectedTab = params.get("tab");
    const searchFromUrl = params.get("search") || "";
    if (selectedTab === "monitoring") {
      setSearchQuery(searchFromUrl);
      setDebouncedSearchQuery(searchFromUrl);
      setStatusFilter("semua");
    } else if (selectedTab === "schools") {
      setSchoolSearchQuery(searchFromUrl);
      setDebouncedSchoolSearch(searchFromUrl);
      setSchoolStatusFilter("semua");
    }
  }, [location.search, location.key]);

  const filteredSchools = schoolsList;

  // Handler: Add School
  const handleAddSchool = async (e) => {
    e.preventDefault();
    if (
      !newSchoolNpsn.trim()
      || !newSchoolName.trim()
      || !newSchoolEmail.trim()
      || !newSchoolPhone.trim()
    ) {
      setAddSchoolError("NPSN, nama sekolah, email, dan nomor telepon wajib diisi.");
      return;
    }
    setIsAddingSchool(true);
    setAddSchoolError("");
    try {
      const res = await api.post("/api/schools", {
        npsn: newSchoolNpsn.trim(),
        name: newSchoolName.trim(),
        email: newSchoolEmail.trim(),
        phone: newSchoolPhone.trim(),
      });
      const message = res.data?.message || "Sekolah berhasil ditambahkan!";
      if (res.data?.notificationSent === false) {
        alert(message);
      } else {
        setToastMessage(message);
      }
      setShowAddSchoolModal(false);
      setNewSchoolNpsn("");
      setNewSchoolName("");
      setNewSchoolEmail("");
      setNewSchoolPhone("");
      fetchSchools();
    } catch (err) {
      setAddSchoolError(err.response?.data?.error || "Gagal menambahkan sekolah.");
    } finally {
      setIsAddingSchool(false);
    }
  };

  // Handler: Open Edit School
  const handleOpenEditSchool = (school) => {
    setEditingSchool(school);
    setEditSchoolName(school.name || "");
    setEditSchoolStatus(school.status || "approved");
    const mode = school.app_access_mode || "selected";
    const selectedApps = Array.isArray(school.app_access) ? [...school.app_access] : [];
    setEditSchoolAppAccessMode(mode);
    setEditSchoolApps(mode === "all" ? availableApps.map((app) => app.id) : selectedApps);
  };

  // Handler: Toggle School App
  const handleToggleSchoolApp = (appId) => {
    const nextApps = editSchoolApps.includes(appId)
      ? editSchoolApps.filter((id) => id !== appId)
      : [...editSchoolApps, appId];
    setEditSchoolApps(nextApps);
    setEditSchoolAppAccessMode(
      nextApps.length === availableApps.length ? "all" : "selected",
    );
  };

  const handleSelectAllSchoolApps = () => {
    setEditSchoolApps(availableApps.map((app) => app.id));
    setEditSchoolAppAccessMode("all");
  };

  const handleClearAllSchoolApps = () => {
    setEditSchoolApps([]);
    setEditSchoolAppAccessMode("selected");
  };

  // Handler: Save School Changes
  const handleSaveSchoolChanges = async () => {
    if (!editingSchool) return;
    setIsSavingSchool(true);
    try {
      await api.patch(`/api/schools/${editingSchool.npsn}`, {
        name: editSchoolName.trim(),
        status: editSchoolStatus,
      });
      await api.put(`/api/schools/${editingSchool.npsn}/app-access`, {
        mode: editSchoolAppAccessMode,
        applicationIds: editSchoolAppAccessMode === "all" ? [] : editSchoolApps,
      });
      setToastMessage(`Perubahan untuk sekolah "${editSchoolName}" berhasil disimpan!`);
      setEditingSchool(null);
      fetchSchools();
    } catch (err) {
      alert(err.response?.data?.error || "Gagal menyimpan perubahan.");
    } finally {
      setIsSavingSchool(false);
    }
  };

  const handleSendSchoolTemporaryPassword = async (school) => {
    const action = school.password_change_required
      ? "mengirim ulang password sementara"
      : "mereset password dan mengeluarkan sesi sekolah yang sedang aktif";
    if (!window.confirm(`Lanjutkan ${action} untuk ${school.name}?`)) return;

    setSendingSchoolPasswordId(school.npsn);
    try {
      const { data } = await api.post(
        `/api/schools/${school.npsn}/send-temporary-password`,
      );
      setToastMessage(data?.message || "Password sementara dikirim ke email sekolah.");
      fetchSchools();
    } catch (err) {
      alert(err.response?.data?.error || "Gagal mengirim password sementara.");
    } finally {
      setSendingSchoolPasswordId("");
    }
  };

  // Handler: Delete School
  const handleDeleteSchool = async () => {
    if (!deletingSchool) return;
    setIsDeletingSchool(true);
    try {
      const res = await api.delete(`/api/schools/${deletingSchool.npsn}`);
      setToastMessage(res.data?.message || `Sekolah ${deletingSchool.name} berhasil dihapus.`);
      setDeletingSchool(null);
      fetchSchools();
    } catch (err) {
      alert(err.response?.data?.error || "Gagal menghapus sekolah.");
    } finally {
      setIsDeletingSchool(false);
    }
  };

  useEffect(() => {
    if (isSuperUser) {
      api
        .get("/api/public-apps")
        .then((res) => setAllAppsList(res.data?.applications || []))
        .catch(() => {});
    }
  }, [isSuperUser]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchSchools();
  }, [fetchSchools]);

  const availableApps = allAppsList.length > 0 ? allAppsList : apps;
  const [selectedCategory, setSelectedCategory] = useState("");

  const groupedAvailableApps = useMemo(() => {
    const groups = {};
    availableApps.forEach((app) => {
      const cat = app.category || "Lainnya";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(app);
    });
    return groups;
  }, [availableApps]);

  const categorySummaries = useMemo(
    () =>
      Object.entries(groupedAvailableApps).map(([name, categoryApps]) => ({
        name,
        apps: categoryApps,
        Icon: getAppIcon(name),
      })),
    [groupedAvailableApps],
  );

  useEffect(() => {
    if (
      selectedCategory &&
      !categorySummaries.some((category) => category.name === selectedCategory)
    ) {
      setSelectedCategory("");
    }
  }, [categorySummaries, selectedCategory]);

  const selectedCategoryApps =
    categorySummaries.find((category) => category.name === selectedCategory)
      ?.apps || [];

  // State Edit Pengguna dengan fitur Save Changes
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    role: "medium_user",
    status: "approved",
    appAccess: [],
    department: "",
  });
  const [isSavingUser, setIsSavingUser] = useState(false);

  const handleOpenEditUser = (targetUser) => {
    setEditingUser(targetUser);
    setEditForm({
      role: targetUser.role || "medium_user",
      status: targetUser.status || "approved",
      appAccess: Array.isArray(targetUser.app_access)
        ? [...targetUser.app_access]
        : [],
      department: targetUser.institution || "",
    });
  };

  const handleToggleAppInEdit = (appId) => {
    setEditForm((prev) => {
      const exists = prev.appAccess.includes(appId);
      const nextAccess = exists
        ? prev.appAccess.filter((id) => id !== appId)
        : [...prev.appAccess, appId];
      return { ...prev, appAccess: nextAccess };
    });
  };

  const handleSelectAllApps = () => {
    setEditForm((prev) => ({
      ...prev,
      appAccess: availableApps.map((a) => a.id),
    }));
  };

  const handleClearAllApps = () => {
    setEditForm((prev) => ({
      ...prev,
      appAccess: [],
    }));
  };

  const handleSaveUserChanges = async () => {
    if (!editingUser) return;
    if (editForm.role === "admin" && !editForm.department.trim()) {
      alert("Bagian admin wajib diisi.");
      return;
    }
    setIsSavingUser(true);
    try {
      const { role, status, appAccess, department } = editForm;

      // 1. Simpan perubahan Role jika ada perubahan
      if (role !== editingUser.role) {
        await api.patch(`/api/users/${editingUser.id}/role`, { role });
      }

      // 2. Simpan perubahan Hak Akses Aplikasi
      const newAccess = ["super_user", "admin"].includes(role) ? [] : appAccess;
      await api.put(`/api/users/${editingUser.id}/app-access`, {
        applicationIds: newAccess,
      });
      if (role === "admin" && department.trim() !== editingUser.institution) {
        await api.patch(`/api/users/${editingUser.id}/admin-profile`, {
          department: department.trim(),
        });
      }

      // 3. Simpan perubahan Status jika ada perubahan
      if (status !== editingUser.status) {
        if (status === "approved" && editingUser.status !== "approved") {
          await api.patch(`/api/users/${editingUser.id}/approve`);
        } else if (status === "rejected" && editingUser.status !== "rejected") {
          await api.patch(`/api/users/${editingUser.id}/reject`);
        }
      }

      setToastMessage(
        `Perubahan hak akses dan data untuk "${editingUser.full_name}" berhasil disimpan!`,
      );
      await fetchUsers();
      setEditingUser(null);
    } catch (err) {
      alert(
        err.response?.data?.error ||
          "Gagal menyimpan perubahan pengguna. Silakan coba lagi.",
      );
    } finally {
      setIsSavingUser(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const filteredUsers = usersList;

  const handleApprove = async (id) => {
    setActionLoadingId(id);
    try {
      const res = await api.patch(`/api/users/${id}/approve`);
      setToastMessage(res.data?.message || "Akun berhasil disetujui!");
      fetchUsers();
      if (selectedUser?.id === id) {
        setSelectedUser((prev) =>
          prev ? { ...prev, status: "approved" } : null,
        );
      }
    } catch (err) {
      alert(err.response?.data?.error || "Gagal menyetujui pengguna.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAppAccessChange = async (targetUser, newAccessArray) => {
    if (targetUser.role === "super_user") {
      alert(
        "Super User secara otomatis memiliki akses penuh ke seluruh aplikasi.",
      );
      return;
    }

    setActionLoadingId(targetUser.id);
    try {
      await api.put(`/api/users/${targetUser.id}/app-access`, {
        applicationIds: newAccessArray,
      });

      const appNames = newAccessArray
        .map((id) => availableApps.find((a) => a.id === id)?.name || id)
        .join(", ");

      setToastMessage(
        `Akses aplikasi untuk ${targetUser.full_name} berhasil diperbarui: ${appNames || "Tanpa Akses"}`,
      );

      fetchUsers();

      if (selectedUser?.id === targetUser.id) {
        setSelectedUser((prev) =>
          prev ? { ...prev, app_access: newAccessArray } : null,
        );
      }
    } catch (err) {
      alert(
        err.response?.data?.error ||
          "Gagal memperbarui akses aplikasi pengguna.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id, userName) => {
    if (id === user.id) {
      alert("Anda tidak dapat menghapus akun Anda sendiri.");
      return;
    }
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus akun ${userName || "pengguna ini"} secara permanen?`,
      )
    ) {
      return;
    }
    setActionLoadingId(id);
    try {
      const res = await api.delete(`/api/users/${id}`);
      setToastMessage(
        res.data?.message || "Akun pengguna berhasil dihapus secara permanen.",
      );
      fetchUsers();
      if (selectedUser?.id === id) {
        setSelectedUser(null);
      }
    } catch (err) {
      alert(err.response?.data?.error || "Gagal menghapus pengguna.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSendAdminTemporaryPassword = async (targetUser) => {
    if (!window.confirm(`Kirim password sementara baru kepada ${targetUser.full_name}? Sesi admin yang aktif akan dikeluarkan.`)) {
      return;
    }
    setSendingAdminPasswordId(targetUser.id);
    try {
      const { data } = await api.post(
        `/api/users/admins/${targetUser.id}/send-temporary-password`,
      );
      setToastMessage(data.message || "Password sementara berhasil dikirim.");
      await fetchUsers();
    } catch (error) {
      alert(error.response?.data?.error || "Gagal mengirim password sementara.");
    } finally {
      setSendingAdminPasswordId("");
    }
  };

  const handleAdminAccountCreated = (result) => {
    if (result.notificationSent === false) {
      alert(result.message);
    } else {
      setToastMessage(result.message);
    }
    setShowAdminAccountModal(false);
    fetchUsers();
  };

  const fetchPublicApps = () => {
    api
      .get("/api/public-apps")
      .then((res) => setAllAppsList(res.data?.applications || []))
      .catch(() => {});
  };

  const handleDeleteApp = async (appToDelete) => {
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus aplikasi "${appToDelete.name}" dari portal secara permanen?`,
      )
    ) {
      return;
    }

    try {
      const res = await api.delete(`/api/apps/${appToDelete.id}`);
      setToastMessage(
        res.data?.message || `Aplikasi ${appToDelete.name} berhasil dihapus.`,
      );

      fetchPublicApps();
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || "Gagal menghapus aplikasi.");
    }
  };

  if (user?.role === "school_user") {
    return (
      <section className="school-onboarding-wrap">
        <div className="school-onboarding-card">
          <div className="school-onboarding-heading">
            <span className="school-onboarding-icon"><GraduationCap size={25} /></span>
            <div>
              <span className="eyebrow">Akun Sekolah · NPSN {user.npsn}</span>
              <h1>{user.emailVerified ? "Email berhasil diverifikasi" : "Verifikasi email sekolah"}</h1>
              <p>{user.emailVerified ? "Tahap verifikasi email selesai." : "Satu langkah lagi sebelum akun sekolah dapat menggunakan layanan portal."}</p>
            </div>
          </div>

          {user.emailVerified ? (
            <div className="school-onboarding-status">
              <CheckCircle2 size={21} />
              <div><strong>Email terverifikasi</strong><span>Akses aplikasi Pendidikan akan terbuka setelah admin menyetujui akun sekolah.</span></div>
            </div>
          ) : (
            <>
              <div className="school-onboarding-copy">
                <h2>Tambahkan email aktif sekolah</h2>
                <p>Kami akan mengirim tautan konfirmasi ke alamat ini. Buka tautan dari email untuk menyelesaikan verifikasi.</p>
              </div>
              <form onSubmit={submitSchoolEmail} className="school-email-form">
                <label htmlFor="school-contact-email">Email sekolah</label>
                <input id="school-contact-email" type="email" autoComplete="email" value={schoolEmail} onChange={(event) => setSchoolEmail(event.target.value)} placeholder="contoh: sekolah@email.com" required />
                <span className="school-email-hint">Gunakan alamat email yang dapat diakses oleh pihak sekolah.</span>
                {schoolEmailError && <div className="form-error">{schoolEmailError}</div>}
                {schoolEmailMessage && <div className="school-email-success"><CheckCircle2 size={18} /><span>{schoolEmailMessage}</span></div>}
                <Button type="submit" disabled={sendingSchoolEmail}>
                  {sendingSchoolEmail ? "Mengirim tautan..." : "Kirim tautan verifikasi"}
                  {!sendingSchoolEmail && <ArrowRight size={17} />}
                </Button>
              </form>
              <div className="school-onboarding-footnote"><CheckCircle size={16} /><span>Aplikasi kategori Pendidikan tersedia setelah email terverifikasi dan akun disetujui admin.</span></div>
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Dashboard</span>
          <h1>
            Selamat Datang, {user.name}{" "}
            <AutoAwesome
              className="wave"
              size={18}
              aria-hidden="true"
            />
          </h1>
          <p>
            {isSuperUser
              ? "Kelola layanan portal dan monitoring pengguna."
              : "Apa yang ingin Anda akses hari ini?"}
          </p>
        </div>
        <span className="date-label">
          {new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </span>
      </div>

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="form-success" style={{ marginBottom: "20px" }}>
          <CheckCircle2 size={16} /> {toastMessage}
          <button
            onClick={() => setToastMessage("")}
            style={{
              marginLeft: "auto",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "inherit",
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW & APLIKASI (Desain Asli) */}
      {activeTab === "overview" && (
        <>
          <section className="dashboard-hero">
            <div>
              <span className="pill pill-light">Portal terpusat</span>
              <h2>
                Semua aplikasi
                <br />
                <em>untuk pekerjaan Anda.</em>
              </h2>
              <p>Temukan layanan yang Anda butuhkan dengan lebih cepat.</p>
            </div>
            <div className="dashboard-hero-shape">
              <Grid2X2 size={72} strokeWidth={1.2} />
            </div>
          </section>

          {availableApps.length > 0 && (
            <section className="content-section category-browser">
              {!selectedCategory ? (
                <>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">Kategori</span>
                      <h2>Pilih area kerja Anda</h2>
                    </div>
                    <p className="section-heading-description">
                      Pilih kategori untuk melihat layanan aplikasi yang
                      tersedia.
                    </p>
                  </div>
                  <div className="category-selector-grid">
                    {categorySummaries.map(
                      ({ name, apps: categoryApps, Icon }) => (
                        <button
                          type="button"
                          key={name}
                          className="category-card category-card--interactive"
                          onClick={() => setSelectedCategory(name)}
                        >
                          <span className="category-card-icon">
                            <Icon size={24} />
                          </span>
                          <span className="category-card-copy">
                            <strong>{name}</strong>
                            <span>{categoryApps.length} aplikasi tersedia</span>
                            <small>
                              Layanan untuk kebutuhan {name.toLowerCase()} Anda.
                            </small>
                            <span className="category-card-link">
                              Selengkapnya <ArrowRight size={15} />
                            </span>
                          </span>
                        </button>
                      ),
                    )}
                  </div>
                </>
              ) : (
                <section className="applications-panel" aria-live="polite">
                  <div className="applications-panel-heading">
                    <div>
                      <span className="eyebrow">Aplikasi dalam kategori</span>
                      <h2>{selectedCategory}</h2>
                      <p className="category-page-summary">
                        {selectedCategoryApps.length} aplikasi tersedia untuk
                        kebutuhan {selectedCategory.toLowerCase()}.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="panel-close-button"
                      onClick={() => setSelectedCategory("")}
                    >
                      <ArrowLeft size={15} />
                      Kembali ke kategori
                    </button>
                  </div>
                  <p className="applications-panel-description">
                    Pilih aplikasi untuk langsung membuka layanan terkait.
                  </p>
                  <div className="app-grid app-grid--subcards">
                    {selectedCategoryApps.map((app) => (
                      <AppCard
                        key={app.id}
                        app={app}
                        directLink
                        onDelete={isSuperUser ? handleDeleteApp : undefined}
                        onEdit={isSuperUser ? handleOpenEditApp : undefined}
                      />
                    ))}
                  </div>
                </section>
              )}
            </section>
          )}
        </>
      )}

      {/* TAB 2: MONITORING PENGGUNA (Khusus Super User) */}
      {activeTab === "monitoring" && isSuperUser && (
        <div className="monitoring-container">
          <div className="admin-management-toolbar">
            <div>
              <h2>Kelola Pengguna</h2>
              <p>Buat akun admin dan atur role akun pengguna.</p>
            </div>
            <button
              type="button"
              className="btn-save-changes"
              onClick={() => setShowAdminAccountModal(true)}
            >
              <ShieldPlus size={16} /> Buat Akun Admin
            </button>
          </div>
          <div className="monitoring-filter-bar">
            <label className="search-input monitoring-search">
              <Search size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau email pengguna..."
              />
            </label>

            <div className="filter-pills">
              {[
                { label: "Semua", value: "semua" },
                { label: `Pending (${pendingCount})`, value: "pending" },
                { label: "Approved", value: "approved" },
                { label: "Rejected", value: "rejected" },
              ].map((item) => (
                <button
                  key={item.value}
                  className={`pill-filter ${statusFilter === item.value ? "active" : ""}`}
                  onClick={() => setStatusFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {isLoadingUsers ? (
            <div className="inline-empty">
              <Schedule className="empty-clock" aria-hidden="true" />
              <span>Memuat daftar pengguna...</span>
            </div>
          ) : usersError ? (
            <div className="inline-empty">
              <span>{usersError}</span>
            </div>
          ) : filteredUsers.length ? (
            <div className="user-table-wrapper">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Role</th>
                    <th>Status Akun</th>
                    <th>Akses Aplikasi</th>
                    <th>Tanggal Registrasi</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const currentAppId = u.app_access?.[0] || "";
                    return (
                      <tr key={u.id}>
                        <td>
                          <div className="user-name-cell">
                            <strong>{u.full_name}</strong>
                            <span>{u.email}</span>
                            {u.role === "admin" && u.institution && (
                              <span>{u.institution}</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className="eyebrow"
                            style={{ fontSize: "0.72rem" }}
                          >
                            {u.role === "super_user"
                              ? "Super Admin"
                              : u.role === "admin"
                                ? "Admin"
                                : "Staff"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`status-badge-pill ${u.status || "approved"}`}
                          >
                            {u.status === "pending"
                              ? "Pending"
                              : u.status === "rejected"
                                ? "Rejected"
                                : "Approved"}
                          </span>
                        </td>
                        <td>
                          {u.role === "super_user" ? (
                            <span className="pill-all-access">
                              Semua Aplikasi
                            </span>
                          ) : u.role === "admin" ? (
                            <span className="pill-all-access">
                              Kelola Aplikasi
                            </span>
                          ) : (
                            <div className="app-pill-summary-list">
                              {(u.app_access || []).length > 0 ? (
                                <>
                                  {u.app_access.slice(0, 3).map((appId) => {
                                    const app = availableApps.find(
                                      (a) => a.id === appId,
                                    );
                                    return (
                                      <span
                                        key={appId}
                                        className="app-pill-tag"
                                      >
                                        {app?.name || appId}
                                      </span>
                                    );
                                  })}
                                  {u.app_access.length > 3 && (
                                    <span className="app-pill-more">
                                      +{u.app_access.length - 3} lainnya
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span
                                  style={{
                                    color: "var(--muted)",
                                    fontSize: "0.78rem",
                                    fontStyle: "italic",
                                  }}
                                >
                                  Belum ada akses
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                },
                              )
                            : "-"}
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn-detail"
                              onClick={() => setSelectedUser(u)}
                              title="Lihat Detail"
                            >
                              <Eye size={14} /> Detail
                            </button>

                            <button
                              className="btn-edit-user"
                              onClick={() => handleOpenEditUser(u)}
                              title="Edit Role, Bagian & Akses"
                            >
                              <Pencil size={14} /> Edit
                            </button>

                            {u.role === "admin" && (
                              <button
                                className="btn-edit-user"
                                disabled={sendingAdminPasswordId === u.id}
                                onClick={() => handleSendAdminTemporaryPassword(u)}
                                title="Kirim password sementara baru"
                              >
                                <KeyRound size={14} />
                                {sendingAdminPasswordId === u.id
                                  ? "Mengirim..."
                                  : u.password_change_required ? "Kirim Password" : "Reset Password"}
                              </button>
                            )}

                            {u.status === "pending" && (
                              <button
                                className="btn-approve"
                                disabled={actionLoadingId === u.id}
                                onClick={() => handleApprove(u.id)}
                              >
                                <CheckCircle size={14} /> Approve
                              </button>
                            )}

                            {u.id !== user.id && (
                              <button
                                className="btn-reject"
                                disabled={actionLoadingId === u.id}
                                onClick={() => handleDelete(u.id, u.full_name)}
                                title="Hapus Akun Pengguna"
                              >
                                <Trash2 size={14} /> Hapus
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {hasMoreUsers && (
                <div className="pagination-footer">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isLoadingMoreUsers}
                    onClick={() => fetchUsers({ cursor: usersCursor, append: true })}
                  >
                    {isLoadingMoreUsers ? "Memuat..." : "Muat lebih banyak"}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="inline-empty">
              <AlertCircle size={22} />
              <span>
                Tidak ada pengguna yang cocok dengan pencarian / filter.
              </span>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KELOLA SEKOLAH (Khusus Super User) */}
      {activeTab === "schools" && isSuperUser && (
        <div className="monitoring-container">
          <div className="school-admin-toolbar">
            <div>
              <h2>Kelola Sekolah</h2>
              <p>Atur akun sekolah, verifikasi, dan akses aplikasi.</p>
            </div>
            <div className="school-admin-actions">
              <Button
                type="button"
                variant="secondary"
                className="button button-secondary school-add-button"
                onClick={() => setShowSchoolExcelModal(true)}
              >
                <FileSpreadsheet size={17} /> Upload Excel
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="button button-secondary school-add-button"
                onClick={() => setShowSchoolImportGuide(true)}
              >
                <BookOpen size={17} /> Panduan
              </Button>
              <Button
                type="button"
                className="button button-primary school-add-button"
                onClick={() => setShowAddSchoolModal(true)}
              >
                <Plus size={17} strokeWidth={2.25} /> Tambah Sekolah
              </Button>
            </div>
          </div>
          <div className="monitoring-filter-bar">
            <label className="search-input monitoring-search">
              <Search size={18} />
              <input
                type="text"
                value={schoolSearchQuery}
                onChange={(e) => setSchoolSearchQuery(e.target.value)}
                placeholder="Cari nama atau NPSN sekolah..."
              />
            </label>
            <div className="filter-pills">
              {[
                { label: "Semua", value: "semua" },
                { label: `Pending (${schoolStats.pending})`, value: "pending" },
                { label: `Approved (${schoolStats.approved})`, value: "approved" },
                { label: `Rejected (${schoolStats.rejected})`, value: "rejected" },
              ].map((item) => (
                <button
                  key={item.value}
                  className={`pill-filter ${schoolStatusFilter === item.value ? "active" : ""}`}
                  onClick={() => setSchoolStatusFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {isLoadingSchools ? (
            <div className="inline-empty">
              <Schedule className="empty-clock" aria-hidden="true" />
              <span>Memuat daftar sekolah...</span>
            </div>
          ) : schoolsError ? (
            <div className="inline-empty">
              <span>{schoolsError}</span>
            </div>
          ) : filteredSchools.length ? (
            <div className="user-table-wrapper">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>Sekolah</th>
                    <th>NPSN</th>
                    <th>Status</th>
                    <th>Akses Aplikasi</th>
                    <th>Tanggal Dibuat</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchools.map((school) => (
                    <tr key={school.npsn}>
                      <td>
                        <div className="user-name-cell">
                          <strong>{school.name}</strong>
                          <span>{school.email || "Email belum diisi"}</span>
                          <span>{school.phone || "Telepon belum diisi"}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.82rem", fontFamily: "monospace" }}>
                          {school.npsn}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge-pill ${school.status || "approved"}`}>
                          {school.status === "pending" ? "Pending" 
                            : school.status === "rejected" ? "Rejected" 
                            : "Approved"}
                        </span>
                      </td>
                      <td>
                        {school.app_access_mode === "all" ? (
                          <span className="pill-all-access">Semua Aplikasi</span>
                        ) : (
                          <div className="app-pill-summary-list">
                            {(school.app_access || []).length > 0 ? (
                              <>
                                {school.app_access.slice(0, 3).map((appId) => {
                                  const app = availableApps.find((a) => a.id === appId);
                                  return (
                                    <span key={appId} className="app-pill-tag">
                                      {app?.name || appId}
                                    </span>
                                  );
                                })}
                                {school.app_access.length > 3 && (
                                  <span className="app-pill-more">
                                    +{school.app_access.length - 3}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span style={{ color: "var(--muted)", fontSize: "0.78rem", fontStyle: "italic" }}>
                                Belum ada akses
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        {school.created_at
                          ? new Date(school.created_at).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                          : "-"}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="btn-edit-user"
                            onClick={() => handleSendSchoolTemporaryPassword(school)}
                            disabled={sendingSchoolPasswordId === school.npsn}
                            title="Generate dan kirim password sementara; sekolah wajib menggantinya saat login"
                          >
                            <KeyRound size={14} />
                            {sendingSchoolPasswordId === school.npsn
                              ? "Mengirim..."
                              : school.password_change_required ? "Kirim password" : "Reset password"}
                          </button>
                          <button
                            className="btn-edit-user"
                            onClick={() => handleOpenEditSchool(school)}
                            title="Edit Sekolah"
                          >
                            <Pencil size={14} /> Edit
                          </button>
                        
                          <button
                            className="btn-reject"
                            onClick={() => setDeletingSchool(school)}
                            title="Hapus Sekolah"
                          >
                            <Trash2 size={14} /> Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {hasMoreSchools && (
                <div className="pagination-footer">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isLoadingMoreSchools}
                    onClick={() => fetchSchools({ cursor: schoolsCursor, append: true })}
                  >
                    {isLoadingMoreSchools ? "Memuat..." : "Muat lebih banyak"}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="inline-empty">
              <AlertCircle size={22} />
              <span>Tidak ada sekolah yang cocok dengan pencarian / filter.</span>
            </div>
          )}
        </div>
      )}

      {showAdminAccountModal && (
        <AdminAccountModal
          onClose={() => setShowAdminAccountModal(false)}
          onCreated={handleAdminAccountCreated}
        />
      )}

      {/* MODAL DETAIL PENGGUNA */}
      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Detail Pengguna</h3>
              <button
                className="modal-close"
                onClick={() => setSelectedUser(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <label>Nama Lengkap</label>
                <span>{selectedUser.full_name}</span>
              </div>
              <div className="detail-row">
                <label>Email</label>
                <span>{selectedUser.email}</span>
              </div>
              <div className="detail-row">
                <label>ID Pengguna</label>
                <span style={{ fontSize: "0.75rem", fontFamily: "monospace" }}>
                  {selectedUser.id}
                </span>
              </div>
              <div className="detail-row">
                <label>Role</label>
                <span>
                  {selectedUser.role === "super_user"
                    ? "Super Admin"
                    : selectedUser.role === "admin"
                      ? "Admin"
                      : "Staff"}
                </span>
              </div>
              {selectedUser.role === "admin" && (
                <div className="detail-row">
                  <label>Bagian</label>
                  <span>{selectedUser.institution || "-"}</span>
                </div>
              )}
              <div className="detail-row">
                <label>Status Akun</label>
                <span className={`status-badge-pill ${selectedUser.status}`}>
                  {selectedUser.status}
                </span>
              </div>
              <div className="detail-row" style={{ alignItems: "start" }}>
                <label>Akses Aplikasi</label>
                {selectedUser.role === "super_user" ? (
                  <span className="pill-all-access">
                    Semua Aplikasi (Akses Penuh)
                  </span>
                ) : selectedUser.role === "admin" ? (
                  <span className="pill-all-access">
                    Kelola Aplikasi (Tambah & Atur Status)
                  </span>
                ) : (
                  <div className="app-pill-summary-list">
                    {(selectedUser.app_access || []).length > 0 ? (
                      selectedUser.app_access.map((appId) => {
                        const app = availableApps.find((a) => a.id === appId);
                        return (
                          <span key={appId} className="app-pill-tag">
                            {app?.name || appId}
                          </span>
                        );
                      })
                    ) : (
                      <span
                        style={{ color: "var(--muted)", fontSize: "0.82rem" }}
                      >
                        Belum ada akses aplikasi yang diberikan
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="detail-row">
                <label>Tanggal Dibuat</label>
                <span>
                  {selectedUser.created_at
                    ? new Date(selectedUser.created_at).toLocaleString("id-ID")
                    : "-"}
                </span>
              </div>
            </div>
            <div
              className="action-buttons"
              style={{
                justifyContent: "flex-end",
                marginTop: "16px",
                gap: "10px",
              }}
            >
              <button
                className="btn-edit-user"
                style={{ padding: "8px 14px", fontSize: "0.82rem" }}
                onClick={() => {
                  const target = selectedUser;
                  setSelectedUser(null);
                  handleOpenEditUser(target);
                }}
              >
                <Pencil size={15} /> Edit Pengguna
              </button>
              {selectedUser.status !== "approved" && (
                <button
                  className="btn-approve"
                  disabled={actionLoadingId === selectedUser.id}
                  onClick={() => handleApprove(selectedUser.id)}
                >
                  <CheckCircle size={14} /> Approve Akun
                </button>
              )}
              {selectedUser.id !== user.id && (
                <button
                  className="btn-reject"
                  disabled={actionLoadingId === selectedUser.id}
                  onClick={() =>
                    handleDelete(selectedUser.id, selectedUser.full_name)
                  }
                >
                  <Trash2 size={14} /> Hapus Akun
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT PENGGUNA (DENGAN FITUR SAVE CHANGES) */}
      {editingUser && (
        <div
          className="modal-overlay"
          onClick={() => !isSavingUser && setEditingUser(null)}
        >
          <div
            className="modal-card edit-user-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3>Edit Pengguna & Hak Akses</h3>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.82rem",
                    color: "var(--muted)",
                  }}
                >
                  {editingUser.full_name} &bull; {editingUser.email}
                </p>
              </div>
              <button
                className="modal-close"
                disabled={isSavingUser}
                onClick={() => setEditingUser(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="edit-user-modal-body">
              {/* Role Selection */}
              <div className="form-group-block">
                <label>Role Pengguna</label>
                <div className="role-radio-group">
                  <div
                    className={`role-radio-option ${editForm.role === "medium_user" ? "selected" : ""}`}
                    onClick={() =>
                      setEditForm((prev) => ({ ...prev, role: "medium_user" }))
                    }
                  >
                    <input
                      type="radio"
                      name="userRole"
                      checked={editForm.role === "medium_user"}
                      onChange={() => {}}
                    />
                    <div>
                      <strong>Medium User</strong>
                      <div
                        style={{ fontSize: "0.74rem", color: "var(--muted)" }}
                      >
                        Akses dibatasi sesuai aplikasi yang dicentang
                      </div>
                    </div>
                  </div>

                  <div
                    className={`role-radio-option ${editForm.role === "admin" ? "selected" : ""}`}
                    onClick={() =>
                      setEditForm((prev) => ({ ...prev, role: "admin" }))
                    }
                  >
                    <input
                      type="radio"
                      name="userRole"
                      checked={editForm.role === "admin"}
                      onChange={() => {}}
                    />
                    <div>
                      <strong>Admin</strong>
                      <div style={{ fontSize: "0.74rem", color: "var(--muted)" }}>
                        Tambah aplikasi dan atur status available/offline
                      </div>
                    </div>
                  </div>

                  <div
                    className={`role-radio-option ${editForm.role === "super_user" ? "selected" : ""}`}
                    onClick={() =>
                      setEditForm((prev) => ({ ...prev, role: "super_user" }))
                    }
                  >
                    <input
                      type="radio"
                      name="userRole"
                      checked={editForm.role === "super_user"}
                      onChange={() => {}}
                    />
                    <div>
                      <strong>Super User</strong>
                      <div
                        style={{ fontSize: "0.74rem", color: "var(--muted)" }}
                      >
                        Akses penuh ke semua aplikasi & hak kelola
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {editForm.role === "admin" && (
                <div className="form-group-block">
                  <AdminDepartmentSelect
                    value={editForm.department}
                    onChange={(department) =>
                      setEditForm((prev) => ({ ...prev, department }))
                    }
                    disabled={isSavingUser}
                  />
                </div>
              )}

              {/* Status Akun */}
              <div className="form-group-block">
                <label>Status Akun</label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  style={{
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid var(--line)",
                    background: "var(--surface)",
                    color: "var(--ink)",
                    fontSize: "0.85rem",
                    outline: "none",
                  }}
                >
                  <option value="approved">Approved (Disetujui & Aktif)</option>
                  <option value="pending">
                    Pending (Menunggu Persetujuan)
                  </option>
                  <option value="rejected">Rejected (Ditolak)</option>
                </select>
              </div>

              {/* Hak Akses Aplikasi */}
              <div className="form-group-block">
                {editForm.role === "super_user" ? (
                  <div
                    style={{
                      padding: "14px",
                      borderRadius: "8px",
                      background: "rgba(34, 197, 94, 0.08)",
                      border: "1px solid rgba(34, 197, 94, 0.2)",
                      fontSize: "0.82rem",
                      color: "var(--ink)",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <CheckCircle2 size={16} color="var(--green-700)" />
                    <span>
                      <strong>Super User</strong> secara otomatis memiliki izin
                      akses ke seluruh aplikasi portal.
                    </span>
                  </div>
                ) : editForm.role === "admin" ? (
                  <div className="admin-role-permission-note">
                    Admin dapat melihat dan menambah aplikasi serta mengubah statusnya
                    menjadi available/offline. Pengelolaan akun tetap khusus Super Admin.
                  </div>
                ) : (
                  <>
                    <div className="app-selection-header">
                      <label style={{ margin: 0 }}>
                        Aplikasi yang Diizinkan ({editForm.appAccess.length}{" "}
                        dipilih)
                      </label>
                      <div className="app-selection-actions">
                        <button
                          type="button"
                          className="btn-text-action"
                          onClick={handleSelectAllApps}
                        >
                          Pilih Semua
                        </button>
                        <span style={{ color: "var(--line)" }}>|</span>
                        <button
                          type="button"
                          className="btn-text-action"
                          onClick={handleClearAllApps}
                        >
                          Hapus Semua
                        </button>
                      </div>
                    </div>

                    <div className="apps-checklist-grid">
                      {availableApps.map((app) => {
                        const isChecked = editForm.appAccess.includes(app.id);
                        return (
                          <label
                            key={app.id}
                            className={`app-check-item ${isChecked ? "checked" : ""}`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleAppInEdit(app.id)}
                            />
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                              }}
                            >
                              <strong>{app.name}</strong>
                              <span
                                style={{
                                  fontSize: "0.72rem",
                                  color: "var(--muted)",
                                }}
                              >
                                {app.category || "Umum"}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div
              className="modal-footer"
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                padding: "16px 20px",
                borderTop: "1px solid var(--line)",
                background: "var(--surface)",
                borderRadius: "0 0 12px 12px",
              }}
            >
              <button
                type="button"
                className="btn-cancel"
                disabled={isSavingUser}
                onClick={() => setEditingUser(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-save-changes"
                disabled={isSavingUser}
                onClick={handleSaveUserChanges}
              >
                <Save size={16} />
                {isSavingUser ? "Menyimpan Perubahan..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT APLIKASI (Super User) */}
      <AppFormModal
        isOpen={showAppModal}
        onClose={() => setShowAppModal(false)}
        appToEdit={appToEdit}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchPublicApps();
          fetchUsers();
        }}
      />

      {/* MODAL TAMBAH SEKOLAH */}
      {showAddSchoolModal && (
        <div className="modal-overlay" onClick={() => !isAddingSchool && setShowAddSchoolModal(false)}>
          <div className="modal-card school-create-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="school-create-heading">
                <span className="school-create-icon"><GraduationCap size={20} /></span>
                <div>
                  <h3>Tambah Sekolah</h3>
                  <p>Daftarkan NPSN, email, dan nomor telepon sekolah.</p>
                </div>
              </div>
              <button className="modal-close" disabled={isAddingSchool} onClick={() => setShowAddSchoolModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddSchool} className="school-create-form">
              <div className="modal-body school-create-body">
                {addSchoolError && (
                  <div className="form-error" style={{ marginBottom: "16px" }}>
                    <AlertCircle size={16} /> {addSchoolError}
                  </div>
                )}
                <div className="form-group school-form-group">
                  <label htmlFor="new-school-npsn">NPSN Sekolah</label>
                  <input
                    id="new-school-npsn"
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={newSchoolNpsn}
                    onChange={(e) => setNewSchoolNpsn(e.target.value.replace(/\D/g, "").slice(0, 8))}
                    placeholder="Contoh: 10261234"
                    required
                    disabled={isAddingSchool}
                  />
                  <span>Masukkan 8 digit nomor pokok sekolah.</span>
                </div>
                <div className="form-group school-form-group">
                  <label htmlFor="new-school-name">Nama Sekolah</label>
                  <input
                    id="new-school-name"
                    type="text"
                    value={newSchoolName}
                    onChange={(e) => setNewSchoolName(e.target.value)}
                    placeholder="Contoh: SMA Negeri 1 Medan"
                    required
                    disabled={isAddingSchool}
                  />
                </div>
                <div className="form-group school-form-group">
                  <label htmlFor="new-school-email">Email Sekolah</label>
                  <input
                    id="new-school-email"
                    type="email"
                    autoComplete="email"
                    value={newSchoolEmail}
                    onChange={(e) => setNewSchoolEmail(e.target.value)}
                    placeholder="contoh: sekolah@email.com"
                    required
                    disabled={isAddingSchool}
                  />
                  <span>Email ini menerima password sementara dan kode verifikasi login.</span>
                </div>
                <div className="form-group school-form-group">
                  <label htmlFor="new-school-phone">Nomor Telepon Sekolah</label>
                  <input
                    id="new-school-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={30}
                    value={newSchoolPhone}
                    onChange={(e) => setNewSchoolPhone(e.target.value)}
                    placeholder="Contoh: +62 812-3456-7890"
                    required
                    disabled={isAddingSchool}
                  />
                  <span>Masukkan 8-15 digit nomor yang dapat dihubungi.</span>
                </div>
                <div className="school-create-note"><CheckCircle2 size={17} /><span>Aplikasi kategori Pendidikan diberikan otomatis. Sekolah menerima password sementara melalui email, lalu login dengan NPSN, password, dan kode verifikasi email. Password wajib diganti sebelum menggunakan portal.</span></div>
              </div>
              <div className="modal-footer" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", padding: "16px 20px", borderTop: "1px solid var(--line)" }}>
                <button type="button" className="btn-cancel" disabled={isAddingSchool} onClick={() => setShowAddSchoolModal(false)}>
                  Batal
                </button>
                <Button type="submit" disabled={isAddingSchool}>
                  <PlusCircle size={16} />
                  {isAddingSchool ? "Menambahkan..." : "Tambah Sekolah"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSchoolExcelModal && (
        <SchoolExcelImportModal
          onClose={() => setShowSchoolExcelModal(false)}
          onImported={() => fetchSchools()}
        />
      )}
      {showSchoolImportGuide && (
        <SchoolImportGuideModal onClose={() => setShowSchoolImportGuide(false)} />
      )}

      {/* MODAL EDIT SEKOLAH */}
      {editingSchool && (
        <div className="modal-overlay" onClick={() => !isSavingSchool && setEditingSchool(null)}>
          <div className="modal-card edit-user-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Edit Sekolah</h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--muted)" }}>
                  {editingSchool.name} • {editingSchool.npsn}
                </p>
              </div>
              <button className="modal-close" disabled={isSavingSchool} onClick={() => setEditingSchool(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="edit-user-modal-body">
              <div className="form-group-block">
                <label>Nama Sekolah</label>
                <input
                  type="text"
                  value={editSchoolName}
                  onChange={(e) => setEditSchoolName(e.target.value)}
                  disabled={isSavingSchool}
                  style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)", color: "var(--ink)", fontSize: "0.85rem", outline: "none" }}
                />
              </div>
              <div className="form-group-block">
                <label>Status Sekolah</label>
                <select
                  value={editSchoolStatus}
                  onChange={(e) => setEditSchoolStatus(e.target.value)}
                  disabled={isSavingSchool}
                  style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)", color: "var(--ink)", fontSize: "0.85rem", outline: "none" }}
                >
                  <option value="approved">Approved (Aktif)</option>
                  <option value="pending">Pending (Menunggu Persetujuan)</option>
                  <option value="rejected">Rejected (Ditolak)</option>
                </select>
              </div>
              <div className="form-group-block">
                <div className="app-selection-header">
                  <label style={{ margin: 0 }}>
                    Aplikasi yang Diizinkan ({editSchoolAppAccessMode === "all" ? "Semua" : `${editSchoolApps.length} dipilih`})
                  </label>
                  <div className="app-selection-actions">
                    <button
                      type="button"
                      className="btn-text-action"
                      onClick={handleSelectAllSchoolApps}
                      disabled={isSavingSchool || availableApps.length === 0}
                    >
                      Pilih Semua
                    </button>
                    <span style={{ color: "var(--line)" }}>|</span>
                    <button
                      type="button"
                      className="btn-text-action"
                      onClick={handleClearAllSchoolApps}
                      disabled={isSavingSchool || editSchoolApps.length === 0}
                    >
                      Hapus Semua
                    </button>
                  </div>
                </div>
                <p className="app-access-mode-note">
                  {editSchoolAppAccessMode === "all"
                    ? "Semua aplikasi, termasuk yang ditambahkan nanti, otomatis tersedia."
                    : "Sekolah hanya dapat membuka aplikasi yang dipilih."}
                </p>
                <div className="apps-checklist-grid">
                  {availableApps.map((app) => {
                    const isChecked = editSchoolApps.includes(app.id);
                    return (
                      <label key={app.id} className={`app-check-item ${isChecked ? "checked" : ""}`}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSchoolApp(app.id)}
                          disabled={isSavingSchool}
                        />
                        <div style={{ display: "flex", flexDirection: "column" }}>
                          <strong>{app.name}</strong>
                          <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
                            {app.category || "Umum"}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="modal-footer" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", padding: "16px 20px", borderTop: "1px solid var(--line)", background: "var(--surface)", borderRadius: "0 0 12px 12px" }}>
              <button type="button" className="btn-cancel" disabled={isSavingSchool} onClick={() => setEditingSchool(null)}>
                Batal
              </button>
              <button type="button" className="btn-save-changes" disabled={isSavingSchool} onClick={handleSaveSchoolChanges}>
                <Save size={16} />
                {isSavingSchool ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}

     

      {/* MODAL HAPUS SEKOLAH */}
      {deletingSchool && (
        <div className="modal-overlay" onClick={() => !isDeletingSchool && setDeletingSchool(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Konfirmasi Hapus Sekolah</h3>
              <button className="modal-close" disabled={isDeletingSchool} onClick={() => setDeletingSchool(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: "16px", color: "var(--ink)" }}>
                Apakah Anda yakin ingin menghapus sekolah <strong>{deletingSchool.name}</strong> (NPSN: {deletingSchool.npsn}) secara permanen?
              </p>
              <p style={{ fontSize: "0.82rem", color: "var(--muted)", fontStyle: "italic" }}>
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="action-buttons" style={{ justifyContent: "flex-end", gap: "10px", padding: "16px 20px", borderTop: "1px solid var(--line)" }}>
              <button className="btn-cancel" disabled={isDeletingSchool} onClick={() => setDeletingSchool(null)}>
                Batal
              </button>
              <button className="btn-reject" disabled={isDeletingSchool} onClick={handleDeleteSchool}>
                <Trash2 size={14} />
                {isDeletingSchool ? "Menghapus..." : "Ya, Hapus Sekolah"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
