import type { SocialSettings } from "@/lib/site";

/**
 * Admin API contract (Laravel). Every endpoint lives under {API_URL}/admin and requires
 * "Authorization: Bearer <token>" from POST /auth/login. Responses use the usual
 * { "data": ... } envelope.
 */

export type ResourceKey =
  | "content"
  | "categories"
  | "series"
  | "advertisements"
  | "staff"
  | "authors"
  | "videos"
  | "activity"
  | "subscribers";

export type StatusTab = "all" | "active" | "pending" | "archived";

/** Row shown in every admin table; the three text columns are re-labelled per module. */
export interface AdminRecord {
  id: string;
  /** Name / title */
  title: string;
  /** Category / email */
  subtitle: string;
  /** Owner / scope */
  owner: string;
  status: string;
  /** Human readable "last updated" ("Today, 10:42", "Yesterday", "24 Jun"). */
  updatedAt: string;
  notes?: string | null;
  /** Small picture shown beside the name in lists: cover image, author photo or latest story image. */
  thumbnail?: string | null;
  /** Article editor only. */
  summary?: string | null;
  body?: string | null;
  tags?: string | null;
  publishAt?: string | null;
  /** Article editor only: URL of the cover image from the media library. */
  image?: string | null;
  /** Article editor only. */
  slug?: string | null;
  imageCaption?: string | null;
  imageCredit?: string | null;
  socialImage?: string | null;
  /** Article editor only: extra pictures shown in a gallery under the story. */
  gallery?: string[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  isFeatured?: boolean;
  isBreaking?: boolean;
  /** Category editor only: list the category in the website footer. */
  showInFooter?: boolean;
  /** Video editor only: a "file" from the media library or the "link" of a video site, and its address. */
  source?: string | null;
  url?: string | null;
  /** Video editor only: "4:32". */
  duration?: string | null;
  featured?: boolean;
  /** Video editor only: the saved status (the list shows a future publication as "Scheduled"). */
  rawStatus?: string | null;
  views?: number;
  /** Article editor only: keep the story out of search results. */
  noindex?: boolean;
  /** Advertisement editor only. */
  placement?: string | null;
  adType?: string | null;
  linkUrl?: string | null;
  adsenseSlot?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  /** Staff accounts only: the role's identifier, e.g. "super-admin". */
  role?: string;
  /** Staff accounts only. */
  phone?: string | null;
  bio?: string | null;
  employeeId?: string | null;
  /** What was done to this record, newest first. Missing for records that keep no history. */
  history?: HistoryEntry[];
}

/** The staff editor's fields, named as the API expects them. */
export interface StaffInput {
  /** Full name. */
  title: string;
  /** Email address. */
  subtitle: string;
  /** Role identifier. */
  owner: string;
  /** Empty on an edit keeps the current password. */
  password: string;
  password_confirmation: string;
  /** Photo address. */
  image: string;
  phone: string;
  bio: string;
  /** Empty on an edit of an account that has none yet. */
  employee_id: string;
}

/** The Employee ID prefix and the ID the next account gets. */
export interface EmployeeIdSettings {
  prefix: string;
  next: string;
}

/** A place on the website where an advertisement can run. */
export interface AdPlacementOption {
  key: string;
  label: string;
  size: string;
}

/** Choices offered by the advertisement editor. */
export interface AdOptions {
  placements: AdPlacementOption[];
  media: MediaAsset[];
}

/** One advertisement's figures on the Ad Performance page. */
export interface AdReportRow {
  id: string;
  title: string;
  advertiser: string;
  placement: string;
  adType: "image" | "adsense";
  running: boolean;
  views: number;
  /** Null for AdSense units: their clicks are only reported by AdSense. */
  clicks: number | null;
  /** Clicks per hundred views; null before anything was seen, and for AdSense units. */
  ctr: number | null;
}

/** Views and clicks of the advertisements over a number of days (GET /admin/advertisements/report). */
export interface AdReport {
  days: number;
  totals: { views: number; clicks: number; ctr: number | null };
  ads: AdReportRow[];
  daily: { date: string; views: number; clicks: number }[];
}

/** Visitors counted under one detail (a source, a device, a browser). */
export interface TrafficGroup {
  name: string;
  visitors: number;
}

/** The dashboard pages that connect to a Google product, named as their addresses. */
export type GoogleService = "google-ads" | "google-analytics";

/** A dashboard page's connection to a Google product. */
export interface GoogleConnection {
  clientId: string;
  hasClientSecret: boolean;
  connected: boolean;
  connectedAt: string | null;
}

/** A name with how many fell under it. */
export interface CountedName {
  name: string;
  count: number;
}

/** Figures Google Analytics reports for a period. */
export interface AnalyticsFigures {
  visitors: number;
  newVisitors: number;
  visits: number;
  views: number;
  /** Share of visits, 0 to 1, that lasted over 10 seconds, had a key event or opened two or more pages. */
  engagementRate: number;
  /** Average time each visitor had the website in front. */
  engagementSeconds: number;
  events: number;
}

export interface AnalyticsVisits {
  name: string;
  visits: number;
  visitors: number;
}

/** What Google Analytics reports for a period. A part Google refused to answer is null and noted in `problems`. */
export interface AnalyticsReading {
  fetchedAt: string;
  timeZone: string;
  totals: AnalyticsFigures;
  previous: AnalyticsFigures;
  daily: { date: string; visitors: number; views: number; visits: number }[];
  channels: AnalyticsVisits[];
  sources: AnalyticsVisits[];
  pages: { path: string; title: string | null; views: number; visitors: number; seconds: number }[];
  countries: CountedName[] | null;
  cities: CountedName[] | null;
  devices: CountedName[] | null;
  browsers: CountedName[] | null;
  systems: CountedName[] | null;
  events: { name: string; count: number; visitors: number }[] | null;
  landingPages: { path: string; title: string | null; visits: number; engagementRate: number }[] | null;
  problems: string[];
}

/** Everything the admin "Google Analytics" page shows (GET /admin/google-analytics). */
export interface GoogleAnalyticsOverview {
  connection: GoogleConnection & { propertyId: string };
  /** The "G-…" ID of the tag the website loads. */
  measurementId: string;
  days: number;
  report: AnalyticsReading | null;
  /** Who was on the website in the last 30 minutes. */
  realtime: { fetchedAt: string; visitors: number; pages: CountedName[]; countries: CountedName[] } | null;
  error: string | null;
}

/** Figures AdSense reports for a period. */
export interface AdSenseFigures {
  earnings: number;
  pageViews: number;
  impressions: number;
  clicks: number;
  /** Earnings per thousand page views. */
  pageRpm: number;
}

/** The AdSense account as Google reports it. A part Google refused to answer is null and noted in `problems`. */
export interface AdSenseReading {
  fetchedAt: string;
  account: { id: string; name: string; state: string; timeZone: string };
  sites: { domain: string; state: string; autoAds: boolean }[] | null;
  alerts: { message: string; severity: string }[] | null;
  policyIssues: { where: string; action: string; topics: string[] }[] | null;
  currency: string;
  earnings: Record<"today" | "yesterday" | "last7Days" | "thisMonth" | "last30Days", AdSenseFigures | null>;
  daily: (AdSenseFigures & { date: string })[];
  payments: { unpaid: string | null; last: { amount: string; date: string } | null } | null;
  adUnits: { id: string; name: string; active: boolean }[] | null;
  problems: string[];
}

/** Everything the admin "Google Ads" page shows (GET /admin/google-ads). */
export interface GoogleAdsOverview {
  connection: GoogleConnection;
  google: AdSenseReading | null;
  googleError: string | null;
  website: {
    days: number;
    placements: (AdPlacementOption & {
      ad: { id: string; name: string; type: "image" | "adsense"; slot: string | null } | null;
      views: number;
      clicks: number;
    })[];
    traffic: { visitors: number; views: number };
    content: { published: number; publishedRecently: number };
  };
}

/** Website traffic over a number of days (GET /admin/analytics). A visitor is counted once on each day they come. */
export interface TrafficReport {
  days: number;
  /** Visitors seen in the last five minutes. */
  online: number;
  totals: { visitors: number; views: number };
  /** The same totals for the period just before. */
  previous: { visitors: number; views: number };
  daily: { date: string; visitors: number; views: number }[];
  pages: { path: string; title: string | null; views: number }[];
  sources: TrafficGroup[];
  devices: TrafficGroup[];
  browsers: TrafficGroup[];
}

/** Choices offered by the article editor. */
export interface ArticleOptions {
  categories: string[];
  authors: string[];
  /** Tags already used on other articles. */
  tags: string[];
  media: MediaAsset[];
}

export interface RecordInput {
  title: string;
  subtitle: string;
  owner: string;
  status: string;
  notes?: string;
  summary?: string;
  body?: string;
  tags?: string;
  publishAt?: string;
  image?: string;
  adType?: string;
  linkUrl?: string;
  adsenseSlot?: string;
  startsAt?: string;
  endsAt?: string;
  slug?: string;
  imageCaption?: string;
  imageCredit?: string;
  socialImage?: string;
  gallery?: string[];
  seoTitle?: string;
  seoDescription?: string;
  isFeatured?: string;
  isBreaking?: string;
  noindex?: string;
  showInFooter?: string;
  /** Video editor only. */
  source?: string;
  url?: string;
  duration?: string;
  featured?: string;
}

export interface RecordList {
  records: AdminRecord[];
  total: number;
}

export interface HistoryEntry {
  title: string;
  meta: string;
}

export interface AdminUser {
  id: string | number;
  name: string;
  email: string;
  initials: string;
  role: string;
  jobTitle: string;
  bio: string;
  /** What the account's role allows, e.g. "articles.index"; missing when the server does not say. */
  permissions?: string[];
  /** A super admin may do everything. */
  isSuperAdmin?: boolean;
}

/** A role the staff form may offer. */
export interface StaffRole {
  value: string;
  label: string;
}

export interface DashboardStat {
  label: string;
  value: string;
  hint: string;
  icon: "article" | "globe" | "draft" | "clock" | "folder" | "users" | "image" | "user";
}

export interface ActivityEntry {
  actor: string;
  initials: string;
  action: string;
  target: string;
  relative: string;
  absolute: string;
}

export interface SystemStatusRow {
  name: string;
  detail: string;
  status: "Connected" | "Degraded" | "Offline";
  icon: "plug" | "storage" | "globe" | "card";
}

export interface Dashboard {
  stats: DashboardStat[];
  activity: ActivityEntry[];
  system: SystemStatusRow[];
}

export interface AdminNotification {
  id: string;
  title: string;
  body: string;
  relative: string;
}

export interface MediaAsset {
  id: string;
  /** Missing from older answers, which only held images. */
  type?: "image" | "video";
  title: string;
  /** "JPG · 1.2 MB" */
  meta: string;
  /** Absolute or /public URL; gradient placeholder is used when empty. */
  url?: string | null;
}

export interface SyncJob {
  id: string;
  name: string;
  detail: string;
  status: "Success" | "Failed" | "Running";
}

export interface IntegrationStatus {
  provider: string;
  connection: string;
  lastSync: string;
  recordsUpdated: string;
  openErrors: string;
  jobs: SyncJob[];
}

/** Admin Email / SMTP page (GET /admin/mail). Password is never returned. */
export interface MailSettings {
  mailer: "smtp" | "log";
  host: string;
  port: string;
  username: string;
  /** Empty, "smtp", or "smtps" (TLS). */
  scheme: string;
  fromAddress: string;
  fromName: string;
  hasPassword: boolean;
  isConfigured: boolean;
  usingEnvFallback: boolean;
}

export interface SiteSettings extends SocialSettings {
  websiteName: string;
  contactEmail: string;
  contactAddress: string;
  description: string;
  defaultStatus: string;
  timezone: string;
  requireApproval: boolean;
  notifyEditors: boolean;
  /** Google Analytics 4 Measurement ID ("G-…"); empty means analytics is off. */
  gaMeasurementId: string;
  /** AdSense publisher ID ("ca-pub-…"); empty means no ads. */
  adsenseClientId: string;
  /** AdSense ad unit for the places without an ad of their own (set on the Google Ads page). */
  adsenseDefaultSlot: string;
  /** Sample ads in the empty ad places (switched on the Google Ads page). */
  showSampleAds: boolean;
  consentMode: "builtin" | "google";
  /** Search and share settings (admin "SEO" screen). */
  seoSiteUrl: string;
  seoTitleTemplate: string;
  seoDefaultImage: string;
  seoTwitterHandle: string;
  seoIndexing: boolean;
  seoIndexDataPages: boolean;
  seoGoogleVerification: string;
  seoBingVerification: string;
}

/** One website page in the SEO screen: its built-in text and what the editor wrote over it. */
export interface AdminSeoPage {
  path: string;
  label: string;
  defaultTitle: string;
  defaultDescription: string;
  title: string;
  description: string;
  image: string;
  noindex: boolean;
}

export interface SeoHealthCheck {
  key: string;
  label: string;
  status: "good" | "warning" | "error" | "info";
  detail: string;
}

/** One competition in the series arrangement screen. */
export interface SeriesRow {
  id: string;
  name: string;
  /** "T20I · T20 · International" */
  detail: string;
  /** In progress, Upcoming, Completed or No matches yet. */
  status: string;
}

/** The website's series strip: competitions on show in their order, and the hidden ones. */
export interface SeriesArrangement {
  visible: SeriesRow[];
  hidden: SeriesRow[];
}

/** One team in the admin "Team Fixtures" screen. */
export interface HomeTeamRow {
  id: string;
  name: string;
  /** "International" or "Domestic" */
  detail: string;
  /** Matches of the team in the synced fixtures. */
  matches: number;
}

/** The teams chosen for the home page's Team Fixtures section, in order, and all the others. */
export interface HomeTeamChoice {
  /** Most teams that can be chosen. */
  limit: number;
  selected: HomeTeamRow[];
  available: HomeTeamRow[];
  /** Names the website shows by itself while nothing is chosen. */
  automatic: string[];
}

/** One match in play in the admin "Live Match Center" screen. */
export interface LiveCentreRow {
  id: string;
  /** "India v New Zealand" */
  name: string;
  /** Competition and format, e.g. "ICC World Test Championship · TEST". */
  detail: string;
  /** The feed's status, e.g. "1st Innings" or "Stump Day 2". */
  status: string;
  /** On a break: the website shows it after the matches being played. */
  paused: boolean;
  international: boolean;
}

/** The matches put first in the home page's Live Match Center, in order, and the other matches in play. */
export interface LiveCentreChoice {
  selected: LiveCentreRow[];
  available: LiveCentreRow[];
}

export interface AdminSeo {
  pages: AdminSeoPage[];
  health: SeoHealthCheck[];
}

/** A legal page listed in the admin "Legal Pages" screen. */
export interface AdminPageSummary {
  slug: string;
  label: string;
  /** False while the website's built-in text is still in use. */
  customised: boolean;
  updatedAt: string | null;
}

/** The saved text of a legal page, in the editor format ("## Heading", "- bullet", paragraphs). */
export interface AdminPage {
  slug: string;
  title: string;
  description: string;
  content: string;
  updatedAt: string | null;
}

export interface PermissionModule {
  key: string;
  label: string;
  /** Restricted modules only allow "view". */
  restricted: boolean;
  granted: Record<string, boolean>;
}

export interface RoleSummary {
  slug: string;
  name: string;
  description: string;
  system: boolean;
  /** Made in the dashboard, so it can be deleted. */
  custom?: boolean;
}

export interface PermissionMatrix {
  roles: RoleSummary[];
  selected: string;
  actions: string[];
  modules: PermissionModule[];
  updatedAt: string;
  /** Whether the signed-in account may create and delete roles. */
  can?: { create: boolean; delete: boolean };
}

export interface FormState {
  status: "idle" | "success" | "error";
  message: string;
}
