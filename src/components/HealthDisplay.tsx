import { classNames } from "./classNames";

export interface HealthDisplayProps {
  readonly current: number;
  readonly maximum: number;
  readonly label?: string;
  readonly compact?: boolean;
  readonly className?: string;
}

export function HealthDisplay({
  current,
  maximum,
  label = "Health",
  compact = false,
  className,
}: HealthDisplayProps) {
  const safeMaximum = Math.max(1, Math.floor(maximum));
  const safeCurrent = Math.max(0, Math.min(safeMaximum, Math.floor(current)));

  return (
    <div
      className={classNames(
        "health-display",
        compact && "health-display--compact",
        safeCurrent === 0 && "health-display--empty",
        safeCurrent === 1 && "health-display--critical",
        className,
      )}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMaximum}
      aria-valuenow={safeCurrent}
      aria-valuetext={`${safeCurrent} of ${safeMaximum} health`}
    >
      <span className="health-display__label visually-hidden">{label}</span>
      <span
        className="health-display__segments"
        aria-hidden="true"
      >
        {Array.from({ length: safeMaximum }, (_, index) => (
          <span
            className={classNames(
              "health-display__segment",
              index < safeCurrent
                ? "health-display__segment--filled"
                : "health-display__segment--empty",
            )}
            data-health-slot={index + 1}
            data-state={index < safeCurrent ? "filled" : "empty"}
            key={index}
          />
        ))}
      </span>
    </div>
  );
}
