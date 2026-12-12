import { stat } from "node:fs/promises";
import type { ChildProcess } from "node:child_process";
import path from "node:path";
import { readLink } from "../links";
import type { ErrorCode, JobEvent, Quality } from "../types";
import { EngineError, readError } from "./errors";
import { cleanFileName } from "./file-name";
import { createJobFolder, keepTime, removeFolder, removeOldFolders } from "./folders";
import { maxItems, titleOf, type RawVideo } from "./info";
import { run, stopTree } from "./process";
import { followShortLink } from "./short-links";
import { ProgressTracker, type RawProgress } from "./progress";
import { baseArguments, hasFfmpeg, ytDlpPath } from "./tools";

const maxRunning = 2;
const maxWaiting = 20;
const maxBytes = 2 * 1024 * 1024 * 1024;
const jobTimeout = 30 * 60 * 1000;
const cleanUpEvery = 10 * 60 * 1000;
const progressEvery = 200;

export type FinishedFile = { path: string; fileName: string; sizeBytes: number; contentType: string };

type Request = { url: string; itemIndex: number; quality: Quality };

type Job = {
  id: string;
  request: Request;
  last: JobEvent;
  listeners: Set<(event: JobEvent) => void>;
  stop: AbortController;
  child: ChildProcess | null;
  folder: string | null;
  file: FinishedFile | null;
  endedAt: number | null;
};

type Store = { jobs: Map<string, Job>; waiting: Job[]; running: number };

/**
 * Next.js can load this file more than once, for example once per route.
 * Keeping the jobs on globalThis makes every copy see the same ones.
 */
const storeKey = Symbol.for("social-downloader.jobs");
const shared = globalThis as typeof globalThis & { [storeKey]?: Store };

function getStore(): Store {
  if (shared[storeKey]) return shared[storeKey];
  const store: Store = { jobs: new Map(), waiting: [], running: 0 };
  shared[storeKey] = store;

  void removeOldFolders();
  setInterval(() => void cleanUp(store), cleanUpEvery).unref();
  // Without this, closing the app would leave downloads running on their own.
  process.once("exit", () => {
    for (const job of store.jobs.values()) if (job.child) stopTree(job.child, true);
  });
  return store;
}

async function cleanUp(store: Store) {
  const now = Date.now();
  for (const job of store.jobs.values()) {
    if (job.endedAt !== null && now - job.endedAt > keepTime) store.jobs.delete(job.id);
  }
  await removeOldFolders(now);
}

/** Picks the formats for yt-dlp. Sorting comes first, then the choice. */
export function qualityArguments(quality: Quality): string[] {
  switch (quality) {
    case "best":
      return ["--format-sort=res,vcodec:h264", "--format=bv*+ba/b", "--merge-output-format=mp4", "--remux-video=mp4"];
    case "small": {
      // H.264 plays on everything. "=?" also accepts Instagram's files with an unnamed format, which are H.264.
      const h264 = "[vcodec~=?'^(avc|h264)']";
      return [
        "--format-sort=res:720,vcodec:h264",
        `--format=bv*${h264}+ba/b${h264}/bv*+ba/b`,
        "--merge-output-format=mp4",
        "--remux-video=mp4",
      ];
    }
    case "audio":
      // Not simply "best audio": on TikTok that is the music track, without the voice in the video.
      return ["--format=ba[ext=m4a]/b/ba", "--extract-audio", "--audio-format=m4a"];
  }
}

const contentTypes: Record<string, string> = { mp4: "video/mp4", m4a: "audio/mp4" };

function ended(event: JobEvent): boolean {
  return event.type === "done" || event.type === "cancelled" || event.type === "error";
}

function send(job: Job, event: JobEvent) {
  if (job.endedAt !== null) return;
  job.last = event;
  if (ended(event)) job.endedAt = Date.now();
  for (const listener of [...job.listeners]) {
    try {
      listener(event);
    } catch {
      // One closed connection must not stop the download for the others.
      job.listeners.delete(listener);
    }
  }
  if (ended(event)) job.listeners.clear();
}

type Details = Pick<RawVideo, "title" | "description"> & { parts: { tbr?: number | null }[] };

function parse<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function work(job: Job): Promise<void> {
  if (!(await hasFfmpeg())) throw new EngineError("TOOL_MISSING", "ffmpeg was not found");
  job.stop.signal.throwIfAborted();

  const url = await followShortLink(job.request.url, job.stop.signal);
  const folder = await createJobFolder();
  job.folder = folder;
  job.stop.signal.throwIfAborted();

  let details: Details | null = null;
  let tracker = new ProgressTracker();
  let lastSent = 0;
  let result: string | null = null;
  let tooLarge = false;

  const onLine = (line: string) => {
    const mark = line.slice(0, 3);
    const rest = line.slice(3);
    if (mark === "@I ") {
      details = parse<Details>(rest);
      tracker = new ProgressTracker(details?.parts?.map((part) => part.tbr));
    } else if (mark === "@P ") {
      const raw = parse<RawProgress>(rest);
      if (!raw) return;
      const event = tracker.read(raw);
      if (event.downloadedBytes > maxBytes) {
        tooLarge = true;
        job.stop.abort(new EngineError("TOO_LARGE"));
        return;
      }
      const now = Date.now();
      if (now - lastSent < progressEvery && raw.status !== "finished") return;
      lastSent = now;
      send(job, event);
    } else if (mark === "@S ") {
      send(job, { type: "processing" });
    } else if (mark === "@F ") {
      result = parse<string>(rest);
    } else if (/larger than max-filesize/.test(line)) {
      // yt-dlp says this on its normal output and then ends without an error.
      tooLarge = true;
    }
  };

  const { exitCode, stderr } = await run(
    ytDlpPath(),
    [
      ...baseArguments(),
      ...qualityArguments(job.request.quality),
      `--playlist-items=${job.request.itemIndex}`,
      `--max-filesize=${maxBytes}`,
      "--no-mtime",
      "--newline",
      "--no-quiet",
      "--progress",
      `--paths=${folder}`,
      "--output=video.%(ext)s",
      '--print=before_dl:@I {"title":%(title)j,"description":%(description)j,"parts":%(requested_formats.:.{tbr})j}',
      "--print=after_move:@F %(filepath)j",
      "--progress-template=download:@P %(progress.{status,filename,downloaded_bytes,total_bytes,total_bytes_estimate,speed,eta})j",
      "--progress-template=postprocess:@S %(progress.status)s",
      "--",
      url,
    ],
    { onLine, onStart: (child) => (job.child = child), signal: job.stop.signal, timeout: jobTimeout },
  );

  if (tooLarge) throw new EngineError("TOO_LARGE");
  if (exitCode !== 0 || result === null) {
    const code = readError(stderr);
    if (code === "FAILED") console.error("yt-dlp could not finish the download:", stderr.trim().split("\n").at(-1));
    throw new EngineError(code);
  }

  // Only ever hand out a file from the folder of this job.
  const file = path.join(folder, path.basename(result));
  const { size } = await stat(/* turbopackIgnore: true */ file);
  const extension = path.extname(file).slice(1).toLowerCase();
  job.file = {
    path: file,
    fileName: cleanFileName(details ? titleOf(details) : "", extension),
    sizeBytes: size,
    contentType: contentTypes[extension] ?? "application/octet-stream",
  };
}

function codeOf(error: unknown): ErrorCode {
  if (error instanceof EngineError) return error.code;
  console.error("The download stopped unexpectedly:", error);
  return "FAILED";
}

async function start(store: Store, job: Job) {
  store.running += 1;
  let last: JobEvent;
  try {
    await work(job);
    last = job.file
      ? { type: "done", fileName: job.file.fileName, sizeBytes: job.file.sizeBytes }
      : { type: "error", code: "FAILED" };
  } catch (error) {
    const reason: unknown = job.stop.signal.reason;
    const cancelled = job.stop.signal.aborted && !(reason instanceof EngineError);
    last = cancelled ? { type: "cancelled" } : { type: "error", code: codeOf(error) };
  }
  job.child = null;
  if (last.type !== "done" && job.folder) await removeFolder(job.folder);
  store.running -= 1;
  send(job, last);
  startNext(store);
}

function startNext(store: Store) {
  while (store.running < maxRunning) {
    const job = store.waiting.shift();
    if (!job) return;
    void start(store, job);
  }
}

/** Starts a download, or puts it in line when two are already running. */
export function startDownload(input: Request): { jobId: string } {
  const link = readLink(input.url);
  if (!link.ok) throw new EngineError(link.code);
  const validItem = Number.isInteger(input.itemIndex) && input.itemIndex >= 1 && input.itemIndex <= maxItems;
  const validQuality = input.quality === "best" || input.quality === "small" || input.quality === "audio";
  if (!validItem || !validQuality) throw new EngineError("INVALID_LINK", "Unknown item or quality");

  const store = getStore();
  if (store.waiting.length >= maxWaiting) throw new EngineError("RATE_LIMITED", "Too many downloads are waiting");

  const job: Job = {
    id: crypto.randomUUID(),
    request: { url: link.url, itemIndex: input.itemIndex, quality: input.quality },
    last: { type: "queued" },
    listeners: new Set(),
    stop: new AbortController(),
    child: null,
    folder: null,
    file: null,
    endedAt: null,
  };
  store.jobs.set(job.id, job);
  store.waiting.push(job);
  startNext(store);
  return { jobId: job.id };
}

/** Calls back with the latest event right away, then with every new one. Returns a stop function. */
export function subscribe(jobId: string, onEvent: (event: JobEvent) => void): () => void {
  const job = getStore().jobs.get(jobId);
  if (!job) {
    onEvent({ type: "error", code: "NOT_FOUND" });
    return () => {};
  }
  if (job.endedAt === null) job.listeners.add(onEvent);
  onEvent(job.last);
  return () => {
    job.listeners.delete(onEvent);
  };
}

/** Returns false when there is nothing left to cancel. */
export function cancelDownload(jobId: string): boolean {
  const store = getStore();
  const job = store.jobs.get(jobId);
  if (!job || job.endedAt !== null || job.stop.signal.aborted) return false;

  job.stop.abort();
  const position = store.waiting.indexOf(job);
  if (position !== -1) {
    store.waiting.splice(position, 1);
    send(job, { type: "cancelled" });
  }
  return true;
}

/** The finished file, or null when the job is unknown, unfinished or older than an hour. */
export function getFinishedFile(jobId: string): FinishedFile | null {
  const job = getStore().jobs.get(jobId);
  if (!job?.file || job.endedAt === null || Date.now() - job.endedAt > keepTime) return null;
  return job.file;
}
