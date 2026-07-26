import { describe, expect, it } from "vitest";
import { reduceGame } from "../game";
import { item, readyGame, withHand, zeroRandom } from "./testUtils";

describe("private information items", () => {
  it("Loupe privately reveals only the top card and consumes itself", () => {
    const loupe = item("loupe");
    const state = withHand(
      readyGame(["bullet", "blank", "blank"]),
      0,
      [loupe],
    );
    const logLength = state.publicLog.length;
    const result = reduceGame(
      state,
      { type: "useItem", cardId: loupe.id },
      zeroRandom,
    );

    expect(result.phase).toBe("privateReveal");
    expect(result.privateReveal).toEqual({
      viewer: 0,
      source: "loupe",
      card: "bullet",
    });
    expect(result.players[0].items).toEqual([]);
    expect(result.publicLog.slice(logLength)).toEqual([
      expect.objectContaining({
        kind: "itemUsed",
        item: "loupe",
      }),
    ]);
    expect(
      JSON.stringify(result.publicLog.slice(logLength)),
    ).not.toContain("bullet");
  });

  it("Burner Phone privately reveals only the bottom card", () => {
    const phone = item("burnerPhone");
    const state = withHand(
      readyGame(["bullet", "bullet", "blank"]),
      0,
      [phone],
    );
    const result = reduceGame(
      state,
      { type: "useItem", cardId: phone.id },
      zeroRandom,
    );
    expect(result.privateReveal).toEqual({
      viewer: 0,
      source: "burnerPhone",
      card: "blank",
    });
  });

  it("requires an explicit hide action and then erases the payload", () => {
    const loupe = item("loupe");
    let state = withHand(readyGame(), 0, [loupe]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: loupe.id },
      zeroRandom,
    );
    const hidden = reduceGame(
      state,
      { type: "hidePrivateReveal" },
      zeroRandom,
    );
    expect(hidden.phase).toBe("playerTurn");
    expect(hidden.privateReveal).toBeNull();
  });

  it("does not allow board actions behind a private reveal", () => {
    const loupe = item("loupe");
    let state = withHand(readyGame(), 0, [loupe]);
    state = reduceGame(
      state,
      { type: "useItem", cardId: loupe.id },
      zeroRandom,
    );
    expect(
      reduceGame(
        state,
        { type: "selectTarget", target: 1 },
        zeroRandom,
      ),
    ).toBe(state);
    expect(
      reduceGame(state, { type: "pullTrigger" }, zeroRandom),
    ).toBe(state);
  });
});

