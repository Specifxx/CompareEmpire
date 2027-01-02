import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CardTiles } from "@/components/CardPriceParts";
import { Section } from "@/components/Section";
import { AnswerLead } from "@/components/AnswerLine";
import { chaseAnswer } from "@/lib/answer-lines";
import { CARDS_HUB, cardLinkRel, cardPath, cardValue, cmFresh, headline, money } from "@/lib/card-prices";
import { cardSetInGoogle } from "@/lib/card-google";
import { plainSetName } from "@/lib/set-cost";
import { readSet, readSets, setBySlug } from "@/lib/card-prices-data";
import { groupTitle } from "@/lib/chase-cards";
import { shortDate } from "@/lib/hub-copy";
import { pageMeta, withPokemon } from "@/lib/seo";
import { SETS } from "@/lib/sets";
import { SITE_NAME } from "@/lib/site";

// One set's cards (DECISIONS.md 2026-12-25): the dearest as tiles, then every card in collector-number order. CDN-cached a day.
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { set: string } }): Metadata {
  const set = setBySlug(params.set);
  if (!set) return {};
  return pageMeta({
    title: `${withPokemon(plainSetName(set.name))} card prices`,
    description: `${withPokemon(plainSetName(set.name))} price list: all ${set.cards} cards at TCGplayer in US dollars and Cardmarket in euros, updated daily.`,
    path: `${CARDS_HUB}/${set.slug}`,
    noindex: cardSetInGoogle(set) ? false : "google",
  });
}

export default function SetCardPrices({ params }: { params: { set: string } }) {
  const set = setBySlug(params.set);
  const cards = set ? readSet(set.slug) : [];
  if (!set || !cards.length) notFound();
  const name = plainSetName(set.name);
  const { generatedAt, cardmarketAt } = readSets();
  const euros = cmFresh(cardmarketAt);
  const sealed = SETS.find((s) => groupTitle(s.name) === groupTitle(set.name));
  const top = cards.filter((c) => cardValue(c.p)).sort((a, b) => cardValue(b.p)! - cardValue(a.p)! || a.id - b.id).slice(0, 10);
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { href: CARDS_HUB, label: "Card prices" }, { label: set.name }]} />
      <h1 className="ph-h1">{withPokemon(name)} card prices</h1>
      <p className="mt-3 max-w-3xl text-muted" data-answer="">
        <AnswerLead parts={chaseAnswer(name, top.map((c) => ({ name: [c.n, c.no.split("/")[0]].filter(Boolean).join(" "), price: money(cardValue(c.p)!, "USD") })), generatedAt.slice(0, 10))} />
        All {cards.length} cards.{set.released ? ` Released ${shortDate(set.released)}.` : ""} Prices updated {shortDate(generatedAt.slice(0, 10))}.
        {sealed && (
          <>
            {" "}
            <Link href={`/us/sets/${sealed.slug}`} prefetch={false} className="font-semibold text-brand hover:underline">
              Compare {sealed.name} booster boxes and ETBs
            </Link>
          </>
        )}{" "}
        <a href={`/us/tools/set-checklist#${set.slug}`} className="font-semibold text-brand hover:underline">
          Checklist and cost to complete
        </a>
      </p>
      <TitleAds />
      {top.length > 0 && (
        <Section id="top" title={`Most valuable ${name} cards`} className="mt-8">
          <CardTiles cards={top.map((c) => ({ set: set.slug, s: c.s, n: c.n, no: c.no, id: c.id, v: cardValue(c.p) ?? 0 }))} eager={5} />
        </Section>
      )}
      <Section id="all" title="Every card" kicker="In collector-number order">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th scope="col" className="py-2 pr-3 font-semibold">#</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Card</th>
              <th scope="col" className="hidden py-2 pr-3 font-semibold sm:table-cell">Rarity</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">TCGplayer</th>
              <th scope="col" className="py-2 text-right font-semibold">Cardmarket</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((c) => {
              const h = headline(c.p);
              // Cardmarket's figure for the SAME printing the TCGplayer column shows, or none.
              const cm = euros && c.cm && h ? (h[0] === "Reverse Holofoil" ? c.cm[1] : c.cm[0]) : null;
              return (
                <tr key={c.id} className="border-b border-line">
                  <td className="tabular py-1.5 pr-3 text-muted">{c.no.split("/")[0]}</td>
                  <td className="py-1.5 pr-3">
                    <Link href={cardPath(set.slug, c.s)} prefetch={false} rel={cardLinkRel(cardValue(c.p))} className="inline-flex min-h-8 items-center font-medium hover:text-brand hover:underline">
                      {c.n}
                    </Link>
                  </td>
                  <td className="hidden py-1.5 pr-3 text-muted sm:table-cell">{c.r ?? ""}</td>
                  <td className="tabular whitespace-nowrap py-1.5 pr-3 text-right">{h ? money(h[1], "USD") : "–"}</td>
                  <td className="tabular whitespace-nowrap py-1.5 text-right">{cm ? money(cm, "EUR") : "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">Each card&rsquo;s dearest printing: TCGplayer&rsquo;s market price and Cardmarket&rsquo;s trend price, each in its own currency.</p>
      </Section>
    </div>
  );
}
