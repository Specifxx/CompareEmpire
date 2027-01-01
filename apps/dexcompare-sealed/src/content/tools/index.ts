// The tools: small calculators and checkers at /<region>/tools/<slug>, each a standalone page with its own copy and FAQ, so a search for
// "pokemon card trade calculator" lands on a page that answers it. The registry is pure (no database, no React): the sitemap, the
// footer and the tests read it as it stands. The pages are src/app/[region]/tools; each tool's interactive part is a client component
// (src/components/tools/), so the page's copy, FAQ and links are in the server HTML a crawler reads.
//
// The writing rules are the guides' (src/content/guides/index.ts): nothing may match BANNED_COPY, no pull rates, no claims about
// what a card or product will be worth, and every fee figure comes from lib/fees.ts with the day it was checked.
import type { Region } from "../../lib/regions";
import { REGION_LIST } from "../../lib/regions";

export type ToolSlug = "card-value" | "set-checklist" | "is-this-a-good-price" | "value-checker" | "trade-calculator" | "selling-fee-calculator" | "grading-value-calculator" | "deck-builder";

export interface ToolFaq {
  q: string;
  a: string;
}

export interface Tool {
  slug: ToolSlug;
  /** The H1 and the <title> (with " | DexCompare" where it fits in 65 characters). */
  title: string;
  /**
   * The <title> when it should differ from the H1: the searched words first, then the question the page answers (Job D,
   * 2026-11-26, from the 23 Nov page scorecard's "fix" verdicts: /us/tools/trade-calculator at position 11 and
   * /us/tools/value-checker at 5.1, both with impressions and no click). The H1, breadcrumbs and chips keep `title`.
   */
  metaTitle?: string;
  /**
   * A region's own <title>, where its searchers add the country (Job D, 2026-11-26: /au/tools/selling-fee-calculator at position
   * 9.6 with 17 impressions and no click, the AU copy of a tool indexed in the US and AU). Wins over `metaTitle` in that region.
   */
  metaTitleIn?: Partial<Record<Region, string>>;
  /** Meta description and the index card's text: at most 160 characters. */
  description: string;
  /** The index card's eyebrow. */
  kicker: string;
  /** The answer in a sentence, under the H1. */
  lede: string;
  /** What the tool does and how to read it: the page's running copy, a paragraph each. */
  about: readonly string[];
  /** How to use it, step by step. */
  steps: readonly string[];
  faq: readonly ToolFaq[];
  /** The guides it pairs with (guide slugs; the page links the ones offered in the region). */
  guides: readonly string[];
  /** Editorial date (YYYY-MM-DD). */
  updated: string;
}

export const TOOLS: readonly Tool[] = [
  {
    slug: "card-value",
    title: "What is my Pokémon card worth?",
    metaTitle: "Pokémon card value lookup: what is my card worth?",
    description: "Type the number on your Pokémon card, such as 199/165, match the picture and see its market price today. Add the whole pile and get a total.",
    kicker: "Card value",
    lede: "Type the number printed on the card, pick the picture that matches, and see what it sells for today. Keep adding cards and the total adds up.",
    about: [
      "Every modern Pokémon card has a number in a bottom corner, such as 199/165. The first half is the card, the second half is the set it belongs to, so the two together usually point to one or two cards. That is quicker and safer than the name: there are dozens of Charizards, and they are worth very different amounts.",
      "The price is TCGplayer's market price in US dollars, worked out from what buyers recently paid there. Many cards come in more than one printing, such as holofoil and reverse holofoil, so each printing has its own price: look at whether the picture or the card around it shines.",
      "Market prices are for cards in near mint shape. Whitened edges, scratches, dents and creases all bring a card down, sometimes by more than half. Selling also costs fees and postage, so what reaches you is less than the total shown.",
    ],
    steps: [
      "Find the number in a bottom corner of the card, such as 4/102 or TG05/TG30, and type it in.",
      "Match the picture. If two cards share the number, add the name.",
      "Press the price of the printing you have to add it to your list.",
      "Repeat for the pile, then copy the list with its total.",
    ],
    faq: [
      { q: "How do I find out what my Pokémon card is worth?", a: "Type the number printed in its bottom corner, such as 199/165, and match the picture. The price shown is TCGplayer's market price today, which follows recent sales there." },
      { q: "My card has no number with a slash. What now?", a: "Promo cards often carry a code such as SWSH062 and some older cards have no total. Type the code or the card's name instead, and match the picture." },
      { q: "Which printing do I have?", a: "On a holofoil the picture shines. On a reverse holofoil the card around the picture shines. A normal card shines nowhere. Cards from 1999 may also carry a first edition stamp, which has its own price." },
      { q: "Does it cover Japanese cards?", a: "Not yet. The prices are for English cards, and the Japanese card with the same art sells for a different amount." },
      { q: "Is this what a shop would pay me?", a: "No. Shops pay less than market price because they have to resell the card. Selling it yourself brings you closer to the market price, before fees and postage." },
    ],
    guides: ["how-to-check-pokemon-card-value", "is-pokemon-card-grading-worth-it"],
    updated: "2027-01-01",
  },
  {
    slug: "set-checklist",
    title: "Pokémon set checklist and cost to complete",
    metaTitle: "Pokémon set checklists and what each set costs",
    description: "What every Pokémon set costs to complete today, and a checklist to tick off, print or copy that adds up the price of the cards you still need.",
    kicker: "Set checklist",
    lede: "Tick the cards you have and see what the rest of the set costs today. Print the list for your binder, or compare what every set costs to finish.",
    about: [
      "Collectors mean three things by a complete set. The main set is every card numbered up to the total printed on it, so 1 to 165 in a set numbered out of 165. Secret rares are numbered past that total and usually cost far more than everything else together. A master set adds every printing, such as the reverse holofoil of each common.",
      "Each price is TCGplayer's market price in US dollars for one near mint card. The totals are those prices added up, before shipping, and change with the day's prices. Where a card comes in several printings, the main and secret rare totals count the cheapest one. A card with no recent sale is left out of the total and counted beside it, never guessed.",
      "Buying single cards is the predictable way to finish a set: you know the cost before you start. Opening packs is for the fun of it, and the doubles can be traded. Most collectors open a little, then buy the cards they are missing.",
    ],
    steps: [
      "Pick your set and what you collect: the main set, secret rares too, or every printing.",
      "Tick the cards you have. Your ticks are kept in this browser.",
      "Read what the rest costs, and press Only what I need to see it card by card.",
      "Print the checklist, or copy the cards you need to share with a trade partner.",
    ],
    faq: [
      { q: "How much does it cost to complete a Pokémon set?", a: "It depends mostly on the secret rares. The main set of a recent expansion often costs less than one booster box as single cards, while adding the secret rares can take it into the hundreds or thousands. The table on this page shows today's figure for each set." },
      { q: "What is a master set?", a: "One of every card in every printing: the normal card, its holofoil or reverse holofoil and, in some sets, special ball patterns. Collectors differ on promos; this list holds the cards TCGplayer files under the set itself." },
      { q: "Can I print the checklist?", a: "Yes. Press Print and only the list goes to paper, in three columns, with your ticks. Choose Only what I need first to print a shopping list." },
      { q: "Is it cheaper to open boxes or buy the cards?", a: "For finishing a set, buying the single cards is nearly always the cheaper and surer way. A box gives you doubles and no promise of any card." },
      { q: "Where are my ticks saved?", a: "In this browser only. They stay when you come back on the same device, and go if you clear the site's data. Nothing is sent to us." },
    ],
    guides: ["how-to-check-pokemon-card-value", "cheapest-way-to-buy-pokemon-packs"],
    updated: "2027-01-01",
  },
  {
    slug: "is-this-a-good-price",
    title: "Is this a good price? Pokémon sealed link checker",
    description: "Paste a store's link to a Pokémon booster box, Elite Trainer Box or tin and see if it's a good price against every store we compare, in seconds.",
    kicker: "Price check",
    lede: "Paste the link to a sealed Pokémon product at any store and see how its price compares with the cheapest and the typical in-stock price today.",
    about: [
      "Found a box at a store and not sure the price is right? Paste the link to its product page. If it is one of the independent stores DexCompare reads, the checker finds that listing in our own records, reads the price we last saw there, and puts it beside the cheapest and the median in-stock price at every other store in the same region.",
      "The answer is one line: the cheapest we found, a fair price under what most stores ask, a typical price, or one you can beat, with how much less the cheapest store asks. Prices change, so the price we saw is filled in for you and you can type the one the page shows now.",
      "A link from eBay, Amazon, a marketplace or a store we don't read yet still works: the checker reads the product's name from the link, shows the matching products, and you type the price you see. We never open the page you paste; we only compare it with listings we already read.",
    ],
    steps: [
      "Copy the address of the store's product page (in a phone browser: Share, then Copy).",
      "Paste it into the box. The checker looks it up straight away.",
      "Read the verdict and the cheapest and median in-stock prices beside it.",
      "If the page shows a different price now, type it to check again.",
    ],
    faq: [
      { q: "Which links does it work with?", a: "Product pages at any independent store DexCompare reads in your region, and in other regions too (it compares with that store's own region). For eBay, Amazon and stores we don't read, it finds the product from the link's words and you type the price." },
      { q: "Do you open the page I paste?", a: "No. The checker only reads the store's address and the product's part of the link, then looks it up in the listings we already read from that store." },
      { q: "Why is the store's price different from the page?", a: "We read each store about once or twice a day, so a price can change in between. Type the price the page shows now and the verdict updates." },
      { q: "What counts as a good price?", a: "The cheapest in-stock price at the stores we compare, or within 1% of it. Under the median (the middle in-stock store price) is fair; about the median is typical; above it, you can usually pay less elsewhere." },
      { q: "Does it include shipping?", a: "No. Every price is the store's own listed price before shipping, the same way the rest of DexCompare compares them. Check postage at checkout." },
    ],
    guides: ["where-to-buy-pokemon-cards-online", "how-to-avoid-resealed-pokemon-products"],
    updated: "2026-11-08",
  },
  {
    slug: "value-checker",
    title: "Pokémon sealed value checker",
    metaTitle: "Pokémon Sealed Value Checker: Today's Store Prices",
    description: "Free Pokémon value checker for sealed product: see the cheapest in-stock store price, the median and price per pack for any booster box, ETB or bundle today.",
    kicker: "Value checker",
    lede: "Search any Pokémon TCG sealed product to see what independent stores charge for it today, and how a price you were quoted compares.",
    about: [
      "The value checker reads the same data as the rest of DexCompare: every independent store we track in your region, read twice a day, with each store's own listed price and whether it has the product in stock. Search a booster box, Elite Trainer Box, bundle, tin or collection, and it shows the cheapest in-stock price, the median of the stores that have it in stock, how many stores have it, and what a single booster pack works out to inside it.",
      "Type a price into the box under the result and the checker tells you where that price sits: under the cheapest store, between the cheapest and the median, or above what most stores ask. That makes it useful when a friend offers you a box, a local shop quotes a price, or a marketplace listing looks cheap: you can see in a few seconds what the same product costs from a store right now.",
      "Sealed product only. For a single card, check recent sold listings on eBay or a card marketplace instead; our guide on checking a card's value walks through how. The checker never guesses what a product will be worth later: it reports what stores ask today, and says when they were last checked.",
    ],
    steps: [
      "Pick your region at the top of the site: prices are in its currency.",
      "Search the product by set and type, such as “Surging Sparks booster box”.",
      "Read the cheapest in-stock price, the median and the price per pack.",
      "Optional: type the price you were offered to see how it compares.",
    ],
    faq: [
      { q: "Where do the prices come from?", a: "From the independent online stores DexCompare reads in your region, twice a day. Each price is the store's own listed price, excluding shipping, and the result says when the stores were last checked." },
      { q: "What does the median mean here?", a: "The middle price of the stores that have the product in stock today. Half of those stores ask less and half ask more. It needs at least two stores in stock; with fewer, the checker shows the cheapest price alone." },
      { q: "Can it value a single card?", a: "No. DexCompare compares sealed product: booster boxes, Elite Trainer Boxes, bundles, tins and collections. For a single card, look at recent sold listings for the same card in the same condition." },
      { q: "Does a price under the median mean it is a good buy?", a: "It means it is cheaper than most stores ask today. Check the seller, the shipping cost and the shrink-wrap before you pay, especially when a price is far below every store's." },
      { q: "Why is a product missing?", a: "The checker lists products that at least one store in your region has in stock or that two or more stores list. A product no store we track sells in your region won't appear." },
    ],
    guides: ["how-to-check-pokemon-card-value", "cheapest-way-to-buy-pokemon-packs", "pokemon-booster-box-vs-etb-value"],
    updated: "2026-10-21",
  },
  {
    slug: "trade-calculator",
    title: "Pokémon card trade calculator",
    metaTitle: "Pokémon Card Trade Calculator: Is Your Trade Fair?",
    description: "Free Pokémon card trade calculator: total both sides of a trade, see who is ahead in money and percent, and check a shop's store credit trade-in offer.",
    kicker: "Trade calculator",
    lede: "List what you give and what you get, with a value for each, and see straight away whether the trade is even and by how much.",
    about: [
      "A trade is only fair if both sides agree on what each card or product is worth. The calculator keeps the arithmetic out of the way: add each item you are giving and each item you are getting, with a quantity and a value, and it totals both sides, shows the difference in your currency and as a percentage of the bigger side, and tells you which side is ahead.",
      "Shops that take cards for store credit usually offer a percentage of what they think a card sells for. Set the credit rate and the calculator shows what your side is worth in credit, so you can compare a trade-in with selling the cards yourself. Pair it with the selling-fee calculator to see what the same cards would leave you after eBay's fees.",
      "Use values you can stand behind: the cheapest in-stock store price for sealed product (the value checker shows it), and recent sold listings in the same condition for single cards. The calculator doesn't fetch card prices or judge what anything is worth; it adds up the numbers both traders agree on. Nothing you type leaves your browser.",
    ],
    steps: [
      "Add every item you are giving: a name, how many, and the value of one.",
      "Add every item you are getting in the same way.",
      "Read the totals, the difference and which side is ahead.",
      "For a store trade-in, set the credit rate the shop offers.",
    ],
    faq: [
      { q: "What value should I use for each card?", a: "One both traders accept. For sealed product, the cheapest price at a store that has it in stock is a fair reference; for single cards, recent sold listings for the same card and condition are better than asking prices." },
      { q: "What counts as an even trade?", a: "That is for the two traders to agree. The calculator shows the gap in money and as a percentage of the bigger side, so a small gap is easy to settle with a little cash or one more card." },
      { q: "How does the store credit rate work?", a: "Shops that buy cards usually offer store credit at a percentage of their own value for a card, and a lower percentage in cash. Enter the shop's credit percentage to see what your side becomes in credit." },
      { q: "Is my list saved anywhere?", a: "Only in your own browser, so it is still there if you reload the page. Nothing is sent to DexCompare." },
    ],
    guides: ["how-to-check-pokemon-card-value", "is-pokemon-card-grading-worth-it"],
    updated: "2026-10-21",
  },
  {
    slug: "selling-fee-calculator",
    title: "Pokémon card selling fee calculator",
    metaTitle: "eBay Fee Calculator for Pokémon Cards: What You Keep",
    metaTitleIn: { au: "eBay Fee Calculator Australia: Pokémon Card Sales" },
    description: "Free eBay fee calculator for Pokémon cards and sealed product: eBay's fees on a sale and what you keep after postage, at eBay's published rates or your own.",
    kicker: "Selling fees",
    lede: "Enter the sale price and postage to see eBay's final value fee, the per-order fee, and what the sale leaves you after your own costs.",
    about: [
      "eBay takes a final value fee on the whole amount the buyer pays, postage included, plus a small fee per order. The calculator applies eBay's published rates for Pokémon cards and sealed product (in Australia and the US) to your sale, then subtracts what you paid for postage and for the item, so you see the money that is actually left.",
      "Rates depend on the seller. In Australia, eBay lets Australia-based sellers with up to A$25,000 in sales a year sell for free, and Pro plans pay by tier; in the US, card games pay a different rate with a Basic Store or higher. Pick the preset that matches you, or choose Custom and type the rate from your Seller Hub. Every preset says the day we checked eBay's page and links to it.",
      "Comparing a sale with a trade-in? The trade calculator shows what a shop's store credit offer is worth, and the value checker shows what stores charge for a sealed product today, which is the ceiling most buyers will compare your price with.",
    ],
    steps: [
      "Choose the preset that matches how you sell, or Custom.",
      "Enter the item price and the postage you charge the buyer.",
      "Enter what the postage costs you and what you paid for the item.",
      "Read the fees, what eBay pays you and what you keep.",
    ],
    faq: [
      { q: "Does eBay charge its fee on postage?", a: "Yes. eBay's final value fee is a percentage of the total the buyer pays, which includes the postage you charge (and, in the US, sales tax). The calculator includes postage for that reason." },
      { q: "Do private sellers in Australia pay eBay fees?", a: "eBay's Australian fee page says Australia-based sellers with up to A$25,000 in sales over the past 12 months can sell for free. Above that, or on a Pro plan, fees apply. Check your own rate in Seller Hub." },
      { q: "Why does my fee differ from the calculator's?", a: "Your plan, store subscription, category, promotions and any optional listing upgrades all change it. Use Custom with the rate your Seller Hub shows to match your account exactly." },
      { q: "When were these rates checked?", a: "Each preset shows the date we read eBay's fee page and links to it. eBay changes its fees from time to time, so confirm before you price a big sale." },
    ],
    guides: ["ebay-vs-australian-stores-pokemon-fees", "is-pokemon-card-grading-worth-it", "how-to-check-pokemon-card-value"],
    updated: "2026-10-21",
  },
  {
    slug: "grading-value-calculator",
    title: "Pokémon card grading value calculator",
    // Job D (2026-11-29, AM loop), from the 23 Nov page scorecard's "enrich" verdict: /us/tools/grading-value-calculator at position
    // 28 with 11 impressions and no click. Searchers ask the question, so the <title> leads with it; the page now also prints eBay's
    // dated card-game rates and starts the US selling fee on eBay US's published rate (src/app/[region]/tools/[tool]/page.tsx).
    metaTitle: "Is Grading Worth It? Pokémon Card Grading Calculator",
    description: "Free Pokémon card grading calculator: is grading worth it? See what each grade leaves you after fees and postage, and the graded price you need to break even.",
    kicker: "Grading maths",
    lede: "Compare selling a card raw with grading it first: see what each grade would leave you after costs, and the graded price you need to break even.",
    about: [
      "Grading costs money before it earns any: the grading company's fee, postage and insurance both ways, and the selling fees on the graded sale. The calculator puts those costs next to what the card sells for ungraded, then shows what each grade you think likely would leave you, and the graded sale price you need just to match selling it raw.",
      "You supply every number, because every number depends on your card and your grader. Use recent sold listings for the same card, raw and in each grade, and the price list of the grading service and tier you would use. Enter your own estimate of how likely each grade is and the calculator shows a weighted average outcome, so a card that only pays off at the top grade is easy to spot.",
      "Sealed product is the other side of the hobby, and the one DexCompare compares: if the card came out of packs you are still buying, the cheapest-per-pack page shows what each pack costs today. Pair this with the selling-fee calculator for the eBay side of a sale.",
    ],
    steps: [
      "Enter what the card sells for ungraded, and the selling fee rate you pay.",
      "Enter the grading fee and the postage and insurance, both ways.",
      "For each grade, enter what that grade sells for and how likely you think it is.",
      "Read each grade's result, the weighted average and the break-even price.",
    ],
    faq: [
      { q: "When is grading worth it?", a: "When the graded price you can realistically get, after the grading fee, postage both ways and selling fees, beats what the card sells for raw. The calculator shows that break-even price, so you can compare it with recent sold listings." },
      { q: "Does the calculator know grading fees or card prices?", a: "No. Fees change by company, tier and declared value, and card prices change all the time, so every number is yours. Use your grader's current price list and recent sold listings." },
      { q: "What does the weighted average mean?", a: "Each grade's result multiplied by how likely you think that grade is, added up. If you think a 10 is unlikely, the average shows what grading is worth across all the grades you could get, not just the best one." },
      { q: "Should sealed product be graded?", a: "Sealed product isn't graded like cards. For booster boxes and Elite Trainer Boxes, what matters is an intact factory seal; our guide on resealed product says what to check." },
    ],
    guides: ["is-pokemon-card-grading-worth-it", "how-to-check-pokemon-card-value", "how-to-avoid-resealed-pokemon-products"],
    updated: "2026-10-21",
  },
  {
    slug: "deck-builder",
    title: "Pokémon TCG deck builder and list checker",
    description: "Build or paste a Pokémon TCG deck list, count Pokémon, Trainers and Energy, and check it against the 60-card and four-copy rules before you play.",
    kicker: "Deck builder",
    lede: "Build a deck card by card, or paste a list from Pokémon TCG Live, and check it has 60 cards and no more than four copies of any card.",
    about: [
      "A Standard deck has exactly 60 cards, and no more than four copies of a card with the same name, except basic Energy. The deck builder counts as you go: add cards under Pokémon, Trainer or Energy with how many of each, and it keeps the running total, the split between the three sections and a warning on any card over the limit.",
      "Already have a list? Paste it in the usual export format, a count then the card name then the set code and number on each line, with the section headings Pokémon, Trainer and Energy, as Pokémon TCG Live and most deck sites export it. The builder reads it into the three sections, and you can edit it and copy the clean list back out. Your deck stays in your browser.",
      "It checks the counts and the copy limit, not which cards are legal in the current format or the one-per-deck cards such as ACE SPECs: check those against the rotation and the card text. Building from sealed? A Build & Battle Box is made for a first deck, and the cheapest-per-pack page shows the cheapest way into a set's cards today.",
    ],
    steps: [
      "Add a card: its name, how many, and its section.",
      "Or paste a list from Pokémon TCG Live and press Read list.",
      "Fix anything flagged: the total must be 60, four copies at most.",
      "Copy the clean list to import it back into Pokémon TCG Live.",
    ],
    faq: [
      { q: "How many cards are in a Pokémon TCG deck?", a: "Exactly 60 in Standard and Expanded play. The builder counts every section and flags a deck that is over or under." },
      { q: "How many copies of one card can a deck have?", a: "Four of any card with the same name, except basic Energy, which has no limit. Some cards, such as ACE SPECs, have a lower limit printed on them; the builder doesn't know card text, so check those yourself." },
      { q: "Which list format can I paste?", a: "The usual export: each line a count, the card name, then the set code and collector number, under the headings Pokémon, Trainer and Energy. Lines it can't read are listed so you can fix them." },
      { q: "Does it check which cards are legal?", a: "No. It checks counts and the four-copy rule. Format legality changes with each rotation, so check the current Standard list before an event." },
    ],
    guides: ["pokemon-build-and-battle-box", "cheapest-way-to-buy-pokemon-packs", "pokemon-sealed-products-explained"],
    updated: "2026-10-21",
  },
];

export const TOOL_BY_SLUG: ReadonlyMap<string, Tool> = new Map(TOOLS.map((t) => [t.slug, t]));

/** Every tool is offered in every region (each page reads its region's currency, prices and eBay site). */
export function toolRegions(_t: Tool): Region[] {
  return REGION_LIST.map((r) => r.region);
}

/**
 * The regions where Google is asked to index a tool (Job D, 2026-11-24, from the 23 Nov page scorecard: /uk/tools/trade-calculator,
 * /ca/tools and /au/tools/deck-builder ranked past page 3 with no clicks and no visits). A calculator works the same in every
 * region, so four indexed copies of it compete with each other: one copy is indexed, the US (US-first, 2026-11-22). Two tools read
 * the region itself and keep a second copy: the fee calculator in AU (eBay's AU fee presets, lib/fees.ts) and the value checker in
 * AU (Bing's top page on 2026-11-08, via /card-value). Every copy stays live and linked for visitors; the rest are noindex, out of
 * the sitemap and out of hreflang. Always a subset of INDEXED_DETAIL_REGIONS.
 */
export const TOOL_INDEX_REGIONS: Readonly<Record<ToolSlug, readonly Region[]>> = {
  "card-value": ["us"],
  "set-checklist": ["us"],
  "is-this-a-good-price": ["us"],
  "value-checker": ["us", "au"],
  "trade-calculator": ["us"],
  "selling-fee-calculator": ["us", "au"],
  "grading-value-calculator": ["us"],
  "deck-builder": ["us"],
};

/** Is this tool's copy in this region the one Google indexes? */
export const toolIndexed = (region: string, t: Pick<Tool, "slug">): boolean => (TOOL_INDEX_REGIONS[t.slug] as readonly string[]).includes(region);

/** The tools index (/<region>/tools) is indexed where at least one tool is. */
export const toolsIndexIndexed = (region: string): boolean => TOOLS.some((t) => toolIndexed(region, t));

export const toolHref = (region: Region, slug: ToolSlug) => `/${region}/tools/${slug}`;

/** The <title>: " | DexCompare" when it still fits in 65 characters. */
/** The words a tool's <title> is built from in a region: its own title there, else `metaTitle`, else the H1. */
export function toolTitleIn(t: Tool, region: Region): string {
  return t.metaTitleIn?.[region] ?? t.metaTitle ?? t.title;
}

export function toolMetaTitle(title: string): string | { absolute: string } {
  return title.length + " | DexCompare".length <= 65 ? title : { absolute: title };
}
