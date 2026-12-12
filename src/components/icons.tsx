type IconProps = { className?: string };

const shared = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "square",
  "aria-hidden": true,
} as const;

export function ArrowIcon({ className }: IconProps) {
  return (
    <svg {...shared} className={className}>
      <path d="M7 7h10v10M7 17 17 7" />
    </svg>
  );
}

export function DownIcon({ className }: IconProps) {
  return (
    <svg {...shared} className={className}>
      <path d="M12 4v15M6 13l6 6 6-6" />
    </svg>
  );
}

export function BackIcon({ className }: IconProps) {
  return (
    <svg {...shared} className={className}>
      <path d="M20 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...shared} className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}
