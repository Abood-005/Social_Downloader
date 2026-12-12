import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { JobEvent } from "../types";
import { apiClient } from "./client";

const request = vi.fn<typeof fetch>();

class FakeEventSource {
  static readonly CLOSED = 2;
  static last: FakeEventSource;
  readyState = 0;
  onmessage: ((message: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public readonly url: string) {
    FakeEventSource.last = this;
  }
  close() {
    this.readyState = FakeEventSource.CLOSED;
  }
  send(event: unknown) {
    this.onmessage?.({ data: typeof event === "string" ? event : JSON.stringify(event) });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("EventSource", FakeEventSource);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  request.mockReset();
});

function watch() {
  const events: JobEvent[] = [];
  const stop = apiClient.watchJob("a b", (event) => events.push(event));
  return { events, stop, source: FakeEventSource.last };
}

const failed = { type: "error", code: "FAILED" };

it("asks for the details and passes the cancel signal on", async () => {
  request.mockResolvedValue(Response.json({ items: [] }));
  const { signal } = new AbortController();
  expect(await apiClient.getInfo("link", signal)).toEqual({ items: [] });
  expect(request).toHaveBeenCalledWith("/api/info", expect.objectContaining({ method: "POST", body: '{"url":"link"}', signal }));
});

it.each([
  [Response.json({ error: { code: "LOGIN_REQUIRED" } }, { status: 403 }), "LOGIN_REQUIRED"],
  [Response.json({ error: { code: "toString" } }, { status: 500 }), "FAILED"],
  [Response.json(null, { status: 500 }), "FAILED"],
  [new Response("<html>", { status: 502 }), "FAILED"],
])("reads the reason from a refused request", async (response, code) => {
  request.mockResolvedValue(response);
  await expect(apiClient.getInfo("link")).rejects.toMatchObject({ code });
});

it("passes progress on and closes at the end", () => {
  const { events, source } = watch();
  expect(source.url).toBe("/api/jobs/a%20b/events");
  source.send({ type: "queued" });
  expect(source.readyState).toBe(0);
  source.send({ type: "done", fileName: "a.mp4", sizeBytes: 1 });
  expect(source.readyState).toBe(FakeEventSource.CLOSED);
  expect(events.map((event) => event.type)).toEqual(["queued", "done"]);
});

it("survives a short interruption", () => {
  const { events, source } = watch();
  source.onerror?.();
  vi.advanceTimersByTime(9_000);
  source.send({ type: "queued" });
  vi.advanceTimersByTime(60_000);
  expect(events).toEqual([{ type: "queued" }]);
});

it("gives up when the connection stays away", () => {
  const { events, source } = watch();
  source.onerror?.();
  vi.advanceTimersByTime(5_000);
  source.onerror?.();
  vi.advanceTimersByTime(5_000);
  expect(events).toEqual([failed]);
  expect(source.readyState).toBe(FakeEventSource.CLOSED);
});

it("gives up right away when there is no stream", () => {
  const { events, source } = watch();
  source.readyState = FakeEventSource.CLOSED;
  source.onerror?.();
  vi.advanceTimersByTime(60_000);
  expect(events).toEqual([failed]);
});

it("does not call the video missing when only the app was restarted", () => {
  const { events, source } = watch();
  source.onerror?.();
  source.send({ type: "error", code: "NOT_FOUND" });
  expect(events).toEqual([failed]);
});

it("stays quiet after it was stopped", () => {
  const { events, stop, source } = watch();
  source.onerror?.();
  stop();
  vi.advanceTimersByTime(60_000);
  expect(events).toEqual([]);
});

it("treats an unreadable message as a failure", () => {
  const { events, source } = watch();
  source.send("not json");
  expect(events).toEqual([failed]);
});
