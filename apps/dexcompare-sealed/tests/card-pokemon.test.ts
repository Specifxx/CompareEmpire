// The card lists by Pokémon and the first card pages Google may read (owner, 2027-01-02; lib/card-pokemon.ts, lib/card-google.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cardSetInGoogle, GOOGLE_POKEMON, pokemonInGoogle } from "../src/lib/card-google";
import { weekFile, weekMove } from "../src/lib/card-movers";
import { cardsByPokemon, otherCards, pokemonListOpen, pokemonOfCard, SPECIES, SPECIES_BY_SLUG } from "../src/lib/card-pokemon";
import type { SearchRow } from "../src/lib/card-prices";
import { cardPricePaths, googleCardPaths, readPokemonCards, readPokemonCounts } from "../src/lib/card-prices-data";
import { POKEMON } from "../src/lib/pokemon-hubs";
import { movingBoards } from "../src/lib/home-moving";
import { REGIONS } from "../src/lib/regions";

test("a card's name says which Pokémon it is, whole words only", () => {
  for (const [name, want] of [
    ["Mewtwo Star", ["mewtwo"]],
    ["Mew - B/RGB", ["mew"]],
    ["Latias & Latios GX (Alternate Full Art)", ["latias", "latios"]],
    ["Rocket's Mewtwo [Winner]", ["mewtwo"]],
    ["Mr. Mime", ["mr-mime"]],
    ["Farfetch'd", ["farfetchd"]],
    ["Ho-Oh ex", ["ho-oh"]],
    ["Porygon-Z", ["porygon-z"]],
    ["Flabébé", ["flabebe"]],
    ["Mareep - Pikachu 2", ["mareep"]],
    ["Great Ball - Pikachu 49", []],
    ["Seviper - Darkrai Deck", ["seviper"]],
    ["Furfrou (#20 - Noivern)", ["furfrou"]],
    ["Charizard Spirit Link", []],
    ["Eevee Poke Doll", []],
    ["Professor's Research", []],
  ] as const)
    assert.deepEqual(pokemonOfCard(name), want, name);
});

test("1,025 Pokémon, each with one address; the sealed hubs' names are all among them", () => {
  assert.equal(SPECIES.length, 1025);
  assert.equal(SPECIES_BY_SLUG.size, 1025);
  for (const p of POKEMON) assert.ok(SPECIES_BY_SLUG.has(p.slug), p.slug);
  assert.ok(SPECIES_BY_SLUG.get("raichu")!.family.includes("pikachu"));
});

test("a list is the dearest first, without the World Championship copies; a card's own page shows its other printings first", () => {
  const row = (set: string, n: string, v: number, id: number): SearchRow => [set, `c-${id}`, n, "1", v, id];
  const list = cardsByPokemon([row("a", "Charizard ex", 500, 1), row("b", "Charizard", 9000, 2), row("world-championship-decks", "Charizard - 1999 (X)", 99, 3), row("b", "Charizard ex (Full Art)", 700, 4), row("b", "Charizard V", 0, 5)]).get("charizard")!;
  assert.deepEqual(list.map((c) => c.id), [2, 4, 1, 5]);
  assert.deepEqual(otherCards({ id: 1, n: "Charizard ex" }, list, 5).map((c) => c.id), [4, 2], "no unpriced card, never itself");
  assert.equal(pokemonListOpen(list), false, "four cards is a thin list");
});

test("the week's move: the same printing both days, and never one odd sale's jump", () => {
  const card = (id: number, p: Record<string, number>) => ({ id, s: "x", n: "X", no: "", r: null, p });
  const w = weekFile([card(1, { Holofoil: 1100 }), card(2, { Holofoil: 9000 }), card(3, { Normal: 500 })], "2027-01-08", "2027-01-01", { 1: { Holofoil: 1000 }, 2: { Holofoil: 1000 }, 3: { Holofoil: 500 } });
  assert.deepEqual(w.was, { 1: 1000 });
  assert.deepEqual(weekMove(w, 1, 1100), { pct: 10, from: 1000, since: "2027-01-01" });
  assert.equal(weekMove(w, 2, 9000), null);
  assert.equal(weekMove(null, 1, 1100), null, "before the import has written the file");
});

test("Google reads a few dozen card lists and no single card; the sitemap and the robots tags use one rule", () => {
  const paths = googleCardPaths("2027-01-02");
  assert.ok(paths.length >= 30 && paths.length <= 50, String(paths.length));
  assert.ok(paths.every((p) => /^\/card-prices(\/pokemon\/[a-z-]+|\/[a-z0-9-]+)?$/.test(p)), paths.join(" "));
  for (const s of GOOGLE_POKEMON) assert.ok(paths.includes(`/card-prices/pokemon/${s}`), s);
  assert.ok(paths.includes("/card-prices/me06-delta-reign"));
  assert.equal(pokemonInGoogle("caterpie"), false);
  const set = { slug: "x", name: "ME07: Some Set", released: "2026-12-01", cards: 180 };
  assert.equal(cardSetInGoogle(set, "2027-01-02"), true);
  assert.equal(cardSetInGoogle({ ...set, name: "ME: Mega Evolution Promo" }, "2027-01-02"), false);
  assert.equal(cardSetInGoogle({ ...set, cards: 15 }, "2027-01-02"), false);
  assert.equal(cardSetInGoogle({ ...set, released: "2024-01-01" }, "2027-01-02"), false);
  assert.match(fs.readFileSync("src/app/sitemap.xml/route.ts", "utf8"), /googleCardPaths\(\)/);
  assert.match(fs.readFileSync("src/app/(site)/card-prices/pokemon/[name]/page.tsx", "utf8"), /noindex: pokemonInGoogle\(params\.name\) \? false : pokemonListOpen\(p\.cards\) \? "google" : true/);
  const all = new Set(cardPricePaths());
  assert.ok(paths.every((p) => all.has(p)), "every engine hears of them too");
});

test("every list has cards and its own dearest on top", () => {
  const by = readPokemonCards();
  assert.ok(by.get("pikachu")!.length > 250);
  for (const p of readPokemonCounts().slice(0, 50)) assert.equal(by.get(p.slug)![0].id, p.top.id);
  const importer = fs.readFileSync("scripts/card-prices-import.ts", "utf8");
  assert.match(importer, /RESERVED = \[[^\]]*"pokemon"/, "no set may take the folder's name");
  assert.match(importer, /week\.json/);
});

test("the home pages show single cards: a board of the moving prices and one row of Pokémon", () => {
  const mover = (id: number) => ({ set: "s", s: `c-${id}`, n: `Card ${id}`, no: "1/10", id, v: 1200, f: "Holofoil", from: 1000, pct: 20, setName: "Set" });
  const [b] = movingBoards(REGIONS.uk, { gold: null, deals: [], cards: [mover(1), mover(2)] });
  assert.deepEqual([b.id, b.rows[0].href, b.rows[0].price, b.rows[0].badge], ["cards", "/card-prices/s/c-1", "US$12.00", "+20%"]);
  for (const f of ["src/app/(site)/page.tsx", "src/app/[region]/page.tsx"]) assert.equal(fs.readFileSync(f, "utf8").split("<HomeCards ").length, 2, f);
});
