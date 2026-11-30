import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "tmn_admin_token";

const API_URL = (process.env.API_URL ?? "").trim().replace(/\/+$/, "");

/**
 * Whether the API says there is no story at this address. Anything but a clear "no" counts as "there may be one", so
 * a slow or failing API never turns a real story into a missing page.
 */
async function isMissingStory(slug: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/articles/${slug}/exists`, {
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

/**
 * A story page starts streaming before it knows whether the story exists, so its "not found" would be sent as a
 * success. Asking here first lets a missing story be answered with 404. Only whole page loads are checked: moving
 * around inside the website shows the same "not found" page without another request.
 */
async function story(request: NextRequest) {
  const destination = request.headers.get("sec-fetch-dest");
  const slug = request.nextUrl.pathname.split("/")[2] ?? "";

  if (!API_URL || (destination && destination !== "document") || !(await isMissingStory(slug))) {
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

export function proxy(request: NextRequest) {
  return request.nextUrl.pathname.startsWith("/news/") ? story(request) : admin(request);
}

export const config = {
  matcher: ["/admin/:path*", "/news/:slug"],
};
