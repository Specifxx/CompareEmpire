// The home page's guides shelf (owner, 2026-12-20): the second block of the page, right under the in-stock shelf and its ads, so
// the products still come first (2026-11-13) and the guides are one scroll away on every phone. Four guide cards with real product
// photos (GuideCard: the guide's own product, else its TCGplayer photo, never a drawn cover); a swipe row on phones, four across on
// a desktop. Plain links, server-drawn, no prefetch.
import type { Guide } from "@/content/guides";
import { GuideCard } from "@/content/guides/kit";
import type { ProductCardData } from "@/lib/data";
import type { RegionInfo } from "@/lib/regions";
import { Section } from "@/components/Section";

export function HomeGuides({ r, guides, thumbs, className = "reveal mt-16 sm:mt-24" }: { r: RegionInfo; guides: readonly Guide[]; thumbs: ReadonlyMap<string, ProductCardData | null>; className?: string }) {
  if (guides.length < 2) return null;
  return (
    <Section title="Guides & price analysis" kicker="Read before you buy" href={`/${r.region}/guides`} linkLabel="All guides" className={className}>
      <ul
        role="list"
        data-home-guides=""
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4"
      >
        {guides.map((g) => (
          <li key={g.slug} className="flex w-[78%] shrink-0 snap-start sm:w-auto">
            <GuideCard r={r} guide={g} headingLevel={3} product={thumbs.get(g.slug) ?? null} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
