import { GAME_CONFIG, type GameConfig } from "./gameConfig";
import {
  ITEM_TYPES,
  type ItemCard,
  type ItemType,
  type RandomSource,
} from "./gameTypes";
import { secureRandom, shuffle } from "./random";

export interface DrawItemsResult {
  drawn: ItemCard[];
  drawPile: ItemCard[];
  discardPile: ItemCard[];
}

export function createItemDeck(
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): ItemCard[] {
  const cards: ItemCard[] = [];

  for (const type of ITEM_TYPES) {
    const quantity = config.itemQuantities[type];
    for (let index = 0; index < quantity; index += 1) {
      cards.push({
        id: `${type}-${index + 1}`,
        type,
      });
    }
  }

  return shuffle(cards, rng);
}

export function drawItems(
  drawPile: readonly ItemCard[],
  discardPile: readonly ItemCard[],
  requestedCount: number,
  currentHandSize = 0,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): DrawItemsResult {
  if (!Number.isInteger(requestedCount) || requestedCount < 0) {
    throw new RangeError("requestedCount must be a non-negative integer.");
  }

  if (!Number.isInteger(currentHandSize) || currentHandSize < 0) {
    throw new RangeError("currentHandSize must be a non-negative integer.");
  }

  let remainingDrawPile = [...drawPile];
  let remainingDiscardPile = [...discardPile];
  const drawn: ItemCard[] = [];
  const allowedCount = Math.min(
    requestedCount,
    Math.max(0, config.handLimit - currentHandSize),
  );

  while (drawn.length < allowedCount) {
    if (remainingDrawPile.length === 0) {
      if (remainingDiscardPile.length === 0) {
        break;
      }

      remainingDrawPile = shuffle(remainingDiscardPile, rng);
      remainingDiscardPile = [];
    }

    const next = remainingDrawPile.shift();
    if (!next) {
      break;
    }
    drawn.push(next);
  }

  return {
    drawn,
    drawPile: remainingDrawPile,
    discardPile: remainingDiscardPile,
  };
}

export function countItemsByType(
  items: readonly ItemCard[],
): Record<ItemType, number> {
  const counts = Object.fromEntries(
    ITEM_TYPES.map((type) => [type, 0]),
  ) as Record<ItemType, number>;

  for (const item of items) {
    counts[item.type] += 1;
  }

  return counts;
}
