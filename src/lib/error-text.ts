import type { ErrorCode } from "./types";

/** What went wrong, and what to do next. */
export const errorText: Record<ErrorCode, { title: string; next: string }> = {
  INVALID_LINK: {
    title: "That does not look like a video link.",
    next: "Copy it from the share menu of the post.",
  },
  UNSUPPORTED_SITE: {
    title: "This link is not from Instagram, TikTok or Facebook.",
    next: "Only those three sites work here.",
  },
  LOGIN_REQUIRED: {
    title: "This video is private or needs a login.",
    next: "Open the link in a private browser window. If you cannot see the video there, the app cannot either.",
  },
  NOT_FOUND: {
    title: "This video could not be found.",
    next: "It may have been deleted, or part of the link is missing. Copy the link again from the post.",
  },
  NO_VIDEO: {
    title: "There is no video in this post.",
    next: "It may only contain photos. Try another post.",
  },
  RATE_LIMITED: {
    title: "The site is blocking requests for now.",
    next: "Wait a few minutes, then try again.",
  },
  TOO_LARGE: {
    title: "This file is over the 2 GB limit.",
    next: "Go back and choose another quality or audio only.",
  },
  TOOL_MISSING: {
    title: "yt-dlp or ffmpeg is not installed.",
    next: "Install both, then start the app from a new terminal. The README has the commands.",
  },
  TIMED_OUT: {
    title: "The site took too long to answer.",
    next: "Check your internet connection, then try again.",
  },
  FAILED: {
    title: "The download did not work.",
    next: "Try again. If it keeps failing, update yt-dlp.",
  },
};
