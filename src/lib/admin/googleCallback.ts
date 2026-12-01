import "server-only";

import { redirect, unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";

import { ApiError } from "@/lib/api/client";

import { finishGoogleConnection } from "./data";
import type { GoogleService } from "./types";

/**
 * Where Google sends the administrator after its sign-in. The code is passed to the API, which keeps the connection,
 * and the page that started the sign-in shows the result.
 */
export async function finishGoogleSignIn(request: NextRequest, service: GoogleService): Promise<never> {
  const back = (message: string): string => `/admin/${service}?error=${encodeURIComponent(message)}`;
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");

  if (!code || !state) {
    redirect(back(params.get("error") === "access_denied" ? "The Google sign-in was cancelled." : "Google did not complete the sign-in."));
  }

  let target = `/admin/${service}?connected=1`;

  try {
    await finishGoogleConnection(service, code, state);
  } catch (error) {
    // Next.js's own signals (such as the redirect to the login page) pass through.
    unstable_rethrow(error);
    target = back(error instanceof ApiError && error.status && error.status < 500 ? error.message : "The account could not be connected.");
  }

  redirect(target);
}
