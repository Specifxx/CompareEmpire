// Guide: Pokémon Day 2027 Collection (blog batch, 2026-12-17, owner: "a couple more guides and blog posts on all of our websites").
// Stores already take orders for it, above the US$14.99 retail price ICv2 reported, and last year's box still sells: the buyer's
// question is "what is in it, what should it cost, and is a pre-order worth paying over retail?". Contents and the US retail price are
// ICv2's report of The Pokémon Company International's announcement; every price is the region's live, open listings
// (data.ts: productsByType "Collection", kept to the Pokémon Day boxes). No pull rates, card values or forecasts.
import Link from "next/link";
import { cardOpen } from "@/lib/compact";
import type { ProductCardData } from "@/lib/data";
import { money } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, OnDay, productHref, Prose, StackTable, whereText, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-day-2027-collection")!;
const LINK = "font-semibold text-brand hover:underline";
/** US retail price and contents (ICv2, reporting The Pokémon Company International). */
const US_RETAIL_CENTS = 1499;
const RELEASE = "2027-01-29";
const PACKS = 3;
const SOURCE = { label: "ICv2: Pokémon Day 2027 Collection", url: "https://icv2.com/articles/news/view/63870" };

/** Pure: the cheapest open listing of the 2027 box and of last year's (2026) box, from the region's Collection rows. */
export function dayBoxes(products: readonly ProductCardData[]): { y2027: ProductCardData | null; y2026: ProductCardData | null } {
  const open = products.filter((p) => cardOpen(p) && p.lowestPriceCents != null && /pok[eé]mon day/i.test(p.name) && !/\bcase\b|japanese|german|englisch/i.test(p.name));
  const pick = (y: string) => open.filter((p) => p.name.includes(y)).sort((a, b) => (a.lowestPriceCents ?? 0) - (b.lowestPriceCents ?? 0))[0] ?? null;
  return { y2027: pick("2027"), y2026: pick("2026") };
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const { y2027, y2026 } = dayBoxes(data.cards);
  const m = (c: number | null | undefined) => money(c ?? null, r.market);
  const us = r.market === "US";
  const soon = data.today < RELEASE;
  const over = us && y2027?.lowestPriceCents != null ? y2027.lowestPriceCents - US_RETAIL_CENTS : null;
  const rows = [
    y2027 && { key: "2027", label: "Pokémon Day 2027 Collection", p: y2027 },
    y2026 && { key: "2026", label: "Pokémon Day 2026 Collection", p: y2026 },
  ].filter((x): x is { key: string; label: string; p: ProductCardData } => Boolean(x));
  return {
    intro: (
      <Lede>
        The Pokémon Day 2027 Collection {soon ? "is" : "came"} out on <strong>29 January 2027</strong>
        {us && " at a US retail price of US$14.99"}
        {y2027 ? (
          <>
            ; {soon ? "pre-orders start" : "stores’ prices start"} at <strong>{m(y2027.lowestPriceCents)}</strong> in {r.inName}
            <OnDay iso={data.checked} />
            {over != null && over > 0 ? <>, {m(over)} over that</> : null}.{" "}
          </>
        ) : (
          <>
            . No store in {r.inName} {soon ? "is taking orders for it" : "has it in stock"} right now.{" "}
          </>
        )}
        {!us && "Its US retail price is US$14.99. "}
        Inside: three booster packs, a stamped foil Pikachu promo, a coin and a Pokémon TCG Live code.{" "}
        <Link href={guideHref(r, "how-to-preorder-pokemon-tcg")} className={LINK}>
          How pre-orders work →
        </Link>
      </Lede>
    ),
    sections: [
      {
        id: "prices-today",
        title: `Pokémon Day Collection prices in ${r.inName} today`,
        live: true,
        body: (
          <>
            <Prose>
              <p>
                The 2027 box&rsquo;s cheapest open listing in {r.inName}, beside last year&rsquo;s Pokémon Day 2026 Collection for scale, with what each works out to per pack (both hold{" "}
                {PACKS} booster packs).
              </p>
            </Prose>
            <LiveBlock r={r} checked={data.checked}>
              {rows.length === 0 ? (
                <p className="text-sm leading-6 text-muted">Neither Pokémon Day box is listed in {r.inName} right now.</p>
              ) : (
                <StackTable
                  caption={`Pokémon Day Collections in ${r.inName} today`}
                  head={["Box", "From", "Per pack", "Listed at"]}
                  rows={rows.map((v) => ({
                    key: v.key,
                    highlight: v.key === "2027",
                    th: (
                      <Link href={productHref(r, v.p)} prefetch={false} className="font-semibold text-brand underline-offset-2 hover:underline">
                        {v.label}
                      </Link>
                    ),
                    cells: [
                      <span key="p" className="font-semibold">{m(v.p.lowestPriceCents)}</span>,
                      <span key="pp">{m(Math.round(v.p.lowestPriceCents! / PACKS))}</span>,
                      <span key="w" className="text-muted">{whereText(v.p)}</span>,
                    ],
                  }))}
                />
              )}
            </LiveBlock>
          </>
        ),
      },
      {
        id: "whats-inside",
        title: "What is in the box",
        body: (
          <>
            <Prose>
              <ul>
                <li><strong>Three Pokémon TCG booster packs.</strong></li>
                <li><strong>A foil Pikachu promo card</strong> with a special Pokémon Day stamp, only in this box.</li>
                <li><strong>A collectible coin</strong> and a code card for Pokémon TCG Live.</li>
              </ul>
              <p>
                Pokémon Day itself is 27 February, the anniversary of the first games; the box comes out a month before it. The stamped Pikachu is the reason to buy it: three packs on
                their own cost less as loose packs or in a booster bundle.
              </p>
            </Prose>
            <Note>
              Contents, date and the US$14.99 US retail price from{" "}
              <a href={SOURCE.url} rel="noopener">
                {SOURCE.label}
              </a>
              , reporting The Pokémon Company International&rsquo;s announcement.
            </Note>
          </>
        ),
      },
      {
        id: "pre-order-or-wait",
        title: "Pre-order now or wait for release?",
        body: (
          <Prose>
            <ul>
              <li>
                <strong>Pay close to retail, not far over it.</strong> A small box like this is stocked widely on release day, by game stores and big retailers alike. A pre-order well over
                {us ? " US$14.99" : " its retail price"} is a store charging for certainty you may not need.
              </li>
              <li>
                <strong>Pre-order</strong> if you want the promo on day one, or for a gift, and a store you trust is close to retail.
              </li>
              <li>
                <strong>Wait</strong> if you only want the packs: a <Link href={guideHref(r, "cheapest-way-to-buy-pokemon-packs")}>booster bundle is usually the cheapest way to buy packs</Link>.
              </li>
              <li>
                <strong>Last year&rsquo;s box</strong> is still sold; its price today shows what stores ask once a Pokémon Day box has been out for a year.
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
                <>Check the year: the 2026 and 2027 boxes have different promo cards.</>,
                <>Check it is the English box. Other-language Pokémon Day sets are different products.</>,
                <>Add delivery: on a small box, postage can be a large part of the price.</>,
                <>Check when the store charges your card and whether you can cancel a pre-order.</>,
              ]}
            />
            <NextLinks
              links={[
                ...rows.map((v) => ({ href: productHref(r, v.p), label: `${v.label}: every store`, icon: "tag" as const })),
                { href: guideHref(r, "cheapest-way-to-buy-pokemon-packs"), label: "The cheapest way to buy Pokémon packs", icon: "arrow-right" as const },
              ]}
            />
            <Note>Prices are each store&rsquo;s listed price, excluding shipping, read about twice a day.</Note>
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Pokemon Day 2027 Collection", label: "Pokémon Day 2027 Collection" },
        links: [
          { href: guideHref(r, "how-to-preorder-pokemon-tcg"), label: "How to pre-order Pokémon TCG" },
          ...(r.region === "us" ? [{ href: guideHref(r, "pokemon-tcg-msrp"), label: "Pokémon TCG retail prices" }] : []),
        ],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
