export const CHAMBER_CARDS = ["bullet", "blank"] as const;

export type ChamberCard = (typeof CHAMBER_CARDS)[number];

export const ITEM_TYPES = [
  "loupe",
  "cigarettes",
  "beer",
  "cutter",
  "handcuffs",
  "burnerPhone",
  "expiredMedicine",
  "adrenaline",
] as const;

export type ItemType = (typeof ITEM_TYPES)[number];

export type PlayerIndex = 0 | 1;

export type GamePhase =
  | "title"
  | "setup"
  | "reloadAnnouncement"
  | "passDevice"
  | "playerTurn"
  | "privateReveal"
  | "adrenalineSelection"
  | "resolvingShot"
  | "gameOver";

export interface ChamberCounts {
  bullet: number;
  blank: number;
}

export interface ItemCard {
  id: string;
  type: ItemType;
}

export interface PlayerState {
  id: PlayerIndex;
  name: string;
  health: number;
  maxHealth: number;
  items: ItemCard[];
  skipNextTurn: boolean;
}

export type PlayerPair = [PlayerState, PlayerState];

export interface PrivateReveal {
  viewer: PlayerIndex;
  source: "loupe" | "burnerPhone";
  card: ChamberCard;
}

export interface PendingAdrenaline {
  player: PlayerIndex;
  adrenalineCardId: string;
  eligibleItemIds: string[];
}

export type LastOutcome =
  | {
      kind: "shot";
      actor: PlayerIndex;
      target: PlayerIndex;
      card: ChamberCard;
      damage: number;
      retainedTurn: boolean;
    }
  | {
      kind: "beer";
      player: PlayerIndex;
      card: ChamberCard;
    }
  | {
      kind: "medicine";
      player: PlayerIndex;
      result: "healed" | "harmed";
      amount: number;
    }
  | {
      kind: "reload";
      counts: ChamberCounts;
      drawnItemIds: [string[], string[]];
    };

/**
 * Public events deliberately have no generic text payload and no event capable
 * of representing a Loupe or Burner Phone result. Private round values belong
 * exclusively in `PrivateReveal`.
 */
export type PublicGameEvent =
  | {
      id: number;
      kind: "matchStarted";
      firstPlayer: PlayerIndex;
    }
  | {
      id: number;
      kind: "reload";
      counts: ChamberCounts;
    }
  | {
      id: number;
      kind: "turnStarted";
      player: PlayerIndex;
    }
  | {
      id: number;
      kind: "targetSelected";
      actor: PlayerIndex;
      target: PlayerIndex;
    }
  | {
      id: number;
      kind: "itemUsed";
      player: PlayerIndex;
      item: ItemType;
      stolen: boolean;
    }
  | {
      id: number;
      kind: "shotRevealed";
      actor: PlayerIndex;
      target: PlayerIndex;
      card: ChamberCard;
    }
  | {
      id: number;
      kind: "beerEjected";
      player: PlayerIndex;
      card: ChamberCard;
    }
  | {
      id: number;
      kind: "healthChanged";
      player: PlayerIndex;
      amount: number;
      direction: "gained" | "lost";
      source: "shot" | "cigarettes" | "expiredMedicine";
    }
  | {
      id: number;
      kind: "turnSkipped";
      player: PlayerIndex;
    }
  | {
      id: number;
      kind: "gameOver";
      winner: PlayerIndex;
      loser: PlayerIndex;
    };

export type ItemUseCounts = Record<ItemType, number>;

export interface MatchStats {
  turnsStarted: number;
  roundsRevealed: ChamberCounts;
  itemsUsed: [ItemUseCounts, ItemUseCounts];
}

export interface GameState {
  phase: GamePhase;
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
  privateReveal: PrivateReveal | null;
  pendingAdrenaline: PendingAdrenaline | null;
  passTo: PlayerIndex | null;
  requiresPassAfterReload: boolean;
  winner: PlayerIndex | null;
  stats: MatchStats;
  publicLog: PublicGameEvent[];
  nextEventId: number;
  lastOutcome: LastOutcome | null;
}

export type GameAction =
  | { type: "showSetup" }
  | { type: "showTitle" }
  | { type: "startMatch"; playerOneName?: string; playerTwoName?: string }
  | { type: "acknowledgeReload" }
  | { type: "revealTurn" }
  | { type: "selectTarget"; target: PlayerIndex }
  | { type: "useItem"; cardId: string }
  | { type: "hidePrivateReveal" }
  | { type: "cancelAdrenaline" }
  | { type: "stealItem"; cardId: string }
  | { type: "pullTrigger" }
  | { type: "clearLastOutcome" }
  | { type: "rematch" };

export type RandomSource = () => number;
