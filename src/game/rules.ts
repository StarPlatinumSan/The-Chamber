import { createChamber } from "./chamber";
import {
  GAME_CONFIG,
  ITEM_DEFINITIONS,
  type GameConfig,
} from "./gameConfig";
import type {
  ChamberCard,
  GameState,
  ItemCard,
  ItemType,
  ItemUseCounts,
  MatchStats,
  PlayerIndex,
  PlayerPair,
  PlayerState,
  PublicGameEvent,
  RandomSource,
} from "./gameTypes";
import { ITEM_TYPES } from "./gameTypes";
import { createItemDeck, drawItems } from "./itemDeck";
import { randomIntInclusive, secureRandom } from "./random";

type PublicEventInput = PublicGameEvent extends infer Event
  ? Event extends PublicGameEvent
    ? Omit<Event, "id">
    : never
  : never;

export function otherPlayer(player: PlayerIndex): PlayerIndex {
  return player === 0 ? 1 : 0;
}

export function createEmptyItemUseCounts(): ItemUseCounts {
  return Object.fromEntries(
    ITEM_TYPES.map((type) => [type, 0]),
  ) as ItemUseCounts;
}

export function createEmptyStats(): MatchStats {
  return {
    turnsStarted: 0,
    roundsRevealed: {
      bullet: 0,
      blank: 0,
    },
    itemsUsed: [createEmptyItemUseCounts(), createEmptyItemUseCounts()],
  };
}

function normalizePlayerName(
  value: string | undefined,
  fallback: string,
  config: GameConfig,
): string {
  const trimmed = value?.trim() ?? "";
  return (trimmed || fallback).slice(0, config.maxPlayerNameLength);
}

function createPlayer(
  id: PlayerIndex,
  name: string,
  config: GameConfig,
): PlayerState {
  return {
    id,
    name,
    health: config.maximumHealth,
    maxHealth: config.maximumHealth,
    items: [],
    skipNextTurn: false,
  };
}

export function createInitialGameState(
  phase: "title" | "setup" = "title",
  config: GameConfig = GAME_CONFIG,
): GameState {
  return {
    phase,
    players: [
      createPlayer(0, config.defaultPlayerNames[0], config),
      createPlayer(1, config.defaultPlayerNames[1], config),
    ],
    activePlayer: 0,
    chamber: [],
    chamberDiscard: [],
    announcedChamber: {
      bullet: 0,
      blank: 0,
    },
    roundNumber: 0,
    itemDeck: [],
    itemDiscard: [],
    selectedTarget: null,
    doubleDamageFor: null,
    privateReveal: null,
    pendingAdrenaline: null,
    passTo: null,
    requiresPassAfterReload: false,
    winner: null,
    stats: createEmptyStats(),
    publicLog: [],
    nextEventId: 1,
    lastOutcome: null,
  };
}

export const initialGameState = createInitialGameState();

function replacePlayer(
  players: PlayerPair,
  index: PlayerIndex,
  player: PlayerState,
): PlayerPair {
  return index === 0 ? [player, players[1]] : [players[0], player];
}

function updatePlayer(
  state: GameState,
  index: PlayerIndex,
  update: (player: PlayerState) => PlayerState,
): GameState {
  return {
    ...state,
    players: replacePlayer(
      state.players,
      index,
      update(state.players[index]),
    ),
  };
}

export function appendPublicEvent(
  state: GameState,
  event: PublicEventInput,
  config: GameConfig = GAME_CONFIG,
): GameState {
  const entry = {
    ...event,
    id: state.nextEventId,
  } as PublicGameEvent;
  const nextLog = [...state.publicLog, entry].slice(-config.publicLogLimit);

  return {
    ...state,
    publicLog: nextLog,
    nextEventId: state.nextEventId + 1,
  };
}

export function applyDamage(
  player: PlayerState,
  amount: number,
): PlayerState {
  const safeAmount = Math.max(0, Math.floor(amount));
  return {
    ...player,
    health: Math.max(0, player.health - safeAmount),
  };
}

export function applyHealing(
  player: PlayerState,
  amount: number,
): PlayerState {
  const safeAmount = Math.max(0, Math.floor(amount));
  return {
    ...player,
    health: Math.min(player.maxHealth, player.health + safeAmount),
  };
}

export function checkWinner(players: PlayerPair): PlayerIndex | null {
  if (players[0].health <= 0) {
    return 1;
  }
  if (players[1].health <= 0) {
    return 0;
  }
  return null;
}

function addTurnStartedEvent(
  state: GameState,
  player: PlayerIndex,
  config: GameConfig,
): GameState {
  return appendPublicEvent(
    {
      ...state,
      stats: {
        ...state.stats,
        turnsStarted: state.stats.turnsStarted + 1,
      },
    },
    {
      kind: "turnStarted",
      player,
    },
    config,
  );
}

function endGame(
  state: GameState,
  winner: PlayerIndex,
  config: GameConfig,
): GameState {
  const loser = otherPlayer(winner);
  return appendPublicEvent(
    {
      ...state,
      phase: "gameOver",
      winner,
      selectedTarget: null,
      privateReveal: null,
      pendingAdrenaline: null,
      passTo: null,
      requiresPassAfterReload: false,
      lastOutcome: state.lastOutcome,
    },
    {
      kind: "gameOver",
      winner,
      loser,
    },
    config,
  );
}

export function advanceTurn(
  state: GameState,
  config: GameConfig = GAME_CONFIG,
): GameState {
  const previous = state.activePlayer;
  const candidate = otherPlayer(previous);
  const candidateState = state.players[candidate];

  if (candidateState.skipNextTurn) {
    let next = updatePlayer(state, candidate, (player) => ({
      ...player,
      skipNextTurn: false,
    }));
    next = appendPublicEvent(
      next,
      {
        kind: "turnSkipped",
        player: candidate,
      },
      config,
    );
    next = {
      ...next,
      phase: "playerTurn",
      activePlayer: previous,
      selectedTarget: null,
      passTo: null,
      privateReveal: null,
      pendingAdrenaline: null,
    };
    return addTurnStartedEvent(next, previous, config);
  }

  const changed = {
    ...state,
    phase: "passDevice" as const,
    activePlayer: candidate,
    selectedTarget: null,
    passTo: candidate,
    privateReveal: null,
    pendingAdrenaline: null,
  };
  return addTurnStartedEvent(changed, candidate, config);
}

function dealReloadItems(
  state: GameState,
  requestedItemCount: number,
  rng: RandomSource,
  config: GameConfig,
): {
  state: GameState;
  drawnItemIds: [string[], string[]];
} {
  const firstDraw = drawItems(
    state.itemDeck,
    state.itemDiscard,
    requestedItemCount,
    state.players[0].items.length,
    rng,
    config,
  );
  const secondDraw = drawItems(
    firstDraw.drawPile,
    firstDraw.discardPile,
    requestedItemCount,
    state.players[1].items.length,
    rng,
    config,
  );

  return {
    state: {
      ...state,
      players: [
        {
          ...state.players[0],
          items: [...state.players[0].items, ...firstDraw.drawn],
        },
        {
          ...state.players[1],
          items: [...state.players[1].items, ...secondDraw.drawn],
        },
      ],
      itemDeck: secondDraw.drawPile,
      itemDiscard: secondDraw.discardPile,
    },
    drawnItemIds: [
      firstDraw.drawn.map((item) => item.id),
      secondDraw.drawn.map((item) => item.id),
    ],
  };
}

export function itemDrawCountForRound(
  roundNumber: number,
  config: GameConfig = GAME_CONFIG,
): number {
  if (!Number.isInteger(roundNumber) || roundNumber < 1) {
    throw new RangeError("roundNumber must be a positive integer.");
  }

  if (roundNumber <= 2) {
    return config.itemDrawsPerPlayer.roundsOneAndTwo;
  }
  if (roundNumber === 3) {
    return config.itemDrawsPerPlayer.roundThree;
  }
  return config.itemDrawsPerPlayer.roundFourAndLater;
}

export function reloadChamber(
  state: GameState,
  requiresPassAfterReload: boolean,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): GameState {
  const roundNumber = state.roundNumber + 1;
  const requestedItemCount = itemDrawCountForRound(roundNumber, config);
  const created = createChamber(rng, config);
  const itemDeal = dealReloadItems(
    state,
    requestedItemCount,
    rng,
    config,
  );
  let next = itemDeal.state;
  next = {
    ...next,
    phase: "reloadAnnouncement",
    chamber: created.cards,
    chamberDiscard: [],
    announcedChamber: created.counts,
    roundNumber,
    requiresPassAfterReload,
    passTo: null,
    privateReveal: null,
    pendingAdrenaline: null,
    lastOutcome: {
      kind: "reload",
      counts: created.counts,
      drawnItemIds: itemDeal.drawnItemIds,
    },
  };

  return appendPublicEvent(
    next,
    {
      kind: "reload",
      counts: created.counts,
    },
    config,
  );
}

export function createMatch(
  playerOneName?: string,
  playerTwoName?: string,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): GameState {
  const firstPlayer = randomIntInclusive(0, 1, rng) as PlayerIndex;
  const base = createInitialGameState("setup", config);
  let state: GameState = {
    ...base,
    players: [
      createPlayer(
        0,
        normalizePlayerName(
          playerOneName,
          config.defaultPlayerNames[0],
          config,
        ),
        config,
      ),
      createPlayer(
        1,
        normalizePlayerName(
          playerTwoName,
          config.defaultPlayerNames[1],
          config,
        ),
        config,
      ),
    ],
    activePlayer: firstPlayer,
    itemDeck: createItemDeck(rng, config),
    stats: {
      ...createEmptyStats(),
      turnsStarted: 1,
    },
  };
  state = appendPublicEvent(
    state,
    {
      kind: "matchStarted",
      firstPlayer,
    },
    config,
  );
  state = appendPublicEvent(
    state,
    {
      kind: "turnStarted",
      player: firstPlayer,
    },
    config,
  );
  return reloadChamber(state, true, rng, config);
}

function incrementRoundStat(
  stats: MatchStats,
  card: ChamberCard,
): MatchStats {
  return {
    ...stats,
    roundsRevealed: {
      ...stats.roundsRevealed,
      [card]: stats.roundsRevealed[card] + 1,
    },
  };
}

function incrementItemStat(
  stats: MatchStats,
  player: PlayerIndex,
  type: ItemType,
): MatchStats {
  const playerCounts = {
    ...stats.itemsUsed[player],
    [type]: stats.itemsUsed[player][type] + 1,
  };

  return {
    ...stats,
    itemsUsed:
      player === 0
        ? [playerCounts, stats.itemsUsed[1]]
        : [stats.itemsUsed[0], playerCounts],
  };
}

function recordItemUsed(
  state: GameState,
  player: PlayerIndex,
  type: ItemType,
  stolen: boolean,
  config: GameConfig,
): GameState {
  return appendPublicEvent(
    {
      ...state,
      stats: incrementItemStat(state.stats, player, type),
    },
    {
      kind: "itemUsed",
      player,
      item: type,
      stolen,
    },
    config,
  );
}

function removeItemFromHand(
  state: GameState,
  player: PlayerIndex,
  cardId: string,
): { state: GameState; card: ItemCard } | null {
  const card = state.players[player].items.find((item) => item.id === cardId);
  if (!card) {
    return null;
  }

  return {
    card,
    state: updatePlayer(state, player, (current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== cardId),
    })),
  };
}

function canUseItemType(
  state: GameState,
  type: ItemType,
  player: PlayerIndex,
): boolean {
  const opponent = otherPlayer(player);
  switch (type) {
    case "loupe":
    case "beer":
    case "burnerPhone":
      return state.chamber.length > 0;
    case "cigarettes":
      return state.players[player].health < state.players[player].maxHealth;
    case "cutter":
      return state.doubleDamageFor === null;
    case "handcuffs":
      return !state.players[opponent].skipNextTurn;
    case "expiredMedicine":
      return true;
    case "adrenaline":
      return getEligibleAdrenalineItems(state, player).length > 0;
  }
}

export function getEligibleAdrenalineItems(
  state: GameState,
  player: PlayerIndex = state.activePlayer,
): ItemCard[] {
  return state.players[otherPlayer(player)].items.filter(
    (item) =>
      item.type !== "adrenaline" && canUseItemType(state, item.type, player),
  );
}

export function canUseItem(state: GameState, cardId: string): boolean {
  if (state.phase !== "playerTurn") {
    return false;
  }

  const card = state.players[state.activePlayer].items.find(
    (item) => item.id === cardId,
  );
  return card
    ? canUseItemType(state, card.type, state.activePlayer)
    : false;
}

function recordHealthChange(
  state: GameState,
  player: PlayerIndex,
  direction: "gained" | "lost",
  amount: number,
  source: "shot" | "cigarettes" | "expiredMedicine",
  config: GameConfig,
): GameState {
  if (amount <= 0) {
    return state;
  }
  return appendPublicEvent(
    state,
    {
      kind: "healthChanged",
      player,
      amount,
      direction,
      source,
    },
    config,
  );
}

function consumeAndRecord(
  state: GameState,
  player: PlayerIndex,
  card: ItemCard,
  stolen: boolean,
  config: GameConfig,
): GameState {
  return recordItemUsed(
    {
      ...state,
      itemDiscard: [...state.itemDiscard, card],
    },
    player,
    card.type,
    stolen,
    config,
  );
}

function applyConsumedItem(
  state: GameState,
  player: PlayerIndex,
  card: ItemCard,
  stolen: boolean,
  rng: RandomSource,
  config: GameConfig,
): GameState {
  let next = consumeAndRecord(state, player, card, stolen, config);
  const opponent = otherPlayer(player);

  switch (card.type) {
    case "loupe": {
      const revealed = next.chamber[0];
      if (!revealed) {
        return next;
      }
      return {
        ...next,
        phase: "privateReveal",
        privateReveal: {
          viewer: player,
          source: "loupe",
          card: revealed,
        },
      };
    }
    case "cigarettes": {
      const before = next.players[player].health;
      next = updatePlayer(next, player, (current) => applyHealing(current, 1));
      const gained = next.players[player].health - before;
      return recordHealthChange(
        next,
        player,
        "gained",
        gained,
        "cigarettes",
        config,
      );
    }
    case "beer": {
      const ejected = next.chamber[0];
      if (!ejected) {
        return next;
      }
      next = {
        ...next,
        chamber: next.chamber.slice(1),
        chamberDiscard: [...next.chamberDiscard, ejected],
        stats: incrementRoundStat(next.stats, ejected),
        lastOutcome: {
          kind: "beer",
          player,
          card: ejected,
        },
      };
      return next.chamber.length === 0
        ? reloadChamber(next, false, rng, config)
        : next;
    }
    case "cutter":
      return {
        ...next,
        doubleDamageFor: player,
      };
    case "handcuffs":
      return updatePlayer(next, opponent, (current) => ({
        ...current,
        skipNextTurn: true,
      }));
    case "burnerPhone": {
      const revealed = next.chamber[next.chamber.length - 1];
      if (!revealed) {
        return next;
      }
      return {
        ...next,
        phase: "privateReveal",
        privateReveal: {
          viewer: player,
          source: "burnerPhone",
          card: revealed,
        },
      };
    }
    case "expiredMedicine": {
      if (rng() < 0.5) {
        const before = next.players[player].health;
        next = updatePlayer(next, player, (current) =>
          applyHealing(current, 2),
        );
        const gained = next.players[player].health - before;
        next = {
          ...next,
          lastOutcome: {
            kind: "medicine",
            player,
            result: "healed",
            amount: gained,
          },
        };
        return recordHealthChange(
          next,
          player,
          "gained",
          gained,
          "expiredMedicine",
          config,
        );
      }

      const before = next.players[player].health;
      next = updatePlayer(next, player, (current) => applyDamage(current, 1));
      const lost = before - next.players[player].health;
      next = {
        ...next,
        lastOutcome: {
          kind: "medicine",
          player,
          result: "harmed",
          amount: lost,
        },
      };
      next = recordHealthChange(
        next,
        player,
        "lost",
        lost,
        "expiredMedicine",
        config,
      );
      const winner = checkWinner(next.players);
      return winner === null ? next : endGame(next, winner, config);
    }
    case "adrenaline":
      return next;
  }
}

export function useItem(
  state: GameState,
  cardId: string,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): GameState {
  if (!canUseItem(state, cardId)) {
    return state;
  }

  const player = state.activePlayer;
  const card = state.players[player].items.find((item) => item.id === cardId);
  if (!card) {
    return state;
  }

  if (card.type === "adrenaline") {
    const eligibleItems = getEligibleAdrenalineItems(state, player);
    if (eligibleItems.length === 0) {
      return state;
    }
    return {
      ...state,
      phase: "adrenalineSelection",
      pendingAdrenaline: {
        player,
        adrenalineCardId: card.id,
        eligibleItemIds: eligibleItems.map((item) => item.id),
      },
    };
  }

  const removed = removeItemFromHand(state, player, cardId);
  return removed
    ? applyConsumedItem(
        removed.state,
        player,
        removed.card,
        false,
        rng,
        config,
      )
    : state;
}

export function stealAdrenalineItem(
  state: GameState,
  cardId: string,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): GameState {
  const pending = state.pendingAdrenaline;
  if (
    state.phase !== "adrenalineSelection" ||
    !pending ||
    pending.player !== state.activePlayer ||
    !pending.eligibleItemIds.includes(cardId)
  ) {
    return state;
  }

  const player = state.activePlayer;
  const opponent = otherPlayer(player);
  const stolenCard = state.players[opponent].items.find(
    (item) => item.id === cardId,
  );
  const adrenalineCard = state.players[player].items.find(
    (item) => item.id === pending.adrenalineCardId,
  );
  if (
    !stolenCard ||
    stolenCard.type === "adrenaline" ||
    !adrenalineCard ||
    adrenalineCard.type !== "adrenaline" ||
    !canUseItemType(state, stolenCard.type, player)
  ) {
    return state;
  }

  let next = updatePlayer(state, player, (current) => ({
    ...current,
    items: current.items.filter((item) => item.id !== adrenalineCard.id),
  }));
  next = updatePlayer(next, opponent, (current) => ({
    ...current,
    items: current.items.filter((item) => item.id !== stolenCard.id),
  }));
  next = {
    ...next,
    phase: "playerTurn",
    pendingAdrenaline: null,
  };
  next = consumeAndRecord(
    next,
    player,
    adrenalineCard,
    false,
    config,
  );

  return applyConsumedItem(
    next,
    player,
    stolenCard,
    true,
    rng,
    config,
  );
}

export function resolveShot(
  state: GameState,
  rng: RandomSource = secureRandom,
  config: GameConfig = GAME_CONFIG,
): GameState {
  if (
    state.phase !== "playerTurn" ||
    state.selectedTarget === null ||
    state.chamber.length === 0
  ) {
    return state;
  }

  const actor = state.activePlayer;
  const target = state.selectedTarget;
  const revealed = state.chamber[0];
  if (!revealed) {
    return state;
  }
  const cutterWasActive = state.doubleDamageFor === actor;
  const damage =
    revealed === "bullet" ? (cutterWasActive ? 2 : 1) : 0;

  let next: GameState = {
    ...state,
    chamber: state.chamber.slice(1),
    chamberDiscard: [...state.chamberDiscard, revealed],
    doubleDamageFor: cutterWasActive ? null : state.doubleDamageFor,
    stats: incrementRoundStat(state.stats, revealed),
    lastOutcome: {
      kind: "shot",
      actor,
      target,
      card: revealed,
      damage,
      retainedTurn: revealed === "blank" && target === actor,
    },
  };
  next = appendPublicEvent(
    next,
    {
      kind: "targetSelected",
      actor,
      target,
    },
    config,
  );

  if (damage > 0) {
    next = updatePlayer(next, target, (player) =>
      applyDamage(player, damage),
    );
    next = recordHealthChange(
      next,
      target,
      "lost",
      damage,
      "shot",
      config,
    );
    const winner = checkWinner(next.players);
    if (winner !== null) {
      return endGame(next, winner, config);
    }
  }

  if (revealed === "blank" && target === actor) {
    next = {
      ...next,
      phase: "playerTurn",
      activePlayer: actor,
      selectedTarget: null,
      passTo: null,
    };
    next = addTurnStartedEvent(next, actor, config);
  } else {
    next = advanceTurn(next, config);
  }

  if (next.chamber.length === 0) {
    return reloadChamber(
      next,
      next.activePlayer !== actor,
      rng,
      config,
    );
  }

  return next;
}

export function formatPublicEvent(
  event: PublicGameEvent,
  players: PlayerPair,
): string {
  const playerName = (index: PlayerIndex): string => players[index].name;

  switch (event.kind) {
    case "matchStarted":
      return `${playerName(event.firstPlayer)} was chosen to go first.`;
    case "reload":
      return `The Chamber was loaded with ${event.counts.bullet} ${
        event.counts.bullet === 1 ? "Bullet" : "Bullets"
      } and ${event.counts.blank} ${
        event.counts.blank === 1 ? "Blank Round" : "Blank Rounds"
      }.`;
    case "turnStarted":
      return `${playerName(event.player)}'s turn began.`;
    case "targetSelected":
      return event.actor === event.target
        ? `${playerName(event.actor)} targeted themselves.`
        : `${playerName(event.actor)} targeted ${playerName(event.target)}.`;
    case "itemUsed":
      return `${playerName(event.player)} used ${
        ITEM_DEFINITIONS[event.item].name
      }${event.stolen ? " after stealing it" : ""}.`;
    case "shotRevealed":
      return "A Chamber card was resolved.";
    case "beerEjected":
      return "A Chamber card was ejected.";
    case "healthChanged":
      return `${playerName(event.player)} ${
        event.direction === "gained" ? "gained" : "lost"
      } ${event.amount} health.`;
    case "turnSkipped":
      return `${playerName(event.player)}'s turn was skipped.`;
    case "gameOver":
      return `${playerName(event.winner)} won the match.`;
  }
}
