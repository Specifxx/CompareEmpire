// The hero's hand: five of today's gifts per region, fanned in 3D on lit cards, each with that region's cheapest in-stock store price.
// Lazy photos: a browser never asks for the ones in the regions it hides.
import type { CSSProperties } from "react";
import type { Product } from "@/lib/data";
import { money, type Region } from "@/lib/regions";

export default function HeroHand({ byRegion }: { byRegion: Record<Region, Product[]> }) {
  return (
    <>
      {(Object.keys(byRegion) as Region[]).map((r) => {
        const all = byRegion[r];
        const shown = all.slice(0, all.length >= 5 ? 5 : all.length >= 3 ? 3 : 0);
        const mid = (shown.length - 1) / 2;
        return shown.length ? (
          <ul key={r} role="list" className={`rp rp-${r} show-hand`} aria-label="Gifts to buy today">
            {shown.map((p, n) => (
              <li key={p.id} style={{ "--i": n - mid, "--a": Math.abs(n - mid) } as CSSProperties}>
                <a href={`/p/${p.slug}`} className="show-card">
                  <img src={p.image!.replace("_in_1000x1000.jpg", "_400w.jpg")} alt={p.name} width={240} height={240} loading="lazy" decoding="async" />
                  <span className="show-name">{p.name}</span>
                  <span className="show-price">{money(p.regions[r]!.cheapest!, r)}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null;
      })}
    </>
  );
}
