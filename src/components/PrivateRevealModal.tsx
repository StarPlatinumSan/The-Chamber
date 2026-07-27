import { useEffect, useRef, useState } from "react";
import { getCardPresentation, normalizeCardKey } from "./cardCatalog";
import { CardArtwork } from "./CardArtwork";
import type {
  ChamberCardKind,
  ChamberCardView,
} from "./componentTypes";
import { Modal } from "./Modal";

export type PrivateRevealCard =
  | ChamberCardKind
  | string
  | ChamberCardView;

export interface PrivateRevealModalProps {
  readonly card: PrivateRevealCard;
  readonly playerName?: string;
  readonly position?: "next" | "last";
  readonly message?: string;
  readonly onHide: () => void;
  readonly revealButtonLabel?: string;
  readonly hideButtonLabel?: string;
}

function getRevealKind(card: PrivateRevealCard): string {
  if (typeof card === "string") {
    return card;
  }

  return card.type ?? card.kind ?? card.cardType ?? "unknown";
}

export function PrivateRevealModal({
  card,
  playerName,
  position = "next",
  message,
  onHide,
  revealButtonLabel = "Reveal Private Card",
  hideButtonLabel = "Hide Information",
}: PrivateRevealModalProps) {
  const [revealed, setRevealed] = useState(false);
  const hideButtonRef = useRef<HTMLButtonElement>(null);
  const rawKind = getRevealKind(card);
  const kind = normalizeCardKey(rawKind);
  const presentation = getCardPresentation(rawKind);
  const locationLabel = position === "last" ? "last" : "next";
  const revealText =
    message
    ?? `The ${locationLabel} card is: ${presentation.name.toUpperCase()}`;

  useEffect(() => {
    if (!revealed) {
      return;
    }

    const focusFrame = requestAnimationFrame(() => {
      hideButtonRef.current?.focus();
    });
    return () => cancelAnimationFrame(focusFrame);
  }, [revealed]);

  return (
    <Modal
      title={
        playerName === undefined
          ? "Private card reveal"
          : `${playerName}'s private card reveal`
      }
      titleVisuallyHidden
      variant="private"
      className={`private-reveal-overlay private-reveal-overlay--${
        revealed ? "revealed" : "locked"
      }`}
      panelClassName="private-reveal-modal__sheet"
      footer={revealed ? (
        <button
          ref={hideButtonRef}
          type="button"
          className="button button-primary button-large private-reveal-modal__hide-button"
          onClick={onHide}
        >
          {hideButtonLabel}
        </button>
      ) : undefined}
    >
      {revealed ? (
        <div
          className="private-reveal-modal"
          data-reveal-position={locationLabel}
        >
          <CardArtwork
            kind={kind === "bullet" || kind === "blank" ? kind : rawKind}
            name={presentation.name}
            effect={presentation.effect}
            loading="eager"
            className="private-reveal-modal__card private-round"
          />
          <p className="private-reveal-modal__result" aria-live="assertive">
            {revealText}
          </p>
        </div>
      ) : (
        <section
          className="private-reveal-gate"
          aria-labelledby="private-reveal-gate-title"
        >
          <span className="private-reveal-gate__seal" aria-hidden="true">
            Private
          </span>
          <h3 id="private-reveal-gate-title">Hide the phone first</h3>
          <p>
            Make sure only {playerName ?? "the current player"} can see the
            screen before revealing the card.
          </p>
          <button
            type="button"
            className="button button-primary button-large private-reveal-gate__button"
            onClick={() => setRevealed(true)}
          >
            {revealButtonLabel}
          </button>
        </section>
      )}
    </Modal>
  );
}
