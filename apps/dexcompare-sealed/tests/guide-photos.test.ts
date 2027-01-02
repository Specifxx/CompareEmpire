import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { GUIDES } from "../src/content/guides";
import { COUNTRY_GUIDE } from "../src/content/guides/country-prices";
import { GUIDE_PHOTOS, guidePhotoUrls, photoOg } from "../src/content/guides/photos";

const products = JSON.parse(readFileSync(new URL("../data/public/products.json", import.meta.url), "utf8")) as { imageUrl: string | null }[];
// A product shown with its shop's photo has no TCGplayer address in products.json; its TCGplayer id is in the prices we read daily.
const priced = (JSON.parse(readFileSync(new URL("../data/public/tcg-market.json", import.meta.url), "utf8")) as { prices: Record<string, number> }).prices;

// A launch card gallery's picture is one of its own cards (data/launch/, read from TCGplayer's list every day).
const launch = new Set(readdirSync(new URL("../data/launch", import.meta.url)).flatMap((f) => (JSON.parse(readFileSync(new URL(`../data/launch/${f}`, import.meta.url), "utf8")) as { cards: { id: number }[] }).cards.map((c) => c.id)));

// A guide about single cards shows cards: their TCGplayer ids are in the card price files.
const cards = new Set(readdirSync(new URL("../data/card-prices/sets", import.meta.url)).flatMap((f) => (JSON.parse(readFileSync(new URL(`../data/card-prices/sets/${f}`, import.meta.url), "utf8")) as { id: number }[]).map((c) => c.id)));

// Owner, 2026-12-18: "make sure all the guides we output have an image thumbnail of an actual product or card or item ... a
// requirement for any guide or blog we write in the future". A new guide without real product photos fails here.
test("guide photos: EVERY guide has one to three real product photos we list, and its link preview is one", () => {
  const guides = [...GUIDES, COUNTRY_GUIDE];
  const slugs = new Set<string>(guides.map((g) => g.slug));
  for (const g of guides) {
    const ids = GUIDE_PHOTOS[g.slug] ?? [];
    assert.ok(ids.length >= 1 && ids.length <= 3, `${g.slug}: add one to three TCGplayer product ids to src/content/guides/photos.ts`);
    for (const id of ids) assert.ok(products.some((p) => p.imageUrl?.includes(`/product/${id}_`)) || id in priced || launch.has(id) || cards.has(id), `${g.slug}: product ${id} is one we list`);
    assert.equal(photoOg(g.slug, g.title)?.url, guidePhotoUrls(g.slug)[0], g.slug);
  }
  for (const slug of Object.keys(GUIDE_PHOTOS)) assert.ok(slugs.has(slug), `${slug} is a guide`);
});
