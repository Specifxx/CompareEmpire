// The pieces every guide is built from, so the guides read and behave as one series: sections with anchored H2s (the table of
// contents is built from them), live blocks that say when the prices were checked, tables that stack on a phone, the one eBay
// strip, and the closing "Where to buy" with the US TCGplayer link. Server components (Ago and EbayStrip are client islands).
//
// Running text sits in .prose-dex blocks (<Prose>); the tables, cards and the strip sit between them, never inside: .prose-dex
// styles every descendant <a>, <p> and <ul>, which would underline a card's link and put bullets on a row of chips.
//
// No JSX runs when this module loads (the tests set globalThis.React after their imports): everything here is a function.
import { guidePhotoUrls } from "./photos";
import { AmazonLink } from "@/components/AmazonLink";
import { AMAZON_ASSOCIATE_STATEMENT, amazonFor, amazonHref, amazonUrl } from "@/lib/amazon";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { GuideAd } from "@/components/GuideAd";
import { Ago } from "@/components/Ago";
import { EbayStrip } from "@/components/EbayStrip";
import { Icon } from "@/components/Icon";
import { OutboundLink } from "@/components/OutboundLink";
import { ProductRail } from "@/components/ProductRail";
import { ADSENSE_CLIENT, ADSENSE_GUIDE_SLOT } from "@/lib/adsense";
import { AFFILIATE_NOTE_SHORT, REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerSearchUrl } from "@/lib/affiliate";
import type { Part } from "@/lib/answer-lines";
import type { ProductCardData } from "@/lib/data";
import { dayMonthYear, money, plural, timeAgo } from "@/lib/format";
import { packsForLabel, perPackCents } from "@/lib/packs";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import { thumb, thumbSet } from "@/lib/images";
import type { LaunchGalleryProps } from "@/components/launch-gallery/LaunchGallery";
import { RRP_NOTE } from "@/lib/rrp";
import { TYPE_BY_KEY, TYPE_BY_LABEL, TYPE_BY_SLUG, type TypeKey } from "@/lib/sealed-title";
import { SET_BY_CODE, type PokemonSet } from "@/lib/sets";
import type { GuideData } from "./data";
import { latestGuides, nearGuides, type Guide } from "./index";

// ─── The shape of a guide module ───────────────────────────────────────────────

/** One H2 of a guide: its anchor, its heading (also the table of contents' entry) and what follows it. */
export interface GuideSection {
  id: string;
  title: string;
  /** A block of the region's live prices. The guide's one eBay strip goes after the first. */
  live?: boolean;
  body: ReactNode;
}

export interface GuideOutline {
  /** Today's answer as the first line under the page's heading (lib/answer-lines.ts), for a guide whose answer is a price. */
  answer?: readonly Part[];
  /** The list the guide ranks, best first: the page's ItemList. */
  ranking?: readonly ProductCardData[];
  /**
   * The answer in a sentence or two. The guide page draws it straight under its h1, before the byline and the contents: an assistant's
   * index keeps about 200 characters from there. So its first sentence holds the price (or the fact) and the day (OnDay), in few words.
   */
  intro: ReactNode;
  sections: GuideSection[];
  /** A card gallery the guide is about, drawn by the page the full width under the heading (flowing-fists-card-gallery). */
  gallery?: LaunchGalleryProps & { label: string; note: ReactNode };
  /** The "In this guide" tiles, when the guide picks them itself (a comparison: each side's headline products, side by side). */
  products?: ProductCardData[];
}

export interface BodyProps {
  r: RegionInfo;
  data: GuideData;
}

/** A guide module (src/content/guides/<slug>.tsx). */
export interface GuideModule {
  outline: (r: RegionInfo, data: GuideData) => GuideOutline;
  Body: (props: BodyProps) => ReactNode;
}

/** Where the strip goes: after the first live section, or after the first section when a guide has none. */
export function stripIndex(sections: readonly GuideSection[]): number {
  return Math.max(0, sections.findIndex((s) => s.live));
}

/**
 * Where the guide's AdSense unit goes (only when lib/adsense.ts has a guide slot): after the section two past the eBay strip, so the
 * two units are at least two sections apart, and never after the closing "Where to buy". -1: the guide is too short for one.
 */
export function adsenseIndex(sections: readonly GuideSection[]): number {
  const i = stripIndex(sections) + 2;
  return i < sections.length - 1 ? i : -1;
}

/**
 * The article's body: each section under its anchored H2, with the guide's one eBay strip after the first live block. The guide page has
 * drawn the intro under its h1 already; a guide with a live answer there (`answer`) keeps its intro here.
 */
export function GuideBody({ guide, r, outline, data }: { guide: Guide; r: RegionInfo; outline: GuideOutline; data?: GuideData }) {
  const at = stripIndex(outline.sections);
  const adAt = ADSENSE_CLIENT && ADSENSE_GUIDE_SLOT ? adsenseIndex(outline.sections) : -1;
  return (
    <>
      {outline.answer?.length ? <div className="mt-8">{outline.intro}</div> : null}
      <GuideProducts r={r} data={data} products={outline.products} />
      {outline.sections.map((s, i) => (
        <Fragment key={s.id}>
          <section aria-labelledby={s.id} className="mt-12 sm:mt-14">
            <h2 id={s.id} className="sub-h2 mb-4 scroll-mt-24 text-ink">
              {s.title}
            </h2>
            {s.body}
          </section>
          {i === at && <GuideStrip guide={guide} r={r} />}
          {i === adAt && <GuideAd client={ADSENSE_CLIENT!} slot={ADSENSE_GUIDE_SLOT!} />}
        </Fragment>
      ))}
    </>
  );
}

// ─── Text ──────────────────────────────────────────────────────────────────────

/** Running text, in the site's prose style. */
export function Prose({ children }: { children: ReactNode }) {
  return <div className="prose-dex [&_strong]:font-semibold [&_strong]:text-ink">{children}</div>;
}

/** The opening answer: a little larger than the prose under it. */
export function Lede({ children }: { children: ReactNode }) {
  return <p className="text-pretty text-[17px] leading-7 text-ink/85 sm:text-xl sm:leading-9 [&_strong]:font-semibold [&_strong]:text-ink">{children}</p>;
}

/** A quiet aside: an info icon and a sentence or two. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="note my-6 flex gap-3 p-4 text-[15px] leading-6 text-muted">
      <Icon name="info" size={18} className="mt-0.5 shrink-0 text-faint" />
      <div className="min-w-0 [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_strong]:text-ink">{children}</div>
    </div>
  );
}

/** The MSRP disclosure, wherever an MSRP is printed (rrp.ts RRP_NOTE). */
export function MsrpNote() {
  return <p className="mt-3 text-xs leading-5 text-muted">{RRP_NOTE}</p>;
}

/** The attribution every pack count carries. */
export const PACK_SOURCE = "Pack counts from the publisher’s product listings, as recorded in our data.";

// ─── Links ─────────────────────────────────────────────────────────────────────

export const typeHref = (r: RegionInfo, type: TypeKey) => `/${r.region}/type/${TYPE_BY_KEY.get(type)!.slug}`;
export const setHref = (r: RegionInfo, s: Pick<PokemonSet, "slug">) => `/${r.region}/sets/${s.slug}`;
export const productHref = (r: RegionInfo, p: Pick<ProductCardData, "slug">) => `/${r.region}/p/${p.slug}`;
export const guideHref = (r: RegionInfo, slug: string) => `/${r.region}/guides/${slug}`;

/**
 * A set as a chip: its name and release year, linking to its page. `listed` (GuideData.listedSets): only those sets link; a set with
 * nothing listed in the region has no page there (a 404), so its chip names it without a link.
 */
export function SetChips({ r, sets, listed }: { r: RegionInfo; sets: readonly PokemonSet[]; listed?: readonly string[] }) {
  return (
    <ul role="list" className="my-5 flex flex-wrap gap-2">
      {sets.map((s) => {
        const label = (
          <>
            {s.name} <span className="text-xs font-normal text-faint">{s.releaseDate.slice(0, 4)}</span>
          </>
        );
        return (
          <li key={s.code}>
            {!listed || listed.includes(s.code) ? (
              <Link href={setHref(r, s)} prefetch={false} className="chip min-h-10">
                {label}
              </Link>
            ) : (
              <span className="chip min-h-10">{label}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A row of internal links as quiet buttons: the next step after a section. */
export function NextLinks({ links }: { links: { href: string; label: string; icon?: "tag" | "store" | "calendar" | "arrow-right" | "search" }[] }) {
  return (
    <ul role="list" className="my-5 flex flex-wrap gap-2">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} prefetch={false} className="btn-ghost min-h-11 px-4">
            {l.icon && <Icon name={l.icon} size={16} className="text-muted" />}
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ─── Live blocks ───────────────────────────────────────────────────────────────

/** "Prices checked 2 hours ago": the server's value, corrected in the browser (cached pages render once per import). */
export function Checked({ iso }: { iso: string | null }) {
  if (!iso) return null;
  return (
    <>
      Prices checked <Ago iso={iso} initial={timeAgo(iso)} />
      {/* AEO (2026-12-13): the absolute day in the server HTML, so an answer engine can quote it. */}
      {dayMonthYear(iso) && <> · <span data-checked-date="">{dayMonthYear(iso)}</span></>}
    </>
  );
}

/** The day the prices were checked, inside an opening sentence: " on 23 Dec 2026", or " today" when none is known. */
export function OnDay({ iso }: { iso: string | null }) {
  const day = iso ? dayMonthYear(iso) : "";
  if (!day) return <> today</>;
  return (
    <>
      {" "}
      on <span data-checked-date="">{day}</span>
    </>
  );
}

/** The same, for a sentence built as text: "on 23 Dec 2026", or "today". */
export function onDay(iso: string | null): string {
  const day = iso ? dayMonthYear(iso) : "";
  return day ? `on ${day}` : "today";
}

/** A block of the region's live prices: what it is, when the prices were checked, the content, and where to go next. */
export function LiveBlock({ r, checked, title, children, footer }: { r: RegionInfo; checked: string | null; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="card my-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-raised px-4 py-2.5 sm:px-5">
        <span className="eyebrow flex items-center gap-2">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-open" />
          Today in {r.inName}
        </span>
        {checked && (
          <span className="text-xs text-muted">
            <Checked iso={checked} />
          </span>
        )}
      </div>
      <div className="px-4 py-4 sm:px-5">
        {title && <div className="mb-3">{title}</div>}
        {children}
      </div>
      {footer && <div className="border-t border-line px-4 py-3 text-sm sm:px-5">{footer}</div>}
    </div>
  );
}

/** A set's heading inside a live block: its name (linked) and when it came out, or comes out. */
export function SetTitle({ r, set, today, extra }: { r: RegionInfo; set: PokemonSet; today: string; extra?: ReactNode }) {
  const out = set.releaseDate <= today;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
      <h3 className="font-display text-lg font-bold leading-snug">
        <Link href={setHref(r, set)} prefetch={false} className="hover:text-brand hover:underline">
          {set.name}
        </Link>
      </h3>
      <span className="text-xs text-muted">
        {out ? "Released" : "Releases"} <time dateTime={set.releaseDate}>{formatRelease(set.releaseDate)}</time>
        {extra}
      </span>
    </div>
  );
}

/** One set's part of a live block that covers several: a rule between sets, its heading, then its table. */
export function SetGroup({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-5 first:border-0 first:pt-0 [&+&]:mt-6">
      <div className="mb-2">{title}</div>
      {children}
    </div>
  );
}

/** "Cheapest per pack": the badge on the row a buyer is looking for. */
export function CheapestBadge({ children = "Cheapest per pack" }: { children?: ReactNode }) {
  return <span className="whitespace-nowrap rounded-full border border-open/40 bg-surface px-2 py-0.5 text-[11px] font-bold text-open">{children}</span>;
}

/** Where a product can be bought right now: "12 stores", "4 stores + TCGplayer" (US), or "TCGplayer" alone. */
export function whereText(p: ProductCardData): string {
  if (p.inStockStores > 0) return `${plural(p.inStockStores, "store")}${p.marketplaceOpen ? " + TCGplayer" : ""}`;
  return p.marketplaceOpen ? "TCGplayer" : "—";
}

/** A product's packs (packs.ts, read from its type, set and name) and its price per pack, or nulls when the product line fixes no count. */
export function perPackOf(p: ProductCardData): { packs: number | null; perPack: number | null } {
  const packs = packsForLabel(p.productType, p.setCode, p.name);
  return { packs, perPack: perPackCents(p.lowestPriceCents, packs) };
}

const COLS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" };
const SPAN: Record<number, string> = { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4" };

export interface StackRow {
  key: string;
  /** The row's header cell: what the row is (a product type, a product). */
  th: ReactNode;
  cells: ReactNode[];
  highlight?: boolean;
  /** For the tests and the sweep: the product type key the row is about. */
  type?: string;
  /** In a compact table, on a phone: the value goes under the row's header instead of beside it (a list of counts, say). */
  wide?: boolean;
}

/**
 * A table that stays a table from sm up and stacks on a phone: each row becomes a block, its header cell on top and each value
 * under a small label (the column's heading, shown only there). No horizontal scrolling at 320 px. A `compact` table (one value
 * column) keeps its value beside the header on a phone, with no label, or under it for a `wide` row.
 */
export function StackTable({ caption, head, rows, align = "right", compact = false }: { caption: string; head: string[]; rows: StackRow[]; align?: "right" | "left"; compact?: boolean }) {
  const n = head.length - 1;
  const num = align === "right" ? "sm:text-right" : "";
  return (
    <table className="block w-full text-sm sm:table">
      <caption className="sr-only">{caption}</caption>
      <thead className="hidden sm:table-header-group">
        <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-faint">
          {head.map((h, i) => (
            <th key={h} scope="col" className={`whitespace-nowrap pb-2 font-semibold ${i ? `pl-3 ${num}` : `pr-3 ${compact ? "sm:w-1/2" : ""}`}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block sm:table-row-group">
        {rows.map((row) => {
          const inline = compact && !row.wide;
          const grid = compact ? "grid-cols-[minmax(0,1fr)_auto]" : COLS[n] ?? "grid-cols-3";
          const span = compact ? (row.wide ? "col-span-2" : "col-span-1") : SPAN[n] ?? "col-span-3";
          return (
            <tr
              key={row.key}
              data-type={row.type}
              className={`grid ${grid} items-start gap-x-3 gap-y-2 border-b border-line px-2 py-3 last:border-0 sm:table-row sm:px-0 ${row.highlight ? "rounded-lg bg-raised sm:rounded-none" : ""}`}
            >
              <th scope="row" className={`${span} text-left align-top font-normal sm:py-3 sm:pl-2 sm:pr-3`}>
                {row.th}
              </th>
              {row.cells.map((c, i) => (
                <td
                  key={i}
                  className={`tabular min-w-0 align-top sm:py-3 sm:pl-3 ${num} ${i === row.cells.length - 1 ? "sm:pr-2" : ""} ${inline ? `text-right ${align === "left" ? "sm:text-left" : ""}` : ""} ${compact && row.wide ? "col-span-2" : ""}`}
                >
                  {!compact && <span className="block text-[11px] uppercase tracking-wide text-faint sm:hidden">{head[i + 1]}</span>}
                  {c}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** One row of a live price table: the cheapest open product of a type, or why there is none. */
export interface PriceLine {
  /** The type's label ("Elite Trainer Box"). */
  label: string;
  p: ProductCardData | null;
  /** Said instead of a price: "Sold without a booster box", "None in stock right now". */
  missing?: string;
}

/** The cheapest per-pack price among the lines that have one, or null. */
export function cheapestPerPack(lines: readonly PriceLine[]): number | null {
  const all = lines.map((l) => (l.p ? perPackOf(l.p).perPack : null)).filter((x): x is number => x != null);
  return all.length ? Math.min(...all) : null;
}

/** A row's header cell: the type, then the product's own name as the link to its page. */
export function ProductTh({ r, label, p, badge }: { r: RegionInfo; label: string; p: ProductCardData | null; badge?: ReactNode }) {
  const img = p ? thumb(p.imageUrl, 200) : null;
  return (
    <span className="flex min-w-0 items-center gap-3">
      {p && img && (
        <span aria-hidden="true" className="plate relative h-12 w-12 shrink-0">
          <img src={img} alt={p.name} width={96} height={96} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1 mix-blend-multiply" />
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-ink">
          {label} {badge}
        </span>
        {p && (
          <Link href={productHref(r, p)} prefetch={false} className="truncate text-xs font-medium text-brand underline-offset-2 hover:underline">
            {p.name}
          </Link>
        )}
      </span>
    </span>
  );
}

/** The live price table of one set: per type, the cheapest open product, its price, price per pack and where it is open. */
export function PriceTable({ r, caption, lines, whereHead = "In stock at" }: { r: RegionInfo; caption: string; lines: PriceLine[]; whereHead?: string }) {
  const floor = cheapestPerPack(lines);
  const many = lines.filter((l) => l.p && perPackOf(l.p).perPack != null).length > 1;
  return (
    <StackTable
      caption={caption}
      head={["Product", "Price", "Per pack", whereHead]}
      rows={lines.map((l) => {
        if (!l.p) {
          return {
            key: l.label,
            type: TYPE_BY_LABEL.get(l.label)?.key,
            th: <ProductTh r={r} label={l.label} p={null} />,
            cells: [<span key="m" className="text-faint">{l.missing ?? "None right now"}</span>, <span key="a" className="text-faint">—</span>, <span key="b" className="text-faint">—</span>],
          };
        }
        const { perPack } = perPackOf(l.p);
        const best = many && perPack != null && perPack === floor;
        return {
          key: l.label,
          type: TYPE_BY_LABEL.get(l.label)?.key,
          highlight: best,
          th: <ProductTh r={r} label={l.label} p={l.p} badge={best ? <CheapestBadge /> : undefined} />,
          cells: [
            <span key="p" className="font-semibold">{money(l.p.lowestPriceCents, r.market)}</span>,
            <span key="pp">{perPack != null ? money(perPack, r.market) : "—"}</span>,
            <span key="w" className="text-muted">{whereText(l.p)}</span>,
          ],
        };
      })}
    />
  );
}

/**
 * The cheapest open product of each label among a set's products (already cheapest first), with a reason where there is none. A set sold
 * without a booster box (sets.ts noBoosterBox) never shows one, whatever a store calls its listing.
 */
export function linesFor(products: readonly ProductCardData[] | undefined, labels: readonly string[], set: PokemonSet | null | undefined, preorder = false): PriceLine[] {
  return labels.map((label) => {
    if (label === "Booster Box" && set?.noBoosterBox) return { label, p: null, missing: "Sold without a booster box" };
    const p = (products ?? []).find((x) => x.productType === label) ?? null;
    return { label, p, missing: p ? undefined : preorder ? "No pre-orders right now" : "None in stock right now" };
  });
}

// ─── Lists ─────────────────────────────────────────────────────────────────────

/** A checklist: each item a check to make, with a tick. */
export function Checklist({ items }: { items: ReactNode[] }) {
  return (
    <ol className="my-6 grid gap-2">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3 note p-3.5 text-[15px] leading-6 text-ink/90">
          <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-raised text-muted ring-1 ring-inset ring-line">
            <Icon name="check" size={14} strokeWidth={2.5} />
          </span>
          <span className="min-w-0">{it}</span>
        </li>
      ))}
    </ol>
  );
}

/** "If you… → consider…": a decision list, two columns from sm. */
export function Decisions({ rows }: { rows: { when: ReactNode; then: ReactNode }[] }) {
  return (
    <dl className="note my-6 divide-y divide-line overflow-hidden">
      {rows.map((row, i) => (
        <div key={i} className="grid gap-1 p-4 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-6">
          <dt className="font-semibold leading-6 text-ink">{row.when}</dt>
          <dd className="text-[15px] leading-6 text-muted [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_strong]:text-ink">{row.then}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A spec sheet: a big figure beside each line ("36 packs" · what a booster box is). */
export function FactRows({ rows }: { rows: { key: string; figure: ReactNode; unit: string; title: ReactNode; body: ReactNode; type?: string }[] }) {
  return (
    <ul role="list" className="my-6 grid gap-3">
      {rows.map((row) => (
        <li key={row.key} data-type={row.type} className="note flex gap-4 p-4 sm:gap-5 sm:p-5">
          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center self-start rounded-xl bg-raised text-ink ring-1 ring-inset ring-line sm:h-20 sm:w-20">
            <span className="tabular font-display text-2xl font-extrabold leading-none sm:text-3xl">{row.figure}</span>
            <span className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{row.unit}</span>
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold leading-snug text-ink">{row.title}</div>
            <div className="mt-1 text-[15px] leading-6 text-muted [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2">{row.body}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ─── The strip, and where to buy ───────────────────────────────────────────────

/** The guide's one eBay unit (placement listings-guide): its registry feed, in the article's narrow column (a scrolling row, never six across). */
export function GuideStrip({ guide, r }: { guide: Guide; r: RegionInfo }) {
  const ctx = guide.ebay.context;
  const t = ctx.startsWith("type:") ? TYPE_BY_SLUG.get(ctx.slice(5)) ?? null : null;
  const name = t ? (t.plural.startsWith("Pokémon") ? t.plural : `Pokémon ${t.plural}`) : "Pokémon sealed";
  return (
    <div className="my-10 empty:hidden">
      <EbayStrip
        region={r.region}
        context={ctx}
        placement="listings-guide"
        narrow
        headings={t ? { type: guide.ebay.heading, sealed: "Sealed Pokémon on eBay" } : { sealed: guide.ebay.heading }}
        search={{ kind: "sealed", query: t?.label ?? "", label: `Search ${name} on eBay` }}
      />
    </div>
  );
}

/**
 * The closing section: how the comparison works (facts from the About page), what to check with a new store, internal links, and in
 * the US one labelled TCGplayer search (guide-tcgplayer). TCGplayer is a link, not a unit: it carries no data-ad, and its label says
 * "affiliate link" beside it.
 */
export function whereToBuy(
  r: RegionInfo,
  opts: { tcg?: { query: string; label: string }; amazon?: { query: string; label: string }; links?: { href: string; label: string }[] } = {},
): GuideSection {
  const us = r.market === "US";
  return {
    id: "where-to-buy",
    title: "Where to buy",
    body: (
      <>
        <Prose>
          <p>
            DexCompare puts {r.adjective} stores{us ? " and TCGplayer" : ""} side by side: each one’s own listed price in {r.currency}, excluding shipping, ranked by
            price and stock. Stores pay nothing to be listed, and commissions never change the order.
          </p>
          <p>
            Buying from a store you haven’t used before? Check its contact details, delivery costs and returns policy first, and check the shrink-wrap and seals when
            your order arrives.
          </p>
        </Prose>
        <NextLinks
          links={[
            { href: `/${r.region}/stores`, label: `Stores in ${r.inName}`, icon: "store" },
            { href: `/${r.region}/deals`, label: "Today’s deals", icon: "tag" },
            ...(opts.links ?? []).map((l) => ({ ...l, icon: "arrow-right" as const })),
          ]}
        />
        {us && opts.tcg && (
          <div className="mt-5 rounded-xl border border-line bg-surface p-4">
            <p className="text-sm leading-6 text-muted">TCGplayer, a US marketplace of many sellers, lists sealed product too.</p>
            <p className="mt-1 text-[15px] leading-6">
              <OutboundLink
                href={tcgplayerSearchUrl(opts.tcg.query, r.region, "guide-tcgplayer")}
                rel={REL_SPONSORED}
                retailer={TCGPLAYER_RETAILER}
                placement="guide-tcgplayer"
                className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline"
              >
                Search {opts.tcg.label} on TCGplayer&nbsp;<span aria-hidden="true">↗</span>
              </OutboundLink>{" "}
              <span className="whitespace-nowrap text-xs font-medium text-muted">· affiliate link</span>
            </p>
            <p className="text-xs leading-5 text-muted">{AFFILIATE_NOTE_SHORT}</p>
          </div>
        )}
        {/* No Amazon category search at the end of a guide (2026-11-02): Amazon's Operating Agreement wants every link to lead to a
            specific product; the guides' product rows keep their own Amazon link. */}
      </>
    ),
  };
}

/**
 * One product's "Check price on Amazon …" link (lib/amazon.ts) where the region has an Amazon tag, else nothing: the Australian buying
 * guides' per-product link. Never a price. The section that holds these carries the Associates statement (AmazonNote).
 */
export function AmazonCheck({ r, p }: { r: RegionInfo; p: Pick<ProductCardData, "slug" | "name"> }) {
  const store = amazonFor(r.region);
  const href = store && amazonHref(r.region, p.slug, p.name, "amazon-guide-pick");
  if (!store || !href) return null;
  return (
    <AmazonLink region={r.region} href={href} product={p.slug} placement="amazon-guide-pick" className="inline-flex min-h-10 items-center whitespace-nowrap text-sm font-semibold text-brand underline-offset-2 hover:underline">
      Check price on {store.label}&nbsp;<span aria-hidden="true">↗</span>
    </AmazonLink>
  );
}

/** The inline disclosure beside a guide's Amazon links. */
export function AmazonNote({ r }: { r: RegionInfo }) {
  const store = amazonFor(r.region);
  if (!store) return null;
  return (
    <p className="mt-2 text-xs leading-5 text-muted">
      {store.label} links are affiliate links, and we show no Amazon prices: Amazon&rsquo;s page is final. {AMAZON_ASSOCIATE_STATEMENT}
    </p>
  );
}

// ─── Table of contents ─────────────────────────────────────────────────────────

/** The desktop table of contents: every H2, in order. */
export function Toc({ sections }: { sections: readonly Pick<GuideSection, "id" | "title">[] }) {
  return (
    <nav aria-label="On this page">
      <div className="eyebrow mb-3">On this page</div>
      <ol className="border-l border-line text-sm">
        {sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-3 leading-5 text-muted hover:border-brand hover:text-ink">
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The phone table of contents: closed by default, so the answer stays in the first screen. */
export function TocDisclosure({ sections }: { sections: readonly Pick<GuideSection, "id" | "title">[] }) {
  return (
    <details className="note mt-6 lg:hidden">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 font-semibold">
        <span>On this page</span>
        <span className="text-xs font-normal text-muted">{plural(sections.length, "section")}</span>
      </summary>
      <nav aria-label="On this page">
        <ol className="border-t border-line px-2 py-1.5">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="flex min-h-11 items-center rounded-lg px-2 text-[15px] text-muted hover:bg-raised hover:text-ink">
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}

/**
 * A guide's thumbnail: the photo of the product it is about (even where the guide has a drawn cover: owner, 2026-12-17, real products), on the site's white plate, with that product's price today (the index
 * reads them, thumbs.ts); without one, the guide's own share image (/og/guides/<slug>, a static PNG made at build).
 */
export function GuideThumb({ r, guide, product }: { r: RegionInfo; guide: { slug: string; thumb?: { src: string; alt: string } }; product?: ProductCardData | null }) {
  const img = product ? thumb(product.imageUrl, 400) : null;
  if (!product || !img) {
    const fallback = guidePhotoUrls(guide.slug);
    return (
      <div className="relative aspect-[1200/630] overflow-hidden rounded-2xl bg-raised ring-1 ring-line">
        {fallback.length > 0 ? (
          // No live product open here: the guide's own product photos (photos.ts; owner, 2026-12-18), never a drawn cover.
          <div className="absolute inset-0 flex items-center justify-center gap-2 p-3">
            {fallback.map((src) => (
              <img key={src} src={src} alt={`${guide.slug.replace(/-/g, " ")}: product photo`} loading="lazy" decoding="async" className="h-full min-w-0 flex-1 object-contain mix-blend-multiply" />
            ))}
          </div>
        ) : (
          <img src={guide.thumb?.src ?? `/og/guides/${guide.slug}`} alt={guide.thumb?.alt ?? `${guide.slug.replace(/-/g, " ")} guide`} width={1200} height={630} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        )}
      </div>
    );
  }
  return (
    <div className="plate relative aspect-[1200/630] !rounded-2xl">
      <img
        src={img}
        srcSet={thumbSet(product.imageUrl, [200, 400]) ?? undefined}
        sizes="(min-width: 1024px) 200px, 50vw"
        alt={product.name}
        width={400}
        height={400}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-contain p-3 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.04]"
      />
      {product.lowestPriceCents != null && (
        <span className="tabular absolute bottom-2 right-2 rounded-full bg-[#15171c]/85 px-2.5 py-1 text-xs font-bold text-white">
          {TYPE_SHORT[product.productType] ?? product.productType} · {money(product.lowestPriceCents, r.market)}
        </span>
      )}
    </div>
  );
}

const TYPE_SHORT: Record<string, string> = { "Elite Trainer Box": "ETB", "Pokémon Center Elite Trainer Box": "PC ETB", "Booster Bundle": "Bundle" };

/** A guide as a card (the index, and "More guides"), its thumbnail on top. */
export function GuideCard({ r, guide, headingLevel = 2, product }: { r: RegionInfo; guide: Guide; headingLevel?: 2 | 3; product?: ProductCardData | null }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <Link href={guideHref(r, guide.slug)} prefetch={false} className="gc group">
      <div className="gc-thumb">
        <GuideThumb r={r} guide={guide} product={product} />
      </div>
      <div className="gc-body">
        <span className="eyebrow">{guide.kicker}</span>
        <H className="gc-title">{guide.title}</H>
        <p className="gc-desc">{guide.description}</p>
        <span className="gc-foot">
          <span>
            Updated <time dateTime={guide.updated}>{formatRelease(guide.updated)}</time>
          </span>
          <span className="gc-read">
            Read <Icon name="arrow-right" size={14} />
          </span>
        </span>
      </div>
    </Link>
  );
}

/**
 * The end of a guide: the six nearest to it as cards (a swipe row on phones, as on the home page) and every other one as a line behind one
 * tap. All sixty were cards until 2026-12-23: over thirty phone screens after the guide's last word. The lines are in the page, folded, so
 * a crawler still finds every guide from every other.
 */
export function MoreGuides({ r, guide }: { r: RegionInfo; guide: Guide }) {
  const near = nearGuides(guide, r.region);
  const rest = latestGuides(r.region).filter((g) => g.slug !== guide.slug && !near.includes(g));
  if (!near.length) return null;
  return (
    <>
      <h2 className="mt-12 sub-h2">More guides</h2>
      <ul
        role="list"
        className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3"
      >
        {near.map((g) => (
          <li key={g.slug} className="flex w-[78%] shrink-0 snap-start sm:w-auto">
            <GuideCard r={r} guide={g} headingLevel={3} />
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <details className="note mt-8">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 font-semibold">
            <span>Every other guide</span>
            <span className="text-xs font-normal text-muted">{plural(rest.length, "guide")}</span>
          </summary>
          <ul role="list" className="border-t border-line px-2 py-1.5 sm:columns-2 lg:columns-3">
            {rest.map((g) => (
              <li key={g.slug} className="break-inside-avoid">
                <Link href={guideHref(r, g.slug)} prefetch={false} className="flex min-h-11 items-center rounded-lg px-2 py-1.5 text-[15px] leading-5 text-muted hover:bg-raised hover:text-ink">
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/**
 * The products a guide prices, as tiles with their photos and prices (the cards every grid on the site uses): the open products in
 * its live data, in the order its blocks show them, at most four. Nothing when the guide has under two.
 */
export function guideProducts(data: GuideData | undefined, take = 4): ProductCardData[] {
  if (!data) return [];
  const all = [...data.sets.flatMap((c) => data.bySet[c] ?? []), ...data.cards, ...data.deals, ...data.fresh];
  const seen = new Set<string>();
  return all.filter((p) => p.imageUrl && p.lowestPriceCents != null && !seen.has(p.slug) && seen.add(p.slug)).slice(0, take);
}

/** "In this guide": the tiles of the products the guide prices, under its intro. */
export function GuideProducts({ r, data, products: picked }: { r: RegionInfo; data?: GuideData; products?: ProductCardData[] }) {
  const products = picked ?? guideProducts(data);
  if (!data || products.length < 2) return null;
  return (
    <aside aria-label="Products in this guide" className="mt-8">
      <p className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-display text-base font-bold text-ink">In this guide</span>
        <span className="text-xs text-muted">
          <Checked iso={data.checked} />
        </span>
      </p>
      <ProductRail products={products} region={r.region} />
    </aside>
  );
}

/** The set a code names (sets.ts), for a body that only has codes. */
export const setOf = (code: string): PokemonSet | null => SET_BY_CODE.get(code) ?? null;
