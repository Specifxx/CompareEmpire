export const SITE = {
  name: "PikaCompare",
  domain: "pikacompare.com",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://pikacompare.com",
  tagline: "Pokémon card gifts, priced for parents.",
  // NOT IN GOOGLE YET (owner, 2026-12-20): every page is noindex, follow and there is no sitemap. The site grows from Reddit and
  // Instagram first; ask the owner before flipping this, and only once it has enough content of its own (tests/noindex.test.ts).
  indexable: false,
  disclaimer:
    "PikaCompare is an independent price guide. It is not affiliated with, endorsed or sponsored by Nintendo, The Pokémon Company, Creatures or GAME FREAK. Pokémon and its trademarks belong to their owners. Product photos are TCGplayer's and the stores' own.",
};
