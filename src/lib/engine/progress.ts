import type { JobEvent } from "../types";

export type ProgressEvent = Extract<JobEvent, { type: "progress" }>;

/** One progress line from yt-dlp. Anything can be missing. */
export type RawProgress = {
  status?: string;
  filename?: string;
  downloaded_bytes?: number | null;
  total_bytes?: number | null;
  total_bytes_estimate?: number | null;
  speed?: number | null;
  eta?: number | null;
};

/**
 * Picture and sound often arrive as two files. This turns them into one
 * percentage that only goes up. Each part counts for its share of the bitrate.
 */
export class ProgressTracker {
  private shares: number[];
  private part = -1;
  private file: string | undefined;
  private finishedBytes = 0;
  private currentBytes = 0;
  private highest = 0;

  constructor(bitrates: (number | null | undefined)[] = []) {
    const known = bitrates.every((rate): rate is number => typeof rate === "number" && rate > 0);
    const weights = bitrates.length === 0 ? [1] : known ? (bitrates as number[]) : bitrates.map(() => 1);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    this.shares = weights.map((weight) => weight / total);
  }

  read(raw: RawProgress): ProgressEvent {
    if (this.part === -1 || raw.filename !== this.file) {
      this.part += 1;
      this.file = raw.filename;
      this.finishedBytes += this.currentBytes;
      this.currentBytes = 0;
    }
    this.currentBytes = Math.max(this.currentBytes, raw.downloaded_bytes ?? 0);

    const total = raw.total_bytes ?? raw.total_bytes_estimate ?? null;
    const fraction = raw.status === "finished" ? 1 : total ? Math.min(1, this.currentBytes / total) : null;

    let percent: number | null = null;
    if (fraction !== null) {
      const before = this.shares.slice(0, this.part).reduce((sum, share) => sum + share, 0);
      const share = this.shares[this.part] ?? 0;
      this.highest = Math.max(this.highest, Math.min(1, before + share * fraction) * 100);
      percent = this.highest;
    }

    return {
      type: "progress",
      percent,
      downloadedBytes: this.finishedBytes + this.currentBytes,
      speedBytesPerSecond: raw.speed ?? null,
      etaSeconds: raw.eta ?? null,
    };
  }
}
