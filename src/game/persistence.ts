import { countChamberCards } from "./chamber";
import {
  CHAMBER_LIMITS,
  GAME_CONFIG,
  type GameConfig,
} from "./gameConfig";
import {
  CHAMBER_CARDS,
  ITEM_TYPES,
  type ChamberCard,
  type ChamberCounts,
  type GamePhase,
  type GameState,
  type ItemCard,
  type ItemType,
  type ItemUseCounts,
  type MatchStats,
  type PlayerIndex,
  type PlayerPair,
  type PlayerState,
  type PublicGameEvent,
} from "./gameTypes";

export const MATCH_SAVE_VERSION = 1;
export const MATCH_STORAGE_KEY = "the-chamber.match.v1";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

type PersistedPhase =
  | "reloadAnnouncement"
  | "passDevice"
  | "playerTurn";

interface PersistedState {
  phase: PersistedPhase;
  players: PlayerPair;
  activePlayer: PlayerIndex;
  chamber: ChamberCard[];
  chamberDiscard: ChamberCard[];
  announcedChamber: ChamberCounts;
  roundNumber: number;
  itemDeck: ItemCard[];
  itemDiscard: ItemCard[];
  selectedTarget: PlayerIndex | null;
  doubleDamageFor: PlayerIndex | null;
  passTo: PlayerIndex | null;
  requiresPassAfterReload: boolean;
  stats: MatchStats;
  publicLog: PublicGameEvent[];
  nextEventId: number;
}

interface PersistedMatch {
  version: typeof MATCH_SAVE_VERSION;
  state: PersistedState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIntegerInRange(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= maximum
  );
}

function isPlayerIndex(value: unknown): value is PlayerIndex {
  return value === 0 || value === 1;
}

function isNullablePlayerIndex(
  value: unknown,
): value is PlayerIndex | null {
  return value === null || isPlayerIndex(value);
}

function isItemType(value: unknown): value is ItemType {
  return (
    typeof value === "string" &&
    (ITEM_TYPES as readonly string[]).includes(value)
  );
}

function isChamberCard(value: unknown): value is ChamberCard {
  return (
    typeof value === "string" &&
    (CHAMBER_CARDS as readonly string[]).includes(value)
  );
}

function parseItemCard(value: unknown): ItemCard | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    value.id.length > 100 ||
    !isItemType(value.type)
  ) {
    return null;
  }

  return {
    id: value.id,
    type: value.type,
  };
}

function parseItemArray(
  value: unknown,
  maximumLength = Number.MAX_SAFE_INTEGER,
): ItemCard[] | null {
  if (!Array.isArray(value) || value.length > maximumLength) {
    return null;
  }
  const parsed: ItemCard[] = [];
  for (const candidate of value) {
    const item = parseItemCard(candidate);
    if (!item) {
      return null;
    }
    parsed.push(item);
  }
  return parsed;
}

function parseChamberArray(value: unknown): ChamberCard[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const result: ChamberCard[] = [];
  for (const candidate of value) {
    if (!isChamberCard(candidate)) {
      return null;
    }
    result.push(candidate);
  }
  return result;
}

function parsePlayer(
  value: unknown,
  expectedId: PlayerIndex,
  config: GameConfig,
): PlayerState | null {
  if (
    !isRecord(value) ||
    value.id !== expectedId ||
    typeof value.name !== "string"
  ) {
    return null;
  }
  const name = value.name.trim();
  const items = parseItemArray(value.items, config.handLimit);
  if (
    name.length === 0 ||
    name.length > config.maxPlayerNameLength ||
    !isIntegerInRange(value.maxHealth, config.maximumHealth, config.maximumHealth) ||
    !isIntegerInRange(value.health, 1, config.maximumHealth) ||
    typeof value.skipNextTurn !== "boolean" ||
    !items
  ) {
    return null;
  }

  return {
    id: expectedId,
    name,
    health: value.health,
    maxHealth: value.maxHealth,
    items,
    skipNextTurn: value.skipNextTurn,
  };
}

function parsePlayers(
  value: unknown,
  config: GameConfig,
): PlayerPair | null {
  if (!Array.isArray(value) || value.length !== 2) {
    return null;
  }
  const first = parsePlayer(value[0], 0, config);
  const second = parsePlayer(value[1], 1, config);
  return first && second ? [first, second] : null;
}

function parseCounts(value: unknown): ChamberCounts | null {
  if (
    !isRecord(value) ||
    !isIntegerInRange(value.bullet, 0, 1_000_000) ||
    !isIntegerInRange(value.blank, 0, 1_000_000)
  ) {
    return null;
  }
  return {
    bullet: value.bullet,
    blank: value.blank,
  };
}

function parseItemUseCounts(value: unknown): ItemUseCounts | null {
  if (!isRecord(value)) {
    return null;
  }
  const parsed = {} as ItemUseCounts;
  for (const itemType of ITEM_TYPES) {
    const count = value[itemType];
    if (!isIntegerInRange(count, 0, 1_000_000_000)) {
      return null;
    }
    parsed[itemType] = count;
  }
  return parsed;
}

function parseStats(value: unknown): MatchStats | null {
  if (
    !isRecord(value) ||
    !isIntegerInRange(value.turnsStarted, 1, 1_000_000_000) ||
    !Array.isArray(value.itemsUsed) ||
    value.itemsUsed.length !== 2
  ) {
    return null;
  }
  const roundsRevealed = parseCounts(value.roundsRevealed);
  const firstItems = parseItemUseCounts(value.itemsUsed[0]);
  const secondItems = parseItemUseCounts(value.itemsUsed[1]);
  if (!roundsRevealed || !firstItems || !secondItems) {
    return null;
  }
  return {
    turnsStarted: value.turnsStarted,
    roundsRevealed,
    itemsUsed: [firstItems, secondItems],
  };
}

function parsePublicEvent(value: unknown): PublicGameEvent | null {
  if (
    !isRecord(value) ||
    !isIntegerInRange(value.id, 1, 1_000_000_000) ||
    typeof value.kind !== "string"
  ) {
    return null;
  }
  const id = value.id;

  switch (value.kind) {
    case "matchStarted":
      return isPlayerIndex(value.firstPlayer)
        ? { id, kind: "matchStarted", firstPlayer: value.firstPlayer }
        : null;
    case "reload": {
      const counts = parseCounts(value.counts);
      return counts ? { id, kind: "reload", counts } : null;
    }
    case "turnStarted":
      return isPlayerIndex(value.player)
        ? { id, kind: "turnStarted", player: value.player }
        : null;
    case "targetSelected":
      return isPlayerIndex(value.actor) && isPlayerIndex(value.target)
        ? {
            id,
            kind: "targetSelected",
            actor: value.actor,
            target: value.target,
          }
        : null;
    case "itemUsed":
      return isPlayerIndex(value.player) &&
        isItemType(value.item) &&
        typeof value.stolen === "boolean"
        ? {
            id,
            kind: "itemUsed",
            player: value.player,
            item: value.item,
            stolen: value.stolen,
          }
        : null;
    case "shotRevealed":
      return isPlayerIndex(value.actor) &&
        isPlayerIndex(value.target) &&
        isChamberCard(value.card)
        ? {
            id,
            kind: "shotRevealed",
            actor: value.actor,
            target: value.target,
            card: value.card,
          }
        : null;
    case "beerEjected":
      return isPlayerIndex(value.player) && isChamberCard(value.card)
        ? {
            id,
            kind: "beerEjected",
            player: value.player,
            card: value.card,
          }
        : null;
    case "healthChanged":
      return isPlayerIndex(value.player) &&
        isIntegerInRange(value.amount, 1, 1_000_000) &&
        (value.direction === "gained" || value.direction === "lost") &&
        (value.source === "shot" ||
          value.source === "cigarettes" ||
          value.source === "expiredMedicine")
        ? {
            id,
            kind: "healthChanged",
            player: value.player,
            amount: value.amount,
            direction: value.direction,
            source: value.source,
          }
        : null;
    case "turnSkipped":
      return isPlayerIndex(value.player)
        ? { id, kind: "turnSkipped", player: value.player }
        : null;
    case "gameOver":
      return isPlayerIndex(value.winner) &&
        isPlayerIndex(value.loser) &&
        value.winner !== value.loser
        ? {
            id,
            kind: "gameOver",
            winner: value.winner,
            loser: value.loser,
          }
        : null;
    default:
      return null;
  }
}

function parsePublicLog(
  value: unknown,
  config: GameConfig,
): PublicGameEvent[] | null {
  if (!Array.isArray(value) || value.length > config.publicLogLimit) {
    return null;
  }
  const events: PublicGameEvent[] = [];
  let previousId = 0;
  for (const candidate of value) {
    const event = parsePublicEvent(candidate);
    if (!event || event.id <= previousId) {
      return null;
    }
    previousId = event.id;
    events.push(event);
  }
  return events;
}

function parsePersistedPhase(value: unknown): PersistedPhase | null {
  return value === "reloadAnnouncement" ||
    value === "passDevice" ||
    value === "playerTurn"
    ? value
    : null;
}

function itemCollectionIsValid(
  state: Pick<
    PersistedState,
    "players" | "itemDeck" | "itemDiscard"
  >,
  config: GameConfig,
): boolean {
  const allItems = [
    ...state.players[0].items,
    ...state.players[1].items,
    ...state.itemDeck,
    ...state.itemDiscard,
  ];
  const ids = new Set<string>();
  const counts = Object.fromEntries(
    ITEM_TYPES.map((type) => [type, 0]),
  ) as Record<ItemType, number>;

  for (const item of allItems) {
    if (ids.has(item.id)) {
      return false;
    }
    ids.add(item.id);
    counts[item.type] += 1;
  }

  return ITEM_TYPES.every(
    (type) => counts[type] === config.itemQuantities[type],
  );
}

function chamberStateIsValid(
  state: Pick<
    PersistedState,
    "chamber" | "chamberDiscard" | "announcedChamber"
  >,
  config: GameConfig,
): boolean {
  const announcedTotal =
    state.announcedChamber.bullet + state.announcedChamber.blank;
  if (
    state.chamber.length === 0 ||
    announcedTotal < config.chamberSize.minimum ||
    announcedTotal > config.chamberSize.maximum ||
    state.announcedChamber.bullet < CHAMBER_LIMITS.minimumBullets ||
    state.announcedChamber.blank < CHAMBER_LIMITS.minimumBlanks ||
    Math.abs(
      state.announcedChamber.bullet - state.announcedChamber.blank,
    ) > CHAMBER_LIMITS.maximumCountDifference
  ) {
    return false;
  }
  const actual = countChamberCards([
    ...state.chamber,
    ...state.chamberDiscard,
  ]);
  return (
    actual.bullet === state.announcedChamber.bullet &&
    actual.blank === state.announcedChamber.blank
  );
}

function parsePersistedState(
  value: unknown,
  config: GameConfig,
): PersistedState | null {
  if (!isRecord(value)) {
    return null;
  }
  const phase = parsePersistedPhase(value.phase);
  const players = parsePlayers(value.players, config);
  const chamber = parseChamberArray(value.chamber);
  const chamberDiscard = parseChamberArray(value.chamberDiscard);
  const announcedChamber = parseCounts(value.announcedChamber);
  const itemDeck = parseItemArray(value.itemDeck);
  const itemDiscard = parseItemArray(value.itemDiscard);
  const stats = parseStats(value.stats);
  const publicLog = parsePublicLog(value.publicLog, config);
  const roundNumber =
    value.roundNumber === undefined && publicLog
      ? Math.max(
          1,
          publicLog.filter((event) => event.kind === "reload").length,
        )
      : value.roundNumber;

  if (
    !phase ||
    !players ||
    !isPlayerIndex(value.activePlayer) ||
    !chamber ||
    !chamberDiscard ||
    !announcedChamber ||
    !itemDeck ||
    !itemDiscard ||
    !isNullablePlayerIndex(value.selectedTarget) ||
    !isNullablePlayerIndex(value.doubleDamageFor) ||
    !isNullablePlayerIndex(value.passTo) ||
    typeof value.requiresPassAfterReload !== "boolean" ||
    !stats ||
    !publicLog ||
    !isIntegerInRange(roundNumber, 1, 1_000_000_000) ||
    !isIntegerInRange(value.nextEventId, 1, 1_000_000_000)
  ) {
    return null;
  }

  const activePlayer = value.activePlayer;
  const doubleDamageFor = value.doubleDamageFor;
  const passTo = value.passTo;
  const requiresPassAfterReload = value.requiresPassAfterReload;
  const latestEventId = publicLog.at(-1)?.id ?? 0;
  if (
    value.nextEventId <= latestEventId ||
    (doubleDamageFor !== null && doubleDamageFor !== activePlayer) ||
    (phase === "passDevice" &&
      (passTo !== activePlayer || requiresPassAfterReload)) ||
    (phase !== "passDevice" && passTo !== null) ||
    (phase !== "reloadAnnouncement" && requiresPassAfterReload)
  ) {
    return null;
  }

  const parsed: PersistedState = {
    phase,
    players,
    activePlayer,
    chamber,
    chamberDiscard,
    announcedChamber,
    roundNumber,
    itemDeck,
    itemDiscard,
    selectedTarget: value.selectedTarget,
    doubleDamageFor,
    passTo,
    requiresPassAfterReload,
    stats,
    publicLog,
    nextEventId: value.nextEventId,
  };

  return itemCollectionIsValid(parsed, config) &&
    chamberStateIsValid(parsed, config)
    ? parsed
    : null;
}

function stablePersistedPhase(phase: GamePhase): PersistedPhase | null {
  switch (phase) {
    case "reloadAnnouncement":
    case "passDevice":
    case "playerTurn":
      return phase;
    case "privateReveal":
    case "adrenalineSelection":
    case "resolvingShot":
      return "playerTurn";
    case "title":
    case "setup":
    case "gameOver":
      return null;
  }
}

export function serializeMatch(
  state: GameState,
  config: GameConfig = GAME_CONFIG,
): string | null {
  const phase = stablePersistedPhase(state.phase);
  if (!phase || state.winner !== null) {
    return null;
  }

  const normalizedPhase =
    phase === "passDevice" && state.passTo !== state.activePlayer
      ? "playerTurn"
      : phase;
  const persisted: PersistedMatch = {
    version: MATCH_SAVE_VERSION,
    state: {
      phase: normalizedPhase,
      players: state.players.map((player) => ({
        ...player,
        items: player.items.map((item) => ({ ...item })),
      })) as PlayerPair,
      activePlayer: state.activePlayer,
      chamber: [...state.chamber],
      chamberDiscard: [...state.chamberDiscard],
      announcedChamber: { ...state.announcedChamber },
      roundNumber: state.roundNumber,
      itemDeck: state.itemDeck.map((item) => ({ ...item })),
      itemDiscard: state.itemDiscard.map((item) => ({ ...item })),
      selectedTarget: state.selectedTarget,
      doubleDamageFor: state.doubleDamageFor,
      passTo:
        normalizedPhase === "passDevice" ? state.activePlayer : null,
      requiresPassAfterReload:
        normalizedPhase === "reloadAnnouncement"
          ? state.requiresPassAfterReload
          : false,
      stats: {
        turnsStarted: state.stats.turnsStarted,
        roundsRevealed: { ...state.stats.roundsRevealed },
        itemsUsed: [
          { ...state.stats.itemsUsed[0] },
          { ...state.stats.itemsUsed[1] },
        ],
      },
      publicLog: state.publicLog.map((event) => ({ ...event })),
      nextEventId: state.nextEventId,
    },
  };

  // Validate the in-memory shape too; corrupted state should never become a save.
  if (!parsePersistedState(persisted.state, config)) {
    return null;
  }

  try {
    return JSON.stringify(persisted);
  } catch {
    return null;
  }
}

export function restoreMatch(
  serialized: string,
  config: GameConfig = GAME_CONFIG,
): GameState | null {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(serialized);
  } catch {
    return null;
  }
  if (
    !isRecord(parsedJson) ||
    parsedJson.version !== MATCH_SAVE_VERSION
  ) {
    return null;
  }
  const parsed = parsePersistedState(parsedJson.state, config);
  if (!parsed) {
    return null;
  }

  const mustPass = parsed.phase === "playerTurn";
  const restoredReloadMustPass = parsed.phase === "reloadAnnouncement";
  return {
    ...parsed,
    phase: mustPass ? "passDevice" : parsed.phase,
    passTo: mustPass ? parsed.activePlayer : parsed.passTo,
    // A reload tally is public, but after a refresh we cannot know who is
    // holding the shared device. Always identity-gate the ensuing turn.
    requiresPassAfterReload:
      restoredReloadMustPass || parsed.requiresPassAfterReload,
    privateReveal: null,
    pendingAdrenaline: null,
    winner: null,
    lastOutcome: null,
  };
}

export const deserializeMatch = restoreMatch;

export function isValidSavedMatch(
  serialized: string,
  config: GameConfig = GAME_CONFIG,
): boolean {
  return restoreMatch(serialized, config) !== null;
}

export function saveMatch(
  storage: StorageLike,
  state: GameState,
  key = MATCH_STORAGE_KEY,
): boolean {
  const serialized = serializeMatch(state);
  try {
    if (serialized === null) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, serialized);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadMatch(
  storage: StorageLike,
  key = MATCH_STORAGE_KEY,
): GameState | null {
  try {
    const serialized = storage.getItem(key);
    return serialized === null ? null : restoreMatch(serialized);
  } catch {
    return null;
  }
}

export function hasSavedMatch(
  storage: StorageLike,
  key = MATCH_STORAGE_KEY,
): boolean {
  return loadMatch(storage, key) !== null;
}

export function deleteSavedMatch(
  storage: StorageLike,
  key = MATCH_STORAGE_KEY,
): boolean {
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
