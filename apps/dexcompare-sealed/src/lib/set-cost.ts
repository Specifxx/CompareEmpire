// WHAT A SET COSTS TO COMPLETE, and the checklist that goes with it (owner, 2027-01-01: "we need to be offering more valuable resources
// for Pokemon"; DECISIONS.md). Every figure is the day's TCGplayer market price of single cards, added up. Pure: no fs, no network,
// safe in the browser. A card with no recent sale is counted and named as unpriced, never given a guessed price.
import { finishesOf, normalise, numberKey, numberOrder, type CardRow, type Prices, type SearchRow } from "./card-prices";

/** What the checklist needs of a card: [TCGplayer id, name, number, rarity, prices by printing]. */
export type CheckRow = [id: number, name: string, no: string, rarity: string | null, p: Prices];
export const checkRow = (c: CardRow): CheckRow => [c.id, c.n, c.no, c.r, c.p];

/**
 * main: numbered up to the total printed on the cards ("199/165" is past it). every: one copy of every number, secret rares included.
 * master: every printing TCGplayer lists (reverse holos, ball patterns).
 */
export type Goal = "main" | "every" | "master";
export const GOALS: readonly Goal[] = ["main", "every", "master"];
export const GOAL_NAME: Record<Goal, string> = { main: "Main set", every: "Main set and secret rares", master: "Master set" };

/** One line of a checklist. `keys` are the printings that tick it: any one of them counts. */
export interface CheckItem {
  id: number;
  name: string;
  no: string;
  rarity: string | null;
  /** The printing `cents` is for, or null when none has a price. */
  finish: string | null;
  cents: number | null;
  keys: string[];
}

export const printingKey = (id: number, finish: string) => `${id}|${finish}`;
const finishes = (p: Prices): string[] => finishesOf(p).filter((f) => p[f] > 0);

/** "199/165" → [199, 165]; letters or no total → null. */
function plainNumber(no: string): [number, number] | null {
  const m = /^(\d{1,4})[a-z]?\/(\d{1,4})$/i.exec(no.trim());
  return m ? [Number(m[1]), Number(m[2])] : null;
}
/** The total printed on the set's cards, when at least seven in ten carry the same one: promos and mixed lists have none. */
export function printedTotal(rows: readonly CheckRow[]): number | null {
  const n = new Map<number, number>();
  for (const r of rows) {
    const t = plainNumber(r[2])?.[1];
    if (t) n.set(t, (n.get(t) ?? 0) + 1);
  }
  const [best] = [...n].sort((a, b) => b[1] - a[1]);
  return best && best[1] >= rows.length * 0.7 ? best[0] : null;
}

/** The card without its printing's label: "Ivysaur (Master Ball Pattern)" → "ivysaur". */
const plainName = (n: string) => normalise(n.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/ - .*$/, ""));

export function checklist(rows: readonly CheckRow[], goal: Goal): CheckItem[] {
  if (goal === "master") {
    return rows
      .flatMap((r): CheckItem[] => {
        const fs = finishes(r[4]);
        const base = { id: r[0], name: r[1], no: r[2], rarity: r[3] };
        return fs.length ? fs.map((f) => ({ ...base, finish: f, cents: r[4][f], keys: [printingKey(r[0], f)] })) : [{ ...base, finish: null, cents: null, keys: [printingKey(r[0], "")] }];
      })
      .sort((a, b) => numberOrder(a.no, b.no) || a.id - b.id);
  }
  const total = printedTotal(rows);
  // One line for each number and name: two products that share both are two printings of the card ("(Master Ball Pattern)"). Trainer
  // kits hold two decks that count from 1, and promo lists many cards with no number: those stay apart.
  const groups = new Map<string, CheckRow[]>();
  for (const r of rows) {
    const num = plainNumber(r[2]);
    if (goal === "main" && (!total || !num || num[0] > total)) continue;
    const k = total && r[2] ? `${r[2]}|${plainName(r[1])}` : `#${r[0]}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(r);
  }
  return [...groups.values()]
    .map((g): CheckItem => {
      let best: { r: CheckRow; f: string; v: number } | null = null;
      for (const r of g) for (const f of finishes(r[4])) if (!best || r[4][f] < best.v) best = { r, f, v: r[4][f] };
      const r = best?.r ?? g[0];
      return {
        id: r[0], name: r[1], no: r[2], rarity: r[3], finish: best?.f ?? null, cents: best?.v ?? null,
        keys: g.flatMap((x) => (finishes(x[4]).length ? finishes(x[4]).map((f) => printingKey(x[0], f)) : [printingKey(x[0], "")])),
      };
    })
    .sort((a, b) => numberOrder(a.no, b.no) || a.id - b.id);
}

export interface Cost {
  cards: number;
  cents: number;
  /** Cards with no recent sale, left out of `cents`. */
  unpriced: number;
}
export const costOf = (items: readonly CheckItem[]): Cost => ({
  cards: items.length,
  cents: items.reduce((s, i) => s + (i.cents ?? 0), 0),
  unpriced: items.filter((i) => i.cents == null).length,
});

export const hasItem = (have: ReadonlySet<string>, i: CheckItem) => i.keys.some((k) => have.has(k));
/** Tick or untick a line: a tick saves the printing shown, an untick forgets every printing that counted. */
export function toggleItem(have: ReadonlySet<string>, i: CheckItem): Set<string> {
  const out = new Set(have);
  if (hasItem(have, i)) for (const k of i.keys) out.delete(k);
  else out.add(i.cents == null ? i.keys[0] : printingKey(i.id, i.finish!));
  return out;
}

/** A row of the table of sets: only a real numbered expansion, 30 cards or more, nearly every card priced. */
export interface SetCost {
  slug: string;
  name: string;
  released: string | null;
  main: Cost;
  every: Cost;
  master: Cost;
  /** The five dearest cards' share of `every`, in percent. */
  topShare: number;
}
export function setCost(set: { slug: string; name: string; released: string | null }, rows: readonly CheckRow[]): SetCost | null {
  const total = printedTotal(rows);
  if (!total || total < 30) return null;
  const list = checklist(rows, "every");
  const main = costOf(checklist(rows, "main"));
  const every = costOf(list);
  // Most of the printed numbers must be there and priced: half a set's sum would read as the set's price.
  // Several decks in one list (Trading Card Game Classic) count from 1 more than once: no set to complete.
  if (main.cards < total * 0.95 || main.cards > total * 1.05 || every.unpriced > every.cards * 0.02 || !every.cents) return null;
  const top = list.map((i) => i.cents ?? 0).sort((a, b) => b - a).slice(0, 5).reduce((s, v) => s + v, 0);
  return { ...set, main, every, master: costOf(checklist(rows, "master")), topShare: Math.round((top / every.cents) * 100) };
}

// ─── A card by the number printed on it ───────────────────────────────────────

/**
 * "199/165", "4/102 charizard", "TG05/TG30": the cards that carry exactly that number AND that total, best value first. Null when the
 * text holds no number with a total: the ordinary name search answers then. The total tells sets apart; the plain search ignores it.
 */
export function byPrintedNumber(rows: readonly SearchRow[], query: string): SearchRow[] | null {
  const m = /(?:^|\s)#?([a-z]{0,5}\d{1,4}[a-z]?)\s*\/\s*([a-z]{0,5}\d{1,4})(?=\s|$)/i.exec(query.trim());
  if (!m) return null;
  const no = numberKey(m[1]);
  const total = numberKey(m[2]);
  const words = normalise(query.replace(m[0], " ")).split(" ").filter(Boolean);
  return rows
    .filter((r) => {
      const at = r[3].indexOf("/");
      if (at < 0 || numberKey(r[3].slice(0, at)) !== no || numberKey(r[3].slice(at + 1)) !== total) return false;
      const n = normalise(r[2]);
      return words.every((w) => n.includes(w));
    })
    .sort((a, b) => b[4] - a[4] || a[5] - b[5]);
}

/** TCGplayer's set name without its code: "ME06: Delta Reign" → "Delta Reign". */
export const plainSetName = (name: string): string => name.replace(/^[A-Z]{2,5}\d{0,3}: (?=\S)/, "");

/** The set behind "#me06-delta-reign" in the page's address, or null. */
export const setInHash = (hash: string): string | null => /^#([a-z0-9-]{2,80})$/.exec(hash)?.[1] ?? null;
