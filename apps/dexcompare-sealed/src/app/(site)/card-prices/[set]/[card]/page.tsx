import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CardTiles, MarketPrices } from "@/components/CardPriceParts";
import { CHASE_GRADED_MIN_CENTS } from "@/components/ChaseCards";
import { OutboundLink } from "@/components/OutboundLink";
import { Section } from "@/components/Section";
import { TcgDirectRow } from "@/components/TcgDirectRow";
import { AFFILIATE_NOTE_SHORT, REL_SPONSORED, TCGPLAYER_RETAILER, ebayCardSearchUrl, ebayGradedCardUrl, ebayRetailer, tcgplayerAffiliateUrl } from "@/lib/affiliate";
import { CARDS_HUB, CARD_PAGES_IN_GOOGLE, cardImage, cardPath, cardValue, cmFresh, headline, money, tcgplayerCardUrl } from "@/lib/card-prices";
import { readSet, readSets, setBySlug } from "@/lib/card-prices-data";
import { groupTitle } from "@/lib/chase-cards";
import { shortDate } from "@/lib/hub-copy";
import { pageMeta } from "@/lib/seo";
import { SETS } from "@/lib/sets";
import { SITE_NAME } from "@/lib/site";

// One card (DECISIONS.md 2026-12-25): each marketplace's price in its own currency, then where to buy it. One page per card, not one per
// region: both prices are the same figure for everyone. A card that left TCGplayer's list goes to its set; an unknown set is a 404.
export const dynamic = "force-dynamic";
type Props = { params: { set: string; card: string } };

export function generateMetadata({ params }: Props): Metadata {
  const set = setBySlug(params.set);
  const c = set && readSet(set.slug).find((x) => x.s === params.card);
  if (!set || !c) return {};
  const h = headline(c.p);
  return pageMeta({
    title: `${c.n}${c.no ? ` ${c.no}` : ""} price`,
    description: `${c.n} from ${set.name}${h ? `: ${money(h[1], "USD")} at TCGplayer's market price` : ""}. Compare TCGplayer and Cardmarket, updated daily.`,
    path: cardPath(set.slug, c.s),
    image: cardImage(c.id, 400),
    noindex: !CARD_PAGES_IN_GOOGLE,
  });
}

export default function CardPricePage({ params }: Props) {
  const set = setBySlug(params.set);
  if (!set) notFound();
  const cards = readSet(set.slug);
  const i = cards.findIndex((x) => x.s === params.card);
  if (i < 0) permanentRedirect(`${CARDS_HUB}/${set.slug}`);
  const c = cards[i];
  const { generatedAt, cardmarketAt } = readSets();
  const h = headline(c.p);
  const query = `${c.n} ${groupTitle(set.name)}${c.no ? ` ${c.no}` : ""}`;
  const sealed = SETS.find((s) => groupTitle(s.name) === groupTitle(set.name));
  const others = cards.filter((o) => o.id !== c.id && cardValue(o.p)).sort((a, b) => cardValue(b.p)! - cardValue(a.p)! || a.id - b.id).slice(0, 5);
  const tcg = tcgplayerCardUrl(c.id);
  const buy = [
    { name: "eBay", what: "Listings for this card", href: ebayCardSearchUrl(query, "us", "card-ebay"), retailer: ebayRetailer("us"), placement: "card-ebay" as const },
    { name: "TCGplayer", what: h ? `${h[0]} market price ${money(h[1], "USD")}` : "See listings", href: tcgplayerAffiliateUrl(tcg, "us", "card-tcgplayer"), retailer: TCGPLAYER_RETAILER, placement: "card-tcgplayer" as const },
    ...(h && h[1] >= CHASE_GRADED_MIN_CENTS ? [{ name: "PSA 10 copies", what: "Graded listings on eBay", href: ebayGradedCardUrl(query, "us", "card-ebay-graded"), retailer: ebayRetailer("us"), placement: "card-ebay-graded" as const }] : []),
  ];
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { href: CARDS_HUB, label: "Card prices" }, { href: `${CARDS_HUB}/${set.slug}`, label: set.name }, { label: c.n }]} />
      <div className="grid gap-6 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] sm:gap-10">
        <div className="mx-auto w-full max-w-[14rem] sm:max-w-[18rem]">
          <img src={cardImage(c.id, 400)} alt={`${c.n}, ${set.name}${c.no ? ` #${c.no}` : ""}`} width={400} height={558} fetchPriority="high" decoding="async" className="aspect-[5/7] w-full rounded-xl bg-raised object-contain" />
        </div>
        <div className="min-w-0">
          <div className="eyebrow">{[set.name, c.no && `#${c.no}`, c.r].filter(Boolean).join(" · ")}</div>
          <h1 className="ph-h1 mt-1">{c.n} price</h1>
          {h ? (
            <p className="mt-3">
              <span className="tabular text-3xl font-extrabold">{money(h[1], "USD")}</span>{" "}
              <span className="text-sm text-muted">TCGplayer market price{h[0] !== "Normal" ? ` (${h[0].toLowerCase()})` : ""}, {shortDate(generatedAt.slice(0, 10))}</span>
            </p>
          ) : (
            <p className="mt-3 text-muted">No recent TCGplayer sales of this card. Check the listings below.</p>
          )}
          <MarketPrices card={c} tcgHref={tcgplayerAffiliateUrl(tcg, "us", "card-ref")} cm={cmFresh(cardmarketAt) ? c.cm : undefined} />

          <ul className="mt-6 grid max-w-xl gap-2" aria-label="Where to buy">
            {buy.map((b) => b.placement === "card-tcgplayer" ? <TcgDirectRow key={b.name} href={b.href} what={b.what} card={c.n} /> : (
              <li key={b.name} className="card flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {b.name} <span className="text-xs font-normal text-muted">Ad</span>
                  </span>
                  <span className="block truncate text-xs text-muted">{b.what}</span>
                </span>
                <OutboundLink href={b.href} rel={REL_SPONSORED} retailer={b.retailer} placement={b.placement} className="btn-primary min-h-11 shrink-0" aria-label={`${c.n}: ${b.name}`}>
                  Check price
                </OutboundLink>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">{AFFILIATE_NOTE_SHORT}</p>

          <nav aria-label="Next and previous card" className="mt-6 flex flex-wrap gap-2 text-sm">
            {[cards[i - 1], cards[i + 1]].map((o, k) =>
              o ? (
                <Link key={o.id} href={cardPath(set.slug, o.s)} prefetch={false} rel="nofollow" className="btn-ghost min-h-10">
                  {k === 0 ? `← ${o.n}` : `${o.n} →`}
                </Link>
              ) : null,
            )}
          </nav>
        </div>
      </div>
      {others.length > 0 && (
        <Section id="more" title={`Most valuable ${set.name} cards`} href={`${CARDS_HUB}/${set.slug}`} linkLabel="Every card">
          <CardTiles cards={others.map((o) => ({ set: set.slug, s: o.s, n: o.n, no: o.no, id: o.id, v: cardValue(o.p) ?? 0 }))} />
        </Section>
      )}
      {sealed && (
        <p className="mt-10 text-sm">
          <Link href={`/us/sets/${sealed.slug}`} prefetch={false} className="font-semibold text-brand hover:underline">
            Compare {sealed.name} booster boxes and ETBs across stores →
          </Link>
        </p>
      )}
    </div>
  );
}
