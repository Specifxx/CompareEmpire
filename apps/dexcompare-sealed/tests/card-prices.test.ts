import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CARD_PAGES_IN_GOOGLE, cardsOfGroup, cmFresh, cmRef, finishesOf, headline, idPairs, mainFinish, mergeSet, money, oneToOne, releaseDates, searchCards, type SearchRow } from "../src/lib/card-prices";

test("each figure names its own currency", () => {
  assert.equal(money(48999, "USD"), "US$489.99");
  assert.equal(money(35050, "EUR"), "€350.50");
  assert.doesNotMatch(fs.readFileSync("src/components/CardPriceParts.tsx", "utf8"), /\bfx\b|adPrice/);
});

test("ids: read from TCGdex's card files, and used only when one to one", () => {
  const file = `variants: [ { type: "holo", thirdParty: { cardmarket: 273798, tcgplayer: 45120 } }, { type: "holo", thirdParty: {\n cardmarket: 275572 } } ]`;
  assert.deepEqual(idPairs(file), [[45120, 273798]]);
  assert.deepEqual([...oneToOne([[1, 10], [1, 10], [2, 20], [3, 20], [4, 40], [4, 41]])], [[1, 10]], "a shared product or two products give no price");
});

test("Cardmarket's price goes to the printing it is for, or nowhere", () => {
  assert.equal(mainFinish({ Normal: 10, "Reverse Holofoil": 20 }), "Normal");
  assert.equal(mainFinish({ "1st Edition": 900, Unlimited: 100 }), null, "Cardmarket does not split the editions");
  assert.equal(mainFinish({ Normal: 10, Holofoil: 90 }), null);
  const g = { idProduct: 7, trend: 3.5, "trend-holo": 9 };
  assert.deepEqual(cmRef("Pikachu", { Holofoil: 400, "Reverse Holofoil": 800 }, g), [350, 900, 7]);
  assert.deepEqual(cmRef("Pikachu", { Holofoil: 400 }, g), [350, null, 7], "no reverse holo on TCGplayer, no reverse price");
  assert.equal(cmRef("Pikachu", { Holofoil: 90000 }, g), undefined, "over ten times off is another product");
  assert.equal(cmRef("Pikachu", { Holofoil: 400 }, undefined), undefined);
  assert.equal(cmRef("Pikachu", { Holofoil: 2100 }, g), undefined, "from US$20, over five times off");
  assert.equal(cmRef("Meganium [Staff]", { Holofoil: 400 }, g), undefined, "Cardmarket files a staff stamp with the plain card");
  assert.equal(cmRef("Paradise Resort (World Championships 2026)", { Holofoil: 400 }, g), undefined);
  assert.equal(cmFresh("2026-12-20T00:00:00Z", Date.parse("2026-12-25T00:00:00Z")), false);
});

test("a card keeps its slug, and a recent day many groups share is not a release day", () => {
  const p = { r: null, p: {} };
  const first = mergeSet([], [{ id: 1, n: "Pikachu", no: "58/102", ...p }]);
  assert.equal(first[0].s, "pikachu-58-102");
  const next = mergeSet(first, [{ id: 2, n: "Pikachu", no: "58/102", ...p }, { id: 1, n: "Pikachu (Red)", no: "58/102", ...p }]);
  assert.deepEqual(next.map((c) => [c.id, c.s]).sort(), [[1, "pikachu-58-102"], [2, "pikachu-58-102-2"]]);
  const g = (groupId: number, publishedOn: string) => ({ groupId, name: `G${groupId}`, publishedOn });
  const d = releaseDates([g(1, "2026-12-24T00:00:00"), g(2, "2026-12-24T00:00:00"), g(3, "2026-12-24T00:00:00"), g(4, "2026-12-24T00:00:00"), g(5, "1999-06-16T00:00:00")], "2026-12-25");
  assert.equal(d.get(1), null);
  assert.equal(d.get(5), "1999-06-16");
});

test("sealed product and code cards are not cards; the headline is the dearest printing", () => {
  const ext = (o: Record<string, string>) => Object.entries(o).map(([name, value]) => ({ name, value }));
  const cards = cardsOfGroup(
    [
      { productId: 1, name: "Charizard - 4/102", extendedData: ext({ Number: "4/102", Rarity: "Holo Rare" }) },
      { productId: 2, name: "Base Set Booster Box" },
      { productId: 3, name: "Code Card - Base Booster Pack", extendedData: ext({ Rarity: "Code Card" }) },
    ],
    [{ productId: 1, marketPrice: 400, subTypeName: "Holofoil" }],
  );
  assert.deepEqual(cards.map((c) => c.n), ["Charizard"]);
  assert.deepEqual(headline({ Normal: 10, "Reverse Holofoil": 25 }), ["Reverse Holofoil", 25]);
  assert.deepEqual(finishesOf({ "Reverse Holofoil": 1, Normal: 1 }), ["Normal", "Reverse Holofoil"]);
});

test("search: a name with its number, and the row's TCGplayer id", () => {
  const rows: SearchRow[] = [["base-set", "charizard-4-102", "Charizard", "4/102", 40000, 42382], ["evolutions", "charizard-11-108", "Charizard", "11/108", 9000, 124000]];
  const sets = new Map([["base-set", { name: "Base Set", abbr: "BS" }], ["evolutions", { name: "XY - Evolutions", abbr: "EVO" }]]);
  assert.deepEqual(searchCards(rows, sets, "charizard 4/102").hits.map((h) => h.id), [42382]);
  assert.equal(searchCards(rows, sets, "charizard").total, 2);
});

test("the pages: held from Google, out of the sitemap, on the CDN, never prerendered", () => {
  assert.equal(CARD_PAGES_IN_GOOGLE, false);
  const dir = "src/app/(site)/card-prices";
  for (const f of ["page.tsx", "[set]/page.tsx", "[set]/[card]/page.tsx", "search/page.tsx"]) {
    const src = fs.readFileSync(`${dir}/${f}`, "utf8");
    assert.match(src, /noindex: (?:!CARD_PAGES_IN_GOOGLE|true)/, f);
    assert.match(src, /dynamic = "force-dynamic"/, f);
    assert.doesNotMatch(src, /generateStaticParams|cookies\(|headers\(/, f);
  }
  const config = fs.readFileSync("next.config.js", "utf8");
  assert.match(config, /"\/card-prices\/:path\*"/);
  assert.match(config, /data\/card-prices\/\*\*\/\*\.json/);
});
