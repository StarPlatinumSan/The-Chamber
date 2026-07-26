import { getCardPresentation, normalizeCardKey } from "./cardCatalog";
import { CardArtwork } from "./CardArtwork";
import { classNames } from "./classNames";
import type {
  ChamberCardKind,
  ChamberCardView,
} from "./componentTypes";

export type DiscardedCard = ChamberCardKind | string | ChamberCardView;

export interface DiscardPileProps {
  readonly cards: readonly DiscardedCard[];
  readonly maxVisible?: number;
  readonly className?: string;
}

function getDiscardKind(card: DiscardedCard): string {
  if (typeof card === "string") {
    return card;
  }

  return card.type ?? card.kind ?? card.cardType ?? "unknown";
}

export function DiscardPile({
  cards,
  maxVisible = 3,
  className,
}: DiscardPileProps) {
  const normalizedCards = cards.map((card) => ({
    card,
    rawKind: getDiscardKind(card),
    kind: normalizeCardKey(getDiscardKind(card)),
  }));
  const bulletCount = normalizedCards.filter(
    ({ kind }) => kind === "bullet",
  ).length;
  const blankCount = normalizedCards.filter(
    ({ kind }) => kind === "blank",
  ).length;
  const visibleCards = normalizedCards.slice(-Math.max(1, maxVisible));

  return (
    <section
      className={classNames(
        "discard-pile",
        cards.length === 0 && "discard-pile--empty",
        className,
      )}
      aria-label={`Public discard pile. ${bulletCount} bullets and ${blankCount} blank rounds discarded.`}
    >
      <header className="discard-pile__header">
        <h2 className="discard-pile__title">Discards</h2>
        <span className="discard-pile__total">
          {cards.length} {cards.length === 1 ? "card" : "cards"}
        </span>
      </header>

      {visibleCards.length === 0 ? (
        <p className="discard-pile__empty-message">No cards revealed yet.</p>
      ) : (
        <div className="discard-pile__cards">
          {visibleCards.map(({ card, rawKind, kind }, index) => {
            const presentation = getCardPresentation(rawKind);
            const originalIndex = cards.length - visibleCards.length + index;
            const key =
              typeof card === "object" && card.id !== undefined
                ? card.id
                : `${kind ?? rawKind}-${originalIndex}`;

            return (
              <div
                className={classNames(
                  "discard-pile__card",
                  "discard-card",
                  kind === "bullet" && "discard-pile__card--bullet",
                  kind === "blank" && "discard-pile__card--blank",
                  index === visibleCards.length - 1
                    && "discard-pile__card--latest",
                )}
                data-round={kind}
                key={key}
              >
                <CardArtwork
                  kind={rawKind}
                  name={presentation.name}
                  effect={presentation.effect}
                  alt={`Discarded ${presentation.name}`}
                  className="discard-pile__artwork"
                />
                {index === visibleCards.length - 1 ? (
                  <span className="discard-pile__latest-label">
                    Latest: {presentation.name}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <dl className="discard-pile__summary">
        <div>
          <dt>Bullets</dt>
          <dd>{bulletCount}</dd>
        </div>
        <div>
          <dt>Blank Rounds</dt>
          <dd>{blankCount}</dd>
        </div>
      </dl>
    </section>
  );
}
