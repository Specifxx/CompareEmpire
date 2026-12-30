import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Section } from "@/components/Section";
import { MOVER_MIN_CENTS, moversRich, type CardMover } from "@/lib/card-movers";
import { CARDS_HUB, CARD_PAGES_IN_GOOGLE, cardImage, cardPath, money } from "@/lib/card-prices";
import { readMovers, readSets } from "@/lib/card-prices-data";
import { shortDate } from "@/lib/hub-copy";
import { pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// Rising and falling cards (lib/card-movers.ts, DECISIONS.md 2026-12-27): the biggest TCGplayer market price moves over seven days and
// one, printing by printing, among the last two years' sets. Reads data/card-prices/movers.json and nothing else; no eBay. Rendered per
// request and kept by Vercel's CDN for a day (next.config.js CDN_PAGES). Held back from Google with the other card pages, or while the
// lists are short; other engines may list it.
export const dynamic = "force-dynamic";

const PATH = `${CARDS_HUB}/movers`;

export function generateMetadata(): Metadata {
  return pageMeta({
    title: "Pokémon Cards Rising and Falling in Price This Week",
    description: "The Pokémon cards whose TCGplayer market price moved most this week and since yesterday, from the last two years' sets. Updated daily.",
    path: PATH,
    noindex: !moversRich(readMovers()) || (CARD_PAGES_IN_GOOGLE ? false : "google"),
  });
}

const usd = (c: number) => money(c, "USD");

function MoverList({ rows, names, eager = 0 }: { rows: readonly CardMover[]; names: ReadonlyMap<string, string>; eager?: number }) {
  if (!rows.length) return <p className="text-sm text-muted">No card moved enough to list.</p>;
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {rows.map((m, i) => (
        <li key={m.id}>
          <Link href={cardPath(m.set, m.s)} prefetch={false} rel="nofollow" className="card flex items-center gap-3 p-2 pr-4 hover:border-brand">
            <span className="block h-14 w-10 shrink-0 overflow-hidden rounded">
              <img src={cardImage(m.id)} alt={m.n} width={40} height={56} loading={i < eager ? "eager" : "lazy"} decoding="async" className="h-14 w-10 object-contain" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{m.n}</span>
              <span className="block truncate text-xs text-muted">
                {[names.get(m.set) ?? m.set, m.no && `#${m.no}`, m.f !== "Holofoil" && m.f !== "Normal" && m.f].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className="tabular shrink-0 text-right">
              <span className="block font-bold">{usd(m.v)}</span>
              <span className="block text-xs text-muted">
                <span className={`font-bold ${m.pct > 0 ? "text-open" : "text-ink"}`}>
                  <span aria-hidden="true">{m.pct > 0 ? "▲" : "▼"} </span>
                  <span className="sr-only">{m.pct > 0 ? "up " : "down "}</span>
                  {Math.abs(m.pct)}%
                </span>{" "}
                from {usd(m.from)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function CardMoversPage() {
  const m = readMovers();
  if (!m) notFound();
  const names = new Map(readSets().sets.map((s) => [s.slug, s.name.replace(/^[A-Z0-9]+: /, "")]));
  const [up, down] = [m.d7.up[0], m.d7.down[0]];
  const pair = (id: string, lists: typeof m.d7, a: string, b: string, n: number, eager = 0) => (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 lg:grid-cols-2">
      <Section id={`${id}-up`} title={a}>
        <MoverList rows={lists.up.slice(0, n)} names={names} eager={eager} />
      </Section>
      <Section id={`${id}-down`} title={b}>
        <MoverList rows={lists.down.slice(0, n)} names={names} />
      </Section>
    </div>
  );
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { href: CARDS_HUB, label: "Card prices" }, { label: "Rising and falling" }]} />
      <h1 className="ph-h1">Pokémon cards rising and falling in price</h1>
      <p className="ph-lede" data-answer="">
        {up && down && (
          <>
            In the week to {shortDate(m.day)}, {up.n} ({names.get(up.set)}) rose most, from {usd(up.from)} to {usd(up.v)}, and {down.n} ({names.get(down.set)}) fell most, from{" "}
            {usd(down.from)} to {usd(down.v)}.{" "}
          </>
        )}
        TCGplayer&rsquo;s market price, which follows recent sales.
      </p>
      <TitleAds />
      {m.d7.since ? pair("week", m.d7, "Rising this week", "Falling this week", 20, 4) : null}
      {m.d1.since ? pair("day", m.d1, `Rising since ${shortDate(m.d1.since)}`, `Falling since ${shortDate(m.d1.since)}`, 10) : null}
      <p className="mt-8 max-w-3xl text-sm text-muted">
        Cards from sets released in the last two years, worth {usd(MOVER_MIN_CENTS)} or more both days, each printing compared with itself. Older cards sell too rarely for one
        week&rsquo;s move to mean much. A price that moved isn&rsquo;t a prediction.
      </p>
    </div>
  );
}
