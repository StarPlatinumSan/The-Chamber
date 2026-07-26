import { describe, expect, it } from "vitest";
import { reduceGame } from "../game";
import { readyGame, zeroRandom } from "./testUtils";

describe("shot resolution and turns", () => {
  it("requires a selected target", () => {
    const state = readyGame(["bullet", "blank"]);
    expect(
      reduceGame(state, { type: "pullTrigger" }, zeroRandom),
    ).toBe(state);
  });

  it("damages the opponent and passes control after a Bullet", () => {
    const initial = readyGame(["bullet", "blank"]);
    const selected = reduceGame(
      initial,
      { type: "selectTarget", target: 1 },
      zeroRandom,
    );
    const result = reduceGame(
      selected,
      { type: "pullTrigger" },
      zeroRandom,
    );

    expect(result.players[1].health).toBe(3);
    expect(result.players[0].health).toBe(4);
    expect(result.activePlayer).toBe(1);
    expect(result.phase).toBe("passDevice");
    expect(result.passTo).toBe(1);
    expect(result.chamberDiscard).toEqual(["bullet"]);
    expect(
      result.publicLog.some((event) => event.kind === "shotRevealed"),
    ).toBe(false);
  });

  it("damages the shooter when targeting themselves with a Bullet", () => {
    const initial = readyGame(["bullet", "blank"]);
    const selected = reduceGame(
      initial,
      { type: "selectTarget", target: 0 },
      zeroRandom,
    );
    const result = reduceGame(
      selected,
      { type: "pullTrigger" },
      zeroRandom,
    );

    expect(result.players[0].health).toBe(3);
    expect(result.activePlayer).toBe(1);
    expect(result.phase).toBe("passDevice");
  });

  it("keeps the same player with no privacy curtain after a self Blank", () => {
    const initial = readyGame(["blank", "bullet"]);
    const turnsBefore = initial.stats.turnsStarted;
    const selected = reduceGame(
      initial,
      { type: "selectTarget", target: 0 },
      zeroRandom,
    );
    const result = reduceGame(
      selected,
      { type: "pullTrigger" },
      zeroRandom,
    );

    expect(result.players[0].health).toBe(4);
    expect(result.activePlayer).toBe(0);
    expect(result.phase).toBe("playerTurn");
    expect(result.passTo).toBeNull();
    expect(result.selectedTarget).toBeNull();
    expect(result.stats.turnsStarted).toBe(turnsBefore + 1);
  });

  it("passes control after targeting the opponent with a Blank", () => {
    const initial = readyGame(["blank", "bullet"]);
    const selected = reduceGame(
      initial,
      { type: "selectTarget", target: 1 },
      zeroRandom,
    );
    const result = reduceGame(
      selected,
      { type: "pullTrigger" },
      zeroRandom,
    );

    expect(result.players[1].health).toBe(4);
    expect(result.activePlayer).toBe(1);
    expect(result.phase).toBe("passDevice");
  });

  it("ignores turn actions while the privacy curtain is active", () => {
    const initial = readyGame(["blank", "bullet"]);
    const passed = {
      ...initial,
      phase: "passDevice" as const,
      passTo: 0 as const,
    };
    expect(
      reduceGame(
        passed,
        { type: "selectTarget", target: 1 },
        zeroRandom,
      ),
    ).toBe(passed);
    expect(
      reduceGame(passed, { type: "pullTrigger" }, zeroRandom),
    ).toBe(passed);
  });

  it("ends immediately at zero health without reloading a final card", () => {
    let initial = readyGame(["bullet"]);
    initial = {
      ...initial,
      players: [
        initial.players[0],
        { ...initial.players[1], health: 1 },
      ],
      selectedTarget: 1,
    };
    const result = reduceGame(
      initial,
      { type: "pullTrigger" },
      zeroRandom,
    );

    expect(result.players[1].health).toBe(0);
    expect(result.phase).toBe("gameOver");
    expect(result.winner).toBe(0);
    expect(result.chamber).toEqual([]);
  });

  it("reloads after a nonfatal last shot and remembers whether a pass is needed", () => {
    const switched = reduceGame(
      { ...readyGame(["blank"]), selectedTarget: 1 },
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(switched.phase).toBe("reloadAnnouncement");
    expect(switched.activePlayer).toBe(1);
    expect(switched.requiresPassAfterReload).toBe(true);

    const retained = reduceGame(
      { ...readyGame(["blank"]), selectedTarget: 0 },
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(retained.phase).toBe("reloadAnnouncement");
    expect(retained.activePlayer).toBe(0);
    expect(retained.requiresPassAfterReload).toBe(false);
  });

  it("reloads for the same player when Handcuffs skip the recipient of a final shot", () => {
    const base = readyGame(["blank"]);
    const initial = {
      ...base,
      players: [
        base.players[0],
        {
          ...base.players[1],
          skipNextTurn: true,
        },
      ] satisfies typeof base.players,
      selectedTarget: 1 as const,
    };
    const result = reduceGame(
      initial,
      { type: "pullTrigger" },
      zeroRandom,
    );
    expect(result.phase).toBe("reloadAnnouncement");
    expect(result.activePlayer).toBe(0);
    expect(result.players[1].skipNextTurn).toBe(false);
    expect(result.requiresPassAfterReload).toBe(false);
  });

  it("routes reload acknowledgement through privacy only when needed", () => {
    const base = readyGame();
    const needsPass = {
      ...base,
      phase: "reloadAnnouncement" as const,
      requiresPassAfterReload: true,
    };
    expect(
      reduceGame(
        needsPass,
        { type: "acknowledgeReload" },
        zeroRandom,
      ).phase,
    ).toBe("passDevice");

    const samePlayer = {
      ...needsPass,
      requiresPassAfterReload: false,
    };
    expect(
      reduceGame(
        samePlayer,
        { type: "acknowledgeReload" },
        zeroRandom,
      ).phase,
    ).toBe("playerTurn");
  });
});
