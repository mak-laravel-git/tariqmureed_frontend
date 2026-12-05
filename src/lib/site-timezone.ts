/**
 * Editorial / published-date timezone for the public site.
 * Safe to import from client components (unlike apiConfig).
 *
 * Prefer NEXT_PUBLIC_SITE_TIMEZONE so the browser can format absolute dates;
 * SITE_TIMEZONE is used on the server when the public var is unset.
 */
export const siteTimezone =
  process.env.NEXT_PUBLIC_SITE_TIMEZONE?.trim() ||
  process.env.SITE_TIMEZONE?.trim() ||
  "Asia/Dhaka";
