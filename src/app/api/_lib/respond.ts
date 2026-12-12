import { EngineError } from "@/lib/engine";
import type { ErrorCode } from "@/lib/types";

const statuses: Record<ErrorCode, number> = {
  INVALID_LINK: 400,
  UNSUPPORTED_SITE: 400,
  LOGIN_REQUIRED: 403,
  NOT_FOUND: 404,
  NO_VIDEO: 404,
  TOO_LARGE: 413,
  RATE_LIMITED: 429,
  FAILED: 500,
  TOOL_MISSING: 503,
  TIMED_OUT: 504,
};

const noStore = { "Cache-Control": "no-store" };

export function errorResponse(code: ErrorCode, status = statuses[code]): Response {
  return Response.json({ error: { code } }, { status, headers: noStore });
}

/** Turns anything that was thrown into an answer, without showing details from this computer. */
export function failureResponse(error: unknown): Response {
  if (error instanceof EngineError) return errorResponse(error.code);
  const cancelled = error instanceof Error && (error.name === "AbortError" || error.name === "ResponseAborted");
  if (!cancelled) console.error("The request failed:", error);
  return errorResponse("FAILED");
}

const ownNames = new Set(["127.0.0.1", "localhost"]);

/**
 * Browsers say which page sent a request. Only pages of this app may start or
 * stop downloads. Without this, any website open in the browser could do it.
 */
export function isOwnPage(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  const { protocol, hostname, host } = new URL(origin);
  return protocol === "http:" && ownNames.has(hostname) && host === request.headers.get("host");
}

export function refuse(): Response {
  return errorResponse("FAILED", 403);
}

/** The JSON body, or an empty object when it is missing or broken. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
