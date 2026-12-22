import type { Metadata } from "next";
import { PRODUCT_PAGES_IN_GOOGLE } from "@/lib/site";
import { notFound } from "next/navigation";
import PerRegion from "@/components/PerRegion";
import PriceTable from "@/components/PriceTable";
import SaveGift from "@/components/SaveGift";
import EbayStrip from "@/components/EbayStrip";
import { TileBody } from "@/components/ProductTile";
import { catalogue, KIND_LABEL } from "@/lib/data";
import { goodFor, KIND_ABOUT, picksFor, saving } from "@/lib/gifts";
import { money } from "@/lib/regions";

export const dynamicParams = false;
export function generateStaticParams() {
  return catalogue().products.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = catalogue().bySlug.get(params.slug);
  if (!p) return {};
  const us = p.regions.us?.cheapest;
  return {
    title: `${p.name}: is it a good gift?`,
    description: `${KIND_LABEL[p.kind]} from ${p.setName ?? "Pokémon TCG"}. ${us ? `From ${money(us, "us")} in the US today. ` : ""}What's in it, who it suits, and where it is cheapest.`,
    alternates: { canonical: `/p/${p.slug}` },
    robots: PRODUCT_PAGES_IN_GOOGLE ? undefined : { index: false, follow: true },
    openGraph: p.image ? { images: [{ url: p.image }] } : undefined,
  };
}

const NOW = Date.now();

export default function ProductPage({ params }: { params: { slug: string } }) {
  const { products, bySlug } = catalogue();
  const p = bySlug.get(params.slug);
  if (!p) notFound();
  return (
    <>
      <nav className="crumbs">
        <a href="/">Home</a> › <a href="/find">Gift finder</a> › <span>{KIND_LABEL[p.kind]}</span>
      </nav>
      <section className="product">
        <div className="product-img">{p.image ? <img src={p.image} alt={p.name} width={480} height={480} /> : <span className="noimg">🎁</span>}</div>
        <div className="product-info">
          <p className="kicker">
            {KIND_LABEL[p.kind]}
            {p.setName ? ` · ${p.setName}` : ""}
            {p.releaseDate ? ` · out since ${new Date(p.releaseDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })}` : ""}
          </p>
          <h1>{p.name}</h1>
          <PerRegion>
            {(r) => {
              const v = p.regions[r];
              const off = Math.round(saving(v) * 100);
              return v?.cheapest ? (
                <p className="headline">
                  <span className="from">Cheapest in stock today</span> <b>{money(v.cheapest, r)}</b>
                  <span className="muted">
                    {" "}
                    at {v.offers[0].storeName} · {v.offers.length} store{v.offers.length === 1 ? "" : "s"}
                  </span>
                  {off >= 8 ? <span className="save">{off}% under its usual price</span> : null}
                </p>
              ) : (
                <p className="headline muted">No store in your country has it in stock today: try the marketplaces below.</p>
              );
            }}
          </PerRegion>
          <SaveGift slug={p.slug} />
          <h2 className="h3">What is it?</h2>
          <p>{KIND_ABOUT[p.kind]} The exact contents are printed on the box and the store&apos;s page.</p>
          <PerRegion>
            {(r) => {
              const g = goodFor(p, r);
              return g.length ? (
                <p className="chips">
                  <span className="muted">Good for:</span>{" "}
                  {g.map((x) => (
                    <a key={x.slug} className="chip" href={`/gifts/${x.slug}`}>
                      {x.title}
                    </a>
                  ))}
                </p>
              ) : null;
            }}
          </PerRegion>
        </div>
      </section>
      <section>
        <h2>Where to buy it</h2>
        <PerRegion>{(r) => <PriceTable p={p} region={r} />}</PerRegion>
      </section>
      <EbayStrip p={p} />
      <section>
        <h2>Similar gifts</h2>
        <PerRegion className="grid">
          {(r) =>
            picksFor(products, r, NOW, (x) => x.kind === p.kind && x.slug !== p.slug, 4).map((x) => <TileBody key={x.id} p={x} region={r} />)
          }
        </PerRegion>
      </section>
    </>
  );
}
