// Box worth: the counted rates against the committed TCGplayer card prices (lib/card-prices-data.ts). Server only (reads files).
import { readSet, readSets } from "../card-prices-data";
import { resolveBooster, type ResolvedBooster } from "./model";
import type { BoxKind, SetOdds } from "./types";

/** Booster packs in each kind (lib/packs.ts: the same for every set here; tests/box-ev.test.ts holds the two together). */
export const KIND_PACKS: Record<BoxKind, number> = { box: 36, bundle: 6 };

export interface ResolvedSet {
  /** When the card prices were read (sets.json generatedAt). */
  pricesAt: string;
  boxes: Partial<Record<BoxKind, ResolvedBooster>>;
}

export function resolveSetBoxes(odds: SetOdds): ResolvedSet | null {
  if (!readSet(odds.group).length) return null;
  return {
    pricesAt: readSets().generatedAt,
    boxes: Object.fromEntries(odds.kinds.map((k) => [k, resolveBooster(odds.slots, KIND_PACKS[k], odds.group, readSet)])),
  };
}
