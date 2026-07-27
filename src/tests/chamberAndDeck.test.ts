import { describe, expect, it } from "vitest";
import {
  CHAMBER_LIMITS,
  GAME_CONFIG,
  countChamberCards,
  countItemsByType,
  createChamber,
  createItemDeck,
  createMatch,
  drawItems,
  itemDrawCountForRound,
  reloadChamber,
  sequenceRandom,
  shuffle,
} from "../game";
import { item, readyGame, zeroRandom } from "./testUtils";

describe("random and chamber helpers", () => {
  it("always creates a chamber within the configured range with both rounds", () => {
    let seed = 0x1234abcd;
    const rng = (): number => {
      seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
      return seed / 0x1_0000_0000;
    };

    for (let index = 0; index < 250; index += 1) {
      const chamber = createChamber(rng);
      expect(chamber.cards.length).toBeGreaterThanOrEqual(
        GAME_CONFIG.chamberSize.minimum,
      );
      expect(chamber.cards.length).toBeLessThanOrEqual(
        CHAMBER_LIMITS.maximumCards,
      );
      expect(chamber.counts.bullet).toBeGreaterThanOrEqual(
        CHAMBER_LIMITS.minimumBullets,
      );
      expect(chamber.counts.blank).toBeGreaterThanOrEqual(
        CHAMBER_LIMITS.minimumBlanks,
      );
      expect(
        Math.abs(chamber.counts.bullet - chamber.counts.blank),
      ).toBeLessThanOrEqual(CHAMBER_LIMITS.maximumCountDifference);
      expect(chamber.counts).toEqual(countChamberCards(chamber.cards));
    }
  });

  it("can reach both configured chamber size boundaries", () => {
    expect(createChamber(zeroRandom).cards).toHaveLength(2);
    expect(createChamber(() => 0.999_999).cards).toHaveLength(8);
  });

  it("keeps every supported chamber size balanced", () => {
    for (
      let size = CHAMBER_LIMITS.minimumCards;
      size <= CHAMBER_LIMITS.maximumCards;
      size += 1
    ) {
      for (const rng of [zeroRandom, () => 0.999_999]) {
        const chamber = createChamber(rng, {
          ...GAME_CONFIG,
          chamberSize: {
            minimum: size,
            maximum: size,
          },
        });

        expect(chamber.cards).toHaveLength(size);
        expect(chamber.counts.bullet).toBeGreaterThanOrEqual(1);
        expect(chamber.counts.blank).toBeGreaterThanOrEqual(1);
        expect(
          Math.abs(chamber.counts.bullet - chamber.counts.blank),
        ).toBeLessThanOrEqual(CHAMBER_LIMITS.maximumCountDifference);
      }
    }
  });

  it("rejects configuration that could load more than eight cards", () => {
    expect(() =>
      createChamber(zeroRandom, {
        ...GAME_CONFIG,
        chamberSize: {
          minimum: CHAMBER_LIMITS.minimumCards,
          maximum: CHAMBER_LIMITS.maximumCards + 1,
        },
      }),
    ).toThrow(RangeError);
  });

  it("rejects configuration that could load fewer than two cards", () => {
    expect(() =>
      createChamber(zeroRandom, {
        ...GAME_CONFIG,
        chamberSize: {
          minimum: CHAMBER_LIMITS.minimumCards - 1,
          maximum: CHAMBER_LIMITS.maximumCards,
        },
      }),
    ).toThrow(RangeError);
  });

  it("applies the eight-card limit to setup and later reloads", () => {
    const maximumRandom = () => 0.999_999;
    const started = createMatch("Alex", "Sam", maximumRandom);
    const reloaded = reloadChamber(
      readyGame(["bullet", "blank"]),
      false,
      maximumRandom,
    );

    for (const state of [started, reloaded]) {
      expect(state.chamber).toHaveLength(CHAMBER_LIMITS.maximumCards);
      expect(state.announcedChamber).toEqual(
        countChamberCards(state.chamber),
      );
      expect(state.announcedChamber.bullet).toBeGreaterThanOrEqual(1);
      expect(state.announcedChamber.blank).toBeGreaterThanOrEqual(1);
      expect(
        Math.abs(
          state.announcedChamber.bullet - state.announcedChamber.blank,
        ),
      ).toBeLessThanOrEqual(CHAMBER_LIMITS.maximumCountDifference);
    }
  });

  it("shuffles without mutating or changing the source multiset", () => {
    const source = ["a", "b", "c", "d"];
    const original = [...source];
    const result = shuffle(source, sequenceRandom([0, 0.25, 0.75]));

    expect(source).toEqual(original);
    expect([...result].sort()).toEqual([...source].sort());
    expect(result).not.toBe(source);
  });
});

describe("item deck helpers", () => {
  it("creates the configured quantity of every item with unique IDs", () => {
    const deck = createItemDeck(zeroRandom);
    expect(countItemsByType(deck)).toEqual(GAME_CONFIG.itemQuantities);
    expect(new Set(deck.map((card) => card.id)).size).toBe(deck.length);
  });

  it.each([
    { handSize: 5, expected: 3 },
    { handSize: 6, expected: 2 },
    { handSize: 7, expected: 1 },
    { handSize: 8, expected: 0 },
  ])(
    "respects the hand cap from a $handSize-card hand",
    ({ handSize, expected }) => {
      const drawPile = [
        item("loupe", "1"),
        item("beer", "1"),
        item("cutter", "1"),
        item("handcuffs", "1"),
      ];
      const result = drawItems(
        drawPile,
        [],
        4,
        handSize,
        zeroRandom,
      );
      expect(result.drawn).toHaveLength(expected);
      expect(drawPile).toHaveLength(4);
    },
  );

  it("reshuffles the discard only after the draw pile empties", () => {
    const drawPile = [item("loupe", "1")];
    const discardPile = [
      item("beer", "1"),
      item("cutter", "1"),
    ];
    const result = drawItems(
      drawPile,
      discardPile,
      3,
      0,
      zeroRandom,
    );

    expect(result.drawn[0]?.type).toBe("loupe");
    expect(result.drawn).toHaveLength(3);
    expect(result.drawPile).toEqual([]);
    expect(result.discardPile).toEqual([]);
    expect(drawPile).toHaveLength(1);
    expect(discardPile).toHaveLength(2);
  });

  it("rejects invalid draw arguments", () => {
    expect(() => drawItems([], [], -1)).toThrow(RangeError);
    expect(() => drawItems([], [], 1, -1)).toThrow(RangeError);
  });
});

describe("round item progression", () => {
  it.each([
    { roundNumber: 1, expected: 2 },
    { roundNumber: 2, expected: 2 },
    { roundNumber: 3, expected: 3 },
    { roundNumber: 4, expected: 4 },
    { roundNumber: 12, expected: 4 },
  ])(
    "draws $expected items per player in round $roundNumber",
    ({ roundNumber, expected }) => {
      expect(itemDrawCountForRound(roundNumber)).toBe(expected);
    },
  );

  it("rejects invalid round numbers", () => {
    expect(() => itemDrawCountForRound(0)).toThrow(RangeError);
    expect(() => itemDrawCountForRound(1.5)).toThrow(RangeError);
  });

  it("applies the progression on reloads without exceeding eight items", () => {
    let state = createMatch("Alex", "Sam", zeroRandom);
    expect(state.roundNumber).toBe(1);
    expect(state.players.map((player) => player.items.length)).toEqual([
      2, 2,
    ]);

    state = reloadChamber(state, false, zeroRandom);
    expect(state.roundNumber).toBe(2);
    expect(state.players.map((player) => player.items.length)).toEqual([
      4, 4,
    ]);

    state = reloadChamber(state, false, zeroRandom);
    expect(state.roundNumber).toBe(3);
    expect(state.players.map((player) => player.items.length)).toEqual([
      7, 7,
    ]);

    state = reloadChamber(state, false, zeroRandom);
    expect(state.roundNumber).toBe(4);
    expect(state.players.map((player) => player.items.length)).toEqual([
      8, 8,
    ]);

    state = reloadChamber(state, false, zeroRandom);
    expect(state.roundNumber).toBe(5);
    expect(state.players.map((player) => player.items.length)).toEqual([
      8, 8,
    ]);
  });
});
