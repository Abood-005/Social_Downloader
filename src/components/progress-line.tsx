type ProgressLineProps = {
  /** 0 to 100, or null when the total size is unknown. */
  percent: number | null;
  label: string;
  stopped?: boolean;
};

export function ProgressLine({ percent, label, stopped = false }: ProgressLineProps) {
  const value = percent === null ? null : Math.min(100, Math.max(0, percent));
  const fill = stopped ? "bg-edge" : "bg-ember";

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value === null ? undefined : Math.round(value)}
      className="relative h-1 overflow-hidden bg-line"
    >
      {value === null ? (
        <span
          className={`absolute inset-y-0 left-0 w-1/4 motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-50 ${fill} ${stopped ? "" : "animate-travel"}`}
        />
      ) : (
        <span
          className={`absolute inset-0 origin-left transition-transform duration-300 ease-out motion-reduce:transition-none ${fill}`}
          style={{ transform: `scaleX(${value / 100})` }}
        />
      )}
    </div>
  );
}
