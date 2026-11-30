import { redirect, unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";

import { finishAdsenseConnection } from "@/lib/admin/data";
import { ApiError } from "@/lib/api/client";

const back = (message: string): string => `/admin/google-ads?error=${encodeURIComponent(message)}`;

/**
 * Where Google sends the administrator after its AdSense sign-in. The code is passed to the API, which keeps the
 * connection, and the Google Ads page shows the result.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");

  if (!code || !state) {
    redirect(back(params.get("error") === "access_denied" ? "The Google sign-in was cancelled." : "Google did not complete the sign-in."));
  }

  let target = "/admin/google-ads?connected=1";

  try {
    await finishAdsenseConnection(code, state);
  } catch (error) {
    // Next.js's own signals (such as the redirect to the login page) pass through.
    unstable_rethrow(error);
    target = back(error instanceof ApiError && error.status && error.status < 500 ? error.message : "The account could not be connected.");
  }

  redirect(target);
}
