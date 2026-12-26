// PRODUCTS WITH THEIR OWN RELEASE DAY (launch readiness, 2026-12-26; DECISIONS.md "Ready for the next launches").
//
// Pre-order used to be read from a product's SET alone, so a box that belongs to no set (Pokémon Day 2027 Collection, a premium
// collection, a tin) said "In stock" weeks before anyone had it. This list gives such a product its own day. A product's own day
// always wins over its set's: Flowing Fists' Build & Battle Box reaches shops two weeks after the set.
//
// Facts only: a date goes in when a distributor or the trade press prints it, with the source beside it, and never from a shop's
// title. MSRP is US only, as in lib/rrp.ts. Entries retire by date by themselves (pre-order until the day, "just released" on the
// calendar for RECENT_PRODUCT_DAYS after it), so an old one can be deleted at leisure. How to add one: docs/LAUNCH-RUNBOOK.md.
import { isPreorderSet } from "./release";

export interface ProductRelease {
  /** Stable key, and the calendar file's name. */
  key: string;
  name: string;
  /** English release day in the US, YYYY-MM-DD. */
  releaseDate: string;
  /** The product pages this is, by slug. A page that does not exist yet is simply not linked. */
  slugs: string[];
  /** What is in it, from the source. */
  contents: string | null;
  /** US list price in cents, or null when no source prints one. */
  msrpCents: number | null;
  source: { label: string; url: string };
}

const ICV2 = { label: "ICv2, Pokémon TCG 2027 release calendar", url: "https://icv2.com/articles/news/view/64116/pokemon-tcg-2027-product-release-calendar" };
const PHD_MARCH = { label: "PHD Games, 23 December 2026", url: "https://www.phdgames.com/2026/12/23/pokemon-tcg-mega-lucario-z-stacking-tin-wonderful-waters-mini-tin/" };

export const PRODUCT_RELEASES: ProductRelease[] = [
  { key: "valentines-box-2027", name: "Valentine’s Box", releaseDate: "2027-01-15", slugs: ["valentine-s-collection-box"], contents: null, msrpCents: 1499, source: ICV2 },
  { key: "pokemon-day-2027-collection", name: "Pokémon Day 2027 Collection", releaseDate: "2027-01-29", slugs: ["pokemon-day-2027-collection"], contents: null, msrpCents: 1499, source: ICV2 },
  {
    key: "mega-rayquaza-ex-premium-tournament-collection",
    name: "Mega Rayquaza ex Premium Tournament Collection",
    releaseDate: "2027-02-12",
    slugs: ["mega-rayquaza-ex-premium-tournament-collection"],
    contents: "8 booster packs, a foil Mega Rayquaza ex promo, 3 foil Trainer promos, the two-card Legendary Summit Stadium, 65 Dragon Shield sleeves and a deck box",
    msrpCents: 4999,
    source: { label: "PHD Games, 3 December 2026", url: "https://www.phdgames.com/2026/12/03/pokemon-tcg-mega-rayquaza-ex-premium-tournament-collection/" },
  },
  {
    key: "flowing-fists-build-battle-box",
    name: "Flowing Fists Build & Battle Box",
    releaseDate: "2027-02-20",
    slugs: ["flowing-fists-build-and-battle-box"],
    contents: "4 booster packs and a 40-card deck with one of four foil promos. Prerelease events use it from 23 January",
    msrpCents: 2199,
    source: { label: "PHD Games, 19 November 2026", url: "https://www.phdgames.com/2026/11/19/pokemon-tcg-mega-evolution-flowing-fists/" },
  },
  {
    key: "mega-lucario-z-ex-premium-collection",
    name: "Mega Lucario Z ex Premium Collection",
    releaseDate: "2027-03-06",
    slugs: ["mega-lucario-z-ex-premium-collection"],
    contents: "8 booster packs, a foil promo, an oversize lenticular card and a tech sticker",
    msrpCents: 3999,
    source: PHD_MARCH,
  },
  {
    key: "stacking-tin-q1-2027",
    name: "Stacking Tin Q1 2027",
    releaseDate: "2027-03-06",
    slugs: ["stacking-tin-q1-2027"],
    contents: "3 booster packs and 2 sticker sheets, in Mega Charizard X, Mega Charizard Y or Mega Gardevoir",
    msrpCents: 1499,
    source: PHD_MARCH,
  },
  {
    // Some calendars say 29 January; the distributor and the shops that print a date say 6 March.
    key: "wonderful-waters-mini-tin",
    name: "Wonderful Waters Mini Tin",
    releaseDate: "2027-03-06",
    slugs: ["wonderful-waters-mini-tin"],
    contents: "2 booster packs, a sticker sheet and an art card, in five designs",
    msrpCents: null,
    source: PHD_MARCH,
  },
];

/** How long a released product stays under "Just released" on the calendar. */
export const RECENT_PRODUCT_DAYS = 45;

const BY_SLUG = new Map(PRODUCT_RELEASES.flatMap((r) => r.slugs.map((s) => [s, r] as const)));

export const productRelease = (slug: string | null | undefined): ProductRelease | null => (slug ? BY_SLUG.get(slug) ?? null : null);

/** Is this product still a pre-order? Its own release day when it has one, else its set's. The one rule for every product label. */
export function isPreorderProduct(p: { slug?: string | null; setCode: string | null | undefined }, now: Date = new Date()): boolean {
  const own = productRelease(p.slug);
  return own ? own.releaseDate > now.toISOString().slice(0, 10) : isPreorderSet(p.setCode, now);
}

/** The products still to come (soonest first) and those out in the last RECENT_PRODUCT_DAYS days (newest first). */
export function productCalendar(today: string): { upcoming: ProductRelease[]; recent: ProductRelease[] } {
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - RECENT_PRODUCT_DAYS * 86_400_000).toISOString().slice(0, 10);
  const byDate = (a: ProductRelease, b: ProductRelease) => a.releaseDate.localeCompare(b.releaseDate);
  return {
    upcoming: PRODUCT_RELEASES.filter((r) => r.releaseDate > today).sort(byDate),
    recent: PRODUCT_RELEASES.filter((r) => r.releaseDate <= today && r.releaseDate >= since).sort(byDate).reverse(),
  };
}
