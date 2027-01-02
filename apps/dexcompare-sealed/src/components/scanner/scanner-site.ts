import type { ScannerSite } from "./ScannerPage";

// DexCompare's words, cards and screens for the scanner page. Facts are the app's own App Store text (TCGEmpire scanner-ios/store/listings.json);
// the cards are the ones data/cards/chase.json names.
const card = (id: number, name: string) => ({ name, img: `https://tcgplayer-cdn.tcgplayer.com/product/${id}_200w.jpg` });

export const SCANNER: ScannerSite = {
  site: "DexCompare",
  h1: "Pokémon card scanner",
  lead: "Point your iPhone at a Pokémon card. It finds the exact printing and shows what that card has been selling for.",
  now: { href: "/card-prices", label: "Look up a card price now" },
  tour: "From a shoebox to a binder you can price",
  steps: [
    { title: "Point it at a card", body: "It reads the name and the number. When two printings look alike, it shows you both.", screen: "scan", alt: "The scan screen: a Mimikyu card, found and priced" },
    { title: "Slip it into a binder", body: "Nine pockets a page, to flick through like a real one, with today's total on top.", screen: "collection", alt: "The binder screen: a nine-pocket page of cards and their total value" },
    { title: "Finish your sets", body: "More than 200 sets. See what you own, what is missing and what the rest would cost.", screen: "sets", alt: "The sets screen: each set with how many of its cards are owned" },
    { title: "Find any card", body: "Search by name and see every version of it, each with its own price.", screen: "search", alt: "The search screen: many versions of one card, each with its price" },
  ],
  cards: [
    card(246723, "Umbreon VMAX"), card(517045, "Charizard ex"), card(253266, "Gengar VMAX"), card(284137, "Giratina V"), card(590027, "Pikachu ex"), card(497606, "Magikarp"), card(451834, "Lugia V"),
    card(610516, "Umbreon ex"), card(246733, "Rayquaza VMAX"), card(534919, "Mew ex"), card(633031, "Team Rocket's Mewtwo ex"), card(623611, "Lillie's Clefairy ex"), card(550258, "Greninja ex"), card(567418, "Bulbasaur"),
  ],
  cardsTitle: "Every finish has its own price",
  cardsBody: "Normal, holo, reverse holo and 1st Edition are priced apart. You pick the one in your hand.",
  free: ["Unlimited scans", "No account and no subscription", "A nine-pocket binder, with its value", "Progress on more than 200 sets", "Spreadsheet export", "Cards are read on your phone; a picture is sent for a second look only if you say yes"],
  faq: [
    ["When can I get it?", "The iPhone app is built and is not in the App Store yet. The download button will show on this page the day it is. It is for iPhone only for now."],
    ["Where do the prices come from?", "They are TCGplayer market prices in US dollars: what a card has been selling for lately. The app gets a fresh list from DexCompare."],
    ["Can it tell a reverse holo from a normal card?", "You pick the finish on the result, and the price follows. Reprints can share one picture too, so the app shows you both when it is too close to call."],
    ["Does it work without a signal?", "Yes, for scanning. The card list is kept on your phone, and the card is read there."],
  ],
  screens: "1 January 2027",
  credit: "DexCompare is an independent price guide. It is not affiliated with, endorsed or sponsored by Nintendo, Creatures, GAME FREAK or The Pokémon Company.",
};
