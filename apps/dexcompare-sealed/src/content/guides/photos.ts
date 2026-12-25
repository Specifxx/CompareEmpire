// Every guide's real product photos (owner, 2026-12-18: "make sure all the guides we output have an image thumbnail of an actual
// product or card or item ... a requirement for any guide or blog we write in the future"): one to three TCGplayer product ids of
// the boxes, ETBs, bundles or collections the guide is about (from data/public/products.json, hotlinked from TCGplayer's CDN, never
// copied). They are the guide's link preview (photoOg) and its thumbnail whenever no live product photo is open in the region.
// tests/guide-photos.test.ts fails a guide without an entry: add one with every new guide.
export const GUIDE_PHOTOS: Record<string, readonly number[]> = {
  "how-many-packs-in-pokemon-products": [712094, 712102, 712097],
  "booster-box-vs-etb-vs-booster-bundle": [712094, 712102, 712097],
  "are-pokemon-booster-boxes-worth-it": [712094, 712097, 712099],
  "pokemon-sealed-products-explained": [712094, 712102, 704169],
  "pokemon-tcg-msrp": [712094, 712102, 712097],
  "how-to-preorder-pokemon-tcg": [712094, 712102, 712097],
  "whats-in-a-pokemon-elite-trainer-box": [712102, 712104],
  "pokemon-center-etb-vs-elite-trainer-box": [712104, 712102],
  "cheapest-way-to-buy-pokemon-packs": [712094, 712097, 712102],
  "where-to-buy-pokemon-cards-online": [712094, 712102, 712097],
  "pokemon-black-friday-2026": [712094, 712102, 712097],
  "pokemon-boxing-day-sales-2026": [712094, 712102, 712097],
  "pokemon-after-christmas-sales-2026": [712094, 712102, 712097],
  "how-to-avoid-resealed-pokemon-products": [712094, 712102, 712097],
  "pokemon-build-and-battle-box": [712101, 712097, 712102],
  "where-to-buy-pokemon-cards-australia": [712094, 712102, 712097],
  "pokemon-mega-evolution-sealed-price-guide": [644298, 644279, 644362],
  "pokemon-chaos-rising-vs-perfect-order": [684444, 684450, 684456],
  "pokemon-booster-box-vs-etb-value": [712094, 712102, 712104],
  "is-pokemon-card-grading-worth-it": [712099, 712094, 712102],
  "how-to-check-pokemon-card-value": [712094, 712102, 712097],
  "ebay-vs-australian-stores-pokemon-fees": [712094, 712102, 712097],
  "pokemon-tcg-market-wrap": [712094, 712102, 712097],
  "pokemon-tcg-2026-in-sets": [712094, 712102, 712097],
  "cheapest-pokemon-booster-box": [712094],
  "pokemon-booster-box-price-australia": [712094],
  "delta-reign-booster-box-price": [712094, 712102, 712097],
  "phantasmal-flames-booster-box-price": [654137, 654136, 654160],
  "destined-rivals-booster-box-price": [624679, 624676, 625670],
  "black-bolt-booster-box-price": [630686, 630431],
  "astral-radiance-booster-box-price": [265519, 265527],
  "brilliant-stars-booster-box-price": [256141, 256138],
  "surging-sparks-booster-box-price": [565606, 565630, 679564],
  "pitch-black-booster-box-price": [692939, 692947, 692942],
  "chaos-rising-booster-box-price": [684444, 684450, 684456],
  "perfect-order-booster-box-price": [672394, 672401, 672396],
  "journey-together-booster-box-price": [610931, 610930, 610953],
  "paradox-rift-booster-box-price": [512821, 512815, 512820],
  "twilight-masquerade-booster-box-price": [543846, 543845, 543852],
  "temporal-forces-booster-box-price": [536225, 532848, 541017],
  "lost-origin-booster-box-price": [277324, 277335, 278819],
  "delta-reign-chase-cards": [712094, 712102, 712097],
  "delta-reign-card-list": [712094, 712102, 712097],
  "delta-reign-elite-trainer-box": [712102, 712094, 712097],
  "delta-reign-booster-box-vs-etb": [712094, 712102, 712097],
  "pitch-black-chase-cards": [692939, 692947, 692942],
  "best-pokemon-elite-trainer-boxes-australia": [712102, 712104],
  "best-pokemon-booster-boxes-to-buy": [712094, 672394, 684444],
  "best-pokemon-elite-trainer-boxes-to-buy": [712102, 684450, 672401],
  "pokemon-tcg-gift-guide-australia": [712097, 712102, 735958],
  "pokemon-tcg-christmas-gift-guide": [712097, 712102, 735958],
  "pokemon-tcg-stocking-stuffers": [712099, 712093, 735958],
  "best-pokemon-tcg-product-for-beginners": [704187, 712101, 712097],
  "flowing-fists-vs-delta-reign": [735045, 712094, 735050],
  "pokemon-case-vs-booster-boxes": [712096, 712103, 712094],
  "flowing-fists-booster-box-vs-etb": [735045, 735050, 735066],
  "pokemon-day-2027-collection": [736404, 668590],
  "flowing-fists-mega-lucario-z": [735045, 735050, 735066],
  "30th-celebration-chase-cards": [704143, 704171, 704190],
  "30th-celebration-price-per-pack": [704143, 704171, 696613],
  "30th-celebration-ultra-premium-collection-day-vs-night": [704190, 704191],
  "will-30th-celebration-etb-triple": [704143, 704144, 704190],
  "pokemon-ultra-premium-collections-compared": [704190, 654213, 656997],
  "chaos-rising-chase-cards": [684444, 684450, 684456],
  "perfect-order-chase-cards": [672394, 672401, 672396],
  "ascended-heroes-chase-cards": [668496, 668541, 692541],
  "phantasmal-flames-chase-cards": [654137, 654136, 654160],
  "mega-evolution-chase-cards": [644298, 644279, 644362],
  "pokemon-legendary-stadium-cards": [712094, 712102, 712097],
  "every-mega-evolution-pokemon-ex": [644298, 644279, 644362],
  "jensen-huang-nvidia-pokemon-card-prices": [712094, 712102, 712099],
  "pokemon-booster-box-prices-by-country": [712094],
};

export function guidePhotoUrls(slug: string): string[] {
  return (GUIDE_PHOTOS[slug] ?? []).map((id) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`);
}

/** A guide's link preview: its first real product photo (TCGplayer's 1000-pixel square), or null. */
export function photoOg(slug: string, alt: string): { url: string; width: number; height: number; alt: string } | null {
  const url = guidePhotoUrls(slug)[0];
  return url ? { url, width: 1000, height: 1000, alt } : null;
}
