import type { ComponentProps, ReactNode } from "react";
import { ArrowIcon, DownIcon } from "./icons";

type Look = "solid" | "outline" | "quiet";

type Shared = {
  look?: Look;
  icon?: "arrow" | "down";
  children: ReactNode;
};

type ButtonProps = Shared & ComponentProps<"button"> & { busy?: boolean };
type ButtonLinkProps = Shared & ComponentProps<"a">;

const base =
  "group inline-flex min-h-12 items-center justify-center gap-2 font-mono text-label uppercase transition-colors duration-300 " +
  "outline-offset-3 outline-ember-text lit:outline-2 disabled:cursor-not-allowed disabled:opacity-45";

const looks: Record<Look, string> = {
  solid: "bg-button px-7 py-4 font-bold text-on-button not-disabled:hot:bg-button-hover",
  outline: "border border-edge px-7 py-4 text-fg not-disabled:hot:border-ember-text not-disabled:hot:text-ember-text",
  quiet: "text-fg underline decoration-edge underline-offset-6 not-disabled:hot:decoration-ember-text",
};

function Icon({ name }: { name: Shared["icon"] }) {
  if (name === "arrow") {
    return (
      <ArrowIcon className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" />
    );
  }
  if (name === "down") {
    return (
      <DownIcon className="transition-transform duration-300 group-hover:translate-y-0.5 motion-reduce:transform-none" />
    );
  }
  return null;
}

export function Button({ look = "solid", icon, busy = false, className = "", children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${base} ${looks[look]} ${className}`}
    >
      {children}
      <Icon name={icon} />
    </button>
  );
}

/** Looks like a button, works as a link. Used for saving the finished file. */
export function ButtonLink({ look = "solid", icon, className = "", children, ...rest }: ButtonLinkProps) {
  return (
    <a {...rest} className={`${base} ${looks[look]} ${className}`}>
      {children}
      <Icon name={icon} />
    </a>
  );
}
