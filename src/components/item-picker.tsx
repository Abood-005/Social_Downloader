"use client";

import { useId } from "react";
import { formatDuration } from "@/lib/format";
import type { VideoItem } from "@/lib/types";
import { ThumbnailFrame } from "./thumbnail-frame";

type ItemPickerProps = {
  items: VideoItem[];
  value: number;
  onChange: (index: number) => void;
};

export function ItemPicker({ items, value, onChange }: ItemPickerProps) {
  const name = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="font-mono text-label uppercase text-soft">{items.length} videos in this post</legend>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {items.map((item) => (
          <label key={item.index} className="group relative block">
            <input
              type="radio"
              name={name}
              value={item.index}
              checked={item.index === value}
              onChange={() => onChange(item.index)}
              className="absolute z-10 inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            <span className="sr-only">
              Video {item.index}, {item.title}
            </span>
            <span className="block outline-offset-3 outline-ember-text group-has-checked:outline-2 group-has-focus-visible:outline-4">
              <ThumbnailFrame
                src={item.thumbnailUrl}
                alt=""
                length={item.durationSeconds === null ? undefined : formatDuration(item.durationSeconds)}
              />
            </span>
            <span
              aria-hidden="true"
              className="mt-3 block font-mono text-label text-soft group-has-checked:font-bold group-has-checked:text-ember-text"
            >
              {item.index}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
