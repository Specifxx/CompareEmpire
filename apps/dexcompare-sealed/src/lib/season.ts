// Seasonal themes, ported from RiftCompare (Specifxx/TCGEmpire src/lib/season.ts; owner, 2026-10-24: "make the site
// Halloween-themed like RiftCompare, automatically reverting after Halloween"). A season is a date window in the VISITOR's local time; inside it,
// SEASON_BOOT_SCRIPT stamps `data-season` on <html> before first paint, and globals.css (the `[data-season]` rules) and
// components/season/HalloweenDecor.tsx dress the site from that attribute.
//
// Why the client decides, not the server: every page is CDN-cached for up to a day and
// reads no cookie or header, so a server-side date check would switch the theme on and off up
// to a day late. The attribute flips at the visitor's own midnight. The server
// only decides whether to include season-only MARKUP at all
// (`seasonMarkupLive`), with a day of slack either side so the cached HTML
// always has it while the attribute could be on; CSS hides it otherwise.
//
// Preview / test override: `?season=halloween` turns it on for that page load,
// `?season=off` turns it off, whatever the date.

// Christmas (owner, 2026-11-01: "now that it's November, we want to make all of
// the sites Christmas themed"): 1 November to Boxing Day. To switch it off
// early, set its `to` to yesterday's date (or delete the entry): no other file
// decides it. `?season=christmas` previews it, `?season=off` hides any season.
export type Season = "halloween" | "christmas";

/** The one switch for the festive layer (owner, 2026-11-12, "more festive again", after the 2026-11-08 tone-down): the home
 *  page's gift-guide banner and the data-festive attribute that the top hairline and the pill/strip accents key on in globals.css.
 *  Set it to false after New Year to remove them; the layer also ends by itself when the season window closes on 26 December. */
export const CHRISTMAS_FESTIVE_LAYER = true;

/** Inclusive month/day window, in the visitor's local time. Month is 1-12. */
export const SEASONS: Record<Season, { from: [number, number]; to: [number, number] }> = {
  // Through Halloween night; gone on 1 November.
  halloween: { from: [10, 16], to: [10, 31] },
  // From 1 November through Boxing Day; gone on 27 December.
  christmas: { from: [11, 1], to: [12, 23] }, // owner, 2026-12-23: Boxing Day sales take over from Christmas Eve
};

function md(d: Date): number {
  return (d.getMonth() + 1) * 100 + d.getDate();
}

export function seasonAt(d: Date): Season | null {
  const v = md(d);
  for (const [name, w] of Object.entries(SEASONS) as [Season, (typeof SEASONS)[Season]][]) {
    if (v >= w.from[0] * 100 + w.from[1] && v <= w.to[0] * 100 + w.to[1]) return name;
  }
  return null;
}

/** Server-side: include season-only markup? A day of slack either side of the
 *  window, so a page cached just before the start (or rendered in a timezone a
 *  day behind the visitor's) still carries it. */
export function seasonMarkupLive(season: Season, now: Date = new Date()): boolean {
  const day = 86_400_000;
  return [now, new Date(now.getTime() - day), new Date(now.getTime() + day)].some((d) => seasonAt(d) === season);
}

// Inline, dependency-free, never throws. Kept in step with seasonAt() by
// tests/season.test.ts, which runs it in a VM against the same dates.
//
// The observer keeps the attribute through a failed hydration: React then
// re-renders the root and resets <html>'s attributes to its props, and
// data-season is not one of them. (Measured on RiftCompare's live phone homepage, 2026-10-16.)
const WINDOWS = (Object.entries(SEASONS) as [Season, (typeof SEASONS)[Season]][]).map(([n, w]) => [
  n,
  w.from[0] * 100 + w.from[1],
  w.to[0] * 100 + w.to[1],
]);
export const SEASON_BOOT_SCRIPT = `(function(){try{var W=${JSON.stringify(WINDOWS)},i,q=(location.search.match(/[?&]season=([a-z]+)/)||[])[1];var s=null;if(q){for(i=0;i<W.length;i++)if(W[i][0]===q)s=q}else{var d=new Date(),v=(d.getMonth()+1)*100+d.getDate();for(i=0;i<W.length;i++)if(v>=W[i][1]&&v<=W[i][2])s=W[i][0]}if(s){var e=document.documentElement;e.setAttribute("data-season",s);if(typeof MutationObserver=="function")new MutationObserver(function(){if(e.getAttribute("data-season")!==s)e.setAttribute("data-season",s)}).observe(e,{attributes:true,attributeFilter:["data-season"]})}}catch(e){}})();`;
