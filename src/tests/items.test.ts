import { describe, expect, it } from "vitest";
import {
  canUseItem,
  getEligibleAdrenalineItems,
  reduceGame,
  sequenceRandom,
} from "../game";
import {
  item,
  readyGame,
  withHand,
  withHealth,
  zeroRandom,
} from "./testUtils";

describe("Cutter", () => {
  it("deals double Bullet damage and is then cleared", () => {
    const cutter = item("cutter");
    let state = withHand(
      readyGame(["bullet", "blank"]),
      0,
      [cutter],
    );
    state = reduceGame(
      state,
      { type: "useItem", cardId: cutter.id },
      zeroRandom,
    );
    expect(state.doubleDamageFor).toBe(0);
    state = {
      ...state,
      selectedTarget: 1,
    };
    const result = reduceGame(
      state,
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(result.players[1].health).toBe(2);
    expect(result.doubleDamageFor).toBeNull();
  });

  it("is consumed by a Blank Round", () => {
    const cutter = item("cutter");
    let state = withHand(readyGame(["blank", "bullet"]), 0, [cutter]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: cutter.id },
      zeroRandom,
    );
    state = { ...state, selectedTarget: 0 };
    const result = reduceGame(
      state,
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(result.players[0].health).toBe(4);
    expect(result.doubleDamageFor).toBeNull();
  });

  it("cannot stack multiple effects", () => {
    const first = item("cutter", "first");
    const second = item("cutter", "second");
    let state = withHand(readyGame(), 0, [first, second]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: first.id },
      zeroRandom,
    );
    const attempted = reduceGame(
      state,
      { type: "useItem", cardId: second.id },
      zeroRandom,
    );
    expect(attempted).toBe(state);
    expect(attempted.players[0].items).toContainEqual(second);
  });

  it("survives Beer and a Beer-triggered reload until a trigger pull", () => {
    const cutter = item("cutter");
    const beer = item("beer");
    let state = withHand(readyGame(["blank"]), 0, [cutter, beer]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: cutter.id },
      zeroRandom,
    );
    state = reduceGame(
      state,
      { type: "useItem", cardId: beer.id },
      zeroRandom,
    );
    expect(state.phase).toBe("reloadAnnouncement");
    expect(state.doubleDamageFor).toBe(0);
  });
});

describe("Cigarettes", () => {
  it("cannot be used or consumed at maximum health", () => {
    const cigarettes = item("cigarettes");
    const state = withHand(readyGame(), 0, [cigarettes]);
    expect(canUseItem(state, cigarettes.id)).toBe(false);
    expect(
      reduceGame(
        state,
        { type: "useItem", cardId: cigarettes.id },
        zeroRandom,
      ),
    ).toBe(state);
  });

  it("restores one health without exceeding maximum", () => {
    const cigarettes = item("cigarettes");
    let state = withHand(readyGame(), 0, [cigarettes]);
    state = withHealth(state, 0, 3);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: cigarettes.id },
      zeroRandom,
    );
    expect(result.players[0].health).toBe(4);
    expect(result.players[0].items).toEqual([]);
    expect(result.stats.itemsUsed[0].cigarettes).toBe(1);
  });
});

describe("Handcuffs", () => {
  it("skips exactly the opponent's next turn without a privacy screen", () => {
    const cuffs = item("handcuffs");
    let state = withHand(
      readyGame(["blank", "blank", "bullet"]),
      0,
      [cuffs],
    );
    state = reduceGame(
      state,
      { type: "useItem", cardId: cuffs.id },
      zeroRandom,
    );
    expect(state.players[1].skipNextTurn).toBe(true);

    state = { ...state, selectedTarget: 1 };
    state = reduceGame(
      state,
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(state.activePlayer).toBe(0);
    expect(state.phase).toBe("playerTurn");
    expect(state.players[1].skipNextTurn).toBe(false);
    expect(
      state.publicLog.filter((event) => event.kind === "turnSkipped"),
    ).toHaveLength(1);

    state = { ...state, selectedTarget: 1 };
    state = reduceGame(
      state,
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(state.activePlayer).toBe(1);
    expect(state.phase).toBe("passDevice");
  });

  it("does not consume the skip on a retained self-Blank turn", () => {
    const cuffs = item("handcuffs");
    let state = withHand(readyGame(["blank", "bullet"]), 0, [cuffs]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: cuffs.id },
      zeroRandom,
    );
    state = { ...state, selectedTarget: 0 };
    state = reduceGame(
      state,
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(state.activePlayer).toBe(0);
    expect(state.players[1].skipNextTurn).toBe(true);
  });

  it("cannot stack on an opponent who is already cuffed", () => {
    const first = item("handcuffs", "first");
    const second = item("handcuffs", "second");
    let state = withHand(readyGame(), 0, [first, second]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: first.id },
      zeroRandom,
    );
    const attempted = reduceGame(
      state,
      { type: "useItem", cardId: second.id },
      zeroRandom,
    );
    expect(attempted).toBe(state);
    expect(attempted.players[0].items).toContainEqual(second);
  });
});

describe("Beer", () => {
  it("ejects exactly the top card publicly without damage or ending turn", () => {
    const beer = item("beer");
    const state = withHand(
      readyGame(["blank", "bullet", "blank"]),
      0,
      [beer],
    );
    const result = reduceGame(
      state,
      { type: "useItem", cardId: beer.id },
      zeroRandom,
    );
    expect(result.chamber).toEqual(["bullet", "blank"]);
    expect(result.chamberDiscard).toEqual(["blank"]);
    expect(result.players[0].health).toBe(4);
    expect(result.players[1].health).toBe(4);
    expect(result.activePlayer).toBe(0);
    expect(result.phase).toBe("playerTurn");
    expect(result.publicLog.at(-1)).toMatchObject({
      kind: "itemUsed",
      item: "beer",
    });
    expect(
      result.publicLog.some((event) => event.kind === "beerEjected"),
    ).toBe(false);
  });

  it("reloads and deals items after ejecting the final card", () => {
    const beer = item("beer");
    const state = withHand(readyGame(["bullet"]), 0, [beer]);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: beer.id },
      zeroRandom,
    );
    expect(result.phase).toBe("reloadAnnouncement");
    expect(result.activePlayer).toBe(0);
    expect(result.requiresPassAfterReload).toBe(false);
    expect(result.chamber.length).toBeGreaterThanOrEqual(2);
    expect(result.players[0].items).toHaveLength(2);
    expect(result.players[1].items).toHaveLength(
      state.players[1].items.length + 2,
    );
    expect(result.lastOutcome).toEqual({
      kind: "reload",
      counts: result.announcedChamber,
      drawnItemIds: [
        result.players[0].items.map((drawnItem) => drawnItem.id),
        result.players[1].items
          .slice(state.players[1].items.length)
          .map((drawnItem) => drawnItem.id),
      ],
    });
  });
});

describe("Expired Medicine", () => {
  it("deterministically heals two, capped at maximum", () => {
    const medicine = item("expiredMedicine");
    let state = withHand(readyGame(), 0, [medicine]);
    state = withHealth(state, 0, 2);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: medicine.id },
      () => 0.1,
    );
    expect(result.players[0].health).toBe(4);
    expect(result.lastOutcome).toMatchObject({
      kind: "medicine",
      result: "healed",
      amount: 2,
    });
  });

  it("can be consumed at max health on the healing outcome", () => {
    const medicine = item("expiredMedicine");
    const state = withHand(readyGame(), 0, [medicine]);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: medicine.id },
      zeroRandom,
    );
    expect(result.players[0].health).toBe(4);
    expect(result.players[0].items).toEqual([]);
    expect(result.lastOutcome).toMatchObject({ amount: 0 });
  });

  it("loses one health on the harmful outcome", () => {
    const medicine = item("expiredMedicine");
    const state = withHand(readyGame(), 0, [medicine]);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: medicine.id },
      () => 0.9,
    );
    expect(result.players[0].health).toBe(3);
    expect(result.lastOutcome).toMatchObject({
      kind: "medicine",
      result: "harmed",
      amount: 1,
    });
  });

  it("ends the match immediately if the harmful outcome reaches zero", () => {
    const medicine = item("expiredMedicine");
    let state = withHand(readyGame(), 0, [medicine]);
    state = withHealth(state, 0, 1);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: medicine.id },
      () => 0.9,
    );
    expect(result.players[0].health).toBe(0);
    expect(result.phase).toBe("gameOver");
    expect(result.winner).toBe(1);
  });
});

describe("Adrenaline", () => {
  it("cannot be used with no eligible opposing item and is not consumed", () => {
    const adrenaline = item("adrenaline", "mine");
    let state = withHand(readyGame(), 0, [adrenaline]);
    state = withHand(state, 1, [item("adrenaline", "theirs")]);
    expect(canUseItem(state, adrenaline.id)).toBe(false);
    const result = reduceGame(
      state,
      { type: "useItem", cardId: adrenaline.id },
      zeroRandom,
    );
    expect(result).toBe(state);
  });

  it("does not offer normally unusable stolen items", () => {
    const adrenaline = item("adrenaline");
    let state = withHand(readyGame(), 0, [adrenaline]);
    state = withHand(state, 1, [item("cigarettes")]);
    expect(getEligibleAdrenalineItems(state)).toEqual([]);
  });

  it("cannot select another Adrenaline and runs a stolen item immediately", () => {
    const adrenaline = item("adrenaline", "mine");
    const opposingAdrenaline = item("adrenaline", "theirs");
    const beer = item("beer", "theirs");
    let state = withHand(
      readyGame(["blank", "bullet"]),
      0,
      [adrenaline],
    );
    state = withHand(state, 1, [opposingAdrenaline, beer]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: adrenaline.id },
      zeroRandom,
    );
    expect(state.phase).toBe("adrenalineSelection");
    expect(state.pendingAdrenaline?.eligibleItemIds).toEqual([beer.id]);

    const rejected = reduceGame(
      state,
      { type: "stealItem", cardId: opposingAdrenaline.id },
      zeroRandom,
    );
    expect(rejected).toBe(state);

    const result = reduceGame(
      state,
      { type: "stealItem", cardId: beer.id },
      zeroRandom,
    );
    expect(result.phase).toBe("playerTurn");
    expect(result.chamber).toEqual(["bullet"]);
    expect(result.players[0].items).toEqual([]);
    expect(result.players[1].items).toEqual([opposingAdrenaline]);
    expect(result.itemDiscard).toEqual(
      expect.arrayContaining([adrenaline, beer]),
    );
    expect(result.stats.itemsUsed[0].adrenaline).toBe(1);
    expect(result.stats.itemsUsed[0].beer).toBe(1);
  });

  it("can cancel selection without consuming anything", () => {
    const adrenaline = item("adrenaline");
    const beer = item("beer");
    let state = withHand(readyGame(), 0, [adrenaline]);
    state = withHand(state, 1, [beer]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: adrenaline.id },
      zeroRandom,
    );
    const result = reduceGame(
      state,
      { type: "cancelAdrenaline" },
      zeroRandom,
    );
    expect(result.phase).toBe("playerTurn");
    expect(result.players[0].items).toContainEqual(adrenaline);
    expect(result.players[1].items).toContainEqual(beer);
  });

  it("uses injected randomness for stolen Expired Medicine", () => {
    const adrenaline = item("adrenaline");
    const medicine = item("expiredMedicine");
    let state = withHand(readyGame(), 0, [adrenaline]);
    state = withHand(state, 1, [medicine]);
    state = withHealth(state, 0, 3);
    state = reduceGame(
      state,
      { type: "useItem", cardId: adrenaline.id },
      zeroRandom,
    );
    const result = reduceGame(
      state,
      { type: "stealItem", cardId: medicine.id },
      sequenceRandom([0.9]),
    );
    expect(result.players[0].health).toBe(2);
  });
});
