import { SESSION_COOKIE } from "@/lib/admin/session";
import { apiConfig } from "@/lib/api/config";

/**
 * Passes a page view from the visitor's browser on to the API, which adds it to the day's totals for the admin's
 * Analytics page. It always answers 204: counting must never disturb the page.
 */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  const form = new URLSearchParams(await request.text());
  const path = form.get("path") ?? "";
  // Someone signed in to the dashboard is the newsroom at work, not traffic.
  const signedIn = (request.headers.get("cookie") ?? "").includes(`${SESSION_COOKIE}=`);

  if (apiConfig.useMocks || signedIn || !path.startsWith("/") || path.length > 255) {
    return done;
  }

  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";

  await fetch(`${apiConfig.baseUrl}/visits`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      // Used by the API to count the visitor once a day; neither is stored.
      "X-Visitor-Ip": address,
      "X-Visitor-Agent": (request.headers.get("user-agent") ?? "").slice(0, 400),
    },
    body: JSON.stringify({ path, source: (form.get("source") ?? "").slice(0, 100) }),
    signal: AbortSignal.timeout(apiConfig.timeoutMs),
    cache: "no-store",
  }).catch(() => null);

  return done;
}
