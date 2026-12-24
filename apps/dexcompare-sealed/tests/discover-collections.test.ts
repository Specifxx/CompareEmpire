import test from "node:test";
import assert from "node:assert/strict";
import { discoverCollections, type CollectionRead, type FeedProduct } from "../src/lib/feeds";

const product = (id: string) => ({ id, title: `Pokémon ${id}` }) as FeedProduct;
const shop = (stock: Record<string, number>) => {
  const asked: string[] = [];
  const read = async (handle: string): Promise<CollectionRead> => {
    asked.push(handle);
    return { handle, ok: true, products: Array.from({ length: stock[handle] ?? 0 }, (_, i) => product(`${handle}-${i}`)) };
  };
  return { asked, read };
};

test("an empty collection left in the sitemap doesn't hide the shop's real ones (OTK Cards, 25 Dec 2026)", async () => {
  const stock = { "pokemon-etb": 0, "pokemon-booster-skatle": 0, "pokemon-blister-packs": 17, "pokemon-booster-boxes": 17, "pokemon-tins-mini-tins": 25, "pokemon-elite-trainer-boxes": 16 };
  const { read } = shop(stock);
  const reads = await discoverCollections(Object.keys(stock), ["zirateljske-karte-pokemon-karte"], read);
  const full = reads.filter((r) => r.products.length).map((r) => r.handle).sort();
  assert.deepEqual(full, ["pokemon-blister-packs", "pokemon-booster-boxes", "pokemon-elite-trainer-boxes", "pokemon-tins-mini-tins"]);
});

test("stops at four collections with products, and never asks for more than eight", async () => {
  const handles = Array.from({ length: 12 }, (_, i) => `pokemon-booster-${"x".repeat(i + 1)}`);
  const all = shop(Object.fromEntries(handles.map((h) => [h, 5])));
  await discoverCollections(handles, [], all.read);
  assert.equal(all.asked.length, 4);
  const none = shop({});
  await discoverCollections(handles, [], none.read);
  assert.equal(none.asked.length, 8);
  // a shop that turns us away is left alone after four
  let refused = 0;
  await discoverCollections(handles, [], async (handle) => (refused++, { handle, ok: false, products: [] }));
  assert.equal(refused, 4);
  // collections deleted since the sitemap was written are not a refusal
  const reads = await discoverCollections(handles, [], async (handle) =>
    handle.length > 20 ? { handle, ok: true, products: [product(handle)] } : { handle, ok: false, missing: true, products: [] },
  );
  assert.ok(reads.some((r) => r.missing) || reads.length === 4);
  assert.equal(reads.filter((r) => r.products.length).length, 4);
});

test("a collection already asked is not asked again, nor one that can't be sealed Pokémon", async () => {
  const s = shop({ "pokemon-sealed": 3 });
  await discoverCollections(["pokemon", "pokemon-sealed", "pokemon-singles", "one-piece"], ["pokemon"], s.read);
  assert.deepEqual(s.asked, ["pokemon-sealed"]);
});
