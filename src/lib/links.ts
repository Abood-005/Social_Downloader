import type { ErrorCode, Platform } from "./types";

/** Hosts must match exactly. "instagram.com.example.net" is not Instagram. */
const hosts: Record<string, Platform> = {
  "instagram.com": "instagram",
  "www.instagram.com": "instagram",
  "tiktok.com": "tiktok",
  "www.tiktok.com": "tiktok",
  "m.tiktok.com": "tiktok",
  "vm.tiktok.com": "tiktok",
  "vt.tiktok.com": "tiktok",
  "facebook.com": "facebook",
  "www.facebook.com": "facebook",
  "m.facebook.com": "facebook",
  "web.facebook.com": "facebook",
  "fb.watch": "facebook",
};

export const platformNames: Record<Platform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
};

const maxLength = 2048;

export type LinkResult =
  | { ok: true; url: string; platform: Platform }
  | { ok: false; code: Extract<ErrorCode, "INVALID_LINK" | "UNSUPPORTED_SITE"> };

function readOne(text: string): LinkResult {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, code: "INVALID_LINK" };
  }

  const platform = Object.hasOwn(hosts, url.hostname) ? hosts[url.hostname] : undefined;
  if (!platform) return { ok: false, code: "UNSUPPORTED_SITE" };

  const hasExtras = url.username !== "" || url.password !== "" || url.port !== "";
  if (hasExtras || url.pathname === "/" || text.length > maxLength) {
    return { ok: false, code: "INVALID_LINK" };
  }

  url.protocol = "https:";
  url.hash = "";
  return { ok: true, url: url.href, platform };
}

/**
 * Finds a video link in whatever was pasted. Share menus often add text
 * around the link, so the first link from a supported site wins.
 */
export function readLink(text: string): LinkResult {
  const trimmed = text.trim();
  const found = trimmed.match(/https?:\/\/[^\s<>"']+/gi)?.map((link) => link.replace(/[.,;:!?)\]}]+$/, ""));

  if (!found) {
    // Typed without https://, for example "tiktok.com/@name/video/1".
    const looksLikeLink = /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(trimmed);
    return looksLikeLink ? readOne(`https://${trimmed}`) : { ok: false, code: "INVALID_LINK" };
  }

  const results = found.map(readOne);
  return results.find((result) => result.ok) ?? results[0];
}
