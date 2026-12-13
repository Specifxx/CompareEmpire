// Guide: every Pokémon Ultra-Premium Collection stores stock today, compared (2026-12-13). The UPC type page is among the most-viewed
// hubs in Canada and the UK this week and the Mega Charizard X box is a top product page (data/demand.json), yet no page answered
// "which of these boxes should I buy". This one is a decision guide, not a price list: the type page keeps the list.
//
// Every price is the region's live, open listings of the type (data.ts: productsByType, open only), English retail boxes only. Box
// contents only where a named source gives them: ICv2 for Mega Charizard X ex (15 September 2025) and for the 30th Celebration boxes
// (9 July 2026, the Day or Night guide's source). No pack counts for any other box, no card values, no forecast.
import Link from "next/link";
import { cardOpen } from "@/lib/compact";
import type { ProductCardData } from "@/lib/data";
import { money } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, Decisions, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, productHref, Prose, setHref, setOf, StackTable, typeHref, whereText, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-ultra-premium-collections-compared")!;
const LINK = "font-semibold text-brand hover:underline";
const TYPE = "Ultra-Premium Collection";
/** A box this many stores stock is on general sale; fewer is a collector's box still sold by a few shops. */
export const WIDE = 8;
/** At most this many boxes in the table: the type page lists the rest. */
const TAKE = 12;

/** Listings that are not one English retail box: other languages, imports, cases, pairs and multi-buys. */
const NOT_RETAIL = /japanese|korean|chinese|thai|indonesian|german|french|italian|spanish|portuguese|international|\bcase\b|set of|\blot\b|\bduo\b|\bboth\b|\bx\s?\d\b|\(\d+\)/i;

/** Boxes with a named source for what is inside. */
export const SOURCED = [
  {
    key: "mcx",
    match: /mega charizard x/i,
    label: "Mega Charizard X ex",
    packs: 18,
    released: "14 November 2025",
    inside: "18 booster packs, foil Mega Charizard X ex and Oricorio ex promo cards, 65 sleeves, a playmat, a deck box, a metal coin, six damage-counter dice and a Pokémon TCG Live code card",
    source: { label: "ICv2: New Pokémon TCG Ultra-Premium Collection incoming (15 September 2025)", url: "https://icv2.com/articles/news/view/60546/new-pokemon-tcg-ultra-premium-collection-incoming" },
  },
  {
    key: "cel30",
    match: /30th celebration/i,
    label: "30th Celebration (Day or Night)",
    packs: 30,
    released: "6 November 2026",
    inside: "29 30th Celebration packs and one Classic Collection pack, a foil Pikachu ex and an Espeon ex (Day) or Umbreon ex (Night) promo, 65 sleeves, a playmat, a deck box, a metal coin, six damage-counter dice and a Pokémon TCG Live code card",
    source: { label: "ICv2: Pokémon TCG 30th Celebration Ultra-Premium Collections unveiled (9 July 2026)", url: "https://icv2.com/articles/news/view/62819/pokemon-tcg-30th-celebration-ultra-premium-collections-unveiled" },
  },
] as const;

/** One box's cheapest open listing in the region. */
export interface Box {
  key: string;
  p: ProductCardData;
  /** Stocked by WIDE or more stores here. */
  wide: boolean;
  /** Packs, when a named source gives them (SOURCED). */
  packs: number | null;
}

/** The featured Pokémon of a listing: one key per box, so a store's misspelt duplicate does not list the same box twice. */
const boxKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/arecus/g, "arceus")
    .replace(/\bupc\b|\bbox\b|pok[eé]mon|tcg|trading card game|\bthe\b|[—–:]/g, " ")
    .replace(/ultra[\s-]*premium[\s-]*collection.*$/, "")
    .replace(/[^a-z0-9&]+/g, " ")
    .trim();

/** Pure: each box's cheapest open English retail listing in the region, cheapest first. Day and Night stay two boxes. */
export function boxes(products: readonly ProductCardData[]): Box[] {
  const open = products.filter((p) => cardOpen(p) && p.productType === TYPE && p.lowestPriceCents != null && !NOT_RETAIL.test(p.name));
  const best = new Map<string, ProductCardData>();
  for (const p of open) {
    const k = `${boxKey(p.name)}|${/\bday\b/i.test(p.name) ? "day" : /\bnight\b/i.test(p.name) ? "night" : ""}`;
    const had = best.get(k);
    if (!had || p.lowestPriceCents! < had.lowestPriceCents!) best.set(k, p);
  }
  return [...best.entries()]
    .map(([key, p]) => ({ key, p, wide: p.inStockStores >= WIDE, packs: SOURCED.find((s) => s.match.test(p.name))?.packs ?? null }))
    .sort((a, b) => a.p.lowestPriceCents! - b.p.lowestPriceCents!)
    .slice(0, TAKE);
}

/** Pure: how far a box's typical price sits above its cheapest listing, as a share (0.25 = typical is 25% higher). Null without a typical. */
export function spread(p: ProductCardData): number | null {
  return p.medianOpenCents != null && p.lowestPriceCents ? (p.medianOpenCents - p.lowestPriceCents) / p.lowestPriceCents : null;
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const list = boxes(data.cards);
  const m = (c: number | null | undefined) => money(c ?? null, r.market);
  const wide = list.filter((b) => b.wide);
  const few = list.filter((b) => !b.wide);
  const cheapestWide = wide[0] ?? null;
  const sourced = SOURCED.map((s) => ({ s, b: list.filter((b) => s.match.test(b.p.name))[0] ?? null }));
  const perPack = sourced.filter((x) => x.b).map((x) => ({ ...x, pp: Math.round(x.b!.p.lowestPriceCents! / x.s.packs) }));
  const bestPerPack = perPack.length === 2 ? [...perPack].sort((a, b) => a.pp - b.pp)[0] : null;
  const cel30 = setOf("cel30");
  const sv151 = setOf("sv3pt5");
  const cel25 = setOf("cel25");

  return {
    intro: (
      <Lede>
        {list.length === 0 ? (
          <>No Ultra-Premium Collection is in stock in {r.inName} right now. Below is how to choose one when they are back, and what is inside the two newest boxes. </>
        ) : (
          <>
            {r.inName} stores have <strong>{list.length}</strong> different Ultra-Premium Collection{list.length === 1 ? "" : "s"} in stock today, from{" "}
            <strong>{m(list[0].p.lowestPriceCents)}</strong>.{" "}
            {cheapestWide ? (
              <>
                The cheapest one on general sale is the <strong>{cheapestWide.p.name}</strong> at {m(cheapestWide.p.lowestPriceCents)}, stocked by {cheapestWide.p.inStockStores} stores.{" "}
              </>
            ) : null}
            They are not one kind of product: some are current boxes on every shelf, others are older collector boxes a few shops still sell at their own prices.{" "}
          </>
        )}
        <Link href={typeHref(r, "upc")} prefetch={false} className={LINK}>
          Every Ultra-Premium Collection →
        </Link>
      </Lede>
    ),
    sections: [
      {
        id: "prices-today",
        title: `Ultra-Premium Collection prices in ${r.inName} today`,
        live: true,
        body: (
          <>
            <Prose>
              <p>
                Each box&rsquo;s cheapest in-stock listing in {r.inName}, its typical price (the middle of every store&rsquo;s price, so one cheap store does not set the
                picture on its own) and how many stores have it. English retail boxes only: other languages, cases and multi-buys are left out.
              </p>
            </Prose>
            <LiveBlock r={r} checked={data.checked}>
              {list.length === 0 ? (
                <p className="text-sm leading-6 text-muted">No Ultra-Premium Collection is in stock in {r.inName} right now. The type page lists every box stores have carried, sold out included.</p>
              ) : (
                <StackTable
                  caption={`Pokémon Ultra-Premium Collections in ${r.inName} today, cheapest first`}
                  head={["Box", "From", "Typical", "In stock at"]}
                  rows={list.map((b) => ({
                    key: b.key,
                    highlight: b === cheapestWide,
                    th: (
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <Link href={productHref(r, b.p)} prefetch={false} className="truncate font-semibold text-ink underline-offset-2 hover:underline">
                          {b.p.name}
                        </Link>
                        <span className="text-xs text-muted">{b.wide ? "On general sale" : "Few stores"}</span>
                      </span>
                    ),
                    cells: [
                      <span key="p" className="font-semibold">
                        {m(b.p.lowestPriceCents)}
                      </span>,
                      <span key="t" className="text-muted">
                        {b.p.medianOpenCents != null ? m(b.p.medianOpenCents) : "—"}
                      </span>,
                      <span key="w" className="text-muted">
                        {whereText(b.p)}
                      </span>,
                    ],
                  }))}
                />
              )}
            </LiveBlock>
            <Prose>
              {cheapestWide && (
                <p>
                  The highlighted row is the cheapest box {WIDE} or more {r.adjective} stores have in stock. That many stores competing on one box usually keeps its price
                  honest; a box only one or two shops carry is priced by those shops alone.
                </p>
              )}
              {list.some((b) => (spread(b.p) ?? 0) >= 0.25) && (
                <p>
                  Where the typical price is a quarter or more above the cheapest listing ({list
                    .filter((b) => (spread(b.p) ?? 0) >= 0.25)
                    .slice(0, 3)
                    .map((b) => b.p.name)
                    .join(", ")}
                  ), the cheapest store is well under the rest. That can be a real sale or a store&rsquo;s last units, so check it is still in stock and add delivery before
                  you count on it.
                </p>
              )}
            </Prose>
          </>
        ),
      },
      {
        id: "two-kinds",
        title: "Current boxes and collector boxes",
        body: (
          <Prose>
            <p>The store count in the table tells you which of two very different products you are looking at.</p>
            <ul>
              <li>
                <strong>On general sale</strong>
                {wide.length ? <> ({wide.map((b) => b.p.name).join(", ")})</> : null}: boxes most {r.adjective} stores still stock. Their prices sit close together and
                the cheapest listing is a fair guide to what you should pay. These are the boxes to buy to open or to give.
              </li>
              <li>
                <strong>Few stores</strong>
                {few.length ? <> ({few.slice(0, 5).map((b) => b.p.name).join(", ")}{few.length > 5 ? " and more" : ""})</> : null}: older boxes that left general sale
                and are now sold by a handful of shops at whatever they ask. You are paying a collector&rsquo;s price for the box itself, often far above what it cost new,
                so buy one only because you want that box sealed, never just for the packs.
              </li>
            </ul>
            <p>
              Some of the older collector boxes belong to sets with their own pages:{" "}
              {[sv151, cel25].filter(Boolean).map((s, i) => (
                <span key={s!.slug}>
                  {i ? " and " : ""}
                  <Link href={setHref(r, s!)} prefetch={false}>
                    {s!.name}
                  </Link>
                </span>
              ))}
              , where the same box sits beside the set&rsquo;s other sealed products, which open the same packs for less.
            </p>
          </Prose>
        ),
      },
      {
        id: "newest-two",
        title: "The two newest boxes: Mega Charizard X ex and 30th Celebration",
        body: (
          <>
            <Prose>
              <p>These are the two boxes most stores carry right now, and the only two whose contents we print, because a named source lists them:</p>
              <ul>
                {sourced.map(({ s, b }) => (
                  <li key={s.key}>
                    <strong>{s.label}</strong>, released {s.released}: {s.inside}.{" "}
                    {b ? (
                      <>
                        From <Link href={productHref(r, b.p)}>{m(b.p.lowestPriceCents)}</Link> in {r.inName} today, about {m(Math.round(b.p.lowestPriceCents! / s.packs))} a pack.
                      </>
                    ) : (
                      <>Not in stock in {r.inName} right now.</>
                    )}
                  </li>
                ))}
              </ul>
              {bestPerPack && (
                <p>
                  Per pack, the <strong>{bestPerPack.s.label}</strong> box is the better buy in {r.inName} today ({m(bestPerPack.pp)} a pack against{" "}
                  {m(perPack.find((x) => x !== bestPerPack)!.pp)}). The two boxes open different sets, though, so pick by the set you want first.
                </p>
              )}
              <p>
                Choosing between the two 30th Celebration versions? They hold the same packs and differ only in the featured Pokémon:{" "}
                <Link href={guideHref(r, "30th-celebration-ultra-premium-collection-day-vs-night")}>Day or Night, compared</Link>.
                {cel30 ? (
                  <>
                    {" "}
                    The set&rsquo;s smaller products are on the{" "}
                    <Link href={setHref(r, cel30)} prefetch={false}>
                      30th Celebration page
                    </Link>
                    .
                  </>
                ) : null}
              </p>
            </Prose>
            <Note>
              Contents from{" "}
              {SOURCED.map((s, i) => (
                <span key={s.key}>
                  {i ? " and " : ""}
                  <a href={s.source.url} rel="noopener">
                    {s.source.label}
                  </a>
                </span>
              ))}
              . We print no pack count for any other box: the listings disagree, so check the store&rsquo;s own description.
            </Note>
          </>
        ),
      },
      {
        id: "which-to-buy",
        title: "Which Ultra-Premium Collection should you buy?",
        body: (
          <Decisions
            rows={[
              {
                when: "You want packs to open",
                then: (
                  <>
                    Take a box on general sale{bestPerPack ? <>, and of the two newest the {bestPerPack.s.label} at {m(bestPerPack.pp)} a pack today</> : null}. Then check the
                    set&rsquo;s Elite Trainer Box and booster bundle: a UPC pays for its playmat and promos, so it is rarely the cheapest way to open packs.{" "}
                    <Link href={guideHref(r, "cheapest-way-to-buy-pokemon-packs")}>The cheapest way to buy packs</Link>.
                  </>
                ),
              },
              {
                when: "A gift",
                then: (
                  <>
                    A current box with a Pokémon they love{cheapestWide ? <>; the {cheapestWide.p.name} is the lowest-priced one on general sale today</> : null}. It is the
                    biggest, most impressive box to unwrap, and the playmat and sleeves get used.
                  </>
                ),
              },
              {
                when: "You collect sealed",
                then: (
                  <>Buy the box you want to keep, and pay attention to the store count: with one or two sellers, wait or compare eBay sold prices before paying their ask.</>
                ),
              },
              {
                when: "On a smaller budget",
                then: (
                  <>
                    An Elite Trainer Box holds the same kind of accessories in a smaller box for much less:{" "}
                    <Link href={guideHref(r, "whats-in-a-pokemon-elite-trainer-box")}>what is in an Elite Trainer Box</Link>.
                  </>
                ),
              },
            ]}
          />
        ),
      },
      {
        id: "before-you-buy",
        title: "Before you buy",
        body: (
          <>
            <Checklist
              items={[
                <>Add delivery before comparing two stores. These are large, heavy boxes and postage differs a lot.</>,
                <>Check the listing is the English retail box, not a Japanese or other-language edition, a case or a pair.</>,
                <>Check the box&rsquo;s name and featured Pokémon: several boxes share the name Charizard or Arceus across different years.</>,
                <>
                  Check it is factory sealed and sold as new: <Link href={guideHref(r, "how-to-avoid-resealed-pokemon-products")}>how to avoid resealed products</Link>.
                </>,
              ]}
            />
            <NextLinks
              links={[
                { href: typeHref(r, "upc"), label: "Every Ultra-Premium Collection", icon: "tag" as const },
                ...list.slice(0, 2).map((b) => ({ href: productHref(r, b.p), label: `${b.p.name}: every store`, icon: "tag" as const })),
                { href: guideHref(r, "30th-celebration-ultra-premium-collection-day-vs-night"), label: "30th Celebration: Day or Night", icon: "arrow-right" as const },
              ]}
            />
            <Note>Prices are each store&rsquo;s listed price, excluding shipping, read about twice a day.</Note>
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Ultra-Premium Collection", label: "Pokémon Ultra-Premium Collections" },
        links: [
          { href: guideHref(r, "pokemon-sealed-products-explained"), label: "Every Pokémon sealed product explained" },
          { href: guideHref(r, "how-many-packs-in-pokemon-products"), label: "How many packs in each product" },
        ],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
