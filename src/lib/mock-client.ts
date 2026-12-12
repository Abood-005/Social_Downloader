import { readLink } from "./links";
import { ClientError, type DownloaderClient, type ErrorCode, type JobEvent, type VideoInfo, type VideoItem } from "./types";

/**
 * A stand-in for the real client. It makes no requests and saves no videos.
 * A word in the link decides what happens, see `demoLinks` and `infoErrors`.
 */

const demo = (word: string) => `https://www.tiktok.com/@demo/video/${word}`;

export const demoLinks = [
  { label: "One video", url: demo("harbour") },
  { label: "Several videos", url: "https://www.instagram.com/p/several/" },
  { label: "Private", url: "https://www.facebook.com/demo/videos/private" },
  { label: "Stops halfway", url: demo("stops") },
  { label: "Size unknown", url: demo("unknown-size") },
];

const infoErrors: Record<string, ErrorCode> = {
  private: "LOGIN_REQUIRED",
  deleted: "NOT_FOUND",
  photos: "NO_VIDEO",
  busy: "RATE_LIMITED",
  "no-tools": "TOOL_MISSING",
  slow: "TIMED_OUT",
  broken: "FAILED",
};

const totalBytes = 19_293_798;
const steps = 40;
const stepTime = 100;

function picture(ground: string, sun: string, x: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><path fill="${ground}" d="M0 0h400v500H0z"/><circle cx="${x}" cy="170" r="70" fill="${sun}"/><path d="M0 360 130 250l90 80 70-50 110 90v130H0z" fill="#11100d"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const harbour: VideoItem = {
  index: 1,
  title: "Morning at the harbour",
  author: "demo",
  durationSeconds: 42,
  thumbnailUrl: picture("#4e4841", "#eb471e", 270),
  width: 1080,
  height: 1920,
};

function itemsFor(url: string): VideoItem[] {
  if (url.includes("several")) {
    return [
      { ...harbour, title: "Leaving the harbour", durationSeconds: 12 },
      { ...harbour, index: 2, title: "Open water", durationSeconds: 31, thumbnailUrl: picture("#7e766d", "#f0eae0", 120) },
      { ...harbour, index: 3, title: "Coming home", durationSeconds: 75, thumbnailUrl: null },
    ];
  }
  if (url.includes("long-title")) {
    return [
      {
        ...harbour,
        title:
          "We spent the whole morning at the harbour waiting for the boats to come in and this is what it looked like #harbour #morning #boats صباح الخير من الميناء おはよう",
        author: null,
        durationSeconds: null,
      },
    ];
  }
  return [harbour];
}

type Job = {
  url: string;
  step: number;
  last: JobEvent;
  timer?: ReturnType<typeof setInterval>;
  listeners: Set<(event: JobEvent) => void>;
};

const jobs = new Map<string, Job>();

function wait(time: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

function send(job: Job, event: JobEvent) {
  job.last = event;
  if (event.type === "done" || event.type === "cancelled" || event.type === "error") clearInterval(job.timer);
  job.listeners.forEach((listener) => listener(event));
}

function advance(job: Job) {
  job.step += 1;
  const part = job.step / steps;

  if (job.url.includes("stops") && part > 0.6) return send(job, { type: "error", code: "FAILED" });
  if (job.url.includes("too-large") && part > 0.2) return send(job, { type: "error", code: "TOO_LARGE" });
  if (part > 1.2) return send(job, { type: "done", fileName: "Morning at the harbour.mp4", sizeBytes: totalBytes });
  if (part > 1) return send(job, { type: "processing" });

  const unknown = job.url.includes("unknown-size");
  send(job, {
    type: "progress",
    percent: unknown ? null : part * 100,
    downloadedBytes: part * totalBytes,
    speedBytesPerSecond: totalBytes / ((steps * stepTime) / 1000),
    etaSeconds: unknown ? null : ((steps - job.step) * stepTime) / 1000,
  });
}

export const mockClient: DownloaderClient = {
  async getInfo(url, signal): Promise<VideoInfo> {
    await wait(900, signal);
    const link = readLink(url);
    if (!link.ok) throw new ClientError(link.code);
    const word = Object.keys(infoErrors).find((name) => url.includes(name));
    if (word) throw new ClientError(infoErrors[word]);
    return { platform: link.platform, sourceUrl: link.url, items: itemsFor(url) };
  },

  async startJob({ url }) {
    await wait(300);
    const jobId = crypto.randomUUID();
    const job: Job = { url, step: 0, last: { type: "queued" }, listeners: new Set() };
    job.timer = setInterval(() => advance(job), stepTime);
    jobs.set(jobId, job);
    return { jobId };
  },

  watchJob(jobId, onEvent) {
    const job = jobs.get(jobId);
    if (!job) {
      onEvent({ type: "error", code: "NOT_FOUND" });
      return () => {};
    }
    job.listeners.add(onEvent);
    onEvent(job.last);
    return () => job.listeners.delete(onEvent);
  },

  async cancelJob(jobId) {
    await wait(200);
    const job = jobs.get(jobId);
    if (job) send(job, { type: "cancelled" });
  },

  fileUrl() {
    return `data:text/plain,${encodeURIComponent("This is demo data. Real videos come once the API is connected.")}`;
  },
};
