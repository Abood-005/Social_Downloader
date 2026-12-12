import { expect, it } from "vitest";
import { readError } from "./errors";

// Real messages from yt-dlp, unless marked otherwise.
it.each([
  ["ERROR: [TikTok] 7000000000000000001: Your IP address is blocked from accessing this post", "NOT_FOUND"],
  ["ERROR: No suitable extractor found for URL https://www.tiktok.com/@someone", "INVALID_LINK"],
  [
    "WARNING: [Instagram] DAAAAAAAAAA: Instagram API is not granting access\nERROR: [Instagram] DAAAAAAAAAA: Instagram sent an empty media response. Check if this post is accessible in your browser without being logged-in. If it is not, then use --cookies-from-browser or --cookies for the authentication.",
    "LOGIN_REQUIRED",
  ],
  [
    "ERROR: [facebook] 100000000000001: No video found. Check if this post is accessible in your browser without being logged-in. If it is not, then use --cookies-from-browser or --cookies for the authentication.",
    "LOGIN_REQUIRED",
  ],
  ["[download] File is larger than max-filesize (860632 bytes > 102400 bytes). Aborting.", "TOO_LARGE"],
  ["ERROR: [Instagram] abc: Requested content is not available, rate-limit reached or login required.", "LOGIN_REQUIRED"],
  // Written from the yt-dlp source.
  ["ERROR: [TikTok] 1: HTTP Error 429: Too Many Requests", "RATE_LIMITED"],
  ["ERROR: unable to download video data: HTTP Error 404: Not Found", "NOT_FOUND"],
  ["ERROR: You have requested merging of multiple formats but ffmpeg is not installed.", "TOOL_MISSING"],
  ["ERROR: [Instagram] abc: No video formats found!", "NO_VIDEO"],
  ["ERROR: [TikTok] 1: Unable to download webpage: The read operation timed out", "TIMED_OUT"],
  ["ERROR: [TikTok] 1: Unable to download webpage: [Errno 11001] getaddrinfo failed", "TIMED_OUT"],
  ["ERROR: something new", "FAILED"],
  ["", "FAILED"],
])("reads %j", (output, code) => {
  expect(readError(output)).toBe(code);
});

it("ignores words inside links", () => {
  expect(readError("ERROR: something new https://www.tiktok.com/@private/video/1")).toBe("FAILED");
});

it("prefers the error over a warning", () => {
  expect(readError("WARNING: login may help\nERROR: HTTP Error 404: Not Found")).toBe("NOT_FOUND");
});
