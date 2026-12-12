import { getToolStatus } from "@/lib/engine";

/** Says which versions of yt-dlp and ffmpeg were found. */
export async function GET() {
  return Response.json(await getToolStatus(), { headers: { "Cache-Control": "no-store" } });
}
