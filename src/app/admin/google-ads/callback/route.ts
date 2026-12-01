import type { NextRequest } from "next/server";

import { finishGoogleSignIn } from "@/lib/admin/googleCallback";

/** Where Google sends the administrator after its AdSense sign-in. */
export async function GET(request: NextRequest): Promise<Response> {
  return finishGoogleSignIn(request, "google-ads");
}
