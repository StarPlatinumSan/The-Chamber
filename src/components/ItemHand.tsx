import type { CSSProperties } from "react";
import { classNames } from "./classNames";
import type { ItemCardView } from "./componentTypes";
import { HiddenCard } from "./HiddenCard";
import { ItemCard } from "./ItemCard";

export interface ItemHandProps {
  readonly items?: readonly ItemCardView[];
  readonly newlyDrawnItemIds?: readonly string[];
  readonly concealed?: boolean;
  readonly itemCount?: number;
  readonly onUseItem?: (item: ItemCardView) => void;
  readonly onSelectItem?: (item: ItemCardView) => void;
  readonly canUseItem?: (item: ItemCardView) => boolean;
  readonly selectedItemId?: string | null;
  readonly activatingItemId?: string | null;
  readonly disabled?: boolean;
  readonly compact?: boolean;
  readonly showHeader?: boolean;
  readonly label?: string;
  readonly emptyMessage?: string;
  readonly className?: string;
}

export function ItemHand({
  items = [],
  newlyDrawnItemIds = [],
  concealed = false,
  itemCount,
  onUseItem,
  onSelectItem,
  canUseItem,
  selectedItemId,
  activatingItemId,
  disabled = false,
  compact = false,
  showHeader = true,
  label,
  emptyMessage = "No items in hand.",
  className,
}: ItemHandProps) {
  // Concealed hands intentionally use only a numeric count. Do not add item
  // metadata, keys, names, or types to this branch.
  const concealedCount = Math.max(
    0,
    Math.floor(itemCount ?? (concealed ? items.length : 0)),
  );
  const resolvedLabel = label
    ?? (concealed ? "Opponent's hidden items" : "Your items");
  const drawOrderById = new Map(
    newlyDrawnItemIds.map((itemId, drawOrder) => [itemId, drawOrder]),
  );

  return (
    <section
      className={classNames(
        "item-hand-panel",
        concealed && "item-hand-panel--concealed",
        compact && "item-hand-panel--compact",
        className,
      )}
      aria-label={resolvedLabel}
    >
      {showHeader ? (
        <header className="item-hand__header">
          <h2 className="item-hand__title">{resolvedLabel}</h2>
          <span className="item-hand__count">
            {concealed ? concealedCount : items.length}{" "}
            {(concealed ? concealedCount : items.length) === 1
              ? "item"
              : "items"}
          </span>
        </header>
      ) : null}

      {concealed ? (
        concealedCount === 0 ? (
          <p className="item-hand__empty">{emptyMessage}</p>
        ) : (
          <div
            className="item-hand__cards item-hand__cards--hidden hidden-card-row"
            role="list"
          >
            {Array.from({ length: concealedCount }, (_, index) => (
              <div role="listitem" key={index}>
                <HiddenCard index={index} compact={compact} />
              </div>
            ))}
          </div>
        )
      ) : items.length === 0 ? (
        <p className="item-hand__empty">{emptyMessage}</p>
      ) : (
        <div
          className={classNames(
            "item-hand__scroll-region",
            items.length > 1 && "item-hand__scroll-region--overflow-cue",
          )}
        >
          {items.length > 1 ? (
            <p className="item-hand__scroll-cue">
              <span>Swipe or scroll to see every card</span>
              <span className="item-hand__scroll-arrow" aria-hidden="true">
                &gt;
              </span>
            </p>
          ) : null}
          <div
            className="item-hand item-hand__cards item-hand__cards--face-up"
            role="list"
            tabIndex={0}
            aria-label={`${resolvedLabel}, horizontally scrollable`}
          >
            {items.map((item) => {
              const drawOrder = drawOrderById.get(item.id);
              const anotherItemIsActivating =
                activatingItemId !== undefined
                && activatingItemId !== null
                && activatingItemId !== item.id;
              const itemDisabled =
                disabled
                || anotherItemIsActivating
                || (canUseItem !== undefined && !canUseItem(item));
              return (
                <div
                  role="listitem"
                  className={classNames(
                    "item-hand__entry",
                    drawOrder !== undefined
                      && "item-hand__entry--drawing",
                  )}
                  data-draw-order={drawOrder}
                  style={
                    drawOrder === undefined
                      ? undefined
                      : {
                          "--item-draw-delay": `${Math.min(drawOrder, 3) * 75}ms`,
                        } as CSSProperties
                  }
                  key={item.id}
                >
                  <ItemCard
                    item={item}
                    onUse={onUseItem}
                    onSelect={onSelectItem}
                    disabled={itemDisabled}
                    selected={selectedItemId === item.id}
                    isUsing={activatingItemId === item.id}
                    compact={compact}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
