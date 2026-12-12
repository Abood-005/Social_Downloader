import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { locate } from "./locate";

let folder = "";

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "social-downloader-locate-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

function install(...parts: string[]): string {
  const file = path.join(folder, "Microsoft", "WinGet", "Packages", ...parts);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, "");
  return file;
}

const env = (more = {}) => ({ LOCALAPPDATA: folder, PATH: "", ...more });

it("finds programs the terminal does not know about yet", () => {
  const ytDlp = install("yt-dlp.yt-dlp_Source_1", "yt-dlp.exe");
  const ffmpeg = install("yt-dlp.FFmpeg_Source_1", "ffmpeg-N-1", "bin", "ffmpeg.exe");
  expect(locate("yt-dlp", env(), "win32")).toBe(ytDlp);
  expect(locate("ffmpeg", env(), "win32")).toBe(ffmpeg);
});

it("takes the newest one when there are several", () => {
  const old = install("yt-dlp.FFmpeg_Source_1", "ffmpeg-N-1", "bin", "ffmpeg.exe");
  const recent = install("yt-dlp.FFmpeg_Source_1", "ffmpeg-N-2", "bin", "ffmpeg.exe");
  utimesSync(old, 1000, 1000);
  expect(locate("ffmpeg", env(), "win32")).toBe(recent);
});

it("prefers what the terminal already finds", () => {
  install("yt-dlp.yt-dlp_Source_1", "yt-dlp.exe");
  const bin = path.join(folder, "bin");
  mkdirSync(bin);
  writeFileSync(path.join(bin, "yt-dlp.exe"), "");
  expect(locate("yt-dlp", env({ PATH: bin }), "win32")).toBe("yt-dlp");
});

it("ignores other packages and falls back to the name", () => {
  install("dsymbol.yt-dlp-gui_Source_1", "yt-dlp.exe");
  expect(locate("yt-dlp", env(), "win32")).toBe("yt-dlp");
  expect(locate("yt-dlp", {}, "win32")).toBe("yt-dlp");
  expect(locate("yt-dlp", env(), "linux")).toBe("yt-dlp");
});
