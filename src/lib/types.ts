export type Platform = "instagram" | "tiktok" | "facebook";
export type Quality = "best" | "small" | "audio";

export interface VideoItem {
  index: number;              // starts at 1
  title: string;
  author: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
}

export interface VideoInfo {
  platform: Platform;
  sourceUrl: string;
  items: VideoItem[];         // more than one for multi-video posts
}

export type ErrorCode =
  | "INVALID_LINK"
  | "UNSUPPORTED_SITE"
  | "LOGIN_REQUIRED"
  | "NOT_FOUND"
  | "NO_VIDEO"
  | "RATE_LIMITED"
  | "TOO_LARGE"
  | "TOOL_MISSING"
  | "TIMED_OUT"
  | "FAILED";

// Every DownloaderClient function rejects with this when something goes wrong.
export class ClientError extends Error {
  constructor(public readonly code: ErrorCode) {
    super(code);
    this.name = "ClientError";
  }
}

export type JobEvent =
  | { type: "queued" }
  | {
      type: "progress";
      percent: number | null; // null when the total size is unknown
      downloadedBytes: number;
      speedBytesPerSecond: number | null;
      etaSeconds: number | null;
    }
  | { type: "processing" }    // ffmpeg is joining or converting
  | { type: "done"; fileName: string; sizeBytes: number }
  | { type: "cancelled" }
  | { type: "error"; code: ErrorCode };

export interface DownloaderClient {
  getInfo(url: string, signal?: AbortSignal): Promise<VideoInfo>;
  startJob(input: { url: string; itemIndex: number; quality: Quality }): Promise<{ jobId: string }>;
  watchJob(jobId: string, onEvent: (event: JobEvent) => void): () => void; // returns a stop function
  cancelJob(jobId: string): Promise<void>;
  fileUrl(jobId: string): string;
}
