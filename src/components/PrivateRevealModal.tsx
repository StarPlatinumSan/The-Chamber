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
  hideButtonLabel = "Hide Information",
}: PrivateRevealModalProps) {
  const rawKind = getRevealKind(card);
  const kind = normalizeCardKey(rawKind);
  const presentation = getCardPresentation(rawKind);
  const locationLabel = position === "last" ? "last" : "next";
  const revealText =
    message
    ?? `The ${locationLabel} card is: ${presentation.name.toUpperCase()}`;

  return (
    <Modal
      title={
        playerName === undefined
          ? "Private information"
          : `Private for ${playerName}`
      }
      description="Keep this screen hidden from the other player."
      variant="private"
      footer={
        <button
          type="button"
          className="button button-primary button-large private-reveal-modal__hide-button"
          onClick={onHide}
        >
          {hideButtonLabel}
        </button>
      }
    >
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
    </Modal>
  );
}
