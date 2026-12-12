import { expect, it } from "vitest";
import { cleanFileName } from "./file-name";

it.each([
  ["Morning at the harbour", "Morning at the harbour.mp4"],
  ['a<b>c:d"e/f\\g|h?i*j', "a b c d e f g h i j.mp4"],
  ["..\\..\\Windows\\win.ini", "Windows win.ini.mp4"],
  ["line one\nline two\t\u0000", "line one line two.mp4"],
  ["trailing dots... ", "trailing dots.mp4"],
  ["CON", "_CON.mp4"],
  ["nul.txt", "_nul.txt.mp4"],
  ["photo‮gpj.exe", "photo gpj.exe.mp4"],
  ["", "video.mp4"],
  ["???", "video.mp4"],
  ["صباح الخير おはよう 🍕", "صباح الخير おはよう 🍕.mp4"],
])("cleans %j", (title, name) => {
  expect(cleanFileName(title, "mp4")).toBe(name);
});

it("keeps long names short without splitting an emoji", () => {
  const name = cleanFileName("👨‍👩‍👧‍👦".repeat(40), "mp4");
  expect(name.length).toBeLessThanOrEqual(120);
  expect(name.replace(".mp4", "").replaceAll("👨‍👩‍👧‍👦", "")).toBe("");
});
