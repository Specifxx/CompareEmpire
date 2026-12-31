// What one pack of Pokémon cards costs today, two ways: a loose pack of each set, and a pack inside each kind of box of one set.
// Every figure is a store's own cheapest in-stock price in that region; the pack counts are DexCompare's sourced ones (its lib/packs.ts).
import type { Kind, Product } from "./data";
import type { Region } from "./regions";

/** Fewest stores that must have a product in stock before the guide quotes it: one shop's odd price is not "what a pack costs". */
export const MIN_PACK_STORES = 3;

/** Packs in each kind of box, for the sets of 2025 on (pokemon.com's product pages, through DexCompare). */
export const PACKS_IN: Partial<Record<Kind, number>> = { pack: 1, bundle: 6, "build-battle": 4, etb: 9, box: 36 };
const PLAIN: Partial<Record<Kind, string>> = { pack: "Booster Pack", bundle: "Booster Bundle", "build-battle": "Build & Battle Box", etb: "Elite Trainer Box", box: "Booster Box" };

export interface PackPrice { product: Product; set: string; kind: Kind; cents: number; packs: number; perPack: number; stores: number }

/** The plain product of a set and kind ("Delta Reign Booster Pack"), never a blister, a promo pack or a store's exclusive. */
function read(p: Product, region: Region): PackPrice | null {
  const packs = PACKS_IN[p.kind];
  const v = p.regions[region];
  if (!packs || !p.setName || !v?.cheapest || v.offers.length < MIN_PACK_STORES || (p.releaseDate ?? "") < "2025") return null;
  if (p.name !== `${p.setName} ${PLAIN[p.kind]}`) return null;
  return { product: p, set: p.setName, kind: p.kind, cents: v.cheapest, packs, perPack: Math.round(v.cheapest / packs), stores: v.offers.length };
}

/** One loose pack of each recent set, cheapest first. */
export const packBySet = (products: Product[], region: Region): PackPrice[] =>
  products.flatMap((p) => (p.kind === "pack" ? read(p, region) ?? [] : [])).sort((a, b) => a.cents - b.cents);

/** The newest set with a pack and at least two kinds of box in stock, priced per pack, cheapest first. */
export function packByBox(products: Product[], region: Region): PackPrice[] {
  const bySet = new Map<string, PackPrice[]>();
  for (const p of products) {
    const x = read(p, region);
    if (x) bySet.set(x.set, [...(bySet.get(x.set) ?? []), x]);
  }
  const newest = [...bySet.values()]
    .filter((l) => l.length >= 3 && l.some((x) => x.kind === "pack"))
    .sort((a, b) => (b[0].product.releaseDate ?? "").localeCompare(a[0].product.releaseDate ?? ""))[0];
  return (newest ?? []).sort((a, b) => a.perPack - b.perPack);
}
