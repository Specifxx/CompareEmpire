// One layout for every retailer guide (retailers.ts holds the facts): the answer and a price you can pay today, today's prices at the
// stores we compare, the plan, how the retailer sells, a checklist, and every source with the day it was read.
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { money, plural } from "@/lib/format";
import { latestDrawings, drawingDay } from "@/lib/drawings";
import type { RegionInfo } from "@/lib/regions";
import { SET_BY_CODE } from "@/lib/sets";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, GuideBody, guideHref, Lede, linesFor, LiveBlock, NextLinks, OnDay, PriceTable, Prose, setHref, StackTable, typeHref, whereToBuy, type BodyProps, type GuideModule, type GuideOutline } from "./kit";
import { READ, retailerFacts, type RetailerSlug } from "./retailers";

const SHOWN = ["Elite Trainer Box", "Booster Bundle", "Booster Box"];
const readDay = new Date(`${READ}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A facts string's markup: **bold**, [3] a source, [label](/path) a page of ours in the reader's region. */
export function rich(r: RegionInfo, s: string): ReactNode {
  return s.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)]+\)|\s?\[\d+\])/).map((part, i) => {
    const bold = /^\*\*(.+)\*\*$/.exec(part);
    if (bold) return <strong key={i}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\((.+)\)$/.exec(part);
    if (link)
      return (
        <Link key={i} href={`/${r.region}${link[2]}`} prefetch={false} className="font-medium text-brand underline underline-offset-2">
          {link[1]}
        </Link>
      );
    const ref = /^\s?\[(\d+)\]$/.exec(part);
    if (ref)
      return (
        <sup key={i} className="ml-0.5 text-[0.7em] text-muted">
          [{ref[1]}]
        </sup>
      );
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** The plan, numbered: what to do, in order. */
function Steps({ r, items }: { r: RegionInfo; items: readonly string[] }) {
  return (
    <ol className="my-6 grid gap-4">
      {items.map((s, i) => (
        <li key={i} className="flex gap-4">
          <span aria-hidden="true" className="tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised font-display text-base font-bold text-ink ring-1 ring-inset ring-line">
            {i + 1}
          </span>
          <p className="min-w-0 pt-1 text-base leading-7 text-ink/90">{rich(r, s)}</p>
        </li>
      ))}
    </ol>
  );
}

function outline(slug: RetailerSlug, r: RegionInfo, data: GuideData): GuideOutline {
  const f = retailerFacts(slug, r.region);
  const shop = r.region === "uk" ? "shop" : "store";
  const code = data.sets[0];
  const set = code ? SET_BY_CODE.get(code) : undefined;
  const products = code ? data.bySet[code] : undefined;
  const lines = linesFor(products, SHOWN, set);
  const first = lines.find((l) => l.p?.lowestPriceCents != null)?.p;
  const drawings = f.drawings ? latestDrawings().filter((d) => d.retailer === f.drawings).slice(0, 4) : [];
  return {
    intro: (
      <Lede>
        {f.lead}{" "}
        {first && (
          <>
            Elsewhere, the {set?.name} {first.productType} is from {money(first.lowestPriceCents, r.market)}
            <OnDay iso={data.checked} />.{" "}
          </>
        )}
        {f.then}
      </Lede>
    ),
    sections: [
      {
        id: "at-a-glance",
        title: `Pokémon cards at ${f.name}, at a glance`,
        body: (
          <dl className="my-6 grid gap-3 sm:grid-cols-2">
            {f.glance.map((g) => (
              <div key={g.k} className="note p-4">
                <dt className="text-sm font-semibold text-ink">{g.k}</dt>
                <dd className="mt-1 text-[15px] leading-6 text-muted">{rich(r, g.v)}</dd>
              </div>
            ))}
          </dl>
        ),
      },
      {
        id: "in-stock-elsewhere",
        title: `In stock at other ${shop}s today`,
        live: true,
        body: (
          <>
            {set && <p className="text-[15px] leading-6 text-muted">{set.name}, the newest set, at the {r.adjective} {shop}s we compare. No drawing, queue or invitation from us: you buy from the {shop}.</p>}
            <LiveBlock
              r={r}
              checked={data.checked}
              footer={
                set && (
                  <Link href={setHref(r, set)} prefetch={false} className="font-semibold text-brand hover:underline">
                    Every {set.name} product →
                  </Link>
                )
              }
            >
              {products?.length ? (
                <PriceTable r={r} caption={`${set?.name} prices at ${r.adjective} ${shop}s today`} lines={lines.filter((l) => l.p)} />
              ) : (
                <p className="text-sm text-muted">Today’s prices appear here after the next price check.</p>
              )}
            </LiveBlock>
            <NextLinks
              links={[
                { href: typeHref(r, "etb"), label: "Elite Trainer Boxes", icon: "tag" },
                { href: typeHref(r, "booster-box"), label: "Booster boxes", icon: "tag" },
                ...(r.region === "us" ? [{ href: "/us/in-stock-at-msrp", label: "In stock near list price", icon: "tag" as const }] : []),
              ]}
            />
          </>
        ),
      },
      { id: "the-plan", title: `How to buy from ${f.name}, step by step`, body: <Steps r={r} items={f.plan} /> },
      ...f.sections.map((s) => ({
        id: s.id,
        title: s.title,
        body: (
          <Prose>
            {s.body.map((p, i) => (
              <p key={i}>{rich(r, p)}</p>
            ))}
          </Prose>
        ),
      })),
      ...(drawings.length
        ? [
            {
              id: "latest-drawings",
              title: `${f.name}’s latest drawings`,
              body: (
                <>
                  <StackTable
                    caption={`The latest ${f.name} Pokémon drawings we have on record`}
                    head={["Day", "Products we track"]}
                    rows={drawings.map((d) => ({ key: d.id, th: <span className="font-semibold text-ink">{drawingDay(d.day)}</span>, cells: [<span key="n">{plural(d.items.length, "product")}</span>] }))}
                  />
                  <NextLinks links={[{ href: `/${r.region}/missed-the-drawing`, label: "What they held, and who has it today", icon: "search" }]} />
                </>
              ),
            },
          ]
        : []),
      { id: "before-the-next-one", title: "Be ready for the next one", body: <Checklist items={f.ready.map((x, i) => <Fragment key={i}>{rich(r, x)}</Fragment>)} /> },
      {
        id: "sources",
        title: "Sources",
        body: (
          <>
            <p className="text-[15px] leading-6 text-muted">
              Every source was read on {readDay}. {f.name} can change its rules at any time, so the product page has the last word. DexCompare isn’t connected to {f.name}.
            </p>
            <ol className="my-5 grid gap-2 text-[15px] leading-6">
              {f.sources.map((s, i) => (
                <li key={s.url} className="flex gap-2">
                  <span className="tabular shrink-0 text-muted">[{i + 1}]</span>
                  <span className="min-w-0">
                    <a href={s.url} target="_blank" rel="nofollow noopener noreferrer" className="font-medium text-brand underline underline-offset-2">
                      {s.name}
                    </a>
                    <span className="text-muted">
                      {" "}
                      · {s.what}
                      {s.official && " · its own page"}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: set ? `${set.name} Elite Trainer Box` : "Pokemon Elite Trainer Box", label: set ? `${set.name} Elite Trainer Boxes` : "Elite Trainer Boxes" },
        links: [
          { href: guideHref(r, "how-to-preorder-pokemon-tcg"), label: "How to pre-order" },
          { href: `/${r.region}/releases`, label: "What’s out next" },
        ],
      }),
    ],
  };
}

/** The guide module of one retailer (modules.ts). */
export function retailerModule(slug: RetailerSlug): GuideModule {
  const make = (r: RegionInfo, data: GuideData) => outline(slug, r, data);
  return {
    outline: make,
    Body: ({ r, data }: BodyProps) => <GuideBody data={data} guide={GUIDE_BY_SLUG.get(slug)!} r={r} outline={make(r, data)} />,
  };
}
