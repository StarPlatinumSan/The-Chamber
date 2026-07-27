import { describe, expect, it } from "vitest";
import {
  GAME_CONFIG,
  createInitialGameState,
  createMatch,
  reduceGame,
} from "../game";
import { zeroRandom } from "./testUtils";

describe("match lifecycle", () => {
  it("creates a complete local match with safe names and a random first player", () => {
    const state = createMatch("  Alex  ", "   ", zeroRandom);
    expect(state.phase).toBe("reloadAnnouncement");
    expect(state.players[0].name).toBe("Alex");
    expect(state.players[1].name).toBe("Player 2");
    expect(state.players[0].health).toBe(GAME_CONFIG.maximumHealth);
    expect(state.players[1].health).toBe(GAME_CONFIG.maximumHealth);
    expect(state.players[0].items).toHaveLength(2);
    expect(state.players[1].items).toHaveLength(2);
    expect(state.roundNumber).toBe(1);
    expect(state.activePlayer).toBe(0);
    expect(state.stats.turnsStarted).toBe(1);
  });

  it("supports the title-to-setup transition", () => {
    const title = createInitialGameState();
    const setup = reduceGame(title, { type: "showSetup" }, zeroRandom);
    expect(setup.phase).toBe("setup");
  });

  it("rematches with the same names but entirely fresh match state", () => {
    let finished = createMatch("Alex", "Sam", zeroRandom);
    finished = {
      ...finished,
      phase: "gameOver",
      winner: 0,
      players: [
        { ...finished.players[0], health: 2 },
        { ...finished.players[1], health: 0 },
      ],
      stats: {
        ...finished.stats,
        turnsStarted: 99,
      },
    };
    const rematch = reduceGame(
      finished,
      { type: "rematch" },
      zeroRandom,
    );
    expect(rematch.players.map((player) => player.name)).toEqual([
      "Alex",
      "Sam",
    ]);
    expect(rematch.players.map((player) => player.health)).toEqual([
      4, 4,
    ]);
    expect(rematch.winner).toBeNull();
    expect(rematch.stats.turnsStarted).toBe(1);
    expect(rematch.roundNumber).toBe(1);
    expect(rematch.phase).toBe("reloadAnnouncement");
  });

  it("selects either player with the injected RNG", () => {
    expect(createMatch("A", "B", () => 0).activePlayer).toBe(0);
    expect(createMatch("A", "B", () => 0.999).activePlayer).toBe(1);
  });

  it("can play a complete same-device match through every privacy and reload gate", () => {
    let state = createMatch("Alex", "Sam", zeroRandom);
    let safety = 0;

    while (state.phase !== "gameOver" && safety < 100) {
      safety += 1;
      if (state.phase === "reloadAnnouncement") {
        state = reduceGame(
          state,
          { type: "acknowledgeReload" },
          zeroRandom,
        );
      } else if (state.phase === "passDevice") {
        expect(state.passTo).toBe(state.activePlayer);
        state = reduceGame(
          state,
          { type: "revealTurn" },
          zeroRandom,
        );
      } else if (state.phase === "playerTurn") {
        const opponent = state.activePlayer === 0 ? 1 : 0;
        state = reduceGame(
          state,
          { type: "selectTarget", target: opponent },
          zeroRandom,
        );
        state = reduceGame(
          state,
          { type: "pullTrigger" },
          zeroRandom,
        );
      } else {
        throw new Error(`Unexpected simulation phase: ${state.phase}`);
      }
    }

    expect(safety).toBeLessThan(100);
    expect(state.phase).toBe("gameOver");
    expect(state.winner).not.toBeNull();
    expect(state.players.some((player) => player.health === 0)).toBe(true);
  });
});
