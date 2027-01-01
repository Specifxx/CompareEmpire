import { TitleAds } from "@/components/TitleAds";
import { titleIn } from "@/lib/regional-copy";
import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Icon } from "@/components/Icon";
import { TOOLS, toolHref, toolsIndexIndexed } from "@/content/tools";
import { REGION_LIST, regionOrNotFound } from "@/lib/regions";
import { jsonLd, pageMeta, regionAlternates } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

// The tools index: the registry as cards (src/content/tools). No database read.
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { region: string } }): Metadata {
  const r = regionOrNotFound(params.region);
  return pageMeta({
    title: titleIn("Pokémon TCG tools: card value, set checklists, trades", r),
    description: `Free Pokémon TCG tools for ${r.inName}: card value by number, set checklists with the cost to complete, and trade, fee, grading and deck tools.`,
    path: `/${r.region}/tools`,
    // Indexed where at least one tool is (US, AU; 2026-11-24): elsewhere noindex, its own canonical and no hreflang.
    alternates: toolsIndexIndexed(r.region) ? regionAlternates(r.region, "/tools", REGION_LIST.filter((x) => toolsIndexIndexed(x.region))) : undefined,
    noindex: !toolsIndexIndexed(r.region),
  });
}

export default function ToolsIndex({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Pokémon TCG tools (${r.name})`,
    itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.title, url: `${SITE_URL}${toolHref(r.region, t.slug)}` })),
  };
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Tools" }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">Tools</div>
        <h1 className="mt-2 ph-h1">Pokémon TCG tools</h1>
        <p className="ph-lede">
          Free calculators for buying, selling and trading Pokémon cards in {r.inName}. The card lookup and set checklists use today’s market prices, the
          value checker reads the stores we compare, and the calculators work from the numbers you enter. Your lists stay in your own browser.
        </p>
        <TitleAds />
      </header>
      <ul role="list" className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.slug}>
            <Link href={toolHref(r.region, t.slug)} prefetch={false} className="tile group flex h-full flex-col p-5 sm:p-6">
              <span className="eyebrow">{t.kicker}</span>
              <h2 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight group-hover:text-brand">{t.title}</h2>
              <p className="mt-2 flex-1 text-[15px] leading-6 text-muted">{t.description}</p>
              <span className="gc-read mt-4 text-sm">
                Open <Icon name="arrow-right" size={14} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 max-w-3xl text-sm leading-6 text-muted">
        Setting a budget? The <Link href={`/${r.region}/budget`} className="font-semibold text-brand hover:underline">budget shopper</Link> picks up to five in-stock products under it. Looking for a price? <Link href={`/${r.region}/deals`} className="font-semibold text-brand hover:underline">Today’s deals</Link> list sealed products under the median
        store price, and <Link href={`/${r.region}/guides`} className="font-semibold text-brand hover:underline">the guides</Link> explain what each product holds.
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
    </div>
  );
}
