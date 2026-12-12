import { open } from "node:fs/promises";
import { Readable } from "node:stream";
import { getFinishedFile } from "@/lib/engine";
import { errorResponse } from "../../../_lib/respond";

/** Titles can hold emoji and any script, so the name has to be encoded for the header. */
function encodeName(name: string): string {
  return encodeURIComponent(name).replace(/['()*]/g, (mark) => `%${mark.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Sends the finished file. It is read in pieces, so its size does not matter. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = getFinishedFile(id);
  if (!file) return errorResponse("NOT_FOUND");

  // Finished files are removed after an hour, so it can be gone by now.
  const handle = await open(/* turbopackIgnore: true */ file.path).catch(() => null);
  if (!handle) return errorResponse("NOT_FOUND");

  return new Response(Readable.toWeb(handle.createReadStream()) as ReadableStream<Uint8Array>, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeName(file.fileName)}`,
      "Cache-Control": "no-store",
    },
  });
}
