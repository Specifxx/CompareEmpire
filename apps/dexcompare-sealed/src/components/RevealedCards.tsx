import { OutboundLink } from "@/components/OutboundLink";
import { Section } from "@/components/Section";
import { AFFILIATE_NOTE_SHORT, REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl } from "@/lib/affiliate";
import { chaseImage, chaseUsd, tcgplayerCardUrl, type RevealCard } from "@/lib/chase-cards";
import { plural } from "@/lib/format";
import { formatRelease } from "@/lib/release";
import type { Region } from "@/lib/regions";
import type { Placement } from "@/lib/affiliate";

// The set-launch reveal hub on an upcoming set's pre-order page (DECISIONS.md 2026-12-19; lib/chase-cards.ts revealsOfGroup): every
// card TCGplayer lists for the set so far, newest first, from the daily chase import. No card pages of our own (DECISIONS.md
// 2026-11-30): each tile's link is TCGplayer's own page, sponsored. The dearest priced cards lead when presale sales give a price.
export const REVEALS_SHOWN = 24;
const NEW_DAYS = 7;

export function RevealedCards({ setName, region, cards, today }: { setName: string; region: Region; cards: readonly RevealCard[]; today: string }) {
  if (!cards.length) return null;
  const cut = new Date(Date.parse(`${today}T00:00:00Z`) - NEW_DAYS * 86_400_000).toISOString().slice(0, 10);
  const fresh = cards.filter((c) => c.since > cut).length;
  const chase = cards.filter((c) => c.v > 0).sort((a, b) => b.v - a.v).slice(0, 4);
  const shown = cards.slice(0, REVEALS_SHOWN);
  const rest = cards.slice(REVEALS_SHOWN);
  const grid = (list: readonly RevealCard[], placement: Placement) => (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {list.map((c) => (
        <li key={c.id} className="card flex flex-col gap-1.5 p-3">
          <div className="aspect-[5/7] w-full overflow-hidden rounded-lg bg-raised">
            <img src={chaseImage(c.id)} alt={`${c.n}${c.no ? `, ${setName} #${c.no}` : `, ${setName}`}`} width={200} height={280} loading="lazy" decoding="async" className="h-full w-full object-contain" />
          </div>
          <span className="line-clamp-2 text-sm font-semibold leading-snug">{c.n}</span>
          <span className="text-xs text-muted">{[c.no && `#${c.no}`, c.r].filter(Boolean).join(" · ")}</span>
          <span className="mt-auto flex items-center justify-between gap-2 text-sm">
            <span className="tabular font-semibold">{c.v > 0 ? chaseUsd(c.v) : <span className="font-normal text-muted">No sale yet</span>}</span>
            <OutboundLink href={tcgplayerAffiliateUrl(tcgplayerCardUrl(c.id), region, placement)} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={placement} className="inline-flex min-h-11 items-center px-1 font-semibold text-brand hover:underline" aria-label={`${c.n} on TCGplayer`}>
              link
            </OutboundLink>
          </span>
        </li>
      ))}
    </ol>
  );
  return (
    <Section id="spoilers" title={`${setName} spoilers: every card revealed so far`} kicker={`${plural(cards.length, "card")} revealed${fresh ? ` · ${fresh} new this week` : ""}`}>
      <p className="max-w-3xl text-sm text-muted">
        Every {setName} card TCGplayer has listed so far, newest first (latest {formatRelease(cards[0].since)}), read again every day, so new reveals appear here
        on their own. Prices are TCGplayer&rsquo;s market price from presale sales, in US$, where there are any.
      </p>
      {chase.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 font-display text-lg font-bold tracking-tight">Most valuable so far</h3>
          {grid(chase, "preorder-reveal-chase-tcgplayer")}
        </div>
      )}
      <div className="mt-6">{grid(shown, "preorder-reveal-tcgplayer")}</div>
      {rest.length > 0 && (
        <details className="mt-6">
          <summary className="chip cursor-pointer py-2">Show every revealed {setName} card ({cards.length})</summary>
          <div className="mt-6">{grid(rest, "preorder-reveal-tcgplayer")}</div>
        </details>
      )}
      <p className="mt-3 text-xs text-muted">The TCGplayer links are affiliate links. {AFFILIATE_NOTE_SHORT}</p>
    </Section>
  );
}
