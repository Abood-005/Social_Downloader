import { useSyncExternalStore } from "react";
import { platformNames } from "./links";
import type { Platform } from "./types";

export type HistoryEntry = { title: string; platform: Platform; url: string; savedAt: number };

/** The demo page keeps its own list, so made-up videos never mix with real ones. */
const storageKey = () => (window.location.pathname === "/demo" ? "social-downloader.demo" : "social-downloader.saved");
const limit = 10;
const empty: HistoryEntry[] = [];
const listeners = new Set<() => void>();

// React needs the same array back until something changes.
let cachedText: string | null = null;
let cachedEntries = empty;

function isEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.title === "string" &&
    typeof entry.url === "string" &&
    typeof entry.savedAt === "number" &&
    typeof entry.platform === "string" &&
    Object.hasOwn(platformNames, entry.platform)
  );
}

export function parseHistory(text: string | null): HistoryEntry[] {
  if (!text) return empty;
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter(isEntry).slice(0, limit) : empty;
  } catch {
    return empty;
  }
}

/** Newest first. Saving the same video again moves it to the top. */
export function withEntry(entries: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const others = entries.filter((other) => other.url !== entry.url || other.title !== entry.title);
  return [entry, ...others].slice(0, limit);
}

function read(): HistoryEntry[] {
  let text: string | null = null;
  try {
    text = window.localStorage.getItem(storageKey());
  } catch {
    // Storage can be blocked by browser settings. History is then empty.
  }
  if (text !== cachedText) {
    cachedText = text;
    cachedEntries = parseHistory(text);
  }
  return cachedEntries;
}

function write(entries: HistoryEntry[]) {
  try {
    if (entries.length === 0) window.localStorage.removeItem(storageKey());
    else window.localStorage.setItem(storageKey(), JSON.stringify(entries));
  } catch {
    // Not being able to remember a download must not break the download.
  }
  listeners.forEach((listener) => listener());
}

export function addToHistory(entry: HistoryEntry) {
  write(withEntry(read(), entry));
}

export function clearHistory() {
  write([]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useHistory(): HistoryEntry[] {
  return useSyncExternalStore(subscribe, read, () => empty);
}
