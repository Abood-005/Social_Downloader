import { locate } from "./locate";
import { run } from "./process";

export function ytDlpPath(): string {
  return process.env.YTDLP_PATH?.trim() || locate("yt-dlp");
}

export function ffmpegPath(): string {
  return process.env.FFMPEG_PATH?.trim() || locate("ffmpeg");
}

/**
 * Only these parts of yt-dlp may run. Profile pages, tag pages and links that
 * lead to other sites are refused instead of being followed.
 */
const allowedSites = [
  "Instagram",
  "InstagramIOS",
  "instagram:story",
  "TikTok",
  "vm.tiktok",
  "facebook",
  "facebook:reel",
];

/** Options for every call. The link always goes last, after "--". */
export function baseArguments(): string[] {
  const args = [
    "--ignore-config",
    "--no-plugin-dirs",
    "--no-cache-dir",
    "--color=never",
    "--encoding=utf-8",
    "--no-playlist",
    "--socket-timeout=20",
    "--retries=3",
    `--ies=${allowedSites.join(",")}`,
  ];
  const ffmpeg = ffmpegPath();
  // By name alone, yt-dlp finds it without help.
  if (ffmpeg !== "ffmpeg") args.push(`--ffmpeg-location=${ffmpeg}`);
  const browser = process.env.COOKIES_FROM_BROWSER?.trim();
  if (browser) args.push(`--cookies-from-browser=${browser}`);
  return args;
}

async function readVersion(command: string, args: string[], pattern: RegExp): Promise<string | null> {
  try {
    const { exitCode, stdout } = await run(command, args, { timeout: 15_000 });
    return exitCode === 0 ? (stdout.match(pattern)?.[1] ?? null) : null;
  } catch {
    return null;
  }
}

export type ToolStatus = { ytDlp: string | null; ffmpeg: string | null };

// Starting yt-dlp takes a second or two, so the answer is kept for a while.
// A missing program is asked about again soon, so an installation shows up quickly.
let remembered: { key: string; at: number; status: Promise<ToolStatus> } | null = null;
const keepFound = 10 * 60 * 1000;
const keepMissing = 15 * 1000;

/** The version of each program, or null when it cannot be started. */
export function getToolStatus(): Promise<ToolStatus> {
  const key = `${ytDlpPath()}|${ffmpegPath()}`;
  const now = Date.now();
  if (remembered && remembered.key === key && now - remembered.at < keepMissing) return remembered.status;
  const status = readStatus();
  remembered = { key, at: now, status };
  void status.then((found) => {
    // Found programs are kept longer by moving the time forward.
    if (remembered?.status === status && found.ytDlp && found.ffmpeg) remembered.at = now + keepFound - keepMissing;
  });
  return status;
}

async function readStatus(): Promise<ToolStatus> {
  const [ytDlp, ffmpeg] = await Promise.all([
    readVersion(ytDlpPath(), ["--ignore-config", "--version"], /^(\S+)/),
    readVersion(ffmpegPath(), ["-version"], /^ffmpeg version (\S+)/),
  ]);
  return { ytDlp, ffmpeg };
}

let ffmpegFound = false;

/** yt-dlp only notices a missing ffmpeg after downloading, so ask first. */
export async function hasFfmpeg(): Promise<boolean> {
  ffmpegFound ||= (await readVersion(ffmpegPath(), ["-version"], /^ffmpeg version (\S+)/)) !== null;
  return ffmpegFound;
}
