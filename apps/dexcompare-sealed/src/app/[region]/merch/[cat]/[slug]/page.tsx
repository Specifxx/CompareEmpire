import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AMAZON_PRICE_DISCLAIMER } from "@/components/AmazonPrice";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { MerchGrid } from "@/components/merch/MerchGrid";
import { MerchPriceRows } from "@/components/merch/MerchPriceRows";
import { merchRows } from "@/components/merch/merch-rows";
import { Section } from "@/components/Section";
import { MERCH_CATEGORY_BY_SLUG, MERCH_ITEM_BY_SLUG } from "@/content/merch";
import { dayMonthYear } from "@/lib/format";
import { merchByCat, merchPath, merchProductKey, orderMerch } from "@/lib/merch";
import { merchAmazonCell, merchAmazonFor } from "@/lib/merch-amazon";
import { merchClicks, merchEbayFor } from "@/lib/merch-data";
import { regionOrNotFound } from "@/lib/regions";
import { pageMeta } from "@/lib/seo";
import { MerchNotes } from "../../merch-notes";
import { RegionLine } from "@/components/RegionLine";

// One merch item: its rows (eBay's cheapest new listings in the US, else a tagged search; Amazon's own listing with Amazon's price
// while under 24 hours old; TCGplayer for a card accessory) and the rest of its category. noindex, follow: about a hundred short
// pages are kept out of Google until the 14 Jan 2027 read says which earn (DECISIONS.md 2026-12-17).
export const dynamic = "force-dynamic";

function load(params: { region: string; cat: string; slug: string }) {
  const r = regionOrNotFound(params.region);
  const item = MERCH_ITEM_BY_SLUG.get(params.slug);
  const c = MERCH_CATEGORY_BY_SLUG.get(params.cat);
  if (!item || !c || item.cat !== c.slug) notFound();
  return { r, item, c };
}

export async function generateMetadata({ params }: { params: { region: string; cat: string; slug: string } }): Promise<Metadata> {
  const { r, item } = load(params);
  return pageMeta({
    title: `${item.name} price in ${r.inName}`,
    description: `${item.blurb} Compare Amazon and eBay in ${r.inName}.`,
    path: merchPath(r.region, item.cat, item.slug),
    noindex: true,
  });
}

export default function MerchItemPage({ params }: { params: { region: string; cat: string; slug: string } }) {
  const { r, item, c } = load(params);
  const ebay = merchEbayFor(item.slug, r.region);
  const amazon = merchAmazonFor(item.slug, r.region);
  const cell = merchAmazonCell(amazon, r.region);
  const rows = merchRows({ item, region: r.region, ebay: ebay?.rows ?? [], amazonHref: amazon?.url ?? null, on: "page" });
  const more = orderMerch(merchByCat(item.cat), merchClicks).filter((i) => i.slug !== item.slug).slice(0, 4);
  const img = ebay?.rows[0]?.img;
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { href: merchPath(r.region), label: "Merch & games" }, { href: merchPath(r.region, c.slug), label: c.name }, { label: item.name }]} />
      <div className="mt-2 grid gap-6 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-10">
        <div className="plate aspect-square overflow-hidden rounded-xl">{img ? <img src={img} alt={item.name} className="h-full w-full object-contain" /> : <div className="pc-noimg h-full">{c.name}</div>}</div>
        <div className="min-w-0">
          <h1 className="ph-h1">{item.name}</h1>
          <p className="ph-lede">{item.blurb}</p>
          <div className="mt-5">
            <MerchPriceRows rows={rows} region={r.region} product={merchProductKey(item.slug)} amazonLive={cell} checked={ebay ? dayMonthYear(ebay.at) : null} />
          </div>
          {item.check && <p className="mt-3 text-sm text-muted">Before you buy: {item.check}</p>}
          {cell && <p className="mt-2 text-xs text-faint">* {AMAZON_PRICE_DISCLAIMER}</p>}
        </div>
      </div>
      <RegionLine />
      <TitleAds className="mt-8" />
      {more.length > 0 && (
        <Section id="more" title={`More ${c.name.toLowerCase()}`} href={merchPath(r.region, c.slug)} linkLabel={`All ${c.name.toLowerCase()}`}>
          <MerchGrid items={more} region={r.region} />
        </Section>
      )}
      <MerchNotes region={r.region} />
    </div>
  );
}
