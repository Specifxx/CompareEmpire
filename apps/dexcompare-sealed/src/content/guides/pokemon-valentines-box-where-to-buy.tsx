// Guide: where to buy the Pokémon TCG Valentine's Box (daily idea of 27 December 2026, picked by the owner). Every US shop we read sold
// out of it at about its US$14.99 retail price weeks before release, and it resells for several times that: the reader's question is
// "is anyone selling it at retail, and if not, what do I do?". Stock and prices are the region's own rows for the one product
// (data.ts: productPage). Date and US retail price: product-releases.ts (ICv2's calendar); contents: the product's listing as quoted by
// PocketMonsters.net. Cards (30 December 2026, when searches for the box jumped tenfold in two days): PokéBeach's list of 29 December, read
// off opened boxes; The Pokémon Company has printed none, and the guide says so. The big retailers' own prices are the ones named pages
// read on 27 and 28 December: we do not read those shops. No forecast of any price.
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
const CARDS_SOURCE = { label: "PokéBeach", url: "https://www.pokebeach.com/2026/12/pokemon-tcg-valentines-box-cards-to-feature-new-heart-holofoils-full-product-details" };
const RETAIL_SOURCE = { label: "FlipFlip", url: "https://flipflip.com/news/pokemon-valentines-box-2027-price-where-to-buy" };

/** The cards as PokéBeach listed them on 29 December 2026: name, the set it is reprinted from, and whether it is one of the ten holos. */
export const VALENTINE_CARDS: readonly { name: string; from: string; holo?: true }[] = [
  { name: "Pikachu", from: "Ascended Heroes", holo: true },
  { name: "Eevee", from: "Delta Reign", holo: true },
  { name: "Sylveon", from: "Prismatic Evolutions", holo: true },
  { name: "Jigglypuff", from: "Phantasmal Flames", holo: true },
  { name: "Togekiss", from: "Ascended Heroes", holo: true },
  { name: "Tapu Lele", from: "Surging Sparks", holo: true },
  { name: "Latias", from: "Temporal Forces", holo: true },
  { name: "Latios", from: "Surging Sparks", holo: true },
  { name: "Zacian", from: "Phantasmal Flames", holo: true },
  { name: "Enamorus", from: "Delta Reign", holo: true },
  { name: "Roselia", from: "Temporal Forces" },
  { name: "Roserade", from: "Temporal Forces" },
  { name: "Shaymin", from: "Destined Rivals" },
  { name: "Sprigatito", from: "Delta Reign" },
  { name: "Fuecoco", from: "Surging Sparks" },
  { name: "Quaxly", from: "Surging Sparks" },
  { name: "Alomomola", from: "Black Bolt" },
  { name: "Clefairy", from: "Perfect Order" },
  { name: "Togepi", from: "Ascended Heroes" },
  { name: "Smoochum", from: "Surging Sparks" },
  { name: "Spritzee", from: "Perfect Order" },
  { name: "Oricorio", from: "Surging Sparks" },
  { name: "Alcremie", from: "Phantasmal Flames" },
  { name: "Diancie", from: "Stellar Crown" },
  { name: "Falinks", from: "Stellar Crown" },
  { name: "Tinkaton", from: "Mega Evolution" },
  { name: "Jangmo-o", from: "Delta Reign" },
  { name: "Stufful", from: "Mega Evolution" },
  { name: "Tandemaus", from: "Surging Sparks" },
];

/** US retailers' own prices as FlipFlip read them on 27 December 2026. */
const BIG_RETAILERS: readonly [string, string, string][] = [
  ["Target", "US$14.99", "Out of stock"],
  ["Best Buy", "US$14.99", "Coming soon"],
  ["Walmart", "US$15.97", "Out of stock"],
  ["GameStop", "US$69.99", "Pre-order"],
];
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
            <OnDay iso={data.checked} /> is <strong>{m(low.priceCents)}</strong>. US retail is {retail}.{" "}
          </>
        ) : (
          <>
            US retail is <strong>{retail}</strong>, and {soldOut.length ? `all ${shops(soldOut.length)} we found with it in ${r.inName} were sold out` : `no store we check in ${r.inName} had it`}
            <OnDay iso={data.checked} />.{" "}
          </>
        )}
        The box {soon ? "comes" : "came"} out on <strong>15 January 2027</strong>
        {asked ? <>, and the stores that sold out asked {asked}</> : null}. {soon ? "Do not pay a reseller’s price before then." : ""} Opened boxes show 30 different cards, ten of them in a new heart holofoil.{" "}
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
        id: "card-list",
        title: "Card list: 30 cards, ten heart holofoils",
        body: (
          <>
            <Prose>
              <p>
                Every card is a reprint with a heart-eyed Pikachu stamp, and the ten holos have a new foil pattern of heart outlines. Each three-card pack is said to hold one holo, so one box of 20 packs should
                come close to the full list. Buy it for the packs to give away: these are commons, uncommons and rares from sets you may already have, not chase cards.
              </p>
            </Prose>
            <StackTable
              caption="Pokémon Valentine’s Box 2027 card list: the cards seen so far, holos first"
              head={["Card", "Reprinted from", "Finish"]}
              rows={VALENTINE_CARDS.map((c) => ({
                key: c.name,
                highlight: c.holo === true,
                th: <span className="font-semibold">{c.name}</span>,
                cells: [c.from, c.holo ? "Heart holofoil" : "Not foil"],
              }))}
            />
            <Note>
              From opened boxes, as listed by{" "}
              <a href={CARDS_SOURCE.url} rel="noopener">
                {CARDS_SOURCE.label}
              </a>{" "}
              on 29 December 2026. That is {VALENTINE_CARDS.length} of the 30: the last one could not be made out and may be Togetic. The Pokémon Company has not printed a list of its own.
            </Note>
          </>
        ),
      },
      {
        id: "at-retail",
        title: "How to get one near retail",
        body: (
          <>
            {us && soon ? (
              <>
                <StackTable
                  caption="Pokémon Valentine’s Box at the big US retailers on 27 December 2026"
                  head={["Retailer", "Price", "Stock that day"]}
                  rows={BIG_RETAILERS.map(([name, price, stock]) => ({ key: name, th: <span className="font-semibold">{name}</span>, cells: [price, stock] }))}
                />
                <Note>
                  As read by{" "}
                  <a href={RETAIL_SOURCE.url} rel="noopener">
                    {RETAIL_SOURCE.label}
                  </a>
                  . We compare independent stores and do not read these four, so check them yourself.
                </Note>
              </>
            ) : null}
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
                  <strong>Check who the seller is.</strong> On Walmart and Amazon, other sellers list the same box on the same page at their own price.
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
                These are not normal booster packs from a set, so do not work out a price per pack against a <Link href={typeHref(r, "booster-bundle")}>booster bundle</Link>.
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
