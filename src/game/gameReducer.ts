import { GAME_CONFIG, type GameConfig } from "./gameConfig";
import type {
  GameAction,
  GameState,
  RandomSource,
} from "./gameTypes";
import { secureRandom } from "./random";
import {
  appendPublicEvent,
  createInitialGameState,
  createMatch,
  resolveShot,
  stealAdrenalineItem,
  useItem,
} from "./rules";

export function reduceGame(
  state: GameState,
  action: GameAction,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): GameState {
  switch (action.type) {
    case "showSetup":
      return state.phase === "title"
        ? createInitialGameState("setup", config)
        : state;
    case "showTitle":
      return createInitialGameState("title", config);
    case "startMatch":
      return createMatch(
        action.playerOneName,
        action.playerTwoName,
        rng,
        config,
      );
    case "acknowledgeReload":
      if (state.phase !== "reloadAnnouncement") {
        return state;
      }
      return state.requiresPassAfterReload
        ? {
            ...state,
            phase: "passDevice",
            passTo: state.activePlayer,
            requiresPassAfterReload: false,
            lastOutcome: null,
          }
        : {
            ...state,
            phase: "playerTurn",
            passTo: null,
            requiresPassAfterReload: false,
            lastOutcome: null,
          };
    case "revealTurn":
      return state.phase === "passDevice" &&
        state.passTo === state.activePlayer
        ? {
            ...state,
            phase: "playerTurn",
            passTo: null,
            privateReveal: null,
            pendingAdrenaline: null,
          }
        : state;
    case "selectTarget":
      if (state.phase !== "playerTurn") {
        return state;
      }
      return {
        ...state,
        selectedTarget: action.target,
      };
    case "useItem":
      return useItem(state, action.cardId, rng, config);
    case "hidePrivateReveal":
      return state.phase === "privateReveal" && state.privateReveal
        ? {
            ...state,
            phase: "playerTurn",
            privateReveal: null,
          }
        : state;
    case "cancelAdrenaline":
      return state.phase === "adrenalineSelection"
        ? {
            ...state,
            phase: "playerTurn",
            pendingAdrenaline: null,
          }
        : state;
    case "stealItem":
      return stealAdrenalineItem(
        state,
        action.cardId,
        rng,
        config,
      );
    case "pullTrigger":
      return resolveShot(state, rng, config);
    case "clearLastOutcome":
      return state.lastOutcome === null
        ? state
        : {
            ...state,
            lastOutcome: null,
          };
    case "rematch":
      return state.phase === "gameOver"
        ? createMatch(
            state.players[0].name,
            state.players[1].name,
            rng,
            config,
          )
        : state;
  }
}

export function createGameReducer(
  rng: RandomSource,
  config: GameConfig = GAME_CONFIG,
): (state: GameState, action: GameAction) => GameState {
  return (state, action) => reduceGame(state, action, rng, config);
}

export function gameReducer(
  state: GameState,
  action: GameAction,
): GameState {
  return reduceGame(state, action);
}

export const gameActions = {
  showSetup: (): GameAction => ({ type: "showSetup" }),
  showTitle: (): GameAction => ({ type: "showTitle" }),
  startMatch: (
    playerOneName?: string,
    playerTwoName?: string,
  ): GameAction => ({
    type: "startMatch",
    playerOneName,
    playerTwoName,
  }),
  acknowledgeReload: (): GameAction => ({
    type: "acknowledgeReload",
  }),
  revealTurn: (): GameAction => ({ type: "revealTurn" }),
  selectTarget: (target: 0 | 1): GameAction => ({
    type: "selectTarget",
    target,
  }),
  useItem: (cardId: string): GameAction => ({
    type: "useItem",
    cardId,
  }),
  hidePrivateReveal: (): GameAction => ({
    type: "hidePrivateReveal",
  }),
  cancelAdrenaline: (): GameAction => ({
    type: "cancelAdrenaline",
  }),
  stealItem: (cardId: string): GameAction => ({
    type: "stealItem",
    cardId,
  }),
  pullTrigger: (): GameAction => ({ type: "pullTrigger" }),
  clearLastOutcome: (): GameAction => ({
    type: "clearLastOutcome",
  }),
  rematch: (): GameAction => ({ type: "rematch" }),
} as const;

