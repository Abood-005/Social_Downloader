import { getVideoInfo } from "@/lib/engine";
import { errorResponse, failureResponse, isOwnPage, readBody, refuse } from "../_lib/respond";

/** Reads what is behind a link. */
export async function POST(request: Request) {
  if (!isOwnPage(request)) return refuse();
  const { url } = await readBody(request);
  if (typeof url !== "string") return errorResponse("INVALID_LINK");

  try {
    // The signal stops yt-dlp when the person cancels.
    return Response.json(await getVideoInfo(url, request.signal), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failureResponse(error);
  }
}
