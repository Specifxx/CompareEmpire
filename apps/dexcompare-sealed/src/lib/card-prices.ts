// EVERY POKÉMON CARD'S PRICE (owner, 2026-12-25: "get some card prices on MTG compare and Dex compare ... like MTG stocks"; DECISIONS.md).
// /card-prices/<set>/<card>: a reference page with each marketplace's price in its OWN currency, never converted, so nothing is called
// the cheapest: TCGplayer's market price (US$) and Cardmarket's trend price (€).
//
// The card engine is TCG Singles DB's (Specifxx/tcgsinglesdb, lib/cards.ts), without its release-to-Google part: these pages are live
// for visitors and for every engine but Google (CARD_PAGES_IN_GOOGLE, cardHidden), and in no sitemap Google reads. Data: scripts/card-prices-import.ts (GitHub Actions) → data/card-prices/.
//
// CARDMARKET is matched by id only: TCGdex's open card database (MIT, github.com/tcgdex/cards-database) names each card's TCGplayer and
// Cardmarket product. A pair is used only when it is one to one. Pure: no fs, no network.

import { codeKey, setCodes } from "./card-find";
/** Single cards: off since the start, 28,800 pages Google would read as one. The hub, set and Pokémon lists it may read: lib/card-google.ts. */
export const CARD_PAGES_IN_GOOGLE = false;
export const CARDS_HUB = "/card-prices";
/**
 * A card worth this much (US cents) or more may be listed by every engine but Google (2027-01-02): about 6,000 of 28,800. The rest stay
 * out of all of them, so crawlers are not sent down the cents-a-card tail (each page they open is a render we pay for).
 */
export const CARD_OPEN_MIN_CENTS = 2000;
/** A card worth this much or more is also named in /all-pages.xml, which IndexNow (Bing) reads: about 1,800. */
export const CARD_PING_MIN_CENTS = 10000;
/** What the page's robots tag says: hidden from Google alone, or from every engine. */
export const cardHidden = (p: Prices): boolean | "google" => ((cardValue(p) ?? 0) >= CARD_OPEN_MIN_CENTS ? (CARD_PAGES_IN_GOOGLE ? false : "google") : true);
/** A crawler follows links to the open cards only; people follow them all. */
export const cardLinkRel = (cents: number | null): "nofollow" | undefined => ((cents ?? 0) >= CARD_OPEN_MIN_CENTS ? undefined : "nofollow");

/** US cents per printing as TCGplayer names it ("Normal", "Holofoil", "Reverse Holofoil", "1st Edition"…). */
export type Prices = Record<string, number>;
/** Cardmarket: trend price in euro cents of the card itself and of its reverse holo, and its idProduct. */
export type CmRef = [number | null, number | null, number];

export interface CardRow {
  /** TCGplayer product id. */
  id: number;
  /** The card's slug inside its set, frozen once given. */
  s: string;
  n: string;
  /** Collector number as TCGplayer prints it ("004/102"); "" when it has none. */
  no: string;
  r: string | null;
  p: Prices;
  cm?: CmRef;
}
export interface CardSet {
  slug: string;
  name: string;
  abbr: string | null;
  groupId: number;
  /** YYYY-MM-DD, or null when TCGplayer gives no real date (see releaseDates). */
  released: string | null;
  cards: number;
}
export interface SetsFile {
  generatedAt: string;
  /** When Cardmarket's price guide was last read well (ISO). */
  cardmarketAt: string;
  sets: CardSet[];
  /** The dearest cards of the whole catalogue, for the hub. */
  top: CardLite[];
}
/** search.json: [setSlug, cardSlug, name, number, valueCents|0, TCGplayer id]. */
export type SearchRow = [string, string, string, string, number, number];
export interface CardLite {
  set: string;
  s: string;
  n: string;
  no: string;
  id: number;
  v: number;
}

/** A Cardmarket price older than this is not shown. */
export const CM_MAX_AGE_HOURS = 72;
export function cmFresh(readAt: string | undefined, now: number = Date.now()): boolean {
  const t = Date.parse(readAt ?? "");
  return Number.isFinite(t) && now - t <= CM_MAX_AGE_HOURS * 3_600_000;
}

// ─── Value, slugs, order ───────────────────────────────────────────────────────

/** The headline: the dearest printing, as collectors quote a card. */
export function headline(p: Prices): [string, number] | null {
  const v = Object.entries(p).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]);
  return v[0] ?? null;
}
export const cardValue = (p: Prices): number | null => headline(p)?.[1] ?? null;
export const cardPath = (set: string, s: string) => `${CARDS_HUB}/${set}/${s}`;
export const cardImage = (id: number, size: 200 | 400 = 200) => `https://tcgplayer-cdn.tcgplayer.com/product/${Number(id)}_${size}w.jpg`;
/** "US$1,234.50" or "€1,234.50": every figure names its currency, whoever is looking. */
export function money(cents: number, currency: "USD" | "EUR"): string {
  return `${currency === "EUR" ? "€" : "US$"}${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
/** Cardmarket's product dispatcher: it takes the id alone and lands on the card's own page. */
export const cardmarketUrl = (idProduct: number) => `https://www.cardmarket.com/en/Pokemon/Products?idProduct=${idProduct}`;
export function slugify(s: string): string {
  return s
    .replace(/æ/gi, "ae").replace(/œ/gi, "oe")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
/** "<name>-<number>", so two printings never share a URL; the id breaks any remaining tie. */
export function cardSlug(name: string, number: string, taken: Set<string>, id: number): string {
  const base = [slugify(name), slugify(number)].filter(Boolean).join("-") || String(id);
  return taken.has(base) ? `${base}-${id}` : base;
}
/** Collector-number order: 2 before 10, 10 before 10a, letters-first numbers last. */
export function numberOrder(a: string, b: string): number {
  const na = parseInt(a, 10);
  const nb = parseInt(b, 10);
  const fa = Number.isFinite(na);
  const fb = Number.isFinite(nb);
  if (fa && fb && na !== nb) return na - nb;
  if (fa !== fb) return fa ? -1 : 1;
  return a.localeCompare(b, "en", { numeric: true });
}


export interface CardCandidate {
  id: number;
  n: string;
  no: string;
  r: string | null;
  p: Prices;
}

/** One set's cards today: a card keeps the slug it had; a new card gets a fresh one that no card of the set, past or present, holds. */
export function mergeSet(previous: readonly CardRow[], today: readonly CardCandidate[]): CardRow[] {
  const prev = new Map(previous.map((c) => [c.id, c.s]));
  const taken = new Set(previous.map((c) => c.s));
  const out: CardRow[] = today.map((c) => {
    const kept = prev.get(c.id);
    if (kept) return { ...c, s: kept };
    const s = cardSlug(c.n, c.no, taken, c.id);
    taken.add(s);
    return { ...c, s };
  });
  return out.sort((a, b) => numberOrder(a.no, b.no) || a.n.localeCompare(b.n) || a.id - b.id);
}

/**
 * TCGplayer's price files stamp a group with no known release day with a recent date, so POP Series 1 would read "December 2026". A
 * day within the last week that four or more groups share is that stamp, not a release: null.
 */
export function releaseDates(groups: readonly TcgcsvGroup[], today: string): Map<number, string | null> {
  const day = (g: TcgcsvGroup) => g.publishedOn?.slice(0, 10) ?? null;
  const n = new Map<string, number>();
  for (const g of groups) if (day(g)) n.set(day(g)!, (n.get(day(g)!) ?? 0) + 1);
  const weekAgo = new Date(Date.parse(today) - 7 * 86_400_000).toISOString().slice(0, 10);
  return new Map(groups.map((g) => {
    const d = day(g);
    return [g.groupId, d && !(d >= weekAgo && d <= today && n.get(d)! >= 4) ? d : null];
  }));
}

// ─── What the import keeps from TCGCSV ─────────────────────────────────────────

/** TCGplayer's own page for the card (tcgplayerAffiliateUrl adds the tag). */
export const tcgplayerCardUrl = (id: number) => `https://www.tcgplayer.com/product/${Number(id)}`;

export interface TcgcsvGroup {
  groupId: number;
  name: string;
  abbreviation?: string | null;
  publishedOn?: string | null;
  modifiedOn?: string | null;
}
export interface TcgcsvProduct {
  productId: number;
  name: string;
  extendedData?: { name: string; value: string }[];
}
export interface TcgcsvPrice {
  productId: number;
  marketPrice: number | null;
  subTypeName: string;
}

const NOT_A_CARD = /\b(?:token|emblem|art card|checklist|substitute card|code card|energy pack|booster|box|bundle|deck|tin|collection|case|display|blister|sleeves?|playmat|binder|portfolio)\b/i;
const ext = (p: TcgcsvProduct, key: string) => p.extendedData?.find((e) => e.name === key)?.value?.trim() || null;
const cents = (usd: number | null | undefined) => (typeof usd === "number" && usd > 0 ? Math.round(usd * 100) : null);

/**
 * The cards of one TCGplayer group. A card has a collector number or a rarity (sealed product has neither). A product with
 * neither is never a card; a product with a rarity but no number is a card unless its name says it is something else
 * (a numbered card named "Deck Box Dragon" stays: the name rule applies only without a number). Tokens and code cards are out.
 */
export function cardsOfGroup(products: readonly TcgcsvProduct[], prices: readonly TcgcsvPrice[]): CardCandidate[] {
  const byId = new Map<number, Prices>();
  for (const pr of prices) {
    const v = cents(pr.marketPrice);
    if (v == null) continue;
    const row = byId.get(pr.productId) ?? {};
    row[pr.subTypeName?.trim() || "Normal"] = v;
    byId.set(pr.productId, row);
  }
  const out: CardCandidate[] = [];
  for (const p of products) {
    const number = ext(p, "Number");
    const rarity = ext(p, "Rarity");
    if (!number && !rarity) continue;
    if (rarity && /^(?:t|token|code card)$/i.test(rarity)) continue;
    if (/\b(?:token|code card)\b/i.test(p.name)) continue;
    if (!number && NOT_A_CARD.test(p.name)) continue;
    out.push({ id: p.productId, n: cleanName(p.name, number), no: number ?? "", r: rarity && !/^unconfirmed$/i.test(rarity) ? rarity : null, p: byId.get(p.productId) ?? {} });
  }
  return out;
}

/**
 * TCGplayer prints many names as "Name - 70/106 (Cosmos Holo)": the number is its own field here, so it leaves the name, and only
 * when it IS this card's number ("Basic Fire Energy - Armarouge 10" and a name whose number disagrees with the field stay whole).
 */
export function cleanName(name: string, number: string | null): string {
  const n = name.trim();
  if (!number) return n;
  const m = /\s+-\s+(#?[A-Za-z]{0,4}\d+[a-z]?)(?:\/[A-Za-z]{0,4}\d+[a-z]?)?(?=\s|\(|\[|$)/.exec(n);
  if (!m || numberKey(m[1]) !== numberKey(number)) return n;
  return (n.slice(0, m.index) + " " + n.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
}

/** Groups that hold no cards of their own. */
export function skipGroup(g: Pick<TcgcsvGroup, "name">): boolean {
  return /\bart series\b|\btokens?\b|\bsubstitute cards?\b|\bmemorabilia\b|\bsupplies\b|\bsleeves\b/i.test(g.name);
}

// ─── Cardmarket ───────────────────────────────────────────────────────────────

/** The two ids of every printing one TCGdex card file names, from its text (`thirdParty: { cardmarket: 733596, tcgplayer: 502552 }`). */
export function idPairs(source: string): [tcgplayer: number, cardmarket: number][] {
  const out: [number, number][] = [];
  for (const m of source.matchAll(/thirdParty:\s*\{([^}]*)\}/g)) {
    const t = /\btcgplayer:\s*(\d+)/.exec(m[1]);
    const c = /\bcardmarket:\s*(\d+)/.exec(m[1]);
    if (t && c) out.push([Number(t[1]), Number(c[1])]);
  }
  return out;
}

/** TCGplayer id → Cardmarket id, only where the pair is one to one: Base Set and its shadowless print share one Cardmarket product. */
export function oneToOne(pairs: Iterable<readonly [number, number]>): Map<number, number> {
  const byT = new Map<number, Set<number>>();
  const byC = new Map<number, Set<number>>();
  for (const [t, c] of pairs) {
    (byT.get(t) ?? byT.set(t, new Set()).get(t)!).add(c);
    (byC.get(c) ?? byC.set(c, new Set()).get(c)!).add(t);
  }
  const out = new Map<number, number>();
  for (const [t, cs] of byT) {
    const [c] = cs;
    if (cs.size === 1 && byC.get(c)!.size === 1) out.set(t, c);
  }
  return out;
}

/** The fields we read of a row in Cardmarket's price guide file. For Pokémon the "-holo" columns are the REVERSE holo's. */
export interface CmGuideRow {
  idProduct: number;
  trend?: number | null;
  "trend-holo"?: number | null;
}

/** The one printing Cardmarket's plain price is for: null when TCGplayer splits the card in a way Cardmarket does not (1st Edition and
 *  Unlimited, or a normal and a holofoil under one product). */
export function mainFinish(p: Prices): string | null {
  const f = Object.keys(p).filter((k) => k !== "Reverse Holofoil");
  return f.length === 1 && /^(?:Normal|Holofoil)$/.test(f[0]) ? f[0] : null;
}

/** Against TCGplayer's price for the same printing, a figure over ten times off (five times, from US$20) is another product; cheap cards excepted. */
export function plausible(cents: number, marketCents: number | null | undefined): boolean {
  if (!(cents > 0)) return false;
  if (!marketCents || Math.max(cents, marketCents) < 200) return true;
  const times = marketCents >= 2000 ? 5 : 10;
  return cents >= marketCents / times && cents <= marketCents * times;
}

/** Event stamps (staff, winner, World Championships): Cardmarket often files them with the plain card, so its price is not theirs. */
export const eventStamp = (name: string): boolean => /\b(?:staff|winner|champions?|championships?|finalist|judge|prize|1st place|2nd place|3rd place|top \d+)\b/i.test(name);

/** A card's Cardmarket trend prices, only for printings TCGplayer prices too, or undefined when none is sound. */
export function cmRef(name: string, p: Prices, row: CmGuideRow | undefined): CmRef | undefined {
  if (!row || eventStamp(name)) return undefined;
  const c = (v: number | null | undefined, market: number | undefined) => {
    const cents = typeof v === "number" ? Math.round(v * 100) : 0;
    return market && plausible(cents, market) ? cents : null;
  };
  const main = mainFinish(p);
  const out: CmRef = [main ? c(row.trend, p[main]) : null, c(row["trend-holo"], p["Reverse Holofoil"]), row.idProduct];
  return out[0] != null || out[1] != null ? out : undefined;
}

/** The columns of a card's price table, in the order a collector lists printings. */
const FINISH_ORDER = ["Normal", "Holofoil", "Reverse Holofoil", "Unlimited", "Unlimited Holofoil", "1st Edition", "1st Edition Holofoil"];
export function finishesOf(p: Prices): string[] {
  const at = (f: string) => (FINISH_ORDER.indexOf(f) + 1 || FINISH_ORDER.length + 1);
  return Object.keys(p).sort((a, b) => at(a) - at(b) || a.localeCompare(b));
}

// ─── Search ───────────────────────────────────────────────────────────────────

export function normalise(s: string): string {
  return s
    .replace(/æ/gi, "ae").replace(/œ/gi, "oe")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9#/]+/g, " ")
    .trim();
}
/** The part of a collector number people type: "004/102" → "4", "LOB-EN001" → "en001", "TG01/TG30" → "tg1". */
export function numberKey(no: string): string {
  const last = normalise(no).split("/")[0].split(" ").filter(Boolean).pop() ?? "";
  return last.replace(/^#/, "").replace(/^([a-z]*)0+(?=\d)/, "$1");
}
const NUM_TOKEN = /^#?[a-z]{0,5}\d+[a-z]?(?:\/[a-z]{0,5}\d+)?$/;

export interface SearchHit {
  set: string;
  s: string;
  n: string;
  no: string;
  v: number;
  id: number;
}
type SetNames = ReadonlyMap<string, { name: string; abbr: string | null }>;

/**
 * Cards for a query: a card name (all words, any order; whole-name and prefix matches first), optionally with a set (its
 * abbreviation or words of its name) and a collector number ("4", "#4", "004/102", "LOB-001"). A token can be read as a set code
 * or a number, or as part of the name ("Porygon2", "The One Ring"): every reading is tried and the best name match wins.
 */
export function searchCards(rows: readonly SearchRow[], sets: SetNames, query: string, limit = 12): { hits: SearchHit[]; total: number } {
  const q = normalise(query);
  if (q.length < 2) return { hits: [], total: 0 };
  const readings = [score(rows, sets, q, true, true), score(rows, sets, q, false, true), score(rows, sets, q, true, false), score(rows, sets, q, false, false)];
  let pick = readings[0];
  for (const r of readings.slice(1)) {
    // A plainer reading wins only when it finds a card by its name (whole or from the start) and the richer one does no better.
    if ((r.best >= 3 && r.best > pick.best) || (!pick.scored.length && r.scored.length)) pick = r;
  }
  return { hits: pick.scored.slice(0, limit).map(({ r }) => ({ set: r[0], s: r[1], n: r[2], no: r[3], v: r[4], id: r[5] })), total: pick.scored.length };
}

function score(rows: readonly SearchRow[], sets: SetNames, q: string, useSet: boolean, useNum: boolean) {
  let words = q.split(" ").filter(Boolean);
  let num: string | null = null;
  if (useNum) {
    // The last number-shaped token: "pikachu 58", "lob 001", "#tg01".
    let idx = -1;
    words.forEach((w, i) => {
      if (NUM_TOKEN.test(w)) idx = i;
    });
    // "199 sv3pt5", "125 sv3": the last one is the set's code when a plain number stands before it.
    if (useSet && idx > 0 && /^[a-z]+\d/.test(words[idx]) && words.slice(0, idx).some((w) => /^#?\d/.test(w))) idx = words.findIndex((w) => /^#?\d/.test(w) && NUM_TOKEN.test(w));
    if (idx >= 0) {
      num = numberKey(words[idx]);
      words = words.filter((_, i) => i !== idx);
    }
  }
  // TCGplayer gives several sets one abbreviation ("PR" for 19 Pokémon promo sets): a code names all of them.
  const abbrToSets = new Map<string, Set<string>>();
  for (const [slug, s] of sets) {
    // "OBF", and the code in front of the name: "SV03" or "sv3".
    for (const c of setCodes(s)) (abbrToSets.get(c) ?? abbrToSets.set(c, new Set()).get(c)!).add(slug);
  }
  let set: Set<string> | null = null;
  const setIdx = useSet ? words.findIndex((w) => abbrToSets.has(codeKey(w))) : -1;
  if (setIdx >= 0) {
    set = abbrToSets.get(codeKey(words[setIdx]))!;
    words = words.filter((_, i) => i !== setIdx);
  }
  const name = words.join(" ");
  const scored: { r: SearchRow; score: number }[] = [];
  for (const r of rows) {
    if (set && !set.has(r[0])) continue;
    if (num && numberKey(r[3]) !== num) continue;
    const n = normalise(r[2]);
    let sc: number;
    if (!name) {
      if (!set && !num) continue;
      sc = set && num ? 3 : 1;
    } else if (n === name) sc = 4;
    else if (n.startsWith(name)) sc = 3;
    else if (words.every((w) => n.includes(w))) sc = n.split(" ").some((t) => t.startsWith(words[0])) ? 2 : 1;
    else if (!set && words.length > 1) {
      // The last words may name the set: "charizard base set".
      const s = sets.get(r[0]);
      if (!s || !n.includes(words[0]) || !words.slice(1).every((w) => normalise(s.name).includes(w))) continue;
      sc = 1.5;
    } else continue;
    scored.push({ r, score: sc });
  }
  scored.sort((a, b) => b.score - a.score || b.r[4] - a.r[4] || a.r[2].localeCompare(b.r[2]));
  return { scored, best: scored[0]?.score ?? 0 };
}
