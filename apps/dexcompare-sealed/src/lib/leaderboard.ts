// THE LEADERBOARD (owner, 2026-12-29: "Let's have a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to
// see if it actually earns money on tcgprices and dexcompare"). Test lb1 (lib/xp.ts): one wide ad bar at the top of the shopping pages, for
// eBay or for TCGplayer, against none. What it shows and where it may be; components/Leaderboard.tsx draws it. Pure, safe in the browser.
import { casesFirst, isCaseName } from "./case-first";
import { slugsOf, suggestOrder, withoutThisPage } from "./suggest-panel";

/** The pages people compare and shop on. Never the home page (it has its own ads), a guide, a tool, Premium, an account or a form. */
const SHOPPING =
  /^\/[a-z]{2}\/(?:p|sets|type|sealed|preorders|releases|deals|hot-100|chase-cards|in-stock-at-msrp|back-in-stock|budget|cheapest-packs|japanese|stores|pokemon|box-value|ultra-premium-collections|out-of-print|price-moves|this-week|charts)(?:\/|$)/;
export const leaderboardOn = (path: string): boolean => SHOPPING.test(path);

/** Products in the bar; a phone shows the first. */
export const LB_TILES = 3;

/**
 * The bar's products: the page's own set first, then the most popular, each with its sealed cases and US$600+ items leading and a box
 * between them (owner, 2026-12-31: "Cases first as well. Big ticket items"; lib/case-first.ts). Never the product the page is about (its own
 * prices are right below). `near`: every one shown is from the page's set.
 */
export function leaderboardTiles<T extends { slug: string; set?: string | null; name: string }>(pool: readonly T[], path: string, cents: (t: T) => number | null = () => null): { items: T[]; near: boolean } {
  const mine = slugsOf(path);
  // An eBay listing's title opens with the product's name and goes on ("… booster box factory sealed"): that is the page's own product too.
  const own = /\/p\/([a-z0-9-]+)/.exec(path)?.[1];
  const rows = withoutThisPage(pool, path).filter((t) => !own || !t.slug.startsWith(`${own}-`) || isCaseName(t.name));
  const isNear = (t: T) => suggestOrder([t], mine).personal;
  const order = (l: T[]) => casesFirst(suggestOrder(l, mine).items, (t) => t.name, cents);
  const items = [...order(rows.filter(isNear)), ...order(rows.filter((t) => !isNear(t)))].slice(0, LB_TILES);
  return { items, near: items.length > 0 && items.every(isNear) };
}
