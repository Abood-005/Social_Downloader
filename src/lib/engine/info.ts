import { readLink } from "../links";
import type { Platform, VideoInfo, VideoItem } from "../types";
import { EngineError, readError } from "./errors";
import { run } from "./process";
import { followShortLink } from "./short-links";
import { loadThumbnail } from "./thumbnail";
import { baseArguments, ytDlpPath } from "./tools";

const infoTimeout = 60_000;
export const maxItems = 20;

type RawFormat = { vcodec?: string | null; width?: number | null; height?: number | null };

/** The parts of yt-dlp's answer that we use. Anything can be missing. */
export type RawVideo = {
  title?: string | null;
  description?: string | null;
  uploader?: string | null;
  channel?: string | null;
  duration?: number | null;
  thumbnail?: string | null;
  width?: number | null;
  height?: number | null;
  playlist_index?: number | null;
  formats?: RawFormat[] | null;
  entries?: (RawVideo | null)[] | null;
};

const maxTitle = 200;

/** For example "1.3M views · 23K reactions | " at the start of a Facebook title. */
const counts = /^[\d.,]+\s?[KMB]? (views|reactions|likes|comments|shares)( · [\d.,]+\s?[KMB]? \w+)* \| /i;

/**
 * Instagram names every post "Video by someone", TikTok cuts its titles short, and
 * Facebook starts with view counts. The first line of the caption is better each time.
 */
export function titleOf(video: Pick<RawVideo, "title" | "description">): string {
  const original = video.title?.trim() ?? "";
  const title = original.replace(counts, "");
  const caption =
    video.description
      ?.split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line !== "" && !/^(#\S+\s*)+$/.test(line)) ?? "";
  const weak =
    title === "" ||
    /^(video|reel|post|story) by /i.test(title) ||
    title !== original ||
    /(\.\.\.|…)$/.test(title);
  const best = weak && caption ? caption : title;

  const withoutTags = best.replace(/(\s+#[^\s#]+)+\s*$/u, "");
  const text = withoutTags || best;
  return text.length > maxTitle ? `${text.slice(0, maxTitle).replace(/\s+\S*$/u, "")}...` : text;
}

function authorOf(video: RawVideo, platform: Platform): string | null {
  // Instagram puts the account name in "channel", TikTok puts it in "uploader".
  const names = platform === "instagram" ? [video.channel, video.uploader] : [video.uploader, video.channel];
  return names.find((name) => name?.trim())?.trim() ?? null;
}

function hasPicture(format: RawFormat): boolean {
  // Photo slideshows only list a sound file, marked "none". Unknown counts as video.
  return format.vcodec !== "none";
}

function largest(video: RawVideo): { width: number | null; height: number | null } {
  const sizes = [video, ...(video.formats ?? [])].flatMap(({ width, height }) =>
    width && height ? [{ width, height }] : [],
  );
  return sizes.reduce<{ width: number | null; height: number | null }>(
    (best, size) => (size.width * size.height > (best.width ?? 0) * (best.height ?? 0) ? size : best),
    { width: null, height: null },
  );
}

export function toItems(raw: RawVideo, platform: Platform): VideoItem[] {
  const videos = raw.entries ?? [raw];
  return videos.flatMap((video, position) => {
    if (!video?.formats?.some(hasPicture)) return [];
    return [
      {
        // Photos in the same post are skipped, but the numbers have to match the post.
        index: raw.entries ? (video.playlist_index ?? position + 1) : 1,
        title: titleOf(video) || titleOf(raw),
        author: authorOf(video, platform) ?? authorOf(raw, platform),
        durationSeconds: video.duration ?? null,
        thumbnailUrl: video.thumbnail ?? null,
        ...largest(video),
      },
    ];
  });
}

/** Reads what is behind a link without downloading the video. */
export async function getVideoInfo(text: string, signal?: AbortSignal): Promise<VideoInfo> {
  const link = readLink(text);
  if (!link.ok) throw new EngineError(link.code);
  const url = await followShortLink(link.url, signal);

  const { stdout, stderr } = await run(
    ytDlpPath(),
    [
      ...baseArguments(),
      "--dump-single-json",
      // Photos have no video formats. This keeps one photo from failing the whole post.
      "--ignore-no-formats-error",
      `--playlist-items=1:${maxItems}`,
      "--",
      url,
    ],
    { signal, timeout: infoTimeout },
  );

  let raw: RawVideo | null = null;
  try {
    raw = JSON.parse(stdout) as RawVideo | null;
  } catch {
    // Handled below, together with the "null" that yt-dlp prints on errors.
  }
  const items = raw ? toItems(raw, link.platform) : [];
  if (items.length === 0) {
    const code = readError(stderr);
    if (code === "FAILED" && raw) throw new EngineError("NO_VIDEO");
    if (code === "FAILED") console.error("yt-dlp could not read the link:", stderr.trim().split("\n").at(-1));
    throw new EngineError(code);
  }

  const thumbnails = await Promise.all(items.map((item) => loadThumbnail(item.thumbnailUrl, signal)));
  signal?.throwIfAborted();
  return {
    platform: link.platform,
    sourceUrl: url,
    items: items.map((item, position) => ({ ...item, thumbnailUrl: thumbnails[position] })),
  };
}
