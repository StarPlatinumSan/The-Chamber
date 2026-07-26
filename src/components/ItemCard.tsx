import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { getCardPresentation, normalizeCardKey } from "./cardCatalog";
import { CardArtwork } from "./CardArtwork";
import { classNames } from "./classNames";
import type { ItemCardView } from "./componentTypes";

export interface ItemCardProps {
  readonly item: ItemCardView;
  readonly onUse?: (item: ItemCardView) => void;
  readonly onSelect?: (item: ItemCardView) => void;
  readonly disabled?: boolean;
  readonly selected?: boolean;
  readonly isUsing?: boolean;
  readonly compact?: boolean;
  readonly showDetails?: boolean;
  readonly actionLabel?: string;
  readonly badge?: ReactNode;
  readonly className?: string;
}

export function ItemCard({
  item,
  onUse,
  onSelect,
  disabled = false,
  selected = false,
  isUsing = false,
  compact = false,
  showDetails = false,
  actionLabel,
  badge,
  className,
}: ItemCardProps) {
  const presentation = getCardPresentation(item.type, {
    ...(item.name === undefined ? {} : { name: item.name }),
    ...(item.effect === undefined && item.description === undefined
      ? {}
      : { effect: item.effect ?? item.description }),
    ...(item.assetSrc === undefined ? {} : { assetSrc: item.assetSrc }),
  });
  const normalizedKind = normalizeCardKey(item.type) ?? "unknown";
  const activate = onUse ?? onSelect;
  const isInteractive = activate !== undefined;
  const label = actionLabel
    ?? `${onUse === undefined ? "Select" : "Use"} ${presentation.name}: ${presentation.effect}`;

  const content = (
    <>
      {badge === undefined ? null : (
        <span className="item-card__badge">{badge}</span>
      )}
      <CardArtwork
        kind={item.type}
        name={presentation.name}
        effect={presentation.effect}
        assetSrc={presentation.assetSrc}
        decorative
        className="item-card__artwork"
      />
      {showDetails ? (
        <span className="item-card__details">
          <strong className="item-card__name">{presentation.name}</strong>
          <span className="item-card__effect">{presentation.effect}</span>
        </span>
      ) : null}
    </>
  );

  const sharedClassName = classNames(
    "item-card",
    `item-card--${normalizedKind}`,
    selected && "item-card--selected",
    isUsing && "is-using",
    compact && "item-card--compact",
    disabled && "item-card--disabled",
    disabled && "is-disabled",
    className,
  );

  if (!isInteractive) {
    return (
      <article
        className={sharedClassName}
        data-item-id={item.id}
        data-item-type={normalizedKind}
        aria-busy={isUsing || undefined}
        aria-label={`${presentation.name}. ${presentation.effect}`}
      >
        {content}
      </article>
    );
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!disabled) {
      activate(item);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " || event.key === "Enter") {
      // Native button activation remains enabled; this only prevents a scroll
      // jump when cards sit in a horizontally scrolling hand.
      if (event.key === " ") {
        event.stopPropagation();
      }
    }
  };

  return (
    <button
      type="button"
      className={sharedClassName}
      data-item-id={item.id}
      data-item-type={normalizedKind}
      aria-busy={isUsing || undefined}
      disabled={disabled}
      aria-pressed={onSelect === undefined ? undefined : selected}
      aria-label={label}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {content}
    </button>
  );
}
