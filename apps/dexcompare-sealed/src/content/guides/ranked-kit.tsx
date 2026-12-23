// The pieces the two ranked guides share (ranked.ts has the rules, 2026-12-23): the picks, the ranking, the first five one by one, the
// boxes far from their own typical price, how the list is made, and the questions. Each guide adds its own words around them.
//
// No JSX runs when this module loads (kit.tsx): everything here is a function.
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { chaseUsd } from "@/lib/chase-cards";
import { money, pctOf, plural } from "@/lib/format";
import { thumb } from "@/lib/images";
import { packsFor } from "@/lib/packs";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import { usMsrpForCard } from "@/lib/rrp";
import type { GuideData } from "./data";
import { andList } from "./facts";
import { Checklist, LiveBlock, MsrpNote, NextLinks, productHref, Prose, setHref, StackTable, typeHref, whereText, type GuideSection } from "./kit";
import { dearest, MIN_STORES, offTypical, sellerOf, TOLD, TOP, type RankedKind, type RankedPick, type RankedPlan, type RankedRow } from "./ranked";

export const LINK = "font-semibold text-brand hover:underline";

export const WORDS: Record<RankedKind, { one: string; many: string; col: string; type: "booster-box" | "etb" }> = {
  box: { one: "booster box", many: "booster boxes", col: "Booster box", type: "booster-box" },
  etb: { one: "Elite Trainer Box", many: "Elite Trainer Boxes", col: "Elite Trainer Box", type: "etb" },
};

/** What every piece reads: the country, the page's data and today's plan. */
export interface Ctx {
  r: RegionInfo;
  data: GuideData;
  plan: RankedPlan;
}

const m = (r: RegionInfo, cents: number) => money(cents, r.market);
const each = (r: RegionInfo, x: RankedRow) => m(r, Math.round(x.each));

/** "$149.99 at Black Vault Gaming", or TCGplayer's price when it is the lowest, with the cheapest store's beside it. */
export function priceAt({ r, data }: Ctx, x: RankedRow): string {
  const { store, tcgplayer } = sellerOf(x, data, r.market);
  const lowest = `${m(r, x.cents)}${tcgplayer ? " on TCGplayer" : store ? ` at ${store.name}` : ""}`;
  return tcgplayer && store ? `${lowest}, ${m(r, store.cents)} at ${store.name}` : lowest;
}

/** "The first 5 on today’s list cost $149.99 to $184.99 in the US." */
export function firstCost({ r }: Ctx, cents: readonly number[]): string {
  const [low, high] = [Math.min(...cents), Math.max(...cents)];
  if (cents.length === 1) return `The one on today’s list costs ${m(r, low)} in ${r.inName}.`;
  return `The first ${cents.length} on today’s list cost ${m(r, low)}${high > low ? ` to ${m(r, high)}` : " each"} in ${r.inName}.`;
}

function Photo({ p, className }: { p: RankedRow["p"]; className: string }) {
  const img = thumb(p.imageUrl, 200);
  if (!img) return null;
  return (
    <span aria-hidden="true" className={`plate relative shrink-0 ${className}`}>
      <img src={img} alt={p.name} width={192} height={192} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1 mix-blend-multiply" />
    </span>
  );
}

// ─── The picks ─────────────────────────────────────────────────────────────────

const PICK_TITLE: Record<RankedPick["key"], string> = {
  best: "Best overall",
  next: "Runner-up",
  newest: "Newest set",
  noBox: "From a set with no booster box",
  chase: "For a big chase card",
  older: "From an older series",
  under: "Furthest under its typical price",
  center: "Pokémon Center version",
  preorder: "Next set, on pre-order",
};

/** This far over its own typical price, a pick says so: nobody should pay it without knowing the box has been cheaper. */
const DEARER_PCT = 10;

/** Why a box is picked, and whether it has been cheaper this month. */
function why(ctx: Ctx, pick: RankedPick): string {
  const { key, x } = pick;
  const typical = ctx.data.typical?.[x.p.slug];
  const over = key === "preorder" ? null : pctOf(x.cents, typical);
  return `${reason(ctx, pick)}${typical && over != null && over >= DEARER_PCT ? ` It has been cheaper lately: its 30-day typical price here is ${m(ctx.r, typical)}.` : ""}`;
}

/** The number or the date that puts a box among the picks, in a sentence or two. */
function reason(ctx: Ctx, { key, x }: RankedPick): string {
  const { r, data, plan } = ctx;
  const w = WORDS[plan.kind];
  const [first, second] = plan.ranking;
  const out = formatRelease(x.set.releaseDate);
  const card = dearest(data, x.set, 1)[0];
  const worth = card ? `Its dearest card, ${card.name}, goes for ${chaseUsd(card.cents)} on TCGplayer.` : "";
  switch (key) {
    case "best": {
      const tie = second && Math.round(second.each) === Math.round(x.each) && second.p.inStockStores < x.p.inStockStores ? ` ${second.set.name} costs the same per pack, but fewer stores have it.` : "";
      const newest = plan.ranking.every((y) => y.set.releaseDate <= x.set.releaseDate) ? ` It is also the newest set here, out since ${out}.` : "";
      return `The lowest price per pack of the ${plan.ranking.length} ${w.many} that ${plan.need} or more ${r.adjective} stores have in stock.${tie}${newest}`;
    }
    case "next":
      return Math.round(first.each) === Math.round(x.each)
        ? `The same price per pack as ${first.set.name}, in stock at ${plural(x.p.inStockStores, "store")}.`
        : `${each(r, x)} a pack against ${each(r, first)} for ${first.set.name}, in stock at ${plural(x.p.inStockStores, "store")}.`;
    case "newest":
      return `The newest set you can buy in ${plan.kind === "etb" ? "an" : "a"} ${w.one} here, out since ${out}.`;
    case "noBox":
      return `${x.set.name} was never sold in a booster box. Of the sets like that, this one costs least per pack today. ${worth}`.trim();
    case "chase":
      return `${worth} A box promises no card, so if that one is all you want, buy it on its own.`;
    case "older":
      return `The lowest price per pack from before the ${newestSeries(plan)} series. The set came out on ${out}.`;
    case "under": {
      const typical = data.typical?.[x.p.slug] ?? 0;
      return `${Math.abs(pctOf(x.cents, typical) ?? 0)}% under its own 30-day typical price here, ${m(r, typical)}.`;
    }
    case "center": {
      const usual = packsFor("etb", x.set.code);
      return `Pokémon Center’s own version: ${x.packs} packs${usual && usual < x.packs ? ` instead of ${usual}` : ""}, and a stamped promo card.`;
    }
    case "preorder":
      return `Out ${out}. ${plural(x.p.inStockStores, `${r.adjective} store`)} ${x.p.inStockStores === 1 ? "is" : "are"} taking orders today.`;
  }
}

const newestSeries = (plan: RankedPlan): string => [...plan.ranking].sort((a, b) => b.set.releaseDate.localeCompare(a.set.releaseDate))[0]?.set.series ?? "";

function PickList({ ctx }: { ctx: Ctx }) {
  const { r, plan } = ctx;
  return (
    <ol role="list" className="-my-4 divide-y divide-line sm:-my-5">
      {plan.picks.map((k) => (
        <li key={k.key} data-pick={k.key} className="flex gap-4 py-5 sm:gap-5 sm:py-6">
          <Photo p={k.x.p} className="h-20 w-20 sm:h-28 sm:w-28" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-muted">{PICK_TITLE[k.key]}</p>
            <h3 className="font-display text-lg font-bold leading-snug text-ink sm:text-xl">
              <Link href={productHref(r, k.x.p)} prefetch={false} className="hover:text-brand hover:underline">
                {k.x.p.name}
              </Link>
            </h3>
            <p className="tabular mt-1 text-[15px] font-semibold leading-6 text-ink">
              {priceAt(ctx, k.x)} <span className="whitespace-nowrap font-normal text-muted">({each(r, k.x)} a pack)</span>
            </p>
            <p className="mt-1 text-[15px] leading-6 text-muted">{why(ctx, k)}</p>
            <Link href={productHref(r, k.x.p)} prefetch={false} className={`mt-1 inline-flex min-h-11 items-center text-[15px] ${LINK}`}>
              {k.x.p.inStockStores > 1 ? `Compare ${plural(k.x.p.inStockStores, "store")}` : "See the store’s price"}
            </Link>
          </div>
        </li>
      ))}
    </ol>
  );
}

// ─── The tables ────────────────────────────────────────────────────────────────

/** A row's header: its place, its photo, its name and what is in it. */
function RowTh({ r, x, place, sub }: { r: RegionInfo; x: RankedRow; place?: number; sub: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      {place != null && <span className="tabular w-5 shrink-0 text-right text-[15px] font-semibold text-muted">{place}</span>}
      <Photo p={x.p} className="h-12 w-12" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <Link href={productHref(r, x.p)} prefetch={false} className="font-semibold text-ink hover:text-brand hover:underline">
          {x.p.name}
        </Link>
        <span className="text-xs text-muted">{sub}</span>
      </span>
    </span>
  );
}

export function RankTable({ r, rows, caption, kind, places = true }: { r: RegionInfo; rows: readonly RankedRow[]; caption: string; kind: RankedKind; places?: boolean }) {
  const w = WORDS[kind];
  return (
    <StackTable
      caption={caption}
      head={[w.col, "Price", "Per pack", "In stock at"]}
      rows={rows.map((x, i) => ({
        key: x.p.slug,
        type: w.type,
        th: (
          <RowTh
            r={r}
            x={x}
            place={places ? i + 1 : undefined}
            sub={
              <>
                {kind === "etb" && `${x.packs} packs · `}
                <Link href={setHref(r, x.set)} prefetch={false} className="hover:text-brand hover:underline">
                  {x.set.name}
                </Link>
                , {formatRelease(x.set.releaseDate)}
              </>
            }
          />
        ),
        cells: [
          <span key="p" className="font-semibold">
            {m(r, x.cents)}
          </span>,
          <span key="e">{each(r, x)}</span>,
          <span key="w" className="text-muted">
            {whereText(x.p)}
          </span>,
        ],
      }))}
    />
  );
}

function OffTable({ ctx }: { ctx: Ctx }) {
  const { r, data, plan } = ctx;
  const w = WORDS[plan.kind];
  return (
    <StackTable
      caption={`${w.col}es priced away from their 30-day typical price in ${r.inName} today`}
      head={[w.col, "Today", "30-day typical", "Difference"]}
      rows={offTypical(plan, data).map((o) => ({
        key: o.x.p.slug,
        type: w.type,
        th: <RowTh r={r} x={o.x} sub={`In stock at ${plural(o.x.p.inStockStores, "store")}`} />,
        cells: [
          <span key="p" className="font-semibold">
            {m(r, o.x.cents)}
          </span>,
          <span key="t">{m(r, o.typical)}</span>,
          <span key="d" className={o.pct < 0 ? "font-semibold text-open" : ""}>
            {Math.abs(o.pct)}% {o.pct < 0 ? "under" : "over"}
          </span>,
        ],
      }))}
    />
  );
}

// ─── One by one ────────────────────────────────────────────────────────────────

/** One of the first five in full sentences: where it is cheapest, how that compares, when the set came out and its dearest cards. */
function told(ctx: Ctx, x: RankedRow): string[] {
  const { r, data } = ctx;
  // A shop whose own name ends in a full stop ("Geek & Co.") ends the sentence with it.
  const lines = [`${priceAt(ctx, x).replace(/\.$/, "")}. That is ${each(r, x)} for each of its ${x.packs} packs, and ${plural(x.p.inStockStores, `${r.adjective} store`)} ${x.p.inStockStores === 1 ? "has" : "have"} it in stock.`];
  const typical = data.typical?.[x.p.slug];
  const off = pctOf(x.cents, typical);
  if (typical && off != null) lines.push(`Its 30-day typical price here is ${m(r, typical)}${off ? `, so today is ${Math.abs(off)}% ${off < 0 ? "under" : "over"} it` : ""}.`);
  const msrp = usMsrpForCard(r.market, x.p.productType, x.set.code);
  const over = pctOf(x.cents, msrp);
  if (msrp && over != null) lines.push(over === 0 ? `Its MSRP is ${m(r, msrp)}, the same as today.` : `Its MSRP is ${m(r, msrp)}: today is ${Math.abs(over)}% ${over < 0 ? "under" : "over"} it.`);
  const cards = dearest(data, x.set, 2);
  lines.push(`The set came out on ${formatRelease(x.set.releaseDate)}.${cards.length ? ` Its dearest ${cards.length > 1 ? "cards are" : "card is"} ${andList(cards.map((c) => `${c.name} (${chaseUsd(c.cents)})`))} on TCGplayer.` : ""}`);
  return lines;
}

// ─── The sections ──────────────────────────────────────────────────────────────

/** What the page is, before the first heading: the rule in two sentences, so the picks start on a phone's second screen. */
export function rule({ r, plan }: Ctx, lead: string): string {
  return `${lead} Only ${WORDS[plan.kind].many} that ${plan.need} or more ${r.adjective} stores have in stock count, and nobody can pay for a place.`;
}

const none = ({ r, plan }: Ctx): ReactNode => (
  <Prose>
    <p>
      Fewer than {plan.need} {r.adjective} stores have any one {WORDS[plan.kind].one} in stock right now, so there is nothing to rank fairly today.{" "}
      <Link href={typeHref(r, WORDS[plan.kind].type)} prefetch={false}>
        Every {WORDS[plan.kind].one} we follow
      </Link>{" "}
      is on its own page, sold out ones too.
    </p>
  </Prose>
);

/** The picks and the ranking: the two sections both guides open with. */
export function topSections(ctx: Ctx): GuideSection[] {
  const { r, data, plan } = ctx;
  const w = WORDS[plan.kind];
  const top = plan.ranking.slice(0, TOP);
  return [
    { id: "picks", title: "Our picks today", live: plan.picks.length > 0, body: plan.picks.length ? <LiveBlock r={r} checked={data.checked}><PickList ctx={ctx} /></LiveBlock> : none(ctx) },
    ...(top.length
      ? [
          {
            id: "ranking",
            title: `The ${top.length > 1 ? `${top.length} best ${w.many}` : `best ${w.one}`}, by price per pack`,
            live: true,
            body: (
              <>
                <LiveBlock
                  r={r}
                  checked={data.checked}
                  footer={
                    <Link href={typeHref(r, w.type)} prefetch={false} className={LINK}>
                      All {w.many} in {r.inName}
                    </Link>
                  }
                >
                  <RankTable r={r} rows={top} kind={plan.kind} caption={`The best Pokémon ${w.many} to buy in ${r.inName} today, by price per pack`} />
                </LiveBlock>
                {plan.ranking.length > top.length && (
                  <Prose>
                    <p>
                      {plan.ranking.length - top.length} more {plan.ranking.length - top.length === 1 ? `${w.one} is` : `${w.many} are`} in stock at {plan.need} or more {r.adjective} stores today, the dearest {plan.kind === "box" ? "box" : "one"} being{" "}
                      {plan.ranking[plan.ranking.length - 1].p.name} at {each(r, plan.ranking[plan.ranking.length - 1])} a pack.
                    </p>
                  </Prose>
                )}
              </>
            ),
          },
          {
            id: "one-by-one",
            title: `The top ${top.length >= TOLD ? "five" : top.length}, one by one`,
            body: (
              <>
                <Prose>
                  {plan.ranking.slice(0, TOLD).map((x, i) => (
                    <Fragment key={x.p.slug}>
                      <h3>
                        {i + 1}. {x.p.name}
                      </h3>
                      <p>{told(ctx, x).join(" ")}</p>
                    </Fragment>
                  ))}
                </Prose>
                {r.market === "US" && <MsrpNote />}
              </>
            ),
          },
        ]
      : []),
  ];
}

/** The boxes that cost clearly less or more than they have for the last month, or nothing on a day without two of them. */
export function typicalSection(ctx: Ctx): GuideSection[] {
  const { r, data, plan } = ctx;
  if (offTypical(plan, data).length < 2) return [];
  return [
    {
      id: "typical",
      title: "Cheaper or dearer than their typical price today",
      live: true,
      body: (
        <>
          <Prose>
            <p>
              The 30-day typical price is the middle one of a box&rsquo;s cheapest in-stock prices here on each of the last 30 days. These ranked {WORDS[plan.kind].many} are at least 5% away from
              theirs today.
            </p>
          </Prose>
          <LiveBlock r={r} checked={data.checked}>
            <OffTable ctx={ctx} />
          </LiveBlock>
        </>
      ),
    },
  ];
}

export function howSection({ r, plan }: Ctx): GuideSection {
  return {
    id: "how-we-rank",
    title: "How we rank, and what we leave out",
    body: (
      <>
        <Checklist
          items={[
            <>
              <strong className="font-semibold text-ink">Price per pack decides.</strong> The lowest in-stock price{r.market === "US" ? ", at a store or on TCGplayer," : ""} divided by the packs inside. A tie goes to the one more stores have.
            </>,
            <>
              <strong className="font-semibold text-ink">Several stores must have it.</strong>{" "}
              {plan.need === MIN_STORES
                ? `${plan.need} or more ${r.adjective} stores with it in stock today.`
                : `Three or more ${r.adjective} stores with it in stock today. In countries with more stores we ask for five.`}
            </>,
            <>
              <strong className="font-semibold text-ink">One odd listing can&rsquo;t win.</strong> A price more than a third below what the middle store asks is left out: it is more often a wrong listing than a bargain.
            </>,
            <>
              <strong className="font-semibold text-ink">Released sets only.</strong> Pre-orders are never ranked against boxes you can have this week. The cheapest one is shown apart.
            </>,
            <>
              <strong className="font-semibold text-ink">Factory-sealed and in English.</strong> Opened or damaged boxes, other languages and stores&rsquo; own bundles are left out.
            </>,
            <>
              <strong className="font-semibold text-ink">Prices before shipping.</strong> Each one is the seller&rsquo;s own listed price in {r.currency}.
            </>,
            <>
              <strong className="font-semibold text-ink">Redone at every check.</strong> The order is worked out again each time we read the stores&rsquo; prices.
            </>,
          ]}
        />
        <NextLinks
          links={[
            { href: `/${r.region}/tools/value-checker`, label: "Check a price you’ve seen", icon: "search" },
            { href: `/${r.region}/cheapest-packs`, label: "Cheapest packs of every set", icon: "tag" },
            { href: `/${r.region}/stores`, label: `The stores we check in ${r.inName}`, icon: "store" },
          ]}
        />
      </>
    ),
  };
}

export function questionsSection(items: { q: string; a: ReactNode }[]): GuideSection {
  return {
    id: "questions",
    title: "Questions buyers ask",
    body: (
      <Prose>
        {items.map((x) => (
          <Fragment key={x.q}>
            <h3>{x.q}</h3>
            <p>{x.a}</p>
          </Fragment>
        ))}
      </Prose>
    ),
  };
}
