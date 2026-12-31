// The pack opener's data (box-worth page, /api/opener): one booster of a set whose pull rates have been counted (content/box-odds.ts),
// its real cards and TCGplayer's US$ market prices, from the same resolved rates as the page's own sums (model.ts). Server only.
import { BOX_ODDS_BY_CODE } from "@/content/box-odds";
import { SET_BY_CODE } from "../sets";
import { resolveSetBoxes } from "./load";
import type { PackData } from "./rip";

export function packData(setCode: string | null | undefined): PackData | null {
  const odds = setCode ? BOX_ODDS_BY_CODE.get(setCode) : undefined;
  const set = setCode ? SET_BY_CODE.get(setCode) : undefined;
  // A box and a bundle hold the same packs.
  const b = odds && set ? Object.values(resolveSetBoxes(odds)?.boxes ?? {})[0] : undefined;
  if (!b || !set) return null;
  const at = new Map<string, number>();
  const cards: PackData["cards"] = [];
  const slots = b.slots.map((s) => ({
    label: s.label,
    count: s.count,
    // As the average counts them: an unpriced card is left out of its line, a rarity nobody has counted is left out of the slot.
    outcomes: s.outcomes
      .map((o) => ({
        label: o.label,
        p: o.p,
        cards: o.cards.filter((c): c is typeof c & { v: number } => c.v != null).map((c): [number, number] => {
          const path = `${c.g}/${c.s}`;
          let i = at.get(path);
          if (i == null) {
            at.set(path, (i = cards.length));
            cards.push([c.id, c.n, path]);
          }
          return [i, c.v];
        }),
      }))
      .filter((o) => o.p > 0 && o.cards.length > 0),
  }));
  return cards.length ? { setName: set.name, cards, slots } : null;
}
