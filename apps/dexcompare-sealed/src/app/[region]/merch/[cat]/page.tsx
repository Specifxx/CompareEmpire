import { TitleAds } from "@/components/TitleAds";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { MerchGrid } from "@/components/merch/MerchGrid";
import { Section } from "@/components/Section";
import { MERCH_CATEGORIES, MERCH_CATEGORY_BY_SLUG } from "@/content/merch";
import { hubTitle, titleText } from "@/lib/hub-copy";
import { faqJsonLd } from "@/lib/hub-summary";
import { merchByCat, merchIndexable, merchPath, orderMerch } from "@/lib/merch";
import { merchClicks } from "@/lib/merch-data";
import { regionOrNotFound, REGION_LIST } from "@/lib/regions";
import { itemListJsonLd, jsonLd, pageMeta, regionAlternates } from "@/lib/seo";
import { MerchNotes } from "../merch-notes";
import { RegionLine } from "@/components/RegionLine";

// One merch category (src/content/merch.ts MERCH_CATEGORIES): its written intro, every item in it (hottest first, buy clicks
// reorder), its questions. Indexable where the hub is.
export const dynamic = "force-dynamic";

const INDEX_REGIONS = REGION_LIST.filter((r) => merchIndexable(r.region));
const category = (slug: string) => MERCH_CATEGORY_BY_SLUG.get(slug) ?? notFound();

export async function generateMetadata({ params }: { params: { region: string; cat: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const c = category(params.cat);
  const title = hubTitle(`${c.title} in ${r.inName}`);
  return {
    ...pageMeta({
      title: titleText(title),
      description: `${c.short}: compare Amazon and eBay prices on ${merchByCat(c.slug).length} Pokémon ${c.name.toLowerCase()} in ${r.inName}, checked daily.`,
      path: merchPath(r.region, c.slug),
      alternates: regionAlternates(r.region, `/merch/${c.slug}`, INDEX_REGIONS),
      noindex: !merchIndexable(r.region),
    }),
    title,
  };
}

export default function MerchCategoryPage({ params }: { params: { region: string; cat: string } }) {
  const r = regionOrNotFound(params.region);
  const c = category(params.cat);
  const items = orderMerch(merchByCat(c.slug), merchClicks);
  const ld = itemListJsonLd({ name: `${c.title} in ${r.inName}`, path: merchPath(r.region, c.slug), items: items.map((i) => ({ path: merchPath(r.region, i.cat, i.slug), name: i.name })) });
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { href: merchPath(r.region), label: "Merch & games" }, { label: c.name }]} />
      <h1 className="ph-h1">
        {c.title} in {r.inName}
      </h1>
      <RegionLine />
      <TitleAds />
      {c.intro.map((p) => (
        <p key={p} className="ph-lede">
          {p}
        </p>
      ))}
      <nav aria-label="Other merch categories" className="mt-5 flex flex-wrap gap-2">
        {MERCH_CATEGORIES.filter((o) => o.slug !== c.slug).map((o) => (
          <Link key={o.slug} href={merchPath(r.region, o.slug)} prefetch={false} className="chip">
            {o.name}
          </Link>
        ))}
      </nav>
      <div className="mt-10 sm:mt-12">
        <MerchGrid items={items} region={r.region} headingLevel={2} />
      </div>
      {c.faq.length > 0 && (
        <Section id="faq" title="Questions">
          <dl className="space-y-4">
            {c.faq.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1 text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      <MerchNotes region={r.region} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      {c.faq.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd(c.faq)) }} />}
    </div>
  );
}
