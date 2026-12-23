// Guide: Pokémon TCG stocking stuffers in the US, UK and Canada (owner, 2026-12-03: win back Christmas shoppers on deep pages). Small
// gifts only, in two bands of each market's own money (never converted), picked by the gift guide's bandPicks. Every price is a store's
// own listing today; pre-orders are never picked; no delivery date is promised.
import Link from "next/link";
import type { ProductCardData } from "@/lib/data";
import { money, plural } from "@/lib/format";
import type { Region, RegionInfo } from "@/lib/regions";
import { TYPE_BY_LABEL } from "@/lib/sealed-title";
import { toolHref } from "../tools";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { bandPicks, onShelf, PER_BAND } from "./pokemon-tcg-gift-guide-australia";
import { beforeChristmas } from "./xmas-order-by";
import {
  AmazonCheck,
  AmazonNote,
  Checklist,
  GuideBody,
  guideHref,
  Lede,
  LiveBlock,
  NextLinks,
  Note,
  OnDay,
  PACK_SOURCE,
  perPackOf,
  productHref,
  Prose,
  typeHref,
  whereToBuy,
  type BodyProps,
  type GuideOutline,
  type GuideSection,
} from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-tcg-stocking-stuffers")!;
const LINK = "font-semibold text-brand hover:underline";

/** Two edges in whole units of each market's own money (US$, £, C$): bands are [0,a) and [a,b). */
export const EDGES: Partial<Record<Region, readonly [number, number]>> = { us: [12, 30], uk: [10, 25], ca: [16, 40] };
const TYPES = [
  ["Booster Pack", "Blister", "Tin"],
  ["Tin", "Blister", "Booster Bundle", "Build & Battle Box", "Collection"],
] as const;

export function bandsFor(r: RegionInfo, m: (c: number) => string) {
  const e = EDGES[r.region] ?? EDGES.us!;
  const cuts = [0, e[0] * 100, e[1] * 100];
  return TYPES.map((types, i) => ({
    id: i === 0 ? `under-${e[0]}` : `${e[0]}-to-${e[1]}`,
    from: cuts[i],
    to: cuts[i + 1],
    types,
    title: i === 0 ? `Pokémon stocking stuffers under ${m(cuts[1])}` : `Pokémon stocking stuffers from ${m(cuts[1])} to ${m(cuts[2])}`,
  }));
}

function Picks({ r, picks }: { r: RegionInfo; picks: readonly ProductCardData[] }) {
  return (
    <ul className="grid gap-2">
      {picks.map((p) => {
        const t = TYPE_BY_LABEL.get(p.productType);
        const { packs, perPack } = perPackOf(p);
        return (
          <li key={p.slug} data-type={t?.key} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl border border-line bg-surface px-4 py-3">
            <span className="min-w-0">
              <Link href={productHref(r, p)} prefetch={false} className={LINK}>
                {p.name}
              </Link>
              <span className="block text-sm text-muted">
                {t ? t.label : p.productType} · <b className="text-ink">{money(p.lowestPriceCents, r.market)}</b>
                {packs != null && perPack != null && (
                  <>
                    {" "}
                    · {plural(packs, "pack")}, {money(perPack, r.market)} a pack
                  </>
                )}{" "}
                · in stock at {plural(p.inStockStores, "store")}
              </span>
            </span>
            <AmazonCheck r={r} p={p} />
          </li>
        );
      })}
    </ul>
  );
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const m = (c: number | null | undefined) => money(c ?? null, r.market);
  const bands = bandsFor(r, m).map((b) => ({ ...b, picks: bandPicks(data.cards, b, data.today).slice(0, PER_BAND) }));
  const open = data.cards.filter((p) => onShelf(p, data.today) && p.lowestPriceCents! < bands[1].to);
  const cheapest = [...open].sort((a, b) => a.lowestPriceCents! - b.lowestPriceCents!)[0] ?? null;
  const where = `in ${r.inName}`;
  const adj = r.adjective;

  const bandSection = (b: (typeof bands)[number], first: boolean, lead: React.ReactNode): GuideSection => ({
    id: b.id,
    title: b.title,
    live: first,
    body: (
      <>
        <Prose>
          <p>{lead}</p>
        </Prose>
        <LiveBlock r={r} checked={data.checked}>
          {b.picks.length ? <Picks r={r} picks={b.picks} /> : <p className="text-sm leading-6 text-muted">Nothing from these product types is in stock at two or more stores {where} in this budget right now.</p>}
        </LiveBlock>
        <AmazonNote r={r} />
      </>
    ),
  });

  const sections: GuideSection[] = [
    bandSection(bands[0], true, <>The cheapest way to put real cards in a stocking: single booster packs, blister packs and small tins. Below, products of those types in stock at two or more {adj} stores today, the newest set&rsquo;s first, each at the cheapest store&rsquo;s own price before delivery.</>),
    bandSection(bands[1], false, <>A bit more to spend: bigger tins, three-pack blisters, booster bundles, Build &amp; Battle boxes and small collections. A booster bundle is six packs of one set; a tin adds a promo card and a sturdy box to keep the cards in.</>),
    {
      id: "before-you-order",
      title: "Before you order a stocking filler",
      body: (
        <>
          <Checklist
            items={[
              <>Check the store&rsquo;s own delivery estimate, and order early if it must arrive by 25 December. We do not know any store&rsquo;s cut-off date: the store&rsquo;s checkout does.</>,
              <>Delivery can cost more than a small gift: buy two or three fillers from one store, or look for the store&rsquo;s free-delivery threshold. {r.taxNote}</>,
              <>A single booster pack is random: you cannot choose the cards inside. A tin or bundle holds more packs for the money.</>,
              <>Pre-orders ship around release day, not when you order: a set that isn&rsquo;t out yet is a promise, not a parcel.</>,
            ]}
          />
          <Prose>
            <p>
              Spending more? The <Link href={guideHref(r, "pokemon-tcg-christmas-gift-guide")}>Christmas gift guide by budget</Link> goes up to booster boxes, and the{" "}
              <Link href={guideHref(r, "best-pokemon-tcg-product-for-beginners")}>beginner&rsquo;s guide</Link> covers what a new player needs. The{" "}
              <Link href={guideHref(r, "pokemon-day-2027-collection")}>Pokémon Day 2027 collection</Link> is a small box out in late January.
            </p>
          </Prose>
          <NextLinks
            links={[
              { href: toolHref(r.region, "value-checker"), label: "Value checker", icon: "search" },
              { href: `/${r.region}/deals`, label: "Today’s deals", icon: "tag" },
            ]}
          />
          <Note>
            Prices are each store&rsquo;s listed price, {r.taxNote.charAt(0).toLowerCase() + r.taxNote.slice(1)} Excluding delivery, read about twice a day. {PACK_SOURCE}
          </Note>
        </>
      ),
    },
    whereToBuy(r, {
      amazon: { query: "Pokemon TCG tin", label: "Pokémon TCG tins" },
      tcg: { query: "Pokemon TCG", label: "Pokémon TCG" },
      links: [
        { href: typeHref(r, "tin"), label: `Every tin ${where}` },
        { href: typeHref(r, "booster-bundle"), label: `Every booster bundle ${where}` },
      ],
    }),
  ];

  return {
    intro: (
      <Lede>
        {cheapest ? (
          <>
            Pokémon TCG stocking stuffers start at <strong>{m(cheapest.lowestPriceCents)}</strong> at {adj} stores
            <OnDay iso={data.checked} />.{" "}
          </>
        ) : (
          <>No small Pokémon TCG gift is in stock at an {adj} store right now. </>
        )}
        Here are the small gifts under {m(bands[1].to)}, in two budgets, with what to check before you order{beforeChristmas(data.today) && <> for Christmas on 25 December</>}.{" "}
        <Link href={`/${r.region}/deals`} prefetch={false} className={LINK}>
          Today&rsquo;s deals {where} →
        </Link>
      </Lede>
    ),
    sections,
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
