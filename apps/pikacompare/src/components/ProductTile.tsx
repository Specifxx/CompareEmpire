// A product card: photo, name, the kind, and the region's cheapest in-stock store price (each region's own, never converted).
import type { Product } from "@/lib/data";
import { KIND_LABEL } from "@/lib/data";
import { saving } from "@/lib/gifts";
import { money, type Region } from "@/lib/regions";

export function TileBody({ p, region }: { p: Product; region: Region }) {
  const v = p.regions[region];
  const off = Math.round(saving(v) * 100);
  return (
    <a className="tile" href={`/p/${p.slug}`}>
      <div className="tile-img">{p.image ? <img src={p.image} alt="" loading="lazy" width={300} height={300} /> : <span className="noimg">🎁</span>}</div>
      <div className="tile-kind">{KIND_LABEL[p.kind]}</div>
      <div className="tile-name">{p.name}</div>
      {v?.cheapest ? (
        <div className="tile-price">
          <span className="from">from</span> <b>{money(v.cheapest, region)}</b>
          {off >= 8 ? <span className="save">{off}% under usual</span> : null}
        </div>
      ) : (
        <div className="tile-price muted">Check eBay and TCGplayer</div>
      )}
      <div className="tile-stores">{v?.offers.length ? `${v.offers.length} store${v.offers.length === 1 ? "" : "s"} in stock` : "\u00a0"}</div>
    </a>
  );
}

/** A grid of tiles, one grid per region (each region has its own picks). */
export function TileGrid({ byRegion }: { byRegion: Record<Region, Product[]> }) {
  return (
    <>
      {(Object.keys(byRegion) as Region[]).map((r) => (
        <div key={r} className={`rp rp-${r} grid`}>
          {byRegion[r].length ? byRegion[r].map((p) => <TileBody key={p.id} p={p} region={r} />) : <p className="muted">Nothing in stock in this price range today. Try another budget.</p>}
        </div>
      ))}
    </>
  );
}
