import { expect, it } from "vitest";
import { formatBytes, formatDuration } from "./format";

it.each([
  [0, "0:00"],
  [42, "0:42"],
  [59.6, "1:00"],
  [605, "10:05"],
  [3725, "1:02:05"],
])("formats %d seconds", (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text);
});

it.each([
  [0, "0 B"],
  [2048, "2.0 KB"],
  [8_912_896, "8.5 MB"],
  [157_286_400, "150 MB"],
  [2_147_483_648, "2.0 GB"],
])("formats %d bytes", (bytes, text) => {
  expect(formatBytes(bytes)).toBe(text);
});
