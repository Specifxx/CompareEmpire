// A booster in the shape the shared pack opener and its "Edit values" sheet read (components/rip). Pure: no file reads.
//
// The box-worth sums and the opener on the same page build the SAME source (same id, pools, slots and products), so a visitor's own
// odds, packs and price are one set of numbers for both. Ours are the counted rates, exactly as model.ts counts them. A box and a
// bundle hold the same packs, so they share one source: the odds a visitor types hold for both, packs and price are each one's own.
import { applied, copies, type Edits, type RipCard, type RipSlot, type RipSource } from "@/components/rip/kit";
import { cardImage } from "../card-prices";
import { KIND_LABEL, KIND_WORD, type BoxView } from "./shared";
import type { BoxKind } from "./types";

/** What /api/opener/<set> sends: every card once, then the slots with their outcomes. */
export interface PackData {
  setName: string;
  /** TCGplayer product id, name, card page path under /card-prices. */
  cards: [number, string, string][];
  /** Outcomes with a priced card only. `cards`: [index into `cards`, US cents]. */
  slots: { label: string; count: number; outcomes: { label: string; p: number; cards: [number, number][] }[] }[];
}

/** One product of the set: its packs, and the price the page opens on (US cents). */
export interface PackProduct {
  kind: BoxKind;
  packs: number;
  price: number | null;
}

interface Line {
  label: string;
  p: number;
  cards: RipCard[];
}

/** What a slot leaves over. The "-" keeps it out of the odds a visitor can type (kit.ts). */
const REST = "-rest";
const ORDINARY = /^(Common|Uncommon|Rare|Reverse holo)$/;

/** One pool per line of the rates. Two slots that hold the very same cards share one (the two reverse holos). */
function poolKeys(slots: { label: string; outcomes: Line[] }[]): string[][] {
  const seen = new Map<string, string>();
  return slots.map((s) =>
    s.outcomes.map((o) => {
      const sig = `${o.cards.length}:${o.cards.reduce((t, c) => t + c.cents, 0)}`;
      const k = seen.has(o.label) && seen.get(o.label) !== sig ? `${o.label}, ${s.label}` : o.label;
      seen.set(k, sig);
      return k;
    }),
  );
}

/** Wrapper colours, one pair per set. Our own design: never The Pokémon Company's art. */
const LOOKS: [string, string][] = [
  ["#1d3f8f", "#ffd257"],
  ["#a3231c", "#ffb65c"],
  ["#1c6b4a", "#c9e265"],
  ["#5b2a86", "#f3a8d0"],
  ["#0f5f78", "#8fe3e0"],
  ["#8a4a12", "#ffd98a"],
];

export const DEX_ODDS_SOURCE = "Ours are counts of opened packs, named under How it's worked out. The Pokémon Company prints no odds.";

function build(setSlug: string, setName: string, products: PackProduct[], slots: { label: string; count: number; outcomes: Line[] }[]) {
  const keys = poolKeys(slots);
  const pools: RipSource["pools"] = {};
  const out: RipSlot[] = [];
  slots.forEach((s, i) => {
    s.outcomes.forEach((o, j) => (pools[keys[i][j]] ??= { label: keys[i][j], foil: o.label !== "Common" && o.label !== "Uncommon", plain: ORDINARY.test(o.label), cards: o.cards }));
    const left = 1 - s.outcomes.reduce((t, o) => t + o.p, 0);
    const picks = s.outcomes.map((o, j) => ({ pool: keys[i][j], w: o.p }));
    if (left > 1e-6) {
      pools[REST] ??= { label: "A card we can't price", plain: true, cards: [{ id: "rest", name: "", cents: 0 }] };
      picks.push({ pool: REST, w: left });
    }
    for (let n = 0; n < s.count; n++) out.push({ label: s.label, picks: picks.map((p) => ({ ...p })) });
  });
  const src: RipSource = {
    id: `dex:${setSlug}`,
    game: "Pokémon TCG",
    set: setName,
    look: LOOKS[[...setSlug].reduce((t, c) => t + c.charCodeAt(0), 0) % LOOKS.length],
    brand: { back: ["Dex", "Compare"], site: "dexcompare.io" },
    pools,
    slots: out,
    products: products.map((p) => ({ key: p.kind, name: KIND_LABEL[p.kind], unit: KIND_WORD[p.kind], packs: p.packs, price: p.price })),
  };
  return { src, keys };
}

/** The opener's source: real cards. */
export function packSource(setSlug: string, d: PackData, products: PackProduct[]): RipSource {
  return build(
    setSlug, d.setName, products,
    d.slots.map((s) => ({
      ...s,
      outcomes: s.outcomes.map((o) => ({
        ...o,
        cards: o.cards.map(([i, v]) => {
          const [id, name, path] = d.cards[i];
          return { id: path, name, cents: v, img: cardImage(id), imgLg: `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg` };
        }),
      })),
    })),
  ).src;
}

/** The calculator's source: prices only (the page never carries every card's name). */
export function viewSource(setSlug: string, setName: string, v: BoxView, products: PackProduct[]) {
  const counted = v.slots.map((s) => s.outcomes.map((o, j) => (o.p > 0 && o.vals.length > 0 ? j : -1)).filter((j) => j >= 0));
  const { src, keys } = build(
    setSlug, setName, products,
    v.slots.map((s, i) => ({ label: s.label, count: s.count, outcomes: counted[i].map((j) => ({ label: s.outcomes[j].label, p: s.outcomes[j].p, cards: s.outcomes[j].vals.map((c, n) => ({ id: String(n), name: "", cents: c })) })) })),
  );
  return { src, keys, counted };
}

/** The page's view with a visitor's own odds and packs in it. Ours, untouched, when they changed nothing. */
export function withEdits(v: BoxView, s: ReturnType<typeof viewSource>, e: Edits | null): BoxView {
  if (!e?.odds && !e?.packs?.[v.kind]) return v;
  const a = applied(s.src, e);
  const packs = a.products.find((p) => p.key === v.kind)?.packs ?? v.packs;
  const was = copies(s.src.slots);
  const now = copies(a.slots);
  let at = 0;
  const slots = v.slots.map((slot, i) => {
    const picks = a.slots[at]?.picks ?? [];
    at += slot.count;
    const outcomes = [...slot.outcomes];
    s.counted[i].forEach((j, n) => (outcomes[j] = { ...outcomes[j], p: picks.find((p) => p.pool === s.keys[i][n])?.w ?? 0 }));
    return { ...slot, outcomes };
  });
  const hits = v.hits.map((h) => ({ ...h, perBox: packs * slots.reduce((t, x) => t + x.count * x.outcomes.reduce((u, o) => u + (o.label === h.label ? o.p : 0), 0), 0) }));
  // A pull's chance follows its rarity's: copies in a box are Poisson (model.ts cardChances).
  const pulls = v.pulls.map((p) => {
    let per = 0;
    let own = 0;
    for (const [i, slot] of v.slots.entries())
      s.counted[i].forEach((j, n) => {
        const o = slot.outcomes[j];
        if (!o.vals.includes(p.v)) return;
        const each = (slot.count * o.p) / o.vals.length;
        const k = s.keys[i][n];
        per += each;
        own += each * (was[k] > 0 ? now[k] / was[k] : 1);
      });
    return per ? { ...p, inBox: 1 - Math.pow(1 - p.inBox, ((own / per) * packs) / v.packs) } : p;
  });
  return { ...v, packs, slots, hits, pulls };
}
