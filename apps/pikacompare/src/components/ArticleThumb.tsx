// A guide's thumbnail: real product photos (TCGplayer's own, hotlinked) of today's most wanted product of each of its kinds.
import { catalogue } from "@/lib/data";
import { ARTICLE_BY_SLUG } from "@/lib/articles";

export function articlePhotos(slug: string): string[] {
  const a = ARTICLE_BY_SLUG.get(slug);
  if (!a) return [];
  const { products } = catalogue();
  const out: string[] = [];
  for (const k of a.photoKinds) {
    const p = products.find((x) => x.kind === k && x.image && !out.includes(x.image));
    if (p?.image) out.push(p.image);
  }
  return out;
}

export default function ArticleThumb({ slug }: { slug: string }) {
  const photos = articlePhotos(slug);
  return (
    <div className="thumb">
      {photos.map((src) => (
        <img key={src} src={src} alt="" loading="lazy" width={120} height={120} />
      ))}
    </div>
  );
}
