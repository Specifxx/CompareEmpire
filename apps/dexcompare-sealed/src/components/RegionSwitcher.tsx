"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { REGION_LIST, isRegion, type Region } from "@/lib/regions";
import { regionSwitchEvent } from "@/lib/click-events";
import { send } from "@/lib/track-client";
import { pickRegion } from "./RegionSuggest";
import { Flag } from "./Flag";

/** The path after the region segment: "/au/sets/pitch-black" → "/sets/pitch-black", "/au" → "", "/about" → "/about". */
export function pathAfterRegion(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length && isRegion(parts[0])) parts.shift();
  return parts.length ? `/${parts.join("/")}` : "";
}

/**
 * The same page in another region. On a region page (`current` set) that is the same path with the first segment swapped;
 * on a page with no region of its own (About, the legal pages, a 404 even under /au/…) it is the region's home.
 * Three pages may have no copy to go to (2026-12-22): a store (it sells in one region: that region's store list instead), a US-only
 * section (that region's home) and one week's price chart (a week is drawn only where enough prices moved: that region's latest chart).
 * Page 7 of a list is page 1 of the other region's.
 */
export function regionSwitchHref(pathname: string, to: Region, current: Region | null): string {
  const first = pathname.split("/").filter(Boolean)[0];
  if (!current || !isRegion(first)) return `/${to}`;
  if (to === first) return pathname;
  const rest = pathAfterRegion(pathname).replace(/\/page\/\d+$/, "");
  const [section, deeper] = rest.split("/").filter(Boolean);
  if (section === "stores" && deeper) return `/${to}/stores`;
  if (section === "charts" && deeper) return `/${to}/charts`;
  if (US_ONLY_SECTIONS.includes(section) && to !== "us") return `/${to}`;
  return `/${to}${rest}`;
}

/**
 * Follow the switch link only to a page every region has (its home, a section like /deals). A deeper page (a product, a set, a type,
 * a store) exists only where something is listed: elsewhere it redirects, and the switcher would hand crawlers six of those per page.
 * Those links are nofollow; the page's own hreflang set (lib/seo.ts regionAlternates) names the regional copies that do exist.
 */
export function regionSwitchFollow(pathname: string, current: Region | null, to?: Region): boolean {
  const rest = pathAfterRegion(pathname).split("/").filter(Boolean);
  // A US-only section (it has no other regional copy) is followed only to the US (technical SEO audit, 2026-12-21).
  if (current && to && to !== "us" && rest.length === 1 && US_ONLY_SECTIONS.includes(rest[0])) return false;
  return !current || rest.length < 2;
}

/** Sections that exist only under /us: every other region's URL redirects to the US page. */
export const US_ONLY_SECTIONS: readonly string[] = ["missed-the-drawing", "in-stock-at-msrp"];

// Plain links, not a redirect: each region is its own set of pages.
//
// `compact`: a flag-only, 44×44 button below lg (the phone header's one row has room for the logo mark, the search box, this and
// the menu button), the flag-and-code chip from lg up. Without it, the chip at every width; with no region, "Choose region".
// `soft`: a page with no region of its own showing the visitor's (HeaderNav.tsx SoftRegionSwitcher): a pick switches the page's
// links in place (RegionSuggest.tsx pickRegion) instead of leaving it; the links still go to each region's home without script.
export function RegionSwitcher({ region, compact = false, soft = false }: { region: Region | null; compact?: boolean; soft?: boolean }) {
  const pathname = usePathname() || "/";
  const ref = useRef<HTMLDetailsElement>(null);
  const current = region ? REGION_LIST.find((r) => r.region === region) : null;

  useEffect(() => {
    if (region && !soft) {
      try {
        localStorage.setItem("dex-region", region);
      } catch {
        /* storage blocked — fine */
      }
    }
  }, [region, soft]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    // Escape closes the list and gives focus back to its button (a <details> has no Escape of its own).
    const esc = (e: KeyboardEvent) => {
      const d = ref.current;
      if (e.key !== "Escape" || !d?.open) return;
      d.open = false;
      d.querySelector("summary")?.focus();
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  const label = current ? `Region: ${current.name}. Change region` : "Choose region";
  return (
    <details ref={ref} className="relative shrink-0">
      <summary
        aria-label={label}
        title={label}
        className={`chip cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden ${
          compact ? "h-11 w-11 justify-center px-0 text-xl lg:h-9 lg:w-auto lg:px-3 lg:text-sm" : "h-11 lg:h-9"
        }`}
      >
        {current ? (
          <Flag code={current.short} className={compact ? "lg:text-base" : ""} />
        ) : (
          <span aria-hidden="true" className={compact ? "leading-none lg:text-base" : ""}>
            🌏
          </span>
        )}
        <span className={compact ? "hidden lg:inline" : ""}>{current?.short ?? "Choose region"}</span>
        <svg viewBox="0 0 20 20" className={`h-3.5 w-3.5 text-faint ${compact ? "hidden lg:block" : ""}`} aria-hidden="true">
          <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </summary>
      <div className="card absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] max-sm:fixed max-sm:inset-x-4 max-sm:top-16 max-sm:right-4 max-sm:w-auto max-sm:max-w-none p-1.5 shadow-lift">
        <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">Each region compares its own stores, in its own currency</p>
        <ul>
          {REGION_LIST.map((r) => (
            <li key={r.region}>
              <Link
                href={regionSwitchHref(pathname, r.region, soft ? null : region)}
                prefetch={false}
                rel={r.region !== region && !regionSwitchFollow(pathname, soft ? null : region, r.region) ? "nofollow" : undefined}
                aria-current={r.region === region ? "true" : undefined}
                onClick={(e) => {
                  if (r.region !== region) send(regionSwitchEvent(region ?? null, r.region));
                  if (soft && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) {
                    e.preventDefault();
                    pickRegion(r.region);
                  }
                  if (ref.current) ref.current.open = false;
                }}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-raised ${r.region === region ? "bg-raised font-semibold" : ""}`}
              >
                <Flag code={r.short} className="text-lg" />
                <span className="flex-1">{r.name}</span>
                <span className="text-xs text-muted">{r.currency}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
