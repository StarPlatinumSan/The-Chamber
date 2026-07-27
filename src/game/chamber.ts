import {
  CHAMBER_LIMITS,
  GAME_CONFIG,
  type GameConfig,
} from "./gameConfig";
import type {
  ChamberCard,
  ChamberCounts,
  RandomSource,
} from "./gameTypes";
import { randomIntInclusive, secureRandom, shuffle } from "./random";

export interface CreatedChamber {
  cards: ChamberCard[];
  counts: ChamberCounts;
}

export function countChamberCards(
  cards: readonly ChamberCard[],
): ChamberCounts {
  return cards.reduce<ChamberCounts>(
    (counts, card) => ({
      ...counts,
      [card]: counts[card] + 1,
    }),
    { bullet: 0, blank: 0 },
  );
}

export function createChamber(
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): CreatedChamber {
  const { minimum, maximum } = config.chamberSize;
  if (
    !Number.isInteger(minimum)
    || !Number.isInteger(maximum)
    || minimum < CHAMBER_LIMITS.minimumCards
    || maximum > CHAMBER_LIMITS.maximumCards
    || maximum < minimum
  ) {
    throw new RangeError(
      `Chamber size must be an integer range from ${CHAMBER_LIMITS.minimumCards} to ${CHAMBER_LIMITS.maximumCards} cards.`,
    );
  }

  const size = randomIntInclusive(
    minimum,
    maximum,
    rng,
  );
  const minimumBalancedBullets = Math.max(
    CHAMBER_LIMITS.minimumBullets,
    Math.ceil(
      (size - CHAMBER_LIMITS.maximumCountDifference) / 2,
    ),
  );
  const maximumBalancedBullets = Math.min(
    size - CHAMBER_LIMITS.minimumBlanks,
    Math.floor(
      (size + CHAMBER_LIMITS.maximumCountDifference) / 2,
    ),
  );
  const bulletCount = randomIntInclusive(
    minimumBalancedBullets,
    maximumBalancedBullets,
    rng,
  );
  const blankCount = size - bulletCount;
  const unshuffled: ChamberCard[] = [
    ...Array<ChamberCard>(bulletCount).fill("bullet"),
    ...Array<ChamberCard>(blankCount).fill("blank"),
  ];

  return {
    cards: shuffle(unshuffled, rng),
    counts: {
      bullet: bulletCount,
      blank: blankCount,
    },
  };
}
