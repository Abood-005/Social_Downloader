import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobEvent, Quality } from "../types";
import { cancelDownload, getFinishedFile, getVideoInfo, startDownload, subscribe } from ".";

/**
 * Downloads real videos, so it only runs when asked to:
 * set TEST_LINKS to one or more links with spaces between them, then run npm test.
 */
const links = process.env.TEST_LINKS?.split(/\s+/).filter(Boolean) ?? [];

function follow(jobId: string, onEvent?: (event: JobEvent) => void): Promise<JobEvent[]> {
  return new Promise((resolve) => {
    const events: JobEvent[] = [];
    subscribe(jobId, (event) => {
      events.push(event);
      onEvent?.(event);
      if (event.type === "done" || event.type === "cancelled" || event.type === "error") resolve(events);
    });
  });
}

function streams(file: string) {
  const ffmpeg = process.env.FFMPEG_PATH?.trim() || "ffmpeg";
  const ffprobe = ffmpeg.replace(/ffmpeg(\.exe)?$/i, "ffprobe$1");
  const output = execFileSync(
    ffprobe,
    ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", file],
    { encoding: "utf8" },
  );
  return JSON.parse(output) as {
    streams: { codec_type: string; codec_name: string; width?: number; height?: number }[];
    format: { duration: string };
  };
}

describe.skipIf(links.length === 0)("real links", { timeout: 180_000 }, () => {
  let folder = "";

  beforeAll(() => {
    folder = mkdtempSync(path.join(tmpdir(), "social-downloader-test-"));
    process.env.DOWNLOAD_DIR = folder;
  });

  afterAll(() => {
    rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });

  it.each(links)("reads %s", async (url) => {
    const info = await getVideoInfo(url);
    console.log(info.platform, info.items.map((item) => ({ ...item, thumbnailUrl: item.thumbnailUrl?.slice(0, 40) })));
    expect(info.items.length).toBeGreaterThan(0);
    expect(info.items[0].thumbnailUrl).toMatch(/^data:image\//);
  });

  const cases = links.flatMap((url) => (["best", "small", "audio"] as Quality[]).map((quality) => ({ url, quality })));

  it.each(cases)("downloads $quality from $url", async ({ url, quality }) => {
    const { jobId } = startDownload({ url, itemIndex: 1, quality });
    const events = await follow(jobId);
    const last = events.at(-1);
    expect(last).toMatchObject({ type: "done" });

    const percentages = events.flatMap((event) => (event.type === "progress" ? [event.percent ?? 0] : []));
    expect(percentages).toEqual([...percentages].sort((a, b) => a - b));

    const file = getFinishedFile(jobId);
    if (!file) throw new Error("There is no finished file");
    const { streams: found, format } = streams(file.path);
    // Decodes every frame. Damaged files make this fail.
    const ffmpeg = process.env.FFMPEG_PATH?.trim() || "ffmpeg";
    execFileSync(ffmpeg, ["-v", "error", "-xerror", "-i", file.path, "-f", "null", "-"], { stdio: "pipe" });
    console.log(quality, file.fileName, file.sizeBytes, file.contentType, found, format.duration, `${events.length} events`);
    expect(found.some((stream) => stream.codec_type === "audio")).toBe(true);
    expect(found.some((stream) => stream.codec_type === "video")).toBe(quality !== "audio");
    if (quality === "small") expect(found.find((stream) => stream.codec_type === "video")?.codec_name).toBe("h264");
  });

  it("cancels without leaving files behind", async () => {
    const before = readdirSync(folder).length;
    const { jobId } = startDownload({ url: links[0], itemIndex: 1, quality: "best" });
    let cancelled = false;
    const events = await follow(jobId, (event) => {
      if (event.type === "progress" && !cancelled) cancelled = cancelDownload(jobId);
    });
    expect(events.at(-1)).toEqual({ type: "cancelled" });
    expect(readdirSync(folder)).toHaveLength(before);
    expect(getFinishedFile(jobId)).toBeNull();
    expect(cancelDownload(jobId)).toBe(false);
  });

  it("keeps a third download waiting", async () => {
    const jobs = [1, 2, 3].map(() => startDownload({ url: links[0], itemIndex: 1, quality: "audio" }).jobId);
    const last: string[] = [];
    subscribe(jobs[2], (event) => last.push(event.type));
    cancelDownload(jobs[2]);
    expect(last).toEqual(["queued", "cancelled"]);
    const results = await Promise.all(jobs.slice(0, 2).map((job) => follow(job)));
    expect(results.map((events) => events.at(-1)?.type)).toEqual(["done", "done"]);
    const paths = jobs.slice(0, 2).map((job) => getFinishedFile(job)?.path ?? "");
    expect(new Set(paths).size).toBe(2);
    expect(paths.every((file) => existsSync(file))).toBe(true);
  });
});
