import { randomUUID } from "node:crypto";
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";

/** Only folders with exactly this kind of name are ever deleted. */
const jobFolder = /^job-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const keepTime = 60 * 60 * 1000;

function root(): string {
  const chosen = process.env.DOWNLOAD_DIR?.trim();
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), chosen || "downloads");
}

export async function createJobFolder(): Promise<string> {
  const folder = path.join(root(), `job-${randomUUID()}`);
  await mkdir(/* turbopackIgnore: true */ folder, { recursive: true });
  return folder;
}

export async function removeFolder(folder: string): Promise<void> {
  if (!jobFolder.test(path.basename(folder))) return;
  try {
    // A program that was just stopped can hold on to its files for a moment.
    await rm(/* turbopackIgnore: true */ folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    // Still in use. The next clean-up tries again.
  }
}

/** Deletes job folders that nobody has touched for an hour. */
export async function removeOldFolders(now = Date.now()): Promise<void> {
  const parent = root();
  const entries = await readdir(/* turbopackIgnore: true */ parent, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (!entry.isDirectory() || !jobFolder.test(entry.name)) continue;
    const folder = path.join(parent, entry.name);
    const details = await stat(/* turbopackIgnore: true */ folder).catch(() => null);
    if (details && now - details.mtimeMs > keepTime) await removeFolder(folder);
  }
}
