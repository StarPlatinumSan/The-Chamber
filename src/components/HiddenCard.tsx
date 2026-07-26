import { CardArtwork } from "./CardArtwork";
import { classNames } from "./classNames";

export interface HiddenCardProps {
  readonly index?: number;
  readonly compact?: boolean;
  readonly className?: string;
  readonly label?: string;
}

/**
 * Deliberately accepts no item/card object so a concealed identity cannot be
 * rendered into the DOM by accident.
 */
export function HiddenCard({
  index,
  compact = false,
  className,
  label,
}: HiddenCardProps) {
  const accessibleLabel = label
    ?? (index === undefined ? "Hidden card" : `Hidden card ${index + 1}`);

  return (
    <div
      className={classNames(
        "hidden-card",
        compact && "hidden-card--compact",
        compact && "is-mini",
        className,
      )}
      aria-label={accessibleLabel}
      data-concealed="true"
    >
      <CardArtwork
        kind="cardBack"
        decorative
        loading="eager"
        className="hidden-card__artwork"
      />
    </div>
  );
}
