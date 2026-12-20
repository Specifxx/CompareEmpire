import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleThumb, { articlePhotos } from "@/components/ArticleThumb";
import PerRegion from "@/components/PerRegion";
import { TileBody } from "@/components/ProductTile";
import { ARTICLE_BY_SLUG, ARTICLES, type Block } from "@/lib/articles";
import { catalogue, KIND_LABEL, type Kind } from "@/lib/data";
import { GUIDE_BY_SLUG, guidePicks, picksFor, saving } from "@/lib/gifts";
import { money } from "@/lib/regions";

export const dynamicParams = false;
export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const a = ARTICLE_BY_SLUG.get(params.slug);
  if (!a) return {};
  const img = articlePhotos(a.slug)[0];
  return { title: a.title, description: a.summary, alternates: { canonical: `/guides/${a.slug}` }, openGraph: img ? { images: [{ url: img }] } : undefined };
}

const NOW = Date.now();
const KINDS: Kind[] = ["mini-tin", "tin", "collection", "etb", "bundle", "build-battle", "box"];

function Live({ b }: { b: Block }) {
  const { products } = catalogue();
  if (!("live" in b)) return null;
  if (b.live === "cheapest-by-kind") {
    return (
      <PerRegion>
        {(r) => (
          <table className="prices kinds">
            <thead>
              <tr>
                <th>Box</th>
                <th>A popular one today</th>
                <th>From</th>
              </tr>
            </thead>
            <tbody>
              {KINDS.map((k) => {
                const p = picksFor(products, r, NOW, (x) => x.kind === k, 1)[0];
                const v = p?.regions[r];
                return p && v?.cheapest ? (
                  <tr key={k}>
                    <td className="who">{KIND_LABEL[k]}</td>
                    <td>
                      <a href={`/p/${p.slug}`}>{p.name}</a>
                    </td>
                    <td className="amt">{money(v.cheapest, r)}</td>
                  </tr>
                ) : null;
              })}
            </tbody>
          </table>
        )}
      </PerRegion>
    );
  }
  if (b.live === "deals") {
    return (
      <PerRegion className="grid">
        {(r) =>
          picksFor(products, r, NOW, (_p, v) => saving(v) >= 0.08 && v.offers.length >= 3, b.n * 4, 2)
            .sort((x, y) => saving(y.regions[r]) - saving(x.regions[r]))
            .slice(0, b.n)
            .map((p) => <TileBody key={p.id} p={p} region={r} />)
        }
      </PerRegion>
    );
  }
  const g = GUIDE_BY_SLUG.get(b.guide);
  if (!g) return null;
  return (
    <>
      <h2>
        Today&apos;s picks: <a href={`/gifts/${g.slug}`}>{g.title}</a>
      </h2>
      <PerRegion className="grid">{(r) => guidePicks(g, products, r, NOW, b.n).map((p) => <TileBody key={p.id} p={p} region={r} />)}</PerRegion>
    </>
  );
}

export default function Article({ params }: { params: { slug: string } }) {
  const a = ARTICLE_BY_SLUG.get(params.slug);
  if (!a) notFound();
  return (
    <article className="article-page">
      <nav className="crumbs">
        <a href="/">Home</a> › <a href="/guides">Guides</a>
      </nav>
      <h1>{a.title}</h1>
      <p className="lede">{a.summary}</p>
      <ArticleThumb slug={a.slug} />
      {a.blocks.map((b, i) =>
        "p" in b ? (
          <p key={i}>{b.p}</p>
        ) : "h" in b ? (
          <h2 key={i}>{b.h}</h2>
        ) : "list" in b ? (
          <ul key={i}>
            {b.list.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        ) : (
          <Live key={i} b={b} />
        ),
      )}
      <p className="fine">Prices are today&apos;s cheapest in-stock store price in your country, before delivery.</p>
    </article>
  );
}
