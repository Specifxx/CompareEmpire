// What makes PikaCompare its own site: it answers a gift-giver's question ("what should I buy a Pokémon fan, for this much,
// at this age?") instead of a collector's ("where is this box cheapest?"). Everything here is editorial rules over Dex's prices:
// budgets in each region's own money, age picks by kind of product, and one "what to buy today" score.
//
// No invented facts: no pack counts, no MSRPs, no release dates beyond Dex's own set list. Age picks are our suggestions and
// say so; Pokémon TCG product is sold for ages 6 and up.
import type { Product, RegionView } from "./data";
import type { Kind } from "./kinds";
import { REGION_LIST, type Region } from "./regions";

export type BudgetTier = "stocking-stuffers" | "small-gifts" | "medium-gifts" | "big-gifts" | "wow-gifts";

/** Upper bound of each tier in each region's own currency (whole units). The last tier has no cap. */
const CAPS: Record<Region, [number, number, number, number]> = {
  us: [15, 25, 50, 100],
  uk: [15, 20, 40, 80],
  ca: [20, 35, 70, 140],
  au: [25, 40, 80, 150],
  eu: [15, 25, 45, 90],
};

export const BUDGET_TIERS: BudgetTier[] = ["stocking-stuffers", "small-gifts", "medium-gifts", "big-gifts", "wow-gifts"];

export function tierRange(tier: BudgetTier, region: Region): [number, number | null] {
  const i = BUDGET_TIERS.indexOf(tier);
  const caps = CAPS[region];
  const lo = i === 0 ? 0 : caps[i - 1] * 100;
  const hi = i < caps.length ? caps[i] * 100 : null;
  return [lo, hi];
}

export function inTier(cents: number, tier: BudgetTier, region: Region): boolean {
  const [lo, hi] = tierRange(tier, region);
  return cents > lo && (hi == null || cents <= hi);
}

export type AgeGroup = "first-cards" | "kids" | "learn-to-play" | "teens-collectors";

export const AGE_KINDS: Record<AgeGroup, Kind[]> = {
  "first-cards": ["mini-tin", "tin", "pack", "collection"],
  kids: ["etb", "bundle", "collection", "build-battle", "tin"],
  "learn-to-play": ["deck", "build-battle", "etb"],
  "teens-collectors": ["box", "premium", "etb", "bundle"],
};

export interface Guide {
  slug: string;
  kind: "budget" | "age";
  tier?: BudgetTier;
  age?: AgeGroup;
  title: string; // region-free title ("Pokémon stocking stuffers")
  emoji: string;
  lede: string;
  tips: string[];
}

export const GUIDES: Guide[] = [
  {
    slug: "stocking-stuffers",
    kind: "budget",
    tier: "stocking-stuffers",
    title: "Pokémon stocking stuffers",
    emoji: "🧦",
    lede: "Small, cheap and fun to open: blisters, mini tins and single packs that fit in a stocking.",
    tips: [
      "A blister or a mini tin is a better stocking filler than a loose pack: there is usually a promo card or a tin to keep.",
      "Buy two or three small things rather than one: opening is the fun part.",
      "Check the store's delivery date before you order: small shops can be slow in the last week before Christmas.",
    ],
  },
  {
    slug: "small-gifts",
    kind: "budget",
    tier: "small-gifts",
    title: "Pokémon gifts on a small budget",
    emoji: "🎁",
    lede: "Tins, small collection boxes and booster bundles that look like a proper present without costing much.",
    tips: [
      "Tins and collection boxes come with something to keep (a tin, a promo card, sometimes a pin or a figure), not only packs.",
      "A booster bundle is just packs: great for an older fan who only wants to open, less so for a little one.",
      "Prices move daily. The price shown is the cheapest store with it in stock today.",
    ],
  },
  {
    slug: "medium-gifts",
    kind: "budget",
    tier: "medium-gifts",
    title: "Pokémon gifts in the middle",
    emoji: "⭐",
    lede: "The sweet spot for a birthday or Christmas: Elite Trainer Boxes, bigger collections and Build & Battle kits.",
    tips: [
      "An Elite Trainer Box is the classic gift: packs plus sleeves, dice and a storage box for the cards.",
      "Build & Battle boxes are made for playing: a ready deck to start with.",
      "If you are not sure which set, pick the newest one: that is what kids are talking about.",
    ],
  },
  {
    slug: "big-gifts",
    kind: "budget",
    tier: "big-gifts",
    title: "Big Pokémon gifts",
    emoji: "🎉",
    lede: "The main present: premium collections, Pokémon Center Elite Trainer Boxes and big bundles.",
    tips: [
      "Premium collections are made to look impressive under a tree: big boxes with figures, pins and promos.",
      "For a collector, a sealed product from a popular set can be one to keep sealed.",
      "Compare the eBay and TCGplayer rows too: sometimes a marketplace seller beats every store.",
    ],
  },
  {
    slug: "wow-gifts",
    kind: "budget",
    tier: "wow-gifts",
    title: "The wow Pokémon gift",
    emoji: "🏆",
    lede: "For the fan who has everything: booster boxes and Ultra-Premium Collections.",
    tips: [
      "A booster box is a lot of packs: perfect for a family opening session or a serious collector.",
      "Big sealed items sell out and come back: if a price looks high, check back tomorrow.",
      "Make sure it is English if the fan plays in English: every product here is English.",
    ],
  },
  {
    slug: "first-pokemon-cards",
    kind: "age",
    age: "first-cards",
    title: "First Pokémon cards (ages 6 to 8)",
    emoji: "🌱",
    lede: "For a young fan just starting out: things that are easy to open, come with a keepsake and do not cost much.",
    tips: [
      "Pokémon cards are sold for ages 6 and up. Our picks for little ones are small and have something to keep.",
      "Tins and collection boxes are easier to wrap and survive being carried around.",
      "A small binder or sleeves makes a nice extra: kids love sorting their cards.",
    ],
  },
  {
    slug: "gifts-for-kids",
    kind: "age",
    age: "kids",
    title: "Pokémon gifts for kids (ages 9 to 12)",
    emoji: "⚡",
    lede: "The age when trading, playing and opening all happen at once: Elite Trainer Boxes, bundles and Build & Battle kits.",
    tips: [
      "At this age most fans want the newest set: it is what their friends are opening.",
      "Elite Trainer Boxes are popular because they come with a box to keep the cards in.",
      "If they play at school or a club, a Build & Battle box gives them a deck to use.",
    ],
  },
  {
    slug: "learn-to-play",
    kind: "age",
    age: "learn-to-play",
    title: "Gifts to learn to play Pokémon",
    emoji: "🎲",
    lede: "Ready-to-play decks and kits for a fan who wants to battle, not only collect.",
    tips: [
      "A ready-made deck is the easiest start: open it and play.",
      "Two decks make a great gift for siblings or friends: they can play each other straight away.",
      "Build & Battle boxes are a step up: a starter deck to customise with packs.",
    ],
  },
  {
    slug: "teens-and-collectors",
    kind: "age",
    age: "teens-collectors",
    title: "Pokémon gifts for teens and collectors",
    emoji: "💎",
    lede: "For older fans and collectors: booster boxes, premium collections and the most wanted sets.",
    tips: [
      "Collectors care about the set: the newest sets and anniversary products are the most wanted right now.",
      "Some collectors keep products sealed. Ask before you open it for them!",
      "Compare the marketplace rows (eBay, TCGplayer) against the stores for big items.",
    ],
  },
];

export const GUIDE_BY_SLUG = new Map(GUIDES.map((g) => [g.slug, g]));

/** Days since the set came out (null: unknown set). */
function setAgeDays(p: Product, now: number): number | null {
  if (!p.releaseDate) return null;
  return Math.floor((now - Date.parse(p.releaseDate)) / 86_400_000);
}

/** How far under the region's typical store price the cheapest in-stock store is, 0..1 (0 when not under). */
export function saving(v: RegionView | undefined): number {
  if (!v?.cheapest || !v.median || v.median <= v.cheapest) return 0;
  return 1 - v.cheapest / v.median;
}

/**
 * The "what to buy today" score in one region: what Dex's shoppers open and buy, how many stores have it (easy to get before the
 * big day), how good today's price is against its usual one, and a nudge for the newest sets (what kids ask for).
 */
export function giftScore(p: Product, region: Region, now: number): number {
  const v = p.regions[region];
  if (!v?.cheapest) return -1;
  const age = setAgeDays(p, now);
  const fresh = age != null && age <= 150 ? 1.4 : age != null && age > 365 * 3 ? 0.6 : 1;
  const stores = Math.min(v.offers.length, 20) / 20;
  return (Math.log1p(p.popularity) + 1) * (1 + stores) * (1 + 1.5 * saving(v)) * fresh;
}

export function picksFor(products: Product[], region: Region, now: number, filter: (p: Product, v: RegionView) => boolean, n: number, maxPerKind = n): Product[] {
  const ranked = products
    .filter((p) => {
      const v = p.regions[region];
      return !!v?.cheapest && filter(p, v);
    })
    .sort((a, b) => giftScore(b, region, now) - giftScore(a, region, now));
  // A mix, not a wall of one thing: at most maxPerKind of each kind, then the rest by score if the mix runs short.
  const out: Product[] = [];
  const perKind = new Map<string, number>();
  for (const p of ranked) {
    if (out.length >= n) break;
    const c = perKind.get(p.kind) ?? 0;
    if (c >= maxPerKind) continue;
    perKind.set(p.kind, c + 1);
    out.push(p);
  }
  for (const p of ranked) {
    if (out.length >= n) break;
    if (!out.includes(p)) out.push(p);
  }
  return out;
}

/** A guide's picks in one region. */
export function guidePicks(g: Guide, products: Product[], region: Region, now: number, n = 18): Product[] {
  if (g.kind === "budget" && g.tier) return picksFor(products, region, now, (_, v) => inTier(v.cheapest!, g.tier!, region), n, Math.ceil(n / 3));
  const kinds = AGE_KINDS[g.age!];
  const capCents: Record<AgeGroup, number | null> = { "first-cards": 4000, kids: 9000, "learn-to-play": 6000, "teens-collectors": null };
  const cap = capCents[g.age!];
  // The caps are rough US-dollar sized ones: in each region the tier caps above scale them.
  const scale = { us: 1, uk: 0.8, ca: 1.4, au: 1.5, eu: 0.9 }[region];
  return picksFor(products, region, now, (p, v) => kinds.includes(p.kind) && (cap == null || v.cheapest! <= cap * scale), n, Math.ceil(n / 2));
}

/** Which guides a product shows up in (for the product page's "Good for" chips), in the region it is cheapest-known in. */
export function goodFor(p: Product, region: Region): Guide[] {
  const v = p.regions[region];
  if (!v?.cheapest) return [];
  return GUIDES.filter((g) => (g.kind === "budget" ? inTier(v.cheapest!, g.tier!, region) : AGE_KINDS[g.age!].includes(p.kind)));
}

/** Plain-words "what is this" for each kind: no counts, nothing that differs product to product. */
export const KIND_ABOUT: Record<Kind, string> = {
  "mini-tin": "A small metal tin with a few booster packs and usually a card or coin. Pocket sized, a classic stocking filler.",
  tin: "A collectible tin with booster packs and a promo card. The tin is handy for keeping cards in afterwards.",
  pack: "Booster packs, often in a blister with a promo card or a coin. Cheap, quick to open, easy to give.",
  collection: "A boxed collection: booster packs plus extras such as promo cards, a pin, a figure or an oversize card, depending on the box.",
  premium: "A big premium box with lots of packs and extras such as figures, pins and special promo cards. Made to impress.",
  etb: "An Elite Trainer Box: booster packs plus accessories for playing (card sleeves, dice, markers) and a sturdy box to store cards in.",
  bundle: "A booster bundle: a small box of booster packs, nothing else. Great value for a fan who loves opening packs.",
  box: "A booster box: a large sealed box of booster packs from one set. Perfect for collectors or a family opening session.",
  deck: "A ready-to-play deck (or a learn-to-play kit). Open it and start battling, no deck building needed.",
  "build-battle": "A Build & Battle box: a starter deck plus booster packs to customise it. Made for new players.",
};

export const ALL_REGIONS = REGION_LIST;
