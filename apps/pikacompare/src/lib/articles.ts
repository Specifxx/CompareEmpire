// PikaCompare's own guides: written for a parent or gift-giver, not a collector, each answering one question with live prices
// from today's data (never copied from DexCompare's guides). Every guide shows real product photos (network rule, 2026-12-18):
// `photoKinds` picks today's most wanted in-stock product of each kind, TCGplayer's own photo, hotlinked.
import type { Kind } from "./data";
import type { StoryStop } from "./story";

export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { live: "cheapest-by-kind" }
  | { live: "picks"; guide: string; n: number }
  | { live: "deals"; n: number }
  | { live: "pack-by-set" }
  | { live: "pack-by-box" }
  | { shelf: string[] } // product names, drawn with TCGplayer's own photos
  | { figures: { show: string; label: string }[] }
  | { timeline: StoryStop[] }
  | { see: string; before: string }; // a line that ends in a link to another guide

export interface Article {
  slug: string;
  title: string;
  summary: string;
  photoKinds: Kind[];
  blocks: Block[];
}

export const ARTICLES: Article[] = [
  {
    slug: "how-much-is-a-pack-of-pokemon-cards",
    title: "How much is a pack of Pokémon cards? What parents pay in 2027",
    summary: "About $5 for 2026's regular sets, and $8 to $13 for the ones everybody wants. See today's cheapest pack of every recent set, and which box is cheaper per pack.",
    photoKinds: ["pack", "bundle", "etb"],
    blocks: [
      { shelf: ["Delta Reign Booster Pack", "Pitch Black Booster Pack", "30th Celebration Booster Pack", "Prismatic Evolutions Booster Pack", "Ascended Heroes Booster Pack"] },
      { p: "Two packs can hang side by side, look almost the same, and cost $5 and $13. Nobody has made a mistake. The price depends on which set the pack comes from, and that's the one thing the front of the shelf rarely explains." },
      { figures: [
        { show: "$4.95", label: "cheapest loose pack in the US from a regular 2026 set, 29 December" },
        { show: "$13", label: "cheapest loose pack of Prismatic Evolutions, the same day" },
        { show: "$4.17", label: "a pack of the newest set when you buy the box of six" },
      ] },
      { h: "What does one pack cost today?" },
      { p: "This is the cheapest single pack of each recent set at a store in your country, as long as at least three stores have it. It's the number to keep in your head at the shop." },
      { live: "pack-by-set" },
      { h: "Why do some packs cost twice as much?" },
      { p: "A regular set arrives every few months, comes in every kind of box, and sits on the shelf at dozens of stores. The four regular sets of 2026 up to November all had a pack for about $5 in the US on 29 December. Special sets such as Prismatic Evolutions, Ascended Heroes and 30th Celebration are never sold as a big booster box, and the cards in them are the ones collectors chase. More people want them, so stores ask more." },
      { p: "Age matters too. Destined Rivals was a regular set in May 2025, and Phantasmal Flames came out that November. On the same day their cheapest US packs were $8 and $10.50. A set doesn't always get cheaper by waiting." },
      { p: "For a child who just wants to open something, the $5 pack is as much fun as the $13 one. Spend more only if they've asked for that set by name." },
      { h: "Is a box cheaper than single packs?" },
      { p: "Often, but not always. Here's the newest set with enough stores to compare, with each box divided by the number of packs inside it: 6 in a booster bundle, 9 in an Elite Trainer Box, 4 in a Build & Battle Box and 36 in a booster box." },
      { live: "pack-by-box" },
      { p: "An Elite Trainer Box and a Build & Battle Box usually look dear on this list. That's because you're also paying for the other things in the box: sleeves, dice and a storage box in one, a ready-to-play deck in the other. If the packs are all your child cares about, look at the bundle first." },
      { p: "Postage can undo all of this. One $5 pack with $5 delivery is a $10 pack, so buy a few things together or pick them up in store." },
      { h: "How many packs should I buy?" },
      { list: [
        "A small treat: one or two packs of a regular set. About the price of a magazine.",
        "A birthday from a friend: a booster bundle or a tin. Six packs is a good ten minutes of opening.",
        "The main present: an Elite Trainer Box, so there's something to keep afterwards.",
        "A party: one regular pack per child, plus a few spare. Count heads before you look at a booster box.",
      ] },
      { h: "When does the next set come out?" },
      { p: "If your child is counting down to something in early 2027, it's probably one of these. The dates and US list prices come from ICv2's release calendar and the distributor PHD Games." },
      { timeline: [
        { when: "15 January 2027", title: "Valentine's Box", text: "A small seasonal box with a $14.99 list price." },
        { when: "29 January 2027", title: "Pokémon Day 2027 Collection", text: "Also $14.99. It's made for Pokémon Day on 27 February and reaches shops four weeks before." },
        { when: "6 February 2027", title: "Flowing Fists, the next set", text: "New packs, bundles and Elite Trainer Boxes. This is the one they'll be opening at school.", soon: true },
        { when: "20 February 2027", title: "Flowing Fists Build & Battle Box", text: "Four packs and a 40-card deck, with a $21.99 list price.", soon: true },
        { when: "6 March 2027", title: "New tins", text: "Stacking Tins at $14.99 with three packs, and Wonderful Waters Mini Tins with two.", soon: true },
      ] },
      { h: "What should make me walk away?" },
      { list: [
        "A regular pack at special-set money. If the list above says $5 and the shelf says $10, order it instead.",
        "Loose packs at a market stall or from a private seller, with no way to return them.",
        "A new, sealed pack far below every store on this page.",
      ] },
      { see: "avoid-fake-pokemon-cards", before: "Not sure a pack is real? Read" },
      { h: "What we'd do" },
      { p: "Ask which set they want. If they say \"any\", buy the newest regular set as a booster bundle and stop there. If they name a special set, compare the price above before you go to the shop, and don't pay for more packs than they'll open that day." },
    ],
  },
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
      { see: "how-much-is-a-pack-of-pokemon-cards", before: "Prices differ a lot between sets, so check" },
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
  {
    slug: "pokemon-cards-by-age",
    title: "Pokémon cards by age: what to buy a 5, 8, 11 or 14 year old",
    summary: "What children actually do with Pokémon cards at each age, and the box that fits, with today's cheapest in-stock prices.",
    photoKinds: ["mini-tin", "build-battle", "etb"],
    blocks: [
      { p: "Pokémon cards are sold as one game for everyone, but a five-year-old and a fourteen-year-old use them very differently. Younger children sort, swap and look at the pictures; older ones play the game, chase particular cards and care which set a pack comes from. Buying for how the child uses the cards matters more than the price." },
      { h: "Ages 4 to 6: things to hold and keep" },
      { p: "At this age the fun is opening something and owning it. A tin or a mini tin works well: a few packs and a box to keep cards in. Collection boxes with a figure or a big card are popular because there is something to play with even after the packs are open. Small children bend cards, so do not spend big here." },
      { live: "picks", guide: "first-pokemon-cards", n: 3 },
      { h: "Ages 7 to 10: swapping and starting to play" },
      { p: "This is when cards go to school and get traded. Most children start to learn the game, so a box with things for playing helps: an Elite Trainer Box has packs plus card sleeves, dice and markers, and a Build & Battle box comes with enough to build a first deck. If they already play, a booster bundle simply gives more packs." },
      { live: "picks", guide: "gifts-for-kids", n: 3 },
      { h: "Ages 11 and up: sets and collecting" },
      { p: "Older children and teenagers usually know which set they want, often the newest one. Ask them, or look for the most recent set that is in stock. Bigger boxes make sense here: a booster box is a lot of packs from one set, and premium collections are for the fan who wants the special card inside." },
      { live: "picks", guide: "teens-and-collectors", n: 3 },
      { h: "A quick rule of thumb" },
      { list: [
        "If they ask for 'Pokémon cards' and nothing more: a tin (younger) or an Elite Trainer Box (older).",
        "If they name a set: buy a product from that set; the box type matters less.",
        "If they say they want to play: a Build & Battle box or a ready-to-play deck.",
        "If you are unsure of the age group, the gift guides by budget are a safe place to start.",
      ] },
    ],
  },
  {
    slug: "learn-pokemon-card-game-with-kids",
    title: "How to start playing the Pokémon card game with your child",
    summary: "You do not need to know the rules to get started. What to buy first, and the easiest way to learn together.",
    photoKinds: ["build-battle", "deck", "etb"],
    blocks: [
      { p: "Many parents buy cards and then discover the child wants someone to play with. The good news is that the Pokémon Trading Card Game is designed to be learned in an afternoon, and the products for beginners do most of the work for you." },
      { h: "What you need to play" },
      { p: "Each player needs a deck of 60 cards, built around a few Pokémon plus the energy and helper cards that power them. Booster packs on their own are random, so a pile of opened packs rarely makes a working deck. That is why the beginner products exist." },
      { list: [
        "Ready-to-play decks: a complete deck straight out of the box. The simplest way for two people to play at once (buy two).",
        "Build & Battle boxes: packs plus a set of cards that together make a deck, made for a first deck of your own.",
        "Elite Trainer Box: packs plus sleeves, dice and markers. Great once there are a few cards to build from.",
      ] },
      { h: "Learning together" },
      { list: [
        "Start with two ready-made decks and play with the cards face up, talking through each turn.",
        "The official Pokémon TCG Live app for phones and computers has a free tutorial that teaches the turn step by step.",
        "Many local game stores run free beginner days; ask the store where you bought the cards.",
        "Do not worry about rare cards while learning: any card that does something is useful.",
      ] },
      { live: "picks", guide: "learn-to-play", n: 6 },
      { h: "Keeping it fair between siblings" },
      { p: "Opening packs is random, so one child can get better cards than another. Ready-to-play decks avoid arguments because both decks are complete and roughly even. Packs can be a treat once everyone has a deck." },
    ],
  },
  {
    slug: "where-to-buy-pokemon-cards",
    title: "Card store, eBay, TCGplayer or Amazon: where should parents buy Pokémon cards?",
    summary: "The same box can cost very different amounts. How each kind of shop works and when to use it.",
    photoKinds: ["etb", "bundle", "collection"],
    blocks: [
      { p: "A sealed Pokémon product is the same box wherever it is sold, but the price and the risk are not. Here is how the four kinds of shop on PikaCompare differ." },
      { h: "Independent card stores" },
      { p: "Hobby and game stores that sell through their own websites. They are often the cheapest for sealed product, they sell the real thing, and many offer local pickup. Stock changes quickly before Christmas and new releases. Every store row on PikaCompare is a store we have seen in stock recently, sorted by price." },
      { h: "TCGplayer" },
      { p: "A large US marketplace of card sellers. Useful when stores have sold out, and prices are competitive. Look at the seller's rating and where they ship from." },
      { h: "eBay" },
      { p: "Anyone can sell on eBay, so you find everything there, including boxes the stores no longer have. Check that the listing says new and sealed, the seller has plenty of good feedback, and the photos show the real item. Pay through eBay so you are covered if something goes wrong." },
      { h: "Amazon" },
      { p: "Handy for fast delivery and easy returns. The seller is not always Amazon itself: look for 'Ships from and sold by Amazon' or a well-rated seller, and compare the price with the stores here first. We never show a price for Amazon that Amazon itself has not given us." },
      { h: "The cheapest box today, by type" },
      { live: "cheapest-by-kind" },
      { p: "Delivery is not included in the prices we show, so a store that is slightly dearer but ships free can work out cheaper. Check the total at checkout." },
    ],
  },
  {
    slug: "pokemon-card-deals-today",
    title: "Pokémon card deals today: boxes selling under the typical store price",
    summary: "Products where one store is well under the typical price the other stores charge today, updated every day.",
    photoKinds: ["etb", "bundle", "collection"],
    blocks: [
      { p: "Prices for the same Pokémon box move around between stores and over the weeks. Each day we compare the cheapest in-stock price for every product with the typical (middle) price across all the stores that have it. These are the products, sold by at least three stores, where the cheapest store is furthest under that typical price right now." },
      { live: "deals", n: 12 },
      { h: "How to tell a real deal" },
      { list: [
        "A deal here means one store is cheaper than the typical store price today. It is a store price, not a marketplace one.",
        "Prices exclude delivery; a cheap box with expensive postage may not be a deal.",
        "Good deals sell out. If one is gone, check the next store in the price table.",
        "A price far below every store, anywhere, is a reason to be careful, not excited.",
      ] },
      { p: "This page changes every day as the prices do. Open a product to see every store, cheapest first." },
    ],
  },
  {
    slug: "keep-pokemon-cards-safe",
    title: "How kids can keep Pokémon cards safe: sleeves, binders and boxes",
    summary: "Cards bend, get wet and go missing. Simple, cheap ways to look after a collection, and the gift boxes that come with storage.",
    photoKinds: ["etb", "tin", "mini-tin"],
    blocks: [
      { p: "Most children keep their cards in a pile, a pocket or a shoebox. That is fine for everyday cards, but the ones they care about will last much longer with a little protection, and it saves tears later." },
      { h: "The basics" },
      { list: [
        "Sleeves: thin plastic covers, one per card. The cheapest protection there is, and needed for playing anyway.",
        "Binder: a folder with plastic pocket pages. Lets children show their collection without handling every card.",
        "Deck box: a small box that holds one sleeved deck, for taking cards to school or a friend's house.",
        "Storage box: the long cardboard boxes stores sell, for the bulk of everyday cards.",
      ] },
      { h: "Gifts that already include storage" },
      { p: "Several gift boxes come with somewhere to keep the cards. An Elite Trainer Box includes sleeves and a sturdy box with dividers, and tins and mini tins are a keepsake box once the packs are open. Giving one of these means the cards have a home from day one." },
      { live: "picks", guide: "gifts-for-kids", n: 6 },
      { h: "Habits that help" },
      { list: [
        "Keep cards away from drinks, sun and damp.",
        "Hold cards by the edges and do not use rubber bands on them.",
        "Put the favourite cards in a sleeve straight after opening the pack.",
      ] },
    ],
  },
  {
    slug: "pokemon-pack-opening-party",
    title: "Plan a Pokémon pack opening party (without overspending)",
    summary: "A birthday or holiday idea kids love: everyone opens packs together. What to buy and how to make it fair.",
    photoKinds: ["bundle", "pack", "box"],
    blocks: [
      { p: "Opening packs together is one of the most fun things to do with Pokémon cards, and it works for a birthday party, a sleepover or a family holiday. The trick is buying packs at a good price and keeping it fair." },
      { h: "What to buy" },
      { list: [
        "Booster bundles: a small box of packs and nothing else, usually the most packs for the money in gift-sized boxes.",
        "A booster box: many packs from one set, good for a bigger group or a whole family.",
        "Mini tins as party bags: a few packs in a tin each child takes home.",
      ] },
      { live: "picks", guide: "small-gifts", n: 6 },
      { h: "Keeping it fair" },
      { list: [
        "Give everyone the same number of packs.",
        "Take turns opening one pack each, so nobody finishes early.",
        "Set up a trading table afterwards: children swap duplicates for cards they want.",
        "A small prize for the funniest or strangest card means everyone can win, not just the luckiest.",
      ] },
      { h: "Budget" },
      { p: "Work out the number of children and packs first, then compare the boxes above against loose packs in the price tables. Bigger boxes usually cost less per pack, but only buy one if you will open it all." },
      { see: "how-much-is-a-pack-of-pokemon-cards", before: "For the price of one pack of every recent set, see" },
    ],
  },
];

export const ARTICLE_BY_SLUG = new Map(ARTICLES.map((a) => [a.slug, a]));
