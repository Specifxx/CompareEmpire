import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "@/app/api/cards/suggest/route";

// The search box's single cards (owner, 2027-01-02: "if you search a set or a card number, the search bar should also still work").
// Read from the committed price files, so a query is one that stays true: an old set, a card's printed number.
const ask = async (q: string) => (await GET(new Request(`https://x.test/api/cards/suggest?q=${encodeURIComponent(q)}`))).json() as Promise<{ hits: { n: string; no: string; setName: string }[]; total: number; sets: { name: string; slug: string }[]; fixed: string | null }>;

test("a card's printed number finds that card", async () => {
  const a = await ask("199/165");
  assert.match(a.hits[0].n, /Charizard ex/);
  assert.match((await ask("charizard 4/102")).hits[0].n, /^Charizard/);
});

test("a set's name and its code find the set and its cards", async () => {
  for (const q of ["obsidian flames", "obf", "sv03"]) {
    const a = await ask(q);
    assert.match(a.sets[0].name, /Obsidian Flames/, q);
    assert.ok(a.hits.length > 0 && a.hits.every((h) => /Obsidian Flames/.test(h.setName)), q);
  }
});

test("a mistyped name says what it was read as; nonsense finds nothing", async () => {
  assert.equal((await ask("charzard")).fixed, "charizard");
  const none = await ask("qqqqzzzz");
  assert.equal(none.total, 0);
  assert.deepEqual(none.sets, []);
});

test("a Pokémon's name finds the list of its cards, and its cards", async () => {
  for (const q of ["charizard", "Charizard cards", "mr. mime"]) assert.match((await ask(q)).sets[0]?.slug ?? "", /^pokemon\/(charizard|mr-mime)$/, q);
  const a = await ask("charizard");
  assert.ok(a.hits.length > 0 && a.hits.every((h) => /charizard/i.test(h.n)));
  assert.ok(!(await ask("charizard 4/102")).sets.some((s) => s.slug.startsWith("pokemon/")), "a number is a card, not a list");
});
