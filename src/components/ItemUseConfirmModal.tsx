import { useId } from "react";
import { CardArtwork } from "./CardArtwork";
import { getCardPresentation } from "./cardCatalog";
import type { ItemCardView } from "./componentTypes";
import { Modal } from "./Modal";

export interface ItemUseConfirmModalProps {
  readonly item: ItemCardView;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly confirmLabel?: string;
  readonly description?: string;
  readonly confirmDisabled?: boolean;
}

export function ItemUseConfirmModal({
  item,
  onCancel,
  onConfirm,
  confirmLabel = "Use Item",
  description,
  confirmDisabled = false,
}: ItemUseConfirmModalProps) {
  const effectId = useId();
  const presentation = getCardPresentation(item.type, {
    ...(item.name === undefined ? {} : { name: item.name }),
    ...(item.effect === undefined && item.description === undefined
      ? {}
      : { effect: item.effect ?? item.description }),
    ...(item.assetSrc === undefined ? {} : { assetSrc: item.assetSrc }),
  });

  return (
    <Modal
      title={`Use ${presentation.name}?`}
      description={description}
      panelClassName="item-confirm-modal"
      onClose={onCancel}
      dismissible
      closeOnEscape
      footer={
        <div className="item-confirm-modal__actions">
          <button
            type="button"
            className="button button-quiet"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <article
        className="item-confirm-preview"
        aria-describedby={effectId}
      >
        <CardArtwork
          kind={item.type}
          name={presentation.name}
          effect={presentation.effect}
          assetSrc={presentation.assetSrc}
          decorative
          loading="eager"
          className="item-confirm-preview__artwork"
        />
        <div className="item-confirm-preview__copy">
          <p id={effectId} className="item-confirm-preview__effect">
            {presentation.effect}
          </p>
        </div>
      </article>
    </Modal>
  );
}
