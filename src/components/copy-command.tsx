"use client";

import { useState } from "react";

/** A command with a button that puts it on the clipboard. */
export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Copying can be blocked. The command can still be selected by hand.
    }
  }

  return (
    <div className="flex min-w-0 items-stretch border border-edge">
      <code className="min-w-0 flex-1 overflow-x-auto px-4 py-3 font-mono text-sm whitespace-nowrap select-all">
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 border-l border-edge px-4 font-mono text-label uppercase outline-offset-3 outline-ember-text transition-colors duration-300 hot:text-ember-text lit:outline-2"
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}
