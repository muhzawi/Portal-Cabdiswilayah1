import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api";
import { getRecentStorageKey } from "../utils/recentApps";

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

function normalizeRole(role) {
  if (role === "superadmin") return "super_user";
  if (role === "staff") return "medium_user";
  return role;
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    const storedUser = readStorage("portal_user", null);
    return storedUser
      ? { ...storedUser, role: normalizeRole(storedUser.role) }
      : null;
  });
  const [theme, setTheme] = useState(() =>
    readStorage("portal_theme", "light") === "dark" ? "dark" : "light",
  );
  const [favorites, setFavorites] = useState(() => readStorage("portal_favorites", []));
  const [recentByUser, setRecentByUser] = useState({});
  const [apps, setApps] = useState([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [appsError, setAppsError] = useState("");

  const persist = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    persist("portal_theme", theme);
  }, [theme]);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user: userData, token } = res.data;

      const nextUser = {
        id: userData.id,
        name: userData.full_name || userData.name || email.split("@")[0],
        email: userData.email,
        role: normalizeRole(userData.role),
        status: userData.status,
        institution: userData.institution || "",
        nip: userData.nip || "",
        passwordChangeRequired: Boolean(userData.passwordChangeRequired),
      };

      localStorage.setItem('portal_token', token);
      setUser(nextUser);
      persist("portal_user", nextUser);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.error || "Gagal masuk." };
    }
  };

  const completeSchoolLogin = useCallback((userData, session) => {
    const nextUser = {
      id: userData.id,
      npsn: userData.npsn,
      name: userData.name,
      email: userData.email,
      role: "school_user",
      type: "school",
      institution: userData.name,
      status: userData.status,
      emailVerified: Boolean(userData.emailVerified),
      passwordChangeRequired: Boolean(userData.passwordChangeRequired),
    };
    localStorage.setItem("portal_token", session.access_token);
    setUser(nextUser);
    persist("portal_user", nextUser);
  }, []);

  const completeSchoolPasswordChange = (currentUser) => {
    const nextUser = { ...currentUser, passwordChangeRequired: false };
    setUser(nextUser);
    persist("portal_user", nextUser);
  };

  const completeAdminPasswordChange = (currentUser) => {
    const nextUser = { ...currentUser, passwordChangeRequired: false };
    setUser(nextUser);
    persist("portal_user", nextUser);
  };

  const logout = useCallback(() => {
    const token = localStorage.getItem("portal_token");
    setUser(null);
    localStorage.removeItem("portal_user");
    localStorage.removeItem("portal_token");
    setApps([]);
    if (token) {
      api
        .post("/auth/logout", {}, { headers: { Authorization: `Bearer ${token}` } })
        .catch(() => {});
    }
  }, []);

  const refreshApps = async () => {
    if (user) {
      try {
        const res = await api.get('/api/apps');
        setApps(res.data.applications || []);
      } catch (err) {
        if (err.response?.status === 401) logout();
        else setAppsError("Gagal memuat aplikasi.");
      }
    }
  };

  useEffect(() => {
    if (user) {
      setIsLoadingApps(true);
      setAppsError("");
      api.get('/api/apps')
        .then(res => setApps(res.data.applications))
        .catch(err => {
          if (err.response?.status === 401) logout();
          else setAppsError("Gagal memuat aplikasi.");
        })
        .finally(() => setIsLoadingApps(false));
    }
  }, [user, logout]);

  useEffect(() => {
    if (!user) return undefined;

    let timeoutId;
    const resetInactivityTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(logout, 10 * 60 * 1000);
    };
    const activityEvents = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, resetInactivityTimer, { passive: true }),
    );
    resetInactivityTimer();

    return () => {
      window.clearTimeout(timeoutId);
      activityEvents.forEach((eventName) =>
        window.removeEventListener(eventName, resetInactivityTimer),
      );
    };
  }, [user, logout]);

  const toggleFavorite = (id) => {
    const next = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];
    setFavorites(next);
    persist("portal_favorites", next);
  };
  const addRecent = (id) => {
    const storageKey = getRecentStorageKey(user);
    if (!storageKey) return;

    const currentRecent = recentByUser[storageKey] ?? readStorage(storageKey, []);
    const next = [id, ...currentRecent.filter((item) => item !== id)].slice(0, 4);
    setRecentByUser((current) => ({ ...current, [storageKey]: next }));
    persist(storageKey, next);
  };
  const updateUser = (profile) => {
    const nextUser = {
      ...user,
      name: profile.full_name,
      email: profile.email,
      institution: profile.institution || "",
      nip: profile.nip || "",
    };
    setUser(nextUser);
    persist("portal_user", nextUser);
  };

  const recentStorageKey = getRecentStorageKey(user);
  const recent = recentStorageKey
    ? recentByUser[recentStorageKey] ?? readStorage(recentStorageKey, [])
    : [];

  return (
    <AppContext.Provider
      value={{
        user, theme, setTheme, favorites, recent, apps, isLoadingApps, appsError,
        login, completeSchoolLogin, completeSchoolPasswordChange, logout,
        completeAdminPasswordChange,
        toggleFavorite, addRecent, refreshApps, updateUser
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
