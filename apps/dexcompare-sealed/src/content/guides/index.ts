// The guides: evergreen, plain-English answers to what people ask before they buy Pokémon sealed product, each backed by the
// site's own data. A guide is a typed module, not MDX: src/content/guides/<slug>.tsx holds its prose and its live blocks, which
// render the region's current prices at ISR time (src/content/guides/data.ts). This file is the registry. It is pure (no
// database, no React), so the sitemap (src/lib/sitemap.ts) and the tests read it as it stands.
//
// The writing rules (tests/guides.test.ts checks what can be checked):
//   • Facts come only from packs.ts (pack counts, attributed as "pack counts from the publisher's product listings, as recorded
//     in our data"), rrp.ts (US MSRP, always with RRP_NOTE), sets.ts (names, release dates, the sets sold without a booster box),
//     type-about.ts (what a product holds) and the live loaders. A retailer guide's come from retailers.ts: one source a claim.
//   • No pull rates, expected value, investment, trend or "best time to buy" claims, no quotes, no invented dates or numbers.
//   • Live numbers say "today" or "right now", with when the prices were checked. Nothing may match BANNED_COPY.
//   • `published` and `updated` are editorial dates, set by hand when a guide is written or substantively edited. They are never
//     the data refresh time: that is the byline's "prices checked". The one exception is a `ranked` guide (ranked.ts, 2026-12-23): its
//     whole list is redone from the prices at every read, so its page says "Updated" on the day they were read.
//
// ADDING A GUIDE: an entry here, a module beside this file (export `outline` and `Body`, see kit.tsx), its line in modules.ts and,
// if it needs data, a case in data.ts (scoped, capped reads only: src/lib/db.ts). The page, the index, the sitemap and the
// tests pick it up from here.
import type { Region, RegionInfo } from "../../lib/regions";
import { REGION_LIST, X_DEFAULT_REGION } from "../../lib/regions";
import { titleIn } from "../../lib/regional-copy";
import { detailIndexed } from "../../lib/index-tiers";
import type { TypeKey } from "../../lib/sealed-title";
import type { RetailerSlug } from "./retailers";

export type GuideSlug =
  | RetailerSlug
  | "pokemon-black-friday-2026"
  | "pokemon-boxing-day-sales-2026"
  | "pokemon-after-christmas-sales-2026"
  | "how-many-packs-in-pokemon-products"
  | "booster-box-vs-etb-vs-booster-bundle"
  | "are-pokemon-booster-boxes-worth-it"
  | "pokemon-sealed-products-explained"
  | "pokemon-tcg-msrp"
  | "how-to-preorder-pokemon-tcg"
  | "whats-in-a-pokemon-elite-trainer-box"
  | "pokemon-center-etb-vs-elite-trainer-box"
  | "cheapest-way-to-buy-pokemon-packs"
  | "where-to-buy-pokemon-cards-online"
  | "how-to-avoid-resealed-pokemon-products"
  | "pokemon-build-and-battle-box"
  | "where-to-buy-pokemon-cards-australia"
  | "pokemon-mega-evolution-sealed-price-guide"
  | "pokemon-chaos-rising-vs-perfect-order"
  | "pokemon-booster-box-vs-etb-value"
  | "is-pokemon-card-grading-worth-it"
  | "how-to-check-pokemon-card-value"
  | "ebay-vs-australian-stores-pokemon-fees"
  | "pokemon-tcg-market-wrap"
  | "pokemon-tcg-2027-release-dates"
  | "pokemon-tcg-2026-in-sets"
  | "cheapest-pokemon-booster-box"
  | "pokemon-booster-box-price-australia"
  | "delta-reign-booster-box-price"
  | "phantasmal-flames-booster-box-price"
  | "destined-rivals-booster-box-price"
  | "black-bolt-booster-box-price"
  | "astral-radiance-booster-box-price"
  | "brilliant-stars-booster-box-price"
  | "lost-origin-booster-box-price"
  | "temporal-forces-booster-box-price"
  | "twilight-masquerade-booster-box-price"
  | "surging-sparks-booster-box-price"
  | "pitch-black-booster-box-price"
  | "journey-together-booster-box-price"
  | "paradox-rift-booster-box-price"
  | "delta-reign-chase-cards"
  | "delta-reign-card-list"
  | "delta-reign-booster-box-vs-etb"
  | "delta-reign-elite-trainer-box"
  | "pitch-black-chase-cards"
  | "best-pokemon-elite-trainer-boxes-australia"
  | "pokemon-tcg-gift-guide-australia"
  | "pokemon-tcg-christmas-gift-guide"
  | "pokemon-tcg-stocking-stuffers"
  | "best-pokemon-tcg-product-for-beginners"
  | "flowing-fists-mega-lucario-z"
  | "flowing-fists-vs-delta-reign"
  | "pokemon-case-vs-booster-boxes"
  | "flowing-fists-booster-box-vs-etb"
  | "flowing-fists-card-gallery"
  | "pokemon-day-2027-collection"
  | "pokemon-valentines-box-where-to-buy"
  | "30th-celebration-chase-cards"
  | "chaos-rising-chase-cards"
  | "perfect-order-chase-cards"
  | "ascended-heroes-chase-cards"
  | "phantasmal-flames-chase-cards"
  | "mega-evolution-chase-cards"
  | "pokemon-legendary-stadium-cards"
  | "every-mega-evolution-pokemon-ex"
  | "jensen-huang-nvidia-pokemon-card-prices"
  | "30th-celebration-price-per-pack"
  | "30th-celebration-ultra-premium-collection-day-vs-night"
  | "chaos-rising-booster-box-price"
  | "perfect-order-booster-box-price"
  | "pokemon-ultra-premium-collections-compared"
  | "will-30th-celebration-etb-triple"
  | "best-pokemon-booster-boxes-to-buy"
  | "best-pokemon-elite-trainer-boxes-to-buy"
  | "pokemon-card-rarity-symbols"
  | "how-to-spot-fake-pokemon-cards"
  | "pokemon-card-condition-guide"
  | "pokemon-sealed-prices-december-2026";

export interface Guide {
  slug: GuideSlug;
  /** The H1, the Article headline and the <title>. With " | DexCompare" it should fit in 65 characters; past that it goes out as title.absolute. */
  title: string;
  /** Meta description, Article description and the index card's text: at most 160 characters. */
  description: string;
  /** The index card's eyebrow: two or three words. */
  kicker: string;
  /** Editorial dates (YYYY-MM-DD). */
  published: string;
  updated: string;
  /** Where the guide is offered: every region, or a list (the MSRP guide is US-only: rrp.ts has no other region's list price). */
  regions: "all" | readonly Region[];
  /** A list ranked anew from every read of the prices (ranked.ts): its page's title names the country and the month of that read
   *  (guidePageTitle), and that day is its "Updated". */
  ranked?: true;
  /** Where Google is asked to index it, when narrower than the indexed regions (guideIndexed): the other copies stay live, noindex,
   *  their own canonical, no hreflang, out of the sitemap (2026-12-04, page scorecard: the AU copy of the Pokémon Center ETB guide). */
  indexRegions?: readonly Region[];
  /** What the guide is about: the types (TypeKey) and sets (sets.ts slugs) its Related block links to. */
  topic: { types?: readonly TypeKey[]; sets?: readonly string[] };
  /** How one big chain sells Pokémon cards (retailers.ts): grouped first on the guides index. The chain's name there. */
  retailer?: string;
  /** About one moment (a sale, a holiday, a piece of news): not offered as the next thing to read (nearGuides). */
  dated?: true;
  /** The guide's one eBay strip: the feed it asks for (type:<type slug> cascades to sealed) and its heading. */
  ebay: { context: "sealed" | `type:${string}`; heading: string };
  /** The tools it pairs with (src/content/tools slugs): the Related block links them. */
  tools?: readonly string[];
  /** A hand-made cover (public/guide-covers/<slug>.jpg, 1200×630, real prices on the day it was written): the guide's og:image and its
   *  thumbnail on the home and index when set; otherwise the built /og/guides/<slug> card (2026-12-17). */
  thumb?: { src: string; alt: string };
  /** The people who wrote it, for the byline and the Article's author (a news-led article; owner, 2026-11-19). Unset: the site's
   *  owners, SITE_AUTHORS (guideAuthors, 2026-12-11). */
  authors?: readonly string[];
}

/** The two people who run DexCompare (the about page names them). Every guide's byline and Article author names people, not the
 *  brand (owner, 2026-12-11, ahead of the December core update: "who wrote this" is a trust signal). */
export const SITE_AUTHORS: readonly string[] = ["Bill", "George"];

/** A guide's byline: its own authors, else the site's owners. */
export function guideAuthors(g: Pick<Guide, "authors">): readonly string[] {
  return g.authors?.length ? g.authors : SITE_AUTHORS;
}

export const GUIDES: readonly Guide[] = [
  {
    slug: "pokemon-card-rarity-symbols",
    title: "Pokémon Card Rarity Symbols: What Each Star Means",
    description: "Circle, diamond, star: what every Pokémon card rarity symbol means, how to read the number and set code, and what each rarity sells for today.",
    kicker: "Card basics",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: "all",
    topic: { types: ["booster-box", "booster-pack", "booster-bundle"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["card-value", "set-checklist"],
  },
  {
    slug: "how-to-spot-fake-pokemon-cards",
    title: "How to Spot Fake Pokémon Cards: 8 Quick Checks",
    description: "Hold it beside a real card and check the back, the accent on Pokémon, the small print and the texture. Eight checks for fakes, and what to do next.",
    kicker: "Card basics",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: "all",
    topic: { types: ["booster-box", "booster-pack", "etb"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["card-value", "value-checker"],
  },
  {
    slug: "pokemon-card-condition-guide",
    title: "Pokémon Card Condition Guide: NM, LP, MP, HP, DMG",
    description: "What Near Mint, Lightly Played and Damaged mean on a Pokémon card, how to check yours in two minutes, and how TCGplayer, Cardmarket and eBay differ.",
    kicker: "Card basics",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: "all",
    topic: { types: ["booster-box", "booster-pack", "etb"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["card-value", "grading-value-calculator", "trade-calculator"],
  },
  {
    slug: "pokemon-sealed-prices-december-2026",
    dated: true,
    // US prices: offered everywhere, indexed in the US only, as the other US price records.
    indexRegions: ["us"],
    title: "Pokémon Box Prices in December: Japanese Fell, English Rose",
    description: "Japanese Pokémon booster boxes fell 5% in US stores in December 2026 while English boxes rose 3%. Box by box, with both prices.",
    kicker: "Price record",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: "all",
    topic: { types: ["booster-box"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "best-pokemon-booster-boxes-to-buy",
    title: "Best Pokémon Booster Boxes to Buy Right Now",
    description: "Pokémon booster boxes ranked by today's price per pack, among boxes plenty of stores have in stock. Plus picks for chase cards and the next set.",
    kicker: "Ranked today",
    published: "2026-12-23",
    updated: "2026-12-23",
    // Not the UAE: no store there has a booster box in stock.
    regions: ["us", "uk", "ca", "au", "eu", "nz", "sg"],
    ranked: true,
    topic: { types: ["booster-box", "booster-box-case"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "best-pokemon-elite-trainer-boxes-to-buy",
    title: "Best Pokémon Elite Trainer Boxes to Buy Right Now",
    description: "Pokémon Elite Trainer Boxes ranked by today's price per pack, with picks for a big chase card, the Pokémon Center version and the next set.",
    kicker: "Ranked today",
    published: "2026-12-23",
    updated: "2026-12-23",
    // Australia has its own guide (best-pokemon-elite-trainer-boxes-australia); New Zealand and Singapore have too few to rank.
    regions: ["us", "uk", "ca", "eu"],
    ranked: true,
    topic: { types: ["etb", "pc-etb"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "flowing-fists-vs-delta-reign",
    title: "Pokémon Flowing Fists vs Delta Reign: Which to Buy",
    description: "Pokémon Flowing Fists or Delta Reign? Today's booster box, ETB and bundle prices side by side, the price per pack, and who should pre-order.",
    kicker: "Set comparison",
    published: "2026-12-22",
    updated: "2026-12-22",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["flowing-fists", "delta-reign"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "pokemon-case-vs-booster-boxes",
    title: "How Many Boxes in a Pokémon Case, and Is a Case Cheaper?",
    description: "A Pokémon case holds 6 booster boxes, 10 ETBs or 25 bundles. See today's case prices against the same number of single boxes, set by set.",
    kicker: "Buying guide",
    published: "2026-12-22",
    updated: "2026-12-22",
    regions: "all",
    topic: { types: ["booster-box-case", "etb-case", "booster-bundle-case"], sets: [] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "how-many-packs-in-pokemon-products",
    title: "How many packs are in a Pokémon booster box, ETB or bundle?",
    description: "Pack counts for every Pokémon TCG sealed product, from booster boxes and cases to ETBs, bundles and Build & Battle, with what a pack costs today.",
    kicker: "Pack counts",
    published: "2026-10-14",
    updated: "2026-10-14",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle", "pc-etb", "build-battle"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
  },
  {
    slug: "booster-box-vs-etb-vs-booster-bundle",
    title: "Pokémon booster box vs ETB vs booster bundle",
    description: "What a Pokémon booster box, Elite Trainer Box and booster bundle each hold, what a pack costs in each today, and which one suits how you buy.",
    kicker: "Comparison",
    published: "2026-10-14",
    updated: "2026-10-14",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "are-pokemon-booster-boxes-worth-it",
    title: "Are Pokémon booster boxes worth it? The cost per pack",
    description: "What a Pokémon booster box holds, and what each pack costs against a bundle or single packs of the same set today, so you can decide for yourself.",
    kicker: "Buying a box",
    published: "2026-10-14",
    updated: "2026-10-14",
    regions: "all",
    topic: { types: ["booster-box", "booster-bundle", "booster-pack"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
  },
  {
    slug: "pokemon-sealed-products-explained",
    title: "Pokémon TCG sealed products explained",
    description: "Every kind of Pokémon TCG sealed product, from booster boxes and Elite Trainer Boxes to tins and collections: what each holds, and what's in stock today.",
    kicker: "Product types",
    published: "2026-10-14",
    updated: "2026-10-14",
    regions: "all",
    topic: { types: ["booster-box", "etb", "collection", "tin"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
  },
  {
    slug: "pokemon-tcg-msrp",
    title: "Pokémon TCG MSRP: US list prices for sealed product",
    description: "The US MSRP of Pokémon TCG booster packs, boxes, bundles and Elite Trainer Boxes for Scarlet & Violet and Mega Evolution, against today's prices.",
    kicker: "US list prices",
    published: "2026-10-14",
    updated: "2026-10-14",
    regions: ["us"],
    topic: { types: ["booster-box", "etb", "booster-bundle", "pc-etb"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "how-to-preorder-pokemon-tcg",
    title: "How to pre-order Pokémon TCG sets",
    description: "What a Pokémon TCG pre-order means, how to compare pre-order prices across stores, what to check before you pay, and which sets you can pre-order now.",
    kicker: "Pre-orders",
    published: "2026-10-14",
    updated: "2026-10-14",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
  },
  {
    slug: "whats-in-a-pokemon-elite-trainer-box",
    title: "What’s in a Pokémon Elite Trainer Box?",
    description: "Everything inside a Pokémon Elite Trainer Box: how many packs by series, the extras, the sets that differ, and the cheapest ETB of each new set today.",
    kicker: "Elite Trainer Boxes",
    published: "2026-10-15",
    updated: "2026-10-15",
    regions: "all",
    topic: { types: ["etb", "pc-etb", "etb-case"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-center-etb-vs-elite-trainer-box",
    title: "Pokémon Center ETB vs Elite Trainer Box: the difference",
    description: "A Pokémon Center Elite Trainer Box against the retail ETB: the extra packs, the promo, and what a pack costs in each today, set by set.",
    kicker: "Pokémon Center ETBs",
    published: "2026-10-15",
    updated: "2026-10-15",
    regions: "all",
    // Pokémon Center sells to the US, the UK and Canada; the AU copy ranked 74 on 155 impressions with no click (2026-11-30 scorecard).
    indexRegions: ["us", "uk", "ca"],
    topic: { types: ["pc-etb", "etb"] },
    ebay: { context: "type:pokemon-center-elite-trainer-boxes", heading: "Pokémon Center ETBs on eBay" },
  },
  {
    slug: "cheapest-way-to-buy-pokemon-packs",
    title: "Cheapest Pokémon Packs Today: Price Per Pack, Ranked",
    description: "Which Pokémon TCG product gives the cheapest pack today? Booster boxes, bundles, ETBs and loose packs ranked by price per pack, from live store prices.",
    kicker: "Price per pack",
    published: "2026-10-15",
    updated: "2026-10-15",
    regions: "all",
    topic: { types: ["booster-box", "booster-bundle", "etb", "booster-pack"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
  },
  {
    slug: "where-to-buy-pokemon-cards-online",
    title: "Where to buy Pokémon cards online: sealed product",
    description: "The independent stores that sell Pokémon TCG sealed product online in your region, who has the most in stock today, and what to check before you order.",
    kicker: "Where to buy",
    published: "2026-10-15",
    updated: "2026-10-15",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle", "collection"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
  },
  {
    slug: "pokemon-black-friday-2026",
    dated: true,
    title: "Pokémon TCG Black Friday 2026: the prices to beat",
    description: "Pokémon TCG Black Friday and Cyber Monday 2026: the newest sets’ booster boxes, ETBs and bundles at the cheapest store today, and five checks before you pay.",
    kicker: "Black Friday",
    published: "2026-11-07",
    updated: "2026-11-07",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
  },
  // Boxing Day where people shop it, after-Christmas in the US (boxing-day-sales.tsx). Each country's copy has its own prices and shops,
  // so each keeps its own page in search (GUIDE_PER_COUNTRY).
  {
    slug: "pokemon-boxing-day-sales-2026",
    dated: true,
    title: "Pokémon TCG Boxing Day Sales 2026: Worth It?",
    description: "Are the Pokémon card Boxing Day sales worth it? Today’s booster box, ETB and bundle prices against Black Friday, and which card shops have a sale.",
    kicker: "Boxing Day",
    published: "2026-12-25",
    updated: "2026-12-25",
    regions: ["au", "uk", "ca", "nz"],
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
  },
  {
    slug: "pokemon-after-christmas-sales-2026",
    dated: true,
    title: "Pokémon After-Christmas Sales 2026: Cheaper Than Black Friday?",
    description: "Pokémon card after-Christmas sales, checked: today’s booster box, ETB and bundle prices against what they cost over Black Friday weekend.",
    kicker: "After Christmas",
    published: "2026-12-25",
    updated: "2026-12-25",
    regions: ["us"],
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
  },
  {
    slug: "how-to-avoid-resealed-pokemon-products",
    title: "How to avoid resealed or fake Pokémon sealed product",
    description: "How to spot a resealed or fake Pokémon booster box or ETB: what to check on the listing, the price and the wrap, with today’s typical prices to compare.",
    kicker: "Buying safely",
    published: "2026-10-15",
    updated: "2026-10-15",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
  },
  {
    // The growth pack's Build & Battle piece (2026-10-16). Its eBay strip is generic sealed: Build & Battle Boxes have no feed of
    // their own (ebay-import.ts TYPE_FEEDS), and a type context without one would show only the compact CTA.
    slug: "pokemon-build-and-battle-box",
    title: "Pokémon Delta Reign Build & Battle Box: price and contents",
    description: "How much a Pokémon Delta Reign Build & Battle Box costs today, what’s inside, how it’s used at a Prerelease, and what a pack costs against a bundle or ETB.",
    kicker: "Build & Battle",
    published: "2026-10-16",
    updated: "2026-10-16",
    regions: "all",
    topic: { types: ["build-battle", "booster-bundle", "etb", "build-battle-stadium"], sets: ["delta-reign"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
  },
  {
    // The SEO release (2026-10-21): eight guides, each linked to the tools (src/content/tools) and to set and type pages.
    slug: "where-to-buy-pokemon-cards-australia",
    title: "Where to buy Pokémon cards in Australia: sealed stores",
    description: "The Australian stores selling Pokémon TCG sealed product online, who has the most in stock today, prices in A$ with GST, and what to check before you order.",
    kicker: "Australia",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: ["au"],
    topic: { types: ["booster-box", "etb", "booster-bundle", "collection"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["value-checker", "selling-fee-calculator", "trade-calculator"],
  },
  {
    slug: "pokemon-mega-evolution-sealed-price-guide",
    title: "Pokémon Mega Evolution sealed price guide",
    description: "Every Mega Evolution set's booster box, Elite Trainer Box and bundle at today's cheapest store price, with the price per pack and release dates.",
    kicker: "Mega Evolution",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["mega-evolution", "phantasmal-flames", "ascended-heroes", "perfect-order", "chaos-rising", "pitch-black", "30th-celebration", "delta-reign"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-chaos-rising-vs-perfect-order",
    title: "Chaos Rising or Perfect Order? Which Pokémon Set Is Cheaper",
    description: "Chaos Rising or Perfect Order? Each set's booster box, ETB and bundle price today, the price per pack, which set is cheaper and how many stores have them.",
    kicker: "Set comparison",
    published: "2026-10-21",
    updated: "2026-11-25",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["chaos-rising", "perfect-order"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-booster-box-vs-etb-value",
    title: "Pokémon booster box vs ETB: value per pack, set by set",
    description: "For each recent Pokémon set, today's cheapest booster box and Elite Trainer Box per pack, and what the ETB's extras have to be worth to you.",
    kicker: "Box or ETB",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: "all",
    topic: { types: ["booster-box", "etb", "pc-etb"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "is-pokemon-card-grading-worth-it",
    title: "Is grading Pokémon cards worth it? Do the maths first",
    description: "When grading a Pokémon card pays and when it doesn't: the costs, the break-even graded price, and how to check the numbers for your own card.",
    kicker: "Grading",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: "all",
    topic: { types: ["booster-pack", "booster-box", "etb"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["grading-value-calculator", "selling-fee-calculator", "value-checker"],
  },
  {
    slug: "how-to-check-pokemon-card-value",
    title: "How to Check Pokémon Card Value, Step by Step",
    description: "Free, step by step: check what a Pokémon card is worth from sold listings and condition, and what sealed product is worth from today's store prices.",
    kicker: "Valuing cards",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["card-value", "value-checker", "trade-calculator", "grading-value-calculator"],
  },
  {
    slug: "ebay-vs-australian-stores-pokemon-fees",
    title: "eBay vs Australian stores: Pokémon fees and costs",
    description: "What buying or selling Pokémon cards costs on eBay Australia against an Australian store: eBay's fees, postage, GST, and today's store prices.",
    kicker: "Fees in Australia",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: ["au"],
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["selling-fee-calculator", "value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-tcg-market-wrap",
    title: "Pokémon TCG market wrap: this week in sealed",
    description: "This week in Pokémon sealed: sets releasing and just out, today's cheapest box, ETB and bundle of each, deals under the median, and new listings.",
    kicker: "Weekly wrap",
    published: "2026-10-21",
    updated: "2026-10-21",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-tcg-2027-release-dates",
    title: "Pokémon TCG 2027 release dates, and when to preorder",
    description: "Every Pokémon TCG release dated for 2027 so far, today's Flowing Fists prices, and what waiting after release did to the price of the last set.",
    kicker: "What is coming",
    published: "2026-12-29",
    updated: "2026-12-29",
    regions: ["us"],
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["flowing-fists", "delta-reign"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "pokemon-tcg-2026-in-sets",
    title: "Pokémon TCG in 2026: the Mega Evolution year, set by set",
    description: "Every 2026 English set with its release date and today's cheapest box, ETB and bundle, the release cadence since 2020, and what the publisher has dated next.",
    kicker: "The year in sets",
    published: "2026-11-04",
    updated: "2026-11-04",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["delta-reign", "30th-celebration", "pitch-black", "chaos-rising", "perfect-order", "ascended-heroes"] },
    ebay: { context: "sealed", heading: "Sealed Pokémon on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  // The SEO sprint (2026-10-23): one guide per search query, each from the region's live booster-box rows.
  {
    slug: "cheapest-pokemon-booster-box",
    title: "Cheapest Pokémon Booster Box Today: Price per Pack by Set",
    description: "Every Pokémon booster box in stock today ranked by price, with the price per pack, the cheapest box of each recent set, and what to check before you buy.",
    kicker: "Cheapest box",
    published: "2026-10-23",
    updated: "2026-10-23",
    regions: "all",
    topic: { types: ["booster-box", "booster-box-case"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-booster-box-price-australia",
    title: "Pokémon booster box prices in Australia today",
    description: "What a Pokémon booster box costs in Australia today, set by set: the cheapest in-stock box at Australian stores, the price per pack, and pre-orders.",
    kicker: "Australia",
    published: "2026-10-23",
    updated: "2026-10-23",
    regions: ["au"],
    topic: { types: ["booster-box"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "selling-fee-calculator"],
  },
  {
    slug: "delta-reign-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Delta Reign booster box price, store by store",
    description: "What the Pokémon TCG Delta Reign booster box, Elite Trainer Box and booster bundle cost today, store by store, with the price per pack and the release date.",
    kicker: "Delta Reign",
    published: "2026-10-23",
    updated: "2026-10-23",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["delta-reign", "pitch-black"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  // The set booster box price guides (2026-11-05): set-booster-box-price.tsx, one per set with a "<set> booster box price" query.
  {
    slug: "phantasmal-flames-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Phantasmal Flames booster box price today",
    description: "What the Pokémon TCG Phantasmal Flames booster box, Elite Trainer Box and booster bundle cost today, store by store, with the price per pack.",
    kicker: "Phantasmal Flames",
    published: "2026-11-05",
    updated: "2026-11-05",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["phantasmal-flames", "mega-evolution"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "destined-rivals-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Destined Rivals booster box price today",
    description: "What the Pokémon TCG Destined Rivals booster box, Elite Trainer Box and booster bundle cost today, store by store, with the price per pack and Journey Together.",
    kicker: "Destined Rivals",
    published: "2026-11-05",
    updated: "2026-11-05",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["destined-rivals", "journey-together"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "black-bolt-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Black Bolt booster box price today",
    description: "The Black Bolt booster box is Japanese: English Black Bolt never had one. Today's prices for it, the Elite Trainer Box and the booster bundle, store by store.",
    kicker: "Black Bolt",
    published: "2026-11-05",
    updated: "2026-12-22",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["black-bolt", "white-flare"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  // Search Recovery (2026-11-29): Sword & Shield sets people still search for by box and ETB, with no page of their own.
  {
    slug: "astral-radiance-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Astral Radiance booster box and ETB price",
    description: "What the Pokémon TCG Astral Radiance booster box, Elite Trainer Box and booster bundle cost today, store by store, with the price per pack.",
    kicker: "Astral Radiance",
    published: "2026-11-29",
    updated: "2026-11-29",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["astral-radiance", "brilliant-stars"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "brilliant-stars-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Brilliant Stars booster box price today",
    description: "What the Pokémon TCG Brilliant Stars booster box, Elite Trainer Box and booster bundle cost today, store by store, with the price per pack.",
    kicker: "Brilliant Stars",
    published: "2026-11-29",
    updated: "2026-11-29",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["brilliant-stars", "fusion-strike"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "surging-sparks-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Surging Sparks booster box price and best value",
    description: "What the Pokémon Surging Sparks booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Stellar Crown.",
    kicker: "Surging Sparks",
    published: "2026-11-30",
    updated: "2026-11-30",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["surging-sparks", "stellar-crown"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pitch-black-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Pitch Black booster box price and best value",
    description: "What the Pokémon Pitch Black booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Chaos Rising.",
    kicker: "Pitch Black",
    published: "2026-12-02",
    updated: "2026-12-02",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["pitch-black", "chaos-rising"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "chaos-rising-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Chaos Rising booster box price and best value",
    description: "What the Pokémon Chaos Rising booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Perfect Order.",
    kicker: "Chaos Rising",
    published: "2026-12-07",
    updated: "2026-12-07",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["chaos-rising", "perfect-order"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "perfect-order-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Perfect Order booster box price and best value",
    description: "What the Pokémon Perfect Order booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Phantasmal Flames.",
    kicker: "Perfect Order",
    published: "2026-12-07",
    updated: "2026-12-07",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["perfect-order", "phantasmal-flames"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "journey-together-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Journey Together booster box price and best value",
    description: "What the Pokémon Journey Together booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Surging Sparks.",
    kicker: "Journey Together",
    published: "2026-12-02",
    updated: "2026-12-02",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["journey-together", "surging-sparks"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "paradox-rift-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Paradox Rift booster box price and best value",
    description: "What the Pokémon Paradox Rift booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Obsidian Flames.",
    kicker: "Paradox Rift",
    published: "2026-12-02",
    updated: "2026-12-02",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["paradox-rift", "obsidian-flames"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "twilight-masquerade-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Twilight Masquerade booster box price and best value",
    description: "What the Pokémon Twilight Masquerade booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Temporal Forces.",
    kicker: "Twilight Masquerade",
    published: "2026-11-30",
    updated: "2026-11-30",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["twilight-masquerade", "temporal-forces"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "temporal-forces-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Temporal Forces booster box price and best value",
    description: "What the Pokémon Temporal Forces booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Paradox Rift.",
    kicker: "Temporal Forces",
    published: "2026-11-30",
    updated: "2026-11-30",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["temporal-forces", "paradox-rift"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "lost-origin-booster-box-price",
    // Out of Google, live and linked (2026-12-11): the product page owns "<set> booster box price".
    indexRegions: [],
    title: "Pokémon Lost Origin booster box price and best value",
    description: "What the Pokémon Lost Origin booster box, ETB and booster bundle cost today, the price per pack, and how it compares with Astral Radiance.",
    kicker: "Lost Origin",
    published: "2026-11-30",
    updated: "2026-11-30",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["lost-origin", "astral-radiance"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  // The set-reveal guides (2026-10-24): the publisher's announced cards for the newest sets, tied to which sealed product to buy.
  {
    slug: "delta-reign-chase-cards",
    title: "Pokémon Delta Reign chase cards: the Mega ex",
    description: "The Pokémon TCG Delta Reign chase cards the publisher has revealed, led by Mega Rayquaza ex, and which booster box, ETB or bundle to buy today.",
    kicker: "Delta Reign",
    published: "2026-10-24",
    updated: "2026-10-24",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["delta-reign", "pitch-black"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "delta-reign-card-list",
    title: "Pokémon Delta Reign card list and secret rares",
    description: "What the Pokémon TCG Delta Reign card list holds so far: the card counts, special illustration rares and Mega ex announced, with today's sealed prices.",
    kicker: "Delta Reign",
    published: "2026-10-24",
    updated: "2026-10-24",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["delta-reign", "pitch-black"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "delta-reign-elite-trainer-box",
    title: "Pokémon Delta Reign ETB: price, stock and restocks",
    description: "Where the Pokémon Delta Reign Elite Trainer Box is in stock today, store by store, which stores take wave 2 and 3 pre-orders, and the price per pack.",
    kicker: "Delta Reign",
    published: "2026-11-23",
    updated: "2026-11-23",
    regions: "all",
    topic: { types: ["etb", "booster-box", "booster-bundle"], sets: ["delta-reign"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "delta-reign-booster-box-vs-etb",
    title: "Pokémon Delta Reign booster box vs ETB: which?",
    description: "Delta Reign booster box or Elite Trainer Box? What each holds, what a pack costs in each today, and which suits how you buy Pokémon TCG.",
    kicker: "Delta Reign",
    published: "2026-10-24",
    updated: "2026-10-24",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["delta-reign", "pitch-black"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pitch-black-chase-cards",
    title: "Pokémon Pitch Black chase cards: the Mega ex",
    description: "The Pokémon TCG Pitch Black chase cards: Mega Darkrai ex, Mega Zeraora ex and more, and which Pitch Black box, ETB or bundle to buy today.",
    kicker: "Pitch Black",
    published: "2026-10-24",
    updated: "2026-10-24",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["pitch-black", "chaos-rising"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "best-pokemon-elite-trainer-boxes-australia",
    title: "Best Pokémon Elite Trainer Boxes to buy in Australia",
    description: "Which Pokémon Elite Trainer Box to buy in Australia today: the cheapest per pack, the most widely stocked, each set's cheapest ETB and the Pokémon Center ETBs.",
    kicker: "Australia",
    published: "2026-10-26",
    updated: "2026-10-26",
    regions: ["au"],
    topic: { types: ["etb", "pc-etb"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-tcg-gift-guide-australia",
    dated: true,
    title: "Pokémon TCG gift guide for Australia, by budget",
    description: "Pokémon TCG gifts in stock at Australian stores today, by budget: blisters and tins under A$50, bundles, ETBs, boxes, and what each one holds.",
    kicker: "Gift guide",
    published: "2026-10-26",
    updated: "2026-10-26",
    regions: ["au"],
    topic: { types: ["booster-bundle", "etb", "tin", "collection", "build-battle", "booster-box", "blister"] },
    ebay: { context: "sealed", heading: "Pokémon sealed on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "pokemon-tcg-christmas-gift-guide",
    dated: true,
    title: "Pokémon TCG Christmas gift guide, by budget",
    description: "Pokémon TCG Christmas gifts in stock at stores today, by budget: blisters and tins, bundles, ETBs, boxes, and what each one holds.",
    kicker: "Gift guide",
    published: "2026-11-10",
    updated: "2026-11-10",
    regions: ["us", "uk", "ca"],
    topic: { types: ["booster-bundle", "etb", "tin", "collection", "build-battle", "booster-box", "blister"] },
    ebay: { context: "sealed", heading: "Pokémon sealed on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "pokemon-tcg-stocking-stuffers",
    dated: true,
    title: "Pokémon TCG stocking stuffers: cheap gifts in stock now",
    description: "Small Pokémon TCG gifts in stock today: booster packs, blisters and tins, in two budgets, with what to check before you order for Christmas.",
    kicker: "Gift guide",
    published: "2026-12-03",
    updated: "2026-12-03",
    regions: ["us", "uk", "ca"],
    topic: { types: ["booster-pack", "blister", "tin", "booster-bundle", "build-battle", "collection"] },
    ebay: { context: "sealed", heading: "Pokémon sealed on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "best-pokemon-tcg-product-for-beginners",
    title: "Best Pokémon TCG product for beginners",
    description: "Where a new player should start with the Pokémon TCG: battle decks, Build & Battle boxes, bundles and tins, with today's cheapest in-stock prices.",
    kicker: "Beginner's guide",
    published: "2026-11-01",
    updated: "2026-11-01",
    regions: "all",
    topic: { types: ["deck", "build-battle", "booster-bundle", "tin"] },
    ebay: { context: "type:decks", heading: "Pokémon decks on eBay" },
    tools: ["value-checker"],
  },
  // The set guides (2026-11-03): one per set of the Mega Evolution series, its chase cards and what is new, from the publisher's
  // announcements (set-reveal.tsx REVEALS, sourced there), plus two explainers: Legendary Stadiums and every Mega ex so far.
  // December 2026 batch (2026-12-17): two buyer-question guides, the winning shape (A vs B, "what is it / is it worth it").
  {
    slug: "flowing-fists-booster-box-vs-etb",
    title: "Pokémon Flowing Fists booster box vs ETB: which to buy",
    description: "Flowing Fists booster box or Elite Trainer Box? Pack counts, price per pack and what each holds, with today's pre-order prices at stores.",
    kicker: "Flowing Fists",
    published: "2026-12-17",
    updated: "2026-12-17",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["flowing-fists"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker"],
    thumb: { src: "/guide-covers/flowing-fists-booster-box-vs-etb.jpg", alt: "Flowing Fists booster box vs Elite Trainer Box: US pre-order prices and price per pack, 17 December 2026" },
  },
  {
    slug: "pokemon-valentines-box-where-to-buy",
    title: "Pokémon Valentine's Box 2027: card list and price",
    description: "The Pokémon Valentine's Box is out 15 January 2027 at US$14.99. All the cards seen so far, the heart holofoils, and which stores have it today.",
    kicker: "Valentine's Box",
    published: "2026-12-27",
    updated: "2026-12-30",
    regions: "all",
    topic: { types: ["collection"] },
    ebay: { context: "sealed", heading: "Pokémon boxes on eBay" },
    tools: ["value-checker"],
  },
  {
    slug: "pokemon-day-2027-collection",
    title: "Pokémon Day 2027 collection: what's inside and price",
    description: "The Pokémon Day 2027 collection: 3 packs, a stamped foil Pikachu promo and a coin, US$14.99 MSRP, out 29 January. Today's pre-order prices.",
    kicker: "Pokémon Day",
    published: "2026-12-17",
    updated: "2026-12-17",
    regions: "all",
    topic: { types: ["collection"] },
    ebay: { context: "sealed", heading: "Pokémon Day collections on eBay" },
    tools: ["value-checker"],
    thumb: { src: "/guide-covers/pokemon-day-2027-collection.jpg", alt: "Pokémon Day 2027 collection: US pre-order price, MSRP and packs inside, 17 December 2026" },
  },
  {
    slug: "flowing-fists-card-gallery",
    title: "Pokémon Flowing Fists card list and chase cards",
    description: "Every Pokémon TCG Flowing Fists card seen so far, large and sharp: Mega Lucario Z ex, the secret rares and the Japanese Aura Seeker cards behind the set.",
    kicker: "Flowing Fists",
    published: "2026-12-30",
    updated: "2026-12-30",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["flowing-fists"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "flowing-fists-mega-lucario-z",
    title: "Pokémon Flowing Fists: Mega Lucario Z ex and what we know",
    description: "Pokémon TCG Flowing Fists, the first set of 2027 (6 February): Mega Lucario Z ex, its Japanese source set Aura Seeker, and how to pre-order.",
    kicker: "Flowing Fists",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["flowing-fists", "delta-reign"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "30th-celebration-chase-cards",
    title: "Pokémon 30th Celebration chase cards: the Pikachu rares",
    description: "Pokémon TCG 30th Celebration: the 30 Pikachu rares, the new Futuristic rare, the returning classics, every product's promos and today's prices.",
    kicker: "30th Celebration",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["30th-celebration", "pitch-black"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "30th-celebration-price-per-pack",
    title: "Pokémon 30th Celebration: the best value product per pack",
    description: "30th Celebration has no booster box. Every product it comes in, priced at stores today and ranked by price per pack: ETB, bundle, ex Box, tins and collections.",
    kicker: "30th Celebration",
    published: "2026-11-20",
    updated: "2026-11-20",
    regions: "all",
    topic: { types: ["etb", "booster-bundle"], sets: ["30th-celebration"] },
    ebay: { context: "sealed", heading: "Pokémon 30th Celebration on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "30th-celebration-ultra-premium-collection-day-vs-night",
    title: "Pokémon 30th Celebration Ultra-Premium Collection: Day or Night?",
    description: "The Day and Night Ultra-Premium Collections hold the same 30 packs. What differs, what each costs at stores today, and which one to buy.",
    kicker: "30th Celebration",
    published: "2026-12-07",
    updated: "2026-12-07",
    regions: "all",
    topic: { types: ["etb", "booster-bundle"], sets: ["30th-celebration"] },
    ebay: { context: "sealed", heading: "Pokémon 30th Celebration on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-ultra-premium-collections-compared",
    title: "Pokémon Ultra-Premium Collections compared: which to buy",
    description: "Every Pokémon Ultra-Premium Collection in stock today, current boxes against collector boxes, what the newest two hold, and which one to buy.",
    kicker: "Collector boxes",
    published: "2026-12-13",
    updated: "2026-12-13",
    regions: "all",
    topic: { types: ["upc", "etb"], sets: ["30th-celebration"] },
    ebay: { context: "type:ultra-premium-collections", heading: "Ultra-Premium Collections on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "chaos-rising-chase-cards",
    title: "Pokémon Chaos Rising chase cards: the Mega ex",
    description: "Pokémon TCG Chaos Rising chase cards: Mega Greninja ex, Mega Floette ex and the other Mega ex, the set's rarity counts, and which product to buy today.",
    kicker: "Chaos Rising",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["chaos-rising", "perfect-order"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "perfect-order-chase-cards",
    title: "Pokémon Perfect Order chase cards: the Mega ex",
    description: "Pokémon TCG Perfect Order chase cards: Mega Zygarde ex, Mega Starmie ex and more, the rarity counts, and which Perfect Order box or ETB to buy today.",
    kicker: "Perfect Order",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["perfect-order", "ascended-heroes"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "ascended-heroes-chase-cards",
    title: "Pokémon Ascended Heroes chase cards: 13 Mega ex",
    description: "Pokémon TCG Ascended Heroes: Mega Dragonite ex and 12 more Mega ex, the new Mega attack rare, why there is no booster box, and today's ETB prices.",
    kicker: "Ascended Heroes",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["ascended-heroes", "phantasmal-flames"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "phantasmal-flames-chase-cards",
    title: "Pokémon Phantasmal Flames chase cards: Mega Charizard X",
    description: "Pokémon TCG Phantasmal Flames chase cards: Mega Charizard X ex, Mega Gengar ex and more, and what its booster box, ETB and bundle cost today.",
    kicker: "Phantasmal Flames",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["phantasmal-flames", "mega-evolution"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "mega-evolution-chase-cards",
    title: "Pokémon Mega Evolution set chase cards: the first Mega ex",
    description: "The first Mega Evolution set's chase cards: Mega Lucario ex, Mega Gardevoir ex and the rest of its 10 Mega ex, the rarity counts, and today's sealed prices.",
    kicker: "Mega Evolution",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["mega-evolution", "black-bolt"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "pokemon-legendary-stadium-cards",
    title: "Pokémon Legendary Stadium cards explained (Delta Reign)",
    description: "How Delta Reign's Legendary Stadiums work: two half cards played as one Stadium, the three Stadiums and what they do, and what Delta Reign costs today.",
    kicker: "New mechanic",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["delta-reign", "pitch-black"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "every-mega-evolution-pokemon-ex",
    title: "Every Pokémon Mega Evolution ex so far, set by set",
    description: "Every Mega Evolution Pokémon ex announced in the Pokémon TCG's Mega Evolution series, set by set, how Mega ex work, and each set's cheapest box today.",
    kicker: "Mega Evolution",
    published: "2026-11-03",
    updated: "2026-11-03",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-bundle"], sets: ["mega-evolution", "phantasmal-flames", "ascended-heroes", "perfect-order", "chaos-rising", "pitch-black", "delta-reign", "flowing-fists"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
  },
  {
    slug: "jensen-huang-nvidia-pokemon-card-prices",
    dated: true,
    // Out of Google, live and linked (2026-12-11, ahead of the December core update): a tech-news story off the site's topic.
    indexRegions: [],
    title: "Jensen Huang left NVIDIA. What happens to Pokémon card prices?",
    description: "Jensen Huang quit as NVIDIA's CEO on 12 Nov 2026. We checked our Pokémon sealed prices the week before and after, then ran three what-if scenarios.",
    kicker: "Market news",
    published: "2026-11-19",
    updated: "2026-11-19",
    regions: "all",
    topic: { types: ["booster-box", "etb", "booster-pack"] },
    ebay: { context: "type:booster-boxes", heading: "Pokémon booster boxes on eBay" },
    tools: ["value-checker", "trade-calculator"],
    authors: ["Bill", "George"],
  },
  {
    slug: "will-30th-celebration-etb-triple",
    // A data-led analysis on US prices (owner, 2026-12-20): offered everywhere, indexed in the US only, where its numbers are.
    indexRegions: ["us"],
    title: "Will the Pokémon 30th Celebration ETB triple by 2028?",
    description: "We lined up 23 Pokémon ETBs from our own price records to estimate the 30th Celebration ETB's price in December 2028. Charts, method and odds.",
    kicker: "Price analysis",
    published: "2026-12-20",
    updated: "2026-12-20",
    regions: "all",
    topic: { types: ["etb", "pc-etb", "booster-bundle"], sets: ["30th-celebration"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
    tools: ["value-checker"],
    authors: ["Bill", "George"],
  },
  // How the big chains sell Pokémon cards (owner, 2027-01-02): one layout (retailer-kit.tsx), sourced facts (retailers.ts).
  {
    slug: "pokemon-cards-at-target",
    title: "How to Buy Pokémon Cards at Target: Drawings and Limits",
    description: "How Target’s Pokémon drawings work, what winners have to do in 24 hours, purchase limits, and which stores have the boxes in stock today.",
    kicker: "Retailer guide",
    retailer: "Target",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["us"],
    topic: { types: ["etb", "booster-bundle", "tin"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-at-walmart",
    title: "How to Buy Pokémon Cards at Walmart: Drawings and Queue",
    description: "Walmart’s one-hour Pokémon drawings and evening queue drops, step by step, the limit of five, and what the same boxes cost elsewhere today.",
    kicker: "Retailer guide",
    retailer: "Walmart",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["us"],
    topic: { types: ["etb", "booster-bundle", "booster-box"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-at-best-buy",
    title: "How to Buy Pokémon Cards at Best Buy: Invites and Tickets",
    description: "How Best Buy’s booster box invitations and launch-day tickets work, the limit on each product, and today’s prices at other US stores.",
    kicker: "Retailer guide",
    retailer: "Best Buy",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["us"],
    topic: { types: ["booster-box", "etb", "booster-bundle"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-at-gamestop",
    title: "How to Buy Pokémon Cards at GameStop: Prices and Returns",
    description: "When GameStop takes Pokémon pre-orders, why cards can’t go back, what Pro changes, and how its prices compare with other stores today.",
    kicker: "Retailer guide",
    retailer: "GameStop",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["us"],
    topic: { types: ["etb", "upc", "booster-box"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-at-costco-and-sams-club",
    title: "How to Buy Pokémon Cards at Costco and Sam’s Club",
    description: "How Costco’s random line and Sam’s Club’s Plus drops work, the limits on each, and how to tell if a two-pack beats two single boxes.",
    kicker: "Retailer guide",
    retailer: "Costco and Sam’s Club",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["us"],
    topic: { types: ["upc", "collection", "etb"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "how-to-buy-from-pokemon-center",
    title: "How to Buy From Pokémon Center: Queue and Invitations",
    description: "How the Pokémon Center queue and email invitations work, when a pre-order charges your card, and what the standard boxes cost elsewhere today.",
    kicker: "Retailer guide",
    retailer: "Pokémon Center",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["us", "uk", "ca"],
    topic: { types: ["pc-etb", "etb"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-at-smyths",
    title: "How to Buy Pokémon Cards at Smyths: Limits and Launches",
    description: "How Smyths sells Pokémon cards in the UK: launch mornings, one-per-person limits, pre-order charges, and today’s prices at other UK shops.",
    kicker: "Retailer guide",
    retailer: "Smyths",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["uk"],
    topic: { types: ["etb", "booster-bundle", "booster-pack"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-at-argos",
    title: "How to Buy Pokémon Cards at Argos: Argos Drop Explained",
    description: "How the Argos Drop draw works in the app, who can enter, the 24 hours to buy if you win, and today’s prices at other UK shops.",
    kicker: "Retailer guide",
    retailer: "Argos",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["uk"],
    topic: { types: ["etb", "booster-bundle", "collection"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
  {
    slug: "pokemon-cards-amazon-uk-invitations",
    title: "Amazon UK Pokémon Card Invitations: How They Work",
    description: "How to request an Amazon UK invitation for Pokémon cards, how long you have to buy, who the seller is, and what other UK shops ask today.",
    kicker: "Retailer guide",
    retailer: "Amazon UK",
    published: "2027-01-02",
    updated: "2027-01-02",
    regions: ["uk"],
    topic: { types: ["etb", "booster-bundle", "collection"] },
    ebay: { context: "type:elite-trainer-boxes", heading: "Elite Trainer Boxes on eBay" },
  },
];

export const GUIDE_BY_SLUG: ReadonlyMap<string, Guide> = new Map(GUIDES.map((g) => [g.slug, g]));

/** The regions a guide is offered in, in REGION_LIST order (hreflang, the sitemap, the index pages). */
export function guideRegions(g: Guide): Region[] {
  return REGION_LIST.map((r) => r.region).filter((r) => g.regions === "all" || g.regions.includes(r));
}

/** Guides whose answer IS the country's own price: each copy says something else, and the American and Australian ones both rank. */
export const GUIDE_PER_COUNTRY: ReadonlySet<string> = new Set(["cheapest-pokemon-booster-box", "pokemon-boxing-day-sales-2026"]);

/**
 * ONE COPY OF A GUIDE FOR SEARCH (2026-12-25, DECISIONS.md "One page per guide"). Every country carries the same words, and Google showed
 * one or two copies of each, picked at random, at positions as far apart as 8 and 65. So a guide has one home copy, the US one; the
 * others stay live for visitors and name it as their canonical, which adds their links to it instead of splitting them. Null when a
 * guide has no home: it ranks the country's own prices (`ranked`) or answers with one of them (GUIDE_PER_COUNTRY), is offered in one
 * country, or is kept out of Google everywhere (`indexRegions: []`).
 */
export function guideHome(g: Guide): Region | null {
  const regions = guideRegions(g).filter((r) => !g.indexRegions || g.indexRegions.includes(r));
  if (g.ranked || GUIDE_PER_COUNTRY.has(g.slug) || guideRegions(g).length < 2 || !regions.length) return null;
  return regions.includes(X_DEFAULT_REGION) ? X_DEFAULT_REGION : regions[0];
}

/** Whether Google is asked to index the guide's copy in a region: the home copy alone when it has one; otherwise an indexed region
 *  (detailIndexed), and the guide's own indexRegions when it has them. */
export function guideIndexed(region: string, g: Guide): boolean {
  const home = guideHome(g);
  if (home) return home === region;
  return detailIndexed(region) && (!g.indexRegions || (g.indexRegions as readonly string[]).includes(region));
}

/** The guides offered in a region, in registry order. */
export function guidesFor(region: Region): Guide[] {
  return GUIDES.filter((g) => guideRegions(g).includes(region));
}

/** The guides offered in a region, newest first (by `published`; a later registry entry first on the same day): the guides index,
 *  the region home's and the landing page's "latest guides", so a crawler reaches every new post from the home page. */
export function latestGuides(region: Region, n = Infinity): Guide[] {
  const list = guidesFor(region);
  const at = new Map(list.map((g, i) => [g.slug, i]));
  return [...list].sort((a, b) => b.published.localeCompare(a.published) || at.get(b.slug)! - at.get(a.slug)!).slice(0, n);
}

const overlap = (a: readonly string[] = [], b: readonly string[] = []): number => {
  const both = a.filter((x) => b.includes(x)).length;
  return both ? both / new Set([...a, ...b]).size : 0;
};

/** The guides nearest to this one in a region: about the same sets first (one about no set in particular goes with the others like it),
 *  then about the same kinds of product, then the newest. */
export function nearGuides(guide: Guide, region: Region, n = 6): Guide[] {
  const { sets = [], types } = guide.topic;
  const near = ({ topic }: Guide) => (sets.length || topic.sets?.length ? 2 * overlap(sets, topic.sets) : 0.5) + overlap(types, topic.types);
  return latestGuides(region)
    .filter((g) => g.slug !== guide.slug && !g.dated)
    .map((g, i) => ({ g, i, at: near(g) }))
    .sort((a, b) => b.at - a.at || a.i - b.i)
    .slice(0, n)
    .map((x) => x.g);
}

/** The guide at /<region>/guides/<slug>, or null: an unknown slug, or a guide not offered in that region. */
export function guideFor(slug: string, region: Region): Guide | null {
  const g = GUIDE_BY_SLUG.get(slug);
  return g && guideRegions(g).includes(region) ? g : null;
}

/** The ranked guide about a product type in a region, or null: the type's own page links it. */
export const rankedGuideFor = (type: TypeKey, region: Region): Guide | null => guidesFor(region).find((g) => g.ranked && g.topic.types?.[0] === type) ?? null;

/** "December 2026": the month a day falls in, in UTC. */
const monthOf = (iso: string, month: "long" | "short" = "long"): string => new Date(iso).toLocaleDateString("en-US", { month, year: "numeric", timeZone: "UTC" });

/**
 * A guide's title on its own page in one country: the h1, the <title> and the Article headline. A ranked guide's carries the country and
 * the month the prices were read: "Best Pokémon Booster Boxes to Buy Right Now (December 2026)", "… to Buy in the UK (December 2026)".
 * People and assistants look for this year's list, and this one is redone at every read, so the month is the data's, never the clock's.
 * Everywhere else (cards, breadcrumb, links, the address) a guide keeps its plain title.
 */
export function guidePageTitle(g: Pick<Guide, "title" | "ranked">, r: Pick<RegionInfo, "region" | "name" | "inName" | "short" | "adjective">, checked: string | null): string {
  if (!g.ranked || !checked) return titleIn(g.title, r);
  const here = r.region === "us" ? g.title : g.title.replace(/ Right Now$/, ` in ${r.inName}`);
  const whole = `${here} (${monthOf(checked)})`;
  return whole.length <= 65 ? whole : `${here} (${monthOf(checked, "short")})`;
}

/** The <title>: the template adds " | DexCompare" (13 characters) when the whole still fits in 65; otherwise the title alone. */
export function guideMetaTitle(title: string): string | { absolute: string } {
  return title.length + " | DexCompare".length <= 65 ? title : { absolute: title };
}

/** A coming set's card gallery (data/launch/, lib/launches.ts), linked from its pre-order page. By set code. */
export const SET_GALLERIES: Readonly<Record<string, GuideSlug>> = { me7: "flowing-fists-card-gallery" };
