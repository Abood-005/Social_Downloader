import type { ReactNode } from "react";

/** `extra` sits on the right, for example the yt-dlp version. */
export function Signature({ extra }: { extra?: ReactNode }) {
  return (
    <footer className="on-ink border-t border-line">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-baseline justify-between gap-x-10 gap-y-3 px-5 py-6 md:px-12">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-label uppercase text-soft">Built by</span>
          {/* A new tab, so a running download is not lost. */}
          <a
            href="https://www.sparkwebdigital.ca/"
            target="_blank"
            rel="noopener"
            className="font-display text-xl tracking-[-0.02em] underline decoration-transparent underline-offset-6 outline-offset-3 outline-ember-text transition-colors duration-300 hot:decoration-ember-text lit:outline-2"
          >
            Spark<em className="text-ember">Web</em>Digital
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        {extra}
      </div>
    </footer>
  );
}
