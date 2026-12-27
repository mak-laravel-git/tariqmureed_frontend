import { type CropRatio, cropRatios } from "./crop";
import type { ResourceKey, StatusTab } from "./types";

export interface ResourceConfig {
  key: ResourceKey;
  /** Sidebar and page title. */
  label: string;
  /** Singular noun used in buttons and breadcrumbs. */
  singular: string;
  description: string;
  /** "article" renders the rich article editor, "staff" the account editor, "generic" the shared record form. */
  form: "article" | "advertisement" | "staff" | "video" | "generic";
  /** Path segment below /admin/api on the Laravel side. */
  apiPath: string;
  readOnly?: boolean;
  newLabel?: string;
  /** The editor offers a picture (author photo, category image) under this label. */
  imageLabel?: string;
  /** Shape selected when that picture is cropped. */
  imageRatio?: CropRatio;
  /** The editor offers a switch to list the record in the website footer (categories). */
  footerOption?: boolean;
  /** Column heading overrides: [title, subtitle, owner, status, updated], plus any columns the list adds. */
  columns?: string[];
}

export const resources: Record<ResourceKey, ResourceConfig> = {
  content: {
    key: "content",
    label: "Content Management",
    singular: "article",
    description: "Create, review and publish stories across the TMN Sport network.",
    form: "article",
    apiPath: "articles",
  },
  categories: {
    key: "categories",
    label: "Categories",
    singular: "category",
    description: "Organise the editorial taxonomy used across published content.",
    form: "generic",
    apiPath: "categories",
    imageLabel: "Category image",
    imageRatio: cropRatios.category,
    footerOption: true,
  },
  series: {
    key: "series",
    label: "Series & Tournaments",
    singular: "series",
    description: "Maintain competitions, fixtures and featured series shortcuts.",
    form: "generic",
    apiPath: "competitions",
    readOnly: true,
  },
  advertisements: {
    key: "advertisements",
    label: "Advertisement Management",
    singular: "advertisement",
    description: "Choose which advertisement runs on each place of the website.",
    form: "advertisement",
    apiPath: "advertisements",
  },
  staff: {
    key: "staff",
    label: "Staff Management",
    singular: "staff member",
    description: "Create newsroom accounts and manage their roles and passwords.",
    form: "staff",
    apiPath: "staff",
    imageLabel: "Photo",
    columns: ["Name", "Employee ID", "Email", "Phone", "Role", "Status", "Updated"],
  },
  authors: {
    key: "authors",
    label: "Authors",
    singular: "author",
    description: "Maintain the journalists and analysts credited on stories.",
    form: "generic",
    apiPath: "writers",
    imageLabel: "Author photo",
    imageRatio: cropRatios.avatar,
  },
  videos: {
    key: "videos",
    label: "Videos",
    singular: "video",
    description: "Upload clips or link videos from YouTube and other sites for the Videos page.",
    form: "video",
    apiPath: "videos",
    newLabel: "Add video",
    columns: ["Video", "Category", "Source", "Status", "Updated"],
  },
  activity: {
    key: "activity",
    label: "Activity Logs",
    singular: "log entry",
    description: "Review every action taken across the editorial platform.",
    form: "generic",
    apiPath: "activity-logs",
    readOnly: true,
  },
  subscribers: {
    key: "subscribers",
    label: "Newsletter Subscribers",
    singular: "subscriber",
    description: "Email addresses signed up for the daily briefing on the website.",
    form: "generic",
    apiPath: "newsletter-subscribers",
    readOnly: true,
    columns: ["Email", "List", "Source", "Status", "Subscribed"],
  },
};

export function isResourceKey(value: string): value is ResourceKey {
  return value in resources;
}

export const statusTabs: { key: StatusTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "pending", label: "Pending" },
  { key: "archived", label: "Archived" },
];

export const statusOptions = ["Active", "Published", "Draft", "Pending", "Scheduled", "Archived"];

/** Statuses grouped by the filter tab above each table. */
export const tabStatuses: Record<StatusTab, string[] | null> = {
  all: null,
  active: ["Active", "Published", "Live"],
  pending: ["Pending", "Draft", "Scheduled", "Upcoming"],
  archived: ["Archived"],
};

export function resolveTab(value: string | undefined): StatusTab {
  return statusTabs.find((tab) => tab.key === value)?.key ?? "all";
}

/** A menu entry. One with children opens a sub-menu instead of a page. */
export interface AdminNavItem {
  label: string;
  href: string;
  icon: string;
  match: string;
  children?: { label: string; href: string; match: string }[];
}

export const adminNav: { heading?: string; items: AdminNavItem[] }[] = [
  {
    items: [
      { label: "Dashboard", href: "/admin", icon: "dashboard", match: "/admin" },
      { label: "Analytics", href: "/admin/analytics", icon: "pulse", match: "/admin/analytics" },
      { label: "Google Analytics", href: "/admin/google-analytics", icon: "globe", match: "/admin/google-analytics" },
    ],
  },
  {
    heading: "Content",
    items: [
      { label: "Content Management", href: "/admin/content", icon: "article", match: "/admin/content" },
      { label: "Categories", href: "/admin/categories", icon: "folder", match: "/admin/categories" },
      { label: "Media Library", href: "/admin/media", icon: "image", match: "/admin/media" },
      { label: "Videos", href: "/admin/videos", icon: "video", match: "/admin/videos" },
      { label: "Authors", href: "/admin/authors", icon: "users", match: "/admin/authors" },
      { label: "Series & Tournaments", href: "/admin/series", icon: "trophy", match: "/admin/series" },
      { label: "Team Fixtures", href: "/admin/home-teams", icon: "users", match: "/admin/home-teams" },
      { label: "Live Match Center", href: "/admin/live-centre", icon: "pulse", match: "/admin/live-centre" },
      {
        label: "Ads Management",
        href: "/admin/advertisements",
        icon: "megaphone",
        match: "/admin/advertisements",
        children: [
          { label: "Advertisements", href: "/admin/advertisements", match: "/admin/advertisements" },
          { label: "Ad Performance", href: "/admin/advertisements/performance", match: "/admin/advertisements/performance" },
          { label: "Google Ads", href: "/admin/google-ads", match: "/admin/google-ads" },
        ],
      },
    ],
  },
  {
    heading: "Operations",
    items: [
      { label: "API Integration", href: "/admin/integrations", icon: "plug", match: "/admin/integrations" },
      { label: "SEO", href: "/admin/seo", icon: "search", match: "/admin/seo" },
      { label: "Legal Pages", href: "/admin/pages", icon: "article", match: "/admin/pages" },
      { label: "Website Settings", href: "/admin/settings", icon: "sliders", match: "/admin/settings" },
      { label: "Email / SMTP", href: "/admin/email", icon: "bell", match: "/admin/email" },
      { label: "Subscribers", href: "/admin/subscribers", icon: "user", match: "/admin/subscribers" },
    ],
  },
  {
    heading: "Administration",
    items: [
      { label: "Staff Management", href: "/admin/staff", icon: "user", match: "/admin/staff" },
      { label: "Roles & Permissions", href: "/admin/roles", icon: "shield", match: "/admin/roles" },
      { label: "Activity Logs", href: "/admin/activity", icon: "pulse", match: "/admin/activity" },
    ],
  },
];
