import type { AdminRecord, AdminUser } from "./types";

/**
 * The permission each admin screen needs (the same ones the API asks for). The first match wins, so a longer
 * address comes before a shorter one. Screens not listed, such as the profile, are open to everyone signed in.
 */
const screens: [path: string, permission: string][] = [
  ["/admin/analytics", "dashboard.view"],
  ["/admin/google-analytics", "dashboard.view"],
  ["/admin/content", "articles.index"],
  ["/admin/categories", "categories.index"],
  ["/admin/media", "media.index"],
  ["/admin/authors", "writers.index"],
  ["/admin/series/arrange", "settings.view"],
  ["/admin/series", "integrations.view"],
  ["/admin/home-teams", "settings.view"],
  ["/admin/advertisements", "advertisements.index"],
  ["/admin/google-ads", "advertisements.index"],
  ["/admin/integrations", "integrations.view"],
  ["/admin/seo", "settings.view"],
  ["/admin/pages", "pages.view"],
  ["/admin/settings", "settings.view"],
  ["/admin/email", "settings.view"],
  ["/admin/subscribers", "settings.view"],
  ["/admin/staff", "users.index"],
  ["/admin/roles", "roles.view"],
  ["/admin/activity", "activity.index"],
];

/**
 * Whether the signed-in account's role includes a screen. This only decides what the menu offers: the API checks
 * every request itself.
 */
export function canOpen(user: AdminUser, pathname: string): boolean {
  if (user.isSuperAdmin || !user.permissions) {
    return true;
  }

  const needed =
    pathname === "/admin" ? "dashboard.view" : screens.find(([path]) => pathname === path || pathname.startsWith(`${path}/`))?.[1];

  return needed === undefined || user.permissions.includes(needed);
}

/** Whether to offer settings only those who may change the website settings can save. The API decides in the end. */
export function canEditSettings(user: AdminUser | null): boolean {
  return !!user && (user.isSuperAdmin || !user.permissions || user.permissions.includes("settings.edit"));
}

/**
 * Whether to offer deleting a staff account: never one's own, a super admin's only to a super admin, and
 * otherwise to a role that may delete staff. The API decides in the end.
 */
export function canDeleteStaff(user: AdminUser | null, account: AdminRecord): boolean {
  if (!user || String(user.id) === account.id) {
    return false;
  }

  if (user.isSuperAdmin) {
    return true;
  }

  return account.role !== "super-admin" && (!user.permissions || user.permissions.includes("users.delete"));
}

/** What an administrator is asked before a staff account is deleted. */
export function deleteStaffQuestion(account: AdminRecord): string {
  return `Delete the staff account of ${account.title} (${account.subtitle})? They will be signed out, and this cannot be undone.`;
}
