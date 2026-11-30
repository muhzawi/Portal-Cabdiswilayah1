import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  X,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  UserCheck,
  Info,
} from "../material-icons";
import { useApp } from "../context/AppContext";
import Logo from "../components/ui/Logo";
import Button from "../components/ui/Button";
import api from "../api";

function Login() {
  const { user, login } = useApp();
  const navigate = useNavigate();

  // Tab mode login: 'school' (default) atau 'admin'
  const [loginMode, setLoginMode] = useState("school");

  // State Login Sekolah
  const [npsn, setNpsn] = useState("");
  const [schoolPassword, setSchoolPassword] = useState("");
  const [schoolLoginStep, setSchoolLoginStep] = useState("npsn");
  const [schoolCode, setSchoolCode] = useState("");
  const [schoolLoginMessage, setSchoolLoginMessage] = useState("");

  // State Login Admin / Pegawai
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem("portal_remember_me") === "true";
  });
  const [email, setEmail] = useState(() => {
    const savedEmail = localStorage.getItem("portal_saved_email");
    return savedEmail || "";
  });
  const [adminPassword, setAdminPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // General state
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Forgot password modal state (untuk admin)
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState("");
  const [forgotError, setForgotError] = useState("");

  if (user) return <Navigate to="/dashboard" replace />;

  const requestSchoolCode = async (cleanNpsn, password) => {
    setIsLoading(true);
    setError("");
    setSchoolLoginMessage("");
    try {
      const response = await api.post("/auth/school-login", {
        npsn: cleanNpsn,
        password,
      });
      setNpsn(cleanNpsn);
      setSchoolCode("");
      setSchoolLoginStep("code");
      setSchoolLoginMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.error || "Kode login gagal dikirim.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSchoolSubmit = async (event) => {
    event.preventDefault();
    const cleanNpsn = npsn.trim();
    if (!/^\d{8}$/.test(cleanNpsn)) {
      return setError("NPSN harus berupa 8 digit angka.");
    }
    await requestSchoolCode(cleanNpsn, schoolPassword);
  };

  const handleSchoolCodeSubmit = async (event) => {
    event.preventDefault();
    const cleanCode = schoolCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return setError("Kode login harus terdiri dari 6 digit angka.");
    }

    setIsLoading(true);
    setError("");
    try {
      const response = await api.post("/auth/school-login/verify", {
        npsn,
        code: cleanCode,
      });
      localStorage.setItem("portal_token", response.data.session.access_token);
      localStorage.setItem("portal_user", JSON.stringify(response.data.user));
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Verifikasi kode login gagal.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminSubmit = async (event) => {
    event.preventDefault();
    if (!email || !adminPassword) {
      return setError("Email dan password wajib diisi.");
    }
    setIsLoading(true);
    setError("");
    const result = await login(email, adminPassword);
    setIsLoading(false);

    if (result.success) {
      if (rememberMe) {
        localStorage.setItem("portal_saved_email", email);
        localStorage.setItem("portal_remember_me", "true");
      } else {
        localStorage.removeItem("portal_saved_email");
        localStorage.removeItem("portal_remember_me");
      }
      navigate("/dashboard");
    } else {
      setError(result.error);
    }
  };

  const openForgotModal = (e) => {
    e.preventDefault();
    setForgotEmail(email || "");
    setForgotSuccess("");
    setForgotError("");
    setShowForgotModal(true);
  };

  const closeForgotModal = () => {
    setShowForgotModal(false);
    setForgotSuccess("");
    setForgotError("");
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError("Email wajib diisi.");
      return;
    }
    setForgotLoading(true);
    setForgotError("");
    setForgotSuccess("");

    try {
      const response = await api.post("/auth/forgot-password", {
        email: forgotEmail,
      });
      setForgotSuccess(
        response.data?.message ||
          "Jika email terdaftar, instruksi reset password telah dikirim.",
      );
    } catch (err) {
      setForgotError(
        err.response?.data?.error ||
          "Gagal mengirim instruksi reset password. Silakan coba lagi.",
      );
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-aside">
        <Logo showSecondary={false} />
        <div>
          <span className="pill">PORTAL</span>
          <h1>
            Semua Aplikasi
            <br />
            <em> Dalam Satu Portal.</em>
          </h1>
          <p>
            Kelola aktivitas layanan pendidikan Anda melalui portal terpusat
            yang aman dan mudah digunakan.
          </p>
        </div>
        <span className="auth-aside-footer">
          © 2026 Cabang Dinas Pendidikan Wilayah I Sumatera Utara
        </span>
      </div>
      <main className="auth-main">
        <div className="auth-form">
          <Link className="back-link" to="/">
            <ArrowRight size={16} className="back-icon" /> Kembali ke beranda
          </Link>
          <span className="eyebrow">Selamat datang kembali</span>
          <h2>Masuk ke portal</h2>
          <p className="form-intro">
            Pilih metode login sesuai jenis akun Anda.
          </p>

          {/* Tab Pilihan Login */}
          <div className="auth-type-tabs">
            <button
              type="button"
              className={`auth-type-tab ${loginMode === "school" ? "active" : ""}`}
              onClick={() => {
                setLoginMode("school");
                setError("");
                setSchoolLoginMessage("");
              }}
            >
              <GraduationCap size={18} />
              <span>Sekolah (NPSN)</span>
            </button>
            <button
              type="button"
              className={`auth-type-tab ${loginMode === "admin" ? "active" : ""}`}
              onClick={() => {
                setLoginMode("admin");
                setError("");
                setSchoolLoginMessage("");
              }}
            >
              <UserCheck size={18} />
              <span>Admin</span>
            </button>
          </div>

          {/* FORM LOGIN SEKOLAH (NPSN) */}
          {loginMode === "school" && (
            <form onSubmit={schoolLoginStep === "npsn" ? handleSchoolSubmit : handleSchoolCodeSubmit}>
              <div className="auth-info-box">
                <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Masukkan NPSN dan password. Kode verifikasi akan dikirim ke email sekolah.
                </span>
              </div>

              {schoolLoginStep === "npsn" ? (
                <>
                  <label>
                    NPSN Sekolah (8 Digit)
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={npsn}
                      onChange={(e) =>
                        setNpsn(e.target.value.replace(/\D/g, "").slice(0, 8))
                      }
                      placeholder="Contoh: 10261234"
                      autoFocus
                      required
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={schoolPassword}
                      onChange={(e) => setSchoolPassword(e.target.value)}
                      placeholder="Masukkan password sekolah"
                      required
                    />
                  </label>
                </>
              ) : (
                <>
                  <p className="auth-note">
                    {schoolLoginMessage} Kode berlaku selama 5 menit.
                  </p>
                  <label>
                    Kode verifikasi
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={schoolCode}
                      onChange={(e) =>
                        setSchoolCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="Masukkan 6 digit kode"
                      autoFocus
                      required
                    />
                  </label>
                </>
              )}

              {error && <div className="form-error">{error}</div>}

              <Button
                type="submit"
                disabled={isLoading}
                style={{ marginTop: "8px" }}
              >
                {isLoading ? (
                  "Memproses..."
                ) : (
                  <>
                    {schoolLoginStep === "npsn" ? "Kirim kode ke email" : "Verifikasi dan masuk"}
                    <ArrowRight size={17} />
                  </>
                )}
              </Button>

              {schoolLoginStep === "code" && (
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSchoolLoginStep("npsn");
                      setSchoolCode("");
                      setSchoolLoginMessage("");
                      setError("");
                    }}
                    style={{ border: 0, padding: 0, background: "transparent", color: "var(--green-700)", cursor: "pointer" }}
                  >
                    Ganti NPSN
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => requestSchoolCode(npsn, schoolPassword)}
                    style={{ border: 0, padding: 0, background: "transparent", color: "var(--green-700)", cursor: "pointer" }}
                  >
                    Kirim ulang kode
                  </button>
                </div>
              )}

              <p
                className="auth-note"
                style={{ marginTop: "16px", fontSize: "0.82rem" }}
              >
                Setelah verifikasi email, akses aplikasi akan aktif setelah disetujui admin.{" "}
                <span style={{ color: "var(--muted)", fontWeight: 500 }}>
                  Silakan hubungi administrator Cabang Dinas Wilayah 1.
                </span>
              </p>
            </form>
          )}

          {/* FORM LOGIN ADMIN / PEGAWAI (EMAIL) */}
          {loginMode === "admin" && (
            <form onSubmit={handleAdminSubmit}>
              <label>
                Email 
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@cabdis.sumutprov.go.id"
                  autoFocus
                  required
                />
              </label>

              <label>
                Password
                <div className="password-input-wrapper">
                  <input
                    type={showAdminPassword ? "text" : "password"}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Masukkan password Anda"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    aria-label={
                      showAdminPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                  >
                    {showAdminPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </label>

              <div className="form-row">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />{" "}
                  Ingat saya
                </label>
                <a href="#forgot" onClick={openForgotModal}>
                  Lupa password?
                </a>
              </div>

              {error && <div className="form-error">{error}</div>}

              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  "Memuat..."
                ) : (
                  <>
                    Masuk ke portal <ArrowRight size={17} />
                  </>
                )}
              </Button>

              <p className="auth-note">
                Belum memiliki akun pegawai?{" "}
                <Link
                  to="/register"
                  style={{ color: "var(--green-700)", fontWeight: 600 }}
                >
                  Daftar sekarang
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>

      {/* Modal Lupa Password (Admin) */}
      {showForgotModal && (
        <div className="modal-overlay" onClick={closeForgotModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Lupa Password</h3>
              <button
                type="button"
                className="modal-close"
                onClick={closeForgotModal}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p
                style={{ fontSize: "0.9rem", color: "var(--muted)", margin: 0 }}
              >
                Masukkan alamat email yang terdaftar pada portal. Kami akan
                mengirimkan tautan instruksi untuk mengatur ulang password Anda.
              </p>
              <form
                onSubmit={handleForgotSubmit}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  marginTop: "8px",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                  }}
                >
                  Email
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder=""
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid var(--line)",
                      fontSize: "0.9rem",
                      outline: "none",
                    }}
                    required
                  />
                </label>

                {forgotError && <div className="form-error">{forgotError}</div>}
                {forgotSuccess && (
                  <div
                    className="form-success"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>{forgotSuccess}</span>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                    marginTop: "8px",
                  }}
                >
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={closeForgotModal}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={forgotLoading}>
                    {forgotLoading ? "Mengirim..." : "Kirim Instruksi"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
