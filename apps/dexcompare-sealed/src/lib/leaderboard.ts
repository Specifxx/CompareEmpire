// THE LEADERBOARD (owner, 2026-12-29: "Let's have a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to
// see if it actually earns money on tcgprices and dexcompare"). Test lb1 (lib/xp.ts): one wide ad bar at the top of the shopping pages, for
// eBay or for TCGplayer, against none. What it shows and where it may be; components/Leaderboard.tsx draws it. Pure, safe in the browser.
import { slugsOf, suggestOrder, withoutThisPage } from "./suggest-panel";

/** The pages people compare and shop on. Never the home page (it has its own ads), a guide, a tool, Premium, an account or a form. */
const SHOPPING =
  /^\/[a-z]{2}\/(?:p|sets|type|sealed|preorders|releases|deals|hot-100|chase-cards|in-stock-at-msrp|back-in-stock|budget|cheapest-packs|japanese|stores|pokemon|box-value|ultra-premium-collections|out-of-print|price-moves|this-week|charts)(?:\/|$)/;
export const leaderboardOn = (path: string): boolean => SHOPPING.test(path);

/** Products in the bar; a phone shows the first. */
export const LB_TILES = 3;

/**
 * The bar's products: the page's own set first, then the most popular. Never the product the page is about (its own prices are right below),
 * and boxes, bundles and packs before cases, so nobody is met by a US$1,000 case first. `near`: every one shown is from the page's set.
 */
export function leaderboardTiles<T extends { slug: string; set?: string | null; name: string }>(pool: readonly T[], path: string): { items: T[]; near: boolean } {
  const mine = slugsOf(path);
  const isCase = (t: T) => /\bcase\b/i.test(t.name);
  // An eBay listing's title opens with the product's name and goes on ("… booster box factory sealed"): that is the page's own product too.
  const own = /\/p\/([a-z0-9-]+)/.exec(path)?.[1];
  const rows = withoutThisPage(pool, path).filter((t) => !own || !t.slug.startsWith(`${own}-`) || isCase(t));
  const ordered = suggestOrder([...rows.filter((t) => !isCase(t)), ...rows.filter(isCase)], mine);
  const items = ordered.items.slice(0, LB_TILES);
  return { items, near: items.length > 0 && items.every((t) => suggestOrder([t], mine).personal) };
}
