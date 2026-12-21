// THE TCGPLAYER TAKEOVER TEST (owner, 2026-12-11: "crazy intrusive ad … very hard to escape … you have to wait 5 seconds to close
// it … pops up on your mobile phone, it pops up on your PC … popular products or tailored to the user … run this for 2 weeks, for
// every user … see how much revenue we can get"; DexCompare gets TCGplayer, MTG Compare gets eBay). A deliberate, time-boxed
// override of the standing pop-up rules (DECISIONS.md, 2026-12-11), kept to: never while the visitor types, TCGplayer only (no
// Amazon), every link tagged (real humans are never untagged), labelled Ad, the Android app never sees it, and Googlebot gets
// exactly what a visitor gets (no cloaking).
//
//   • Who: every visitor on every page, phone and desktop, from TAKEOVER.start to TAKEOVER.end. TAKEOVER_ON is the kill switch.
//   • When: OPEN_AFTER_MS after a page draws on the visit's first page, then again every REPEAT_EVERY page views, at most
//     MAX_PER_VISIT a visit (sessionStorage). It waits while a field is focused, a key was pressed in the last 5 s or another
//     modal dialog is open.
//   • Escape: a full-screen sheet; ✕, Esc, "No thanks" and (since 20 Dec, no timer) a tap on the dim close it at once.
//     A click on a product unlocks the ✕ at once (they went to TCGplayer in a new tab).
//   • What: up to SHOW products from /api/ad-tiles `pool` (in-stock TCGplayer sealed, most popular first), ranked for this visitor
//     by `rankPool`: what they browsed here (localStorage only: product pages, set pages, product types) beats plain popularity.
//   • Read: events `takeover {k, v}` (shown, close with seconds, leave, click index) and buy_click placement `tcg-takeover`
//     (Impact sharedid dex-<region>-tcg-takeover, so TCGplayer sales attribute to it). DECISIONS.md has how to read it.
// Pure apart from the storage helpers, for the tests.

// ON again 11 Dec ~07:40 UTC (owner, 07:28: "switch it off only for the core update but why can't U turn it on now"): Google's
// December core update is pre-announced and has not started. Set false and release the moment the Search Status Dashboard shows it
// rolling (owner, 05:39: "for the one or two days of the google core update … get rid of any ads"), then true again when it ends.
import { CORE_QUIET } from "./core-quiet";
export const TAKEOVER_ON = false; // OFF (owner, 2026-12-20: pop-ups hurt the sites; reversible)
/** FIVE DAYS (owner, 2026-12-11 09:16 UTC: "make the intrusive ads test 5 days … 2 weeks is too long"): 11 Dec 05:00 UTC to 16 Dec
 *  05:00 UTC, plus the ~2 h it was off on 11 Dec. Move `end` on by any later pause (the core update). */
// KEPT ON (owner, 2026-12-16 07:39 UTC: "action all of your recommendations … deploy it urgently"; the 11-16 Dec read: Dex tagged
// A$37.3/day vs 19.2 before, Google flat). Second window from 16 Dec ~08:00 UTC to 16 Jan 2027, same rules; the first run's
// 07:00 UTC end left a gap of about an hour. Not open-ended: a new end needs the owner. CORE_QUIET (lib/core-quiet.ts) stops it too.
export const TAKEOVER = { start: Date.parse("2026-12-11T05:00:00Z"), end: Date.parse("2027-01-16T00:00:00Z") };
// HARDER from 11 Dec 2026 ~08:15 UTC (owner, 08:00: "make the ads even more intrusive and show up more frequently"). Before:
// 2.5 s, 5 s lock, pages 1/5/9, at most 3 a visit, 6 tiles. Read the two periods apart (event `takeover` v carries "h2" from now).
export const OPEN_AFTER_MS = 1500;
// Back to 5 s from 11 Dec ~08:45 UTC (owner, 08:35: "Make it a 5 second timer pls"); everything else of h2 stays: "h3".
// CALMER from 19 Dec 2026 (owner, after a visitor wrote "a really annoying site with mandatory pop up ads, with countdown timers …
// avoid it": "make the pop-ups less mandatory … like 3 seconds"): lock 3 s, every second page, at most 6 a visit, and a close stays
// closed on that page (no 45 s reopen). Settings "h6" (TCGplayer) / "e3" (eBay) on every event; read apart from h5.
// TONED DOWN from 19 Dec 2026 (owner, after the pop-up retention read: pages per phone visit -19% here, a third of shows ended
// with the tab hidden; "Tone it down then please. And also reduce the time - make it less than 5 seconds"): never on the landing
// page, only the visit's 2nd and 4th page, at most 2 a visit, lock 2 s. Settings "h8" (TCGplayer) / "e5" (eBay).
// NO TIMER from 20 Dec 2026 (owner: "I think it's scaring a lot of people away … make it more subtle … maybe we even just get rid of
// the timer altogether"): no countdown, ✕/Esc/"No thanks"/a tap on the dim close it at once; the dim is lighter, unblurred. Timing is
// the toned-down one. Settings "h10" (TCGplayer) / "e7" (eBay) in the split, "h11"/"e8" otherwise. Never put a countdown back
// without the owner.
export const CLOSE_LOCK_S = 0;
export const REPEAT_EVERY = 2;
export const MAX_PER_VISIT = 2;
export const SHOW = 8;
/** After a close, staying on the same page this long would bring it back (at most REOPENS_PER_PAGE extra a page; 0 since 19 Dec). */
export const REOPEN_AFTER_MS = 45_000;
export const REOPENS_PER_PAGE = 0;
/** SWAPPED TO EBAY from 15 Dec 2026 ~12:00 UTC (owner, 11:44 UTC: "can we make the tcgplayer pop up ads ebay on dex instead … switch
 *  immediately I want to do a quick A/B test before they switch off"; MTG Compare's twin goes the other way, to TCGplayer). Same
 *  sheet, timing, lock and tailored product pick; each tile is a tagged eBay Buy It Now search for that product (placement
 *  `ebay-takeover`, EPN customid dex-<region>-ebay-takeover-...). No eBay price is claimed (no eBay data in the sheet), no Amazon.
 *  "tcgplayer" puts the TCGplayer sheet back. */
/** "split" (from 16 Dec 2026, owner's yes to the recommendation): each browser is dealt TCGplayer or eBay at random, 50/50, and keeps
 *  it (localStorage `tko-arm`), so the lead is picked on the eBay arm's earnings (EPN lands 17-18 Dec) from a randomised read, not
 *  hours of the day. Set "tcgplayer" or "ebay" to give everyone the winner. */
/** TCGPLAYER from 19 Dec 2026 (owner, 18 Dec: "the pop-up ads should be more focused around TCG player"). The split's read, 12-18 Dec
 *  tags: Dex's TCGplayer takeover A$132.29 from 9 orders, its eBay takeover A$10.56 from 3. Settings "h5"; the holdout stays. */
/** SPLIT AGAIN from 20 Dec 2026 (owner, 20 Dec: eBay clicks fell to ~50 by midday and he asked for them back): half of browsers
 *  get the eBay sheet again, half TCGplayer, kept per browser. Settings "h9" / "e6" (toned-down timing). */
export const TAKEOVER_STORE: "tcgplayer" | "ebay" | "split" = "split";
export type TakeoverArm = "tcgplayer" | "ebay";
/** The settings version on every event, so each period reads apart: "h1" (11 Dec 05:00-08:15 UTC, no suffix), "h2", "h3"
 *  (TCGplayer, to 15 Dec ~12:00 UTC), "e1" (eBay, 15 Dec ~12:00 UTC to 16 Dec 07:00 UTC), then the randomised split from 16 Dec:
 *  "h4" (TCGplayer arm) and "e2" (eBay arm); "h5" TCGplayer for everyone from 19 Dec; "h6"/"e3" (and "h7"/"e4" split) the calmer settings from 19 Dec;
 *  "h8"/"e5" (and "h9"/"e6" split) the toned-down settings from 19 Dec (no landing page, pages 2 and 4, 2 s); "h10"/"e7" split
 *  (and "h11"/"e8") the same with no timer from 20 Dec. */
export function takeoverSettings(arm: TakeoverArm): string {
  if (TAKEOVER_STORE === "split") return arm === "ebay" ? "e7" : "h10";
  return arm === "ebay" ? "e8" : "h11";
}
const ARM_KEY = "tko-arm";
/** This browser's arm: the fixed store, or for "split" a 50/50 draw kept in localStorage (no storage: drawn per page load). */
export function takeoverArm(rand: () => number = Math.random): TakeoverArm {
  if (TAKEOVER_STORE !== "split") return TAKEOVER_STORE;
  try {
    const kept = localStorage.getItem(ARM_KEY);
    if (kept === "tcgplayer" || kept === "ebay") return kept;
  } catch {
    /* storage refused */
  }
  const arm: TakeoverArm = rand() < 0.5 ? "tcgplayer" : "ebay";
  try {
    localStorage.setItem(ARM_KEY, arm);
  } catch {
    /* storage refused */
  }
  return arm;
}

export function takeoverLive(now: number, on = TAKEOVER_ON && !CORE_QUIET): boolean {
  return on && now >= TAKEOVER.start && now < TAKEOVER.end;
}

/** Whether the visit's `view`-th page (1 = landing) opens the takeover, given how many it already showed. Views 2 and 4, never the landing page. */
export function takeoverDue(view: number, shown: number): boolean {
  if (view < 2 || shown >= MAX_PER_VISIT) return false;
  return view % REPEAT_EVERY === 0;
}

/** What this browser has looked at on DexCompare, kept only in localStorage (`tko-profile`): never sent anywhere. */
export interface Profile {
  /** Product slugs, most recent first. */
  slugs: string[];
  /** Set page slug → visits (also counted from product pages of that set). */
  sets: Record<string, number>;
  /** Product type → visits. */
  types: Record<string, number>;
}
export const EMPTY_PROFILE: Profile = { slugs: [], sets: {}, types: {} };
const PROFILE_KEY = "tko-profile";
const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/;

export interface PoolTile {
  slug: string;
  setSlug?: string;
  type?: string;
}

/** The profile after a page view at `path` (/au/p/<slug>, /au/sets/<slug>); `pool` tells a product's set and type. Pure. */
export function noteView(p: Profile, path: string, pool: readonly PoolTile[]): Profile {
  const m = /^\/[a-z]{2}\/(p|sets)\/([a-z0-9-]+)\/?$/.exec(path);
  if (!m || !SLUG.test(m[2])) return p;
  const next: Profile = { slugs: [...p.slugs], sets: { ...p.sets }, types: { ...p.types } };
  const bump = (o: Record<string, number>, k: string | undefined) => {
    if (k) o[k] = Math.min(50, (o[k] ?? 0) + 1);
  };
  if (m[1] === "sets") bump(next.sets, m[2]);
  else {
    next.slugs = [m[2], ...next.slugs.filter((s) => s !== m[2])].slice(0, 20);
    const t = pool.find((x) => x.slug === m[2]);
    bump(next.sets, t?.setSlug);
    bump(next.types, t?.type);
  }
  return next;
}

/**
 * The pool ordered for this visitor. Score = popularity (the pool's own order, 0..1) + 3 if they opened that product + 1.5 per visit
 * to its set (at most 3 counted) + 1 per visit to its type (at most 2). With an empty profile it is the pool's order. Pure.
 */
export function rankPool<T extends PoolTile>(pool: readonly T[], p: Profile): { tiles: T[]; personal: boolean } {
  const n = pool.length || 1;
  const seen = new Set(p.slugs);
  let personal = false;
  const scored = pool.map((t, i) => {
    const pop = 1 - i / n;
    const mine = (seen.has(t.slug) ? 3 : 0) + 1.5 * Math.min(3, (t.setSlug && p.sets[t.setSlug]) || 0) + Math.min(2, (t.type && p.types[t.type]) || 0);
    if (mine > 0) personal = true;
    return { t, s: pop + mine, i };
  });
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  return { tiles: scored.map((x) => x.t), personal };
}

/** Seconds the takeover was open, in buckets for the event (one short value). */
export function closeBucket(ms: number): string {
  const s = ms / 1000;
  if (s < 6) return "5s";
  if (s < 10) return "6-9s";
  if (s < 20) return "10-19s";
  if (s < 60) return "20-59s";
  return "60s+";
}

export function readProfile(): Profile {
  try {
    const v = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null") as Profile | null;
    if (!v || !Array.isArray(v.slugs) || typeof v.sets !== "object" || typeof v.types !== "object") return EMPTY_PROFILE;
    return { slugs: v.slugs.filter((s) => typeof s === "string" && SLUG.test(s)).slice(0, 20), sets: v.sets ?? {}, types: v.types ?? {} };
  } catch {
    return EMPTY_PROFILE;
  }
}
export function writeProfile(p: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    /* storage refused: no tailoring */
  }
}

const VIEWS_KEY = "tko-views";
const SHOWN_KEY = "tko-shown";
function readN(key: string): number {
  try {
    return Number(sessionStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}
function writeN(key: string, n: number): void {
  try {
    sessionStorage.setItem(key, String(n));
  } catch {
    /* storage refused */
  }
}
/** Counts this page view in the visit; returns its number (1 = landing). Without storage every page is 1 (so: once a page load at most). */
export function countTakeoverView(): number {
  const n = readN(VIEWS_KEY) + 1;
  writeN(VIEWS_KEY, n);
  return n;
}
export const takeoversShown = () => readN(SHOWN_KEY);
export const noteTakeover = () => writeN(SHOWN_KEY, readN(SHOWN_KEY) + 1);

/** HOLDOUT (from 16 Dec 2026; the coordinator's rollout note on the owner's "apply the optimal recommendation to all our other sites"):
 *  this share of browsers never sees the takeover, so the pop-up's NET effect on earnings stays measurable (it took about a third
 *  of the page's other buy clicks, 11-16 Dec). Drawn once per browser (localStorage `tko-hold`), apart from the arm. Browsers that
 *  already had an arm are drawn too, so the holdout is not only new visitors. 0 switches it off. */
export const TAKEOVER_HOLDOUT = 0.1;
export function takeoverHeldOut(rand: () => number = Math.random, share = TAKEOVER_HOLDOUT): boolean {
  if (share <= 0) return false;
  try {
    const kept = localStorage.getItem("tko-hold");
    if (kept === "1" || kept === "0") return kept === "1";
  } catch {
    /* storage refused */
  }
  const held = rand() < share;
  try {
    localStorage.setItem("tko-hold", held ? "1" : "0");
  } catch {
    /* storage refused */
  }
  return held;
}
