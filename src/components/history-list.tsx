"use client";

import { clearHistory, type HistoryEntry } from "@/lib/history";
import { platformNames } from "@/lib/links";
import { Button } from "./button";

type HistoryListProps = {
  entries: HistoryEntry[];
  onPick: (url: string) => void;
  disabled?: boolean;
};

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

export function HistoryList({ entries, onPick, disabled }: HistoryListProps) {
  return (
    <div className="py-8 md:py-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 className="font-display text-4xl tracking-[-0.01em]">Recent downloads</h2>
        <Button look="quiet" onClick={clearHistory}>
          Clear history
        </Button>
      </div>
      <p className="mt-2 text-soft">Saved in this browser only. It is never sent anywhere.</p>
      <ul className="mt-6 border-b border-line">
        {entries.map((entry) => (
          <li
            key={`${entry.url} ${entry.title}`}
            className="grid grid-cols-[auto_auto_1fr] items-center gap-x-6 border-t border-line py-4 sm:grid-cols-[1fr_7rem_5rem_auto] sm:gap-x-8"
          >
            <p dir="auto" className="col-span-3 truncate text-lg sm:col-span-1">
              {entry.title}
            </p>
            <p className="font-mono text-label uppercase text-soft">{platformNames[entry.platform]}</p>
            <p className="font-mono text-label uppercase text-soft">{dateFormat.format(entry.savedAt)}</p>
            <Button
              look="quiet"
              disabled={disabled}
              onClick={() => onPick(entry.url)}
              aria-label={`Get again: ${entry.title}`}
              className="justify-self-end"
            >
              Get again
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
