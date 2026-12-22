// A gift guide's picture: a real product photo (TCGplayer's own, hotlinked) of one of today's picks, a different product for each
// guide where there is one. Never a drawing or an emoji (owner, 2026-12-18: every guide shows a real product).
import { catalogue } from "@/lib/data";
import { GUIDES, guidePicks } from "@/lib/gifts";

let photos: Map<string, string> | null = null;

export function guidePhotos(): Map<string, string> {
  if (photos) return photos;
  const { products } = catalogue();
  const out = new Map<string, string>();
  const used = new Set<string>();
  const kinds = new Set<string>();
  const now = Date.now();
  for (const g of GUIDES) {
    const picks = guidePicks(g, products, "us", now, 18).filter((p) => p.image);
    const p = picks.find((x) => !used.has(x.image!) && !kinds.has(x.kind)) ?? picks.find((x) => !used.has(x.image!)) ?? picks[0];
    if (!p?.image) continue;
    out.set(g.slug, p.image);
    used.add(p.image);
    kinds.add(p.kind);
  }
  return (photos = out);
}

export default function GuidePhoto({ slug }: { slug: string }) {
  const src = guidePhotos().get(slug);
  return <span className="card-photo">{src ? <img src={src} alt="" loading="lazy" width={200} height={150} /> : null}</span>;
}
