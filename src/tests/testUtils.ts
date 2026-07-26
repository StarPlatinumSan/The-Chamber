import {
  countChamberCards,
  createMatch,
  reduceGame,
  type ChamberCard,
  type GameState,
  type ItemCard,
  type ItemType,
  type PlayerIndex,
  type RandomSource,
} from "../game";

export const zeroRandom: RandomSource = () => 0;

export function readyGame(
  chamber: ChamberCard[] = ["bullet", "blank"],
): GameState {
  let state = createMatch("Alex", "Sam", zeroRandom);
  state = reduceGame(state, { type: "acknowledgeReload" }, zeroRandom);
  state = reduceGame(state, { type: "revealTurn" }, zeroRandom);
  return {
    ...state,
    phase: "playerTurn",
    activePlayer: 0,
    passTo: null,
    requiresPassAfterReload: false,
    chamber: [...chamber],
    chamberDiscard: [],
    announcedChamber: countChamberCards(chamber),
    selectedTarget: null,
    doubleDamageFor: null,
    privateReveal: null,
    pendingAdrenaline: null,
    winner: null,
    lastOutcome: null,
  };
}

export function item(type: ItemType, suffix = "test"): ItemCard {
  return {
    id: `${type}-${suffix}`,
    type,
  };
}

export function withHand(
  state: GameState,
  player: PlayerIndex,
  cards: ItemCard[],
): GameState {
  return {
    ...state,
    players:
      player === 0
        ? [{ ...state.players[0], items: cards }, state.players[1]]
        : [state.players[0], { ...state.players[1], items: cards }],
  };
}

export function withHealth(
  state: GameState,
  player: PlayerIndex,
  health: number,
): GameState {
  return {
    ...state,
    players:
      player === 0
        ? [{ ...state.players[0], health }, state.players[1]]
        : [state.players[0], { ...state.players[1], health }],
  };
}

