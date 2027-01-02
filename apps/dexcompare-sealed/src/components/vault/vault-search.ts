// What the collection's own search can add (VaultBoard.tsx AddBox): sealed product from the region's browse index, single cards from the
// card search, each at the price this page values it by. Loaded only when someone types.
import { cardImage } from "@/lib/cards-client";
import { loadIndex } from "@/lib/index-client";
import { REGIONS, type Region } from "@/lib/regions";
import { cardItemId, type PriceFile } from "@/lib/vault";
import type { AddHit } from "./VaultBoard";

type Found = { cards?: { id: number; n: string; no: string; set: string; setName: string; s: string; p: Record<string, number> }[] };

async function sealed(q: string, region: Region, file: PriceFile | null): Promise<AddHit[]> {
  const { market, currency } = REGIONS[region];
  const [index, { rankSearch }] = await Promise.all([loadIndex(region), import("@/lib/search-index")]);
  const by = new Map((file?.products ?? []).map((p) => [p.u, p]));
  return rankSearch(index.cards, q, 8).products.flatMap((c) => {
    const p = by.get(c.slug);
    return p ? [{ id: p.id, name: c.name, href: `/${region}/p/${c.slug}`, image: c.imageUrl, market, currency, addedCents: p.prices?.[market]?.cents ?? 0, sub: `Sealed · ${market} stores` }] : [];
  });
}

async function cards(q: string): Promise<AddHit[]> {
  const r = await fetch(`/api/cards/find?q=${encodeURIComponent(q)}`, { credentials: "omit" });
  if (!r.ok) throw new Error(String(r.status));
  return ((await r.json()) as Found).cards?.slice(0, 10).flatMap((c) => {
    const printings = Object.entries(c.p).filter(([, cents]) => cents > 0).sort((a, b) => b[1] - a[1]);
    return printings.map(([printing, cents]) => ({
      id: cardItemId(c.id, printing),
      name: `${[c.n, c.no].filter(Boolean).join(" ")}${printings.length > 1 ? ` (${printing})` : ""} · ${c.setName}`,
      href: `/card-prices/${c.set}/${c.s}`,
      image: cardImage(c.id),
      market: "US",
      currency: "USD",
      addedCents: cents,
      set: c.set,
      sub: `${printing} · TCGplayer market price`,
    }));
  }) ?? [];
}

/** Both at once; one failing still shows the other. */
export async function searchToAdd(q: string, region: Region, file: PriceFile | null): Promise<AddHit[]> {
  const got = await Promise.allSettled([sealed(q, region, file), cards(q)]);
  if (got.every((g) => g.status === "rejected")) throw new Error("search");
  return got.flatMap((g) => (g.status === "fulfilled" ? g.value : [])).slice(0, 20);
}
