import { readLink } from "../links";
import { EngineError } from "./errors";

const maxSteps = 5;
const timeout = 15_000;

/** Links that only point to the real address. yt-dlp does not know these kinds. */
function isShort(url: URL): boolean {
  return url.hostname === "fb.watch" || (!url.hostname.endsWith("tiktok.com") && url.pathname.startsWith("/share/"));
}

/** Where Facebook sends you when the video behind a short link is gone. */
function isEmptyWatchPage(url: URL): boolean {
  return /^\/watch\/?$/.test(url.pathname) && !url.searchParams.get("v");
}

/**
 * Follows a share link to the real address of the post. Every step has to stay
 * on a supported site, so a link can never lead the app somewhere else.
 */
export async function followShortLink(address: string, signal?: AbortSignal): Promise<string> {
  let url = new URL(address);

  for (let step = 0; isShort(url); step += 1) {
    if (step === maxSteps) throw new EngineError("NOT_FOUND", "Too many redirects");

    const limit = AbortSignal.timeout(timeout);
    let next: string | null;
    try {
      const response = await fetch(url, {
        redirect: "manual",
        signal: signal ? AbortSignal.any([signal, limit]) : limit,
      });
      next = response.headers.get("location");
      await response.body?.cancel();
    } catch {
      signal?.throwIfAborted();
      throw new EngineError("TIMED_OUT", "The short link did not answer");
    }

    // Dead links answer with a normal page instead of a redirect.
    if (!next) throw new EngineError("NOT_FOUND", "The short link leads nowhere");
    const link = readLink(new URL(next, url).href);
    if (!link.ok) throw new EngineError("NOT_FOUND", "The short link leaves the supported sites");
    url = new URL(link.url);
    if (/^\/(login|accounts\/login)\b/.test(url.pathname)) throw new EngineError("LOGIN_REQUIRED");
    if (isEmptyWatchPage(url)) throw new EngineError("NOT_FOUND");
  }

  // Added by Facebook to track who shared the link.
  for (const name of ["rdid", "share_url", "_rdr"]) url.searchParams.delete(name);
  return url.href;
}
