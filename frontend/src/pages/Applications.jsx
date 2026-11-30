import React, { useMemo, useState } from "react";
import { Search, Plus, X, CheckCircle2 } from "../material-icons";
import { useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import AppCard from "../components/AppCard";
import AppFormModal from "../components/AppFormModal";
import api from "../api";

function Applications() {
  const { user, favorites, recent, apps, isLoadingApps, appsError, refreshApps } = useApp();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const filter = searchParams.get("filter");
  const searchFromUrl = searchParams.get("q") || "";

  const [queryState, setQueryState] = useState(() => ({
    locationKey: location.key,
    urlQuery: searchFromUrl,
    value: searchFromUrl,
  }));
  const query = queryState.locationKey === location.key
    && queryState.urlQuery === searchFromUrl
    ? queryState.value
    : searchFromUrl;
  const setQuery = (value) => setQueryState({
    locationKey: location.key,
    urlQuery: searchFromUrl,
    value,
  });
  const [category, setCategory] = useState("Semua kategori");
  const [sort, setSort] = useState("Nama A-Z");

  // Admin dapat menambahkan aplikasi; edit/hapus tetap khusus Super Admin.
  const [showAppModal, setShowAppModal] = useState(false);
  const [appToEdit, setAppToEdit] = useState(null);
  const [toastMessage, setToastMessage] = useState("");
  const [statusUpdatingId, setStatusUpdatingId] = useState("");

  const isSuperUser = ["superadmin", "super_user"].includes(user?.role);
  const canUploadApp = isSuperUser || user?.role === "admin";

  const handleOpenAddApp = () => {
    setAppToEdit(null);
    setShowAppModal(true);
  };

  const handleOpenEditApp = (app) => {
    setAppToEdit(app);
    setShowAppModal(true);
  };

  const categories = [
    "Semua kategori",
    ...Array.from(new Set(apps.map((app) => app.category).filter(Boolean))),
  ];

  const filtered = useMemo(
    () =>
      apps
        .filter((app) => {
          const matchesQuery = `${app.name} ${app.description}`
            .toLowerCase()
            .includes(query.toLowerCase());
          const matchesCategory =
            category === "Semua kategori" || app.category === category;
          const matchesFilter =
            filter === "favorite"
              ? favorites.includes(app.id)
              : filter === "recent"
                ? recent.includes(app.id)
                : true;
          return matchesQuery && matchesCategory && matchesFilter;
        })
        .sort((a, b) =>
          sort === "Nama Z-A"
            ? b.name.localeCompare(a.name)
            : a.name.localeCompare(b.name),
        ),
    [query, category, sort, favorites, recent, filter, apps],
  );

  const groupedApps = useMemo(() => {
    const groups = {};
    filtered.forEach((app) => {
      const cat = app.category || "Lainnya";
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(app);
    });
    return groups;
  }, [filtered]);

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
      setToastMessage(res.data?.message || `Aplikasi ${appToDelete.name} berhasil dihapus.`);
      if (refreshApps) {
        await refreshApps();
      }
    } catch (err) {
      alert(err.response?.data?.error || "Gagal menghapus aplikasi.");
    }
  };

  const handleAppStatusChange = async (app, status) => {
    setStatusUpdatingId(app.id);
    try {
      await api.patch(`/api/apps/${app.id}`, { status });
      setToastMessage(`Status ${app.name} berhasil diubah menjadi ${status}.`);
      await refreshApps?.();
    } catch (error) {
      alert(error.response?.data?.error || "Gagal mengubah status aplikasi.");
    } finally {
      setStatusUpdatingId("");
    }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Application hub</span>
          <h1>Semua Aplikasi</h1>
          <p>Temukan layanan yang membantu pekerjaan Anda.</p>
        </div>
        {canUploadApp && (
          <button
            className="btn-add-app"
            onClick={handleOpenAddApp}
          >
            <Plus size={16} /> Upload Aplikasi
          </button>
        )}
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

      <div className="filter-bar">
        <label className="search-input">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari aplikasi..."
          />
        </label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option>Nama A-Z</option>
          <option>Nama Z-A</option>
        </select>
      </div>

      {isLoadingApps ? (
        <div className="empty-state">
          <h3>Memuat aplikasi...</h3>
        </div>
      ) : appsError ? (
        <div className="empty-state">
          <h3>{appsError}</h3>
        </div>
      ) : filtered.length ? (
        <div className="category-groups">
          {Object.entries(groupedApps).map(([catName, catApps]) => (
            <section key={catName} className="category-group-section">
              <div className="category-group-header">
                <div className="category-title-wrap">
                  <span className="category-pill-badge">{catName}</span>
                  <span className="category-count">({catApps.length} aplikasi)</span>
                </div>
              </div>
              <div className="app-grid">
                {catApps.map((app) => (
                  <AppCard
                    key={app.id}
                    app={app}
                    onDelete={handleDeleteApp}
                    onEdit={isSuperUser ? handleOpenEditApp : undefined}
                    onStatusChange={user?.role === "admin" ? handleAppStatusChange : undefined}
                    statusUpdating={statusUpdatingId === app.id}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={28} />
          <h3>Aplikasi tidak ditemukan</h3>
          <p>Coba ubah kata kunci atau filter pencarian Anda.</p>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT APLIKASI */}
      <AppFormModal
        isOpen={showAppModal}
        onClose={() => setShowAppModal(false)}
        appToEdit={appToEdit}
        onSuccess={(msg) => setToastMessage(msg)}
      />
    </div>
  );
}

export default Applications;