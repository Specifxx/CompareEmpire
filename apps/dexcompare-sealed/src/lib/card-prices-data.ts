// Server-side reads of the card price files (scripts/card-prices-import.ts → data/card-prices/). No network, no database.
import fs from "node:fs";
import path from "node:path";
import type { MoversFile } from "./card-movers";
import { searchCards, type CardRow, type CardSet, type SearchRow, type SetsFile } from "./card-prices";
import { byPrintedNumber, checkRow, plainSetName, setCost, type CheckRow, type SetCost } from "./set-cost";

const DIR = () => process.env.CARD_PRICES_DIR || path.join(process.cwd(), "data", "card-prices");
const memo = new Map<string, unknown>();
function read<T>(file: string, fallback: T): T {
  if (memo.has(file)) return memo.get(file) as T;
  let v = fallback;
  try {
    v = JSON.parse(fs.readFileSync(path.join(DIR(), file), "utf8")) as T;
  } catch {
    // No file: the page 404s or shows nothing, never an invented price.
  }
  memo.set(file, v);
  return v;
}

export const readSets = (): SetsFile => read<SetsFile>("sets.json", { generatedAt: "", cardmarketAt: "", sets: [], top: [] });
export const setBySlug = (slug: string): CardSet | undefined => readSets().sets.find((s) => s.slug === slug);
export const readSet = (slug: string): CardRow[] => (setBySlug(slug) ? read<CardRow[]>(`sets/${slug}.json`, []) : []);
export const readMovers = (): MoversFile | null => read<MoversFile | null>("movers.json", null);
export function search(q: string, limit: number) {
  return searchCards(read<SearchRow[]>("search.json", []), new Map(readSets().sets.map((s) => [s.slug, s])), q, limit);
}

/** A card found by name or by the number printed on it, with every printing's price (/api/cards/find). */
export interface FoundCard {
  id: number;
  n: string;
  no: string;
  set: string;
  setName: string;
  s: string;
  p: CardRow["p"];
}
export function findCards(q: string, limit: number): { cards: FoundCard[]; total: number } {
  const names = new Map(readSets().sets.map((s) => [s.slug, s.name]));
  const exact = byPrintedNumber(read<SearchRow[]>("search.json", []), q);
  const found = exact?.length ? { total: exact.length, hits: exact.slice(0, limit).map((r) => ({ set: r[0], id: r[5] })) } : search(q, limit);
  const cards = found.hits.flatMap((h): FoundCard[] => {
    const c = readSet(h.set).find((x) => x.id === h.id);
    return c ? [{ id: c.id, n: c.n, no: c.no, set: h.set, setName: plainSetName(names.get(h.set) ?? ""), s: c.s, p: c.p }] : [];
  });
  return { cards, total: found.total };
}

export const readChecklist = (slug: string): CheckRow[] => readSet(slug).map(checkRow);
let costs: SetCost[] | null = null;
/** What every numbered set costs to complete today, newest first. Kept for the life of the server: a release brings new prices. */
export const readSetCosts = (): SetCost[] => (costs ??= readSets().sets.flatMap((s) => setCost({ slug: s.slug, name: s.name, released: s.released }, readChecklist(s.slug)) ?? []));
