import { inSeason } from "./black-friday";
import { openPreorderGuides } from "./preorder-guides";
import { menuSets } from "./release";
import { isRegion, type Region } from "./regions";
import { SERIES_ORDER, SET_BY_CODE, SETS } from "./sets";
import { sectionHref, type SectionKey } from "./site";
import { slugify } from "./sealed-title";

export type NavItem = { href: string; label: string };
export type NavGroup = { title: string; links: NavItem[] };

/**
 * Every place the site goes, grouped the way a buyer looks for it: what kind of product, which set, where the value is, and the rest.
 * The phone menu (components/MobileMenu.tsx) draws this list; the desktop sidebar that drew it too is gone (2026-11-13: the header is
 * the one navigation, and its menus are in components/ShopMenu.tsx). Static (sets from lib/sets.ts, newest released first by release.ts featureOrder, never a pre-order first):
 * no read, no page that doesn't exist. Owner, 2026-10-28: navigation from the first page, no "Continue to <region>" step first.
 */
export function navGroups(region: Region, today: string = new Date().toISOString().slice(0, 10), listed?: ReadonlySet<string> | null): NavGroup[] {
  const s = (key: SectionKey, label: string): NavItem => ({ href: sectionHref(region, key), label });
  const type = (slug: string, label: string): NavItem => ({ href: `/${region}/type/${slug}`, label });
  const sets = menuSets(8, today, listed)
    .map((c) => SET_BY_CODE.get(c)!)
    .map((set) => ({ href: `/${region}/sets/${set.slug}`, label: set.releaseDate > today ? `${set.name} (pre-order)` : set.name }));
  return [
    {
      title: "Shop by product",
      links: [
        s("boosterBoxes", "Booster boxes"),
        s("etbs", "Elite Trainer Boxes"),
        type("pokemon-center-elite-trainer-boxes", "Pokémon Center ETBs"),
        s("bundles", "Booster bundles"),
        s("upcs", "Ultra-Premium Collections"),
        type("collections", "Collections & boxes"),
        s("tins", "Tins"),
        type("booster-packs", "Booster packs"),
        s("japanese", "Japanese boxes"),
        s("pokemon", "Shop by Pokémon"),
        s("sealed", "All sealed"),
        s("merch", "Merch, games & LEGO"),
      ],
    },
    // Single cards, a group of their own (owner, 2027-01-02: "dex compares shouldn't just be like a sealed product website").
    {
      title: "Single cards",
      links: [
        { href: "/card-prices", label: "Card prices" },
        { href: "/card-prices/pokemon", label: "Cards by Pokémon" },
        { href: "/card-prices/movers", label: "Rising and falling cards" },
        { href: `/${region}/chase-cards`, label: "Chase cards" },
        { href: `/${region}/tools/card-value`, label: "What is my card worth?" },
        { href: `/${region}/tools/set-checklist`, label: "Set checklists and costs" },
      ],
    },
    // An open pre-order hub leads the sets (lib/preorder-guides.ts; gone on release day).
    { title: "Sets", links: [...openPreorderGuides(today, region).map(({ set }) => ({ href: `/${region}/preorders/${set.slug}`, label: `${set.name} pre-orders` })), ...sets, s("sets", "Every set")] },
    // By series (era): the other way a collector browses sets. Each goes to its block on the sets page, only for a series with a set listed here.
    {
      title: "Sets by series",
      links: SERIES_ORDER.filter((series) => SETS.some((x) => x.series === series && (!listed || listed.has(x.code)))).map((series) => ({ href: `/${region}/sets#${slugify(series)}`, label: series })),
    },
    {
      title: "Deals & stock",
      links: [
        s("deals", "Deals"),
        ...(inSeason(today) ? [s("blackFriday", "Black Friday"), s("cyberMonday", "Cyber Monday")] : []),
        s("perPack", "Cheapest per pack"),
        s("thisWeek", "This week"),
        s("backInStock", "Back in stock"),
        s("priceMoves", "Price moves"),
        s("market", "The market this week"),
        s("boxValue", "Is a box worth opening?"),
        s("outOfPrint", "Older sets in stock"),
      ],
    },
    {
      title: "More",
      links: [{ href: "/collection", label: "My collection" }, { href: "/premium", label: "Premium: back-in-stock alerts" }, s("releases", "Release calendar"), { href: "/events", label: "Events near you" }, { href: "/card-scanner", label: "Card scanner" }, s("guides", "Buying guides"), s("tools", "Tools"), s("daily", "Price Duel game"), { href: "/giveaway", label: "Giveaway" }, s("stores", "Where to buy"), { href: "/creators", label: "Creators" }, { href: "/forum", label: "Community forum" }],
    },
  ];
}

/** The same link in another region: "/us/deals" → "/au/deals". Links outside a region ("/about") are left alone. Pure. */
export function retargetHref(href: string, to: Region): string {
  const m = /^\/([a-z]{2})(?=\/|$|\?|#)/.exec(href);
  return m && isRegion(m[1]) ? `/${to}${href.slice(m[0].length)}` : href;
}

/** navGroups built for one region, moved to another (the pages with no region of their own follow the visitor's in the browser). */
export function retargetGroups(groups: NavGroup[], to: Region): NavGroup[] {
  return groups.map((g) => ({ ...g, links: g.links.map((l) => ({ ...l, href: retargetHref(l.href, to) })) }));
}
