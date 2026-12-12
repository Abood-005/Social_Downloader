const maxBytes = 5 * 1024 * 1024;
const timeout = 8_000;
const types = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

/**
 * Downloads a thumbnail and returns it as a data address. The sites refuse to
 * show their pictures on other pages, so the browser cannot load them itself.
 */
export async function loadThumbnail(address: string | null, signal?: AbortSignal): Promise<string | null> {
  if (!address) return null;
  try {
    const url = new URL(address);
    // Real picture servers have a name. This keeps requests away from local addresses.
    if (url.protocol !== "https:" || !/\.[a-z]{2,}$/i.test(url.hostname) || url.port !== "") return null;

    const limit = AbortSignal.timeout(timeout);
    const response = await fetch(url, {
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
    });
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    if (!response.ok || !response.body || !types.has(type)) {
      await response.body?.cancel();
      return null;
    }

    const parts: Uint8Array[] = [];
    let size = 0;
    const reader = response.body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      parts.push(part.value);
    }
    return `data:${type};base64,${Buffer.concat(parts).toString("base64")}`;
  } catch {
    // A missing picture is no reason to refuse the video.
    return null;
  }
}
