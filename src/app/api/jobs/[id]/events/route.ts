import { subscribe } from "@/lib/engine";

/** Sends the progress of a download as it happens, until it ends. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const encoder = new TextEncoder();
  let stop: (() => void) | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let ended = false;
      stop = subscribe(id, (event) => {
        if (ended) return;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        if (event.type === "done" || event.type === "cancelled" || event.type === "error") {
          ended = true;
          controller.close();
        }
      });
    },
    // The browser left. The download itself goes on.
    cancel() {
      stop?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
