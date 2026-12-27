// Guide: where to buy the Pokémon TCG Valentine's Box (daily idea of 27 December 2026, picked by the owner). Every US shop we read sold
// out of it at about its US$14.99 retail price weeks before release, and it resells for several times that: the reader's question is
// "is anyone selling it at retail, and if not, what do I do?". Stock and prices are the region's own rows for the one product
// (data.ts: productPage). Date and US retail price: product-releases.ts (ICv2's calendar); contents: the product's listing as quoted by
// PocketMonsters.net. The promo cards going round are a leak, so the guide says that no card list is out. No forecast of any price.
import Link from "next/link";
import { ALERT_SITE_KEY } from "@/lib/alert-feed";
import type { OfferView } from "@/lib/data";
import { money } from "@/lib/format";
import { NearRetailAlert } from "@/components/NearRetailAlert";
import { nearRetailCeiling } from "@/lib/near-retail";
import { PRODUCT_RELEASES } from "@/lib/product-releases";
import type { RegionInfo } from "@/lib/regions";
import { offerStock } from "@/lib/sealed-offers";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, OnDay, productHref, Prose, StackTable, typeHref, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-valentines-box-where-to-buy")!;
const RELEASE = PRODUCT_RELEASES.find((p) => p.key === "valentines-box-2027")!;
const LINK = "font-semibold text-brand hover:underline";
const CONTENTS = { label: "PocketMonsters.net", url: "https://pocketmonsters.net/news/9677" };

/** Pure: who has it now (stores and TCGplayer, cheapest first) and what the sold-out shops asked for it (cheapest first). */
export function valentinesStock(offers: readonly OfferView[], now: number): { open: OfferView[]; soldOut: OfferView[] } {
  const by = (a: OfferView, b: OfferView) => a.priceCents - b.priceCents;
  const open = offers.filter((o) => offerStock(o, now) === "open").sort(by);
  const has = new Set(open.map((o) => o.store));
  return { open, soldOut: offers.filter((o) => !o.marketplace && !has.has(o.store) && !o.inStock).sort(by) };
}

const shops = (n: number) => `${n} ${n === 1 ? "store" : "stores"}`;

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const now = data.checked ? Date.parse(data.checked) : Date.now();
  const product = data.product ?? null;
  const { open, soldOut } = valentinesStock(product?.offers ?? [], now);
  const m = (c: number) => money(c, r.market);
  const us = r.market === "US";
  const soon = data.today < RELEASE.releaseDate;
  const retail = "US$14.99";
  const low = open[0] ?? null;
  const least = soldOut[0] ?? null;
  const most = soldOut[soldOut.length - 1] ?? null;
  const asked = least && most ? (least.priceCents === most.priceCents ? m(least.priceCents) : `${m(least.priceCents)} to ${m(most.priceCents)}`) : null;
  const overRetail = us && low ? low.priceCents / RELEASE.msrpCents! : null;
  const href = product ? productHref(r, product) : null;
  const ceiling = nearRetailCeiling(RELEASE.msrpCents!);
  return {
    intro: (
      <Lede>
        {low ? (
          <>
            The cheapest one in {r.inName}
            <OnDay iso={data.checked} /> is <strong>{m(low.priceCents)}</strong> at {low.storeName}. US retail is {retail}.{" "}
          </>
        ) : (
          <>
            US retail is <strong>{retail}</strong>, and {soldOut.length ? `all ${shops(soldOut.length)} we found with it in ${r.inName} were sold out` : `no store we check in ${r.inName} had it`}
            <OnDay iso={data.checked} />.{" "}
          </>
        )}
        The box {soon ? "comes" : "came"} out on <strong>15 January 2027</strong>
        {asked ? <>, and the stores that sold out asked {asked}</> : null}. {soon ? "Do not pay a reseller’s price before then." : ""}{" "}
        {href ? (
          <Link href={href} className={LINK}>
            Every store’s price →
          </Link>
        ) : null}
      </Lede>
    ),
    sections: [
      {
        id: "in-stock",
        title: `Who has it in ${r.inName} today`,
        live: true,
        body: (
          <>
            <LiveBlock r={r} checked={data.checked}>
              {open.length + soldOut.length === 0 ? (
                <p className="text-sm leading-6 text-muted">No store we check in {r.inName} lists the Valentine’s Box right now.</p>
              ) : (
                <StackTable
                  caption={`Pokémon Valentine’s Box in ${r.inName} today: open and sold-out listings`}
                  head={["Store", "Price", "Stock"]}
                  rows={[...open.slice(0, 8), ...soldOut.slice(0, 12)].map((o, i) => ({
                    key: `${o.store}-${i}`,
                    highlight: i < Math.min(open.length, 8),
                    th: <span className="font-semibold">{o.storeName}</span>,
                    cells: [
                      <span key="p" className={i < Math.min(open.length, 8) ? "font-semibold" : "text-muted"}>
                        {m(o.priceCents)}
                      </span>,
                      <span key="s" className="text-muted">
                        {i < Math.min(open.length, 8) ? (soon ? "Taking orders" : "In stock") : "Sold out"}
                      </span>,
                    ],
                  }))}
                />
              )}
            </LiveBlock>
            {overRetail != null && overRetail >= 1.5 ? (
              <Prose>
                <p>
                  That is {overRetail.toFixed(1)} times the {retail} retail price. The sold-out rows show what shops asked while they still had it, which is the fairer guide to what it
                  should cost you.
                </p>
              </Prose>
            ) : low && asked ? (
              <Prose>
                <p>The sold-out rows show what other shops asked while they still had it: {asked}. Hold any open listing against that before you order.</p>
              </Prose>
            ) : null}
            {us && product?.id ? (
              <div className="my-6 max-w-md rounded-xl border border-line bg-surface p-4">
                <p className="mb-3 text-sm font-semibold text-ink">Get an email when a store has it near retail</p>
                <NearRetailAlert site={ALERT_SITE_KEY} productId={product.id} slug={product.slug} ceilingCents={ceiling} ceilingText={money(ceiling, "US")} />
              </div>
            ) : null}
            {!us && href ? <NextLinks links={[{ href, label: "Set a price alert on the product page", icon: "tag" }]} /> : null}
          </>
        ),
      },
      {
        id: "at-retail",
        title: "How to get one near retail",
        body: (
          <>
            <Checklist
              items={[
                <>
                  <strong>{soon ? "Wait for 15 January." : "Keep checking."}</strong> Sold out now means that a shop has used up its pre-orders. Shops that get more on or after release
                  day list it again.
                </>,
                <>
                  <strong>Ask your local card shop.</strong> Some sell a small box like this over the counter and never list it online.
                </>,
                <>
                  <strong>Look at the big retailers yourself.</strong> We compare independent stores and do not read stock at Pokémon Center, Target or Walmart.
                </>,
                <>
                  <strong>Know your limit first.</strong> {asked ? `In ${r.inName}, shops asked ${asked} before they sold out.` : `The US retail price is ${retail}.`}
                </>,
              ]}
            />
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
                <li>
                  <strong>20 small Collect &amp; Share booster packs</strong> with three cards in each, made to hand out.
                </li>
                <li>
                  <strong>Two sheets of To and From stickers</strong> for the packs.
                </li>
                <li>
                  <strong>Three sheets of stickers</strong> to decorate the box, which turns into a Valentine’s mailbox.
                </li>
              </ul>
              <p>
                These are not normal booster packs from a set, so do not work out a price per pack against a <Link href={typeHref(r, "booster-bundle")}>booster bundle</Link>. We have not found an official list of the cards inside.
                Lists going round are from a leak, so do not pay extra for a card you have only seen there.
              </p>
            </Prose>
            <Note>
              Contents from the product’s listing, as quoted by{" "}
              <a href={CONTENTS.url} rel="noopener">
                {CONTENTS.label}
              </a>
              . Release date and US retail price from{" "}
              <a href={RELEASE.source.url} rel="noopener">
                {RELEASE.source.label}
              </a>
              .
            </Note>
          </>
        ),
      },
      {
        id: "before-you-buy",
        title: "Before you order",
        body: (
          <>
            <Checklist
              items={[
                <>
                  <strong>For a class on 14 February,</strong> check the delivery date: a shop that ships from 15 January still leaves four weeks.
                </>,
                <>
                  <strong>One box or a case?</strong> Some listings are for a display or a case of several boxes. Read the title.
                </>,
                <>
                  <strong>Add delivery.</strong> On a box this small, postage can be a large part of the price.
                </>,
              ]}
            />
            <NextLinks
              links={[
                { href: typeHref(r, "collection"), label: "Every Pokémon collection box, by price", icon: "tag" },
                { href: guideHref(r, "pokemon-day-2027-collection"), label: "The Pokémon Day 2027 box, out two weeks later", icon: "calendar" },
                { href: guideHref(r, "how-to-preorder-pokemon-tcg"), label: "How Pokémon pre-orders work", icon: "arrow-right" },
              ]}
            />
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Pokemon Valentine's Day Box", label: "Pokémon Valentine’s Box" },
        links: [{ href: guideHref(r, "cheapest-way-to-buy-pokemon-packs"), label: "The cheapest way to buy Pokémon packs" }],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
