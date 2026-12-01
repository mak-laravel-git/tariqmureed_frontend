import { getAdminToken } from "@/lib/admin/session";
import { apiConfig } from "@/lib/api/config";

/** The API's limit for a video (100 MB) and room for the rest of the upload form. */
const MAX_BYTES = 101 * 1024 * 1024;

const answer = (status: number, message: string) => Response.json({ message }, { status });

/**
 * Passes a video from the dashboard to the API as it arrives, so a large file is never held in memory here. Server
 * Actions take whole files into memory and have a much smaller limit, which is why videos have their own address.
 */
export async function POST(request: Request) {
  // Only pages of this website may send files: a form on another site arrives with its own origin.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    return answer(403, "This upload was not sent from the dashboard.");
  }

  const token = await getAdminToken();

  if (!token) {
    return answer(401, "Sign in again to upload.");
  }

  const type = request.headers.get("content-type") ?? "";
  const length = request.headers.get("content-length");

  if (!request.body || !type.startsWith("multipart/form-data") || !length) {
    return answer(400, "Choose a video to upload.");
  }

  if (Number(length) > MAX_BYTES) {
    return answer(413, "Videos must be 100 MB or smaller.");
  }

  if (apiConfig.useMocks) {
    return answer(503, "Videos can be uploaded once the website is connected to its API.");
  }

  try {
    const response = await fetch(`${apiConfig.baseUrl}/admin/media`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "Content-Type": type, "Content-Length": length },
      body: request.body,
      // Needed to send a body that is still arriving.
      duplex: "half",
      signal: AbortSignal.timeout(10 * 60 * 1000),
      cache: "no-store",
    } as RequestInit & { duplex: "half" });

    const payload: unknown = await response.json().catch(() => null);

    if (response.status === 413) {
      return answer(413, "The server does not accept a file this large.");
    }

    return Response.json(payload ?? { message: "The video could not be uploaded." }, { status: response.status });
  } catch (error) {
    console.error("[media] video upload failed:", error);

    return answer(502, "The video could not be uploaded. Please try again.");
  }
}
