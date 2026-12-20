import type { Metadata } from "next";
import Finder, { type FinderItem } from "@/components/Finder";
import { catalogue } from "@/lib/data";
import { giftScore } from "@/lib/gifts";
import { REGION_LIST, type Region } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Pokémon gift finder",
  description: "Filter Pokémon card gifts by budget, age and kind of box, with today's cheapest in-stock price where you live.",
  alternates: { canonical: "/find" },
  robots: { index: false, follow: true },
};

const NOW = Date.now();

export default function FindPage() {
  const items: FinderItem[] = catalogue().products.map((p) => ({
    s: p.slug,
    n: p.name,
    k: p.kind,
    i: p.image,
    p: Object.fromEntries(REGION_LIST.flatMap((r) => (p.regions[r]?.cheapest ? [[r, p.regions[r]!.cheapest!]] : []))),
    c: Object.fromEntries(REGION_LIST.flatMap((r) => (p.regions[r]?.offers.length ? [[r, p.regions[r]!.offers.length]] : []))),
    g: Object.fromEntries(REGION_LIST.map((r) => [r, Math.round(giftScore(p, r, NOW) * 100) / 100])) as Record<Region, number>,
  }));
  return (
    <>
      <h1>Pokémon gift finder</h1>
      <p className="lede">Choose a budget, an age and a kind of box. Prices are today&apos;s cheapest in-stock store in your country.</p>
      <Finder items={items} />
    </>
  );
}
