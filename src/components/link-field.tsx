"use client";

import { useId, type FormEvent, type Ref } from "react";
import { Button } from "./button";
import { ProgressLine } from "./progress-line";

type LinkFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** Gets the pasted text. Return true to keep the field from pasting it too. */
  onPaste?: (text: string) => boolean;
  onCancel?: () => void;
  checking?: boolean;
  disabled?: boolean;
  error?: string;
  /** Name of the recognised site, for example "TikTok". */
  site?: string;
  /** Style guide only: draws the focus ring without focus. */
  show?: "focus";
  inputRef?: Ref<HTMLInputElement>;
};

export function LinkField({
  value,
  onChange,
  onSubmit,
  onPaste,
  onCancel,
  checking = false,
  disabled = false,
  error,
  site,
  show,
  inputRef,
}: LinkFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!checking && !disabled) onSubmit();
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex items-baseline justify-between gap-6">
        <label htmlFor={id} className="font-mono text-label uppercase text-soft">
          Link from Instagram, TikTok or Facebook
        </label>
        {site && <span className="font-mono text-label uppercase text-ember-text">{site}</span>}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:gap-0">
        <input
          id={id}
          ref={inputRef}
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="https://"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onPaste={(event) => {
            if (checking || disabled) return;
            if (onPaste?.(event.clipboardData.getData("text"))) event.preventDefault();
          }}
          readOnly={checking}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={noteId}
          data-show={show}
          className={`relative h-16 w-full min-w-0 shrink-0 border sm:w-auto sm:flex-1 bg-field px-5 text-lg text-fg outline-offset-3 outline-ember-text transition-colors duration-200 placeholder:text-soft lit:z-10 lit:outline-2 disabled:cursor-not-allowed disabled:opacity-45 ${error ? "border-danger" : "border-edge"}`}
        />
        {/* The keys keep these two apart. Sharing one element would turn a click on Cancel into a submit. */}
        {checking && onCancel ? (
          <Button key="cancel" look="outline" onClick={onCancel} className="h-16 sm:border-l-0">
            Cancel
          </Button>
        ) : (
          <Button key="submit" type="submit" icon="arrow" busy={checking} disabled={disabled} className="h-16">
            Get video
          </Button>
        )}
      </div>

      {checking && <ProgressLine percent={null} label="Checking the link" />}

      <p id={noteId} aria-live="polite" className={`mt-3 min-h-6 ${error ? "text-danger" : "text-soft"}`}>
        {error ?? (checking ? "Checking the link" : "")}
      </p>
    </form>
  );
}
