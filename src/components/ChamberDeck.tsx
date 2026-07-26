import { classNames } from "./classNames";
import { HiddenCard } from "./HiddenCard";

export interface ChamberDeckProps {
  readonly remaining: number;
  readonly total?: number;
  readonly announcedBullets?: number;
  readonly announcedBlanks?: number;
  readonly bullets?: number;
  readonly blanks?: number;
  readonly isReloading?: boolean;
  readonly className?: string;
}

export function ChamberDeck({
  remaining,
  total,
  announcedBullets,
  announcedBlanks,
  bullets,
  blanks,
  isReloading = false,
  className,
}: ChamberDeckProps) {
  const safeRemaining = Math.max(0, Math.floor(remaining));
  const safeTotal = Math.max(safeRemaining, Math.floor(total ?? safeRemaining));
  const publicBullets = announcedBullets ?? bullets;
  const publicBlanks = announcedBlanks ?? blanks;
  const accessibleParts = [
    `${safeRemaining} card${safeRemaining === 1 ? "" : "s"} remaining`,
    publicBullets === undefined ? undefined : `${publicBullets} bullets announced`,
    publicBlanks === undefined ? undefined : `${publicBlanks} blank rounds announced`,
  ].filter((part): part is string => part !== undefined);

  return (
    <section
      className={classNames(
        "chamber-deck-widget",
        safeRemaining === 0 && "chamber-deck-widget--empty",
        isReloading && "chamber-deck-widget--reloading",
        className,
      )}
      aria-label={`The Chamber. ${accessibleParts.join(". ")}.`}
    >
      <header className="chamber-deck__header">
        <span className="chamber-deck__eyebrow">Face-down mini-deck</span>
        <h2 className="chamber-deck__title">The Chamber</h2>
      </header>

      <div className="chamber-deck__visual" aria-hidden="true">
        {safeRemaining === 0 ? (
          <div className="chamber-deck__empty-card">
            <span>EMPTY</span>
          </div>
        ) : (
          <HiddenCard
            label={`Face-down Chamber deck, ${safeRemaining} cards remaining`}
            className="chamber-deck chamber-deck__stack-card"
          />
        )}
      </div>

      <div className="chamber-deck__count">
        <strong>{safeRemaining}</strong>
        <span>
          {safeRemaining === 1 ? " card remains" : " cards remain"}
          {safeTotal > 0 ? ` of ${safeTotal}` : ""}
        </span>
      </div>

      {publicBullets === undefined && publicBlanks === undefined ? null : (
        <dl className="chamber-deck__announced-counts">
          {publicBullets === undefined ? null : (
            <div className="chamber-deck__announced-count chamber-deck__announced-count--bullet">
              <dt>Bullets announced</dt>
              <dd>{publicBullets}</dd>
            </div>
          )}
          {publicBlanks === undefined ? null : (
            <div className="chamber-deck__announced-count chamber-deck__announced-count--blank">
              <dt>Blank Rounds announced</dt>
              <dd>{publicBlanks}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
