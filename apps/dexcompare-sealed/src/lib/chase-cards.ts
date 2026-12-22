// Chase cards on set pages (owner, 2026-11-30: "Dex Compare should still have a chase cards block"): the few cards of each
// recent set that people actually buy, with TCGplayer's market price and a buy link. Singles are NOT a catalogue here: no card
// page, no sitemap URL, nothing to compete with TCG Prices / TCG Singles DB in Google. DECISIONS.md, 2026-11-30.
//
// Data: data/cards/chase.json, written by scripts/chase-import.ts (dexcompare-chase-cards.yml, GitHub Actions: the cloud
// container cannot reach tcgcsv.com) from TCGplayer's public price files as TCGCSV mirrors them. Pages read only the file.
// The price is TCGplayer's market price (recent sales, US$), never a seller's ask, and never converted.
import fs from "node:fs";
import path from "node:path";
import { SETS } from "./sets";

export const CHASE_FILE = path.join("data", "cards", "chase.json");
/** Cards kept per set, and the sets kept (newest first): about 300 cards in all. */
export const CHASE_PER_SET = 8;
export const CHASE_MAX_SETS = 40;
/** A card under this market price (US cents) is not a chase card. */
export const CHASE_MIN_CENTS = 500;
/** A set's cards older than this are not shown: a stale price is worse than no block. Seven days covers a held release; the
 *  freshness workflow goes red at 3. */
export const CHASE_MAX_AGE_DAYS = 7;

export interface ChaseCard {
  /** TCGplayer product id. */
  id: number;
  n: string;
  /** Collector number as TCGplayer prints it, or "". */
  no: string;
  r: string | null;
  /** TCGplayer market price, US cents (the dearest finish). */
  v: number;
}
export interface ChaseFile {
  generatedAt: string;
  source: string;
  /** Our set slug (lib/sets.ts) → its chase cards, dearest first. */
  sets: Record<string, ChaseCard[]>;
  /** The day each set's cards were last READ (ISO); a set carried forward over a failed read keeps its old day. Absent: generatedAt. */
  asOf?: Record<string, string>;
  /** Upcoming sets only (the set-launch reveal hubs, 2026-12-19): every card TCGplayer lists for the set so far, newest first. */
  reveals?: Record<string, RevealCard[]>;
}

/** A card of an upcoming set as TCGplayer lists it: `v` 0 when no presale sale gives a market price yet. */
export interface RevealCard extends ChaseCard {
  /** The day our import first saw TCGplayer list it (YYYY-MM-DD): the reveal day, at the latest. */
  since: string;
}

export interface TcgcsvGroup {
  groupId: number;
  name: string;
  abbreviation?: string | null;
  publishedOn?: string | null;
}
export interface TcgcsvProduct {
  productId: number;
  name: string;
  extendedData?: { name: string; value: string }[];
}
export interface TcgcsvPrice {
  productId: number;
  marketPrice: number | null;
  subTypeName?: string;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/\p{M}+/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
const ext = (p: TcgcsvProduct, key: string) => p.extendedData?.find((e) => e.name === key)?.value?.trim() || null;

/** TCGplayer names a group "SV08: Surging Sparks", "ME: Ascended Heroes" or "SWSH: Crown Zenith"; the code before the colon is not our set's name. */
export function groupTitle(name: string): string {
  return norm(name.replace(/^[A-Za-z]{1,4}\d{0,2}[a-z]?\s*:\s*/, ""));
}

/** The TCGplayer group of one of our sets: the same name once TCGplayer's code prefix is dropped; never a partial match. */
export function groupOfSet(groups: readonly TcgcsvGroup[], setName: string): TcgcsvGroup | null {
  const want = norm(setName);
  const hits = groups.filter((g) => groupTitle(g.name) === want || norm(g.name) === want);
  return hits.length === 1 ? hits[0] : null;
}

/** The dearest cards of one group. A card has a collector number or a rarity: TCGplayer's sealed products carry neither. */
export function chaseOfGroup(products: readonly TcgcsvProduct[], prices: readonly TcgcsvPrice[], n = CHASE_PER_SET, min = CHASE_MIN_CENTS): ChaseCard[] {
  const best = new Map<number, number>();
  for (const pr of prices) {
    const v = typeof pr.marketPrice === "number" && pr.marketPrice > 0 ? Math.round(pr.marketPrice * 100) : 0;
    if (v > (best.get(pr.productId) ?? 0)) best.set(pr.productId, v);
  }
  const out: ChaseCard[] = [];
  for (const p of products) {
    const no = ext(p, "Number");
    const r = ext(p, "Rarity");
    if (!no && !r) continue;
    if (/\b(?:code card|checklist|jumbo|oversize)\b/i.test(p.name)) continue;
    const v = best.get(p.productId) ?? 0;
    if (v >= min) out.push({ id: p.productId, n: p.name, no: no ?? "", r, v });
  }
  return out.sort((a, b) => b.v - a.v || a.id - b.id).slice(0, n);
}

/** Most cards kept per upcoming set (a main set lists ~200 printings by release). */
export const REVEALS_MAX = 400;

/**
 * Every card of an upcoming set's group (the set-launch reveal hubs, DECISIONS.md 2026-12-19), no price floor, newest first then by
 * number. A card seen before keeps its first day (`prev`); a new one gets `today`. Same card test as chaseOfGroup.
 */
export function revealsOfGroup(products: readonly TcgcsvProduct[], prices: readonly TcgcsvPrice[], prev: readonly RevealCard[] | undefined, today: string): RevealCard[] {
  const seen = new Map((prev ?? []).map((c) => [c.id, c.since]));
  const all = chaseOfGroup(products, prices, Number.MAX_SAFE_INTEGER, 0);
  const num = (no: string) => {
    const m = /\d+/.exec(no);
    return m ? Number(m[0]) : Number.MAX_SAFE_INTEGER;
  };
  return all
    .map((c) => ({ ...c, since: seen.get(c.id) ?? today }))
    .sort((a, b) => b.since.localeCompare(a.since) || num(a.no) - num(b.no) || a.id - b.id)
    .slice(0, REVEALS_MAX);
}

/** An upcoming set's revealed cards, or [] when the file is missing, has none for it, or was last written over CHASE_MAX_AGE_DAYS ago. */
export function revealsFor(slug: string, file: ChaseFile | null = readChase(), now = Date.now()): RevealCard[] {
  if (!file?.reveals) return [];
  const age = (now - Date.parse(file.generatedAt)) / 86_400_000;
  if (!Number.isFinite(age) || age > CHASE_MAX_AGE_DAYS) return [];
  return file.reveals[slug] ?? [];
}

export function readChase(file = path.join(process.cwd(), CHASE_FILE)): ChaseFile | null {
  try {
    const j = JSON.parse(fs.readFileSync(file, "utf8")) as ChaseFile;
    return j && typeof j === "object" && j.sets && typeof j.sets === "object" ? j : null;
  } catch {
    return null;
  }
}

/** The chase cards of a set, or [] when the file is missing or the set's own cards are stale. `now` is injectable for tests. */
export function chaseFor(slug: string, file: ChaseFile | null = readChase(), now = Date.now()): ChaseCard[] {
  if (!file) return [];
  const age = (now - Date.parse(file.asOf?.[slug] ?? file.generatedAt)) / 86_400_000;
  if (!Number.isFinite(age) || age > CHASE_MAX_AGE_DAYS) return [];
  return file.sets[slug] ?? [];
}

/** TCGplayer's own page for the card, by product id (the affiliate wrapper is added by tcgplayerAffiliateUrl). */
export const tcgplayerCardUrl = (id: number) => `https://www.tcgplayer.com/product/${Number(id)}`;
export const chaseImage = (id: number) => `https://tcgplayer-cdn.tcgplayer.com/product/${Number(id)}_200w.jpg`;
export const chaseUsd = (cents: number) => `US$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface HotSet {
  set: (typeof SETS)[number];
  cards: ChaseCard[];
  /** The day its cards' prices were read. */
  read: string;
}

/**
 * The hottest cards page (/[region]/chase-cards, owner 2026-12-19): the newest RELEASED sets (lib/sets.ts is newest first) with at
 * least three fresh chase cards, at most `n`. An upcoming set's presale prices are the reveal hub's, not this page's.
 */
export function hotCardSets(n: number, file: ChaseFile | null = readChase(), today = new Date().toISOString().slice(0, 10), now = Date.now()): HotSet[] {
  const out: HotSet[] = [];
  for (const set of SETS) {
    if (out.length >= n) break;
    if (set.releaseDate > today) continue;
    const cards = chaseFor(set.slug, file, now);
    if (cards.length >= 3) out.push({ set, cards, read: file!.asOf?.[set.slug] ?? file!.generatedAt });
  }
  return out;
}
