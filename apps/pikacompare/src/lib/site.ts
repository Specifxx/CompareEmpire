/** Product pages mirror DexCompare's catalogue, so they stay out of Google; turn on only with the owner. */
export const PRODUCT_PAGES_IN_GOOGLE = false;

export const SITE = {
  name: "PikaCompare",
  domain: "pikacompare.com",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://pikacompare.com",
  tagline: "Pokémon card gifts, priced for parents.",
  // IN GOOGLE (owner, 2026-12-20 evening: "strong blog posts that are indexed"): the home page, gift guides, parent guides and
  // About are indexable and in the sitemap. Product pages and the gift finder stay noindex, follow: they list the same products
  // and prices DexCompare already serves to Google (`PRODUCT_PAGES_IN_GOOGLE`). tests/rules.test.ts pins it.
  indexable: true,
  disclaimer:
    "PikaCompare is an independent price guide. It is not affiliated with, endorsed or sponsored by Nintendo, The Pokémon Company, Creatures or GAME FREAK. Pokémon and its trademarks belong to their owners. Product photos are TCGplayer's and the stores' own.",
};
