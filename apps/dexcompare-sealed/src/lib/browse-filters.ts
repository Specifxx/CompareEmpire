// What the browse page (/<region>/sealed) narrows by beside the words, the type, the set and the price: the era, the language and, for
// Premium members, a floor on "% under the median"; and a member's saved views. Each covers every product of the region, never only the
// 48 on the page (23 December 2026). Pure: components/BrowseGrid.tsx draws them and keeps the page's address.
import { cardOpen } from "./compact";
import type { ProductCardData } from "./data";
import { medianSaving, pctOf } from "./format";
import { isFloor } from "./grid-sort";
import { SERIES_ORDER, SET_BY_CODE } from "./sets";
import { jaSetOf } from "./sets-ja";

type HasSet = Pick<ProductCardData, "setCode">;

/** An era in the page's address: "Scarlet & Violet" is ?era=scarlet-violet. */
export const eraKey = (era: string): string => (era === "MEGA" ? "mega-evolution" : era.toLowerCase().replace(/[^a-z0-9]+/g, "-")); // MEGA: Japan's name for it

export const eraOf = (p: HasSet): string => {
  const era = jaSetOf(p.setCode)?.era ?? (p.setCode ? SET_BY_CODE.get(p.setCode)?.series : undefined);
  return era ? eraKey(era) : "";
};

/** The eras these products come from, newest first, each { key, label }. */
export function erasIn(products: readonly HasSet[]): { key: string; label: string }[] {
  const there = new Set(products.map(eraOf));
  return SERIES_ORDER.map((label) => ({ key: eraKey(label), label })).filter((e) => there.has(e.key));
}

export const isEra = (key: string | null): key is string => !!key && SERIES_ORDER.some((s) => eraKey(s) === key);

export const LANGS = [
  { key: "en", label: "English" },
  { key: "ja", label: "Japanese" },
] as const;
export type Lang = (typeof LANGS)[number]["key"];
export const langOf = (p: HasSet): Lang => (jaSetOf(p.setCode) ? "ja" : "en");
export const isLang = (key: string | null): key is Lang => LANGS.some((l) => l.key === key);

/** How far a price is under the median of the stores that have it, in whole percent: the badge on the card. Null when it is not under. */
export function pctUnder(p: ProductCardData): number | null {
  if (!cardOpen(p) || p.lowestPriceCents == null || !medianSaving(p.lowestPriceCents, p.medianOpenCents, p.inStockStores)) return null;
  const pct = pctOf(p.lowestPriceCents, p.medianOpenCents);
  return pct != null && pct < 0 ? -pct : null;
}

// ─── Saved views ───────────────────────────────────────────────────────────────
// A member's view is the page's own query string and the floor, kept as JSON in lib/feature-lock.ts SavedView.hash. Until 23 December 2026
// it was the second bar's { s, f, u }, of which the era, the language and the floor still mean something here.

export const saveView = (query: string, floor: number): string => JSON.stringify({ q: query, u: floor });

export function openView(hash: string): { query: string; floor: number } | null {
  try {
    const v = JSON.parse(hash) as { q?: unknown; f?: { era?: unknown; lang?: unknown }; u?: unknown } | null;
    if (!v || typeof v !== "object") return null;
    const old = new URLSearchParams();
    if (typeof v.f?.era === "string") old.set("era", eraKey(v.f.era));
    const lang = LANGS.find((l) => l.label === v.f?.lang);
    if (lang) old.set("lang", lang.key);
    return { query: typeof v.q === "string" ? v.q : old.toString(), floor: isFloor(v.u) ? v.u : 0 };
  } catch {
    return null;
  }
}
