// A product as the browser pages (the finder, the gift list) carry it: short keys, every region's own price, no request needed.
import type { Product } from "./data";
import type { Kind } from "./kinds";
import type { Region } from "./regions";

export interface GiftItem {
  s: string;
  n: string;
  k: Kind;
  i: string | null;
  p: Partial<Record<Region, number>>;
  c: Partial<Record<Region, number>>;
}

export function giftItem(p: Product): GiftItem {
  const views = Object.entries(p.regions) as [Region, Product["regions"][Region]][];
  return {
    s: p.slug,
    n: p.name,
    k: p.kind,
    i: p.image,
    p: Object.fromEntries(views.flatMap(([r, v]) => (v?.cheapest ? [[r, v.cheapest]] : []))),
    c: Object.fromEntries(views.flatMap(([r, v]) => (v?.offers.length ? [[r, v.offers.length]] : []))),
  };
}
