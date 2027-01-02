import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CardSearchForm, CardTiles } from "@/components/CardPriceParts";
import { FoundSets } from "@/components/FoundSets";
import { CARDS_HUB } from "@/lib/card-prices";
import { readSets, search } from "@/lib/card-prices-data";
import { pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// Card search results (a plain GET form, works without script): always noindex.
export const dynamic = "force-dynamic";
const LIMIT = 60;

export function generateMetadata(): Metadata {
  return pageMeta({ title: "Search Pokémon card prices", description: "Find a Pokémon card's price by name, set or number.", path: `${CARDS_HUB}/search`, noindex: true });
}

export default function CardSearch({ searchParams }: { searchParams?: { q?: string | string[] } }) {
  const raw = Array.isArray(searchParams?.q) ? searchParams?.q[0] : searchParams?.q;
  const q = (raw ?? "").slice(0, 80).trim();
  const { hits, total, sets, fixed } = search(q, LIMIT);
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { href: CARDS_HUB, label: "Card prices" }, { label: "Search" }]} />
      <h1 className="ph-h1">{q ? `Card prices for “${fixed ?? q}”` : "Search Pokémon card prices"}</h1>
      <TitleAds />
      <CardSearchForm q={q} className="mt-5 max-w-xl" />
      <FoundSets sets={sets} />
      {q && (
        <p className="mb-6 mt-4 text-sm text-muted">
          {total === 0 ? "No card matches. Try the card's name alone, or its name and number." : total > LIMIT ? `The first ${LIMIT} of ${total.toLocaleString("en-US")} cards. Add a set or number to narrow it.` : `${total} ${total === 1 ? "card" : "cards"}`}{fixed ? ` Nothing is spelled “${q}”.` : ""}
        </p>
      )}
      <CardTiles cards={hits} setNames={new Map(readSets().sets.map((s) => [s.slug, s.name]))} eager={5} />
    </div>
  );
}
