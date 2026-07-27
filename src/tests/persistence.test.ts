import { describe, expect, it } from "vitest";
import {
  MATCH_STORAGE_KEY,
  createMatch,
  deleteSavedMatch,
  hasSavedMatch,
  loadMatch,
  reduceGame,
  restoreMatch,
  saveMatch,
  serializeMatch,
  type StorageLike,
} from "../game";
import { zeroRandom } from "./testUtils";

function validTurnState() {
  let state = createMatch("Alex", "Sam", zeroRandom);
  state = reduceGame(
    state,
    { type: "acknowledgeReload" },
    zeroRandom,
  );
  return reduceGame(state, { type: "revealTurn" }, zeroRandom);
}

function validPayload(): {
  serialized: string;
  payload: {
    version: number;
    state: Record<string, any>;
  };
} {
  const serialized = serializeMatch(validTurnState());
  if (!serialized) {
    throw new Error("Expected the fixture to serialize.");
  }
  return {
    serialized,
    payload: JSON.parse(serialized) as {
      version: number;
      state: Record<string, any>;
    },
  };
}

class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe("match persistence", () => {
  it("round-trips a valid unfinished match and forces a privacy curtain", () => {
    const initial = validTurnState();
    const serialized = serializeMatch(initial);
    expect(serialized).not.toBeNull();
    const restored = restoreMatch(serialized ?? "");

    expect(restored).not.toBeNull();
    expect(restored?.phase).toBe("passDevice");
    expect(restored?.passTo).toBe(initial.activePlayer);
    expect(restored?.players).toEqual(initial.players);
    expect(restored?.chamber).toEqual(initial.chamber);
    expect(restored?.roundNumber).toBe(initial.roundNumber);
    expect(restored?.privateReveal).toBeNull();
    expect(restored?.pendingAdrenaline).toBeNull();
  });

  it("does not serialize private or transient modal payloads", () => {
    const initial = validTurnState();
    const privateState = {
      ...initial,
      phase: "privateReveal" as const,
      privateReveal: {
        viewer: initial.activePlayer,
        source: "loupe" as const,
        card: "bullet" as const,
      },
      lastOutcome: {
        kind: "beer" as const,
        player: initial.activePlayer,
        card: "blank" as const,
      },
    };
    const serialized = serializeMatch(privateState);
    expect(serialized).not.toBeNull();
    expect(serialized).not.toContain("privateReveal");
    expect(serialized).not.toContain("pendingAdrenaline");
    expect(serialized).not.toContain("lastOutcome");

    const parsed = JSON.parse(serialized ?? "{}") as {
      state: Record<string, unknown>;
    };
    expect(parsed.state).not.toHaveProperty("privateReveal");
    expect(restoreMatch(serialized ?? "")?.phase).toBe("passDevice");
  });

  it("preserves a reload announcement without exposing either hand", () => {
    const initial = createMatch("Alex", "Sam", zeroRandom);
    const serialized = serializeMatch(initial);
    const restored = restoreMatch(serialized ?? "");
    expect(restored?.phase).toBe("reloadAnnouncement");
    expect(restored?.requiresPassAfterReload).toBe(true);
    expect(restored?.announcedChamber).toEqual(
      initial.announcedChamber,
    );
  });

  it("forces an identity hold after restoring a same-player reload", () => {
    const initial = {
      ...createMatch("Alex", "Sam", zeroRandom),
      requiresPassAfterReload: false,
    };
    const serialized = serializeMatch(initial);
    const restored = restoreMatch(serialized ?? "");

    expect(restored?.phase).toBe("reloadAnnouncement");
    expect(restored?.requiresPassAfterReload).toBe(true);
  });

  it("rejects malformed JSON and wrong versions", () => {
    expect(restoreMatch("{not json")).toBeNull();
    const { payload } = validPayload();
    payload.version = 999;
    expect(restoreMatch(JSON.stringify(payload))).toBeNull();
  });

  it("restores older saves that do not contain a round number", () => {
    const { payload } = validPayload();
    delete payload.state.roundNumber;
    const expectedRoundNumber = payload.state.publicLog.filter(
      (event: { kind?: string }) => event.kind === "reload",
    ).length;

    expect(
      restoreMatch(JSON.stringify(payload))?.roundNumber,
    ).toBe(Math.max(1, expectedRoundNumber));
  });

  it.each([
    ["dead unfinished player", (state: Record<string, any>) => {
      state.players[0].health = 0;
    }],
    ["invalid phase", (state: Record<string, any>) => {
      state.phase = "privateReveal";
    }],
    ["invalid round number", (state: Record<string, any>) => {
      state.roundNumber = 0;
    }],
    ["invalid chamber card", (state: Record<string, any>) => {
      state.chamber[0] = "liveRound";
    }],
    ["mismatched chamber totals", (state: Record<string, any>) => {
      state.announcedChamber.bullet += 1;
    }],
    ["unbalanced chamber composition", (state: Record<string, any>) => {
      state.chamber = [
        "bullet",
        "bullet",
        "bullet",
        "bullet",
        "bullet",
        "blank",
      ];
      state.chamberDiscard = [];
      state.announcedChamber = {
        bullet: 5,
        blank: 1,
      };
    }],
    ["duplicate item ID", (state: Record<string, any>) => {
      state.itemDeck[0].id = state.players[0].items[0].id;
    }],
    ["invalid item type", (state: Record<string, any>) => {
      state.itemDeck[0].type = "mystery";
    }],
    ["private log event", (state: Record<string, any>) => {
      state.publicLog.push({
        id: state.nextEventId,
        kind: "privateReveal",
        card: "bullet",
      });
      state.nextEventId += 1;
    }],
  ])("rejects a save with %s", (_label, mutate) => {
    const { payload } = validPayload();
    mutate(payload.state);
    expect(restoreMatch(JSON.stringify(payload))).toBeNull();
  });

  it("rejects a hand over the configured limit even if items are conserved", () => {
    const { payload } = validPayload();
    const moved = payload.state.itemDeck.splice(0, 7);
    payload.state.players[0].items.push(...moved);
    expect(payload.state.players[0].items).toHaveLength(9);
    expect(restoreMatch(JSON.stringify(payload))).toBeNull();
  });

  it("never serializes title, setup, or completed matches", () => {
    let state = validTurnState();
    state = {
      ...state,
      phase: "gameOver",
      winner: 0,
    };
    expect(serializeMatch(state)).toBeNull();
  });

  it("saves, detects, loads, and deletes through a storage adapter", () => {
    const storage = new MemoryStorage();
    const initial = validTurnState();

    expect(saveMatch(storage, initial)).toBe(true);
    expect(storage.data.has(MATCH_STORAGE_KEY)).toBe(true);
    expect(hasSavedMatch(storage)).toBe(true);
    expect(loadMatch(storage)?.phase).toBe("passDevice");
    expect(deleteSavedMatch(storage)).toBe(true);
    expect(hasSavedMatch(storage)).toBe(false);
  });

  it("safely handles storage exceptions", () => {
    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };

    expect(loadMatch(throwingStorage)).toBeNull();
    expect(hasSavedMatch(throwingStorage)).toBe(false);
    expect(saveMatch(throwingStorage, validTurnState())).toBe(false);
    expect(deleteSavedMatch(throwingStorage)).toBe(false);
  });
});
