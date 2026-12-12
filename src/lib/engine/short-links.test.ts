import { afterEach, expect, it, vi } from "vitest";
import { followShortLink } from "./short-links";

const request = vi.spyOn(globalThis, "fetch");

afterEach(() => {
  request.mockReset();
});

function answer(...locations: (string | null)[]) {
  for (const location of locations) {
    request.mockResolvedValueOnce(
      new Response(null, location === null ? { status: 200 } : { status: 302, headers: { location } }),
    );
  }
}

it("follows a Facebook share link and drops the tracking", async () => {
  answer("https://www.facebook.com/reel/123?rdid=abc&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2Fr%2Fx%2F");
  expect(await followShortLink("https://www.facebook.com/share/r/x/")).toBe("https://www.facebook.com/reel/123");
  expect(request).toHaveBeenCalledTimes(1);
});

it("keeps the part that names the video", async () => {
  answer("https://www.facebook.com/watch/?v=123&rdid=abc");
  expect(await followShortLink("https://fb.watch/x/")).toBe("https://www.facebook.com/watch/?v=123");
});

it("accepts a relative address and more than one step", async () => {
  answer("https://www.facebook.com/share/v/y/", "/reel/9");
  expect(await followShortLink("https://fb.watch/x/")).toBe("https://www.facebook.com/reel/9");
});

it.each([
  "https://www.facebook.com/reel/123",
  "https://www.instagram.com/reel/abc/",
  "https://vm.tiktok.com/ZMabc/",
  "https://www.tiktok.com/share/video/1",
])("leaves %s alone", async (url) => {
  expect(await followShortLink(url)).toBe(url);
  expect(request).not.toHaveBeenCalled();
});

it.each([
  ["nothing", null, "NOT_FOUND"],
  ["another site", "https://example.com/video", "NOT_FOUND"],
  ["a lookalike site", "https://www.facebook.com.example.net/reel/1", "NOT_FOUND"],
  ["this computer", "http://127.0.0.1:3000/", "NOT_FOUND"],
  ["a file", "file:///C:/Windows/win.ini", "NOT_FOUND"],
  ["an empty watch page", "https://www.facebook.com/watch/", "NOT_FOUND"],
  ["a login page", "https://www.facebook.com/login/?next=x", "LOGIN_REQUIRED"],
])("refuses a link that leads to %s", async (_, location, code) => {
  answer(location);
  await expect(followShortLink("https://www.facebook.com/share/r/x/")).rejects.toMatchObject({ code });
  expect(request).toHaveBeenCalledTimes(1);
});

it("gives up on a circle", async () => {
  request.mockImplementation(async () => new Response(null, { status: 302, headers: { location: "/share/r/x/" } }));
  await expect(followShortLink("https://www.facebook.com/share/r/x/")).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(request).toHaveBeenCalledTimes(5);
});

it("reports a connection problem, and passes on a cancel", async () => {
  request.mockRejectedValue(new TypeError("fetch failed"));
  await expect(followShortLink("https://fb.watch/x/")).rejects.toMatchObject({ code: "TIMED_OUT" });
  const stopped = AbortSignal.abort(new Error("cancelled"));
  await expect(followShortLink("https://fb.watch/x/", stopped)).rejects.toThrow("cancelled");
});
