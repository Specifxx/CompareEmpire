"use client";

// Box worth: the interactive part of /<region>/box-value/<set> (DECISIONS.md 2026-12-27; the model is MTG Compare's).
//
// Everything is worked out from the counted pull rates and TCGplayer's US$ market prices that the server sent (lib/box-ev): the
// average, 2,000 simulated boxes (seeded, so the server's HTML and the browser agree and nothing moves on load), what a box holds and
// the best pulls. The reader's controls (box or bundle; which cards count; the price they were offered) only re-run the sums. No
// prompt. "Edit values" (components/rip, 2026-12-31) lets them type their own pull rates, packs, price and cut-off: kept in their
// browser only, per set, and shared with the pack opener under the answer. Ours stay the defaults, one press away.
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { OpenPacks } from "@/components/box-worth/OpenPacks";
import { EditValues } from "@/components/rip/EditValues";
import { change, edited, type Edits } from "@/components/rip/kit";
import { useEdits } from "@/components/rip/use-edits";
import { cardImage } from "@/lib/card-prices";
import { boxEv, histogram, quantile, shareAtLeast, simulate } from "@/lib/box-ev/model";
import { DEX_ODDS_SOURCE, viewSource, withEdits } from "@/lib/box-ev/rip";
import { asBooster, boxOdds, KIND_LABEL, KIND_WORD, perBoxText, typedPrice, type BoxView } from "@/lib/box-ev/shared";
import type { BoxKind } from "@/lib/box-ev/types";

export interface BoxWorthProps {
  setSlug: string;
  /** The set page, for a box no store has. */
  setHref: string;
  setName: string;
  boxes: BoxView[];
  /** Per kind: the cheapest in-stock US price the verdict opens on, and the reader's own market's when that isn't the US (never converted). */
  prices: Partial<Record<BoxKind, { us: { cents: number; href: string; stores: number } | null; local: { text: string; href: string; place: string } | null }>>;
  /** Said under the number when the count behind it is small. */
  smallCount: string | null;
}

const FLOORS = [
  { cents: 0, label: "Every card" },
  { cents: 100, label: "$1+" },
  { cents: 200, label: "$2+" },
  { cents: 500, label: "$5+" },
] as const;
const DEFAULT_FLOOR = 100;
const SIM_BOXES = 2000;
const SEED = 20261227;
const BINS = 28;

const usd = (cents: number, whole = false): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: whole ? 0 : 2, minimumFractionDigits: whole ? 0 : 2 }).format(cents / 100);
const pctText = (x: number): string => (x > 0 && x < 0.005 ? "under 1%" : `${Math.round(x * 100)}%`);
const many = (kind: BoxKind): string => (kind === "box" ? "boxes" : "bundles");

/** A row of mutually exclusive choices, the WAI-ARIA radio group pattern (arrow keys move and choose). */
function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.value === value);
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % options.length : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + options.length) % options.length : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].value);
    (e.currentTarget.querySelectorAll("button")[next] as HTMLButtonElement | undefined)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="inline-flex max-w-full rounded-full border border-line bg-raised p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`min-h-9 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none max-[359.98px]:px-2 max-[359.98px]:text-xs sm:px-4 ${on ? "bg-ink text-surface shadow-card" : "text-muted hover:text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** The simulated boxes as a histogram, the box price as a line through it. Pure SVG: crisp at any width, themed by currentColor. */
function Distribution({ sorted, price, ev, kind }: { sorted: number[]; price: number | null; ev: number; kind: BoxKind }) {
  const bins = useMemo(() => histogram(sorted, BINS), [sorted]);
  if (!bins.length) return null;
  const max = Math.max(...bins.map((b) => b.n), 1);
  const lo = bins[0].from;
  const hi = bins[bins.length - 1].to;
  const W = 600;
  const H = 150;
  const x = (v: number) => Math.min(W, Math.max(0, ((v - lo) / (hi - lo)) * W));
  const bw = W / bins.length;
  const priceX = price != null && price >= lo && price <= hi ? x(price) : null;
  const ticks = [quantile(sorted, 0.1), quantile(sorted, 0.5), quantile(sorted, 0.9)];
  return (
    <figure className="mt-2">
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="block h-auto w-full overflow-visible" role="img" aria-label={`What ${SIM_BOXES.toLocaleString("en-US")} simulated ${many(kind)} were worth: from about ${usd(ticks[0], true)} (1 in 10 is worth less) to about ${usd(ticks[2], true)} (1 in 10 is worth more), most often around ${usd(ticks[1], true)}.${price != null ? ` The ${KIND_WORD[kind]} costs ${usd(price, true)}.` : ""}`}>
        {bins.map((b, i) => {
          const h = Math.max(1.5, (b.n / max) * H);
          const above = price != null && b.from >= price;
          return <rect key={i} x={i * bw + 1} y={H - h} width={Math.max(1, bw - 2)} height={h} rx={2} className={above ? "fill-open" : "fill-faint"} opacity={above ? 0.9 : 0.6} />;
        })}
        <line x1={x(ev)} x2={x(ev)} y1={0} y2={H} className="stroke-ink" strokeWidth={1.5} strokeDasharray="2 3" />
        {priceX != null && (
          <>
            <line x1={priceX} x2={priceX} y1={-4} y2={H} className="stroke-ink" strokeWidth={2.5} />
            <text x={priceX} y={-8} textAnchor={priceX > W - 90 ? "end" : priceX < 90 ? "start" : "middle"} className="fill-ink text-[13px] font-semibold">
              {usd(price!, true)} price
            </text>
          </>
        )}
        <line x1={0} x2={W} y1={H + 0.5} y2={H + 0.5} className="stroke-line" />
        {ticks.map((t, i) => (
          <text key={i} x={x(t)} y={H + 17} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"} className="fill-muted text-[12px]">
            {usd(t, true)}
          </text>
        ))}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-faint/60" /> Worth less than the price
        </span>
        {price != null && (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-open/85" /> Worth more
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0 w-3 border-t-2 border-dotted border-ink" /> Average
        </span>
        <span>Ticks: 1 in 10 lower · typical · 1 in 10 higher</span>
      </figcaption>
    </figure>
  );
}

export function BoxWorth({ setSlug, setHref, setName, boxes, prices, smallCount }: BoxWorthProps) {
  const id = useId();
  const kinds = boxes.map((b) => b.kind);
  const [kind, setKind] = useState<BoxKind>(kinds[0]);
  // A product page links its own kind: "#bundle" opens on the bundle (the page is one cached copy, so the choice rides in the hash).
  useEffect(() => {
    const [k, open] = window.location.hash.slice(1).split("-") as [BoxKind, string | undefined];
    if (kinds.includes(k)) setKind(k);
    // "#box-open": straight to the pack opener.
    if (open) document.getElementById("open")?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ours = boxes.find((b) => b.kind === kind) ?? boxes[0];
  const store = prices[kind]?.us ?? null;
  const products = useMemo(() => boxes.map((b) => ({ kind: b.kind, packs: b.packs, price: prices[b.kind]?.us?.cents ?? null })), [boxes, prices]);
  const base = useMemo(() => viewSource(setSlug, setName, ours, products), [setSlug, setName, ours, products]);
  const [edits, save] = useEdits(base.src);
  const mine = edited(edits);
  const floor = edits?.floor ?? DEFAULT_FLOOR;
  const sell = edits?.sell ?? 1;
  const view = useMemo(() => withEdits(ours, base, edits), [ours, base, edits]);
  const booster = useMemo(() => asBooster(view), [view]);
  const ev = useMemo(() => boxEv(booster, floor) * sell, [booster, floor, sell]);
  const evAll = useMemo(() => boxEv(booster, 0) * sell, [booster, sell]);
  const sim = useMemo(() => simulate(booster, SIM_BOXES, SEED, floor).map((v) => v * sell), [booster, floor, sell]);
  const setFloor = (f: number) => {
    const n: Edits = { ...edits, floor: f };
    if (f === DEFAULT_FLOOR) delete n.floor;
    save(edited(n) ? n : null);
  };
  // The price box: what is being typed stays as typed; what it reads to is this visitor's own price, here and in the sheet.
  const [draft, setDraft] = useState<string | null>(null);
  const own = edits?.price?.[kind] ?? null;
  const typed = draft ?? (own != null ? (own / 100).toFixed(2) : "");
  const setTyped = (t: string) => {
    setDraft(t);
    save(change(edits, "price", kind, typedPrice(t)));
  };
  const local = prices[kind]?.local ?? null;
  const price = own ?? store?.cents ?? null;
  const beat = price != null ? shareAtLeast(sim, price) : null;
  const diff = price != null ? ev - price : null;
  const good = diff != null && diff >= 0;
  const word = KIND_WORD[kind];
  const floorLabel = floor ? `cards worth ${usd(floor, true)} or more` : "every card";

  return (
    <div className="mt-6">
      {kinds.length > 1 && (
        <Segmented
          label="Box or bundle"
          value={kind}
          options={kinds.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
          onChange={(k) => {
            setKind(k);
            setDraft(null);
            try {
              history.replaceState(null, "", `#${k}`);
            } catch {
              /* a sandboxed frame: the choice still shows */
            }
          }}
        />
      )}

      <section aria-labelledby={`${id}-verdict`} className="card mt-5 p-5 sm:p-8">
        <h2 id={`${id}-verdict`} className="text-sm font-semibold text-muted">
          An average {setName} {KIND_LABEL[kind]}, opened
        </h2>
        <div className="mt-2 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="tabular font-display text-5xl font-bold tracking-tight text-ink sm:text-6xl">{usd(ev, true)}</span>
              {diff != null && (
                <span className={`tabular inline-flex items-center rounded-full px-2.5 py-1 text-sm font-bold ${good ? "bg-open-soft text-open" : "bg-raised text-ink"}`}>
                  {usd(Math.abs(diff), true)} {good ? "more" : "less"} than {own != null ? "your price" : "it costs"}
                </span>
              )}
            </div>
            <p className="mt-3 max-w-prose text-[15px] leading-6 text-muted">
              {price != null ? (
                <>
                  The cards come to <strong className="text-ink">{pctText(ev / price)}</strong> of the price, counting {floorLabel}, before selling fees.{" "}
                  {good ? "Selling them all takes time." : "Open it for the fun of it; buy the single if you want one card."}
                </>
              ) : (
                <>Counting {floorLabel}. No US store has the {word} in stock right now: type the price you were offered.</>
              )}
            </p>
            {smallCount && <p className="mt-2 max-w-prose text-sm text-muted">{smallCount}</p>}
            <div className="rip mt-5 flex flex-wrap items-center gap-3">
              <EditValues src={base.src} product={kind} edits={edits} onChange={save} money={(c) => usd(c)} sign="$" source={DEX_ODDS_SOURCE} onOpen={() => track("pack_open", { k: "edit" })} />
              <span className="text-xs text-muted">{mine ? "Every number here uses your values." : "Set your own pull odds, packs and price."}</span>
            </div>
            <div className="mt-5">
              <div aria-hidden="true" className="mb-2 text-xs font-semibold text-muted">
                Count cards worth
              </div>
              <Segmented label="Count cards worth" value={floor} options={FLOORS.map((f) => ({ value: f.cents, label: f.label }))} onChange={setFloor} />
              {floor > 0 && <p className="mt-2 text-xs text-muted">Every card counted: {usd(evAll, true)}. Bulk rarely sells for its market price, so it&rsquo;s left out at first.</p>}
            </div>
          </div>

          <div className="self-start">
            <label className="block rounded-xl border border-line bg-raised p-4">
              <span className="text-xs font-semibold text-muted">Your {word} price (US$)</span>
              <span className="mt-1 flex items-center gap-1 text-2xl font-bold text-ink">
                <span aria-hidden="true">$</span>
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onBlur={() => setDraft(null)}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={store ? (store.cents / 100).toFixed(2) : "0.00"}
                  className="tabular min-h-11 w-full min-w-0 bg-transparent font-bold outline-none placeholder:text-ink"
                />
              </span>
              <span className="mt-1 block text-xs text-muted">{store ? "Opens on the cheapest US price in stock. Type another to check a deal." : "Type a price to check it."}</span>
            </label>
            {store && (
              <Link href={store.href} prefetch={false} className="btn-primary mt-3 flex min-h-11 w-full items-center justify-center">
                {store.stores > 1 ? `Compare ${store.stores} stores` : "See the price"}
              </Link>
            )}
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line p-4">
                <dt className="text-xs font-semibold text-muted">Beat the price</dt>
                <dd className="tabular mt-1 text-2xl font-bold text-ink">{beat != null ? pctText(beat) : "–"}</dd>
                <dd className="mt-1 text-xs text-muted">
                  of {SIM_BOXES.toLocaleString("en-US")} simulated {many(kind)}
                </dd>
              </div>
              <div className="rounded-xl border border-line p-4">
                <dt className="text-xs font-semibold text-muted">A typical {word}</dt>
                <dd className="tabular mt-1 text-2xl font-bold text-ink">{usd(quantile(sim, 0.5), true)}</dd>
                <dd className="mt-1 text-xs text-muted">half are worth less</dd>
              </div>
            </dl>
          </div>
        </div>
        {local && (
          <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
            In {local.place} the cheapest {word} is <strong className="tabular text-ink">{local.text}</strong>.{" "}
            <Link href={local.href} prefetch={false} className="font-semibold text-brand hover:underline">
              Compare stores
            </Link>
            . Card values here are TCGplayer&rsquo;s US$ prices, so the sums use the US price; we never convert currencies.
          </p>
        )}
      </section>

      <OpenPacks setSlug={setSlug} setName={setName} kind={kind} products={products} buyHref={(k) => prices[k]?.local?.href ?? prices[k]?.us?.href ?? setHref} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section aria-labelledby={`${id}-dist`} className="card min-w-0 p-5 sm:p-6">
          <h2 id={`${id}-dist`} className="text-xl font-bold">
            {SIM_BOXES.toLocaleString("en-US")} {many(kind)}, opened
          </h2>
          <p className="mt-1 text-sm text-muted">Each bar is how many landed at that value. One lucky card makes the average look better than most {many(kind)} are.</p>
          <div className="mt-6">
            <Distribution sorted={sim} price={price} ev={ev} kind={kind} />
          </div>
        </section>

        <section aria-labelledby={`${id}-hits`} className="card min-w-0 p-5 sm:p-6">
          <h2 id={`${id}-hits`} className="text-xl font-bold">
            What you pull
          </h2>
          <p className="mt-1 text-sm text-muted">
            On average, from {view.packs} packs, and what each kind of card is worth.
          </p>
          <table className="mt-4 w-full text-sm">
            <thead className="sr-only">
              <tr>
                <th scope="col">Rarity</th>
                <th scope="col">How many</th>
                <th scope="col">Average price</th>
              </tr>
            </thead>
            <tbody>
              {view.hits.map((h) => (
                <tr key={h.label} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2.5 pr-2 text-left font-semibold">
                    {h.label}
                  </th>
                  <td className="tabular py-2.5 pr-3 text-right text-muted">{perBoxText(h.perBox, kind)}</td>
                  <td className="tabular py-2.5 text-right font-semibold">{usd(h.mean)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {view.pulls.length > 0 && (
        <section aria-labelledby={`${id}-pulls`} className="mt-10">
          <h2 id={`${id}-pulls`} className="text-2xl font-bold">
            The cards that make a {word}
          </h2>
          <p className="mt-1 text-sm text-muted">The most valuable cards it can hold, and how often one turns up.</p>
          <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {view.pulls.map((p) => (
              <li key={p.id}>
                <Link href={p.href} prefetch={false} rel="nofollow" className="card flex h-full flex-col p-3 hover:border-brand">
                  <img src={cardImage(p.id)} alt={p.name} width={200} height={279} loading="lazy" decoding="async" className="aspect-[5/7] w-full rounded-lg bg-raised object-contain" />
                  <span className="mt-3 line-clamp-2 text-sm font-semibold leading-snug">{p.name}</span>
                  <span className="mt-0.5 text-xs text-muted">{boxOdds(p.inBox, kind)}</span>
                  <span className="tabular mt-auto pt-2 font-semibold">{usd(p.v)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
