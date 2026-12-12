import { describe, expect, it } from "vitest";
import { readLink } from "./links";

const invalid = { ok: false, code: "INVALID_LINK" };
const unsupported = { ok: false, code: "UNSUPPORTED_SITE" };

describe("readLink", () => {
  it.each([
    ["https://www.instagram.com/reel/Cabc123/", "instagram"],
    ["https://instagram.com/p/Cabc123/?igsh=xyz", "instagram"],
    ["https://www.tiktok.com/@name/video/7301", "tiktok"],
    ["https://vm.tiktok.com/ZMabc/", "tiktok"],
    ["https://vt.tiktok.com/ZSabc/", "tiktok"],
    ["https://www.facebook.com/watch?v=123", "facebook"],
    ["https://www.facebook.com/share/r/abc/", "facebook"],
    ["https://fb.watch/abc/", "facebook"],
  ])("accepts %s", (url, platform) => {
    expect(readLink(url)).toEqual({ ok: true, url, platform });
  });

  it("finds the link inside shared text", () => {
    const text = "Look at this! https://vm.tiktok.com/ZMabc/. This post is shared via TikTok Lite: https://www.example.com/app";
    expect(readLink(text)).toMatchObject({ ok: true, url: "https://vm.tiktok.com/ZMabc/" });
  });

  it("skips other links that come first", () => {
    expect(readLink("https://example.com/a https://fb.watch/abc/")).toMatchObject({ ok: true, platform: "facebook" });
  });

  it("adds or upgrades to https", () => {
    expect(readLink("tiktok.com/@name/video/1")).toMatchObject({ url: "https://tiktok.com/@name/video/1" });
    expect(readLink("http://www.tiktok.com/@name/video/1")).toMatchObject({ url: "https://www.tiktok.com/@name/video/1" });
  });

  it("ignores letter case in the host", () => {
    expect(readLink("HTTPS://WWW.Instagram.com/reel/AbC/")).toMatchObject({ url: "https://www.instagram.com/reel/AbC/" });
  });

  it.each([
    "https://example.com/video",
    "https://instagram.com.example.net/reel/abc",
    "https://notinstagram.com/reel/abc",
    "https://evil.tiktok.com/@name/video/1",
    "https://example.com/?u=https://www.tiktok.com/@name/video/1",
    "https://127.0.0.1/reel/abc",
    "https://constructor/reel/abc",
  ])("refuses the site in %s", (url) => {
    expect(readLink(url)).toEqual(unsupported);
  });

  it.each([
    "",
    "   ",
    "hello",
    "--exec calc",
    "javascript:alert(1)",
    "file:///C:/Windows/win.ini",
    "https://",
    "https://www.tiktok.com/",
    "https://user:pass@www.tiktok.com/@name/video/1",
    "https://www.tiktok.com:8443/@name/video/1",
    `https://www.tiktok.com/${"a".repeat(2100)}`,
  ])("refuses %j", (text) => {
    expect(readLink(text)).toEqual(invalid);
  });
});
