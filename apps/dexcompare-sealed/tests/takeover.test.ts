import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLOSE_LOCK_S, EMPTY_PROFILE, TAKEOVER, TAKEOVER_STORE, closeBucket, takeoverArm, takeoverHeldOut, takeoverSettings, noteView, rankPool, takeoverDue, takeoverLive } from "../src/lib/takeover";

// The TCGplayer takeover test (owner, 2026-12-11; lib/takeover.ts).
test("live only inside the two-week window and only while switched on", () => {
  assert.equal(takeoverLive(TAKEOVER.start - 1), false);
  assert.equal(takeoverLive(TAKEOVER.start + 1, true), true);
  assert.equal(takeoverLive(TAKEOVER.end), false);
  assert.equal(takeoverLive(TAKEOVER.start + 1, false), false);
  // Kept on after the 11-16 Dec read (owner, 16 Dec), to 16 Jan 2027: still a dated window, never open-ended.
  assert.equal(TAKEOVER.end, Date.parse("2027-01-16T00:00:00Z"));
  assert.ok(TAKEOVER.end - TAKEOVER.start <= 40 * 86400e3, "not open-ended");
  assert.equal(CLOSE_LOCK_S, 0, "owner 20 Dec: no timer at all");
  assert.ok(CLOSE_LOCK_S <= 10, "always closable within ten seconds");
});

test("toned down (owner, 19 Dec): never the landing page, pages 2 and 4, at most two a visit", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((v) => takeoverDue(v, 0)), [false, true, false, true, false]);
  assert.equal(takeoverDue(4, 2), false);
  assert.equal(takeoverDue(4, 1), true);
});

test("the pick follows what the visitor browsed, else popularity", () => {
  const pool = [
    { slug: "a-box", setSlug: "delta-reign", type: "booster-box" },
    { slug: "b-etb", setSlug: "pitch-black", type: "etb" },
    { slug: "c-etb", setSlug: "pitch-black", type: "etb" },
  ];
  assert.deepEqual(rankPool(pool, EMPTY_PROFILE).tiles.map((t) => t.slug), ["a-box", "b-etb", "c-etb"]);
  assert.equal(rankPool(pool, EMPTY_PROFILE).personal, false);
  let p = noteView(EMPTY_PROFILE, "/au/p/c-etb", pool);
  p = noteView(p, "/au/sets/pitch-black", pool);
  const r = rankPool(pool, p);
  assert.equal(r.personal, true);
  assert.deepEqual(r.tiles.map((t) => t.slug), ["c-etb", "b-etb", "a-box"]);
  assert.equal(noteView(p, "/au/deals", pool), p, "other pages change nothing");
});

test("close buckets", () => {
  assert.equal(closeBucket(5200), "5s");
  assert.equal(closeBucket(90_000), "60s+");
});

test("the takeover is TCGplayer or eBay only, tagged, labelled, and waits for typing; the app is excluded", () => {
  const src = readFileSync("src/components/TcgTakeover.tsx", "utf8");
  assert.ok(!/amazon/i.test(src.replace(/\/\/.*$/gm, "")), "no Amazon in the takeover");
  // eBay since 15 Dec (owner): tagged searches only, its own placement, no eBay price claimed.
  // From 16 Dec a randomised split: each browser keeps one arm, events read apart ("h4" TCGplayer, "e2" eBay).
  assert.equal(TAKEOVER_STORE, "split");
  assert.equal(takeoverSettings("tcgplayer"), "h10");
  assert.equal(takeoverSettings("ebay"), "e7");
  assert.match(src, /tcgplayerAffiliateUrl\(t\.url, region, tilePlacement\(P, t\)\)/); // a single card's tile: "tcg-takeover-single"
  assert.match(src, /"tcg-takeover"/);
  assert.match(src, /ebaySearchUrl\(t\.name, region, P\)/);
  assert.match(src, /"ebay-takeover"/);
  assert.match(src, /visitorBusy\(\)/);
  assert.match(src, /REL_SPONSORED/);
  assert.match(src, /ad-pill/);
  assert.match(src, /capacitor-native/);
  assert.doesNotMatch(src, /googlebot|navigator\.userAgent/i, "no cloaking: crawlers get what visitors get");
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<TcgTakeover \/>/);
});

// The Fable review's fixes (2026-12-11, DECISIONS.md).
test("the takeover waits out a region move, holds the keyboard, and counts the Shop all click", () => {
  const src = readFileSync("src/components/TcgTakeover.tsx", "utf8");
  // A visitor the region boot script is moving (html[data-geo="pending"]) is not counted on the page they leave.
  assert.match(src, /getAttribute\("data-geo"\) === "pending"/);
  assert.ok(src.indexOf('"data-geo"') < src.indexOf("countTakeoverView()"), "the view is counted only after the region move settles");
  // Focus goes into the dialog, Tab stays there, and it returns to where it was.
  assert.match(src, /e\.key !== "Tab"/);
  assert.match(src, /sheet\.current\?\.focus\(/);
  assert.match(src, /returnTo\.current/);
  // "Shop all" is a click (it unlocks the ✕ and is not a "leave").
  assert.match(src, /onPick\(-1\)/);
  // A dialog that is in the page but not drawn never holds the takeover back.
  assert.match(src, /getClientRects\(\)\.length > 0/);
});

// From the MTG twin's review (mtgcompare 449): never in a background tab, and the close button stays in reach on a phone.
test("the takeover waits for a visible tab and keeps its close button on screen", () => {
  const src = readFileSync("src/components/TcgTakeover.tsx", "utf8");
  assert.match(src, /document\.visibilityState !== "visible" \|\| visitorBusy\(\)/);
  assert.match(src, /className="sticky -top-4 [^"]*sm:-top-6/);
});

test("split again from 20 Dec: a 50/50 draw kept for the browser; CORE_QUIET stops the takeover", () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  assert.equal(takeoverArm(() => 0.9), "ebay");
  assert.equal(takeoverArm(() => 0.1), "ebay", "kept once drawn");
  store.clear();
  assert.equal(takeoverArm(() => 0.1), "tcgplayer");
  delete (globalThis as { localStorage?: unknown }).localStorage;
  assert.match(readFileSync("src/lib/takeover.ts", "utf8"), /on = TAKEOVER_ON && !CORE_QUIET/);
});

test("takeover: a 10% holdout never sees it, drawn once per browser", () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  assert.equal(takeoverHeldOut(() => 0.05), true);
  assert.equal(takeoverHeldOut(() => 0.9), true, "kept");
  store.clear();
  assert.equal(takeoverHeldOut(() => 0.5), false);
  assert.equal(takeoverHeldOut(() => 0.01, 0), false, "0 switches it off");
});
