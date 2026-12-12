import type { ReactNode } from "react";
import { CheckIcon } from "./icons";

type MessageProps = {
  kind: "error" | "done" | "note";
  title: string;
  children?: ReactNode;
  action?: ReactNode;
};

const labels = { error: "Error", done: "Finished", note: "Note" } as const;

export function Message({ kind, title, children, action }: MessageProps) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`border-t-2 pt-5 ${kind === "error" ? "border-danger" : kind === "done" ? "border-ember" : "border-edge"}`}
    >
      <p
        className={`flex items-center gap-2 font-mono text-label uppercase ${kind === "error" ? "text-danger" : kind === "done" ? "text-ember-text" : "text-soft"}`}
      >
        {labels[kind]}
        {kind === "done" && <CheckIcon />}
      </p>
      <p className="mt-3 max-w-[26ch] font-display text-3xl leading-tight tracking-[-0.01em] text-balance">{title}</p>
      {children && <div className="mt-3 max-w-[60ch] text-soft">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
