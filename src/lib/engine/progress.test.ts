import { expect, it } from "vitest";
import { ProgressTracker } from "./progress";

const line = (filename: string, downloaded: number, total: number | null, status = "downloading") => ({
  status,
  filename,
  downloaded_bytes: downloaded,
  total_bytes: total,
});

it("joins picture and sound into one percentage that never drops", () => {
  const tracker = new ProgressTracker([900, 100]);
  const events = [
    line("v.mp4", 0, 1000),
    line("v.mp4", 500, 1000),
    line("v.mp4", 1000, 1000, "finished"),
    line("a.m4a", 0, 100),
    line("a.m4a", 50, 100),
    line("a.m4a", 100, 100, "finished"),
  ].map((raw) => tracker.read(raw));

  expect(events.map((event) => Math.round(event.percent ?? -1))).toEqual([0, 45, 90, 90, 95, 100]);
  expect(events.at(-1)?.downloadedBytes).toBe(1100);
});

it("handles a single file", () => {
  expect(new ProgressTracker([]).read(line("v.mp4", 250, 1000)).percent).toBe(25);
});

it("shares equally when a bitrate is missing", () => {
  expect(new ProgressTracker([null, 100]).read(line("v.mp4", 1000, 1000)).percent).toBe(50);
});

it("gives no percentage when the size is unknown", () => {
  const event = new ProgressTracker().read(line("v.mp4", 250, null));
  expect(event.percent).toBeNull();
  expect(event.downloadedBytes).toBe(250);
});

it("stays within 100 when there are more files than expected", () => {
  const tracker = new ProgressTracker([1]);
  tracker.read(line("v.mp4", 10, 10, "finished"));
  expect(tracker.read(line("other.mp4", 5, 10)).percent).toBe(100);
});
