import { expect, it } from "vitest";
import { ageInDays } from "./freshness";

const now = Date.UTC(2026, 11, 12, 15);

it.each([
  ["2026.12.06", 6],
  ["2026.11.23.232705", 19],
  ["2026.10.01", 72],
  ["2026.12.20", 0],
  ["unknown", null],
  ["", null],
])("%s is %s days old", (version, days) => {
  expect(ageInDays(version, now)).toBe(days);
});
