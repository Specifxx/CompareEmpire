// The guides (src/content/guides): the registry's rules, every body rendered as a crawler sees it on fixture data (the numbers it
// prints must be packs.ts's and rrp.ts's, its copy must never match BANNED_COPY or talk about pull rates, EV or investing, and it
// carries exactly one eBay unit plus, in the US only, one labelled TCGplayer link), and the old site's guide and blog redirects.
import { test } from "node:test";
import { EBAY_STRIPS_ON } from "../src/lib/ebay-ads";
import { TOOLS } from "../src/content/tools";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ProductCardData } from "../src/lib/data";
import { partsText } from "../src/lib/answer-lines";
import { readSet, setBySlug } from "../src/lib/card-prices-data";
import { findBannedCopy } from "../src/lib/copy-rules";
import { money } from "../src/lib/format";
import { packsFor, perPackCents } from "../src/lib/packs";
import { REGION_LIST, REGIONS, type Region } from "../src/lib/regions";
import { RRP_NOTE, seriesMsrpCents, usMsrpCents } from "../src/lib/rrp";
import { PRODUCT_TYPES, TYPE_BY_KEY, TYPE_BY_LABEL, TYPE_BY_SLUG } from "../src/lib/sealed-title";
import { TYPE_ABOUT } from "../src/lib/type-about";
import { SET_BY_CODE, SET_BY_SLUG, SETS } from "../src/lib/sets";
import { GUIDE_BY_SLUG, GUIDES, guideFor, guideMetaTitle, guideRegions, guidesFor, type GuideSlug } from "../src/content/guides";
import { emptyGuideData, type GuideData } from "../src/content/guides/data";
import { buildBattleSets, newestReleased, specialEtbSets, upcomingSets } from "../src/content/guides/facts";
import { GUIDE_MODULES } from "../src/content/guides/modules";
import { stripIndex } from "../src/content/guides/kit";
import { daysBetween, kitOf, perPackVerdict } from "../src/content/guides/pokemon-build-and-battle-box";
import { preorderGuide } from "../src/lib/preorder-guides";
import { TOOL_BY_SLUG } from "../src/content/tools";
import { setsAround } from "../src/lib/deals";

(globalThis as unknown as { React: typeof React }).React = React;

// ─── Fixtures ──────────────────────────────────────────────────────────────────

const TODAY = "2026-10-14";
const CHECKED = "2026-10-14T08:00:00.000Z";
const card = (setCode: string, productType: string, cents: number, stores = 3, marketplace = false): ProductCardData => ({
  slug: `${SET_BY_CODE.get(setCode)!.slug}-${productType.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  name: `${SET_BY_CODE.get(setCode)!.name} ${productType}`,
  productType,
  setCode,
  imageUrl: null,
  lowestPriceCents: cents,
  inStockStores: stores,
  listedStores: stores + 1,
  marketplaceOpen: marketplace,
  medianOpenCents: null,
  releaseDate: SET_BY_CODE.get(setCode)!.releaseDate,
});
/** The cheapest first, as the loaders return them. */
const sorted = (cards: ProductCardData[]) => [...cards].sort((a, b) => (a.lowestPriceCents ?? 0) - (b.lowestPriceCents ?? 0));

function fixture(slug: GuideSlug): GuideData {
  const d = emptyGuideData(TODAY, CHECKED);
  const released = newestReleased(TODAY, 4).map((s) => s.code);
  const headline = (code: string, base: number) =>
    sorted([
      ...(SET_BY_CODE.get(code)!.noBoosterBox ? [] : [card(code, "Booster Box", base * 36 - 1500, 12)]),
      card(code, "Elite Trainer Box", base * 9 + 900, 8, true),
      card(code, "Booster Bundle", base * 6 + 50, 5),
    ]);
  switch (slug) {
    case "how-many-packs-in-pokemon-products":
      return { ...d, sets: [released[0]], bySet: { [released[0]]: headline(released[0], 800) } };
    case "booster-box-vs-etb-vs-booster-bundle":
    case "pokemon-tcg-msrp":
    case "pokemon-black-friday-2026":
      return { ...d, sets: released, bySet: Object.fromEntries(released.map((c, i) => [c, headline(c, 700 + i * 40)])) };
    case "pokemon-boxing-day-sales-2026":
    case "pokemon-after-christmas-sales-2026": {
      const cards = [...headline(released[0], 700), ...headline(released[1], 740)];
      const rows = cards.map((c, i) => ({ slug: c.slug, then: c.lowestPriceCents! + (i - 1) * 500, now: c.lowestPriceCents!, stores: 9 - i }));
      return { ...d, cards, bf: { rows, same: 2, lower: 1, higher: 1, through: 20812 } };
    }
    case "are-pokemon-booster-boxes-worth-it": {
      const codes = newestReleased(TODAY, 3, (s) => !s.noBoosterBox).map((s) => s.code);
      const bySet = Object.fromEntries(
        codes.map((c, i) => [c, sorted([card(c, "Booster Box", 29900 - i * 1000), card(c, "Booster Bundle", 5995), card(c, "Sleeved Booster", 900), card(c, "Booster Pack", 850 + i * 25)])]),
      );
      return { ...d, sets: codes, bySet };
    }
    case "pokemon-sealed-products-explained":
      return {
        ...d,
        types: [
          { productType: "Booster Box", inStock: 52, preorder: 1, fromCents: 8082 },
          { productType: "Elite Trainer Box", inStock: 61, preorder: 1, fromCents: 2999 },
          { productType: "Tin", inStock: 457, preorder: 0, fromCents: 1100 },
          { productType: "Deck", inStock: 0, preorder: 2, fromCents: null },
        ],
      };
    case "how-to-preorder-pokemon-tcg": {
      const codes = upcomingSets(TODAY)
        .slice(0, 2)
        .map((s) => s.code);
      return { ...d, sets: codes, bySet: Object.fromEntries(codes.map((c) => [c, headline(c, 1000)])), openCount: Object.fromEntries(codes.map((c) => [c, 7])) };
    }
    case "whats-in-a-pokemon-elite-trainer-box":
      return { ...d, sets: released, bySet: Object.fromEntries(released.map((c, i) => [c, [card(c, "Elite Trainer Box", 5999 + i * 300, 9)]])) };
    case "pokemon-center-etb-vs-elite-trainer-box": {
      const codes = newestReleased(TODAY, 3, (s) => packsFor("pc-etb", s.code) != null).map((s) => s.code);
      return {
        ...d,
        sets: codes,
        bySet: Object.fromEntries(codes.map((c) => [c, sorted([card(c, "Elite Trainer Box", 5999, 9), card(c, "Pokémon Center Elite Trainer Box", 8999, 2)])])),
      };
    }
    case "cheapest-way-to-buy-pokemon-packs":
      return {
        ...d,
        cards: [
          card(released[0], "Booster Box", 21900, 12),
          card(released[1], "Booster Bundle", 4500, 6),
          card(released[0], "Elite Trainer Box", 6500, 9),
          card(released[2], "Booster Pack", 699, 20),
        ],
      };
    case "where-to-buy-pokemon-cards-online":
      return {
        ...d,
        stores: [
          { store: "acecollectibles", inStock: 210, listed: 340 },
          { store: "adventurers", inStock: 120, listed: 180 },
          { store: "no-such-store", inStock: 50, listed: 60 },
        ],
        types: [
          { productType: "Booster Box", inStock: 52, preorder: 1, fromCents: 8082 },
          { productType: "Elite Trainer Box", inStock: 61, preorder: 1, fromCents: 2999 },
          { productType: "Tin", inStock: 457, preorder: 0, fromCents: 1100 },
          { productType: "Deck", inStock: 0, preorder: 2, fromCents: null },
        ],
      };
    case "how-to-avoid-resealed-pokemon-products":
      return { ...d, sets: [released[0]], bySet: { [released[0]]: headline(released[0], 800).map((p) => ({ ...p, medianOpenCents: (p.lowestPriceCents ?? 0) + 1500 })) } };
    case "pokemon-build-and-battle-box": {
      // Delta Reign's on pre-order, three released sets' in stock, 30th Celebration with none; the comparison is Pitch Black's four products.
      const codes = buildBattleSets(TODAY).map((s) => s.code);
      return {
        ...d,
        sets: codes,
        bySet: { me6: [card("me6", "Build & Battle Box", 3999, 2, true)], me5: [card("me5", "Build & Battle Box", 2500, 15)], me4: [card("me4", "Build & Battle Box", 3799, 7)], me3: [card("me3", "Build & Battle Box", 3500, 7)] },
        cards: sorted([card("me5", "Build & Battle Box", 2500, 15), card("me5", "Booster Bundle", 3000, 16), card("me5", "Elite Trainer Box", 6499, 22), card("me5", "Booster Box", 15049, 21)]),
      };
    }
    // The SEO release's guides (2026-10-21).
    case "pokemon-cards-at-target":
    case "pokemon-cards-at-walmart":
    case "pokemon-cards-at-best-buy":
    case "pokemon-cards-at-gamestop":
    case "pokemon-cards-at-costco-and-sams-club":
    case "how-to-buy-from-pokemon-center":
    case "pokemon-cards-at-smyths":
    case "pokemon-cards-at-argos":
    case "pokemon-cards-amazon-uk-invitations":
      return { ...d, sets: [released[0]], bySet: { [released[0]]: headline(released[0], 800) } };
    case "where-to-buy-pokemon-cards-australia":
    case "ebay-vs-australian-stores-pokemon-fees":
      return {
        ...fixture("where-to-buy-pokemon-cards-online"),
        sets: [released[0]],
        bySet: { [released[0]]: headline(released[0], 800).map((p) => ({ ...p, medianOpenCents: (p.lowestPriceCents ?? 0) + 1500 })) },
      };
    case "pokemon-mega-evolution-sealed-price-guide": {
      const codes = SETS.filter((s) => s.series === "Mega Evolution").map((s) => s.code);
      return { ...d, sets: codes, bySet: Object.fromEntries(codes.filter((c) => c !== "me6").map((c, i) => [c, headline(c, 700 + i * 30)])) };
    }
    case "pokemon-chaos-rising-vs-perfect-order":
      return {
        ...d,
        sets: ["me4", "me3"],
        bySet: { me4: headline("me4", 760).map((p) => ({ ...p, medianOpenCents: (p.lowestPriceCents ?? 0) + 2000 })), me3: headline("me3", 720) },
        openCount: { me4: 14, me3: 11 },
      };
    case "flowing-fists-vs-delta-reign":
      return { ...d, sets: ["me7", "me6"], bySet: { me7: headline("me7", 760), me6: headline("me6", 700) }, openCount: { me7: 6, me6: 12 } };
    case "pokemon-case-vs-booster-boxes":
      return {
        ...d,
        sets: ["me6", "me5"],
        bySet: {
          me6: sorted([card("me6", "Booster Box", 15000, 21), card("me6", "Booster Box Case", 95000, 4), card("me6", "Elite Trainer Box", 5500, 20), card("me6", "Elite Trainer Box Case", 60000, 5)]),
          me5: sorted([card("me5", "Booster Box", 16500, 18), card("me5", "Booster Box Case", 95000, 6), card("me5", "Booster Bundle", 3000, 9)]),
        },
      };
    case "pokemon-booster-box-vs-etb-value": {
      const codes = newestReleased(TODAY, 8, (s) => !s.noBoosterBox).map((s) => s.code);
      return {
        ...d,
        sets: codes,
        bySet: Object.fromEntries(codes.slice(0, 6).map((c, i) => [c, sorted([card(c, "Booster Box", 21900 + i * 900, 10), card(c, "Elite Trainer Box", 6499 + i * 200, 8)])])),
      };
    }
    case "jensen-huang-nvidia-pokemon-card-prices":
    case "pokemon-card-rarity-symbols":
    case "how-to-spot-fake-pokemon-cards":
    case "pokemon-card-condition-guide":
    case "pokemon-sealed-prices-december-2026":
    case "is-pokemon-card-grading-worth-it":
      return { ...fixture("cheapest-way-to-buy-pokemon-packs") };
    case "how-to-check-pokemon-card-value":
      return {
        ...d,
        sets: [released[0]],
        bySet: { [released[0]]: headline(released[0], 800).map((p) => ({ ...p, medianOpenCents: (p.lowestPriceCents ?? 0) + 1500 })) },
        deals: [card(released[1], "Booster Box", 19900, 9), card(released[2], "Elite Trainer Box", 5499, 6)].map((p) => ({ ...p, medianOpenCents: (p.lowestPriceCents ?? 0) + 2500 })),
      };
    case "pokemon-tcg-2027-release-dates":
      return { ...d, sets: ["me7"], bySet: { me7: headline("me7", 760) } };
    case "pokemon-tcg-2026-in-sets": {
      const codes = ["me2pt5", "me3", "me4", "me5", "cel30", "me6"];
      return { ...d, sets: codes, bySet: Object.fromEntries(codes.map((c, i) => [c, headline(c, 760 + i * 30)])) };
    }
    case "pokemon-tcg-market-wrap": {
      const around = setsAround(TODAY);
      const soon = around.soon.map((s) => s.code);
      const recent = around.recent.map((s) => s.code);
      const codes = [...soon, ...recent];
      return {
        ...d,
        sets: codes,
        bySet: Object.fromEntries(codes.map((c, i) => [c, headline(c, 780 + i * 20)])),
        openCount: Object.fromEntries(codes.map((c, i) => [c, 6 + i])),
        deals: [card(released[1], "Booster Box", 19900, 9), card(released[2], "Booster Bundle", 3999, 7)].map((p) => ({ ...p, medianOpenCents: (p.lowestPriceCents ?? 0) + 2500 })),
        fresh: [card(released[0], "Collection", 3499, 3), card(released[0], "Tin", 2499, 4)],
      };
    }
    // The SEO sprint's guides (2026-10-23).
    case "cheapest-pokemon-booster-box":
    case "pokemon-booster-box-price-australia": {
      const codes = newestReleased(TODAY, 8, (s) => !s.noBoosterBox).map((s) => s.code);
      return {
        ...d,
        cards: sorted([
          ...codes.map((c, i) => card(c, "Booster Box", 19900 + i * 4100, 12 - i)),
          card(codes[0], "Booster Box", 24900, 2),
          ...upcomingSets(TODAY).filter((s) => !s.noBoosterBox).slice(0, 1).map((s) => card(s.code, "Booster Box", 21900, 6)),
        ]),
      };
    }
    case "delta-reign-booster-box-price":
      return {
        ...d,
        sets: ["me6", "me5"],
        bySet: {
          me6: sorted([card("me6", "Booster Box", 19990, 9), card("me6", "Elite Trainer Box", 8999, 11), card("me6", "Booster Bundle", 4999, 8), card("me6", "Build & Battle Box", 3999, 4)]),
          me5: sorted([card("me5", "Booster Box", 15049, 21), card("me5", "Elite Trainer Box", 6499, 22), card("me5", "Booster Bundle", 3000, 16)]),
        },
        openCount: { me6: 4 },
      };
    case "delta-reign-elite-trainer-box": {
      const o = (store: string, storeName: string, priceCents: number, title: string, inStock = true) => ({
        store, storeName, storeHost: `${store}.example`, title, url: `https://${store}.example/p`, priceCents, inStock, lastSeen: CHECKED, marketplace: false,
      });
      return {
        ...fixture("delta-reign-booster-box-price"),
        product: {
          slug: "delta-reign-elite-trainer-box",
          name: "Delta Reign Elite Trainer Box",
          offers: [
            o("alpha", "Alpha Games", 7499, "Pokemon TCG Delta Reign Elite Trainer Box"),
            o("beta", "Beta Cards", 8999, "(Wave 2 Pre-Order Ships in 2-4 weeks) Delta Reign ETB"),
            o("gamma", "Gamma Hobbies", 7999, "Delta Reign Elite Trainer Box (PREORDER - Release Date November 06, 2026)"),
            o("delta", "Delta TCG", 10500, "Delta Reign - ETB Preorder (limit 1)"),
            o("eps", "Epsilon", 6999, "Delta Reign Elite Trainer Box", false),
          ],
          stats: [
            { market: "US", lowestPriceCents: 6997, inStockStores: 89, listedStores: 120 },
            { market: "CA", lowestPriceCents: 8999, inStockStores: 70, listedStores: 107 },
            { market: "UK", lowestPriceCents: 5456, inStockStores: 7, listedStores: 20 },
            { market: "AU", lowestPriceCents: 12000, inStockStores: 18, listedStores: 39 },
            { market: "SG", lowestPriceCents: null, inStockStores: 0, listedStores: 10 },
          ],
        },
      };
    }
    case "delta-reign-chase-cards":
    case "delta-reign-card-list":
    case "delta-reign-booster-box-vs-etb":
      return fixture("delta-reign-booster-box-price");
    case "phantasmal-flames-booster-box-price":
    case "destined-rivals-booster-box-price":
    case "astral-radiance-booster-box-price":
    case "brilliant-stars-booster-box-price":
    case "surging-sparks-booster-box-price":
    case "twilight-masquerade-booster-box-price":
    case "temporal-forces-booster-box-price":
    case "pitch-black-booster-box-price":
    case "journey-together-booster-box-price":
    case "chaos-rising-booster-box-price":
    case "perfect-order-booster-box-price":
    case "paradox-rift-booster-box-price":
    case "lost-origin-booster-box-price": {
      const [code, other] = {
        "phantasmal-flames-booster-box-price": ["me2", "me1"],
        "destined-rivals-booster-box-price": ["sv10", "sv9"],
        "astral-radiance-booster-box-price": ["swsh10", "swsh9"],
        "brilliant-stars-booster-box-price": ["swsh9", "swsh8"],
        "lost-origin-booster-box-price": ["swsh11", "swsh10"],
        "temporal-forces-booster-box-price": ["sv5", "sv4"],
        "twilight-masquerade-booster-box-price": ["sv6", "sv5"],
        "surging-sparks-booster-box-price": ["sv8", "sv7"],
        "pitch-black-booster-box-price": ["me5", "me4"],
        "journey-together-booster-box-price": ["sv9", "sv8"],
        "chaos-rising-booster-box-price": ["me4", "me3"],
        "perfect-order-booster-box-price": ["me3", "me2"],
        "paradox-rift-booster-box-price": ["sv4", "sv3"],
      }[slug];
      return {
        ...d,
        sets: [code, other],
        bySet: {
          [code]: sorted([card(code, "Booster Box", 17990, 9), card(code, "Elite Trainer Box", 7999, 11), card(code, "Booster Bundle", 4499, 8), card(code, "Booster Pack", 549, 6)]),
          [other]: sorted([card(other, "Booster Box", 15049, 21), card(other, "Elite Trainer Box", 6499, 22), card(other, "Booster Bundle", 3000, 16)]),
        },
        openCount: { [code]: 4 },
      };
    }
    case "black-bolt-booster-box-price": {
      // Two sets with no English booster box, and Japan's boxes of the same names. A shop's own "Black Bolt Booster Box" is still in the
      // rows, as it is until the next import.
      const japanese = (code: string, name: string, cents: number, stores: number): ProductCardData => ({ ...card("zsv10pt5", "Japanese Booster Box", cents, stores), setCode: code, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") });
      return {
        ...d,
        sets: ["zsv10pt5", "rsv10pt5"],
        bySet: {
          zsv10pt5: sorted([card("zsv10pt5", "Booster Box", 13375, 1), card("zsv10pt5", "Elite Trainer Box", 14999, 16), card("zsv10pt5", "Booster Bundle", 9409, 7), card("zsv10pt5", "Booster Pack", 850, 39)]),
          rsv10pt5: sorted([card("rsv10pt5", "Elite Trainer Box", 13500, 16), card("rsv10pt5", "Booster Bundle", 7299, 16)]),
          "ja-sv11b": [japanese("ja-sv11b", "Black Bolt Japanese Booster Box SV11B", 13393, 12)],
          "ja-sv11w": [japanese("ja-sv11w", "White Flare Japanese Booster Box SV11W", 12393, 11)],
        },
        openCount: { zsv10pt5: 4 },
      };
    }
    case "best-pokemon-elite-trainer-boxes-australia":
      return {
        ...d,
        cards: sorted([
          ...released.map((c, i) => card(c, "Elite Trainer Box", 6499 + i * 700, 14 - i * 3)),
          card(released[0], "Pokémon Center Elite Trainer Box", 11999, 2),
          ...upcomingSets(TODAY).slice(0, 1).map((s) => card(s.code, "Elite Trainer Box", 8999, 5)),
        ]),
      };
    case "pokemon-tcg-gift-guide-australia":
    case "pokemon-tcg-christmas-gift-guide":
      return {
        ...d,
        cards: sorted([
          card(released[0], "Booster Bundle", 4499, 9),
          card(released[1], "Booster Bundle", 3999, 4),
          card(released[0], "Elite Trainer Box", 7999, 12),
          card(released[0], "Pokémon Center Elite Trainer Box", 14999, 2),
          card(released[0], "Booster Box", 21999, 10),
          card(released[1], "Build & Battle Box", 3499, 3),
          card(released[0], "Blister", 1499, 4),
          { ...card(released[0], "Tin", 2999, 6), setCode: null, slug: "mega-tin-test", name: "Mega Evolution Tin" },
          { ...card(released[0], "Collection", 2499, 5), setCode: null, slug: "premium-collection-test", name: "Premium Collection Test" },
          { ...card(released[0], "Ultra-Premium Collection", 17999, 2), setCode: null, slug: "upc-test", name: "Ultra-Premium Collection Test" },
        ]),
      };
    case "pokemon-tcg-stocking-stuffers":
      return {
        ...d,
        cards: sorted([
          card(released[0], "Booster Pack", 599, 6),
          card(released[1], "Booster Pack", 549, 4),
          card(released[0], "Blister", 1099, 5),
          { ...card(released[0], "Tin", 1999, 6), setCode: null, slug: "stuffer-tin-test", name: "Stuffer Tin Test" },
          card(released[0], "Booster Bundle", 2799, 7),
        ]),
      };
    case "best-pokemon-tcg-product-for-beginners":
      return {
        ...d,
        cards: sorted([
          { ...card(released[0], "Deck", 1499, 6), setCode: null, slug: "battle-deck-test", name: "Battle Deck Test" },
          card(released[0], "Build & Battle Box", 2999, 5),
          card(released[0], "Booster Bundle", 3999, 9),
          { ...card(released[0], "Tin", 2499, 4), setCode: null, slug: "tin-test", name: "Tin Test" },
        ]),
      };
    case "will-30th-celebration-etb-triple":
    case "30th-celebration-price-per-pack": {
      const named = (type: string, name: string, cents: number, stores = 6): ProductCardData => ({ ...card("cel30", type, cents, stores), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, medianOpenCents: cents + 400 });
      return {
        ...d,
        sets: ["cel30"],
        bySet: {
          cel30: sorted([
            named("Booster Pack", "30th Celebration Booster Pack", 950, 28),
            named("Booster Bundle", "30th Celebration Booster Bundle", 4999, 54),
            named("Elite Trainer Box", "30th Celebration Elite Trainer Box", 9399, 79),
            named("Pokémon Center Elite Trainer Box", "30th Celebration Pokémon Center Elite Trainer Box", 25334, 8),
            named("Collection", "30th Celebration - Poster Collection", 2616, 63),
            named("Collection", "30th Celebration - EX Box", 2799, 13),
            named("Tin", "30th Celebration - Greninja ex Tin", 3999, 6),
            named("Tin", "30th Celebration Mini Tin", 1799, 27),
            named("Tin", "30th Celebration ex Tin [Sylveon ex] (International Version)", 1000, 1),
            named("Collection", "30th Celebration Ditto Premium Collection", 6998, 40),
          ]),
        },
      };
    }
    case "30th-celebration-ultra-premium-collection-day-vs-night": {
      const named = (name: string, cents: number, stores = 6): ProductCardData => ({ ...card("cel30", "Ultra-Premium Collection", cents, stores), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, medianOpenCents: cents + 900 });
      return {
        ...d,
        sets: ["cel30"],
        bySet: {
          cel30: sorted([
            named("30th Celebration Ultra-Premium Collection (Day)", 21999, 14),
            named("30th Celebration Ultra-Premium Collection (Night)", 25999, 9),
            named("30th Celebration Ultra-Premium Collection Case", 99999, 1),
          ]),
        },
      };
    }
    case "pokemon-ultra-premium-collections-compared": {
      const upc = (name: string, cents: number, stores: number, setCode = "cel30", median: number | null = cents + 1500): ProductCardData => ({ ...card(setCode, "Ultra-Premium Collection", cents, stores), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, medianOpenCents: median });
      return {
        ...d,
        cards: sorted([
          upc("Mega Charizard X ex Ultra-Premium Collection", 21000, 20),
          upc("30th Celebration Ultra-Premium Collection (Day)", 27500, 36),
          upc("30th Celebration Ultra-Premium Collection (Night)", 30000, 32),
          upc("Arceus VSTAR Ultra-Premium Collection", 39699, 2),
          upc("Arecus Vstar Ultra Premium Collection", 48000, 1, "cel30", null),
          upc("Japanese Mega Charizard X Ultra-Premium Collection", 15000, 3),
          upc("Scarlet & Violet—151 Ultra-Premium Collection", 78999, 27, "sv3pt5", 120000),
        ]),
      };
    }
    case "pokemon-valentines-box-where-to-buy": {
      const o = (store: string, priceCents: number, inStock = false, marketplace = false) => ({
        store, storeName: `${store} Games`, storeHost: `${store}.example`, title: "Pokemon TCG: Valentine's Box", url: `https://${store}.example/p`, priceCents, inStock, lastSeen: CHECKED, marketplace,
      });
      return { ...d, product: { id: "valentine", slug: "valentine-s-collection-box", name: "Valentine’s Collection Box", offers: [o("Alpha", 1499), o("Beta", 2495), o("Gamma", 4699)], stats: [] } };
    }
    case "pokemon-day-2027-collection": {
      const day = (name: string, cents: number, stores: number): ProductCardData => ({ ...card("me6", "Collection", cents, stores), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name });
      return { ...d, cards: sorted([day("Pokemon Day 2027 Collection", 2499, 7), day("Pokemon Day 2026 Collection", 3600, 3), day("Pokemon Day 2027 Collection Case", 14000, 1)]) };
    }
    case "flowing-fists-mega-lucario-z":
    case "flowing-fists-booster-box-vs-etb":
    case "flowing-fists-card-gallery":
    case "30th-celebration-chase-cards":
    case "chaos-rising-chase-cards":
    case "perfect-order-chase-cards":
    case "ascended-heroes-chase-cards":
    case "phantasmal-flames-chase-cards":
    case "mega-evolution-chase-cards": {
      const [code, prev] = ({
        "flowing-fists-mega-lucario-z": ["me7", "me6"],
        "flowing-fists-booster-box-vs-etb": ["me7", "me6"],
        "flowing-fists-card-gallery": ["me7", "me6"],
        "30th-celebration-chase-cards": ["cel30", "me5"],
        "chaos-rising-chase-cards": ["me4", "me3"],
        "perfect-order-chase-cards": ["me3", "me2pt5"],
        "ascended-heroes-chase-cards": ["me2pt5", "me2"],
        "phantasmal-flames-chase-cards": ["me2", "me1"],
        "mega-evolution-chase-cards": ["me1", "zsv10pt5"],
      } as Record<string, [string, string]>)[slug];
      const lines = (c: string, base: number) =>
        sorted([
          ...(SET_BY_CODE.get(c)!.noBoosterBox ? [] : [card(c, "Booster Box", base * 36, 9)]),
          card(c, "Elite Trainer Box", base * 9 + 2000, 11),
          card(c, "Booster Bundle", base * 6 + 500, 8),
        ]);
      return { ...d, sets: [code, prev], bySet: { [code]: lines(code, 520), [prev]: lines(prev, 480) }, openCount: { [code]: 3 } };
    }
    case "pokemon-legendary-stadium-cards":
      return fixture("delta-reign-booster-box-price");
    case "every-mega-evolution-pokemon-ex":
      return fixture("pokemon-mega-evolution-sealed-price-guide");
    // The ranked guides (2026-12-23): ten sets' boxes at plenty of stores, one odd price at a single store, sets without a booster box,
    // a Pokémon Center version and the next set on pre-order.
    case "best-pokemon-booster-boxes-to-buy":
    case "best-pokemon-elite-trainer-boxes-to-buy": {
      const codes = newestReleased(TODAY, 10, (s) => !s.noBoosterBox).map((s) => s.code);
      const next = upcomingSets(TODAY).find((s) => !s.noBoosterBox)!.code;
      const cards = sorted([
        ...codes.map((c, i) => ({ ...card(c, "Booster Box", 14999 + i * 1700, 40 - i * 3, i === 1), medianOpenCents: 16999 + i * 1800 })),
        { ...card("swsh12", "Booster Box", 9900, 1), medianOpenCents: 54000 },
        ...codes.map((c, i) => ({ ...card(c, "Elite Trainer Box", 5499 + i * 350, 60 - i * 4, i === 1), medianOpenCents: 6200 + i * 400 })),
        ...newestReleased(TODAY, 3, (s) => !!s.noBoosterBox).map((s, i) => card(s.code, "Elite Trainer Box", 9895 + i * 1500, 30 - i * 5)),
        card(codes[1], "Pokémon Center Elite Trainer Box", 9997, 9),
        card(next, "Booster Box", 15995, 13),
        card(next, "Elite Trainer Box", 6995, 10),
      ]);
      return {
        ...d,
        cards,
        typical: Object.fromEntries(cards.map((p, i) => [p.slug, Math.round((p.lowestPriceCents ?? 0) * [1.07, 1, 0.94, 1.12][i % 4])])),
        chase: {
          "phantasmal-flames": [
            { id: 1, n: "Mega Charizard X ex - 125/094", no: "125/094", r: null, v: 51600 },
            { id: 2, n: "Mega Lopunny ex", no: "128/094", r: null, v: 9100 },
          ],
          "surging-sparks": [{ id: 3, n: "Pikachu ex - 238/191", no: "238/191", r: null, v: 20800 }],
        },
        cheapestAt: Object.fromEntries(cards.map((p) => [p.slug, { store: "Alpha Games", cents: (p.lowestPriceCents ?? 0) + (p.marketplaceOpen ? 400 : 0) }])),
      };
    }
    case "pitch-black-chase-cards":
      return {
        ...d,
        sets: ["me5", "me4"],
        bySet: {
          me5: sorted([card("me5", "Booster Box", 15049, 21), card("me5", "Elite Trainer Box", 6499, 22), card("me5", "Booster Bundle", 3000, 16), card("me5", "Booster Pack", 549, 9)]),
          me4: sorted([card("me4", "Booster Box", 14999, 18), card("me4", "Elite Trainer Box", 5999, 20), card("me4", "Booster Bundle", 2899, 12)]),
        },
        openCount: { me5: 4 },
      };
  }
}

/** The guides of the SEO release (2026-10-21): 900 words or more each, and each links three tools or set pages at least. */
const SEO_GUIDES: GuideSlug[] = [
  "where-to-buy-pokemon-cards-australia",
  "pokemon-mega-evolution-sealed-price-guide",
  "pokemon-chaos-rising-vs-perfect-order",
  "pokemon-booster-box-vs-etb-value",
  "is-pokemon-card-grading-worth-it",
  "how-to-check-pokemon-card-value",
  "ebay-vs-australian-stores-pokemon-fees",
  "pokemon-tcg-market-wrap",
  "cheapest-pokemon-booster-box",
  "pokemon-booster-box-price-australia",
  "delta-reign-booster-box-price",
  "delta-reign-elite-trainer-box",
  "best-pokemon-elite-trainer-boxes-australia",
  "pokemon-tcg-gift-guide-australia",
  "pokemon-tcg-christmas-gift-guide",
  "jensen-huang-nvidia-pokemon-card-prices",
  "30th-celebration-price-per-pack",
  "will-30th-celebration-etb-triple",
  "best-pokemon-booster-boxes-to-buy",
  "pokemon-card-rarity-symbols",
  "how-to-spot-fake-pokemon-cards",
  "pokemon-card-condition-guide",
  "pokemon-sealed-prices-december-2026",
  "best-pokemon-elite-trainer-boxes-to-buy",
];

/** A guide as its page draws it: the opening straight under the heading (a guide with an answer line has that instead), then the body. */
const render = (slug: GuideSlug, region: Region, data: GuideData = fixture(slug)) => {
  const { answer, intro } = GUIDE_MODULES[slug].outline(REGIONS[region], data);
  return renderToStaticMarkup(React.createElement(React.Fragment, null, answer?.length ? null : intro, React.createElement(GUIDE_MODULES[slug].Body, { r: REGIONS[region], data })));
};
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
/** The rendered row of a table (data-type), as text. */
const rowText = (html: string, type: string): string => {
  const m = new RegExp(`<(tr|li)[^>]*data-type="${type}"[^>]*>([\\s\\S]*?)</\\1>`).exec(html);
  assert.ok(m, `a row for ${type}`);
  return text(m[2]).trim();
};
/** Every (guide, region) pair the site serves. */
// GUIDE_ONLY=slug,slug narrows the per-guide loops while a guide is being written (unset in CI: every guide).
const ONLY = process.env.GUIDE_ONLY ? new Set(process.env.GUIDE_ONLY.split(",")) : null;
const PAIRS = GUIDES.filter((g) => !ONLY || ONLY.has(g.slug)).flatMap((g) => guideRegions(g).map((region) => ({ g, region })));

// ─── The registry ──────────────────────────────────────────────────────────────

test("registry: unique slugs, ISO editorial dates (updated ≥ published), descriptions ≤ 160, titles that fit a <title>", () => {
  assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length);
  assert.equal(GUIDES.length, 87);
  for (const g of GUIDES) {
    assert.match(g.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const d of [g.published, g.updated]) {
      assert.match(d, /^\d{4}-\d{2}-\d{2}$/, `${g.slug}: ISO date`);
      assert.equal(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10), d, `${g.slug}: a real date`);
    }
    assert.ok(g.updated >= g.published, `${g.slug}: updated before published`);
    assert.ok(g.description.length <= 160, `${g.slug}: description is ${g.description.length} characters`);
    assert.ok(g.title.length <= 65, `${g.slug}: title`);
    const t = guideMetaTitle(g.title);
    assert.ok((typeof t === "string" ? `${t} | DexCompare` : t.absolute).length <= 65, `${g.slug}: <title> over 65 characters`);
    assert.match(g.title, /Pokémon/, `${g.slug}: the title says Pokémon`);
    assert.equal(findBannedCopy(`${g.title} ${g.description} ${g.kicker}`), null, g.slug);
    assert.ok(GUIDE_MODULES[g.slug], `${g.slug}: a body module`);
  }
});

test("registry: every topic type and set, and every eBay context, exists", () => {
  for (const g of GUIDES) {
    for (const t of g.topic.types ?? []) assert.ok(TYPE_BY_KEY.has(t), `${g.slug}: type ${t}`);
    for (const s of g.topic.sets ?? []) assert.ok(SET_BY_SLUG.has(s), `${g.slug}: set ${s}`);
    const c = g.ebay.context;
    assert.ok(c === "sealed" || (c.startsWith("type:") && TYPE_BY_SLUG.has(c.slice(5))), `${g.slug}: context ${c}`);
    assert.ok(g.ebay.heading.length > 0 && g.ebay.heading.length <= 34, `${g.slug}: the strip heading fits one phone row`);
  }
});

test("the MSRP guide is US-only, the five Australian guides AU-only, a retailer guide where its chain is, a ranked guide where there is enough to rank; every other guide is in all nine regions", () => {
  const msrp = GUIDE_BY_SLUG.get("pokemon-tcg-msrp")!;
  const AU_ONLY = [
    "where-to-buy-pokemon-cards-australia",
    "ebay-vs-australian-stores-pokemon-fees",
    "pokemon-booster-box-price-australia",
    "best-pokemon-elite-trainer-boxes-australia",
    "pokemon-tcg-gift-guide-australia",
  ];
  assert.deepEqual(guideRegions(msrp), ["us"]);
  for (const slug of AU_ONLY) assert.deepEqual(guideRegions(GUIDE_BY_SLUG.get(slug)!), ["au"], slug);
  assert.equal(guideFor("pokemon-tcg-msrp", "us")?.slug, "pokemon-tcg-msrp");
  for (const r of REGION_LIST.filter((x) => x.region !== "us")) {
    assert.equal(guideFor("pokemon-tcg-msrp", r.region), null, r.region);
    assert.ok(!guidesFor(r.region).some((g) => g.slug === "pokemon-tcg-msrp"), r.region);
    assert.equal(guidesFor(r.region).length, { au: 72, uk: 74, ca: 71, eu: 67, nz: 67, sg: 66, ae: 65, kr: 65 }[r.region as string], r.region);
  }
  assert.equal(guidesFor("us").length, 78);
  // Boxing Day where people shop it; the US reads "after-Christmas" (boxing-day-sales.tsx).
  const BOXING = ["pokemon-boxing-day-sales-2026", "pokemon-after-christmas-sales-2026"];
  assert.deepEqual(BOXING.map((s) => [...guideRegions(GUIDE_BY_SLUG.get(s)!)].sort().join()), ["au,ca,nz,uk", "us"]);
  const RANKED = GUIDES.filter((g) => g.ranked).map((g) => g.slug);
  assert.deepEqual(RANKED, ["best-pokemon-booster-boxes-to-buy", "best-pokemon-elite-trainer-boxes-to-buy"]);
  assert.deepEqual(guideRegions(GUIDE_BY_SLUG.get("pokemon-tcg-christmas-gift-guide")!), ["us", "uk", "ca"]);
  for (const g of GUIDES.filter((x) => x.slug !== "pokemon-tcg-msrp" && x.slug !== "pokemon-tcg-2027-release-dates" && !AU_ONLY.includes(x.slug) && x.slug !== "pokemon-tcg-christmas-gift-guide" && x.slug !== "pokemon-tcg-stocking-stuffers" && !BOXING.includes(x.slug) && !x.ranked && !x.retailer)) assert.equal(guideRegions(g).length, 8, g.slug);
  assert.equal(guideFor("no-such-guide", "au"), null);
});

// ─── The bodies, rendered ──────────────────────────────────────────────────────

test("every guide, in every region it is offered in: no banned copy, no pull rates, EV or investing, no eBay data in the HTML", () => {
  for (const { g, region } of PAIRS) {
    const html = render(g.slug, region);
    const t = text(html);
    assert.equal(findBannedCopy(t), null, `${g.slug}/${region}: "${findBannedCopy(t)}"`);
    assert.doesNotMatch(t, /pull[-\s]*rates?|expected value|\bEV\b|invest/i, `${g.slug}/${region}`);
    assert.doesNotMatch(t, /\b\d+\s+cards?\s+(?:per|a|in each|in every|in a)\s+(?:booster\s+)?pack/i, `${g.slug}/${region}: no cards-per-pack numbers`);
    assert.doesNotMatch(html, /ebayimg\.com|\/itm\//, `${g.slug}/${region}`);
    assert.doesNotMatch(t, /\bdropped|\bwas \$|trending|selling fast|back in stock/i);
    assert.doesNotMatch(t, /\ban (?:Pokémon|booster|bundle|Build|set)\b|\ba (?:Elite|ETB)\b/, `${g.slug}/${region}: a/an`);
  }
});

test("no guide draws an eBay strip (off since 22 Dec 2026, EBAY_STRIPS_ON) and, in the US only, one labelled TCGplayer link", () => {
  for (const { g, region } of PAIRS) {
    const html = render(g.slug, region);
    const units = html.match(/data-ad="[^"]+"/g) ?? [];
    assert.deepEqual(units, EBAY_STRIPS_ON ? ['data-ad="listings-guide"'] : [], `${g.slug}/${region}`);
    const tcg = [...html.matchAll(/<a [^>]*href="(https:\/\/partner\.tcgplayer\.com[^"]*)"[^>]*>/g)];
    if (region === "us") {
      assert.equal(tcg.length, 1, `${g.slug}: one TCGplayer link`);
      assert.match(tcg[0][0], /rel="sponsored nofollow noopener noreferrer"/);
      assert.match(decodeURIComponent(tcg[0][1]), /sharedid=dex-us-guide-tcgplayer|guide-tcgplayer/);
      assert.match(text(html), /on TCGplayer ↗ · affiliate link/, `${g.slug}: labelled`);
      assert.match(text(html), /Affiliate link — we may earn a commission\./);
    } else {
      assert.equal(tcg.length, 0, `${g.slug}/${region}: no TCGplayer link outside the US`);
      assert.doesNotMatch(html, /tcgplayer\.com/i);
    }
    // every outbound paid link is sponsored
    // (eBay's own fee pages, lib/fees.ts sources, and both sites' card condition pages are references, not affiliate links.)
    for (const m of html.matchAll(/<a [^>]*href="https:\/\/[^"]*(?:ebay|tcgplayer)\.[^"]*"[^>]*>/g))
      if (!/href="https:\/\/(?:www\.ebay\.com(?:\.au)?\/(?:help|sellercenter)|pages\.ebay\.com\/cardconditions|help\.tcgplayer\.com)\//.test(m[0])) assert.match(m[0], /rel="sponsored/, `${g.slug}/${region}`);
  }
});

test("the strip sits after the first live block, and the table of contents is the body's H2s", () => {
  for (const { g, region } of PAIRS) {
    const r = REGIONS[region];
    const data = fixture(g.slug);
    const outline = GUIDE_MODULES[g.slug].outline(r, data);
    const html = render(g.slug, region, data);
    const h2 = [...html.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(h2, outline.sections.map((s) => s.id), `${g.slug}/${region}: TOC = H2s`);
    assert.equal(new Set(h2).size, h2.length, "unique anchors");
    assert.ok(outline.sections.some((s) => s.live), `${g.slug}: has a live block`);
    const at = stripIndex(outline.sections);
    // Off, the strip leaves only its empty, hidden box; it still marks the place.
    const strip = html.indexOf(EBAY_STRIPS_ON ? 'data-ad="listings-guide"' : '<div class="my-10 empty:hidden"></div>');
    assert.ok(strip > html.indexOf(`<h2 id="${outline.sections[at].id}"`), `${g.slug}: after the live section's heading`);
    if (outline.sections[at + 1]) assert.ok(strip < html.indexOf(`<h2 id="${outline.sections[at + 1].id}"`), `${g.slug}: before the next section`);
    assert.equal(outline.sections.at(-1)!.id, "where-to-buy", `${g.slug}: closes with Where to buy`);
  }
});

test("the SEO release's guides: 900 words or more of body in every region, three or more tool or set links, and every tool linked exists", () => {
  for (const slug of SEO_GUIDES.filter((x) => !ONLY || ONLY.has(x))) {
    for (const region of guideRegions(GUIDE_BY_SLUG.get(slug)!)) {
      const html = render(slug, region);
      const words = text(html).trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
      assert.ok(words >= 900, `${slug}/${region}: ${words} words`);
      const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      const tools = hrefs.filter((h) => h.startsWith(`/${region}/tools/`));
      const sets = hrefs.filter((h) => h.startsWith(`/${region}/sets/`));
      assert.ok(new Set(tools).size + new Set(sets).size >= 3, `${slug}/${region}: ${tools.length} tool and ${sets.length} set links`);
      assert.ok(tools.length >= 1, `${slug}/${region}: links a tool`);
      for (const h of tools) assert.ok(TOOL_BY_SLUG.has(h.split("/")[3].split("#")[0]), `${slug}/${region}: tool ${h}`);
    }
  }
});

test("every guide links at least three product, set or type pages, and every type, set and guide it links exists", () => {
  for (const { g, region } of PAIRS) {
    const html = render(g.slug, region);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const deep = hrefs.filter((h) => new RegExp(`^/${region}/(?:p|sets|type)/`).test(h));
    assert.ok(deep.length >= 3, `${g.slug}/${region}: ${deep.length} links to product, set or type pages`);
    for (const h of hrefs) {
      let m: RegExpExecArray | null;
      if ((m = /^\/[a-z]{2}\/type\/([^/#?]+)/.exec(h))) assert.ok(TYPE_BY_SLUG.has(m[1]), `${g.slug}: type ${m[1]}`);
      if ((m = /^\/[a-z]{2}\/sets\/([^/#?]+)/.exec(h))) assert.ok(SET_BY_SLUG.has(m[1]), `${g.slug}: set ${m[1]}`);
      if ((m = /^\/([a-z]{2})\/guides\/([^/#?]+)/.exec(h))) assert.ok(guideFor(m[2], m[1] as Region), `${g.slug}/${region}: links guide ${m[2]}, which ${m[1]} doesn't offer`);
      // The card price pages have one address for every country (/card-prices).
      if ((m = /^\/card-prices(?:\/([^/#?]+))?$/.exec(h))) assert.ok(!m[1] || setBySlug(m[1]), `${g.slug}: card list ${m[1]}`);
      else if ((m = /^\/card-prices\/([^/#?]+)\/([^/#?]+)$/.exec(h))) assert.ok(readSet(m[1]).some((c) => c.s === m![2]), `${g.slug}: card ${h}`);
      else if (h.startsWith("/")) assert.ok(h.startsWith(`/${region}/`) || h === `/${region}`, `${g.slug}/${region}: an internal link leaves the region: ${h}`);
    }
  }
});

test("how many packs: every count in the table is packsFor()'s", () => {
  for (const region of ["au", "us"] as const) {
    const html = render("how-many-packs-in-pokemon-products", region);
    const nums = (type: string) => (rowText(html, type).match(/\b\d+\b/g) ?? []).map(Number);
    assert.deepEqual(nums("booster-box"), [packsFor("booster-box", "me5")]);
    assert.ok(nums("booster-box-case").includes(packsFor("booster-box-case", "me5")!));
    assert.ok(nums("booster-box-case").includes(packsFor("booster-box-case", "me5")! / packsFor("booster-box", "me5")!), "boxes per case");
    // ETB: the series' counts, and the special sets' count in the note
    for (const code of ["me5", "sv10", "swsh12", "sm12", "xy12"]) assert.ok(nums("etb").includes(packsFor("etb", code)!), `etb ${code}`);
    assert.ok(nums("etb").includes(packsFor("etb", "swsh12pt5")!), "the special sets' 10");
    for (const code of ["me5", "sv10", "swsh12"]) assert.ok(nums("pc-etb").includes(packsFor("pc-etb", code)!), `pc-etb ${code}`);
    for (const code of ["me5", "swsh12"]) assert.ok(nums("etb-case").includes(packsFor("etb-case", code)!), `etb-case ${code}`);
    for (const code of ["sv10", "swsh12"]) assert.ok(nums("build-battle-stadium").includes(packsFor("build-battle-stadium", code)!), `stadium ${code}`);
    assert.deepEqual(nums("booster-bundle"), [packsFor("booster-bundle", "me5")]);
    assert.deepEqual(nums("build-battle"), [packsFor("build-battle", "me5")]);
    assert.deepEqual(nums("sleeved-booster"), [packsFor("sleeved-booster", "me5")]);
    assert.deepEqual(nums("booster-pack"), [packsFor("booster-pack", "me5")]);
    assert.match(rowText(html, "blister"), new RegExp(` ${packsFor("blister", null, "Single Pack Blister")} to ${packsFor("blister", null, "3-Pack Blister")}$`), "1 to 3, read from the name");
    const t = text(html);
    assert.match(t, /Pack counts from the publisher’s product listings, as recorded in our data\./);
    // the special ETB sets are exactly packs.ts's, each linked
    for (const { set } of specialEtbSets()) assert.ok(t.includes(set.name), set.name);
    for (const { set, packs } of specialEtbSets()) if (packs != null) assert.match(html, new RegExp(`href="/${region}/sets/${set.slug}"`));
    // the intro's numbers
    assert.match(t, new RegExp(`booster box holds ${packsFor("booster-box", "me5")} packs , a booster bundle ${packsFor("booster-bundle", "me5")} , and an Elite Trainer Box ${packsFor("etb", "me5")}`));
  }
});

/** Guides whose answer is words, not a price: what a product holds, how to check one, what a card is, or what happened. */
const ANSWER_IN_WORDS: ReadonlySet<GuideSlug> = new Set<GuideSlug>([
  "ebay-vs-australian-stores-pokemon-fees",
  "every-mega-evolution-pokemon-ex",
  "flowing-fists-card-gallery",
  "how-many-packs-in-pokemon-products",
  "how-to-avoid-resealed-pokemon-products",
  "how-to-check-pokemon-card-value",
  "is-pokemon-card-grading-worth-it",
  "pokemon-card-rarity-symbols",
  "how-to-spot-fake-pokemon-cards",
  "pokemon-card-condition-guide",
  "pokemon-sealed-prices-december-2026",
  "jensen-huang-nvidia-pokemon-card-prices",
  "pokemon-legendary-stadium-cards",
  "where-to-buy-pokemon-cards-australia",
  "where-to-buy-pokemon-cards-online",
  "will-30th-celebration-etb-triple",
]);

test("a guide opens with today's answer: a price and its day inside the 200 characters an assistant's index keeps from the heading on (2026-12-26)", () => {
  for (const { g, region } of PAIRS) {
    if (ANSWER_IN_WORDS.has(g.slug)) continue;
    const { answer, intro } = GUIDE_MODULES[g.slug].outline(REGIONS[region], fixture(g.slug));
    if (g.ranked) continue; // their own line, tests/ranked-guides.test.ts
    const opening = answer?.length ? partsText(answer) : text(renderToStaticMarkup(React.createElement(React.Fragment, null, intro))).trim();
    const kept = `${g.title} ${opening}`.slice(0, 200);
    assert.match(kept, /[$£€]\d|AED \d/, `${g.slug}/${region}: no price in "${kept}"`);
    // The sale guides give the day of the last price they compare with Black Friday (the fixture's `through`).
    assert.match(kept, /\b(?:14 Oct|25 Dec) 2026\b/, `${g.slug}/${region}: no day in "${kept}"`);
  }
});

test("the Valentine's Box guide: sold out says so with what shops asked, an open price stands beside retail, and TCGplayer is never a sold-out store (2026-12-27)", () => {
  const slug = "pokemon-valentines-box-where-to-buy";
  const say = (d: GuideData) => text(renderToStaticMarkup(React.createElement(React.Fragment, null, GUIDE_MODULES[slug].outline(REGIONS.us, d).intro)));
  const base = fixture(slug);
  assert.match(say(base), /all 3 stores we found with it in the US were sold out/);
  assert.match(say(base), /asked \$14\.99 to \$46\.99/);
  const tcg = { ...base.product!.offers[0], store: "tcgplayer", storeName: "TCGplayer", priceCents: 10100, inStock: true, marketplace: true };
  const open = { ...base, product: { ...base.product!, offers: [...base.product!.offers, tcg] } };
  assert.match(say(open), /The cheapest one in the US on .{0,20}is \$101 ?\./);
  assert.match(say(open), /asked \$14\.99 to \$46\.99/);
  assert.match(say({ ...base, product: null }), /no store we check in the US had it/);
  const cards = (text(render(slug, "us", base)).match(/Heart holofoil/g) ?? []).length;
  assert.ok(cards >= 10, "the ten holos are in the card list");
});

test("a card guide says what the set's dearest cards sell for, only for a set that is out and only from the card file (2026-12-26)", () => {
  const slug = "pitch-black-chase-cards";
  const dearest = [
    { id: 1, n: "Mega Darkrai ex - 116/084", no: "116/084", r: "Special Illustration Rare", v: 13614 },
    { id: 2, n: "Mega Darkrai ex - 120/084", no: "120/084", r: "Mega Hyper Rare", v: 11918 },
    { id: 3, n: "Morpeko ex - 117/084", no: "117/084", r: "Special Illustration Rare", v: 6025 },
  ];
  const chaseRead = "2026-10-13T21:02:09.459Z";
  for (const region of ["us", "au"] as const) {
    const html = render(slug, region, { ...fixture(slug), chase: { "pitch-black": dearest }, chaseRead });
    const t = text(html).replace(/ ([,.)])/g, "$1");
    assert.ok(t.trim().startsWith("Most valuable Pitch Black cards on 13 Oct 2026 (TCGplayer market price): Mega Darkrai ex 116/084 US$136.14, Mega Darkrai ex 120/084 US$119.18, Morpeko ex 117/084 US$60.25."), region);
    assert.ok(t.includes(`The cheapest Pitch Black booster box is ${money(15049, REGIONS[region].market)} in ${REGIONS[region].inName} on 14 Oct 2026`), region);
    assert.match(t, /Morpeko ex 117\/084 Rarity Special Illustration Rare Market price US\$60\.25/, "a row a card, with its rarity");
    // With the card price pages read, the link under the table goes to every card of the set.
    const listed = render(slug, region, { ...fixture(slug), chase: { "pitch-black": dearest }, chaseRead, cardList: "/card-prices/me05-pitch-black" });
    assert.match(listed, /<a [^>]*href="\/card-prices\/me05-pitch-black"[^>]*>Every Pitch Black card with its price →/, region);
    assert.match(html, new RegExp(`href="/${region}/sets/pitch-black#chase-cards"`));
    assert.doesNotMatch(t, /no singles data|no prices for single cards|don.t publish what any single card/i, "the site has these prices since 30 November");
  }
  // No fresh card prices: the release day and the box, and the question answered without a number.
  const bare = text(render(slug, "us")).replace(/ ([,.)])/g, "$1").trim();
  assert.ok(bare.startsWith("Pitch Black came out on 17 July 2026. Its cheapest booster box is $150.49 in the US on 14 Oct 2026"), bare.slice(0, 160));
  assert.doesNotMatch(bare, /market price is what|Most valuable/);
  assert.match(bare, /We have no market price for its cards right now/);
  // A set that isn't out has no cards on sale, whatever a file says.
  const early = text(render("delta-reign-chase-cards", "us", { ...fixture("delta-reign-chase-cards"), chase: { "delta-reign": dearest }, chaseRead }));
  assert.doesNotMatch(early, /Most valuable|US\$136\.14/);
});

test("an opening counts only what a shop can send today, and names a saving only when two sellers back it (2026-12-26)", () => {
  // Christmas gifts: the next set's bundle is on pre-order, so it is no gift "in stock", however cheap.
  const gifts = fixture("pokemon-tcg-christmas-gift-guide");
  const next = upcomingSets(TODAY)[0].code;
  const opening = (data: GuideData) => text(renderToStaticMarkup(React.createElement(React.Fragment, null, GUIDE_MODULES["pokemon-tcg-christmas-gift-guide"].outline(REGIONS.us, data).intro)));
  assert.equal(opening({ ...gifts, cards: sorted([...gifts.cards, card(next, "Booster Bundle", 199, 30)]) }), opening(gifts));
  // A case: one shop's lone price is the likeliest to be wrong.
  const cases = fixture("pokemon-case-vs-booster-boxes");
  const saving = /The biggest saving in the US on 14 Oct 2026 is \$40\.00/;
  assert.match(text(render("pokemon-case-vs-booster-boxes", "us", cases)), saving);
  const lone = { ...cases, bySet: { ...cases.bySet, me5: cases.bySet.me5.map((p) => (p.productType === "Booster Box Case" ? { ...p, inStockStores: 1 } : p)) } };
  assert.doesNotMatch(text(render("pokemon-case-vs-booster-boxes", "us", lone)), /The biggest saving/);
});

test("the Black Friday guide says so once it is over, and leads to today's deals (2026-12-26)", () => {
  const during = text(render("pokemon-black-friday-2026", "us"));
  assert.match(during, /Black Friday is Friday 27 November 2026/);
  const html = render("pokemon-black-friday-2026", "us", { ...fixture("pokemon-black-friday-2026"), today: "2026-12-26" });
  assert.match(text(html), /^\s*Black Friday 2026 is over/);
  assert.doesNotMatch(text(html), /Before the week starts/);
  assert.match(html, /href="\/us\/deals"/);
});

test("live blocks: price, per pack (packs.ts) and the cheapest per pack marked, in the region's currency", () => {
  const data = fixture("booster-box-vs-etb-vs-booster-bundle");
  for (const region of ["au", "uk", "us"] as const) {
    const r = REGIONS[region];
    const html = render("booster-box-vs-etb-vs-booster-bundle", region, data);
    const t = text(html);
    for (const code of data.sets) {
      for (const p of data.bySet[code]) {
        const pp = perPackCents(p.lowestPriceCents, packsFor(TYPE_BY_LABEL.get(p.productType)!.key, p.setCode));
        assert.ok(t.includes(money(p.lowestPriceCents, r.market)), `${region} ${p.name} price`);
        assert.ok(t.includes(money(pp, r.market)), `${region} ${p.name} per pack ${money(pp, r.market)}`);
        assert.match(html, new RegExp(`href="/${region}/p/${p.slug}"`));
      }
      if (SET_BY_CODE.get(code)!.noBoosterBox) assert.match(t, /Sold without a booster box/);
    }
    assert.equal((html.match(/Cheapest per pack/g) ?? []).length, data.sets.length, "one marked per set");
    assert.match(t, /Prices checked/);
  }
});

test("MSRP numbers are rrp.ts's, US only, and RRP_NOTE goes wherever an MSRP is printed", () => {
  const sv = SETS.find((s) => s.series === "Scarlet & Violet" && !s.noBoosterBox)!.code;
  const me = SETS.find((s) => s.series === "Mega Evolution" && !s.noBoosterBox)!.code;
  const html = render("pokemon-tcg-msrp", "us");
  for (const type of ["booster-pack", "sleeved-booster", "booster-box", "booster-bundle", "etb", "pc-etb", "build-battle"] as const) {
    for (const [code, series] of [[sv, "Scarlet & Violet"], [me, "Mega Evolution"]] as const) {
      const cents = seriesMsrpCents(type, series)!;
      const row = rowText(html, type);
      assert.ok(row.includes(money(cents, "US")), `${type}: ${money(cents, "US")}`);
      assert.ok(row.includes(money(perPackCents(cents, packsFor(type, code)), "US")), `${type} per pack`);
    }
  }
  assert.ok(text(html).includes(`Flowing Fists’ Build & Battle Box, which its distributor lists at ${money(usMsrpCents("build-battle", "me7"), "US")}`), "the one set whose list price differs is named");
  assert.match(text(html), /as of September 2026/);
  assert.ok(!/\$3\.99|\$39\.99/.test(text(html)), "nothing before Scarlet & Violet");
  // the box guide: 36 × $4.49
  const box = text(render("are-pokemon-booster-boxes-worth-it", "us"));
  assert.ok(box.includes(money(usMsrpCents("booster-box", me), "US")) && box.includes(`${packsFor("booster-box", me)} × ${money(usMsrpCents("booster-pack", me), "US")}`));
  assert.equal(usMsrpCents("booster-box", me), packsFor("booster-box", me)! * usMsrpCents("booster-pack", me)!);
  assert.match(box, /the MSRP of a Scarlet & Violet or Mega Evolution booster box is/, "one box: 'or', not 'and'");
  for (const { g, region } of PAIRS) {
    const t = text(render(g.slug, region));
    if (region === "us") {
      if (/MSRP/.test(t)) assert.ok(t.includes(RRP_NOTE), `${g.slug}: RRP_NOTE beside the MSRP`);
    } else assert.doesNotMatch(t, /MSRP|list price of/i, `${g.slug}/${region}: no MSRP outside the US`);
  }
  for (const slug of ["booster-box-vs-etb-vs-booster-bundle", "are-pokemon-booster-boxes-worth-it", "pokemon-tcg-msrp", "how-to-preorder-pokemon-tcg"] as const) assert.match(text(render(slug, "us")), /MSRP/, slug);
});

test("Black Bolt: English never had a booster box, so the guide says that, and prices Japan's by name", () => {
  const slug = "black-bolt-booster-box-price";
  for (const region of ["us", "au"] as const) {
    const m = REGIONS[region].market;
    const html = render(slug, region);
    const t = text(html);
    assert.ok(t.includes(`The Black Bolt booster box is a Japanese product, from ${money(13393, m)} in ${REGIONS[region].inName} on 14 Oct 2026 at 12 stores`), region);
    assert.match(t, /English Black Bolt was never sold in a booster box/);
    assert.match(html, new RegExp(`href="/${region}/p/black-bolt-japanese-booster-box-sv11b"`));
    assert.ok(t.includes(`a Japanese Black Bolt box costs ${money(13393, m)} and a Japanese White Flare box ${money(12393, m)}`), region);
    // Nothing of a product that does not exist: a shop's $133.75 listing, 36 packs, a price per pack or a list price.
    assert.ok(!t.includes(money(13375, m)) && !/36 (?:booster )?packs/.test(t) && !t.includes("$161.64"), region);
    assert.equal(/MSRP of a Black Bolt Elite Trainer Box is \$49\.99 and of a booster bundle \$26\.94/.test(t), region === "us");
  }
  // Nowhere in stock: said, never guessed.
  const bare = fixture(slug);
  bare.bySet["ja-sv11b"] = [];
  const t = text(render(slug, "us", bare));
  assert.match(t, /No store we track has the Japanese box in stock in the US right now/);
  assert.match(t, /Sold without a booster box/);
});

test("sealed products explained: one H2 per product type, type-about.ts's words, packs.ts's count or 'varies', and the live line", () => {
  const html = render("pokemon-sealed-products-explained", "uk");
  const h2 = [...html.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]);
  // The English product types only: the Japanese ones have their own section (/japanese), not a card here.
  assert.deepEqual(h2.slice(0, -1), PRODUCT_TYPES.map((t) => t.slug));
  const t = text(html);
  assert.match(t, /52 in stock in the UK from £80\.82 · 1 on pre-order/);
  assert.match(t, /None in stock in the UK right now · 2 on pre-order/);
  for (const info of PRODUCT_TYPES) {
    const slug = info.slug;
    assert.match(html, new RegExp(`href="/uk/type/${slug}"`), slug);
    const block = new RegExp(`data-type="${info.key}"[^>]*>([\\s\\S]*?)/uk/type/${slug}"`).exec(html);
    assert.ok(block, `${slug}: its card`);
    const bt = text(block[1]);
    assert.ok(bt.includes(text(TYPE_ABOUT[slug]).trim()), `${slug}: type-about.ts word for word`);
    const counts = new Set(SETS.map((x) => packsFor(info.key, x.code)));
    if (counts.size === 1 && [...counts][0] != null) assert.match(bt, new RegExp(`^\\W*${[...counts][0]}\\b`), `${slug}: ${[...counts][0]} packs`);
    if (counts.size === 1 && [...counts][0] == null && info.key !== "blister") assert.match(bt, /Varies/, `${slug}: varies`);
  }
});

test("pre-orders: upcoming sets with their dates and open counts; a checklist of checks", () => {
  const html = render("how-to-preorder-pokemon-tcg", "au");
  const t = text(html);
  for (const s of upcomingSets(TODAY).slice(0, 2)) {
    assert.match(html, new RegExp(`href="/au/sets/${s.slug}"`));
    assert.match(html, new RegExp(`dateTime="${s.releaseDate}"`, "i"));
  }
  assert.match(t, /7 products open for pre-order in Australia/);
  assert.match(t, /stores may ship pre-orders a few days either side/i);
  const checks = [...html.matchAll(/<li class="flex gap-3[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).trim());
  assert.ok(checks.length >= 6);
  for (const c of checks) assert.match(c, /^Check /, `a check, not a claim: ${c}`);
  // nothing upcoming: an empty state that points at the calendar, and the strip still has its place
  const none = render("how-to-preorder-pokemon-tcg", "au", emptyGuideData(TODAY, CHECKED));
  assert.match(text(none), /No announced set is waiting for release right now/);
  assert.equal((none.match(/data-ad=/g) ?? []).length, EBAY_STRIPS_ON ? 1 : 0);
});

test("live blocks with nothing in stock say so plainly, and the page still renders whole", () => {
  for (const { g, region } of PAIRS) {
    const data = { ...fixture(g.slug), bySet: {}, openCount: {}, types: [], cards: [], stores: [], deals: [], fresh: [] };
    const html = render(g.slug, region, data);
    assert.equal(findBannedCopy(text(html)), null);
    assert.equal((html.match(/data-ad=/g) ?? []).length, EBAY_STRIPS_ON ? 1 : 0, `${g.slug}/${region}`);
  }
  assert.match(text(render("are-pokemon-booster-boxes-worth-it", "nz", { ...fixture("are-pokemon-booster-boxes-worth-it"), bySet: {} })), /No .* booster box is in stock in New Zealand right now/);
});

test("Build & Battle Box: packs.ts's count, Delta Reign's deck and promos with their source, live prices per set, and no US list price", () => {
  const data = fixture("pokemon-build-and-battle-box");
  const kit = kitOf(data)!;
  assert.equal(kit.set.code, "me6");
  for (const region of ["au", "us", "uk"] as const) {
    const r = REGIONS[region];
    const html = render("pokemon-build-and-battle-box", region, data);
    const t = text(html);
    assert.match(t, new RegExp(`${packsFor("build-battle", "me6")} booster packs`), "the pack count is packs.ts's");
    assert.match(t, /Masquerain, Magmortar, Enamorus or Kommo-o \(ICv2, 1 October 2026\)/);
    assert.match(t, /40-card deck/);
    assert.ok(t.includes(TYPE_ABOUT["build-and-battle-boxes"]), "type-about.ts word for word");
    // the live table: one row per set, its price and per-pack price in the region's currency
    for (const code of data.sets.filter((c) => data.bySet[c]?.length)) {
      const s = SET_BY_CODE.get(code)!;
      const p = data.bySet[code][0];
      assert.match(html, new RegExp(`href="/${region}/sets/${s.slug}"`), s.name);
      assert.match(html, new RegExp(`href="/${region}/p/${p.slug}"`), `${s.name}: its product page`);
      assert.ok(t.includes(money(p.lowestPriceCents, r.market)), `${region} ${s.name} price`);
      assert.ok(t.includes(money(perPackCents(p.lowestPriceCents, packsFor("build-battle", code)), r.market)), `${region} ${s.name} per pack`);
    }
    assert.doesNotMatch(html, /href="\/[a-z]{2}\/sets\/30th-celebration"/, "a set with no box open gets no row");
    assert.match(text(render("pokemon-build-and-battle-box", region, { ...data, bySet: {} })), new RegExp(`No Build & Battle Box is in stock in ${r.inName} right now`));
    // the next box: its dates, days early, and its pre-order page
    assert.match(t, /It’s sold from 24 October 2026 at participating Play! Pokémon stores/);
    assert.match(t, new RegExp(`${daysBetween("2026-10-24", "2026-11-06")} days before Delta Reign is released on 6 November 2026`));
    assert.match(html, new RegExp(`href="/${region}/preorders/delta-reign"`), "links the pre-order page");
    // the comparison: Pitch Black's four products, the cheapest per pack marked, and the verdict from the same numbers
    assert.equal((html.match(/Cheapest per pack/g) ?? []).length, 1);
    assert.ok(t.includes(perPackVerdict(data.cards, SET_BY_CODE.get("me5")!, r)!), "the verdict sentence");
    // no Build & Battle list price, anywhere
    assert.ok(!t.includes(money(usMsrpCents("build-battle", "me6"), "US")), `${region}: no $29.99`);
    assert.doesNotMatch(t, /\$21\.99|MSRP/);
  }
  assert.match(text(render("pokemon-build-and-battle-box", "us", data)), /We don’t print a US list price for this box/);
  assert.doesNotMatch(text(render("pokemon-build-and-battle-box", "au", data)), /list price/, "the US note is US-only");
  // after Delta Reign's release: no "next box" section, the rest still renders
  const later = { ...data, today: "2026-11-10" };
  assert.doesNotMatch(text(render("pokemon-build-and-battle-box", "au", later)), /It’s sold from 24 October/);
  assert.equal(preorderGuide("me6")?.prerelease?.deckCards, 40);
});

test("Build & Battle verdict: the cheaper product per pack is named only when the numbers say so", () => {
  const me5 = SET_BY_CODE.get("me5")!;
  const v = perPackVerdict([card("me5", "Build & Battle Box", 2500), card("me5", "Booster Box", 15049)], me5, REGIONS.us)!;
  assert.equal(v, `In Pitch Black today, the booster box works out cheaper per pack (${money(perPackCents(15049, 36), "US")}) than the Build & Battle Box (${money(625, "US")}).`);
  const bbWins = perPackVerdict([card("me5", "Build & Battle Box", 1600), card("me5", "Booster Bundle", 3000)], me5, REGIONS.au)!;
  assert.match(bbWins, /the Build & Battle Box is the cheapest per pack of the two \(A\$4\.00\)/);
  assert.equal(perPackVerdict([card("me5", "Booster Bundle", 3000)], me5, REGIONS.au), null, "no box, no verdict");
});

test("no growth-pack placeholder survives anywhere in the app's source", () => {
  const walk = (dir: URL): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, dir)) : /\.(tsx?|md)$/.test(e.name) ? [new URL(e.name, dir).pathname] : []));
  for (const f of walk(new URL("../src/", import.meta.url))) {
    assert.doesNotMatch(readFileSync(f, "utf8"), /\[VERIFY|\[live price|\[live count|\[publish date\]/i, f);
  }
});

// ─── The old site's URLs ───────────────────────────────────────────────────────

type Redirect = { source: string; destination: string; permanent?: boolean; statusCode?: number; has?: { type: string; value: string }[] };
const require = createRequire(import.meta.url);
const config = require("../next.config.js") as { redirects: () => Promise<Redirect[]> };
const APP = new URL("../src/app/", import.meta.url);
// Routes this release adds in sibling workstreams (deals, cheapest per pack). On the merged tree their page.tsx exists too.
const RELEASE_ROUTES = new Set(["deals", "cheapest-packs"]);

/** Does a destination path land on a page this app serves? */
function served(path: string): boolean {
  if (path === "/about") return existsSync(new URL("(site)/about/page.tsx", APP));
  if (path === "/llms.txt") return existsSync(new URL("llms.txt/route.ts", APP));
  const [region, section, slug, ...rest] = path.split("/").filter(Boolean);
  if (!REGIONS[region as Region] || rest.length) return false;
  if (!section) return existsSync(new URL("[region]/page.tsx", APP));
  if (section === "guides") return slug ? !!guideFor(slug, region as Region) : existsSync(new URL("[region]/guides/page.tsx", APP));
  if (section === "sets" && slug) return SET_BY_SLUG.has(slug) && existsSync(new URL("[region]/sets/[set]/page.tsx", APP));
  if (section === "tools" && slug) return TOOLS.some((t) => t.slug === slug) && existsSync(new URL("[region]/tools/[tool]/page.tsx", APP));
  if (slug) return false;
  return existsSync(new URL(`[region]/${section}/page.tsx`, APP)) || RELEASE_ROUTES.has(section);
}

/** Next's first matching redirect for a path, matched exactly as Next matches a redirect's source (its own path matcher). */
const nextMatch = require("next/dist/shared/lib/router/utils/path-match") as {
  getPathMatch: (source: string, opts: { strict: boolean; removeUnnamedParams: boolean; sensitive: boolean }) => (path: string) => false | object;
};
function firstMatch(rules: Redirect[], path: string): Redirect | null {
  for (const rule of rules) if (nextMatch.getPathMatch(rule.source, { strict: true, removeUnnamedParams: true, sensitive: false })(path)) return rule;
  return null;
}

test("legacy redirects: every specific source was a real old guide or blog post, and every destination is a page we serve", async () => {
  const all = await config.redirects();
  // The only host-conditioned rules are the old hosts' 301s to dexcompare.io (tests/host-move.test.ts), first of all.
  const hostRules = all.filter((r) => r.has);
  assert.ok(hostRules.length > 0 && all.slice(0, hostRules.length).every((r) => r.has), "the host rules come first");
  const rules = all.filter((r) => !r.has);
  const articles = readFileSync(new URL("../../../archived/dexcompare/src/lib/articles.ts", import.meta.url), "utf8");
  const old = new Map([...articles.matchAll(/slug: "([^"]+)",\s*category: "(guide|blog)"/g)].map((m) => [m[1], m[2]]));
  assert.ok(old.size > 30, "read the old site's articles");
  for (const rule of rules) {
    assert.equal(rule.permanent, true, rule.source);
    const m = /^\/(guides|blog)\/([a-z0-9-]+)$/.exec(rule.source);
    if (m) assert.equal(old.get(m[2]), m[1] === "guides" ? "guide" : "blog", `${rule.source}: not an old ${m[1]} URL`);
    if (!rule.destination.includes(":")) assert.ok(served(rule.destination), `${rule.source} → ${rule.destination}: no such page`);
  }
  assert.match(rules.at(-1)!.source, /^\/guides\/:path\(/, "the blanket rule stays last");
  assert.equal(rules.at(-1)!.destination, "/about");
  const to = (p: string) => firstMatch(rules, p)?.destination;
  assert.equal(to("/guides"), "/au/guides");
  assert.equal(to("/guides/pokemon-sealed-products-explained"), "/au/guides/pokemon-sealed-products-explained");
  assert.equal(to("/guides/where-to-buy-pokemon-cards"), "/au/stores");
  assert.equal(to("/guides/how-to-buy-pokemon-sealed-product-for-less"), "/au/cheapest-packs");
  assert.equal(to("/guides/pokemon-card-sets-and-eras-explained"), "/au/sets");
  assert.equal(to("/blog/are-booster-boxes-worth-it"), "/au/guides/are-pokemon-booster-boxes-worth-it");
  assert.equal(to("/blog/cheapest-way-to-buy-pokemon-cards"), "/au/cheapest-packs");
  assert.equal(to("/blog/pokemon-30th-celebration-preorder-guide"), "/au/sets/30th-celebration");
  assert.equal(to("/blog/pitch-black-preorder-guide"), "/au/sets/pitch-black");
  assert.equal(to("/blog/chaos-rising-restock-playbook"), "/au/sets/chaos-rising");
  assert.equal(to("/deals"), "/au/deals");
  assert.equal(to("/card-value"), "/au/tools/value-checker", "the old value checker, Bing's top page on 2026-11-08");
  assert.equal(to("/guides/how-to-spot-fake-pokemon-cards"), "/about", "a singles-only guide still goes to About");
  assert.equal(to("/blog/pokemon-cards-as-an-investment"), undefined, "a singles-only blog post is left alone");
  assert.equal(to("/au/guides/pokemon-tcg-msrp"), undefined, "the new hub is never redirected");
  // The by-country guide lives at /guides/<slug>: the blanket rule skips it, and only it.
  assert.equal(to("/guides/pokemon-booster-box-prices-by-country"), undefined, "the by-country guide is served, not redirected");
  assert.ok(existsSync(new URL("(site)/guides/[slug]/page.tsx", APP)));
  assert.equal(to("/guides/pokemon-booster-box-prices-by-country-old"), "/about");
  assert.equal(to("/guides/pokemon-booster-box-prices-by-country/x"), "/about");
  assert.equal(to("/guides/how-to-grade-pokemon-cards/deep/path"), "/about");
});

test("Delta Reign ETB: a later shipment is read only from the store's own title", async () => {
  const { laterShipment, splitOffers } = await import("../src/content/guides/delta-reign-elite-trainer-box");
  assert.deepEqual(laterShipment("(Wave 2 Pre-Order Ships in 2-4 weeks) Pokemon TCG - Delta Reign Elite Trainer Box"), { later: true, wave: 2 });
  assert.deepEqual(laterShipment("[PREORDER] (Preorder) Pokémon TCG - Delta Reign - Elite Trainer Box - Wave 3 - 2026-12-03"), { later: true, wave: 3 });
  assert.deepEqual(laterShipment("Delta Reign - ETB Preorder (limit 1)"), { later: true, wave: null });
  // A launch pre-order the store never retitled is stock that ships now.
  assert.equal(laterShipment("Delta Reign Elite Trainer Box ETB Sealed (PREORDER - Release Date November 06, 2026)").later, false);
  assert.equal(laterShipment("[LIMIT ONE PER PERSON | PREORDER 6 NOV] Delta Reign Elite Trainer Box").later, false);
  assert.equal(laterShipment("Pokemon TCG: Mega Evolution Delta Reign Elite Trainer Box").later, false);
  const html = render("delta-reign-elite-trainer-box", "us");
  const t = text(html);
  assert.match(t, /Alpha Games/);
  assert.match(t, /Wave 2 pre-order/);
  assert.doesNotMatch(t, /Epsilon/, "a sold-out row is not in the in-stock tables");
  const { now, later } = splitOffers(fixture("delta-reign-elite-trainer-box").product!.offers);
  assert.deepEqual(now.map((o) => o.store), ["alpha", "gamma"]);
  assert.deepEqual(later.map((o) => o.store), ["beta", "delta"]);
});

test("Chaos Rising vs Perfect Order: the 'In this guide' tiles put the two sets side by side, box against box", async () => {
  const { headToHeadTiles } = await import("../src/content/guides/pokemon-chaos-rising-vs-perfect-order");
  const tile = (slug: string, set: string) => ({ slug, setCode: set, imageUrl: `https://img.example/${slug}.jpg`, lowestPriceCents: 1000 }) as never;
  const a = { lines: [{ label: "Booster Box", p: tile("me4-box", "me4") }, { label: "Elite Trainer Box", p: tile("me4-etb", "me4") }, { label: "Booster Bundle", p: tile("me4-bundle", "me4") }] };
  const b = { lines: [{ label: "Booster Box", p: null, missing: "None in stock right now" }, { label: "Elite Trainer Box", p: tile("me3-etb", "me3") }, { label: "Booster Bundle", p: tile("me3-bundle", "me3") }] };
  assert.deepEqual(headToHeadTiles(a, b).map((p: { slug: string }) => p.slug), ["me4-box", "me4-etb", "me3-etb", "me4-bundle"]);
  assert.deepEqual(headToHeadTiles({ lines: [] }, { lines: [] }), []);
});

test("Ultra-Premium Collections compared: one English retail box each, misspelt duplicates folded, store count decides 'general sale'", async () => {
  const { boxes, WIDE } = await import("../src/content/guides/pokemon-ultra-premium-collections-compared");
  const list = boxes(fixture("pokemon-ultra-premium-collections-compared").cards);
  const names = list.map((b) => b.p.name);
  assert.ok(!names.some((n) => /japanese/i.test(n)), "no other-language box");
  assert.equal(names.filter((n) => /ar(?:ceus|ecus)/i.test(n)).length, 1, "one Arceus box");
  assert.ok(names.includes("30th Celebration Ultra-Premium Collection (Day)") && names.includes("30th Celebration Ultra-Premium Collection (Night)"), "Day and Night stay two");
  assert.deepEqual(names[0], "Mega Charizard X ex Ultra-Premium Collection");
  for (const b of list) assert.equal(b.wide, b.p.inStockStores >= WIDE);
  const html = render("pokemon-ultra-premium-collections-compared", "us");
  assert.match(text(html), /about \$11\.67 a pack/, "Mega Charizard X: 18 packs");
  assert.match(text(html), /about \$9\.17 a pack/, "30th Celebration: 30 packs");
});

test("Pokémon case vs single boxes: the sum is the single's price times the case count, and the verdict counts only real pairs", async () => {
  const { caseSums, caseVerdict, CASES } = await import("../src/content/guides/pokemon-case-vs-booster-boxes");
  const data = fixture("pokemon-case-vs-booster-boxes");
  const sums = CASES.flatMap((c) => caseSums(data, c));
  assert.deepEqual(
    sums.map((s) => [s.code, s.caseProduct.productType, s.saves]),
    [
      ["me6", "Booster Box Case", -5000],
      ["me5", "Booster Box Case", 4000],
      ["me6", "Elite Trainer Box Case", -5000],
    ],
    "a bundle with no case open is no pair",
  );
  assert.equal(caseVerdict(sums, REGIONS.us), "1 of the 3 cases we can compare in the US today is cheaper than buying the same boxes one by one.");
  assert.match(caseVerdict([], REGIONS.us), /no sum to do today/);
});
