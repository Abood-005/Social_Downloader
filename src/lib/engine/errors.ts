import type { ErrorCode } from "../types";

export class EngineError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string = code,
  ) {
    super(message);
    this.name = "EngineError";
  }
}

/**
 * The first match wins, so the order matters. Instagram, for example, mentions
 * rate limits and logins in one sentence, and the login is the part to act on.
 */
const patterns: [RegExp, ErrorCode][] = [
  [/(ffmpeg|ffprobe)\b.*not (found|installed)|(ffmpeg|ffprobe)-location/i, "TOOL_MISSING"],
  [/larger than max-filesize/i, "TOO_LARGE"],
  [/no suitable extractor|unsupported url|is not a valid url/i, "INVALID_LINK"],
  // TikTok answers this way when a post does not exist.
  [/ip address is blocked from accessing this post/i, "NOT_FOUND"],
  [/--cookies|log ?in\b|logged[- ]in|login|private|do not have permission|registered users|age[- ]restricted/i, "LOGIN_REQUIRED"],
  [/http error 429|too many requests|rate[- ]limit/i, "RATE_LIMITED"],
  [/http error 404|not available|unavailable|removed|deleted|does not exist|no longer exists/i, "NOT_FOUND"],
  [/no video formats|there is no video|no video in this post|requested format is not available/i, "NO_VIDEO"],
  [/timed? ?out|getaddrinfo|failed to resolve|could not resolve|unable to connect|connection (was )?(refused|reset|aborted)/i, "TIMED_OUT"],
];

/** Turns what yt-dlp printed into one of our codes. */
export function readError(output: string): ErrorCode {
  const lines = output
    .split(/\r?\n/)
    // A link can contain words such as "private", so it must not take part.
    .map((line) => line.replace(/https?:\/\/\S+/g, ""));
  const errors = lines.filter((line) => /^ERROR:|larger than max-filesize/.test(line));
  const warnings = lines.filter((line) => line.startsWith("WARNING:"));

  for (const group of [errors, warnings]) {
    const text = group.join("\n");
    const match = patterns.find(([pattern]) => pattern.test(text));
    if (match) return match[1];
  }
  return "FAILED";
}
