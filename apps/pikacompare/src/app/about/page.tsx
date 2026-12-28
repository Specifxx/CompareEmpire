import type { Metadata } from "next";
import { catalogue } from "@/lib/data";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "How PikaCompare works", alternates: { canonical: "/about" } };

export default function About() {
  const c = catalogue();
  return (
    <article className="article-page">
      <h1>How PikaCompare works</h1>
      <p className="lede">A gift finder for people buying Pokémon cards for someone else: parents, grandparents, aunts, uncles and friends.</p>
      <h2>Where the prices come from</h2>
      <p>
        PikaCompare is a sister site of <a href="https://dexcompare.io/" rel="nofollow">DexCompare</a>, the price comparison site for Pokémon collectors.
        Both use the same daily read of {c.storeCount} independent card stores. DexCompare lists every product for collectors; PikaCompare
        picks the {c.products.length} English products a family would give and sorts them by budget and age.
      </p>
      <h2>What a price means</h2>
      <ul>
        <li>A store price is that store&apos;s price for a product it had in stock at its last read, in its own currency. We never convert prices.</li>
        <li>Delivery, and sales tax in the US and Canada, are added at the store&apos;s checkout.</li>
        <li>eBay rows are real new Buy It Now listings checked in the last day, or a search with our own labelled estimate.</li>
        <li>Amazon rows are links only: Amazon shows its own price.</li>
        <li>TCGplayer is a US marketplace and prices in US dollars.</li>
      </ul>
      <h2>How we earn</h2>
      <p>
        Some links (eBay, TCGplayer, Amazon) are affiliate links: if you buy, we may earn a small commission at no cost to you. They are marked
        Ad and never decide which store is cheapest. Store links go straight to the store.
      </p>
      <h2>The small print</h2>
      <p>{SITE.disclaimer}</p>
    </article>
  );
}
