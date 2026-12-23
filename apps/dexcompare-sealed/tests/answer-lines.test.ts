// The first line under a page's heading (lib/answer-lines.ts, components/AnswerLine.tsx; owner, 2026-12-22, AEO). Free ChatGPT answers
// from the title and about 200 characters from the heading on, so the price, the day and our name must stand there, and only real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnswerLead, AnswerLine } from "../src/components/AnswerLine";
import {
  askedFirst,
  bestAnswer,
  chaseAnswer,
  cheapestAnswer,
  dealsAnswer,
  movesAnswer,
  msrpAnswer,
  nextSetAnswer,
  olderAnswer,
  packsAnswer,
  partsText,
  preorderAnswer,
  productAnswer,
  restockAnswer,
  setAnswer,
  wantedAnswer,
  type AnswerCard,
  type BestFact,
  type MsrpFact,
} from "../src/lib/answer-lines";
import { REGIONS } from "../src/lib/regions";

(globalThis as Record<string, unknown>).React = React; // the components' JSX, under tsx's classic runtime
const DAY = "2026-12-22T03:10:00Z";
const card = (productType: string, cents: number | null, stores: number, marketplaceOpen = false, name = `Test Set ${productType}`): AnswerCard => ({ name, productType, lowestPriceCents: cents, inStockStores: stores, marketplaceOpen });

test("a pre-order page opens with the cheapest booster box and Elite Trainer Box, each with its store", () => {
  const open = [
    { productType: "Booster Pack", cents: 499, store: "Pack Shop" },
    { productType: "Elite Trainer Box", cents: 5524, store: "Pack Shop" },
    { productType: "Booster Box", cents: 15999, store: "Dearer Shop" },
    { productType: "Booster Box", cents: 14997, store: "Larry's Game Store" },
  ];
  assert.equal(partsText(preorderAnswer("Flowing Fists", REGIONS.us, open, DAY)), "Cheapest Flowing Fists pre-orders in US stores on 22 Dec 2026: Booster Box $149.97 at Larry's Game Store, Elite Trainer Box $55.24 at Pack Shop.");
  // One type open: one price. Nothing open: it says so, never a price.
  assert.equal(partsText(preorderAnswer("Flowing Fists", REGIONS.sg, [{ productType: "Booster Box", cents: 30000, store: "TEFUDA" }], DAY)), "Cheapest Flowing Fists pre-orders in Singapore stores on 22 Dec 2026: Booster Box S$300 at TEFUDA.");
  // A shop whose own name ends in a full stop ends the sentence with it.
  assert.match(partsText(preorderAnswer("Flowing Fists", REGIONS.sg, [{ productType: "Booster Box", cents: 30000, store: "Geek & Co." }], DAY)), / at Geek & Co\.$/);
  assert.equal(partsText(preorderAnswer("Flowing Fists", REGIONS.nz, [], DAY)), "No New Zealand store we check was taking Flowing Fists pre-orders on 22 Dec 2026.");
  // A check time we could not read is never guessed.
  assert.equal(partsText(preorderAnswer("Flowing Fists", REGIONS.nz, [], null)), "No New Zealand store we check was taking Flowing Fists pre-orders today.");
});

test("a set page opens with the cheapest of what people ask for, and a marketplace is never called a store", () => {
  const products = [card("Booster Pack", 799, 40), card("Elite Trainer Box", 9895, 58), card("Booster Bundle", 5895, 45), card("Tin", 2499, 3)];
  assert.equal(partsText(setAnswer("Pokémon 30th Celebration", REGIONS.us, products, false, DAY)), "Cheapest Pokémon 30th Celebration prices in the US on 22 Dec 2026: Elite Trainer Box $98.95 (58 stores), Booster Bundle $58.95 (45 stores).");
  assert.match(partsText(setAnswer("Pokémon Flowing Fists", REGIONS.us, [card("Booster Box", 14997, 1)], true, DAY)), /^Cheapest Pokémon Flowing Fists pre-orders in the US .*Booster Box \$149\.97 \(1 store\)\.$/);
  assert.match(partsText(setAnswer("Pokémon Crown Zenith", REGIONS.us, [card("Elite Trainer Box", 19000, 0, true)], false, DAY)), /Elite Trainer Box \$190 \(on TCGplayer\)\.$/);
  // Sold out: no price, though the card remembers its last one.
  const sold = partsText(setAnswer("Pokémon Fossil", REGIONS.uk, [card("Booster Box", 900000, 0)], false, DAY));
  assert.equal(sold, "Every Pokémon Fossil product we track was sold out in the UK on 22 Dec 2026.");
});

test("a hub names its cheapest in stock, or says nothing is", () => {
  assert.equal(partsText(cheapestAnswer("Ultra-Premium Collection", REGIONS.us, card("Collection", 21999, 25, false, "Mega Charizard X ex Ultra-Premium Collection"), DAY)), "Cheapest Ultra-Premium Collection in the US on 22 Dec 2026: Mega Charizard X ex Ultra-Premium Collection, $219.99 (25 stores).");
  for (const none of [null, card("Collection", 21999, 0)]) assert.equal(partsText(cheapestAnswer("Ultra-Premium Collection", REGIONS.sg, none, DAY)), "No Ultra-Premium Collection we track was in stock in Singapore on 22 Dec 2026.");
});

test("back in stock opens with the newest return and how many came back", () => {
  const items = [{ card: card("Collection", 5499, 1, false, "30th Celebration Binder Collection"), day: "2026-12-21" }, { card: card("Tin", 2499, 0, true), day: "2026-12-20" }];
  assert.equal(partsText(restockAnswer(REGIONS.us, items, 7, false)), "Newest restock in the US: 30th Celebration Binder Collection, $54.99 at 1 store, back on 21 Dec 2026. 2 products came back in the last 7 days.");
  assert.match(partsText(restockAnswer(REGIONS.us, items, 7, true)), /2\+ products came back/);
  assert.match(partsText(restockAnswer(REGIONS.us, items.slice(1), 7, false)), /\$24\.99 on TCGplayer, back on 20 Dec 2026\.$/);
  assert.equal(partsText(restockAnswer(REGIONS.sg, [], 7, false)), "Nothing came back into stock in Singapore in the last 7 days.");
});

test("the home pages and All sealed open with the box most people want, at its cheapest store, on the day we read that price", () => {
  const box = { name: "Delta Reign Booster Box", cents: 14999, store: "Black Vault Gaming", seen: DAY };
  assert.equal(partsText(wantedAnswer(REGIONS.us, box)), "Cheapest Delta Reign Booster Box in US stores on 22 Dec 2026: $149.99 at Black Vault Gaming.");
  // "stores", never the whole country: a TCGplayer seller may ask less, and is not a store.
  assert.match(partsText(wantedAnswer(REGIONS.au, { ...box, cents: 29999 })), / in Australian stores on 22 Dec 2026: A\$299\.99 at /);
  assert.match(partsText(wantedAnswer(REGIONS.sg, { ...box, store: "Geek & Co." })), / at Geek & Co\.$/);
  assert.deepEqual(wantedAnswer(REGIONS.ae, null), []);
});

test("a product page opens with its cheapest store, and with TCGplayer's price beside it when that is lower", () => {
  const facts = { heading: "Pokémon Ascended Heroes Elite Trainer Box", pre: false, store: { name: "Flipside Gaming", cents: 11495, seen: DAY }, tcgplayer: null, open: 12, listed: 20 };
  const line = (extra: Partial<Parameters<typeof productAnswer>[1]> = {}, r = REGIONS.us) => partsText(productAnswer(r, { ...facts, ...extra }));
  const said = "Cheapest in-stock price for Pokémon Ascended Heroes Elite Trainer Box in US stores (checked by DexCompare 22 Dec 2026): $114.95 at Flipside Gaming";
  assert.equal(line(), `${said}, 12 of 20 US stores in stock.`);
  // "in US stores", never "in the US": the page's own table shows TCGplayer's row, and calls it the best price when it asks less.
  assert.equal(line({ tcgplayer: { cents: 9900, seen: DAY } }), `${said} ($99.00 on TCGplayer), 12 of 20 US stores in stock.`);
  assert.equal(line({ tcgplayer: { cents: 11495, seen: DAY } }), `${said}, 12 of 20 US stores in stock.`);
  assert.match(line({ pre: true, open: 1, listed: 1 }, REGIONS.uk), /^Cheapest pre-order price for .* in UK stores .*, 1 of 1 UK store taking pre-orders\.$/);
  // Only TCGplayer has it: its price, and that no store does. Nothing open: nothing, never a last price.
  assert.equal(line({ store: null, tcgplayer: { cents: 9900, seen: DAY }, open: 0 }), "Pokémon Ascended Heroes Elite Trainer Box on TCGplayer (checked by DexCompare 22 Dec 2026): $99.00. No US store we check has it in stock.");
  assert.match(line({ pre: true, store: null, tcgplayer: { cents: 9900, seen: DAY }, open: 0 }), /No US store we check is taking pre-orders\.$/);
  assert.deepEqual(productAnswer(REGIONS.us, { ...facts, store: null, open: 0 }), []);
});

test("a long name is left to the heading, so a product's price stays inside the 200 characters an index keeps", () => {
  const line = (heading: string, only = false) => partsText(productAnswer(REGIONS.us, { heading, pre: false, store: only ? null : { name: "Flipside Gaming", cents: 123495, seen: DAY }, tcgplayer: only ? { cents: 123495, seen: DAY } : null, open: 1, listed: 2 }));
  const long = "Pokémon Scarlet & Violet: Prismatic Evolutions Super-Premium Collection (Best Buy Exclusive) Case of Six Boxes";
  assert.equal(line(long), "Cheapest in-stock price in US stores (checked by DexCompare 22 Dec 2026): $1,234.95 at Flipside Gaming, 1 of 2 US stores in stock.");
  assert.equal(line(long, true), "On TCGplayer (checked by DexCompare 22 Dec 2026): $1,234.95. No US store we check has it in stock.");
  for (const heading of ["Pokémon Ascended Heroes Elite Trainer Box", long, "x".repeat(50), "x".repeat(54), "x".repeat(55), "x".repeat(56), "x".repeat(70), "x".repeat(105)])
    for (const only of [false, true]) assert.match(`${heading} ${line(heading, only)}`.slice(0, 200), /\$1,234\.95/, `${heading.length} characters`);
});

test("a deals page opens with the two deals people want, each with its price and how far under the median it is", () => {
  const box = { name: "Delta Reign Booster Box", cents: 14999, pct: 17 };
  const blister = { name: "Delta Reign 3 Pack Blister", cents: 1200, pct: 44 };
  assert.equal(partsText(dealsAnswer(REGIONS.us, [box, blister], DAY)), "Top deals in the US on 22 Dec 2026: Delta Reign Booster Box $149.99 (17% under the store median), Delta Reign 3 Pack Blister $12.00 (44% under).");
  assert.equal(partsText(dealsAnswer(REGIONS.nz, [box], DAY)), "Top deal in New Zealand on 22 Dec 2026: Delta Reign Booster Box NZ$149.99 (17% under the store median).");
  // No deal today: nothing, and the page keeps its own sentence.
  assert.deepEqual(dealsAnswer(REGIONS.ae, [], DAY), []);
});

test("price moves open with the biggest fall and the biggest rise, from and to", () => {
  const down = { name: "Phantasmal Flames Booster Box", before: 35001, after: 25505, pct: -27 };
  const up = { name: "Pitch Black Elite Trainer Box", before: 12500, after: 19999, pct: 60 };
  assert.equal(partsText(movesAnswer(REGIONS.us, down, up, "2026-12-22")), "In the US, week to 22 Dec 2026. Biggest fall: Phantasmal Flames Booster Box, $350.01 to $255.05 (−27%). Biggest rise: Pitch Black Elite Trainer Box, $125 to $199.99 (+60%).");
  assert.match(partsText(movesAnswer(REGIONS.us, null, up, "2026-12-22")), /^In the US, week to 22 Dec 2026\. Biggest rise: /);
  assert.deepEqual(movesAnswer(REGIONS.us, null, null, "2026-12-22"), []);
  // The Hot 100 is a chart of rises, so it says the rise first.
  assert.match(partsText(movesAnswer(REGIONS.us, down, up, "2026-12-22", "up")), /^In the US, week to 22 Dec 2026\. Biggest rise: .+\(\+\d+%\)\. Biggest fall: .+\(−\d+%\)\.$/);
  assert.match(partsText(movesAnswer(REGIONS.us, null, up, "2026-12-22", "up")), /^In the US, week to 22 Dec 2026\. Biggest rise: [^:]+\.$/);
});

test("the cheapest packs page opens with the price of one pack, and what buying it that way costs", () => {
  const bundle = card("Booster Bundle", 2688, 3, true, "Chaos Rising Booster Bundle");
  assert.equal(
    partsText(packsAnswer(REGIONS.us, { card: bundle, packs: 6, perPack: 448 }, DAY)),
    "Cheapest per pack in stock in the US on 22 Dec 2026: Chaos Rising Booster Bundle, $4.48 a pack ($26.88 for 6 packs, 3 stores and TCGplayer).",
  );
  assert.match(partsText(packsAnswer(REGIONS.uk, { card: card("Booster Pack", 399, 5, false, "Chaos Rising Booster Pack"), packs: 1, perPack: 399 }, DAY)), /: Chaos Rising Booster Pack, £3\.99 a pack \(5 stores\)\.$/);
  assert.deepEqual(packsAnswer(REGIONS.sg, null, DAY), []);
  assert.deepEqual(packsAnswer(REGIONS.sg, { card: card("Booster Bundle", 2688, 0), packs: 6, perPack: 448 }, DAY), [], "sold out is not an answer");
});

test("in stock at MSRP opens with the most wanted box and Elite Trainer Box at MSRP or less, each with who has it", () => {
  const rows: MsrpFact[] = [
    { productType: "Elite Trainer Box", name: "Ascended Heroes Elite Trainer Box", cents: 5499, msrp: 4999, store: "Dear Shop" },
    { productType: "Elite Trainer Box", name: "Chaos Rising Elite Trainer Box", cents: 4999, msrp: 4999, store: "Flipside Gaming" },
    { productType: "Elite Trainer Box", name: "Perfect Order Elite Trainer Box", cents: 4499, msrp: 4999, store: "Pack Shop" },
    { productType: "Booster Box", name: "Chaos Rising Booster Box", cents: 15898, msrp: 16164, store: null },
  ];
  // The most wanted that is really at MSRP: over it is not "at MSRP", and a cheaper box fewer people want does not lead.
  assert.equal(
    partsText(msrpAnswer(REGIONS.us, rows, DAY)),
    "At MSRP or less in the US on 22 Dec 2026: Chaos Rising Booster Box $158.98 on TCGplayer (MSRP $161.64), Chaos Rising Elite Trainer Box $49.99 at Flipside Gaming (MSRP $49.99).",
  );
  assert.deepEqual(msrpAnswer(REGIONS.us, rows.slice(0, 1), DAY), []);
});

test("a ranked guide opens with the box at the top, where it is cheapest and what a pack comes to, then the two after it", () => {
  const fact = (name: string, cents: number, store: string | null, more: Partial<BestFact> = {}): BestFact => ({ name, cents, perPack: Math.round(cents / 36), stores: 92, store: store ? { name: store, cents } : null, tcgplayer: false, ...more });
  const boxes = [fact("Delta Reign", 14999, "Black Vault Gaming"), fact("Perfect Order", 14999, "Black Vault Gaming"), fact("Chaos Rising", 15999, null)];
  assert.equal(
    partsText(bestAnswer("booster box", REGIONS.us, boxes, DAY)),
    "Best booster box in the US on 22 Dec 2026: Delta Reign, $149.99 at Black Vault Gaming ($4.17 a pack, 92 stores). Next: Perfect Order $149.99, Chaos Rising $159.99.",
  );
  // TCGplayer asks less than every store: its price is named as its own, with the cheapest store's beside it.
  const etb = fact("Chaos Rising", 5800, null, { perPack: 644, stores: 67, store: { name: "Time Travelers Online", cents: 6499 }, tcgplayer: true });
  assert.equal(
    partsText(bestAnswer("Elite Trainer Box", REGIONS.us, [etb], DAY)),
    "Best Elite Trainer Box in the US on 22 Dec 2026: Chaos Rising, $58.00 on TCGplayer, $64.99 at Time Travelers Online ($6.44 a pack, 67 stores).",
  );
  // No store known for the price: the price alone. Nothing to rank: no line.
  assert.equal(partsText(bestAnswer("booster box", REGIONS.uk, [fact("Delta Reign", 15000, null, { perPack: 417, stores: 1 })], null)), "Best booster box in the UK today: Delta Reign, £150 (£4.17 a pack, 1 store).");
  assert.deepEqual(bestAnswer("booster box", REGIONS.uk, [], DAY), []);
});

test("the release calendar opens with the next set, its day and its cheapest pre-orders", () => {
  const next = { name: "Flowing Fists", releaseDate: "2027-02-06" };
  assert.equal(
    partsText(nextSetAnswer(REGIONS.us, next, [card("Elite Trainer Box", 5524, 9), card("Booster Box", 14997, 1), card("Tin", 2499, 0)], DAY)),
    "Next Pokémon set: Flowing Fists, out 6 Feb 2027. Cheapest pre-orders in the US on 22 Dec 2026: Booster Box $149.97 (1 store), Elite Trainer Box $55.24 (9 stores).",
  );
  assert.equal(partsText(nextSetAnswer(REGIONS.ae, next, [], DAY)), "Next Pokémon set: Flowing Fists, out 6 Feb 2027.");
  assert.deepEqual(nextSetAnswer(REGIONS.us, null, [], DAY), []);
});

test("older sets open with two that most stores still have; chase cards with the newest set's dearest three", () => {
  const items = [card("Booster Bundle", 4999, 5, true, "Surging Sparks Booster Bundle"), card("Elite Trainer Box", 9900, 4, false, "Prismatic Evolutions Elite Trainer Box"), card("Booster Box", 40000, 2)];
  assert.equal(
    partsText(olderAnswer(REGIONS.us, items, DAY)),
    "Older sets most US stores still have on 22 Dec 2026: Surging Sparks Booster Bundle $49.99 (5 stores and TCGplayer), Prismatic Evolutions Elite Trainer Box $99.00 (4 stores).",
  );
  assert.deepEqual(olderAnswer(REGIONS.sg, [], DAY), []);
  const cards = ["Mega Lucario ex", "Umbreon ex", "Pikachu ex", "Eevee"].map((name, i) => ({ name, price: `US$${400 - i * 100}.00` }));
  assert.equal(partsText(chaseAnswer("Delta Reign", cards, "2026-12-21")), "Most valuable Delta Reign cards on 21 Dec 2026 (TCGplayer market price): Mega Lucario ex US$400.00, Umbreon ex US$300.00, Pikachu ex US$200.00.");
  assert.deepEqual(chaseAnswer("Delta Reign", [], DAY), []);
});

test("what people ask for comes first, the cheapest of each type", () => {
  const rows = [{ productType: "Tin", cents: 100 }, { productType: "Booster Bundle", cents: 3000 }, { productType: "Elite Trainer Box", cents: 6000 }, { productType: "Elite Trainer Box", cents: 5000 }, { productType: "Booster Box", cents: 15000 }];
  assert.deepEqual(askedFirst(rows, 3).map((x) => [x.productType, x.cents]), [["Booster Box", 15000], ["Elite Trainer Box", 5000], ["Booster Bundle", 3000]]);
  assert.deepEqual(askedFirst([]), []);
});

test("the drawn line says who checked, how many stores and when, and nothing at all without an answer", () => {
  const draw = (p: Partial<Parameters<typeof AnswerLine>[0]>) => renderToStaticMarkup(React.createElement(AnswerLine, { parts: ["Cheapest box: ", { price: "$1.00" }, " on ", { date: "22 Dec 2026" }, "."], stores: 1295, adjective: "US", ...p }));
  const html = draw({ checked: new Date(DAY), tail: "Out 6 February 2027." });
  const text = html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  assert.match(text, /^Cheapest box: \$1\.00 on 22 Dec 2026\. DexCompare checked 1,295 US stores .+\. Out 6 February 2027\.$/);
  assert.match(html, /^<p [^>]*data-answer="">/);
  assert.match(html, /<strong [^>]*>\$1\.00<\/strong>/);
  assert.match(html, /<span data-checked-date="">22 Dec 2026<\/span>/);
  assert.match(draw({}).replace(/<[^>]+>/g, ""), /DexCompare checks 1,295 US stores\.$/);
  assert.equal(draw({ parts: [] }), "");
});

test("the price, the day and our name stand in the 200 characters an assistant keeps", () => {
  const set = partsText(setAnswer("Pokémon Phantasmal Flames", REGIONS.us, [card("Booster Box", 25505, 44), card("Elite Trainer Box", 9895, 51)], false, DAY));
  const pre = partsText(preorderAnswer("Phantasmal Flames", REGIONS.au, [{ productType: "Booster Box", cents: 29900, store: "Spellroo Gaming" }, { productType: "Elite Trainer Box", cents: 16900, store: "Grailborne" }], DAY));
  const home = `Every price. One look. ${partsText(wantedAnswer(REGIONS.nz, { name: "Phantasmal Flames Booster Box", cents: 35999, store: "Game Academia New Zealand", seen: DAY }))}`;
  for (const line of [set, pre, home]) assert.ok(`${line} DexCompare checked`.length <= 200, `${line.length}: ${line}`);
});

test("on every page the line is the first text after the heading", () => {
  const page = (p: string) => readFileSync(new URL(`../src/app/[region]/${p}/page.tsx`, import.meta.url), "utf8");
  for (const p of ["preorders/[set]", "sets/[set]", "back-in-stock", "price-moves", "hot-100", "ultra-premium-collections"]) {
    const src = page(p);
    const after = src.slice(src.indexOf("</h1>") + 5);
    const line = after.indexOf("<AnswerLine");
    assert.ok(line > 0, `${p}: no answer line`);
    assert.doesNotMatch(after.slice(0, line), /<(p|h2|li|dl|details)\b/, `${p}: something is said before the answer`);
  }
  // The product page writes its line in the page itself, right after its heading; the type page draws its own (its price links to the product).
  assert.match(page("p/[slug]"), /<h1 [^>]*>\{heading\}<\/h1>\s*<\/div>\s*\{\/\*[\s\S]*?\*\/\}\s*\{answer\.length > 0 && \(\s*<p className="[^"]*" data-answer="">\s*<AnswerParts parts=\{answer\} \/>/);
  assert.match(page("type/[type]"), /"in-stock"\} price \{SITE_NAME\} found in \{r\.inName\}\s*\{checked && \(\s*<>\s*\{" "\}\s*on <span data-checked-date="">\{dayMonthYear\(checked\)\}<\/span>/);
});

test("a guide's opening stands between its heading and its byline, on the region's page and on the by-country one (2026-12-26)", () => {
  for (const p of ["[region]/guides/[slug]", "(site)/guides/[slug]"]) {
    const src = readFileSync(new URL(`../src/app/${p}/page.tsx`, import.meta.url), "utf8");
    const between = src.slice(src.indexOf("</h1>") + 5, src.indexOf('<p className="ph-meta'));
    assert.match(between, /data-answer="">\s*\{(?:outline\.)?intro\}/, `${p}: the opening comes right after the heading`);
    assert.doesNotMatch(between, /<(?:p|ul|nav|TocDisclosure)\b/, `${p}: something is said before the answer`);
  }
  // Drawn there, so the body leaves it out; a guide with its own answer line keeps its opening in the body.
  assert.match(readFileSync(new URL("../src/content/guides/kit.tsx", import.meta.url), "utf8"), /\{outline\.answer\?\.length \? <div className="mt-8">\{outline\.intro\}<\/div> : null\}/);
});

test("the pages ChatGPT opens most open with a price and a day too: both homes, All sealed, the deals and the sale pages (2026-12-22)", () => {
  const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
  const after = (p: string) => src(p).slice(src(p).indexOf("</h1>") + 5);
  // The landing page's line stands first in the server HTML, for a reader that runs no script.
  assert.match(after("app/(site)/page.tsx"), /^\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<HomeLine initial=\{line\}>/);
  // The slogan the owner approved, then the price.
  assert.match(after("app/[region]/page.tsx"), /^[\s\S]{0,260}data-answer="">\s*Every price\. One look\.\{" "\}\s*\{line\.length > 0 \? \(\s*<>\s*<AnswerParts parts=\{line\} \/> \{SITE_NAME\} checks/);
  for (const p of ["app/[region]/sealed/Browse.tsx", "app/[region]/deals/page.tsx", "components/SaleSeasonPage.tsx"]) {
    const rest = after(p);
    const line = rest.indexOf("<AnswerParts");
    assert.ok(line > 0, `${p}: no answer`);
    assert.doesNotMatch(rest.slice(rest.indexOf("<p "), line), /<\/(p|h2|li)>/, `${p}: something is said before the answer`);
  }
});

test("the list pages an assistant's index reads daily open with their answer: compare, per pack, MSRP, Japanese, releases, older sets, chase cards (2026-12-22)", () => {
  for (const p of ["compare-pokemon-card-prices", "cheapest-packs", "in-stock-at-msrp", "japanese", "releases", "out-of-print", "chase-cards"]) {
    const src = readFileSync(new URL(`../src/app/[region]/${p}/page.tsx`, import.meta.url), "utf8");
    assert.match(src.slice(src.indexOf("</h1>") + 5), /^\s*<p className="ph-lede" data-answer="">\s*<AnswerLead parts=\{line\} \/>/, `${p}: something is said before the answer`);
  }
  assert.equal(renderToStaticMarkup(React.createElement(AnswerLead, { parts: ["From ", { price: "$1.00" }, "."] })), 'From <strong class="font-semibold tabular-nums text-ink">$1.00</strong>. ');
  assert.equal(renderToStaticMarkup(React.createElement(AnswerLead, { parts: [] })), "");
});

test("the landing page's line is a real store's price in every region, and none is made up where no store has a box", async () => {
  const before = process.env.PUBLIC_DATA_MODE;
  process.env.PUBLIC_DATA_MODE = "files";
  const R = require("react") as { cache?: unknown };
  if (typeof R.cache !== "function") R.cache = (fn: unknown) => fn;
  try {
    const { homeLine } = await import("../src/lib/home-line");
    const { productPage, wantedOfType } = await import("../src/lib/data");
    const { REGION_LIST } = await import("../src/lib/regions");
    const { money } = await import("../src/lib/format");
    let said = 0;
    for (const r of REGION_LIST) {
      const parts = await homeLine(r);
      const wanted = (await wantedOfType(r.market, "Booster Box")).filter((p) => p.inStockStores > 0);
      if (!parts.length) {
        assert.equal(wanted.length, 0, `${r.region}: a store has a box and the page says none`);
        continue;
      }
      said++;
      const [, name, price, store] = partsText(parts).match(/^Cheapest (.+) in .+ stores on \d{1,2} [A-Z][a-z]{2} \d{4}: (\S+) at (.+?)\.?$/) ?? [];
      const product = wanted.find((p) => p.name === name);
      assert.ok(product, `${r.region}: ${partsText(parts)}`);
      const rows = (await productPage(product.slug, r.market))!.offers.filter((o) => o.inStock);
      assert.ok(rows.some((o) => o.storeName.replace(/\.$/, "") === store && money(o.priceCents, r.market) === price), `${r.region}: ${price} at ${store} is not a row on that page`);
      assert.doesNotMatch(store, /tcgplayer|ebay|amazon/i);
    }
    assert.ok(said >= 5, `only ${said} regions say a price`);
  } finally {
    if (before === undefined) delete process.env.PUBLIC_DATA_MODE;
    else process.env.PUBLIC_DATA_MODE = before;
  }
});
