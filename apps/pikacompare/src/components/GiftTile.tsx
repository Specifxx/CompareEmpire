"use client";
// A product card drawn in the browser (the finder and the gift list), the same card as ProductTile.
import type { GiftItem } from "@/lib/gift-item";
import { KIND_LABEL } from "@/lib/kinds";
import { money, type Region } from "@/lib/regions";

export default function GiftTile({ it, r }: { it: GiftItem; r: Region }) {
  const price = it.p[r];
  const stores = it.c[r] ?? 0;
  return (
    <a className="tile" href={`/p/${it.s}`}>
      <div className="tile-img">{it.i ? <img src={it.i} alt="" loading="lazy" width={300} height={300} /> : null}</div>
      <div className="tile-kind">{KIND_LABEL[it.k]}</div>
      <div className="tile-name">{it.n}</div>
      {price ? (
        <div className="tile-price">
          <span className="from">from</span> <b>{money(price, r)}</b>
        </div>
      ) : (
        <div className="tile-price muted">Out of stock today</div>
      )}
      <div className="tile-stores">{stores ? `${stores} store${stores === 1 ? "" : "s"} in stock` : "\u00a0"}</div>
    </a>
  );
}
