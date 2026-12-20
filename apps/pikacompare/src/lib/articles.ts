// PikaCompare's own guides: written for a parent or gift-giver, not a collector, each answering one question with live prices
// from today's data (never copied from DexCompare's guides). Every guide shows real product photos (network rule, 2026-12-18):
// `photoKinds` picks today's most wanted in-stock product of each kind, TCGplayer's own photo, hotlinked.
import type { Kind } from "./data";

export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { live: "cheapest-by-kind" }
  | { live: "picks"; guide: string; n: number };

export interface Article {
  slug: string;
  title: string;
  summary: string;
  photoKinds: Kind[];
  blocks: Block[];
}

export const ARTICLES: Article[] = [
  {
    slug: "pokemon-cards-for-parents",
    title: "Pokémon cards for parents: what to buy, and what it all means",
    summary: "Elite Trainer Box? Booster bundle? A plain-words guide to the boxes on the shelf and which one to pick.",
    photoKinds: ["etb", "mini-tin", "collection"],
    blocks: [
      { p: "If a child has asked for Pokémon cards and the shelf looks like a wall of shiny boxes, this is for you. Every box contains booster packs: sealed packs of random cards. What changes is how many packs, and what extras come with them." },
      { h: "The boxes, from smallest to biggest" },
      { list: [
        "Packs and blisters: one or a few booster packs, often with a promo card. Cheap and quick to open.",
        "Mini tins and tins: packs in a metal tin the child can keep cards in.",
        "Collection boxes: packs plus extras such as a promo card, a pin, a figure or a big card, depending on the box.",
        "Elite Trainer Box (ETB): packs plus sleeves, dice and markers for playing, in a sturdy storage box. The classic present.",
        "Booster bundle: a small box of packs and nothing else. The most packs for the money, but nothing to keep.",
        "Booster box: a big sealed box of packs from one set, for collectors or a family opening session.",
      ] },
      { live: "cheapest-by-kind" },
      { h: "Which set?" },
      { p: "Each product belongs to a set (a collection of cards released together). If you are unsure, pick the newest set in stock: it is the one kids are opening at school. Every product on PikaCompare is English and already released, so it can be under the tree on time." },
      { h: "Where to buy" },
      { p: "Independent card stores are often the cheapest and sell the real thing. eBay and TCGplayer are marketplaces of many sellers: good for prices and for things the stores have sold out of, but check the seller. Amazon is handy for fast delivery; check that the seller is Amazon or a well-rated shop." },
      { live: "picks", guide: "gifts-for-kids", n: 6 },
    ],
  },
  {
    slug: "which-pokemon-box-to-buy",
    title: "ETB, bundle, tin or collection: which Pokémon box should I buy?",
    summary: "The most popular gift boxes side by side, each with a popular example and its cheapest in-stock price today.",
    photoKinds: ["etb", "bundle", "tin"],
    blocks: [
      { p: "Most Pokémon gifts are one of a handful of boxes. Here is a popular example of each, what it costs today at the cheapest store that has it in stock, and who each kind suits." },
      { live: "cheapest-by-kind" },
      { h: "Pick by the child, not the price" },
      { list: [
        "Loves opening packs: a booster bundle. Nothing else in the box, so the money goes on packs.",
        "Plays with friends, or wants to start: an Elite Trainer Box or a Build & Battle box. Both come with things for playing.",
        "Younger, or collects everything: a tin or a collection box, which come with something to keep.",
        "A serious collector: ask which set they want. Collectors care about the set more than the box.",
      ] },
      { live: "picks", guide: "medium-gifts", n: 6 },
    ],
  },
  {
    slug: "avoid-fake-pokemon-cards",
    title: "How to avoid fake Pokémon cards when you buy a gift",
    summary: "Fakes exist, mostly on marketplaces. Five simple checks before you pay.",
    photoKinds: ["pack", "collection", "etb"],
    blocks: [
      { p: "Counterfeit Pokémon products are out there, mostly sold through marketplaces and social media. A child usually notices: the cards feel wrong and the packs do not look like their friends'. These checks keep you safe." },
      { list: [
        "Compare the price: a sealed box far cheaper than every store on this page is a warning sign.",
        "Buy from real stores where you can. Every store on PikaCompare sells through its own website.",
        "On eBay, look for sellers with lots of good feedback and real photos of the item, and pay through eBay.",
        "Check the packaging: blurry printing, spelling mistakes and missing shrink-wrap are red flags.",
        "Keep the receipt: a real store will help if something is wrong.",
      ] },
      { p: "The prices we show for each product are what several stores charge today, so you can see straight away whether a deal is too good to be true." },
      { live: "picks", guide: "small-gifts", n: 6 },
    ],
  },
  {
    slug: "last-minute-pokemon-gifts",
    title: "Last-minute Pokémon gifts that are still in stock",
    summary: "Running late? Products that many stores have in stock right now, so one of them can still deliver.",
    photoKinds: ["etb", "mini-tin", "build-battle"],
    blocks: [
      { p: "In the last days before a birthday or Christmas, stock matters more than a few dollars. These picks are in stock at several stores in your country today." },
      { h: "Tips when time is short" },
      { list: [
        "Check the store's delivery estimate on its own page before you order.",
        "A store near you may offer pickup: look for it at checkout.",
        "Amazon can be quick; check the seller and the delivery date it shows.",
        "Wrapping a tin or an ETB is easy, and they look like a real present.",
      ] },
      { live: "picks", guide: "medium-gifts", n: 9 },
    ],
  },
];

export const ARTICLE_BY_SLUG = new Map(ARTICLES.map((a) => [a.slug, a]));
