import { startDownload } from "@/lib/engine";
import type { Quality } from "@/lib/types";
import { errorResponse, failureResponse, isOwnPage, readBody, refuse } from "../_lib/respond";

function isQuality(value: unknown): value is Quality {
  return value === "best" || value === "small" || value === "audio";
}

/** Starts a download and answers right away with its id. */
export async function POST(request: Request) {
  if (!isOwnPage(request)) return refuse();
  const { url, itemIndex, quality } = await readBody(request);
  if (typeof url !== "string" || typeof itemIndex !== "number" || !isQuality(quality)) {
    return errorResponse("INVALID_LINK");
  }

  try {
    return Response.json(startDownload({ url, itemIndex, quality }), { status: 202 });
  } catch (error) {
    return failureResponse(error);
  }
}
