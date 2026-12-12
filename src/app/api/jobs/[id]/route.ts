import { cancelDownload } from "@/lib/engine";
import { isOwnPage, refuse } from "../../_lib/respond";

/** Cancels a download. Also fine when there is nothing left to cancel. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isOwnPage(request)) return refuse();
  const { id } = await params;
  cancelDownload(id);
  return new Response(null, { status: 204 });
}
