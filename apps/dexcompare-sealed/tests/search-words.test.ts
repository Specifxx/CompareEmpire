// What visitors type for a product in words its page does not say (22 December 2026: about two hundred searches a month found
// nothing), what the box shows when nothing has every word, and what it says when only the United States has it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { ProductCardData } from "../src/lib/data";
import { findProducts, rankSearch, searchCards, searchHref, searchOptions, suggestQuery } from "../src/lib/search-index";
import { ABROAD } from "../src/lib/use-abroad";

const card = (name: string, productType: string, setCode: string | null = null, o: Partial<ProductCardData> = {}): ProductCardData => ({
  slug: name.toLowerCase().replace(/\W+/g, "-"), name, productType, setCode, imageUrl: null, lowestPriceCents: 5000, inStockStores: 3, listedStores: 3,
  marketplaceOpen: false, medianOpenCents: null, releaseDate: null, ...o,
});
const MARKET = [
  card("Mega Evolution Elite Trainer Box", "Elite Trainer Box", "me1"),
  card("Mega Evolution Booster Box", "Booster Box", "me1"),
  card("Perfect Order Elite Trainer Box", "Elite Trainer Box", "me3"),
  card("Perfect Order Booster Box", "Booster Box", "me3"),
  card("30th Celebration Elite Trainer Box", "Elite Trainer Box", "cel30"),
  card("30th Celebration - Mini Tin - Pikachu", "Tin", "cel30"),
  card("Celebrations Elite Trainer Box", "Elite Trainer Box", "cel25"),
  card("Prismatic Evolutions Booster Bundle", "Booster Bundle", "sv8pt5"),
  card("Prismatic Evolutions Super-Premium Collection", "Ultra-Premium Collection", "sv8pt5"),
  card("Destined Rivals Elite Trainer Box", "Elite Trainer Box", "sv10"),
  card("Surging Sparks Booster Box", "Booster Box", "sv8"),
  card("Scarlet & Violet Booster Box", "Booster Box", "sv1"),
  card("Scarlet & Violet 151 Elite Trainer Box", "Elite Trainer Box", "sv3pt5"),
  card("Crown Zenith Elite Trainer Box", "Elite Trainer Box", "swsh12pt5"),
  card("Vivid Voltage Booster Box", "Booster Box", "swsh4"),
  card("Chilling Reign Elite Trainer Box", "Elite Trainer Box", "swsh6"),
  card("Chilling Reign Booster Box", "Booster Box", "swsh6"),
  card("Silver Tempest - Checklane Blister - Cranidos", "Blister", "swsh12"),
  card("Silver Tempest Booster Pack", "Booster Pack", "swsh12"),
  card("Sword & Shield Booster Box", "Booster Box", "swsh1"),
  card("Evolutions Booster Box", "Booster Box", "xy12"),
  card("Burning Shadows Booster Box", "Booster Box", "sm3"),
  card("Holiday Calendar 2025", "Collection"),
  card("Premium Poster Collection: Mega Gardevoir", "Collection", "me2pt5"),
  card("Mask of Change Japanese Booster Pack (SV6)", "Japanese Booster Pack", "ja-sv6"),
];
const names = (q: string) => searchCards(MARKET, q).map((p) => p.name);
const closest = (q: string) => {
  const r = rankSearch(MARKET, q);
  assert.equal(r.total, 0, `${q}: never counted as found`);
  assert.equal(r.products.length, 0);
  return r.closest.map((p) => p.name);
};

test("the series typed before the set, or for the set that has its name", () => {
  assert.deepEqual(names("sword shield vivid voltage booster box"), ["Vivid Voltage Booster Box"]);
  assert.deepEqual(names("scarlet and violet destined rivals etb"), ["Destined Rivals Elite Trainer Box"]);
  const all = names("sword and shield booster box");
  assert.equal(all[0], "Sword & Shield Booster Box", "the set of that name first");
  assert.deepEqual([...all].sort(), ["Chilling Reign Booster Box", "Sword & Shield Booster Box", "Vivid Voltage Booster Box"]);
  assert.equal(names("scarlet violet base set booster box")[0], "Scarlet & Violet Booster Box");
  assert.equal(names("mega evolution base booster box")[0], "Mega Evolution Booster Box");
});

test("another name for the same product", () => {
  assert.deepEqual(names("30th anniversary etb"), ["30th Celebration Elite Trainer Box"]);
  assert.deepEqual(names("25th anniversary etb"), ["Celebrations Elite Trainer Box"]);
  assert.deepEqual(names("advent calendar"), ["Holiday Calendar 2025"]);
  assert.deepEqual(names("silver tempest single pack blister"), ["Silver Tempest - Checklane Blister - Cranidos"]);
  assert.deepEqual(names("prismatic evolutions spc"), ["Prismatic Evolutions Super-Premium Collection"]);
  assert.deepEqual(names("prismatic evolutions 6 pack"), ["Prismatic Evolutions Booster Bundle"]);
  assert.deepEqual(names("team rocket etb"), ["Destined Rivals Elite Trainer Box"]);
  assert.equal(names("celebrations")[0], "Celebrations Elite Trainer Box", "the set of that name before the 30th Celebration");
});

test("a set's code however it is written, also on the way to it", () => {
  for (const q of ["sv8", "sv08", "SV08"]) assert.equal(names(q)[0], "Surging Sparks Booster Box", q);
  assert.deepEqual(names("sv8.5 bundle"), ["Prismatic Evolutions Booster Bundle"]);
  assert.deepEqual(names("sv3.5"), ["Scarlet & Violet 151 Elite Trainer Box"]);
  assert.deepEqual(names("sv151"), ["Scarlet & Violet 151 Elite Trainer Box"]);
  assert.deepEqual(names("swsh12.5"), ["Crown Zenith Elite Trainer Box"]);
  assert.ok(names("me03").includes("Perfect Order Booster Box"));
  assert.ok(names("me0").length > 0);
});

test("words that name no product are left out only when nothing has them", () => {
  assert.equal(names("cheap booster box").length, names("booster box").length);
  assert.deepEqual(names("factory sealed vivid voltage booster box"), ["Vivid Voltage Booster Box"]);
  assert.deepEqual(names("cheap perfect order etb"), ["Perfect Order Elite Trainer Box"], '"order" is a word of the set');
  assert.equal(suggestQuery(MARKET, "cheap booster box"), null, "nothing was corrected");
  assert.deepEqual(names("chilling reign booster box 36 packs"), ["Chilling Reign Booster Box"]);
  assert.deepEqual(names("surging sparks booster pack"), [], "a box is not a pack: it is only the closest");
  assert.equal(findProducts(MARKET, "surging sparks booster pack").closest[0].name, "Surging Sparks Booster Box");
  for (const q of ["pokemon cards", "in stock", "cheap"]) assert.equal(names(q).length, MARKET.length, `"${q}" names no product: every product`);
});

test("a year no product has is left out, and a product of another year is never shown as found", () => {
  const decks = [card("2025 Pokemon English TCG World Championships Deck", "Deck"), ...MARKET];
  assert.equal(searchCards(decks, "world championship deck 2025")[0].name, "2025 Pokemon English TCG World Championships Deck");
  const miss = findProducts(decks, "world championship deck 2024");
  assert.deepEqual(miss.products, []);
  assert.equal(miss.closest[0].name, "2025 Pokemon English TCG World Championships Deck");
  assert.equal(searchCards(MARKET, "holiday calendar 2025")[0].name, "Holiday Calendar 2025");
  assert.deepEqual(searchCards(MARKET, "holiday calendar 2026"), []);
  assert.equal(searchCards(MARKET, "surging sparks booster box 2026")[0].name, "Surging Sparks Booster Box");
});

test("a missing space and the three-letter words of a kind", () => {
  assert.equal(suggestQuery(MARKET, "boosterbox"), "booster box");
  assert.deepEqual(names("vividvoltage"), ["Vivid Voltage Booster Box"]);
  assert.equal(suggestQuery(MARKET, "booster bix"), "booster box");
  assert.equal(suggestQuery(MARKET, "erb"), "etb");
  assert.equal(names("mew").length, 0, "any other three letters mean what they say");
  assert.equal(names("vivid voltage 37").length, 0, "a figure is never a typo");
});

test("nothing has every word: the closest products, never counted as found", () => {
  assert.equal(closest("prismatic evolutions booster box")[0], "Prismatic Evolutions Booster Bundle", "the set asked for, not Evolutions'");
  assert.equal(closest("chilling reign elite trainer box shadow rider")[0], "Chilling Reign Elite Trainer Box");
  assert.equal(closest("mega evolution etb gardevoir")[0], "Mega Evolution Elite Trainer Box", "set and kind named: before a name with the odd word");
  assert.deepEqual(closest("heroic charge tin"), ["30th Celebration - Mini Tin - Pikachu"], '"charge" is not read as "change"');
  assert.deepEqual(closest("heroic charge"), [], "no word we know: nothing is close");
  assert.equal(closest("prismtic evolutions sleeve")[0].startsWith("Prismatic Evolutions"), true, "…but a long word with one letter wrong is still read");
  assert.deepEqual(closest("graded"), []);
  assert.equal(closest("burning shadows sleeved booster jangmo")[0], "Burning Shadows Booster Box");
  assert.deepEqual(findProducts(MARKET, "vivid voltage booster box").closest, [], "a search that finds something has no such list");
});

test("two versions asked for at once: both products, not a miss", () => {
  const upc = [card("30th Celebration Ultra-Premium Collection (Day)", "Ultra-Premium Collection"), card("30th Celebration Ultra-Premium Collection (Night)", "Ultra-Premium Collection"), ...MARKET];
  const both = upc.slice(0, 2).map((p) => p.name);
  for (const q of ["30th celebration ultra premium collection day and night", "30th celebration ultra premium collection day & night", "30th celebration UPC day/night", "30th celebration upc pair", "30th celebration upc both"])
    assert.deepEqual(searchCards(upc, q).map((p) => p.name), both, q);
  assert.deepEqual(searchCards(upc, "30th celebration upc day").map((p) => p.name), both.slice(0, 1), "one version asked for is one product");
  assert.deepEqual(searchCards(upc, "30th celebration upc day and dusk"), [], "a version nobody has is not made up");
});

test("the list's options: the closest, then the United States when only it has the product, then the full page", () => {
  const near = rankSearch(MARKET, "prismatic evolutions booster box", 8);
  const opts = searchOptions("sg", "prismatic evolutions booster box", { products: near.closest.slice(0, 2), total: 0, more: true }, { region: ABROAD, total: 2 });
  assert.deepEqual(opts.map((o) => o.kind), ["product", "product", "abroad", "all"]);
  assert.equal(opts[0].href, `/sg/p/${near.closest[0].slug}`, "a product of the visitor's own region");
  assert.equal(opts[2].href, searchHref("us", "prismatic evolutions booster box"));
  const all = opts[3];
  assert.equal(all.kind === "all" && all.label, "See more of the closest");
  for (const total of [0, null]) {
    assert.deepEqual(searchOptions("sg", "zzz", { products: [], total: 0 }, { region: ABROAD, total }).map((o) => o.kind), ["all"], "none there, or not known yet: no row");
  }
});

test("the pages say what they show, and look abroad only after a miss outside the United States", () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const box = read("components/SearchBox.tsx");
  assert.match(box, /No exact match for &ldquo;<b className="text-ink">\{term\}<\/b>&rdquo; in \{REGIONS\[region\]\.inName\}\. The closest:/);
  assert.match(box, /useAbroad\(region, term, !!ix && !!term && ranked\.total === 0\)/);
  const grid = read("components/BrowseGrid.tsx");
  assert.match(grid, /const missed = !!ready && !!search && !search\.products\.length;/, "over the region's whole list, never the page's 48 rows");
  assert.match(grid, /No exact match for &ldquo;<b className="text-ink">\{q\.trim\(\)\}<\/b>&rdquo;\. The closest:/);
  const abroad = read("lib/use-abroad.ts");
  assert.match(abroad, /miss && region !== ABROAD \? term : ""/);
  assert.doesNotMatch(abroad, /from "\.\/search-index"/, "the ranking is loaded on demand: the header's box is on every page");
  for (const f of ["components/tools/ValueChecker.tsx", "components/tools/LinkChecker.tsx", "components/basket/BasketSearch.tsx"]) assert.match(read(f), /The closest:/, f);
  assert.match(read("app/(site)/privacy/page.tsx"), /When a search finds nothing, or only after we put a typo right, the words searched for/);
});
