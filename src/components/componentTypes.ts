import type { ReactNode } from "react";
import type {
  ChamberCard,
  ItemType,
  PlayerIndex,
} from "../game/gameTypes";

export type ChamberCardKind = ChamberCard;

export type ItemKind = ItemType;

export type CardArtworkKey = ChamberCard | ItemType | "cardBack";

export interface ItemCardView {
  readonly id: string;
  readonly type: ItemKind;
  readonly name?: string;
  readonly effect?: string;
  readonly description?: string;
  readonly assetSrc?: string;
}

export interface ChamberCardView {
  readonly id?: string;
  readonly type?: ChamberCardKind | string;
  readonly kind?: ChamberCardKind | string;
  readonly cardType?: ChamberCardKind | string;
}

export interface StatusView {
  readonly id?: string;
  readonly label: string;
  readonly description?: string;
  readonly count?: number;
  readonly tone?: "neutral" | "danger" | "warning" | "positive" | "private";
}

export interface PlayerPanelPlayer {
  readonly id: PlayerIndex | string;
  readonly name: string;
  readonly health?: number;
  readonly currentHealth?: number;
  readonly maxHealth?: number;
  readonly itemCount?: number;
  readonly items?: readonly unknown[];
  readonly statuses?: readonly StatusView[];
}

export interface PublicEventView {
  readonly id?: string | number;
  readonly message?: string;
  readonly text?: string;
  readonly timestamp?: string;
}

export type PublicEventEntry = string | PublicEventView;

export interface ModalAction {
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly className?: string;
}

export interface LabelledContent {
  readonly label: string;
  readonly value: ReactNode;
}
