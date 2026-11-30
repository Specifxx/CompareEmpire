// The set page's buyer's guide and FAQ (Bill, 2026-11-30, after the November core update: a page should answer the next question a
// buyer has, not just list prices). Built ONLY from sets.ts (name, series, English release date), packs.ts (packs per product), rrp.ts
// (TPCi's US list price) and the products the page already loaded (today's cheapest price and the middle price of the stores that
// stock it). Nothing is invented: a row with no data is left out, "retiring soon" is never claimed (the site cannot know when
// The Pokémon Company stops printing a set), and nothing talks about the past ("today", "right now"). Pure: no database, no
// React (tests/set-guide.test.ts, and every sentence is swept with BANNED_COPY).
import { cardOpen } from "./compact";
import type { ProductCardData } from "./data";
import { money, plural, relativeDay } from "./format";
import { headlineProduct, isoDay } from "./hub-copy";
import type { HubFaq } from "./hub-summary";
import { packsForLabel } from "./packs";
import { formatRelease, isPreorderSet } from "./release";
import type { RegionInfo } from "./regions";
import { RRP_NOTE } from "./rrp-note";
import { usMsrpForCard } from "./rrp";
import { PRODUCT_TYPES, slugify } from "./sealed-title";
import { SETS, type PokemonSet } from "./sets";
import { withPokemon } from "./seo";
import { OLDER_MONTHS, olderCutoff } from "./stock";

type R = Pick<RegionInfo, "region" | "inName" | "adjective" | "market">;

export interface GuideRow {
  term: string;
  detail: string;
  /** A link the row ends with (the older-sets page), when it has one. */
  link?: { href: string; label: string };
}

/** Whole months from `iso` to `now` (never negative). */
export function monthsSince(iso: string, now: Date = new Date()): number {
  const [y, m, d] = iso.split("-").map(Number);
  let n = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - m);
  if (now.getUTCDate() < d) n--;
  return Math.max(0, n);
}

/** True for a set released OLDER_MONTHS or more ago: the stock page's own definition of older product. */
export function isOlderSet(set: Pick<PokemonSet, "releaseDate">, now: Date = new Date()): boolean {
  return set.releaseDate <= olderCutoff(isoDay(now));
}

/** "Booster box (36 packs), ETB (9 packs)": what the region lists for the set, in the site's type order, pack counts where fixed. */
export function whatsInside(set: PokemonSet, products: readonly ProductCardData[]): string {
  const listed = new Set(products.map((p) => p.productType));
  const parts: string[] = [];
  for (const t of PRODUCT_TYPES) {
    if (!listed.has(t.label) || parts.length >= 4) continue;
    const packs = packsForLabel(t.label, set.code);
    parts.push(packs ? `${t.label === "Elite Trainer Box" ? "ETB" : t.label} (${plural(packs, "pack")})` : t.label);
  }
  return parts.join(", ");
}

/** The US list prices of what the region lists for the set: "Booster Box $161.64, ETB $49.99". Empty outside the US. */
export function rrpLine(set: PokemonSet, products: readonly ProductCardData[], market: string): string {
  if (market !== "US") return "";
  const listed = new Set(products.map((p) => p.productType));
  const parts: string[] = [];
  for (const t of PRODUCT_TYPES) {
    if (!listed.has(t.label)) continue;
    const c = usMsrpForCard(market, t.label, set.code);
    if (c != null) parts.push(`${t.label === "Elite Trainer Box" ? "ETB" : t.label} ${money(c, "US")}`);
  }
  return parts.slice(0, 3).join(", ");
}

/**
 * "What is a good price to pay?" for the set's headline product: against the US list price where TPCi publishes one, else against the
 * middle price of the stores that stock it. A comparison with today's numbers, never a forecast. Null with nothing priced.
 */
export function goodPrice(set: PokemonSet, r: R, products: readonly ProductCardData[]): { product: ProductCardData; text: string } | null {
  const head = headlineProduct([...products]);
  if (!head || head.lowestPriceCents == null) return null;
  const low = head.lowestPriceCents;
  const label = head.productType;
  const msrp = usMsrpForCard(r.market, label, set.code);
  const shown = money(low, r.market);
  if (msrp != null) {
    const pct = Math.round(((low - msrp) / msrp) * 100);
    const list = money(msrp, "US");
    if (pct <= 0) return { product: head, text: `The cheapest ${label} in stock is ${shown}${pct < 0 ? `, ${Math.abs(pct)}% under` : ", level with"} the ${list} list price: at or under list is a good price to pay.` };
    if (pct <= 10) return { product: head, text: `The cheapest ${label} in stock is ${shown}, ${pct}% over the ${list} list price: close to list, so a fair price to pay.` };
    return { product: head, text: `The cheapest ${label} in stock is ${shown}, ${pct}% over the ${list} list price: worth comparing stores before you pay that.` };
  }
  if (head.medianOpenCents != null && head.inStockStores >= 2) {
    const mid = money(head.medianOpenCents, r.market);
    return { product: head, text: `The cheapest ${label} in stock is ${shown}; the middle price across the ${plural(head.inStockStores, "store")} that stock it is ${mid}. At or under the middle price is a good price to pay.` };
  }
  return { product: head, text: `The cheapest ${label} in stock is ${shown}${head.inStockStores === 1 ? ", at one store only, so there is no second price to compare it with yet" : ""}.` };
}

/** The honest "is it out of print / retiring soon?" answer: age and what we see in stock, never a claim about print runs. */
export function printStatus(set: PokemonSet, r: R, now: Date = new Date()): { text: string; link?: GuideRow["link"] } {
  const name = withPokemon(set.name);
  if (isPreorderSet(set.code, now)) return { text: `${name} is not out yet, so it is still being printed for its launch. We do not know how long The Pokémon Company will keep it in print.` };
  const months = monthsSince(set.releaseDate, now);
  const age = months < 1 ? "this month" : `${plural(months, "month")} ago`;
  if (isOlderSet(set, now)) {
    return {
      text: `Older set: released ${age}. We cannot see whether it is still being printed; what we can see is which ${r.adjective} stores still have it in stock, and that is below.`,
      link: { href: `/${r.region}/out-of-print`, label: "Older sets still in stock" },
    };
  }
  return { text: `Current set: released ${age}, under ${OLDER_MONTHS} months old. We do not know when The Pokémon Company will stop printing it, so we say nothing about it running out.` };
}

/** The rows of the guide above the price table. Empty rows are left out. */
export function setGuide(set: PokemonSet, r: R, products: readonly ProductCardData[], now: Date = new Date()): GuideRow[] {
  const pre = isPreorderSet(set.code, now);
  const rows: GuideRow[] = [];
  const inside = whatsInside(set, products);
  if (inside) rows.push({ term: "What is in it", detail: `${inside}${set.noBoosterBox ? ". Not sold as a 36-pack booster box." : ""}` });
  const rel = relativeDay(set.releaseDate, isoDay(now));
  rows.push({ term: pre ? "Out" : "Released", detail: `${formatRelease(set.releaseDate)} in English (${pre ? rel : `${monthsSince(set.releaseDate, now) < 1 ? "this month" : `${plural(monthsSince(set.releaseDate, now), "month")} ago`}`})` });
  const ps = printStatus(set, r, now);
  rows.push({ term: "Retiring soon?", detail: ps.text, link: ps.link });
  const rrp = rrpLine(set, products, r.market);
  if (rrp) rows.push({ term: "List price (RRP)", detail: `${rrp}. ${RRP_NOTE}` });
  const gp = goodPrice(set, r, products);
  if (gp) rows.push({ term: "A good price to pay", detail: gp.text });
  return rows;
}

/** Up to `n` other sets of the same series, nearest in release date, that the region lists (for the "more from this series" row). */
export function relatedSets(set: PokemonSet, listed: (code: string) => boolean, n = 3, skip: readonly string[] = []): PokemonSet[] {
  const mine = Date.parse(set.releaseDate);
  return SETS.filter((s) => s.series === set.series && s.code !== set.code && !skip.includes(s.code) && listed(s.code))
    .sort((a, b) => Math.abs(Date.parse(a.releaseDate) - mine) - Math.abs(Date.parse(b.releaseDate) - mine) || a.slug.localeCompare(b.slug))
    .slice(0, n);
}

/** The region's sets page anchors each series section by its slug. */
export const seriesHref = (region: string, series: string) => `/${region}/sets#${slugify(series)}`;

/**
 * Three to five real questions for the set's FAQPage markup, each answered from the same numbers the page shows. A question whose
 * data is missing is left out (so a set with no prices asks fewer), and fewer than three means no FAQ at all.
 */
export function setFaq(set: PokemonSet, r: R, products: readonly ProductCardData[], now: Date = new Date()): HubFaq[] {
  const name = withPokemon(set.name);
  const pre = isPreorderSet(set.code, now);
  const faq: HubFaq[] = [];
  const head = headlineProduct([...products]);
  const money_ = (c: number | null) => money(c, r.market);
  if (head && head.lowestPriceCents != null) {
    const where = head.inStockStores > 0 ? `in stock at ${plural(head.inStockStores, "store")}` : "on TCGplayer";
    faq.push({
      q: `What is the cheapest ${name} ${head.productType.toLowerCase().replace("elite trainer box", "ETB")} in ${r.inName}?`,
      a: `${head.name} at ${money_(head.lowestPriceCents)}, ${where} today. Open the product to see every store's price side by side, cheapest first.`,
    });
  }
  const rel = relativeDay(set.releaseDate, isoDay(now));
  faq.push({
    q: pre ? `When is ${name} out?` : `When was ${name} released?`,
    a: pre ? `${formatRelease(set.releaseDate)} in English (${rel}). Stores may ship pre-orders a few days either side of that date.` : `${formatRelease(set.releaseDate)} in English, as part of the ${set.series} series.`,
  });
  const inside = whatsInside(set, products);
  if (inside) {
    faq.push({
      q: `What sealed products does ${name} come in?`,
      a: `${r.adjective} stores we track list: ${inside}.${set.noBoosterBox ? " It was not sold as a 36-pack booster box." : ""} Pack counts are the product line's own.`,
    });
  }
  const rrp = rrpLine(set, products, r.market);
  const gp = goodPrice(set, r, products);
  if (rrp) faq.push({ q: `What is the RRP of ${name}?`, a: `${rrp}. ${RRP_NOTE}${gp ? ` ${gp.text}` : ""}` });
  else if (gp) faq.push({ q: `What is a good price for ${name} in ${r.inName}?`, a: gp.text });
  const ps = printStatus(set, r, now);
  faq.push({ q: `Is ${name} out of print or retiring soon?`, a: ps.text });
  const out = faq.slice(0, 5);
  return out.length >= 3 ? out : [];
}
