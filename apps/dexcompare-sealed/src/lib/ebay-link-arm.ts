// The phone eBay link test (Click Integrity, 2026-11-30; DECISIONS.md "Phone eBay link format test"). About a fifth of eBay's
// earnings arrive with NO customid: phone sales under ToolId 10049, the eBay app's hand-off, which drops our sub-id on the way into
// the app. This asks whether eBay's own redirect (rover.ebay.com) carries the tag through that hand-off better than today's direct
// search link. Phone visitors only (a phone user agent), 50/50 in the browser (localStorage `ebay-link-arm`):
//   "ph"  today's direct EPN search link, its customid marked "-ph" so EPN's report can tell phone clicks apart.
//   "rv"  the same search through https://rover.ebay.com/rover/1/<mkrid>/1?mpre=<search>, same campaign, customid marked "-rv".
// Only OUR search links (/sch/ on an eBay host, campid ours) are touched; an eBay-vended listing URL is used exactly as eBay returned
// it (listingHref), so it never enters the test. The href is swapped inside the click handler, before the browser follows it.
// Counted through ONE event, `ebay_arm` {k}: "<arm>:click". Read from 4 Dec: EPN tagged sales per arm (customid suffix) per click,
// and the no-tag share overall. Ship the winner by making linkArm() return it for every phone; drop the test by returning null.
import { EBAY_CAMPAIGN_ID, isEbayHost } from "@/lib/affiliate";

export const EBAY_LINK_ARM_KEY = "ebay-link-arm";
export type LinkArm = "ph" | "rv";
const CUSTOMID_MAX = 60;

export const isPhoneAgent = (ua: string): boolean => !/iPad|Tablet/i.test(ua) && /\b(?:iPhone|iPod|Android.*Mobile|Mobile.*Android)\b|\bMobi/i.test(ua);

/** The customid with an arm's suffix, kept within EPN's 60 characters and its [a-z0-9_-] alphabet. */
export function armCustomId(customid: string, arm: LinkArm): string {
  const base = customid.replace(/-(?:ph|rv)$/, ""); // already sanitised by affiliateSubId: only the suffix changes
  return `${base.slice(0, CUSTOMID_MAX - 3)}-${arm}`;
}

/** One of OUR tagged eBay searches (https, an eBay site, /sch/, our campaign, a customid), or null. */
function ourSearch(href: string): URL | null {
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port || !isEbayHost(u.hostname) || /^rover\./i.test(u.hostname)) return null;
  if (!u.pathname.startsWith("/sch/") || u.searchParams.get("campid") !== EBAY_CAMPAIGN_ID) return null;
  if (!u.searchParams.get("customid") || !/^\d{3}-\d{5}-\d{5}-\d$/.test(u.searchParams.get("mkrid") ?? "")) return null;
  return u;
}

/** The href for an arm, or null when the link is not in the test (left exactly as it was). Pure. */
export function armHref(href: string, arm: LinkArm): string | null {
  const u = ourSearch(href);
  if (!u) return null;
  const customid = armCustomId(u.searchParams.get("customid") ?? "", arm);
  if (arm === "ph") {
    u.searchParams.set("customid", customid);
    return u.toString();
  }
  const mkrid = u.searchParams.get("mkrid") as string;
  const dest = new URL(u.toString());
  for (const k of ["mkevt", "mkcid", "mkrid", "siteid", "campid", "toolid", "customid"]) dest.searchParams.delete(k);
  const r = new URL(`https://rover.ebay.com/rover/1/${mkrid}/1`);
  r.searchParams.set("mpre", dest.toString());
  r.searchParams.set("campid", EBAY_CAMPAIGN_ID);
  r.searchParams.set("toolid", "10001");
  r.searchParams.set("customid", customid);
  r.searchParams.set("mkevt", "1");
  r.searchParams.set("mkcid", "1");
  return r.toString();
}

/** This visitor's arm: null off a phone (or with no storage). Browser only. */
export function linkArm(): LinkArm | null {
  try {
    if (!isPhoneAgent(navigator.userAgent)) return null;
    const had = localStorage.getItem(EBAY_LINK_ARM_KEY);
    if (had === "ph" || had === "rv") return had;
    const arm: LinkArm = Math.random() < 0.5 ? "ph" : "rv";
    localStorage.setItem(EBAY_LINK_ARM_KEY, arm);
    return arm;
  } catch {
    return null;
  }
}

/**
 * On an eBay click: swap the anchor's href for its arm's before the browser follows it. Returns the arm used, or null.
 * The original href is kept on the anchor (data-ebay-orig) and every click works from it, so a second tap on a swapped link
 * is counted like the first. Never inside the quick view (its own A/B runs to 3 Dec, and nothing there may change).
 */
export function applyLinkArm(el: Element | null): LinkArm | null {
  try {
    if (!(el instanceof HTMLAnchorElement) || el.closest('[role="dialog"]')) return null;
    const arm = linkArm();
    if (!arm) return null;
    const orig = el.dataset.ebayOrig ?? el.href;
    // The page links to our /go (no raw affiliate URL in the HTML): the arm rewrites the destination INSIDE it, so the server still
    // follows the person on to eBay (and a bot to the plain page).
    const go = new URL(orig, location.href);
    const wrapped = go.pathname === "/go" && go.searchParams.get("s") === "ebay";
    const next = armHref(wrapped ? (go.searchParams.get("u") ?? "") : orig, arm);
    if (!next) return null;
    el.dataset.ebayOrig = orig;
    if (wrapped) {
      go.searchParams.set("u", next);
      el.href = go.toString();
    } else el.href = next;
    return arm;
  } catch {
    return null;
  }
}
