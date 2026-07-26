import type {
  CardArtworkKey,
  ChamberCardKind,
  ItemKind,
} from "./componentTypes";
import {
  CARD_BACK_ASSET_PATH,
  CHAMBER_CARD_DEFINITIONS,
  ITEM_DEFINITIONS,
} from "../game/gameConfig";

export interface CardPresentation {
  readonly name: string;
  readonly effect: string;
  readonly mark: string;
  readonly assetSrc: string;
}

export const CARD_ASSETS: Readonly<Record<CardArtworkKey, string>> = {
  bullet: CHAMBER_CARD_DEFINITIONS.bullet.assetPath,
  blank: CHAMBER_CARD_DEFINITIONS.blank.assetPath,
  loupe: ITEM_DEFINITIONS.loupe.assetPath,
  cigarettes: ITEM_DEFINITIONS.cigarettes.assetPath,
  beer: ITEM_DEFINITIONS.beer.assetPath,
  cutter: ITEM_DEFINITIONS.cutter.assetPath,
  handcuffs: ITEM_DEFINITIONS.handcuffs.assetPath,
  burnerPhone: ITEM_DEFINITIONS.burnerPhone.assetPath,
  expiredMedicine: ITEM_DEFINITIONS.expiredMedicine.assetPath,
  adrenaline: ITEM_DEFINITIONS.adrenaline.assetPath,
  cardBack: CARD_BACK_ASSET_PATH,
};

export const CARD_ASSET_MAP = CARD_ASSETS;

export const CARD_CATALOG: Readonly<Record<CardArtworkKey, CardPresentation>> = {
  bullet: {
    name: CHAMBER_CARD_DEFINITIONS.bullet.name,
    effect: "Deals damage to the selected target.",
    mark: "LIVE",
    assetSrc: CARD_ASSETS.bullet,
  },
  blank: {
    name: CHAMBER_CARD_DEFINITIONS.blank.name,
    effect: "Deals no damage.",
    mark: "BLANK",
    assetSrc: CARD_ASSETS.blank,
  },
  loupe: {
    name: ITEM_DEFINITIONS.loupe.name,
    effect: ITEM_DEFINITIONS.loupe.effect,
    mark: "LOOK",
    assetSrc: CARD_ASSETS.loupe,
  },
  cigarettes: {
    name: ITEM_DEFINITIONS.cigarettes.name,
    effect: ITEM_DEFINITIONS.cigarettes.effect,
    mark: "+1",
    assetSrc: CARD_ASSETS.cigarettes,
  },
  beer: {
    name: ITEM_DEFINITIONS.beer.name,
    effect: ITEM_DEFINITIONS.beer.effect,
    mark: "EJECT",
    assetSrc: CARD_ASSETS.beer,
  },
  cutter: {
    name: ITEM_DEFINITIONS.cutter.name,
    effect: ITEM_DEFINITIONS.cutter.effect,
    mark: "×2",
    assetSrc: CARD_ASSETS.cutter,
  },
  handcuffs: {
    name: ITEM_DEFINITIONS.handcuffs.name,
    effect: ITEM_DEFINITIONS.handcuffs.effect,
    mark: "SKIP",
    assetSrc: CARD_ASSETS.handcuffs,
  },
  burnerPhone: {
    name: ITEM_DEFINITIONS.burnerPhone.name,
    effect: ITEM_DEFINITIONS.burnerPhone.effect,
    mark: "LAST",
    assetSrc: CARD_ASSETS.burnerPhone,
  },
  expiredMedicine: {
    name: ITEM_DEFINITIONS.expiredMedicine.name,
    effect: ITEM_DEFINITIONS.expiredMedicine.effect,
    mark: "50 / 50",
    assetSrc: CARD_ASSETS.expiredMedicine,
  },
  adrenaline: {
    name: ITEM_DEFINITIONS.adrenaline.name,
    effect: ITEM_DEFINITIONS.adrenaline.effect,
    mark: "STEAL",
    assetSrc: CARD_ASSETS.adrenaline,
  },
  cardBack: {
    name: "Face-down card",
    effect: "This card's identity is hidden.",
    mark: "THE CHAMBER",
    assetSrc: CARD_ASSETS.cardBack,
  },
};

const CARD_ALIASES: Readonly<Record<string, CardArtworkKey>> = {
  bullet: "bullet",
  live: "bullet",
  liveround: "bullet",
  blank: "blank",
  blankround: "blank",
  loupe: "loupe",
  magnifyingglass: "loupe",
  cigarettes: "cigarettes",
  cigarette: "cigarettes",
  beer: "beer",
  cutter: "cutter",
  handsaw: "cutter",
  handcuffs: "handcuffs",
  handcuff: "handcuffs",
  burnerphone: "burnerPhone",
  phone: "burnerPhone",
  expiredmedicine: "expiredMedicine",
  medicine: "expiredMedicine",
  adrenaline: "adrenaline",
  cardback: "cardBack",
  hidden: "cardBack",
  facedown: "cardBack",
};

export function normalizeCardKey(value: string): CardArtworkKey | undefined {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  return CARD_ALIASES[normalized];
}

export function isItemKind(value: string): value is ItemKind {
  const normalized = normalizeCardKey(value);
  return normalized !== undefined
    && normalized !== "bullet"
    && normalized !== "blank"
    && normalized !== "cardBack";
}

export function isChamberCardKind(value: string): value is ChamberCardKind {
  const normalized = normalizeCardKey(value);
  return normalized === "bullet" || normalized === "blank";
}

export function getCardPresentation(
  kind: string,
  overrides: Partial<Pick<CardPresentation, "name" | "effect" | "assetSrc">> = {},
): CardPresentation {
  const key = normalizeCardKey(kind);
  const base = key === undefined
    ? {
        name: "Game card",
        effect: "Card information is unavailable.",
        mark: "CARD",
        assetSrc: "",
      }
    : CARD_CATALOG[key];

  return {
    ...base,
    ...overrides,
  };
}
