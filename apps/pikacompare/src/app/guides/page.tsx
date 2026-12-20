import type { Metadata } from "next";
import ArticleThumb from "@/components/ArticleThumb";
import { ARTICLES } from "@/lib/articles";

export const metadata: Metadata = { title: "Guides for parents and gift-givers", alternates: { canonical: "/guides" } };

export default function Guides() {
  return (
    <>
      <h1>Guides for parents and gift-givers</h1>
      <p className="lede">Short, plain-words answers to the questions people ask before buying Pokémon cards for someone else.</p>
      <div className="cards">
        {ARTICLES.map((a) => (
          <a key={a.slug} className="card article" href={`/guides/${a.slug}`}>
            <ArticleThumb slug={a.slug} />
            <b>{a.title}</b>
            <span>{a.summary}</span>
          </a>
        ))}
      </div>
    </>
  );
}
