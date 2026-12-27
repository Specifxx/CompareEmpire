// Box worth: the shapes the page sends the browser, and the helpers both sides use. No file reads: safe in a client component.
import type { ResolvedBooster } from "./model";
import type { BoxKind } from "./types";

export interface PullView {
  id: number;
  name: string;
  href: string;
  /** US cents. */
  v: number;
  /** Chance of at least one in a box, 0..1. */
  inBox: number;
}

export interface BoxView {
  kind: BoxKind;
  packs: number;
  slots: { label: string; count: number; outcomes: { label: string; p: number; vals: number[] }[] }[];
  hits: { label: string; perBox: number; mean: number }[];
  pulls: PullView[];
}

/** Back to the model's shape (prices only), for the browser's own sums. */
export function asBooster(v: Pick<BoxView, "packs" | "slots">): ResolvedBooster {
  return {
    packs: v.packs,
    slots: v.slots.map((s) => ({ ...s, outcomes: s.outcomes.map((o) => ({ label: o.label, p: o.p, rest: false, found: true, cards: o.vals.map((x) => ({ g: "", s: "", n: "", id: 0, v: x })) })) })),
  };
}

export const KIND_LABEL: Record<BoxKind, string> = { box: "Booster Box", bundle: "Booster Bundle" };
export const KIND_WORD: Record<BoxKind, string> = { box: "box", bundle: "bundle" };

/** "1 in 14 boxes", "about half of bundles", "most boxes". */
export function boxOdds(p: number, kind: BoxKind): string {
  const many = kind === "box" ? "boxes" : "bundles";
  if (p >= 0.75) return `in most ${many}`;
  if (p >= 0.45) return `in about half of ${many}`;
  return `1 in ${Math.max(2, Math.round(1 / p)).toLocaleString("en-US")} ${many}`;
}

/** "7.6 in a box", or "1 in 23 boxes" for what most boxes don't hold. */
export function perBoxText(n: number, kind: BoxKind): string {
  if (n >= 1) return `${n >= 10 ? Math.round(n) : n.toFixed(1).replace(/\.0$/, "")} in a ${KIND_WORD[kind]}`;
  const every = Math.round(1 / n);
  return every <= 1 ? `about 1 in a ${KIND_WORD[kind]}` : `1 in ${every.toLocaleString("en-US")} ${kind === "box" ? "boxes" : "bundles"}`;
}

/** What someone typed as a price, in cents, or null: "$159.99", "159,99" and "1,200" all read; nonsense and zero don't. */
export function typedPrice(text: string): number | null {
  const t = text.replace(/[^\d.,]/g, "").replace(/,(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  const n = Number.parseFloat(t);
  return Number.isFinite(n) && n > 0 && n < 100_000 ? Math.round(n * 100) : null;
}
