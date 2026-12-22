// The hub pages' words: the set page, the type page, the sets index, the release calendar and the stores directory. Titles,
// descriptions, intros and fact lists, built ONLY from sets.ts (names, series, English release dates), packs.ts (packs per
// product), rrp.ts (US MSRP, always printed with RRP_NOTE), type-about.ts and the current ProductStat / StoreStat rows a page
// has already loaded. Nothing here invents a date, a count or a claim, and nothing talks about the past: "today", "right now".
// Release state is release.ts's isPreorderSet, the one date rule the whole site uses. Pure: no database and no React, so
// tests/hubs.test.ts checks every variant against BANNED_COPY and the title rule.
import type { ProductCardData } from "./data";
import { cardOpen } from "./compact";
import { money, plural, relativeDay } from "./format";
import { packsFor, packsForLabel, perPackCents } from "./packs";
import { cheapestPerPackByType, PACK_TYPES, type PerPackPick } from "./per-pack";
import { formatRelease, isPreorderSet } from "./release";
import type { RegionInfo } from "./regions";
import { usMsrpCents } from "./rrp";
import { PRODUCT_TYPES, type ProductTypeInfo, type TypeKey } from "./sealed-title";
import { withPokemon } from "./seo";
import { SERIES_ORDER, SETS, type PokemonSet } from "./sets";
import { OFFER_STALE_MS } from "./sealed-offers";
import { SITE_NAME } from "./site";
import type { StoreConfig } from "./stores";

// ─── Titles ────────────────────────────────────────────────────────────────────
// The root layout's template adds " | DexCompare". A title that would run past 65 characters with it goes out as
// title.absolute (no suffix), so the words that rank (the set, the region, the date) are the ones a results page keeps.

export const TITLE_SUFFIX = ` | ${SITE_NAME}`;
export const TITLE_MAX = 65;
/** Set pages: the rendered title (suffix included when there is one) stays under this (Bill, 2026-11-30). */
export const SET_TITLE_MAX = 60;
/** Set pages: the meta description stays under this. */
export const SET_DESCRIPTION_MAX = 155;

/** A page title as Next's Metadata takes it: the plain string (the template adds the suffix) or `{ absolute }`. */
export type HubTitle = string | { absolute: string };

export function hubTitle(text: string): HubTitle {
  return text.length + TITLE_SUFFIX.length > TITLE_MAX ? { absolute: text } : text;
}

/** The words of a title, without the suffix (og:title, twitter:title). */
export function titleText(t: HubTitle): string {
  return typeof t === "string" ? t : t.absolute;
}

/** What the browser tab and a results page show. */
export function renderedTitle(t: HubTitle): string {
  return typeof t === "string" ? `${t}${TITLE_SUFFIX}` : t.absolute;
}

// ─── Dates ─────────────────────────────────────────────────────────────────────

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "6 Nov 2026" for a YYYY-MM-DD date. Spelt out by hand, not through Intl: ICU's en-GB short month for September is now
 * "Sept", and a title must not change with the server's ICU version.
 */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The UTC calendar day release.ts compares against: "2026-10-14". */
export function isoDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** "Pre-order · out in 23 days" / "Out tomorrow" / "Released 16 Sep 2026": the set's release chip. */
export function releaseChip(set: Pick<PokemonSet, "code" | "releaseDate">, now: Date = new Date()): string {
  if (!isPreorderSet(set.code, now)) return `Released ${shortDate(set.releaseDate)}`;
  const rel = relativeDay(set.releaseDate, isoDay(now)); // "in 23 days" | "tomorrow"
  return `Pre-order · out ${rel}`;
}

// ─── Set pages ─────────────────────────────────────────────────────────────────

/**
 * A set page's title, by release state. Upcoming: the pre-order wording and the date, the query people type before a set is
 * out. Sold without a 36-pack booster box (sets.ts noBoosterBox): never "booster box". Otherwise the box first.
 */
export function setTitle(set: PokemonSet, r: Pick<RegionInfo, "inName">, now: Date = new Date()): HubTitle {
  const name = withPokemon(set.name);
  const what = set.noBoosterBox ? "ETB & bundle" : "booster box & ETB";
  // Decision-first wording (Bill, 2026-11-30, after the November core update): the cheapest price and where to buy, the way people
  // ask it. Under 60 characters as the browser shows it: the longest variant that fits wins, so a long set name loses the region
  // first, then the product words, and never runs on.
  const ladder = isPreorderSet(set.code, now)
    ? [
        `${name} pre-order: best price, out ${shortDate(set.releaseDate)}`,
        `${name} pre-order: where to buy & price`,
        `${name} pre-order: where to buy`,
        `${name} pre-order`,
      ]
    : [`${name}: cheapest ${what} in ${r.inName}`, `${name}: cheapest ${what}`, `${name}: best price & where to buy`, `${name}: where to buy`, name];
  return fitTitle60(ladder);
}

/** The longest variant whose title, as rendered, stays within SET_TITLE_MAX: with the site suffix when it fits, without it when not. */
export function fitTitle60(ladder: string[]): HubTitle {
  for (const text of ladder) {
    if (text.length + TITLE_SUFFIX.length <= SET_TITLE_MAX) return text;
    if (text.length <= SET_TITLE_MAX) return { absolute: text };
  }
  return { absolute: ladder[ladder.length - 1].slice(0, SET_TITLE_MAX) };
}

/** A set page's h1: the decision, not just the name. */
export function setH1(set: PokemonSet, now: Date = new Date()): string {
  const name = withPokemon(set.name);
  return isPreorderSet(set.code, now) ? `${name} pre-orders: best price and where to buy` : `${name}: cheapest price and where to buy now`;
}

/** The cheapest pack across the types (the set page's "Cheapest way in"), or null when nothing open has a fixed pack count. */
export function cheapestWayIn(products: ProductCardData[]): PerPackPick | null {
  let best: PerPackPick | null = null;
  for (const pick of cheapestPerPackByType(products)) if (!best || pick.perPack < best.perPack) best = pick;
  return best;
}

/** The lowest open price among the products, or null. */
export function lowestOpen(products: ProductCardData[]): number | null {
  let low: number | null = null;
  for (const p of products) if (cardOpen(p) && p.lowestPriceCents != null && (low == null || p.lowestPriceCents < low)) low = p.lowestPriceCents;
  return low;
}

/** The product the set is bought for: its booster box, else its ETB, else its bundle, else the cheapest open product (priced only). */
export function headlineProduct(products: ProductCardData[]): ProductCardData | null {
  const open = products.filter((p) => cardOpen(p) && p.lowestPriceCents != null);
  for (const label of ["Booster Box", "Elite Trainer Box", "Booster Bundle"]) {
    const of = open.filter((p) => p.productType === label);
    if (of.length) return of.reduce((a, b) => ((b.lowestPriceCents as number) < (a.lowestPriceCents as number) ? b : a));
  }
  return open.length ? open.reduce((a, b) => ((b.lowestPriceCents as number) < (a.lowestPriceCents as number) ? b : a)) : null;
}

const typeWord = (label: string) => ({ "Booster Box": "booster box", "Elite Trainer Box": "ETB", "Booster Bundle": "booster bundle" })[label] ?? label.toLowerCase();

/** Use only a priced local format for the release's search title. */
export function pricedSetTitle(set: PokemonSet, r: Pick<RegionInfo, "inName" | "market">, products: ProductCardData[], now = new Date()): HubTitle {
  if (isPreorderSet(set.code, now)) return setTitle(set, r, now);
  const head = headlineProduct(products);
  const name = withPokemon(set.name);
  const base = `${name} prices in ${r.inName}`;
  if (!head || !head.lowestPriceCents) return fitTitle60([base, `${name} prices`, name]);
  const offer = `${typeWord(head.productType)} from ${money(head.lowestPriceCents, r.market)}`;
  return fitTitle60([`${name}: ${offer} in ${r.inName}`, `${name}: ${offer}`, base, `${name} prices`, name]);
}


/**
 * The meta description, under SET_DESCRIPTION_MAX: the cheapest price of the set's headline product, how many are in stock, and the
 * release date, from the products loaded only. Pieces drop from the end until it fits.
 */
export function setDescription(set: PokemonSet, r: Pick<RegionInfo, "inName" | "market">, products: ProductCardData[], now: Date = new Date()): string {
  const pre = isPreorderSet(set.code, now);
  const name = withPokemon(set.name);
  const when = `${pre ? "out" : "released"} ${shortDate(set.releaseDate)}`;
  if (!products.length) return `${name} sealed prices in ${r.inName}: no store we track lists it yet; ${when}.`;
  const open = products.filter(cardOpen).length;
  const head = headlineProduct(products);
  const lead = head ? `${name} in ${r.inName}: cheapest ${typeWord(head.productType)} ${money(head.lowestPriceCents, r.market)}` : `${name} sealed prices in ${r.inName}: none in stock today`;
  const count = `${open} of ${plural(products.length, "product")} ${pre ? "open for pre-order" : "in stock"}`;
  const tail = "Is it worth it? Compare stores.";
  const candidates = [
    `${lead}; ${count}; ${when}. ${tail}`,
    `${lead}; ${count}; ${when}.`,
    `${lead}; ${open} in stock; ${when}.`,
    `${lead}; ${when}.`,
    `${lead}.`,
  ];
  return candidates.find((c) => c.length <= SET_DESCRIPTION_MAX) ?? `${lead}.`.slice(0, SET_DESCRIPTION_MAX);
}

/** "Elite Trainer Boxes, Booster Bundles and Collections & Boxes": the product types listed, in the site's type order. */
function typeList(products: ProductCardData[], skip: string[] = []): string {
  const labels = new Set(products.map((p) => p.productType));
  const names = PRODUCT_TYPES.filter((t) => labels.has(t.label) && !skip.includes(t.label)).map((t) => t.plural);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * The set page's generated intro: two or three plain sentences from sets.ts and the products loaded for the region, never a
 * claim the data cannot back (no pull rates, no value talk, no history).
 */
export function setIntro(set: PokemonSet, r: Pick<RegionInfo, "inName" | "adjective" | "market">, products: ProductCardData[], now: Date = new Date()): string[] {
  const pre = isPreorderSet(set.code, now);
  const name = withPokemon(set.name);
  const date = formatRelease(set.releaseDate);
  const out: string[] = [];
  out.push(
    pre
      ? `${name} is an upcoming ${set.series} series set, out in English on ${date} (${relativeDay(set.releaseDate, isoDay(now))}).`
      : `${name} is a ${set.series} series set, released in English on ${date}.`,
  );
  const open = products.filter(cardOpen).length;
  const low = lowestOpen(products);
  if (!products.length) {
    out.push(`No ${r.adjective} store we track lists its sealed product yet: this page fills in as soon as one does.`);
  } else if (pre) {
    out.push(
      `${r.adjective} stores we track list ${plural(products.length, "sealed product")} from it, and ${open} ${open === 1 ? "is" : "are"} open for pre-order today${low != null && open ? `, from ${money(low, r.market)}` : ""}. Stores may ship pre-orders a few days either side of the release date.`,
    );
  } else {
    out.push(
      `${r.adjective} stores we track list ${plural(products.length, "sealed product")} from it, and ${open} ${open === 1 ? "is" : "are"} in stock today${low != null && open ? `, from ${money(low, r.market)}` : ""}.`,
    );
  }
  if (set.noBoosterBox) {
    const types = typeList(products, ["Booster Box", "Booster Box Case"]);
    out.push(`It was not sold as a 36-pack booster box${types ? `: here its packs come in ${types}` : ""}.`);
  }
  const way = cheapestWayIn(products);
  if (way) {
    out.push(
      `Per pack, the cheapest way in ${pre ? "on pre-order" : "right now"} is the ${way.p.productType}: ${money(way.perPack, r.market)} a pack (${money(way.p.lowestPriceCents, r.market)} for ${way.packs} packs).`,
    );
  }
  return out;
}

export interface SetFact {
  term: string;
  detail: string;
  /** US only: TPCi's list price for this product (rrp.ts); the page prints RRP_NOTE wherever one appears. */
  msrp?: string;
}

/** A set product line's row: its pack count (packs.ts) and, in the US, its MSRP (rrp.ts). */
function lineFact(set: PokemonSet, key: TypeKey, label: string, market?: string): SetFact | null {
  const packs = packsFor(key, set.code);
  if (!packs) return null;
  const msrp = market === "US" ? usMsrpCents(key, set.code) : null;
  return { term: label, detail: plural(packs, "booster pack"), ...(msrp != null ? { msrp: money(msrp, "US") } : {}) };
}

/**
 * The 'Set facts' list: series, English release date, the booster box (or that there is none: sets.ts noBoosterBox), and the
 * packs inside an ETB, a Pokémon Center ETB and a booster bundle (packs.ts). `listed` is the product types the region lists for
 * the set: given, a product line is only described when it is actually listed, so the page never implies a product exists that
 * no store has (Detective Pikachu had no ETB). `market` "US" adds TPCi's MSRP to each line rrp.ts knows.
 */
export function setFacts(set: PokemonSet, listed?: Iterable<string>, market?: string, now: Date = new Date()): SetFact[] {
  const types = listed ? new Set(listed) : null;
  const has = (label: string) => !types || types.has(label);
  const pre = isPreorderSet(set.code, now);
  const facts: SetFact[] = [
    { term: "Series", detail: set.series },
    { term: "English release", detail: `${formatRelease(set.releaseDate)}${pre ? " (pre-order)" : ""}` },
  ];
  if (set.noBoosterBox) facts.push({ term: "Booster box", detail: "Not sold as a 36-pack booster box" });
  else {
    const box = lineFact(set, "booster-box", "Booster box", market);
    if (box) facts.push(box);
  }
  if (has("Elite Trainer Box")) {
    const etb = lineFact(set, "etb", "Elite Trainer Box", market);
    if (etb) facts.push(etb);
  }
  if (has("Pokémon Center Elite Trainer Box")) {
    const pc = lineFact(set, "pc-etb", "Pokémon Center ETB", market);
    if (pc) facts.push(pc);
  }
  if (types?.has("Booster Bundle")) {
    const bundle = lineFact(set, "booster-bundle", "Booster bundle", market);
    if (bundle) facts.push(bundle);
  }
  return facts;
}

/**
 * The sets either side in SETS order (newest first): `prev` released before this one, `next` after it. With `listed`, the nearest
 * neighbours it accepts: a region's set page with nothing listed is a 404, so pages pass the region's listed sets and never link one.
 */
export function prevNextSet(code: string, listed?: (code: string) => boolean): { prev: PokemonSet | null; next: PokemonSet | null } {
  const i = SETS.findIndex((s) => s.code === code);
  if (i < 0) return { prev: null, next: null };
  const ok = (s: PokemonSet | undefined) => !!s && (!listed || listed(s.code));
  let prev: PokemonSet | null = null;
  for (let j = i + 1; j < SETS.length && !prev; j++) if (ok(SETS[j])) prev = SETS[j];
  let next: PokemonSet | null = null;
  for (let j = i - 1; j >= 0 && !next; j--) if (ok(SETS[j])) next = SETS[j];
  return { prev, next };
}

// ─── Type pages ────────────────────────────────────────────────────────────────

/** "Pokémon Booster Boxes", "Pokémon Center Elite Trainer Boxes" (never "Pokémon Pokémon Center…"). */
export function typeName(t: Pick<ProductTypeInfo, "plural">): string {
  return withPokemon(t.plural);
}

/**
 * A type people search by its short name: the title leads with it (the 23 Nov page scorecard: /us/type/pokemon-center-elite-trainer-boxes
 * sat at position 46 under a 72-character title that spelled the name out and lost its count to the cut; searches say "Pokémon
 * Center ETB"). The description keeps the full name. Keyed by slug; other types keep their plural.
 */
const TYPE_SHORT_NAME: Record<string, string> = {
  "pokemon-center-elite-trainer-boxes": "Pokémon Center ETB",
  blisters: "Pokémon Blister",
};

/** `${typeName} in ${inName} — from ${money}, ${n} in stock`; with nothing open, the plain "prices & stock". */
export function typeTitle(
  t: Pick<ProductTypeInfo, "plural"> & { slug?: string },
  r: Pick<RegionInfo, "inName" | "market">,
  open: number,
  from: number | null,
): HubTitle {
  const short = t.slug ? TYPE_SHORT_NAME[t.slug] : undefined;
  if (short) {
    if (open > 0 && from != null) return hubTitle(`${short} Prices in ${r.inName} — from ${money(from, r.market)}, ${open} in stock`);
    return hubTitle(`${short}s in ${r.inName} — prices & stock`);
  }
  const name = typeName(t);
  if (open > 0 && from != null) return hubTitle(`${name} in ${r.inName} — from ${money(from, r.market)}, ${open} in stock`);
  return hubTitle(`${name} in ${r.inName} — prices & stock`);
}

/** The type page's description: live counts, the type's own capitals kept ("Pokémon Center Elite Trainer Boxes"). */
export function typeDescription(
  t: Pick<ProductTypeInfo, "plural"> & { slug?: string },
  r: Pick<RegionInfo, "inName" | "market" | "adjective" | "currency">,
  c: { open: number; total: number },
  from: number | null,
): string {
  const where = `${r.adjective} stores${r.market === "US" ? " and TCGplayer" : ""}`;
  const now = c.open > 0 && from != null ? `${c.open} in stock today from ${money(from, r.market)}, cheapest first` : "none in stock today";
  const short = t.slug ? TYPE_SHORT_NAME[t.slug] : undefined;
  const abbr = short?.replace(/^Pok[ée]mon Center /, "");
  const name = abbr && abbr !== short ? `${typeName(t)} (${abbr}s)` : typeName(t);
  return `${name} compared across ${where}: ${now}, with ${plural(c.total, "product")} listed in ${r.inName}. Prices in ${r.currency}.`;
}

/** The deals page section a type's "See deals" link lands on (the deals page has these anchors, and #more for the rest). */
export function dealsAnchor(slug: string): string {
  return ["booster-boxes", "elite-trainer-boxes", "booster-bundles", "collections"].includes(slug) ? slug : "more";
}

export interface PerPackRow {
  p: ProductCardData;
  packs: number;
  perPack: number;
}

/** A pack type's top rows by price per pack, from the open products the page loaded (cheapest first). Empty for other types. */
export function typePerPackRows(label: string, open: ProductCardData[], take = 5): PerPackRow[] {
  if (!PACK_TYPES.includes(label)) return [];
  const rows: PerPackRow[] = [];
  for (const p of open) {
    if (!cardOpen(p) || p.productType !== label) continue;
    const packs = packsForLabel(p.productType, p.setCode, p.name);
    const perPack = perPackCents(p.lowestPriceCents, packs);
    if (packs && perPack != null) rows.push({ p, packs, perPack });
  }
  return rows.sort((a, b) => a.perPack - b.perPack || (a.p.lowestPriceCents ?? 0) - (b.p.lowestPriceCents ?? 0)).slice(0, take);
}

/** "36 booster packs" / "8 to 10 booster packs, depending on the set": packs.ts over every set in SETS, or null when it varies by product. */
export function typePacksFact(key: TypeKey): string | null {
  const counts = new Set<number>();
  for (const s of SETS) {
    const n = packsFor(key, s.code);
    if (n) counts.add(n);
  }
  if (!counts.size) return null;
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  return min === max ? plural(min, "booster pack") : `${min} to ${max} booster packs, depending on the set`;
}

/** US only: TPCi's MSRP for the type, by series ("$49.99 for Mega Evolution and Scarlet & Violet sets"), or null. Print RRP_NOTE with it. */
export function typeMsrpFact(key: TypeKey, market: string): string | null {
  if (market !== "US") return null;
  const bySeries = new Map<number, string[]>();
  for (const series of SERIES_ORDER) {
    // Its newest set that has one: a set sold without a booster box has no list price for one.
    const cents = SETS.filter((s) => s.series === series).map((s) => usMsrpCents(key, s.code)).find((c) => c != null);
    if (cents != null) (bySeries.get(cents) ?? bySeries.set(cents, []).get(cents)!).push(series);
  }
  if (!bySeries.size) return null;
  return [...bySeries].map(([cents, series]) => `${money(cents, "US")} for ${series.join(" and ")} sets`).join("; ");
}

// ─── Sets index and release calendar ──────────────────────────────────────────

export function setsIndexTitle(r: Pick<RegionInfo, "inName">): HubTitle {
  return hubTitle(`Every Pokémon TCG set in order — release dates & sealed prices (${r.inName})`);
}

/** Every set in SETS, grouped by series in SERIES_ORDER, newest first within each. */
export function setsBySeries(): { series: string; sets: PokemonSet[] }[] {
  return SERIES_ORDER.map((series) => ({ series, sets: SETS.filter((s) => s.series === series) })).filter((g) => g.sets.length > 0);
}

/** The oldest year SETS covers ("English-language sets from XY (2014) on"). */
export function firstSetYear(): number {
  return Math.min(...SETS.map((s) => Number(s.releaseDate.slice(0, 4))));
}

/**
 * Job D, 2026-11-29 (the 23 Nov page scorecard: /nz/releases at position 8.7, 13 impressions, no click): searchers want the
 * date, so while a set is still to come the title states it, as the pre-order titles do: "Pokémon TCG release dates 2026–2027:
 * Flowing Fists out 6 Feb (NZ)". It drops the region tag when that would pass 65 characters, and keeps the old wording
 * when every announced set is out.
 */
export function releasesTitle(
  r: Pick<RegionInfo, "inName"> & Partial<Pick<RegionInfo, "short">>,
  year: number,
  next?: Pick<PokemonSet, "name" | "releaseDate"> | null,
): HubTitle {
  if (next) {
    const heading = `Pokémon TCG release dates ${releaseYears(year, next)}`;
    const date = shortDate(next.releaseDate).replace(/ \d{4}$/, "");
    const base = `${heading}: ${next.name.replace(/^Pok[ée]mon\s+/i, "")} out ${date}`;
    const tagged = r.short ? `${base} (${r.short})` : base;
    return hubTitle([tagged, base].find(t => t.length <= TITLE_MAX) ?? `${heading} — next set ${date}`);
  }
  return hubTitle(`Pokémon TCG release dates ${year} — upcoming sets & pre-orders (${r.inName})`);
}

/**
 * The guides index title (Job D 2026-11-30, /nz/guides at position 29): names the questions the guides answer, not just
 * "buying guides", and tags the region short name: "Pokémon Sealed Guides (NZ): Box vs ETB, Pack Counts & Prices".
 */
export function guidesIndexTitle(r: Pick<RegionInfo, "inName"> & Partial<Pick<RegionInfo, "short">>): HubTitle {
  const options = [
    `Pokémon sealed guides (${r.short ?? r.inName}): box vs ETB, pack counts & prices`,
    `Pokémon sealed guides (${r.short ?? r.inName}): box vs ETB & pack counts`,
    `Pokémon sealed buying guides for ${r.inName}`,
  ];
  return hubTitle(options.find((t) => t.length <= TITLE_MAX) ?? options[options.length - 1]);
}

/** The next set to release (the earliest one not out yet), or null when every announced set is out. */
export function nextSet(now: Date = new Date()): PokemonSet | null {
  let next: PokemonSet | null = null;
  for (const s of SETS) if (isPreorderSet(s.code, now) && (!next || s.releaseDate < next.releaseDate)) next = s;
  return next;
}

// The archive tables stay on their actual years. The heading also covers the next announced release.
export function releaseYears(year: number, next?: { releaseDate: string } | null): string {
  const upcoming = Number(next?.releaseDate.slice(0, 4));
  return upcoming > year ? `${year}–${upcoming}` : String(year);
}

/** The sets whose English release falls in `year`, newest first (SETS order). */
export function setsOfYear(year: number): PokemonSet[] {
  return SETS.filter((s) => s.releaseDate.startsWith(`${year}-`));
}

// ─── Stores ────────────────────────────────────────────────────────────────────

/**
 * A store page's title (scorecard fix, 2026-11-27: /us/stores/houseruleslounge ranked 11.7 with no click on "<store> — Pokémon
 * sealed stock & prices"). Someone who searches a store's name already has the store's own site above us; what we add is the
 * comparison, so the title says it: "<Store> Pokémon Prices vs Other US Stores". A long name drops the comparison, then
 * "Prices", so the store's name and "Pokémon" always fit in 65 characters. Page 2+ keeps its page number.
 */
export function storeTitle(name: string, r: Pick<RegionInfo, "adjective">, page = 1): HubTitle {
  const tail = page > 1 ? ` — page ${page}` : "";
  const options = [`${name} Pokémon Prices vs Other ${r.adjective} Stores`, `${name} Pokémon Sealed Prices`, `${name} Pokémon Prices`, `${name} Pokémon`];
  const text = options.find((t) => (t + tail).length <= TITLE_MAX) ?? options[options.length - 1];
  return hubTitle(text + tail);
}


/** A store page is worth indexing only when the store lists something and is not dormant; otherwise noindex, and no sitemap URL. */
export function storeIndexable(st: { listed: number; dormant: boolean } | null | undefined): boolean {
  return !!st && st.listed >= STORE_MIN_LISTED && !st.dormant;
}

/**
 * The fewest listings a store page needs to be indexed (SEO release, 2026-10-21): a page of one or two products is thin whatever its
 * intro says. hub-data.ts activeStoreKeys (the sitemap) uses the same number.
 */
export const STORE_MIN_LISTED = 3;

/**
 * A store page's intro: what this store sells, in its own numbers (data.ts storeTypeRows), so no two store pages read alike. Facts only,
 * current state only: never a claim about the store's service, reliability or prices beyond what was read.
 */
export function storeIntro(o: {
  name: string;
  host: string;
  platform: StoreConfig["platform"];
  r: Pick<RegionInfo, "inName" | "adjective" | "currency">;
  rows: readonly { productType: string; listed: number; inStock: number; cheapest: number; sets: readonly string[] }[];
  storesInRegion: number;
  dormant: boolean;
}): string[] {
  const listed = o.rows.reduce((n, x) => n + x.listed, 0);
  const inStock = o.rows.reduce((n, x) => n + x.inStock, 0);
  const cheapest = o.rows.reduce((n, x) => n + x.cheapest, 0);
  const out: string[] = [];
  out.push(
    `${o.name} (${o.host}) is one of the ${plural(o.storesInRegion, `${o.r.adjective} online store`)} DexCompare reads about twice a day for Pokémon TCG sealed product. ` +
      (listed
        ? `Right now it lists ${plural(listed, "sealed product")}, ${inStock} of them in stock, every price in ${o.r.currency} as the store shows it.`
        : `We haven’t found any Pokémon sealed product on its site yet.`),
  );
  if (listed) {
    const order = new Map(PRODUCT_TYPES.map((t, i) => [t.label, i]));
    const top = [...o.rows].sort((a, b) => b.listed - a.listed || (order.get(a.productType) ?? 99) - (order.get(b.productType) ?? 99)).slice(0, 3);
    const named = top.map((x) => {
      const t = PRODUCT_TYPES.find((y) => y.label === x.productType);
      return plural(x.listed, x.productType, t?.plural ?? `${x.productType}s`);
    });
    const sets = [...new Set(o.rows.flatMap((x) => x.sets))];
    const newest = SETS.find((s) => sets.includes(s.code));
    const oldest = [...SETS].reverse().find((s) => sets.includes(s.code));
    const range = sets.length > 1 && newest && oldest && newest.code !== oldest.code ? ` Its range covers ${plural(sets.length, "set")}, from ${oldest.name} to ${newest.name}.` : newest ? ` Its listings come from ${newest.name}.` : "";
    out.push(`Most of what it lists is ${sentence(named)}.${range}`);
    out.push(
      o.dormant
        ? `It had nothing we could show as in stock at the last read, so its listings stay on product pages marked sold out.`
        : cheapest
          ? `${plural(cheapest, "product")} it has in stock ${cheapest === 1 ? "is" : "are"} at the cheapest price of any ${o.r.adjective} store we track today; each product page ranks every store by price.`
          : `Each product below links to its own page, where every ${o.r.adjective} store we track is ranked by price, in stock first.`,
    );
  }
  return out;
}

function sentence(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function storesTitle(r: Pick<RegionInfo, "inName">, n: number): HubTitle {
  return hubTitle(`Where to buy Pokémon cards online in ${r.inName} — ${n} stores compared`);
}

export function storesDescription(r: Pick<RegionInfo, "inName" | "adjective" | "currency">, n: number): string {
  return `${n} ${r.adjective} stores that sell Pokémon TCG sealed online, compared: who has the most in stock today, when we last read each one, and their prices in ${r.currency}.`;
}

export interface StoreRank {
  key: string;
  name: string;
  inStock: number;
  listed: number;
  lastOkAt: Date | null;
}

/**
 * The stores with the most Pokémon sealed in stock, from StoreStat as the page loaded it: only stores read within the last
 * 72 hours (sealed-offers.ts OFFER_STALE_H, after which the site says "Not checked recently") with something in stock.
 */
export function topStores<T extends StoreRank>(rows: T[], take = 10, now: number = Date.now()): T[] {
  return rows
    .filter((s) => s.inStock > 0 && s.lastOkAt && now - s.lastOkAt.getTime() <= OFFER_STALE_MS)
    .sort((a, b) => b.inStock - a.inStock || a.name.localeCompare(b.name))
    .slice(0, take);
}
