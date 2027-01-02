// The first line under a page's heading: today's answer in one sentence (owner, 2026-12-22, AEO: "we need to focus"). Free ChatGPT
// answers from its own index, which keeps a page's address, its title and about 200 characters from the heading on, and nine in ten of
// those answers open no page at all. So whatever stands here is what an assistant knows of the page. It used to be chatter ("every store
// is picking its own opening price"); now it is what is cheapest, where, on which day, and that we checked.
//
// Every number is one the page already shows. No store is named (owner, 2026-12-30: no page spotlights one store as the cheapest). TCGplayer is a marketplace and is only ever "on TCGplayer".
// Never eBay's or Amazon's price. A page with nothing open says so. Pure (tests/answer-lines.test.ts); drawn by components/AnswerLine.tsx.
import { dayMonthYear, money, plural } from "./format";
import type { RegionInfo } from "./regions";
import { PRODUCT_TYPES } from "./sealed-title";
import { SITE_NAME } from "./site";

type R = Pick<RegionInfo, "inName" | "adjective" | "market">;
type Day = Date | string | null | undefined;

/** A piece of the line: words, a price (drawn in ink) or the day the prices were read. */
export type Part = string | { price: string } | { date: string };
export const partsText = (parts: readonly Part[]): string => parts.map((p) => (typeof p === "string" ? p : "price" in p ? p.price : p.date)).join("");

const ASKED_FOR = ["Booster Box", "Elite Trainer Box", "Booster Bundle"];
const rank = (label: string): number => {
  const asked = ASKED_FOR.indexOf(label);
  if (asked >= 0) return asked;
  const i = PRODUCT_TYPES.findIndex((t) => t.label === label);
  return ASKED_FOR.length + (i < 0 ? PRODUCT_TYPES.length : i);
};

/** What people ask for first, the cheapest of each type: a booster box, an Elite Trainer Box, a bundle, then the site's own type order. */
export function askedFirst<T extends { productType: string; cents: number }>(rows: readonly T[], n = 2): T[] {
  const best = new Map<string, T>();
  for (const x of rows) {
    const b = best.get(x.productType);
    if (!b || x.cents < b.cents) best.set(x.productType, x);
  }
  return [...best.values()].sort((a, b) => rank(a.productType) - rank(b.productType) || a.cents - b.cents).slice(0, n);
}

const onDay = (checked: Day): Part[] => {
  const date = checked ? dayMonthYear(checked) : "";
  return date ? [" on ", { date }] : [" today"];
};
const list = (items: Part[][]): Part[] => items.flatMap((x, i) => (i ? [", ", ...x] : x));

/** "3 stores", or "on TCGplayer" when only the marketplace has it. */
const who = (stores: number): string => (stores > 0 ? plural(stores, "store") : "on TCGplayer");
const atWho = (stores: number): string => (stores > 0 ? `at ${plural(stores, "store")}` : "on TCGplayer");

/** /<region>/preorders/<set>: the cheapest open store pre-orders, never the store that has it. */
export function preorderAnswer(setName: string, r: R, open: readonly { productType: string; cents: number }[], checked: Day): Part[] {
  const top = askedFirst(open);
  if (!top.length) return [`No ${r.adjective} store we check was taking ${setName} pre-orders`, ...onDay(checked), "."];
  return [`Cheapest ${setName} pre-orders in ${r.adjective} stores`, ...onDay(checked), ": ", ...list(top.map((x) => [`${x.productType} `, { price: money(x.cents, r.market) }])), "."];
}

/**
 * Both home pages and All sealed, which cover everything: the box most shoppers here want (lib/home-line.ts), at the lowest store price,
 * on the day we read that price. "in US stores", never "in the US": a TCGplayer seller may ask less, and is not a store.
 */
export function wantedAnswer(r: R, x: { name: string; cents: number; seen: Day } | null): Part[] {
  if (!x) return [];
  return [`Cheapest ${x.name} in ${r.adjective} stores`, ...onDay(x.seen), ": ", { price: money(x.cents, r.market) }, "."];
}

/** What an assistant's index keeps of a page, counted from its heading (the note at the top). */
const KEPT = 200;

export interface ProductFacts {
  /** The page's heading, which stands right above the line. */
  heading: string;
  pre: boolean;
  /** The cheapest open store, and TCGplayer's open row, each with the day we read it. */
  store: { name: string; cents: number; seen: Day } | null;
  tcgplayer: { cents: number; seen: Day } | null;
  /** Of the region's stores that list it, how many have it open. */
  open: number;
  listed: number;
}

/**
 * /<region>/p/<product>: the cheapest store that has it, "in US stores" and never "in the US": a TCGplayer seller often asks less (562 of
 * the 1,232 US products a store had, 2026-12-22), and the page's own table says so. The line then gives TCGplayer's price
 * beside the store's, as TCGplayer's. When only TCGplayer has it, its price, and that no store does. Nothing open: nothing.
 *
 * It says the product's name again to be quotable alone, unless that pushes the price past what an index keeps: the heading right above
 * has said it.
 */
export function productAnswer(r: R, p: ProductFacts): Part[] {
  const from = p.store ?? p.tcgplayer;
  if (!from) return [];
  const day = from.seen ? dayMonthYear(from.seen) : "";
  const checked: Part[] = day ? [` (checked by ${SITE_NAME} `, { date: day }, "): "] : [` (checked by ${SITE_NAME}): `];
  const amount: Part = { price: money(from.cents, r.market) };
  const lead = (named: string, bare: string): string => (`${p.heading} ${named}${partsText([...checked, amount])}`.length <= KEPT ? named : bare);
  if (!p.store) return [lead(`${p.heading} on TCGplayer`, "On TCGplayer"), ...checked, amount, `. No ${r.adjective} store we check ${p.pre ? "is taking pre-orders" : "has it in stock"}.`];
  const what = p.pre ? "Cheapest pre-order price" : "Cheapest in-stock price";
  const where = `in ${r.adjective} stores`;
  const under: Part[] = p.tcgplayer && p.tcgplayer.cents < p.store.cents ? [" (", { price: money(p.tcgplayer.cents, r.market) }, " on TCGplayer)"] : [];
  return [lead(`${what} for ${p.heading} ${where}`, `${what} ${where}`), ...checked, amount, ...under, `, ${p.open} of ${plural(p.listed, `${r.adjective} store`)} ${p.pre ? "taking pre-orders" : "in stock"}.`];
}

/** A product and how far its cheapest price is under the median of the stores that have it. */
export interface DealFact {
  name: string;
  cents: number;
  pct: number;
}

/** /<region>/deals and the sale pages: the deals most people want (deals.ts topDeals), never the widest gap, which is the likeliest wrong listing. */
export function dealsAnswer(r: R, top: readonly DealFact[], checked: Day): Part[] {
  if (!top.length) return [];
  return [
    `Top ${top.length === 1 ? "deal" : "deals"} in ${r.inName}`,
    ...onDay(checked),
    ": ",
    ...list(top.map((x, i) => [`${x.name} `, { price: money(x.cents, r.market) }, ` (${x.pct}% under${i ? "" : " the store median"})`])),
    ".",
  ];
}

/** What a hub's line needs of a product card. */
export interface AnswerCard {
  name: string;
  productType: string;
  lowestPriceCents: number | null;
  inStockStores: number;
  marketplaceOpen: boolean;
}
const isOpen = (p: AnswerCard) => p.lowestPriceCents != null && (p.inStockStores > 0 || p.marketplaceOpen);

/** /<region>/sets/<set>: the cheapest booster box and Elite Trainer Box (or what the set has), and how many stores have each. */
export function setAnswer(setName: string, r: R, products: readonly AnswerCard[], pre: boolean, checked: Day): Part[] {
  const top = askedFirst(products.filter(isOpen).map((p) => ({ productType: p.productType, cents: p.lowestPriceCents as number, stores: p.inStockStores })));
  if (!top.length) return [`Every ${setName} product we track was sold out in ${r.inName}`, ...onDay(checked), "."];
  return [
    `Cheapest ${setName} ${pre ? "pre-orders" : "prices"} in ${r.inName}`,
    ...onDay(checked),
    ": ",
    ...list(top.map((x) => [`${x.productType} `, { price: money(x.cents, r.market) }, ` (${who(x.stores)})`])),
    ".",
  ];
}

/** A hub that ranks one kind of product: its cheapest in stock. `what` is singular ("Ultra-Premium Collection"). */
export function cheapestAnswer(what: string, r: R, first: AnswerCard | null, checked: Day): Part[] {
  if (!first || !isOpen(first)) return [`No ${what} we track was in stock in ${r.inName}`, ...onDay(checked), "."];
  return [`Cheapest ${what} in ${r.inName}`, ...onDay(checked), `: ${first.name}, `, { price: money(first.lowestPriceCents, r.market) }, ` (${who(first.inStockStores)}).`];
}

/** /<region>/back-in-stock: the newest return, then how many came back in the window (`more`: the list was cut at its limit). */
export function restockAnswer(r: R, items: readonly { card: AnswerCard; day: string }[], days: number, more: boolean): Part[] {
  const first = items[0];
  if (!first) return [`Nothing came back into stock in ${r.inName} in the last ${days} days.`];
  return [
    `Newest restock in ${r.inName}: ${first.card.name}, `,
    { price: money(first.card.lowestPriceCents, r.market) },
    ` ${atWho(first.card.inStockStores)}, back on `,
    { date: dayMonthYear(first.day) },
    items.length > 1 ? `. ${items.length}${more ? "+" : ""} products came back in the last ${days} days.` : ".",
  ];
}

/** /<region>/price-moves and /<region>/hot-100 (`first` "up", a chart of rises): the week's biggest fall and biggest rise, each from and to. */
export function movesAnswer(r: R, down: { name: string; before: number; after: number; pct: number } | null, up: { name: string; before: number; after: number; pct: number } | null, day: Day, first: "down" | "up" = "down"): Part[] {
  const move = (label: string, m: { name: string; before: number; after: number; pct: number }): Part[] => [
    `${label}: ${m.name}, ${money(m.before, r.market)} to `,
    { price: money(m.after, r.market) },
    ` (${m.pct > 0 ? "+" : "−"}${Math.abs(m.pct)}%).`,
  ];
  if (!down && !up) return [];
  const week: Part[] = day ? [`In ${r.inName}, week to `, { date: dayMonthYear(day) }, ". "] : [`In ${r.inName} this week. `];
  const fall = down ? move("Biggest fall", down) : [];
  const rise = up ? move("Biggest rise", up) : [];
  return [...week, ...(first === "up" ? rise : fall), ...(down && up ? [" "] : []), ...(first === "up" ? fall : rise)];
}

/** /<region>/market: the newest box's price at the shops, and how many products cost less and more than a week ago. */
export function marketAnswer(r: R, tally: { compared: number; cheaper: number; dearer: number } | null, box: { name: string; cents: number } | null, checked: Day): Part[] {
  const on: Part[] = checked ? [" on ", { date: dayMonthYear(checked) }] : [" today"];
  const price: Part[] = box ? [`${box.name}: from `, { price: money(box.cents, r.market) }, ` in ${r.inName}`, ...on, "."] : [];
  const week = tally ? `${price.length ? " " : ""}Of ${plural(tally.compared, "sealed product")} compared, ${tally.cheaper} cost less than a week ago and ${tally.dearer} cost more.` : "";
  return week ? [...price, week] : price;
}

/** Where a card is open, in words: "3 stores and TCGplayer", since the lowest price may be the marketplace's. */
const openAt = (p: AnswerCard): string => (p.inStockStores > 0 && p.marketplaceOpen ? `${who(p.inStockStores)} and TCGplayer` : who(p.inStockStores));

/** /<region>/cheapest-packs: the lowest price of one pack in stock today, and what buying it that way costs. */
export function packsAnswer(r: R, best: { card: AnswerCard; packs: number; perPack: number } | null, checked: Day): Part[] {
  if (!best || !isOpen(best.card)) return [];
  const whole = best.packs > 1 ? `${money(best.card.lowestPriceCents, r.market)} for ${plural(best.packs, "pack")}, ` : "";
  return [`Cheapest per pack in stock in ${r.inName}`, ...onDay(checked), `: ${best.card.name}, `, { price: money(best.perPack, r.market) }, ` a pack (${whole}${openAt(best.card)}).`];
}

/** Something in stock at or under its MSRP, at the cheapest place that has it. */
export interface MsrpFact {
  productType: string;
  name: string;
  cents: number;
  msrp: number;
  /** null: a TCGplayer seller, which is no store. */
  store: string | null;
}

/** /us/in-stock-at-msrp: what people ask for first (a booster box, then an Elite Trainer Box), the most wanted of each (`rows` comes in that order). */
export function msrpAnswer(r: R, rows: readonly MsrpFact[], checked: Day): Part[] {
  const first = new Map<string, MsrpFact>();
  for (const x of rows) if (x.cents <= x.msrp && !first.has(x.productType)) first.set(x.productType, x);
  const top = askedFirst([...first.values()]);
  if (!top.length) return [];
  return [
    `At MSRP or less in ${r.inName}`,
    ...onDay(checked),
    ": ",
    ...list(top.map((x) => [`${x.name} `, { price: money(x.cents, r.market) }, ` ${x.store ? "" : "on TCGplayer "}(MSRP ${money(x.msrp, r.market)})`])),
    ".",
  ];
}

/** One line of a ranked guide (content/guides/ranked.ts), named by its set: the lowest price here today and whose it is. */
export interface BestFact {
  name: string;
  cents: number;
  perPack: number;
  /** Stores that have it in stock. */
  stores: number;
  /** The cheapest of them, when we know which; `tcgplayer`: TCGplayer asks less than every store, and `cents` is its price. */
  store: { name: string; cents: number } | null;
  tcgplayer: boolean;
}

/** /<region>/guides/best-pokemon-…-to-buy: the box at the top of today's ranking, where it is cheapest and what a pack comes to, then the two after it. */
export function bestAnswer(what: string, r: R, top: readonly BestFact[], checked: Day): Part[] {
  const [a, ...next] = top;
  if (!a) return [];
  const where: Part[] = [{ price: money(a.cents, r.market) }, a.tcgplayer ? " on TCGplayer" : ""];
  if (a.tcgplayer && a.store) where.push(", ", { price: money(a.store.cents, r.market) }, " at a store");
  return [
    `Best ${what} in ${r.inName}`,
    ...onDay(checked),
    `: ${a.name}, `,
    ...where,
    ` (${money(a.perPack, r.market)} a pack, ${plural(a.stores, "store")}).`,
    ...(next.length ? [" Next: ", ...list(next.map((x) => [`${x.name} `, { price: money(x.cents, r.market) }])), "."] : []),
  ];
}

/** /<region>/releases: the next set, its day, and the cheapest open pre-orders of what people ask for first. */
export function nextSetAnswer(r: R, next: { name: string; releaseDate: string } | null, products: readonly AnswerCard[], checked: Day): Part[] {
  if (!next) return [];
  const lead = `Next Pokémon set: ${next.name}, out ${dayMonthYear(next.releaseDate)}.`;
  const top = askedFirst(products.filter(isOpen).map((p) => ({ productType: p.productType, cents: p.lowestPriceCents as number, stores: p.inStockStores })));
  if (!top.length) return [lead];
  return [`${lead} Cheapest pre-orders in ${r.inName}`, ...onDay(checked), ": ", ...list(top.map((x) => [`${x.productType} `, { price: money(x.cents, r.market) }, ` (${who(x.stores)})`])), "."];
}

/** /<region>/out-of-print: the older products most stores still have (`items` comes in that order). */
export function olderAnswer(r: R, items: readonly AnswerCard[], checked: Day): Part[] {
  const top = items.filter(isOpen).slice(0, 2);
  if (!top.length) return [];
  return [`Older sets most ${r.adjective} stores still have`, ...onDay(checked), ": ", ...list(top.map((x) => [`${x.name} `, { price: money(x.lowestPriceCents, r.market) }, ` (${openAt(x)})`])), "."];
}

/** /<region>/chase-cards, /card-prices and /card-prices/<set>: the dearest cards at TCGplayer's market price, in US dollars in every region. */
export function chaseAnswer(setName: string, cards: readonly { name: string; price: string }[], read: Day): Part[] {
  if (!cards.length) return [];
  return [`Most valuable ${setName} cards`, ...onDay(read), " (TCGplayer market price): ", ...list(cards.slice(0, 3).map((c) => [`${c.name} `, { price: c.price }])), "."];
}

/**
 * /<region>/box-value: the box whose cards come closest to its price, in US dollars in every region (TCGplayer's prices, the cheapest
 * US box). When none pays for itself on average, that is the answer, and it comes first.
 */
export function boxValueAnswer(best: { name: string; ev: number; price: number } | null, day: Day): Part[] {
  if (!best) return [];
  const usd = (cents: number) => `US$${Math.round(cents / 100).toLocaleString("en-US")}`;
  const pays = best.ev >= best.price;
  return [
    pays ? "Best return" : "None pays for itself on average. The closest",
    ...onDay(day),
    `: ${best.name}, with `,
    { price: usd(best.ev) },
    " of cards in an average one and the cheapest US price at ",
    { price: usd(best.price) },
    ` (${Math.round((best.ev / best.price) * 100)}% back).`,
  ];
}

/** /<region>/box-value/<set>: the box's (or the bundle's) average value against its price. */
export function boxWorthAnswer(name: string, ev: number, price: number | null, day: Day): Part[] {
  const usd = (cents: number) => `US$${Math.round(cents / 100).toLocaleString("en-US")}`;
  const lead: Part[] = [price ? (ev >= price ? "On average, yes: " : "On average, no: ") : "", `an average ${name} holds `, { price: usd(ev) }, " of cards"];
  if (!price) return [...lead, ...onDay(day), "."];
  return [...lead, " and the cheapest US price is ", { price: usd(price) }, ...onDay(day), "."];
}

/** /card-prices/<set>/<card>: the card by name, number and set, its TCGplayer market price and the day we read it. Never an ask, never a shop. */
export function cardAnswer(c: { name: string; no: string; set: string; finish: string; price: string }, read: Day): Part[] {
  const which = [c.set, c.no].filter(Boolean).join(", ");
  return [`${c.name}${which ? ` (${which})` : ""} is worth `, { price: c.price }, " at TCGplayer's market price", c.finish === "Normal" ? "" : ` (${c.finish.toLowerCase()})`, ...onDay(read), "."];
}
