import { existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createJobFolder, removeFolder, removeOldFolders } from "./folders";

let parent = "";

beforeEach(() => {
  parent = mkdtempSync(path.join(tmpdir(), "social-downloader-folders-"));
  vi.stubEnv("DOWNLOAD_DIR", parent);
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(parent, { recursive: true, force: true });
});

function makeOld(folder: string) {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  utimesSync(folder, twoHoursAgo, twoHoursAgo);
}

it("removes old job folders and nothing else", async () => {
  const old = await createJobFolder();
  writeFileSync(path.join(old, "video.mp4"), "x");
  const fresh = await createJobFolder();
  const own = path.join(parent, "Holiday videos");
  const similar = path.join(parent, "job-interview");
  mkdirSync(own);
  mkdirSync(similar);
  [old, own, similar].forEach(makeOld);

  await removeOldFolders();

  expect([old, fresh, own, similar].map((folder) => existsSync(folder))).toEqual([false, true, true, true]);
});

it("refuses to remove a folder it did not make", async () => {
  await removeFolder(parent);
  expect(existsSync(parent)).toBe(true);
});

it("does not mind a missing downloads folder", async () => {
  vi.stubEnv("DOWNLOAD_DIR", path.join(parent, "missing"));
  await expect(removeOldFolders()).resolves.toBeUndefined();
});
