const day = 24 * 60 * 60 * 1000;
export const oldAfterDays = 45;

/** yt-dlp versions are dates, for example "2026.12.06". Returns how old one is in whole days. */
export function ageInDays(version: string, now = Date.now()): number | null {
  const match = /^(\d{4})\.(\d{2})\.(\d{2})/.exec(version);
  if (!match) return null;
  const released = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(released) ? null : Math.max(0, Math.floor((now - released) / day));
}
