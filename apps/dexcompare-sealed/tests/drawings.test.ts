// /us/missed-the-drawing (lib/drawings.ts, lib/drawings-data.ts; DECISIONS.md "Missed the drawing", 2026-12-14).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DRAWINGS, drawingDay, drawingPicks, drawingWindow, latestDrawings, upcomingDrawings, vsDrawing, type Drawing } from "../src/lib/drawings";
import { PLACEMENTS } from "../src/lib/affiliate";
import { XP_TESTS } from "../src/lib/xp";
import { popularLinks } from "../src/components/home/PopularPages";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("every drawing product is a real catalogue slug, with a dated, sourced drawing; prices only where printed", () => {
  const raw = JSON.parse(read("../data/public/products.json"));
  const products: { slug: string }[] = Array.isArray(raw) ? raw : (Object.values(raw)[0] as { slug: string }[]);
  const slugs = new Set(products.map((p) => p.slug));
  const ids = new Set<string>();
  for (const d of DRAWINGS) {
    assert.ok(!ids.has(d.id), `${d.id}: ids are unique`);
    ids.add(d.id);
    assert.match(d.day, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(d.source.url, /^https:\/\//);
    assert.ok(d.source.name.length > 0);
    assert.ok(d.items.length > 0, `${d.id}: at least one product`);
    for (const it of d.items) {
      assert.ok(slugs.has(it.slug), `${d.id}: ${it.slug} is in the catalogue`);
      if (it.drawingCents != null) assert.ok(Number.isInteger(it.drawingCents) && it.drawingCents > 0);
    }
  }
});

test("picks: each product once, in its newest drawing's order, retailers merged, the printed price kept", () => {
  const a: Drawing = { id: "t", retailer: "Target", day: "2026-12-11", source: { name: "x", url: "https://x" }, items: [{ slug: "one" }, { slug: "two" }] };
  const b: Drawing = { id: "w", retailer: "Walmart", day: "2026-12-09", source: { name: "x", url: "https://x" }, items: [{ slug: "two", drawingCents: 3500 }, { slug: "three" }] };
  const picks = drawingPicks(latestDrawings([b, a]));
  assert.deepEqual(picks.map((p) => p.slug), ["one", "two", "three"]);
  const two = picks[1];
  assert.equal(two.drawing.id, "t", "the newest drawing that offered it");
  assert.deepEqual(two.retailers, ["Target", "Walmart"]);
  assert.equal(two.drawingCents, 3500);
  assert.equal(latestDrawings([a, b], 1)[0].id, "t");
});

test("vsDrawing and drawingDay", () => {
  assert.equal(vsDrawing(2997, 3500), -14);
  assert.equal(vsDrawing(3500, 3500), 0);
  assert.equal(vsDrawing(1799, 1300), 38);
  assert.equal(drawingDay("2026-12-09"), "Wed, Dec 9");
});

test("the page: US only, its own placement, w1 drawn both ways, sequential window at most 14 days; linked and in the sitemap", () => {
  const page = read("../src/app/[region]/missed-the-drawing/page.tsx");
  assert.match(page, /r\.region !== "us"\) redirect\(PATH\)/);
  assert.match(page, /export const dynamic = "force-dynamic"/);
  assert.doesNotMatch(page, /revalidate|generateStaticParams|cookies\(|headers\(/);
  assert.match(page, /<XpShow id="w1" arm="compare">/);
  assert.match(page, /<XpShow id="w1" arm="direct">/);
  assert.match(page, /<XpSeen id="w1" \/>/);
  assert.ok((PLACEMENTS as readonly string[]).includes("missed-drawing"));
  const w1 = XP_TESTS.find((t) => t.id === "w1");
  assert.ok(w1);
  assert.equal(w1!.arms[0], "compare", "the control is today's pattern");
  assert.ok(Date.parse(w1!.end) - Date.parse(w1!.start) <= 14 * 864e5);
  assert.match(read("../src/lib/sitemap.ts"), /"\/us\/missed-the-drawing"/);
  assert.ok(popularLinks("2026-12-14").some((l) => l.href === "/us/missed-the-drawing"));
});

test("a drawing known ahead is next until its entries close, and only then missed", () => {
  for (const d of DRAWINGS) {
    if (!d.window) continue;
    assert.ok(Date.parse(d.window.opens) < Date.parse(d.window.closes), d.id);
    assert.equal(new Date(d.window.opens).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), d.day, d.id);
  }
  const before = Date.parse("2026-12-29T22:30:00Z");
  const after = Date.parse("2026-12-29T23:00:00Z");
  assert.equal(upcomingDrawings(before)[0]?.id, "walmart-2026-12-29");
  assert.ok(!latestDrawings(DRAWINGS, 99, before).some((d) => d.id === "walmart-2026-12-29"));
  assert.ok(!upcomingDrawings(after).some((d) => d.id === "walmart-2026-12-29"));
  assert.ok(latestDrawings(DRAWINGS, 99, after).some((d) => d.id === "walmart-2026-12-29"));
  assert.equal(drawingWindow({ opens: "2026-12-29T22:00:00Z", closes: "2026-12-29T23:00:00Z" }), "Tue, Dec 29, 5–6 PM ET (2–3 PM PT)");
});
