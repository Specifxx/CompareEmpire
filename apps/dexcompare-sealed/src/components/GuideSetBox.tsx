import Link from "next/link";
import { REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import type { TcgplayerTile } from "@/lib/data";
import { thumb } from "@/lib/images";
import type { Region } from "@/lib/regions";
import { caseMaths, sealedTier } from "@/lib/sealed-rank";
import { OutboundLink } from "./OutboundLink";

const BOX_ALSO = ["elite trainer box", "etb"] as const;

/**
 * Boxes and cases everywhere, W6 (owner, 2026-12-18; DECISIONS.md): a guide about a set gets "Open the set": the set's case, then
 * its box (an Elite Trainer Box counts as a box here), each with its TCGplayer price as the button (the paid row, labelled Ad), and
 * the case's per-box price only when the case's own title says how many boxes it holds. Server HTML from the guide's request-time
 * read; `bx-only` so the programme's 20% holdout never sees it. Nothing to draw (no open case or box) draws nothing.
 */
/**
 * `linkable`: the tiles' slugs that have a page in this region (data.ts listedSlugs). A TCGplayer tile is a US product, and its page
 * is a 404 where no store here lists it, so those names are plain text (technical SEO audit, 2026-12-21: 404 links from guides).
 */
export function GuideSetBox({ region, setName, tiles, linkable }: { region: Region; setName: string; tiles: readonly TcgplayerTile[]; linkable: ReadonlySet<string> }) {
  if (!tiles.length) return null;
  const box = tiles.find((t) => sealedTier(`${t.type ?? ""} ${t.name}`, { boxAlso: BOX_ALSO }) === 1);
  return (
    <section data-ad="guide-box" aria-label={`Open ${setName}`} className="bx-only card mt-6 p-4">
      <p className="eyebrow">Open the set · {setName}</p>
      <ul role="list" className="mt-2 divide-y divide-line">
        {tiles.map((t) => {
          const isCase = sealedTier(`${t.type ?? ""} ${t.name}`, { boxAlso: BOX_ALSO }) === 0;
          const maths = isCase && box ? caseMaths({ priceCents: box.priceCents }, { priceCents: t.priceCents, title: t.name }) : null;
          return (
            <li key={t.slug} data-tier={isCase ? "case" : "box"} className="flex items-center gap-3 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(t.imageUrl, 160) ?? t.imageUrl} alt={t.name} width={48} height={48} loading="lazy" className="h-12 w-12 shrink-0 object-contain" />
              <div className="min-w-0 flex-1">
                {linkable.has(t.slug) ? (
                  <Link href={`/${region}/p/${t.slug}`} prefetch={false} className="line-clamp-1 text-sm font-semibold hover:text-brand hover:underline">
                    {t.name}
                  </Link>
                ) : (
                  <span className="line-clamp-1 text-sm font-semibold">{t.name}</span>
                )}
                {maths?.count && maths.perBoxCents ? (
                  <p className="text-xs text-muted">
                    {maths.count} boxes, about {tcgAdPrice(maths.perBoxCents, region, t.fx)} a box
                  </p>
                ) : null}
              </div>
              <OutboundLink
                href={tcgplayerAffiliateUrl(t.url, region, "guide-box")}
                rel={REL_SPONSORED}
                retailer={TCGPLAYER_RETAILER}
                placement="guide-box"
                item={{ product: t.slug, store: "tcgplayer" }}
                className="btn-primary shrink-0 flex-col px-3 py-1.5 text-center text-sm leading-tight"
              >
                <span className="num font-bold">{tcgAdPrice(t.priceCents, region, t.fx)}</span>
                <span className="text-[11px] font-normal">TCGplayer · Ad</span>
              </OutboundLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
