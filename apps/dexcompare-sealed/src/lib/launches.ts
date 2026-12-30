import type { Launch } from "./launch-cards";

/** The sets with a card gallery now. Flowing Fists is built from Japan's Aura Seeker, on sale since 27 November 2026: its cards stand in,
 *  marked as Japanese prints, until TCGplayer lists the English card of the same name and rarity. */
export const LAUNCHES: readonly Launch[] = [
  {
    slug: "flowing-fists",
    groups: [
      { category: 3, group: 24955 },
      { category: 85, group: 24956, tag: "Japanese print, from Aura Seeker" },
    ],
    fields: { colour: "CardType", type: ["Stage", "CardType"], kind: "rarity", stats: [["HP", "{} HP"]], text: ["Description", "Attack 1", "Attack 2", "Attack 3"] },
    top: ["Mega Hyper Rare", "Mega Ultra Rare", "Special Illustration Rare", "Special Art Rare", "Illustration Rare", "Art Rare", "Ultra Rare", "Super Rare", "Double Rare"],
    until: "2027-03-05",
  },
];
