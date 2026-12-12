import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

type Environment = Record<string, string | undefined>;

function isOnPath(file: string, env: Environment): boolean {
  // Windows itself writes "Path", other programs often write "PATH".
  const list = env.PATH ?? env.Path ?? "";
  return list
    .split(path.delimiter)
    .some((folder) => folder !== "" && existsSync(path.join(/* turbopackIgnore: true */ folder, file)));
}

function foldersIn(parent: string): string[] {
  try {
    return readdirSync(/* turbopackIgnore: true */ parent, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(parent, entry.name));
  } catch {
    return [];
  }
}

/** Where winget puts yt-dlp, and the ffmpeg that is made for it. */
function wingetFiles(program: "yt-dlp" | "ffmpeg", env: Environment): string[] {
  const roots = [
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, "Microsoft", "WinGet", "Packages"),
    env.ProgramFiles && path.join(env.ProgramFiles, "WinGet", "Packages"),
  ].filter((root): root is string => Boolean(root));

  return roots.flatMap(foldersIn).flatMap((folder) => {
    const name = path.basename(folder);
    if (program === "yt-dlp") return name.startsWith("yt-dlp.yt-dlp_") ? [path.join(folder, "yt-dlp.exe")] : [];
    if (!/^(yt-dlp|Gyan|BtbN)\.FFmpeg/i.test(name)) return [];
    return foldersIn(folder).map((version) => path.join(version, "bin", "ffmpeg.exe"));
  });
}

/**
 * Finds a program by name. A terminal or editor that was already open during the
 * installation does not know about new programs, so on Windows this also looks
 * where winget installs them.
 */
export function locate(
  program: "yt-dlp" | "ffmpeg",
  env: Environment = process.env,
  platform: NodeJS.Platform = process.platform,
): string {
  if (platform !== "win32" || isOnPath(`${program}.exe`, env)) return program;
  const found = wingetFiles(program, env)
    .filter((file) => existsSync(/* turbopackIgnore: true */ file))
    .map((file) => ({ file, changed: statSync(/* turbopackIgnore: true */ file).mtimeMs }))
    .sort((a, b) => b.changed - a.changed);
  return found[0]?.file ?? program;
}
