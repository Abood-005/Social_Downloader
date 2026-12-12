import type { ReactNode } from "react";

type SectionLabelProps = {
  /** Use a number only when the sections really happen in order. */
  number?: string;
  children: ReactNode;
};

export function SectionLabel({ number, children }: SectionLabelProps) {
  return (
    <p className="flex items-center gap-3 font-mono text-label uppercase text-soft">
      {number && (
        <>
          <span className="text-ember-text">{number}</span>
          <span aria-hidden="true" className="h-px w-8 bg-edge" />
        </>
      )}
      {children}
    </p>
  );
}
