import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLOSE_LOCK_S, EMPTY_PROFILE, TAKEOVER, TAKEOVER_SETTINGS, TAKEOVER_STORE, closeBucket, noteView, rankPool, takeoverDue, takeoverLive } from "../src/lib/takeover";

// The TCGplayer takeover test (owner, 2026-12-11; lib/takeover.ts).
test("live only inside the two-week window and only while switched on", () => {
  assert.equal(takeoverLive(TAKEOVER.start - 1), false);
  assert.equal(takeoverLive(TAKEOVER.start + 1, true), true);
  assert.equal(takeoverLive(TAKEOVER.end), false);
  assert.equal(takeoverLive(TAKEOVER.start + 1, false), false);
  assert.ok(TAKEOVER.end - TAKEOVER.start <= 5.5 * 86400e3, "five days (owner, 11 Dec), not open-ended");
  assert.equal(CLOSE_LOCK_S, 5);
  assert.ok(CLOSE_LOCK_S <= 10, "always closable within ten seconds");
});

test("opens on every page view, at most twelve a visit (owner, 11 Dec 08:00: more often)", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((v) => takeoverDue(v, 0)), [true, true, true, true, true]);
  assert.equal(takeoverDue(20, 12), false);
  assert.equal(takeoverDue(20, 11), true);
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
  assert.equal(TAKEOVER_STORE, "ebay");
  assert.equal(TAKEOVER_SETTINGS, "e1", "eBay events read apart from the TCGplayer ones");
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
