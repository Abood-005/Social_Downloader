import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { JobEvent, Quality } from "../types";
import { cancelDownload, getFinishedFile, getToolStatus, getVideoInfo, startDownload, subscribe } from ".";
import { loadThumbnail } from "./thumbnail";
import { baseArguments } from "./tools";

const url = "https://www.tiktok.com/@name/video/1";
let folder = "";

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "social-downloader-engine-"));
  vi.stubEnv("DOWNLOAD_DIR", folder);
  vi.stubEnv("YTDLP_PATH", "no-such-yt-dlp");
  vi.stubEnv("FFMPEG_PATH", "no-such-ffmpeg");
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

it("reports missing programs without crashing", async () => {
  expect(await getToolStatus()).toEqual({ ytDlp: null, ffmpeg: null });
  await expect(getVideoInfo(url)).rejects.toMatchObject({ code: "TOOL_MISSING" });

  const { jobId } = startDownload({ url, itemIndex: 1, quality: "best" });
  const last = await new Promise<JobEvent>((resolve) => {
    subscribe(jobId, (event) => event.type !== "queued" && resolve(event));
  });
  expect(last).toEqual({ type: "error", code: "TOOL_MISSING" });
  expect(readdirSync(folder)).toEqual([]);
});

it("refuses bad input before starting anything", async () => {
  await expect(getVideoInfo("https://example.com/video")).rejects.toMatchObject({ code: "UNSUPPORTED_SITE" });
  const bad = [
    { url: "--exec calc", itemIndex: 1, quality: "best" },
    { url, itemIndex: 0, quality: "best" },
    { url, itemIndex: 1.5, quality: "best" },
    { url, itemIndex: 1, quality: "--exec" },
  ] as { url: string; itemIndex: number; quality: Quality }[];
  for (const input of bad) expect(() => startDownload(input)).toThrow(expect.objectContaining({ code: "INVALID_LINK" }));
});

it("answers politely about unknown jobs", () => {
  const events: JobEvent[] = [];
  subscribe("unknown", (event) => events.push(event));
  expect(events).toEqual([{ type: "error", code: "NOT_FOUND" }]);
  expect(cancelDownload("unknown")).toBe(false);
  expect(getFinishedFile("unknown")).toBeNull();
});

it("uses cookies only when asked to", () => {
  expect(baseArguments().join(" ")).not.toContain("cookies");
  vi.stubEnv("COOKIES_FROM_BROWSER", "firefox");
  expect(baseArguments()).toContain("--cookies-from-browser=firefox");
});

it.each([
  null,
  "http://example.com/a.jpg",
  "https://localhost/a.jpg",
  "https://127.0.0.1/a.jpg",
  "https://[::1]/a.jpg",
  "https://example.com:8443/a.jpg",
  "file:///C:/a.jpg",
  "nonsense",
])("does not load a thumbnail from %s", async (address) => {
  const request = vi.spyOn(globalThis, "fetch");
  expect(await loadThumbnail(address)).toBeNull();
  expect(request).not.toHaveBeenCalled();
  request.mockRestore();
});
