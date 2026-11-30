import { apiConfig } from "@/lib/api/config";

/** Crawlers and link previews load pages too; their visits are not advertisement views. */
const AUTOMATED = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|lighthouse/i;

/**
 * Passes an advertisement view or click from the visitor's browser on to the API, which adds it to the day's totals.
 * The browser talks to this address, so the API's own address stays on the server. It always answers 204: counting
 * must never disturb the page.
 */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  const form = new URLSearchParams(await request.text());
  const ad = form.get("ad") ?? "";
  const event = form.get("event") ?? "";

  if (
    apiConfig.useMocks ||
    !/^\d{1,12}$/.test(ad) ||
    (event !== "view" && event !== "click") ||
    AUTOMATED.test(request.headers.get("user-agent") ?? "")
  ) {
    return done;
  }

  // Only used by the API to limit how fast one visitor can send; it is not stored with the totals.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";

  await fetch(`${apiConfig.baseUrl}/ads/${ad}/events`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "X-Visitor-Ip": visitor },
    body: JSON.stringify({ event }),
    signal: AbortSignal.timeout(apiConfig.timeoutMs),
    cache: "no-store",
  }).catch(() => null);

  return done;
}
