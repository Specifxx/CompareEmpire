// Box worth: the arithmetic (MTG Compare's lib/box-ev/model.ts, with Pokémon's picks). Pure (no file reads), so the page, the browser
// and the tests run the same code.
//
// Expected value of one pack = Σ over slots of (cards in the slot × Σ over outcomes of probability × the outcome's mean card
// price). A box is `packs` packs. Prices are TCGplayer's US$ market prices (lib/card-prices.ts), in cents; a card with no recent sale
// has no price and is left out of its outcome's mean. `floor` counts every card worth less than it as zero: what a box is worth to
// someone who won't sell bulk.
import type { CardRow } from "../card-prices";
import type { Pick as OddsPick, Slot } from "./types";

/** One card an outcome can give, priced for the outcome's printing. */
export interface EvCard {
  /** Card set file slug and card slug: the card page is /card-prices/<g>/<s>. */
  g: string;
  s: string;
  n: string;
  /** TCGplayer product id: its photo. */
  id: number;
  /** US cents, or null with no recent sale. */
  v: number | null;
}

export interface ResolvedOutcome {
  label: string;
  /** Probability in this slot, 0..1 (0 when no rate is published). */
  p: number;
  /** The ordinary card that fills the rest of the slot. */
  rest: boolean;
  /** False when nobody has published a rate, or no card matched. */
  found: boolean;
  cards: EvCard[];
}

export interface ResolvedSlot {
  label: string;
  count: number;
  outcomes: ResolvedOutcome[];
}

export interface ResolvedBooster {
  packs: number;
  slots: ResolvedSlot[];
}

/** TCGplayer files each patterned reverse holo (Poké Ball, Master Ball, an energy symbol…) as a card of its own, the pattern in brackets. */
const PATTERN = /\((?:[^)]*\bPattern|[^)]*\bBall|Team Rocket|Reverse Holofoil)\)/i;

/** The cards of one pick. */
export function pickCards(pick: OddsPick, mainGroup: string, group: (slug: string) => readonly CardRow[]): EvCard[] {
  const g = pick.g ?? mainGroup;
  const out: EvCard[] = [];
  for (const c of group(g)) {
    if (!c.r || !pick.r.includes(c.r)) continue;
    if (pick.tag ? !c.n.includes(`(${pick.tag})`) : !pick.any && PATTERN.test(c.n)) continue;
    const f = pick.f.find((x) => x in c.p);
    // Priced, but not in this printing: the card doesn't come that way.
    if (!f && Object.keys(c.p).length) continue;
    const v = f ? c.p[f] : null;
    out.push({ g, s: c.s, n: c.n, id: c.id, v: v && v > 0 ? v : null });
  }
  return out;
}

export function resolveBooster(slots: readonly Slot[], packs: number, mainGroup: string, group: (slug: string) => readonly CardRow[]): ResolvedBooster {
  return {
    packs,
    slots: slots.map((s) => ({
      label: s.label,
      count: s.count,
      outcomes: s.outcomes.map((o) => {
        const cards = o.pick ? pickCards(o.pick, mainGroup, group) : [];
        const found = cards.length > 0;
        return { label: o.label, rest: !!o.rest, found, p: found ? o.pct / 100 : 0, cards };
      }),
    })),
  };
}

/** A card's value with the bulk floor applied: under the floor, or unpriced, it is worth nothing. */
export const counted = (v: number | null, floor: number): number => (v != null && v >= floor ? v : 0);

/** Mean value of an outcome's PRICED cards, floor applied (unpriced cards are left out of the mean, not counted as zero). */
export function outcomeMean(o: { cards: readonly EvCard[] }, floor = 0): number {
  let sum = 0;
  let n = 0;
  for (const c of o.cards) {
    if (c.v == null) continue;
    sum += counted(c.v, floor);
    n++;
  }
  return n ? sum / n : 0;
}

/** Expected value of one booster, in cents. */
export function packEv(b: ResolvedBooster, floor = 0): number {
  let ev = 0;
  for (const s of b.slots) for (const o of s.outcomes) ev += s.count * o.p * outcomeMean(o, floor);
  return ev;
}

export const boxEv = (b: ResolvedBooster, floor = 0): number => packEv(b, floor) * b.packs;

/** What one slot adds to a box, for the "where the value is" breakdown. */
export function slotEvs(b: ResolvedBooster, floor = 0): { label: string; count: number; box: number }[] {
  return b.slots.map((s) => ({
    label: s.label,
    count: s.count,
    box: b.packs * s.count * s.outcomes.reduce((t, o) => t + o.p * outcomeMean(o, floor), 0),
  }));
}

/**
 * Each priced card's chance of being in a box at least once, and its share of the box's expected value. A card can sit in more
 * than one outcome (a rare in the rare slot and in the wildcard): its chances add up per booster.
 */
export interface CardChance extends EvCard {
  /** Expected copies per box. */
  perBox: number;
  /** Chance of at least one copy in a box, 0..1. */
  inBox: number;
}

export function cardChances(b: ResolvedBooster): CardChance[] {
  const per = new Map<string, CardChance>();
  for (const s of b.slots) {
    for (const o of s.outcomes) {
      if (!o.p || !o.cards.length) continue;
      const each = (s.count * o.p) / o.cards.length;
      for (const c of o.cards) {
        if (c.v == null) continue;
        const key = `${c.id}/${o.rest ? "r" : ""}`;
        const cur = per.get(key) ?? { ...c, perBox: 0, inBox: 0 };
        cur.perBox += each * b.packs;
        per.set(key, cur);
      }
    }
  }
  const out = [...per.values()];
  // Poisson: chance of at least one copy, from the expected count (exact enough at these rates, and right for a card that can
  // come from more than one slot).
  for (const c of out) c.inBox = 1 - Math.exp(-c.perBox);
  return out;
}

/** The rarities left at zero because nobody has published a rate for them. */
export const notCounted = (b: ResolvedBooster): string[] => b.slots.flatMap((s) => s.outcomes.filter((o) => !o.found).map((o) => o.label));

/** What an average box holds: copies of each counted rarity, most first (the ordinary cards that fill each slot left out). */
export function hitsPerBox(b: ResolvedBooster): { label: string; perBox: number; mean: number }[] {
  const out: { label: string; perBox: number; mean: number }[] = [];
  for (const s of b.slots) for (const o of s.outcomes) if (o.p && !o.rest) out.push({ label: o.label, perBox: b.packs * s.count * o.p, mean: outcomeMean(o) });
  return out.sort((x, y) => y.perBox - x.perBox);
}

// ─── The simulation: what opening real boxes looks like, not just the average ───────────────────────────────────────────

/** Small, fast, seeded PRNG (mulberry32): the server's first render and the browser's agree, so nothing jumps on load. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Compact draw tables: per slot, cumulative probabilities and each outcome's priced values (floor applied). */
interface Table {
  count: number;
  cum: number[];
  vals: number[][];
}

function tables(b: ResolvedBooster, floor: number): Table[] {
  return b.slots.map((s) => {
    const cum: number[] = [];
    const vals: number[][] = [];
    let t = 0;
    for (const o of s.outcomes) {
      if (!o.p) continue;
      const v = o.cards.filter((c) => c.v != null).map((c) => counted(c.v, floor));
      if (!v.length) continue;
      t += o.p;
      cum.push(t);
      vals.push(v);
    }
    return { count: s.count, cum, vals };
  });
}

/**
 * Open `boxes` simulated boxes; returns each box's value in cents, sorted ascending. Probabilities that don't reach 1 (the
 * outcomes counted at zero) leave the card worth nothing, as the average does.
 */
export function simulate(b: ResolvedBooster, boxes: number, seed: number, floor = 0): number[] {
  const t = tables(b, floor);
  const r = rng(seed);
  const out = new Array<number>(boxes);
  for (let i = 0; i < boxes; i++) {
    let box = 0;
    for (let p = 0; p < b.packs; p++) {
      for (const s of t) {
        for (let k = 0; k < s.count; k++) {
          const x = r();
          let j = 0;
          while (j < s.cum.length && x >= s.cum[j]) j++;
          if (j === s.cum.length) continue;
          const v = s.vals[j];
          box += v[Math.floor(r() * v.length)];
        }
      }
    }
    out[i] = box;
  }
  return out.sort((a, c) => a - c);
}

/** The q-quantile (0..1) of a sorted list. */
export function quantile(sorted: readonly number[], q: number): number {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))));
  return sorted[i];
}

/** Share of simulated boxes worth at least `price`. */
export function shareAtLeast(sorted: readonly number[], price: number): number {
  if (!sorted.length) return 0;
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < price) lo = mid + 1;
    else hi = mid;
  }
  return (sorted.length - lo) / sorted.length;
}

/** Histogram bins between the 1st and 99th percentile (outliers fold into the end bins). */
export function histogram(sorted: readonly number[], bins: number): { from: number; to: number; n: number }[] {
  if (!sorted.length) return [];
  const lo = quantile(sorted, 0.01);
  const hi = Math.max(quantile(sorted, 0.99), lo + 1);
  const w = (hi - lo) / bins;
  const out = Array.from({ length: bins }, (_, i) => ({ from: lo + i * w, to: lo + (i + 1) * w, n: 0 }));
  for (const v of sorted) out[Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)))].n++;
  return out;
}
