"use client";

import { useState } from "react";

type ThumbnailFrameProps = {
  src: string | null;
  alt: string;
  /** Already formatted, for example "0:42". */
  length?: string;
  loading?: boolean;
};

export function ThumbnailFrame({ src, alt, length, loading = false }: ThumbnailFrameProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const missing = !loading && (src === null || failedSrc === src);

  return (
    <div className="relative aspect-4/5 w-full overflow-hidden border border-line bg-field">
      {!loading && src !== null && !missing && (
        // Thumbnails come from the video sites, so the Next.js image optimiser does not apply.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          // The picture can fail before React is listening, so check once on mount too.
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
          }}
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      )}
      {loading && <p className="absolute top-3 left-3 font-mono text-label uppercase text-soft">Loading</p>}
      {missing && <p className="absolute top-3 left-3 font-mono text-label uppercase text-soft">No preview</p>}
      {length && !loading && (
        <p className="on-ink bg-ground bg-none absolute right-0 bottom-0 px-3 py-1.5 font-mono text-label">
          <span className="sr-only">Length </span>
          {length}
        </p>
      )}
    </div>
  );
}
