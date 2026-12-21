// Guide: Will the 30th Celebration ETB triple by 2028? (owner, 2026-12-20: "insightful blog posts … some very unique ideas. Like, for
// example, our prediction, the Pokemon 30th edition is going to be worth 3 times the amount in 2 years, with a graphical analysis").
// A data-led analysis: where every Scarlet & Violet and Mega Evolution Elite Trainer Box stands against its US$49.99 shelf price
// today, set against its age, and what that says about the 30th Celebration ETB two years from now. The estimate is labelled as
// ours, its method is shown, and it never says buy, hold or sell (DECISIONS.md, 2026-12-20: analysis guides may carry a labelled
// estimate).
//
// THE NUMBERS. COHORT, ETB_WEEKS and ANCHORS are fixed, dated facts computed once on 2026-12-20 from data/public/products.json,
// product-stats.json and price-history.json (the cheapest in-stock US store price, excluding shipping; the history's
// change-points expanded to days and reduced to each week's median from 15 Oct 2026, the record's first day). COHORT keeps every
// English Scarlet & Violet and Mega Evolution ETB released by 19 Dec 2026 with a US price at two or more stores. Shelf prices are
// The Pokémon Company International's US list prices: ETB US$49.99 (rrp.ts), Celebrations ETB US$49.99, Evolutions ETB US$39.99
// (PokéBeach's launch report). They are a record of one day, not a live claim, so they never change; the live block is today's
// price in the visitor's region (data.ts, the 30th Celebration guides' read).
import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductCardData } from "@/lib/data";
import { cardOpen } from "@/lib/compact";
import { money } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { toolHref } from "../tools";
import { Decisions, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, ProductTh, Prose, setHref, setOf, StackTable, typeHref, whereText, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("will-30th-celebration-etb-triple")!;
const LINK = "font-semibold text-brand hover:underline";

/** The day the fixed numbers were read. */
export const AS_OF = "19 December 2026";
/** The US list price of a standard Elite Trainer Box in both series (rrp.ts), in cents. */
export const SHELF_CENTS = 4999;

export interface EtbPoint {
  set: string;
  code: string;
  release: string;
  /** Years from release to 19 Dec 2026. */
  age: number;
  /** Cheapest in-stock US store price on 19 Dec 2026, cents. */
  cents: number;
  /** US stores with it in stock that day. */
  stores: number;
  /** A special (mid-series) set rather than a main expansion. */
  special?: boolean;
}

/** Every Scarlet & Violet and Mega Evolution ETB with a US price at 2+ stores on 19 Dec 2026, oldest first (see the header). */
export const COHORT: readonly EtbPoint[] = [
  { set: "Scarlet & Violet", code: "sv1", release: "2023-03-31", age: 3.72, cents: 14499, stores: 9 },
  { set: "Paldea Evolved", code: "sv2", release: "2023-06-09", age: 3.53, cents: 19999, stores: 13 },
  { set: "Obsidian Flames", code: "sv3", release: "2023-08-11", age: 3.36, cents: 24759, stores: 23 },
  { set: "Scarlet & Violet 151", code: "sv3pt5", release: "2023-09-22", age: 3.24, cents: 43299, stores: 24, special: true },
  { set: "Paradox Rift", code: "sv4", release: "2023-11-03", age: 3.13, cents: 12700, stores: 12 },
  { set: "Paldean Fates", code: "sv4pt5", release: "2024-01-26", age: 2.9, cents: 41602, stores: 20, special: true },
  { set: "Temporal Forces", code: "sv5", release: "2024-03-22", age: 2.74, cents: 12875, stores: 14 },
  { set: "Twilight Masquerade", code: "sv6", release: "2024-05-24", age: 2.57, cents: 8999, stores: 37 },
  { set: "Shrouded Fable", code: "sv6pt5", release: "2024-08-02", age: 2.38, cents: 11000, stores: 13, special: true },
  { set: "Stellar Crown", code: "sv7", release: "2024-09-13", age: 2.26, cents: 13999, stores: 12 },
  { set: "Surging Sparks", code: "sv8", release: "2024-11-08", age: 2.11, cents: 11999, stores: 26 },
  { set: "Prismatic Evolutions", code: "sv8pt5", release: "2025-01-17", age: 1.92, cents: 11695, stores: 62, special: true },
  { set: "Journey Together", code: "sv9", release: "2025-03-28", age: 1.73, cents: 12499, stores: 19 },
  { set: "Destined Rivals", code: "sv10", release: "2025-05-30", age: 1.56, cents: 9995, stores: 61 },
  { set: "Black Bolt", code: "zsv10pt5", release: "2025-07-18", age: 1.42, cents: 14145, stores: 19, special: true },
  { set: "White Flare", code: "rsv10pt5", release: "2025-07-18", age: 1.42, cents: 13500, stores: 16, special: true },
  { set: "Mega Evolution", code: "me1", release: "2025-09-26", age: 1.23, cents: 10393, stores: 32 },
  { set: "Phantasmal Flames", code: "me2", release: "2025-11-14", age: 1.1, cents: 13243, stores: 27 },
  { set: "Ascended Heroes", code: "me2pt5", release: "2026-01-30", age: 0.88, cents: 11999, stores: 36, special: true },
  { set: "Perfect Order", code: "me3", release: "2026-03-27", age: 0.73, cents: 5293, stores: 62 },
  { set: "Chaos Rising", code: "me4", release: "2026-05-22", age: 0.58, cents: 6050, stores: 70 },
  { set: "Pitch Black", code: "me5", release: "2026-07-17", age: 0.42, cents: 5999, stores: 76 },
  { set: "Delta Reign", code: "me6", release: "2026-11-06", age: 0.12, cents: 5999, stores: 107 },
];

/** The 30th Celebration ETB on 19 Dec 2026. */
export const CEL30 = { set: "30th Celebration", code: "cel30", release: "2026-09-16", age: 0.26, cents: 9895, stores: 61 } as const;

/** The 30th Celebration ETB's weekly median US price (cheapest in-stock store) and the most US stores with it in stock that week. */
export const ETB_WEEKS: readonly { week: string; label: string; cents: number; stores: number }[] = [
  { week: "2026-10-15", label: "15 Oct", cents: 11999, stores: 16 },
  { week: "2026-10-22", label: "22 Oct", cents: 11975, stores: 51 },
  { week: "2026-10-29", label: "29 Oct", cents: 10801, stores: 60 },
  { week: "2026-11-05", label: "5 Nov", cents: 9999, stores: 69 },
  { week: "2026-11-12", label: "12 Nov", cents: 9995, stores: 79 },
  { week: "2026-11-19", label: "19 Nov", cents: 9499, stores: 80 },
  { week: "2026-11-26", label: "26 Nov", cents: 9499, stores: 73 },
  { week: "2026-12-03", label: "3 Dec", cents: 10499, stores: 64 },
  { week: "2026-12-10", label: "10 Dec", cents: 10499, stores: 67 },
  { week: "2026-12-17", label: "17 Dec", cents: 9895, stores: 68 },
];

/** Older anniversary and nostalgia ETBs, for the long view (19 Dec 2026, US). */
export const ANCHORS: readonly { set: string; code: string; release: string; age: number; shelf: number; cents: number; stores: number }[] = [
  { set: "Celebrations (25th anniversary)", code: "cel25", release: "2021-10-08", age: 5.2, shelf: 4999, cents: 26245, stores: 23 },
  { set: "Evolutions", code: "xy12", release: "2016-11-02", age: 10.1, shelf: 3999, cents: 74999, stores: 8 },
];

/** Our estimate for December 2028 (age about 2.26 years), as multiples of the shelf price: the 2-year-old ETBs' range and median. */
export const WINDOW = { from: 1.4, to: 2.6 } as const;
export const ESTIMATE_AGE = 2.26;
const mult = (cents: number, shelf = SHELF_CENTS) => cents / shelf;
const inWindow = COHORT.filter((p) => p.age >= WINDOW.from && p.age <= WINDOW.to);
const windowMults = inWindow.map((p) => mult(p.cents)).sort((a, b) => a - b);
const median = (xs: readonly number[]) => (xs.length % 2 ? xs[(xs.length - 1) / 2] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2);
export const ESTIMATE = {
  low: windowMults[0],
  base: median(windowMults),
  high: windowMults[windowMults.length - 1],
} as const;
/** An estimate in whole US dollars, as the guide prints it. */
export const dollars = (m: number) => `$${Math.round(m * (SHELF_CENTS / 100))}`;
const usd = (cents: number) => money(cents, "US");
const x = (m: number) => `${m.toFixed(1)}×`;
const aged = (lo: number, hi: number) => COHORT.filter((p) => p.age >= lo && p.age <= hi);
const tripled = COHORT.filter((p) => mult(p.cents) >= 3);

// ─── Charts: plain server-drawn SVG, no script. Each has a table beside it with the same numbers. ───────────────────────────────

function Figure({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) {
  return (
    <figure className="card my-6 overflow-hidden p-4 sm:p-5">
      <figcaption className="font-semibold leading-6">{title}</figcaption>
      <div className="mt-3">{children}</div>
      <p className="mt-3 text-xs leading-5 text-muted">{note}</p>
    </figure>
  );
}

const W = 480;

/** Every ETB's price as a multiple of its shelf price, against its age; the 30th Celebration now and our December 2028 range. */
export function AgeChart() {
  const H = 320;
  const P = { l: 34, r: 12, t: 14, b: 36 };
  const maxA = 4;
  const maxM = 9;
  const sx = (a: number) => P.l + ((W - P.l - P.r) * a) / maxA;
  const sy = (m: number) => P.t + (H - P.t - P.b) * (1 - m / maxM);
  const labelled: Record<string, { dx: number; dy: number; anchor?: "start" | "end" }> = {
    sv3pt5: { dx: -8, dy: 4, anchor: "end" },
    sv4pt5: { dx: -8, dy: 4, anchor: "end" },
    sv3: { dx: -8, dy: 4, anchor: "end" },
    sv2: { dx: -8, dy: 4, anchor: "end" },
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Elite Trainer Box price as a multiple of its US$49.99 shelf price, by age in years. The ETBs aged ${WINDOW.from} to ${WINDOW.to} years sit between ${x(ESTIMATE.low)} and ${x(ESTIMATE.high)}; only sets nearly three years old or older reach 3×. The 30th Celebration ETB is at ${x(mult(CEL30.cents))} after ${Math.round(CEL30.age * 12)} months.`}>
      <rect x={sx(WINDOW.from)} y={P.t} width={sx(WINDOW.to) - sx(WINDOW.from)} height={H - P.t - P.b} className="fill-brand/10" />
      <text x={(sx(WINDOW.from) + sx(WINDOW.to)) / 2} y={P.t + 14} textAnchor="middle" className="fill-brand text-[11px] font-semibold">
        two years old
      </text>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((m) => (
        <g key={m}>
          <line x1={P.l} x2={W - P.r} y1={sy(m)} y2={sy(m)} className={m === 3 ? "stroke-ink/50" : "stroke-line"} strokeDasharray={m === 3 ? "5 4" : undefined} />
          {m % 1 === 0 && (
            <text x={P.l - 6} y={sy(m) + 4} textAnchor="end" className="fill-muted text-[11px]">
              {m}×
            </text>
          )}
        </g>
      ))}
      <text x={P.l + 4} y={sy(3) - 5} className="fill-ink text-[11px] font-semibold">
        3× shelf price ($150)
      </text>
      {[0, 1, 2, 3, 4].map((a) => (
        <text key={a} x={sx(a)} y={H - P.b + 16} textAnchor="middle" className="fill-muted text-[11px]">
          {a === 0 ? "launch" : `${a} yr`}
        </text>
      ))}
      <text x={(P.l + W - P.r) / 2} y={H - 4} textAnchor="middle" className="fill-muted text-[11px]">
        Age of the set
      </text>
      {COHORT.map((p) => {
        const m = mult(p.cents);
        const l = labelled[p.code];
        return (
          <g key={p.code}>
            <circle cx={sx(p.age)} cy={sy(m)} r={4.5} className={p.special ? "fill-ink/70 stroke-surface" : "fill-muted/60 stroke-surface"} strokeWidth={1.5} />
            {l && (
              <text x={sx(p.age) + l.dx} y={sy(m) + l.dy} textAnchor={l.anchor ?? (l.dx === 0 ? "middle" : "start")} className="fill-ink text-[11px]">
                {p.set.replace("Scarlet & Violet 151", "151")} {x(m)}
              </text>
            )}
          </g>
        );
      })}
      {/* Our December 2028 range for the 30th Celebration ETB */}
      <line x1={sx(ESTIMATE_AGE)} x2={sx(ESTIMATE_AGE)} y1={sy(ESTIMATE.low)} y2={sy(ESTIMATE.high)} className="stroke-brand" strokeWidth={3} strokeLinecap="round" />
      <circle cx={sx(ESTIMATE_AGE)} cy={sy(ESTIMATE.base)} r={6} className="fill-surface stroke-brand" strokeWidth={3} />
      <line x1={sx(CEL30.age)} x2={sx(ESTIMATE_AGE)} y1={sy(mult(CEL30.cents))} y2={sy(ESTIMATE.base)} className="stroke-brand/60" strokeDasharray="3 4" />
      <circle cx={sx(CEL30.age)} cy={sy(mult(CEL30.cents))} r={6.5} className="fill-brand stroke-surface" strokeWidth={2} />
      <text x={sx(CEL30.age) - 6} y={sy(mult(CEL30.cents)) + 20} className="fill-brand text-[11px] font-semibold">
        30th Celebration today {x(mult(CEL30.cents))}
      </text>
      <text x={sx(ESTIMATE_AGE)} y={sy(ESTIMATE.low) + 20} textAnchor="middle" className="fill-brand text-[11px] font-semibold">
        Our Dec 2028 range
      </text>
    </svg>
  );
}

/** The 30th Celebration ETB's weekly median US price since 15 Oct 2026, against its shelf price. */
export function WeeksChart() {
  const H = 240;
  const P = { l: 40, r: 22, t: 22, b: 30 };
  const lo = 4000;
  const hi = 13000;
  const sx = (i: number) => P.l + ((W - P.l - P.r) * i) / (ETB_WEEKS.length - 1);
  const sy = (c: number) => P.t + (H - P.t - P.b) * (1 - (c - lo) / (hi - lo));
  const d = ETB_WEEKS.map((w, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(w.cents).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`30th Celebration Elite Trainer Box, weekly US price: ${usd(ETB_WEEKS[0].cents)} in the week of ${ETB_WEEKS[0].label}, ${usd(ETB_WEEKS.at(-1)!.cents)} in the week of ${ETB_WEEKS.at(-1)!.label}; shelf price $49.99.`}>
      {[4000, 6000, 8000, 10000, 12000].map((c) => (
        <g key={c}>
          <line x1={P.l} x2={W - P.r} y1={sy(c)} y2={sy(c)} className="stroke-line" />
          <text x={P.l - 6} y={sy(c) + 4} textAnchor="end" className="fill-muted text-[11px]">
            ${c / 100}
          </text>
        </g>
      ))}
      <line x1={P.l} x2={W - P.r} y1={sy(SHELF_CENTS)} y2={sy(SHELF_CENTS)} className="stroke-ink/50" strokeDasharray="5 4" />
      <text x={W - P.r} y={sy(SHELF_CENTS) - 5} textAnchor="end" className="fill-ink text-[11px] font-semibold">
        Shelf price $49.99
      </text>
      <path d={d} fill="none" className="stroke-brand" strokeWidth={2.5} strokeLinejoin="round" />
      {ETB_WEEKS.map((w, i) => (
        <g key={w.week}>
          <circle cx={sx(i)} cy={sy(w.cents)} r={3.5} className="fill-brand stroke-surface" strokeWidth={1.5} />
          {(i === 0 || i === ETB_WEEKS.length - 1 || i === 5 || i === 7) && (
            <text x={sx(i)} y={sy(w.cents) - 9} textAnchor="middle" className="fill-ink text-[11px] font-semibold">
              ${Math.round(w.cents / 100)}
            </text>
          )}
          {i % 3 === 0 || i === ETB_WEEKS.length - 1 ? (
            <text x={sx(i)} y={H - P.b + 16} textAnchor={i === ETB_WEEKS.length - 1 ? "end" : i === 0 ? "start" : "middle"} className="fill-muted text-[11px]">
              {w.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}

/** Today's price, our three cases and the two "triple" lines, on one dollar axis. */
export function RangeChart() {
  const rows: { label: string; cents: number; strong?: boolean; target?: boolean }[] = [
    { label: "Today (19 Dec 2026)", cents: CEL30.cents },
    { label: "Low case, Dec 2028", cents: Math.round(ESTIMATE.low * SHELF_CENTS) },
    { label: "Our estimate, Dec 2028", cents: Math.round(ESTIMATE.base * SHELF_CENTS), strong: true },
    { label: "High case, Dec 2028", cents: Math.round(ESTIMATE.high * SHELF_CENTS) },
    { label: "3× the shelf price", cents: 3 * SHELF_CENTS, target: true },
    { label: "3× today’s price", cents: 3 * CEL30.cents, target: true },
  ];
  const rowH = 34;
  const H = rows.length * rowH + 8;
  const L = 168;
  const R = 52;
  const max = 30000;
  const sx = (c: number) => L + ((W - L - R) * c) / max;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Our estimate for the 30th Celebration ETB in December 2028: ${dollars(ESTIMATE.base)}, in a range of ${dollars(ESTIMATE.low)} to ${dollars(ESTIMATE.high)}, against ${usd(CEL30.cents)} today, $150 for three times the shelf price and ${usd(3 * CEL30.cents)} for three times today's price.`}>
      {rows.map((row, i) => {
        const y = 4 + i * rowH;
        return (
          <g key={row.label}>
            <text x={L - 8} y={y + rowH / 2 + 4} textAnchor="end" className={row.strong ? "fill-ink text-[12px] font-semibold" : "fill-muted text-[12px]"}>
              {row.label}
            </text>
            <rect
              x={L}
              y={y + 8}
              width={Math.max(2, sx(row.cents) - L)}
              height={rowH - 16}
              rx={4}
              className={row.strong ? "fill-brand" : row.target ? "fill-none stroke-ink/50" : "fill-muted/40"}
              strokeDasharray={row.target ? "4 3" : undefined}
            />
            <text x={sx(row.cents) + 6} y={y + rowH / 2 + 4} className={row.strong ? "fill-brand text-[12px] font-semibold" : "fill-ink text-[12px]"}>
              ${Math.round(row.cents / 100)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── The live block: what the 30th Celebration's main products cost in the visitor's region today ──────────────────────────────

const NOT_RETAIL = /international|japanese|\bcase\b|set of two|\bduo\b|black friday|\(\d+\)\s-\s/i;
const LIVE_LINES: readonly { key: string; label: string; match: (p: ProductCardData) => boolean }[] = [
  { key: "etb", label: "Elite Trainer Box", match: (p) => p.productType === "Elite Trainer Box" },
  { key: "pc-etb", label: "Pokémon Center ETB", match: (p) => p.productType === "Pokémon Center Elite Trainer Box" },
  { key: "bundle", label: "Booster bundle", match: (p) => p.productType === "Booster Bundle" },
  { key: "upc", label: "Ultra-Premium Collection", match: (p) => p.productType === "Ultra-Premium Collection" },
];

/** Each line's cheapest open English retail listing of the set today. */
export function liveRows(products: readonly ProductCardData[]): { key: string; label: string; p: ProductCardData }[] {
  const open = products.filter((p) => cardOpen(p) && p.setCode === CEL30.code && p.lowestPriceCents != null && !NOT_RETAIL.test(p.name));
  return LIVE_LINES.flatMap((l) => {
    const p = open.filter(l.match).sort((a, b) => (a.lowestPriceCents ?? 0) - (b.lowestPriceCents ?? 0))[0];
    return p ? [{ key: l.key, label: l.label, p }] : [];
  });
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const us = r.market === "US";
  const rows = liveRows(data.bySet[CEL30.code] ?? []);
  const etbToday = rows.find((x) => x.key === "etb")?.p ?? null;
  const set = (code: string, name?: string) => {
    const s = setOf(code);
    if (!s) return <>{name ?? code}</>;
    return !data.listedSets || data.listedSets.includes(code) ? (
      <Link href={setHref(r, s)} prefetch={false}>
        {name ?? s.name}
      </Link>
    ) : (
      <>{name ?? s.name}</>
    );
  };
  const cel = mult(CEL30.cents);
  const early = ETB_WEEKS[0];
  const peakStores = Math.max(...ETB_WEEKS.map((w) => w.stores));
  const fall = Math.round((100 * (early.cents - CEL30.cents)) / early.cents);
  const toBase = Math.round((100 * (ESTIMATE.base * SHELF_CENTS - CEL30.cents)) / CEL30.cents);
  const old = aged(2.6, 3.8);
  const oldTripled = old.filter((p) => mult(p.cents) >= 3);
  const specials = COHORT.filter((p) => p.special && p.age >= 1.9);
  const breakouts = COHORT.filter((p) => mult(p.cents) >= 8);
  const prism = COHORT.find((p) => p.code === "sv8pt5")!;
  const [cel25, evo] = ANCHORS;

  return {
    intro: (
      <Lede>
        Collectors keep asking whether the 30th Celebration Elite Trainer Box will be worth three times as much in two years. We lined up every Scarlet & Violet and Mega
        Evolution ETB in our own price records ({COHORT.length} of them), put each one’s price today against its age, and asked where the 30th Celebration sits on that
        curve. <strong>Our estimate: about {dollars(ESTIMATE.base)} by December 2028</strong>, in a range of {dollars(ESTIMATE.low)} to {dollars(ESTIMATE.high)}. That is
        roughly {x(ESTIMATE.base)} its $49.99 shelf price, but only about {toBase}% above the {usd(CEL30.cents)} it costs today. Tripling the shelf price is possible; on
        the record so far, it takes most sets closer to three years.
      </Lede>
    ),
    sections: [
      {
        id: "our-estimate",
        title: `Our estimate: about ${dollars(ESTIMATE.base)} by December 2028`,
        body: (
          <>
            <Figure
              title="30th Celebration ETB: today, our December 2028 estimate, and what “triple” would take (US dollars)"
              note={<>Our estimate, not a promise. Method below: the price of every ETB that was about two years old on {AS_OF}, as a multiple of its shelf price, applied to the 30th Celebration’s $49.99.</>}
            >
              <RangeChart />
            </Figure>
            <Decisions
              rows={[
                {
                  when: `Our estimate: ${dollars(ESTIMATE.base)}`,
                  then: (
                    <>
                      The middle of the nine ETBs that are {WINDOW.from} to {WINDOW.to} years old today: {x(ESTIMATE.base)} the shelf price. If the 30th Celebration ages
                      like a typical recent set, this is where it lands.
                    </>
                  ),
                },
                {
                  when: `Low case: ${dollars(ESTIMATE.low)}`,
                  then: <>The weakest two-year-old ETB in our record ({x(ESTIMATE.low)}). Below today’s price: a lot of 30th Celebration stock is still on shelves.</>,
                },
                {
                  when: `High case: ${dollars(ESTIMATE.high)}`,
                  then: <>The strongest two-year-old ETB ({x(ESTIMATE.high)}). Still short of $150, three times the shelf price.</>,
                },
                {
                  when: "The breakout: $150 and up",
                  then: (
                    <>
                      Only {tripled.length} of {COHORT.length} ETBs are at 3× or more today, and every one of them is between {Math.min(...tripled.map((p) => p.age)).toFixed(1)}{" "}
                      and {Math.max(...tripled.map((p) => p.age)).toFixed(1)} years old. For the 30th Celebration to get there by December 2028 it would have to beat every
                      two-year-old ETB we track, the way {set("sv3pt5", "151")} and {set("sv4pt5", "Paldean Fates")} eventually did.
                    </>
                  ),
                },
              ]}
            />
            <Prose>
              <p>
                So the honest headline is two answers in one. <strong>Against the shelf price, a little over double is our central case</strong>, and triple is the top of
                the range. <strong>Against what you would pay today, it is closer to a 20% rise</strong>, because the box already costs about twice its shelf price three
                months after release. Three times today’s price, {usd(3 * CEL30.cents)}, is something only the two biggest breakouts of the era have done, and they took
                about three years.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "what-the-etbs-say",
        title: `What ${COHORT.length} Elite Trainer Boxes say about age and price`,
        body: (
          <>
            <Prose>
              <p>
                Every dot below is one ETB, priced at the cheapest US store with it in stock on {AS_OF} and divided by its $49.99 shelf price. Across the page is how
                old its set is. Darker dots are special sets (the mid-series releases like 151 and Paldean Fates), lighter ones main expansions.
              </p>
            </Prose>
            <Figure title="Elite Trainer Box price as a multiple of its shelf price, by age (US, 19 December 2026)" note={<>Source: DexCompare’s daily record of US store prices, excluding shipping. Each store’s own listed price; not sold prices. ETBs in stock at two or more stores.</>}>
              <AgeChart />
            </Figure>
            <Prose>
              <p>Three things stand out.</p>
              <ol>
                <li>
                  <strong>The first year is flat.</strong> ETBs under a year old sit between {x(mult(5293))} and {x(mult(11999))}, most of them near the shelf price, while
                  stores still have plenty. The 30th Celebration at {x(cel)} after three months is already well above that pack: anniversary demand showed up early.
                </li>
                <li>
                  <strong>Two years buys about 2 to 3×, not more.</strong> The nine ETBs aged {WINDOW.from} to {WINDOW.to} years sit in a tight band from {x(ESTIMATE.low)}{" "}
                  ({set("sv6", "Twilight Masquerade")}) to {x(ESTIMATE.high)} ({set("zsv10pt5", "Black Bolt")}), with a middle of {x(ESTIMATE.base)}. None is at 3×.
                </li>
                <li>
                  <strong>Year three is where sets split.</strong> Of the {old.length} ETBs between 2.6 and 3.8 years old, {oldTripled.length} are at 3× or more (
                  {oldTripled.map((p) => `${p.set.replace("Scarlet & Violet 151", "151")} ${x(mult(p.cents))}`).join(", ")}) and the rest are near 2.5×. Two of them,{" "}
                  {breakouts.map((p) => p.set.replace("Scarlet & Violet 151", "151")).join(" and ")}, are above 8×.
                </li>
              </ol>
            </Prose>
            <details className="card my-6 overflow-hidden p-4 sm:p-5">
              <summary className="cursor-pointer font-semibold">The {COHORT.length} ETBs behind the chart</summary>
              <div className="mt-3">
                <StackTable
                  caption="Every Scarlet & Violet and Mega Evolution Elite Trainer Box: release, age, cheapest US price on 19 December 2026 and multiple of the $49.99 shelf price"
                  head={["Set", "Released", "Price (US)", "× shelf"]}
                  rows={[...COHORT].reverse().map((p) => ({
                    key: p.code,
                    th: <span className="font-semibold">{set(p.code, p.set)}</span>,
                    cells: [
                      <span key="r">{p.release.slice(0, 7)}</span>,
                      <span key="p">
                        {usd(p.cents)} <span className="block text-xs text-muted">{p.stores} stores</span>
                      </span>,
                      <span key="m" className="font-semibold">
                        {x(mult(p.cents))}
                      </span>,
                    ],
                  }))}
                />
              </div>
            </details>
          </>
        ),
      },
      {
        id: "first-three-months",
        title: "The 30th Celebration’s first three months",
        body: (
          <>
            <Prose>
              <p>
                Our record of the 30th Celebration ETB starts on 15 October 2026, a month after release. Back then only {early.stores} US stores had it in stock and the
                cheapest price stood at {usd(early.cents)}. Then the reprint waves landed: by mid-November up to {peakStores} stores had it, and the price settled between about $95
                and $105.
              </p>
            </Prose>
            <Figure title="30th Celebration ETB, weekly US price (cheapest in-stock store, weekly median)" note={<>Source: DexCompare’s daily US price record from 15 October to 19 December 2026. Weekly medians, so one-day oddities (a single $50 listing on 12 November) do not set the line.</>}>
              <WeeksChart />
            </Figure>
            <Prose>
              <p>
                That is a {fall}% fall from the first weeks, while more than four times as many stores stocked it. The important part is what did not happen: it never came
                near the $49.99 shelf price, even at Black Friday, with {ETB_WEEKS.at(-1)!.stores} stores selling it. Plenty of supply and still about double the shelf price
                is a strong sign of real demand. It is also why we do not expect a quick jump: with that much stock about, the next leg up needs the shelves to empty first.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "what-would-make-it-triple",
        title: "What would make it triple, and what to watch",
        body: (
          <>
            <Prose>
              <p>
                The two breakouts, {set("sv3pt5", "Scarlet & Violet 151")} and {set("sv4pt5", "Paldean Fates")}, have something in common with the 30th Celebration: they are
                special sets, built around nostalgia and favourite Pokémon rather than a new mechanic. That is the case for the high end. The case against is{" "}
                {set("sv8pt5", "Prismatic Evolutions")}, the most talked-about special set of 2025, which was printed again and again: today its ETB is at{" "}
                {x(mult(prism.cents))} with {prism.stores} US stores holding stock. Of the {specials.length} special sets in our record that are almost two years old or older,{" "}
                {specials.filter((p) => mult(p.cents) >= 3).length} broke out and {specials.filter((p) => mult(p.cents) < 3).length} did not.
              </p>
              <p>
                The long view points the same way, only slower. The {set("cel25", "Celebrations")} ETB, the 25th anniversary’s, costs {usd(cel25.cents)} today:{" "}
                {x(mult(cel25.cents, cel25.shelf))} its $49.99 shelf price after {cel25.age} years. The {set("xy12", "Evolutions")} ETB, the 2016 nostalgia set, is at{" "}
                {usd(evo.cents)}, {Math.round(mult(evo.cents, evo.shelf))}× its $39.99 shelf price after a decade. Anniversary and nostalgia sets do tend to grow; the
                question is only how fast.
              </p>
              <p>Three signals would tell you the 30th Celebration is heading for the high case early:</p>
              <ul>
                <li>
                  <strong>The store count falls.</strong> Today {CEL30.stores} US stores have the ETB in stock. 151 and Paldean Fates are down to{" "}
                  {COHORT.find((p) => p.code === "sv3pt5")!.stores} and {COHORT.find((p) => p.code === "sv4pt5")!.stores}. Every product page shows how many stores have it.
                </li>
                <li>
                  <strong>No more print runs.</strong> The Pokémon Company decides supply. A reprint announcement would push our estimate towards the low case; months
                  without one push it up.
                </li>
                <li>
                  <strong>The price stops dipping at sales.</strong> If the next big sale passes and the cheapest price barely moves, sellers no longer need to discount it.
                </li>
              </ul>
            </Prose>
            <Note>
              Our estimate assumes the 30th Celebration ages like the sets before it. Print runs are not published, so a big reprint or a very short one could move it
              outside the range. We will revisit these numbers every few months.
            </Note>
          </>
        ),
      },
      {
        id: "prices-today",
        title: "What the 30th Celebration costs today",
        live: true,
        body: (
          <>
            <Prose>
              <p>
                {us
                  ? "Our estimate is built on US prices. Here is where the main 30th Celebration products stand right now, cheapest in-stock store first."
                  : `Our estimate is built on US prices in US dollars. Here is what the main 30th Celebration products cost in ${r.inName} right now, cheapest in-stock store first.`}
              </p>
            </Prose>
            <LiveBlock
              r={r}
              checked={data.checked}
              footer={
                <Link href={setHref(r, setOf(CEL30.code)!)} prefetch={false} className={LINK}>
                  Every 30th Celebration product →
                </Link>
              }
            >
              {rows.length ? (
                <StackTable
                  caption={`The cheapest 30th Celebration Elite Trainer Box, Pokémon Center ETB, booster bundle and Ultra-Premium Collection in ${r.inName} today`}
                  head={["Product", "Price", "Stores"]}
                  rows={rows.map(({ key, label, p }) => ({
                    key,
                    th: <ProductTh r={r} label={label} p={p} />,
                    cells: [
                      <span key="p" className="font-semibold">
                        {money(p.lowestPriceCents, r.market)}
                      </span>,
                      <span key="s">{whereText(p)}</span>,
                    ],
                  }))}
                />
              ) : (
                <p className="text-sm text-muted">No 30th Celebration ETB, bundle or premium collection is in stock at the stores we compare in {r.inName} right now.</p>
              )}
            </LiveBlock>
            <Prose>
              {us && etbToday ? (
                <p>
                  Today’s cheapest ETB is <strong>{money(etbToday.lowestPriceCents, r.market)}</strong>, {x(mult(etbToday.lowestPriceCents ?? 0))} the shelf price. Our
                  December 2028 estimate of {dollars(ESTIMATE.base)} would be {etbToday.lowestPriceCents && etbToday.lowestPriceCents < ESTIMATE.base * SHELF_CENTS ? "above" : "at or below"} it.
                  Set a price alert on the product page and we will email you if a store we compare goes under the price you name.
                </p>
              ) : (
                <p>
                  Prices here are each store’s own, in {r.currency}, excluding shipping. Set a price alert on any product page and we will email you if a store we compare
                  goes under the price you name.
                </p>
              )}
            </Prose>
          </>
        ),
      },
      {
        id: "how-we-worked-it-out",
        title: "How we worked it out, and what it can’t tell you",
        body: (
          <>
            <Prose>
              <p>
                DexCompare reads the prices of every sealed Pokémon product at the stores we compare every day. For this piece we took each Scarlet & Violet and Mega
                Evolution Elite Trainer Box with a US price at two or more stores on {AS_OF}, divided the cheapest in-stock price by the $49.99 US shelf price, and plotted
                it against the set’s age. The estimate applies the multiples of the ETBs that were {WINDOW.from} to {WINDOW.to} years old that day to the 30th Celebration
                at about {ESTIMATE_AGE} years old, in December 2028.
              </p>
              <p>What it cannot tell you, plainly:</p>
              <ul>
                <li>These are the prices stores ask, not what boxes sold for, and they leave out shipping.</li>
                <li>It compares different sets on one day, not one set over years. Older sets were bought in a different market.</li>
                <li>Print runs are never published, so supply is the biggest unknown.</li>
                <li>Prices in dollars two years from now are not adjusted for inflation.</li>
              </ul>
              <p>
                Want to price a box you already own? The <Link href={toolHref(r.region, "value-checker")}>value checker</Link> shows what stores ask for it today. For the
                rest of the set, our <Link href={guideHref(r, "30th-celebration-price-per-pack")}>30th Celebration price per pack guide</Link> ranks every product by what
                each pack costs, the <Link href={guideHref(r, "30th-celebration-chase-cards")}>chase cards guide</Link> covers the cards people open it for, and the{" "}
                <Link href={guideHref(r, "30th-celebration-ultra-premium-collection-day-vs-night")}>Day vs Night guide</Link> compares the two Ultra-Premium Collections.
              </p>
            </Prose>
            <NextLinks
              links={[
                { href: typeHref(r, "etb"), label: `Elite Trainer Boxes in ${r.inName}`, icon: "arrow-right" },
                { href: setHref(r, setOf(CEL30.code)!), label: "30th Celebration prices", icon: "arrow-right" },
              ]}
            />
          </>
        ),
      },
      {
        id: "who-wrote-this",
        title: "Who wrote this",
        body: (
          <Prose>
            <p>
              Written by Bill and George, the two people who run DexCompare. We are collectors, not financial advisers: the estimate on this page is our reading of our own
              price records, labelled as an estimate, and nothing in it is advice to buy, keep or sell anything. Every price figure comes from our daily records of store
              prices; the shelf prices are The Pokémon Company’s US list prices.
            </p>
          </Prose>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "30th Celebration Elite Trainer Box", label: "30th Celebration ETBs" },
        links: [
          { href: guideHref(r, "30th-celebration-price-per-pack"), label: "30th Celebration per pack" },
          { href: guideHref(r, "pokemon-center-etb-vs-elite-trainer-box"), label: "Pokémon Center ETB vs ETB" },
        ],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
