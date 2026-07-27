import type { ItemType } from "./gameTypes";

export interface ItemDrawSchedule {
  readonly roundsOneAndTwo: number;
  readonly roundThree: number;
  readonly roundFourAndLater: number;
}

export const CHAMBER_LIMITS = {
  minimumCards: 2,
  maximumCards: 8,
  minimumBullets: 1,
  minimumBlanks: 1,
  maximumCountDifference: 2,
} as const;

export interface GameConfig {
  readonly defaultPlayerNames: readonly [string, string];
  readonly maxPlayerNameLength: number;
  readonly maximumHealth: number;
  readonly chamberSize: {
    readonly minimum: number;
    readonly maximum: number;
  };
  readonly itemDrawsPerPlayer: ItemDrawSchedule;
  readonly handLimit: number;
  readonly itemQuantities: Readonly<Record<ItemType, number>>;
  readonly publicLogLimit: number;
  readonly privacyHoldMilliseconds: number;
}

export const GAME_CONFIG: GameConfig = {
  defaultPlayerNames: ["Player 1", "Player 2"],
  maxPlayerNameLength: 32,
  maximumHealth: 4,
  chamberSize: {
    minimum: CHAMBER_LIMITS.minimumCards,
    maximum: CHAMBER_LIMITS.maximumCards,
  },
  itemDrawsPerPlayer: {
    roundsOneAndTwo: 2,
    roundThree: 3,
    roundFourAndLater: 4,
  },
  handLimit: 8,
  itemQuantities: {
    loupe: 4,
    cigarettes: 4,
    beer: 4,
    cutter: 3,
    handcuffs: 3,
    burnerPhone: 2,
    expiredMedicine: 2,
    adrenaline: 2,
  },
  publicLogLimit: 60,
  privacyHoldMilliseconds: 1_000,
};

export const ITEM_DEFINITIONS = {
  loupe: {
    name: "Loupe",
    effect: "Look at the next card in the Chamber.",
    symbol: "⌕",
    assetPath: "/cards/loupe.png",
  },
  cigarettes: {
    name: "Cigarettes",
    effect: "Recover 1 health.",
    symbol: "✚",
    assetPath: "/cards/cigarettes.png",
  },
  beer: {
    name: "Beer",
    effect: "Eject and discard the next Chamber card.",
    symbol: "↷",
    assetPath: "/cards/beer.png",
  },
  cutter: {
    name: "Cutter",
    effect: "Your next trigger pull can deal 2 damage.",
    symbol: "✂",
    assetPath: "/cards/cutter.png",
  },
  handcuffs: {
    name: "Handcuffs",
    effect: "Your opponent skips their next turn.",
    symbol: "∞",
    assetPath: "/cards/handcuffs.png",
  },
  burnerPhone: {
    name: "Burner Phone",
    effect: "Reveal the last card in the Chamber.",
    symbol: "☎",
    assetPath: "/cards/burner-phone.png",
  },
  expiredMedicine: {
    name: "Expired Medicine",
    effect: "50% chance to gain 2 health or lose 1 health.",
    symbol: "⚕",
    assetPath: "/cards/expired-medicine.png",
  },
  adrenaline: {
    name: "Adrenaline",
    effect: "Steal an item from your opponent and use it immediately.",
    symbol: "⚡",
    assetPath: "/cards/adrenaline.png",
  },
} as const satisfies Record<
  ItemType,
  {
    readonly name: string;
    readonly effect: string;
    readonly symbol: string;
    readonly assetPath: string;
  }
>;

export const CHAMBER_CARD_DEFINITIONS = {
  bullet: {
    name: "Bullet",
    symbol: "●",
    assetPath: "/cards/bullet.png",
  },
  blank: {
    name: "Blank Round",
    symbol: "○",
    assetPath: "/cards/blank-round.png",
  },
} as const;

export const CARD_BACK_ASSET_PATH = "/cards/card-back.png";
