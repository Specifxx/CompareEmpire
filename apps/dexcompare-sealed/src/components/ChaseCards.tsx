import { OutboundLink } from "@/components/OutboundLink";
import { Section } from "@/components/Section";
import { AFFILIATE_NOTE_SHORT, REL_SPONSORED, TCGPLAYER_RETAILER, ebayCardSearchUrl, ebayRetailer, tcgplayerAffiliateUrl } from "@/lib/affiliate";
import { chaseImage, chaseUsd, tcgplayerCardUrl, type ChaseCard } from "@/lib/chase-cards";
import type { Region } from "@/lib/regions";

// A set's chase cards (lib/chase-cards.ts, DECISIONS.md 2026-11-30): a plain price table, one row a card, TCGplayer's market price
// (US$, recent sales, never an ask) and two links. No card pages of our own, so nothing here competes with the singles sites in
// Google. Every link is sponsored and says "link"; the eBay one is a tagged search (no eBay call, no eBay price claimed).
//
// `on="product"` (2026-12-07): the same table on a sealed product's page, the set's dearest five under "The cards worth pulling
// from <set>", with its own placements and a link to the set page's full table. Product pages get about five times the set
// pages' visits, and this is where a buyer asks what the box can hold.
export const CHASE_ON_PRODUCT = 5;
export function ChaseCards({ setName, region, cards, on = "set", setHref }: { setName: string; region: Region; cards: readonly ChaseCard[]; on?: "set" | "product" | "merch"; setHref?: string }) {
  if (!cards.length) return null;
  // `on="merch"` (2026-12-17): the merch hub's "cards people are chasing" table, the newest set's top five, under its own placements.
  const product = on === "product" || on === "merch";
  const rows = product ? cards.slice(0, CHASE_ON_PRODUCT) : cards;
  const tcgPlacement = on === "merch" ? "merch-chase-tcgplayer" : product ? "product-chase-tcgplayer" : "set-chase-tcgplayer";
  const ebayPlacement = on === "merch" ? "merch-chase-ebay" : product ? "product-chase-ebay" : "set-chase-ebay";
  return (
    <Section
      id="chase-cards"
      title={on === "merch" ? `The cards everyone is chasing: ${setName}` : product ? `The cards worth pulling from ${setName}` : `${setName} chase cards`}
      kicker="TCGplayer market price, US$"
      href={product && cards.length > rows.length ? setHref : undefined}
      linkLabel="All chase cards"
    >
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th scope="col" className="px-3 py-2 font-medium">Card</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Market price</th>
              <th scope="col" className="px-3 py-2 text-center font-medium">TCGplayer</th>
              <th scope="col" className="px-3 py-2 text-center font-medium">eBay (Ad)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const detail = [c.no && `#${c.no}`, c.r].filter(Boolean).join(" · ");
              return (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <img src={chaseImage(c.id)} alt={`${c.n}${c.no ? `, ${setName} #${c.no}` : `, ${setName}`}`} width={40} height={56} loading="lazy" decoding="async" className="h-14 w-10 shrink-0 rounded bg-raised object-contain" />
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug">{c.n}</span>
                        {detail && <span className="block text-xs text-muted">{detail}</span>}
                      </span>
                    </div>
                  </td>
                  <td className="tabular px-3 py-2 text-right font-semibold">{chaseUsd(c.v)}</td>
                  <td className="px-3 py-2 text-center">
                    <OutboundLink href={tcgplayerAffiliateUrl(tcgplayerCardUrl(c.id), region, tcgPlacement)} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={tcgPlacement} className="inline-flex min-h-11 items-center px-2 font-semibold text-brand hover:underline" aria-label={`${c.n} on TCGplayer`}>
                      link
                    </OutboundLink>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <OutboundLink href={ebayCardSearchUrl(`${c.n} ${setName}${c.no ? ` ${c.no}` : ""}`, region, ebayPlacement)} rel={REL_SPONSORED} retailer={ebayRetailer(region)} placement={ebayPlacement} className="inline-flex min-h-11 items-center px-2 font-semibold text-brand hover:underline" aria-label={`${c.n} on eBay`}>
                      link
                    </OutboundLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        The price is TCGplayer&rsquo;s market price: what the card has recently sold for, in US dollars, not a seller&rsquo;s ask. The eBay link is a search. {AFFILIATE_NOTE_SHORT}
      </p>
    </Section>
  );
}
