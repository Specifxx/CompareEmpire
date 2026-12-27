// Box worth: everything the set page and the ranking need, for one region. Server only.
import { BOX_ODDS, BOX_ODDS_BY_CODE } from "@/content/box-odds";
import { cardOpen } from "../compact";
import { productsBySet, type ProductCardData } from "../data";
import { money } from "../format";
import type { RegionInfo } from "../regions";
import { SET_BY_CODE, SETS, type PokemonSet } from "../sets";
import { resolveSetBoxes } from "./load";
import { boxEv, notCounted } from "./model";
import { KIND_LABEL, type BoxView } from "./shared";
import type { BoxKind, SetOdds } from "./types";
import { boxView } from "./view";

/** The floor the page opens on (and the ranking uses): cards under US$1 count as nothing. */
export const RANK_FLOOR = 100;

/** The cheapest buyable one of a kind, in one market. */
export function cheapestBox(products: readonly ProductCardData[], kind: BoxKind): ProductCardData | null {
  let best: ProductCardData | null = null;
  for (const p of products) {
    if (p.productType !== KIND_LABEL[kind] || !cardOpen(p) || !p.lowestPriceCents) continue;
    if (!best || p.lowestPriceCents < (best.lowestPriceCents ?? Infinity)) best = p;
  }
  return best;
}

export interface BoxValuePage {
  set: PokemonSet;
  odds: SetOdds;
  pricesAt: string;
  boxes: BoxView[];
  prices: Partial<Record<BoxKind, { us: { cents: number; href: string; stores: number } | null; local: { text: string; href: string; place: string } | null }>>;
  /** Average value at the default floor, per kind (US cents): the metadata's numbers. */
  ev: Partial<Record<BoxKind, number>>;
  /** Rarities nobody has published a rate for: counted at zero. */
  missing: string[];
}

export async function boxValuePage(r: RegionInfo, setSlug: string): Promise<BoxValuePage | null> {
  const set = SETS.find((s) => s.slug === setSlug);
  const odds = set ? BOX_ODDS_BY_CODE.get(set.code) : undefined;
  const resolved = odds ? resolveSetBoxes(odds) : null;
  if (!set || !odds || !resolved) return null;
  const [us, local] = await Promise.all([productsBySet("US", set.code), r.market === "US" ? null : productsBySet(r.market, set.code)]);
  const page: BoxValuePage = { set, odds, pricesAt: resolved.pricesAt, boxes: [], prices: {}, ev: {}, missing: [] };
  for (const kind of odds.kinds) {
    const b = resolved.boxes[kind]!;
    page.boxes.push(boxView(kind, b));
    page.ev[kind] = boxEv(b, RANK_FLOOR);
    page.missing = notCounted(b);
    const u = cheapestBox(us, kind);
    const l = local ? cheapestBox(local, kind) : null;
    page.prices[kind] = {
      us: u ? { cents: u.lowestPriceCents!, href: `/us/p/${u.slug}`, stores: u.inStockStores } : null,
      local: l ? { text: money(l.lowestPriceCents, r.market), href: `/${r.region}/p/${l.slug}`, place: r.inName } : null,
    };
  }
  return page;
}

export interface RankRow {
  set: PokemonSet;
  kind: BoxKind;
  ev: number;
  /** US cents, or null when no US store has it. */
  price: number | null;
  /** ev / price. */
  ratio: number | null;
  image: string | null;
  small: boolean;
}

/** Every box and bundle we can value, best return first (the ones nobody has in stock last, by value). */
export async function boxValueRanking(): Promise<RankRow[]> {
  const rows = await Promise.all(
    BOX_ODDS.map(async (odds): Promise<RankRow[]> => {
      const set = SET_BY_CODE.get(odds.code);
      const resolved = set ? resolveSetBoxes(odds) : null;
      if (!set || !resolved) return [];
      const us = await productsBySet("US", set.code);
      return odds.kinds.map((kind) => {
        const ev = boxEv(resolved.boxes[kind]!, RANK_FLOOR);
        const p = cheapestBox(us, kind);
        const price = p?.lowestPriceCents ?? null;
        return { set, kind, ev, price, ratio: price ? ev / price : null, image: (p ?? us.find((x) => x.productType === KIND_LABEL[kind]))?.imageUrl ?? null, small: !!odds.small };
      });
    }),
  );
  return rows.flat().sort((a, b) => (b.ratio ?? -1) - (a.ratio ?? -1) || b.ev - a.ev);
}
