import { TitleAds } from "@/components/TitleAds";
import { descriptionIn, titleIn } from "@/lib/regional-copy";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Icon } from "@/components/Icon";
import { CardValue } from "@/components/tools/CardValue";
import { DeckBuilder } from "@/components/tools/DeckBuilder";
import { FeeCalculator } from "@/components/tools/FeeCalculator";
import { GradingCalculator } from "@/components/tools/GradingCalculator";
import { SetChecklist } from "@/components/tools/SetChecklist";
import { SetCostTable } from "@/components/tools/SetCostTable";
import { TradeCalculator } from "@/components/tools/TradeCalculator";
import { LinkChecker } from "@/components/tools/LinkChecker";
import { ValueChecker } from "@/components/tools/ValueChecker";
import { guideFor } from "@/content/guides";
import { newestReleased } from "@/content/guides/facts";
import { guideHref, setHref, typeHref } from "@/content/guides/kit";
import { TOOL_BY_SLUG, TOOLS, toolHref, toolIndexed, toolMetaTitle, toolRegions, toolTitleIn, type Tool } from "@/content/tools";
import { FEES_CHECKED, gradingSellFeeStart, schedulesFor, scheduleText } from "@/lib/fees";
import { readChecklist, readSetCosts, readSets } from "@/lib/card-prices-data";
import { plainSetName } from "@/lib/set-cost";
import { money } from "@/lib/format";
import { regionOrNotFound, type RegionInfo } from "@/lib/regions";
import { jsonLd, pageMeta, regionAlternates, toolJsonLd } from "@/lib/seo";

// A tool: its own copy, steps and FAQ in the server HTML, and the calculator itself as a client island (src/components/tools). No
// database read (the set checklist reads the committed card price files): the value checker loads the region's CDN-cached browse index in the browser, like the header's search box.
// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), like every page under [region].
export const dynamic = "force-dynamic";

function load(params: { region: string; tool: string }): { r: RegionInfo; t: Tool } {
  const r = regionOrNotFound(params.region);
  const t = TOOL_BY_SLUG.get(params.tool);
  if (!t) notFound();
  return { r, t };
}

export function generateMetadata({ params }: { params: { region: string; tool: string } }): Metadata {
  const r = regionOrNotFound(params.region);
  const t = TOOL_BY_SLUG.get(params.tool);
  if (!t) return {};
  const meta = pageMeta({
    title: titleIn(toolTitleIn(t, r.region), r),
    description: descriptionIn(t.description, r),
    path: toolHref(r.region, t.slug),
    // Indexed only in the tool's TOOL_INDEX_REGIONS (2026-11-24; US, plus AU for the two tools that read the region): elsewhere
    // noindex, its own canonical and no hreflang.
    alternates: toolIndexed(r.region, t) ? regionAlternates(r.region, `/tools/${t.slug}`, toolRegions(t).filter((x) => toolIndexed(x, t))) : undefined,
    noindex: !toolIndexed(r.region, t),
  });
  return { ...meta, title: toolMetaTitle(titleIn(toolTitleIn(t, r.region), r)) };
}

export default function ToolPage({ params }: { params: { region: string; tool: string } }) {
  const { r, t } = load(params);
  const path = toolHref(r.region, t.slug);
  const today = new Date().toISOString().slice(0, 10);
  const sets = newestReleased(today, 4);
  const guides = t.guides.map((g) => guideFor(g, r.region)).filter((g): g is NonNullable<typeof g> => !!g);
  const others = TOOLS.filter((x) => x.slug !== t.slug);
  const schedules = schedulesFor(r.market);
  const m = (c: number) => money(c, r.market);

  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { href: `/${r.region}/tools`, label: "Tools" }, { label: t.title }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">{t.kicker}</div>
        <h1 className="mt-2 ph-h1">{t.title}</h1>
        <p className="ph-lede">{t.lede}</p>
        <TitleAds />
        {t.slug === "grading-value-calculator" && (
          // Job D (2026-11-29): the card in question usually came out of packs, and the scorecard asked for real prices on the page. Plain
          // links to the pages that price packs today; no price is claimed here.
          <p className="mt-3 text-[15px] leading-6 text-muted">
            Still opening packs for the card? See what a pack costs today:{" "}
            <Link href={`/${r.region}/cheapest-packs`} prefetch={false} className="font-semibold text-brand hover:underline">
              cheapest per pack
            </Link>
            ,{" "}
            <Link href={typeHref(r, "booster-box")} prefetch={false} className="font-semibold text-brand hover:underline">
              booster boxes
            </Link>{" "}
            or{" "}
            <Link href={typeHref(r, "etb")} prefetch={false} className="font-semibold text-brand hover:underline">
              Elite Trainer Boxes
            </Link>
            .
          </p>
        )}
        {(t.slug === "trade-calculator" || t.slug === "selling-fee-calculator") && (
          // Job D (2026-11-26): a sealed item in a trade or a sale needs a price buyers accept, and the scorecard asked for a way to
          // the store prices above the fold. Plain links to pages we already have; no price is claimed here.
          <p className="mt-3 text-[15px] leading-6 text-muted">
            {t.slug === "trade-calculator"
              ? "Trading sealed product? Get its value from today’s store prices first:"
              : "Selling sealed product? Buyers compare your price with what stores charge today:"}{" "}
            <Link href={toolHref(r.region, "value-checker")} prefetch={false} className="font-semibold text-brand hover:underline">
              value checker
            </Link>
            ,{" "}
            <Link href={typeHref(r, "booster-box")} prefetch={false} className="font-semibold text-brand hover:underline">
              booster boxes
            </Link>{" "}
            or{" "}
            <Link href={typeHref(r, "etb")} prefetch={false} className="font-semibold text-brand hover:underline">
              Elite Trainer Boxes
            </Link>
            .
          </p>
        )}
      </header>

      {t.slug === "card-value" && <CardValue region={r.region} />}
      {t.slug === "set-checklist" && <SetTools today={today} />}
      {t.slug === "is-this-a-good-price" && <LinkChecker region={r.region} />}
      {t.slug === "value-checker" && (
        <ValueChecker region={r.region} market={r.market} place={r.inName} examples={sets.slice(0, 3).flatMap((s, i) => (i === 0 ? [`${s.name} booster box`, `${s.name} elite trainer box`] : [`${s.name} booster bundle`]))} />
      )}
      {t.slug === "trade-calculator" && <TradeCalculator region={r.region} market={r.market} />}
      {t.slug === "selling-fee-calculator" && <FeeCalculator region={r.region} market={r.market} schedules={schedules.map((s) => ({ key: s.key }))} />}
      {t.slug === "grading-value-calculator" && <GradingCalculator region={r.region} market={r.market} sellFeeStart={gradingSellFeeStart(r.market)} />}
      {t.slug === "deck-builder" && <DeckBuilder region={r.region} />}

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,68ch)_minmax(0,1fr)] lg:gap-16">
        <article className="min-w-0">
          <section aria-labelledby="how">
            <h2 id="how" className="sec-h2">
              How to use it
            </h2>
            <ol className="mt-4 grid gap-2">
              {t.steps.map((s, i) => (
                <li key={s} className="flex gap-3 rounded-xl border border-line bg-surface p-3.5 text-[15px] leading-6">
                  <span aria-hidden="true" className="tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-bold text-muted ring-1 ring-inset ring-line">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{s}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="about" className="mt-12">
            <h2 id="about" className="sec-h2">
              About the {t.kicker.toLowerCase()}
            </h2>
            <div className="prose-dex mt-4">
              {t.about.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {t.slug === "grading-value-calculator" && schedules.length > 0 && (
                // Job D (2026-11-29): the one dated fee fact the page can print. Grading fees are never quoted (each company's list
                // changes by tier and declared value; see the grading guide's header), only eBay's published selling rates.
                <p>
                  The selling fee comes out of both sales, and takes more from the graded one. eBay’s published rates in {r.inName}, as we read them on {FEES_CHECKED}:{" "}
                  {schedules.map((s, i) => (
                    <span key={s.key}>
                      {i > 0 && "; "}
                      <strong>{s.label}</strong>: {scheduleText(s, m)}
                    </span>
                  ))}
                  . Your own rate is in Seller Hub, and the{" "}
                  <Link href={toolHref(r.region, "selling-fee-calculator")} prefetch={false}>
                    selling fee calculator
                  </Link>{" "}
                  works out a sale to the cent.
                </p>
              )}
              {t.slug === "selling-fee-calculator" &&
                (schedules.length ? (
                  <p>
                    The presets for {r.inName}, as eBay published them when we checked on {FEES_CHECKED}:{" "}
                    {schedules.map((s, i) => (
                      <span key={s.key}>
                        {i > 0 && "; "}
                        <strong>{s.label}</strong>: {scheduleText(s, m)}
                      </span>
                    ))}
                    . Your own rate is in Seller Hub.
                  </p>
                ) : (
                  <p>
                    We keep eBay’s published rates for Australia and the US. In {r.inName}, choose Custom and enter the final value fee and per-order fee your
                    Seller Hub shows; the calculator works the same way with any marketplace’s percentage fee.
                  </p>
                ))}
            </div>
          </section>

          <section aria-labelledby="faq" className="mt-12">
            <h2 id="faq" className="sec-h2">
              Questions
            </h2>
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {t.faq.map((f) => (
                <div key={f.q} className="p-4 sm:p-5">
                  <dt className="font-semibold leading-6 text-ink">{f.q}</dt>
                  <dd className="mt-1.5 text-[15px] leading-6 text-muted">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </article>

        <aside className="min-w-0" aria-label="Related">
          {guides.length > 0 && (
            <section>
              <h2 className="eyebrow">Guides</h2>
              <ul className="mt-3 grid gap-2">
                {guides.map((g) => (
                  <li key={g.slug}>
                    <Link href={guideHref(r, g.slug)} prefetch={false} className="tile group flex items-start gap-3 p-3.5">
                      <Icon name="arrow-right" size={16} className="mt-1 shrink-0 text-muted group-hover:text-brand" />
                      <span className="font-semibold leading-6 group-hover:text-brand">{g.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="mt-8">
            <h2 className="eyebrow">More tools</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {others.map((x) => (
                <li key={x.slug}>
                  <Link href={toolHref(r.region, x.slug)} prefetch={false} className="chip min-h-10">
                    {x.title.replace(/^Pokémon (TCG |card )?/, "").replace(/^./, (c) => c.toUpperCase())}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="mt-8">
            <h2 className="eyebrow">Prices in {r.inName} today</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              <li>
                <Link href={`/${r.region}/deals`} prefetch={false} className="chip min-h-10">
                  Today’s deals
                </Link>
              </li>
              <li>
                <Link href={`/${r.region}/cheapest-packs`} prefetch={false} className="chip min-h-10">
                  Cheapest per pack
                </Link>
              </li>
              <li>
                <Link href={typeHref(r, "booster-box")} prefetch={false} className="chip min-h-10">
                  Booster boxes
                </Link>
              </li>
              <li>
                <Link href={typeHref(r, "etb")} prefetch={false} className="chip min-h-10">
                  Elite Trainer Boxes
                </Link>
              </li>
              {sets.slice(0, 3).map((s) => (
                <li key={s.code}>
                  <Link href={setHref(r, s)} prefetch={false} className="chip min-h-10">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(toolJsonLd({ title: t.title, description: t.description, path, faq: t.faq })) }} />
    </div>
  );
}

/** The checklist opens on the newest set that is out and nearly fully priced; the table under it has every numbered set. */
function SetTools({ today }: { today: string }) {
  const { sets, generatedAt } = readSets();
  const costs = readSetCosts().filter((c) => c.released && c.released <= today);
  const first = costs[0]?.slug ?? sets[0]?.slug ?? "";
  return (
    <>
      <SetChecklist first={first} firstRows={readChecklist(first)} sets={sets.filter((s) => s.cards > 0).map((s) => ({ slug: s.slug, name: plainSetName(s.name), year: s.released?.slice(0, 4) ?? "Other" }))} />
      <SetCostTable costs={costs} at={generatedAt} />
    </>
  );
}
