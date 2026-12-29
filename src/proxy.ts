import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "tmn_admin_token";

const API_URL = (process.env.API_URL ?? "").trim().replace(/\/+$/, "");

/** The pages that have an address of their own and are checked before they start (see page()). */
const CHECKED_PAGES = ["matches", "players", "teams", "series", "writers", "videos"];

/**
 * Whether the API says there is nothing at this address. Anything but a clear "no" counts as "there may be one", so
 * a slow or failing API never turns a real page into a missing page.
 */
async function isMissing(path: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/${path}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    const body: { data?: { exists?: boolean } } | null = response.ok ? await response.json() : null;

    return body?.data?.exists === false;
  } catch {
    return false;
  }
}

/** The address part as typed, or as it stands when it is not valid percent-encoding. */
function safelyDecoded(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

/**
 * A page starts streaming before it knows whether the story, match, player, team, series or writer exists, so its
 * "not found" would be sent as a success. Asking here first lets a missing page be answered with 404. Only whole page
 * loads are checked: moving around inside the website shows the same "not found" page without another request.
 */
async function page(request: NextRequest) {
  const destination = request.headers.get("sec-fetch-dest");
  const [, section = "", slug = ""] = request.nextUrl.pathname.split("/");
  const encoded = encodeURIComponent(safelyDecoded(slug));
  const path = section === "news" ? `articles/${encoded}/exists` : `exists/${section}/${encoded}`;

  if (!API_URL || (destination && destination !== "document") || !(await isMissing(path))) {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL("/story-not-found", request.url), { status: 404 });
}

/**
 * Keeps /admin/* behind the Laravel Sanctum session cookie. The token itself is validated
 * by the API on every request; this only avoids rendering admin pages for anonymous visitors.
 */
function admin(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (!request.cookies.get(SESSION_COOKIE)) {
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);

    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

/**
 * Addresses with a "?tab=..." (the tabs of a match, series, team...) show the same page as the one without it, so
 * search engines are asked not to list them. The header does the same as a robots meta tag and needs no page of its own.
 */
function keepTabsOutOfSearch(request: NextRequest, response: NextResponse): NextResponse {
  if (request.nextUrl.searchParams.has("tab")) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }

  return response;
}

export async function proxy(request: NextRequest) {
  const section = request.nextUrl.pathname.split("/")[1] ?? "";

  if (section === "admin") {
    return admin(request);
  }

  const response = section === "news" || CHECKED_PAGES.includes(section) ? await page(request) : NextResponse.next();

  return keepTabsOutOfSearch(request, response);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/news/:slug",
    "/matches/:slug",
    "/players/:slug",
    "/teams/:slug",
    "/series/:slug",
    "/writers/:slug",
    "/videos/:slug",
    // Any other page that is opened with a "?tab=..." in its address.
    { source: "/:path*", has: [{ type: "query", key: "tab" }] },
  ],
};
