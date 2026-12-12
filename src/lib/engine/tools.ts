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

/** The version of each program, or null when it cannot be started. */
export async function getToolStatus(): Promise<{ ytDlp: string | null; ffmpeg: string | null }> {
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
