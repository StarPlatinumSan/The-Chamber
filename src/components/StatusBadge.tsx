import { classNames } from "./classNames";
import type { StatusView } from "./componentTypes";

export interface StatusBadgeProps extends StatusView {
  readonly className?: string;
}

export function StatusBadge({
  label,
  description,
  count,
  tone = "neutral",
  className,
}: StatusBadgeProps) {
  const fullLabel = [
    label,
    count === undefined ? undefined : `×${count}`,
    description,
  ]
    .filter((part): part is string => Boolean(part))
    .join(". ");

  return (
    <span
      className={classNames(
        "status-badge",
        `status-badge--${tone}`,
        tone === "danger" && "is-danger",
        className,
      )}
      title={description}
      aria-label={fullLabel}
    >
      <span className="status-badge__label">{label}</span>
      {count === undefined ? null : (
        <span className="status-badge__count" aria-hidden="true">
          ×{count}
        </span>
      )}
    </span>
  );
}
