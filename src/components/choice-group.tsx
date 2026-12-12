"use client";

import { useId } from "react";

type Choice<T extends string> = { value: T; label: string; detail: string };

type ChoiceGroupProps<T extends string> = {
  label: string;
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

export function ChoiceGroup<T extends string>({ label, choices, value, onChange, disabled = false }: ChoiceGroupProps<T>) {
  const name = useId();

  return (
    <fieldset disabled={disabled} className="min-w-0 disabled:opacity-45">
      <legend className="font-mono text-label uppercase text-soft">{label}</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="group relative flex items-start gap-3 border border-edge px-4 py-4 outline-offset-3 outline-ember-text transition-colors duration-200 hover:border-ember-text has-checked:border-ember-text has-checked:bg-field has-focus-visible:outline-2 has-disabled:cursor-not-allowed has-disabled:hover:border-edge"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
              className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            <span
              aria-hidden="true"
              className="mt-1 grid size-3.5 shrink-0 place-items-center border border-edge group-has-checked:border-ember-text"
            >
              <span className="size-1.5 bg-ember-text opacity-0 group-has-checked:opacity-100" />
            </span>
            <span>
              <span className="block font-mono text-label uppercase leading-snug">{choice.label}</span>
              <span className="mt-1 block text-sm text-soft">{choice.detail}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
