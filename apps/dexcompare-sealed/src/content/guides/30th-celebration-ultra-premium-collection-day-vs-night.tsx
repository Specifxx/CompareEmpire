// Guide: Pokémon 30th Celebration Ultra-Premium Collection, Day or Night (2026-12-07; the two UPCs are the most-clicked products on
// the site this week, data/demand.json, and no page answered "which one, and where is it cheapest today").
//
// Every price is the region's live, open listings of the set (data.ts: productsBySet, open only). What the boxes hold is from ICv2's
// report of The Pokémon Company International's announcement (9 July 2026): both versions hold the same packs and accessories and
// differ only in the featured Pokémon. No per-pack figure across stores beyond the box's own price over its 30 packs, no pull
// rates, no card values, no forecast.
import Link from "next/link";
import { cardOpen } from "@/lib/compact";
import type { ProductCardData } from "@/lib/data";
import { money } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, OnDay, productHref, Prose, setHref, setOf, StackTable, whereText, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("30th-celebration-ultra-premium-collection-day-vs-night")!;
export const CODE = "cel30";
const LINK = "font-semibold text-brand hover:underline";
/** Packs in either box: 29 30th Celebration packs and one Classic Collection pack (ICv2, 9 July 2026). */
export const UPC_PACKS = 30;
const SOURCE = { label: "ICv2: Pokémon TCG 30th Celebration Ultra-Premium Collections unveiled (9 July 2026)", url: "https://icv2.com/articles/news/view/62819/pokemon-tcg-30th-celebration-ultra-premium-collections-unveiled" };

/** Listings that are not the single English retail box: imports, cases and multi-buys. */
const NOT_RETAIL = /international|japanese|\bcase\b|set of two|\bduo\b|\bboth\b|\(\d+\)\s-\s/i;

export interface Version {
  key: "day" | "night";
  label: string;
  features: string;
  /** The cheapest open listing of this version in the region, or null. */
  p: ProductCardData | null;
  listings: number;
}

/** Pure: the cheapest open Day and Night listing in the region. A listing that names neither (or both) is left out: "style may vary". */
export function versions(products: readonly ProductCardData[]): Version[] {
  const open = products.filter((p) => cardOpen(p) && p.setCode === CODE && p.productType === "Ultra-Premium Collection" && p.lowestPriceCents != null && !NOT_RETAIL.test(p.name));
  const pick = (re: RegExp, not: RegExp) => open.filter((p) => re.test(p.name) && !not.test(p.name)).sort((a, b) => (a.lowestPriceCents ?? 0) - (b.lowestPriceCents ?? 0));
  const day = pick(/\bday\b|espeon/i, /\bnight\b|umbreon/i);
  const night = pick(/\bnight\b|umbreon/i, /\bday\b|espeon/i);
  return [
    { key: "day", label: "Day (Espeon ex)", features: "Espeon ex", p: day[0] ?? null, listings: day.length },
    { key: "night", label: "Night (Umbreon ex)", features: "Umbreon ex", p: night[0] ?? null, listings: night.length },
  ];
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const set = setOf(CODE)!;
  const [day, night] = versions(data.bySet[CODE] ?? []);
  const both = day.p && night.p ? ([day, night] as const) : null;
  const m = (c: number | null | undefined) => money(c ?? null, r.market);
  const cheaper = both ? (day.p!.lowestPriceCents! <= night.p!.lowestPriceCents! ? day : night) : (day.p ? day : night.p ? night : null);
  const dearer = both ? (cheaper === day ? night : day) : null;
  const gap = both ? dearer!.p!.lowestPriceCents! - cheaper!.p!.lowestPriceCents! : 0;
  const rows = [day, night].filter((v) => v.p);

  return {
    intro: (
      <Lede>
        {both && gap > 0 ? (
          <>
            The <strong>{cheaper!.label}</strong> box is the cheaper one in {r.inName}
            <OnDay iso={data.checked} />: from <strong>{m(cheaper!.p!.lowestPriceCents)}</strong>, against {m(dearer!.p!.lowestPriceCents)} for the {dearer!.label} box. Both hold the
            same packs and accessories, so buy the one whose Pokémon you want.{" "}
          </>
        ) : both ? (
          <>
            The two boxes cost the same in {r.inName}
            <OnDay iso={data.checked} />, from <strong>{m(day.p!.lowestPriceCents)}</strong>. They hold the same packs and accessories, so buy the one whose Pokémon you want.{" "}
          </>
        ) : cheaper ? (
          <>
            Only the <strong>{cheaper.label}</strong> box is in stock in {r.inName}
            <OnDay iso={data.checked} />, from <strong>{m(cheaper.p!.lowestPriceCents)}</strong>. The two boxes hold the same packs and accessories; they differ only in the featured
            Pokémon.{" "}
          </>
        ) : (
          <>Neither 30th Celebration Ultra-Premium Collection is in stock in {r.inName} right now. The two boxes hold the same packs and accessories; they differ only in the featured Pokémon. </>
        )}
        <Link href={setHref(r, set)} prefetch={false} className={LINK}>
          All 30th Celebration →
        </Link>
      </Lede>
    ),
    sections: [
      {
        id: "prices-today",
        title: `Day and Night box prices in ${r.inName} today`,
        live: true,
        body: (
          <>
            <Prose>
              <p>
                Each version&rsquo;s cheapest in-stock listing in {r.inName}, what that works out to for each of its {UPC_PACKS} packs, and the typical price: the middle of every
                store&rsquo;s price for the same listing, so one cheap store does not set the picture on its own.
              </p>
            </Prose>
            <LiveBlock r={r} checked={data.checked}>
              {rows.length === 0 ? (
                <p className="text-sm leading-6 text-muted">Neither box is in stock in {r.inName} right now. The product pages list every store that has carried them, sold out included.</p>
              ) : (
                <StackTable
                  caption={`30th Celebration Ultra-Premium Collection, Day and Night, in ${r.inName} today`}
                  head={["Version", "From", "Per pack", "Typical", "In stock at"]}
                  rows={rows.map((v) => ({
                    key: v.key,
                    highlight: both != null && gap > 0 && v === cheaper,
                    th: (
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-semibold text-ink">{v.label}</span>
                        <Link href={productHref(r, v.p!)} prefetch={false} className="truncate text-xs font-medium text-brand underline-offset-2 hover:underline">
                          {v.p!.name}
                        </Link>
                      </span>
                    ),
                    cells: [
                      <span key="p" className="font-semibold">
                        {m(v.p!.lowestPriceCents)}
                      </span>,
                      <span key="pp">{m(Math.round(v.p!.lowestPriceCents! / UPC_PACKS))}</span>,
                      <span key="t" className="text-muted">
                        {v.p!.medianOpenCents != null ? m(v.p!.medianOpenCents) : "—"}
                      </span>,
                      <span key="w" className="text-muted">
                        {whereText(v.p!)}
                      </span>,
                    ],
                  }))}
                />
              )}
            </LiveBlock>
            <Prose>
              {both && gap > 0 && (
                <p>
                  The {m(gap)} between them is not a difference in what is inside. It is only what stores are asking for each version today. Check
                  both product pages before you order, because the cheapest store for one is often not the cheapest for the other.
                </p>
              )}
              {cheaper?.p?.medianOpenCents != null && cheaper.p.lowestPriceCents != null && cheaper.p.lowestPriceCents < cheaper.p.medianOpenCents * 0.75 && (
                <p>
                  One caution: the cheapest {cheaper.label} listing ({m(cheaper.p.lowestPriceCents)}) is well under the typical {m(cheaper.p.medianOpenCents)} across stores, so it may be
                  one store&rsquo;s sale or its last units.
                </p>
              )}
            </Prose>
          </>
        ),
      },
      {
        id: "whats-inside",
        title: "What is inside each box",
        body: (
          <>
            <Prose>
              <p>Both versions came out on 6 November 2026, after the set itself ({formatRelease(set.releaseDate)}). Each box holds:</p>
              <ul>
                <li>
                  <strong>30 booster packs:</strong> 29 30th Celebration packs and one 30th Celebration Classic Collection pack. The Classic Collection pack is only sold in these two
                  boxes.
                </li>
                <li>
                  <strong>Two foil promo cards:</strong> a Pikachu ex, in a day or a night illustration by YOSHIROTTEN, and an Espeon ex (Day) or Umbreon ex (Night).
                </li>
                <li>
                  <strong>Accessories:</strong> a playmat, 65 card sleeves, a deck box, a metal coin and six damage-counter dice.
                </li>
                <li>A code card for Pokémon TCG Live.</li>
              </ul>
              <p>
                So the only things that change between Day and Night are the promo cards and the art on the accessories. The packs are the same, and every 30th Celebration pack holds
                one of the 30 Pikachu rares whichever box it comes from. The cards people open the set for are in{" "}
                <Link href={guideHref(r, "30th-celebration-chase-cards")}>our 30th Celebration chase cards guide</Link>.
              </p>
            </Prose>
            <Note>
              Contents from{" "}
              <a href={SOURCE.url} rel="noopener">
                {SOURCE.label}
              </a>
              , reporting The Pokémon Company International&rsquo;s announcement. Some stores sell &ldquo;style may vary&rdquo; listings that send whichever version they have; those
              are left out of the table above.
            </Note>
          </>
        ),
      },
      {
        id: "which-to-buy",
        title: "Day or Night: which should you buy?",
        body: (
          <Prose>
            <ul>
              <li>
                <strong>You want Espeon or Umbreon:</strong> buy that one. The promo and the playmat are the reason these boxes exist, and you cannot swap them later without paying
                the single-card price.
              </li>
              <li>
                <strong>You only want the packs:</strong> {cheaper?.p ? <>take the cheaper box, the {cheaper.label} at {m(cheaper.p.lowestPriceCents)} today. </> : null}
                Then compare it with the smaller products first: <Link href={guideHref(r, "30th-celebration-price-per-pack")}>30th Celebration ranked by price per pack</Link> shows
                whether the booster bundle or the Elite Trainer Box opens the same packs for less.
              </li>
              <li>
                <strong>A gift:</strong> either box works; pick by the Pokémon. If the budget is smaller, the Elite Trainer Box is the next most complete product in the set.
              </li>
              <li>
                <strong>Both:</strong> some stores sell the pair or a case. Those listings are not in the table above; price them against two single boxes before you pay.
              </li>
            </ul>
          </Prose>
        ),
      },
      {
        id: "before-you-buy",
        title: "Before you buy",
        body: (
          <>
            <Checklist
              items={[
                <>Add delivery before comparing two stores. This is a large, heavy box and postage differs a lot.</>,
                <>Check the listing names Day or Night. &ldquo;Style may vary&rdquo; means the store chooses.</>,
                <>Check you are buying the English retail box, not an international version or a case.</>,
                <>
                  Check the box is factory sealed and sold as new: <Link href={guideHref(r, "how-to-avoid-resealed-pokemon-products")}>how to avoid resealed products</Link>.
                </>,
              ]}
            />
            <NextLinks
              links={[
                ...rows.map((v) => ({ href: productHref(r, v.p!), label: `${v.label} box: every store`, icon: "tag" as const })),
                { href: guideHref(r, "30th-celebration-price-per-pack"), label: "30th Celebration by price per pack", icon: "arrow-right" as const },
                { href: setHref(r, set), label: "All 30th Celebration sealed", icon: "arrow-right" as const },
              ]}
            />
            <Note>Prices are each store&rsquo;s listed price, excluding shipping, read about twice a day.</Note>
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "30th Celebration Ultra-Premium Collection", label: "30th Celebration Ultra-Premium Collection" },
        links: [
          { href: guideHref(r, "30th-celebration-price-per-pack"), label: "30th Celebration: best value per pack" },
          { href: guideHref(r, "how-many-packs-in-pokemon-products"), label: "How many packs in each product" },
        ],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
