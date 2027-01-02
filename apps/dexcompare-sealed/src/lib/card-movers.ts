// Rising and falling cards (DECISIONS.md 2026-12-27; MTG Compare has had them since 19 Nov). The daily card price import keeps one small
// snapshot a day of every recent set's card worth SNAPSHOT_MIN_CENTS or more (data/card-history/<day>.json, outside data/card-prices so no page
// bundles it; the last HISTORY_KEEP_DAYS stay, git keeps the rest) and writes data/card-prices/movers.json: the biggest moves over one
// day and seven, compared PRINTING BY PRINTING (a reverse holo getting its first price is not a rise). TCGplayer's market prices only.
// Pure: tests/card-movers.test.ts.
import { headline, type CardLite, type CardRow, type Prices } from "./card-prices";

export const HISTORY_KEEP_DAYS = 8;
/** Kept in a snapshot: a little under the list's own floor, so a card that rose past it still has a before. */
export const SNAPSHOT_MIN_CENTS = 200;
/** Listed only when both prices are at least this: a 20-cent card doubling is not news. */
export const MOVER_MIN_CENTS = 500;
export const MOVERS_PER_LIST = 30;
/** A thinly sold card's market price can jump tenfold on one sale: past this the read is doubted, not reported. */
export const MOVER_MAX_RATIO = 3;

/** data/card-history/<day>.json: TCGplayer id → its prices that day. */
export type PriceSnapshot = Record<string, Prices>;

export interface CardMover extends CardLite {
  /** The printing compared ("Holofoil"). */
  f: string;
  from: number;
  /** Whole percent, never 0. */
  pct: number;
}
export interface MoverLists {
  /** The day compared with ("" when there was none). */
  since: string;
  up: CardMover[];
  down: CardMover[];
}
/**
 * Only sets this young are compared: what people open and trade now. An older card sells a few times a month, so its market price can
 * double on one sale; a trial list of them was nothing but that (27 Dec 2026).
 */
export const RECENT_DAYS = 730;
export interface SetCards {
  set: string;
  /** YYYY-MM-DD, or null (an undated list is left out). */
  released: string | null;
  cards: readonly CardRow[];
}
export interface MoversFile {
  /** The day of the newer prices (YYYY-MM-DD). */
  day: string;
  d1: MoverLists;
  d7: MoverLists;
}

/** An older card worth this much is in the snapshot too, for its own page's week; the movers lists never read it (RECENT_DAYS). */
export const SNAPSHOT_OLDER_MIN_CENTS = 2000;
/** data/card-prices/week.json: TCGplayer id → last week's price of the printing the card's page leads with. */
export interface WeekFile {
  since: string;
  day: string;
  was: Record<string, number>;
}
/** Only cards with a price both days, and never a jump a single odd sale makes (MOVER_MAX_RATIO). */
export function weekFile(cards: readonly CardRow[], day: string, since: string, then: PriceSnapshot | null): WeekFile {
  const was: Record<string, number> = {};
  for (const c of then ? cards : []) {
    const h = headline(c.p);
    const from = h && then![c.id]?.[h[0]];
    if (h && from && Math.max(from / h[1], h[1] / from) <= MOVER_MAX_RATIO) was[c.id] = from;
  }
  return { since: then ? since : "", day, was };
}
/** The week's move as a card's page says it, or null when there is no fair comparison. */
export function weekMove(w: WeekFile | null, id: number, now: number): { pct: number; from: number; since: string } | null {
  const from = w?.was[id];
  return w?.since && from ? { pct: Math.round(((now - from) / from) * 100), from, since: w.since } : null;
}

export function snapshotOf(cards: readonly CardRow[]): PriceSnapshot {
  const out: PriceSnapshot = {};
  for (const c of cards) if (Object.values(c.p).some((v) => v >= SNAPSHOT_MIN_CENTS)) out[c.id] = c.p;
  return out;
}

/** Each card's single biggest move against `then` (one row a card), risers and fallers, largest first. */
export function cardMovers(all: readonly Omit<SetCards, "released">[], then: PriceSnapshot | null, n = MOVERS_PER_LIST): Pick<MoverLists, "up" | "down"> {
  if (!then) return { up: [], down: [] };
  const moves: CardMover[] = [];
  for (const { set, cards } of all)
    for (const c of cards) {
      const old = then[c.id];
      if (!old) continue;
      let best: CardMover | null = null;
      for (const [f, to] of Object.entries(c.p)) {
        const from = old[f];
        if (!from || Math.min(from, to) < MOVER_MIN_CENTS || Math.max(from / to, to / from) > MOVER_MAX_RATIO) continue;
        const pct = Math.round(((to - from) / from) * 100);
        if (pct && (!best || Math.abs(pct) > Math.abs(best.pct))) best = { set, s: c.s, n: c.n, no: c.no, id: c.id, v: to, f, from, pct };
      }
      if (best) moves.push(best);
    }
  const order = (x: CardMover, y: CardMover) => Math.abs(y.pct) - Math.abs(x.pct) || y.v - x.v || x.id - y.id;
  return { up: moves.filter((m) => m.pct > 0).sort(order).slice(0, n), down: moves.filter((m) => m.pct < 0).sort(order).slice(0, n) };
}

/** The snapshot days to compare with: the newest before `day` (at most two days old, or it is not "today"), and the oldest within seven. */
export function compareDays(days: readonly string[], day: string): { d1: string; d7: string } {
  const back = (n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
  const before = [...days].filter((d) => d < day).sort();
  const last = before[before.length - 1] ?? "";
  return { d1: last >= back(2) ? last : "", d7: before.find((d) => d >= back(7) && d <= back(4)) ?? "" };
}

/** The lists are full enough for Google: a page of a dozen rows is a thin one. */
export const moversRich = (m: MoversFile | null): boolean => !!m && m.d7.up.length >= 15 && m.d7.down.length >= 15;

export const recentSets = <T extends Pick<SetCards, "released">>(all: readonly T[], day: string): T[] => {
  const from = new Date(Date.parse(`${day}T00:00:00Z`) - RECENT_DAYS * 864e5).toISOString().slice(0, 10);
  return all.filter((x) => (x.released ?? "") >= from);
};

/** The whole file, from today's cards and the snapshots (`snap` reads one day's). */
export function moversFile(all: readonly SetCards[], day: string, days: readonly string[], snap: (day: string) => PriceSnapshot | null): MoversFile {
  const since = compareDays(days, day);
  const list = (d: string): MoverLists => ({ since: d, ...cardMovers(recentSets(all, day), d ? snap(d) : null) });
  return { day, d1: list(since.d1), d7: list(since.d7) };
}
