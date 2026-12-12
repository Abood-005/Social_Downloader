import type { ReactNode } from "react";
import { ProgressLine } from "./progress-line";

type ProgressProps = {
  percent: number | null;
  /** What is happening now, for example "Downloading". */
  status: string;
  /** Shown large in place of the number when there is no percentage. */
  word?: string;
  details?: { label: string; value: string }[];
  stopped?: boolean;
  action?: ReactNode;
};

export function Progress({ percent, status, word = "Working", details = [], stopped = false, action }: ProgressProps) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <p className="font-mono text-label uppercase text-soft">{status}</p>
          <p
            className={`mt-2 font-display text-[clamp(4.5rem,13vw,10rem)] italic leading-[0.9] tracking-[-0.025em] ${stopped ? "text-soft" : "text-ember"}`}
          >
            {percent === null ? word : `${Math.floor(percent)}%`}
          </p>
        </div>
        {details.length > 0 && (
          <dl className="grid grid-cols-3 gap-x-6 pb-2 sm:gap-x-10">
            {details.map((detail) => (
              <div key={detail.label} className="sm:min-w-24">
                <dt className="font-mono text-label uppercase text-soft">{detail.label}</dt>
                <dd className="mt-1 font-mono text-base">{detail.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="mt-10">
        <ProgressLine percent={percent} label={status} stopped={stopped} />
      </div>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
