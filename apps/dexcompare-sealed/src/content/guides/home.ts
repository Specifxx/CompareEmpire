// The home page's guides shelf (owner, 2026-12-20: guides are "our biggest lever to get visitors … I see a lot of sites putting it on
// the homepage … very easily accessible"): which guides it shows. The pinned analysis first, then the newest guides Google is asked
// to index somewhere, four in all. Kept apart from index.ts so the registry stays a plain list.
import { latestGuides, GUIDE_BY_SLUG, guideRegions, type Guide } from "./index";
import type { Region } from "@/lib/regions";

/** Pinned to the front of the shelf while it is the flagship read: change it when the next big analysis ships. */
export const HOME_PINNED: readonly string[] = ["will-30th-celebration-etb-triple"];

export function homeGuides(region: Region, n = 4): Guide[] {
  const pinned = HOME_PINNED.map((s) => GUIDE_BY_SLUG.get(s)).filter((g): g is Guide => !!g && guideRegions(g).includes(region));
  const rest = latestGuides(region).filter((g) => !HOME_PINNED.includes(g.slug) && (!g.indexRegions || g.indexRegions.length > 0));
  return [...pinned, ...rest].slice(0, n);
}
