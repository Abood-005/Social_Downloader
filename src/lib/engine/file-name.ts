const maxLength = 120;

/** Names Windows keeps for itself, with or without an ending. */
const reserved = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/i;

/** Makes a title safe to use as a file name on Windows, macOS and Linux. */
export function cleanFileName(title: string, extension: string): string {
  const cleaned = title
    .normalize("NFC")
    // Control characters, and marks that can flip the reading direction to hide the real ending.
    .replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, " ")
    .replace(/[<>:"/\\|?*]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Cut between whole characters, so an emoji is never split in half.
  let short = "";
  for (const { segment } of new Intl.Segmenter().segment(cleaned)) {
    if (short.length + segment.length > maxLength - extension.length - 1) break;
    short += segment;
  }

  short = short.replace(/^[. ]+|[. ]+$/g, "");
  if (short === "") short = "video";
  if (reserved.test(short)) short = `_${short}`;
  return `${short}.${extension}`;
}
