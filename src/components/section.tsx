import type { ReactNode } from "react";

type SectionProps = {
  tone: "ink" | "paper";
  className?: string;
  children: ReactNode;
};

export function Section({ tone, className = "", children }: SectionProps) {
  return (
    <section className={`${tone === "ink" ? "on-ink" : "on-paper"} ${className}`}>
      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-12 md:py-12">{children}</div>
    </section>
  );
}
