function normalizeRole(role) {
  if (role === "superadmin") return "super_user";
  if (role === "staff") return "medium_user";
  return role;
}

export function getRecentStorageKey(user) {
  if (!user) return null;
  const identity = user.id || user.npsn || user.email;
  if (!identity) return null;
  const role = normalizeRole(user.role || "user");
  return `portal_recent_apps:${encodeURIComponent(role)}:${encodeURIComponent(identity)}`;
}
