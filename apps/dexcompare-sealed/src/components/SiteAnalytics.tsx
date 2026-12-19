"use client";

import { useEffect } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";
import { readCampaign } from "@/lib/campaign";
import { isAutomatedBrowser } from "@/lib/automated-browser";

// Vercel Web Analytics, with the query string dropped from every page view:
// /au/sealed?q=… would otherwise send whatever a visitor typed into search.
// The path is enough to count the page. beforeSend has to be a client-side
// function, which is why this is its own component rather than the layout's.
// A scripted browser (navigator.webdriver, or a UA naming itself a bot) sends nothing: each event is billed and scraper fleets
// run real Chrome (lib/automated-browser.ts). People are never filtered; links and tags are untouched.
// Page views are sampled 1 in 3 VISITORS (owner, 2026-12-19: Vercel Web Analytics was about $1.1 a day on this site). The same visitors are
// kept on every page, so a visit stays whole; a read of Visitors and Page Views multiplies by PAGE_VIEW_SAMPLE. Custom events
// (buy_click and the rest) are never sampled here.
export const PAGE_VIEW_SAMPLE = 3;
let pvSampled: boolean | null = null;
function inPageViewSample(): boolean {
  if (pvSampled != null) return pvSampled;
  try {
    let v = window.localStorage.getItem("pv-sample3");
    if (v !== "1" && v !== "0") {
      v = Math.random() < 1 / PAGE_VIEW_SAMPLE ? "1" : "0";
      window.localStorage.setItem("pv-sample3", v);
    }
    pvSampled = v === "1";
  } catch {
    pvSampled = Math.random() < 1 / PAGE_VIEW_SAMPLE;
  }
  return pvSampled;
}

function stripQuery(event: BeforeSendEvent): BeforeSendEvent | null {
  if (isAutomatedBrowser()) return null;
  if (event.type === "pageview" && !inPageViewSample()) return null;
  try {
    const u = new URL(event.url);
    if (!u.search) return event;
    // Keep only the utm_* tags (an ad's campaign is how Vercel counts its visitors; 2026-11-14).
    const keep = new URLSearchParams();
    for (const [k, v] of u.searchParams) if (/^utm_(source|medium|campaign)$/.test(k)) keep.set(k, v);
    const q = keep.toString();
    return { ...event, url: `${u.origin}${u.pathname}${q ? `?${q}` : ""}` };
  } catch {
    /* not a URL we can parse: send as-is */
  }
  return event;
}

export function SiteAnalytics() {
  // First touch of the tab: the landing URL's utm_campaign, kept for the buy click (lib/campaign.ts).
  useEffect(() => {
    readCampaign();
  }, []);
  // Reliable images (owner, 2026-11-23 UX review, P1 15: two guide thumbnails were blank on first load). Every <img> reserves its
  // size already; one that fails is tried once more (a share card drawn on first request can time out), then shows the site's
  // mark on its plate instead of a broken picture.
  useEffect(() => {
    const onError = (e: Event) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || img.dataset.fallback === "1") return;
      if (img.dataset.retried !== "1") {
        img.dataset.retried = "1";
        const src = img.currentSrc || img.src;
        window.setTimeout(() => {
          img.removeAttribute("srcset");
          img.src = src + (src.includes("?") ? "&" : "?") + "r=1";
        }, 1500);
        return;
      }
      img.dataset.fallback = "1";
      img.removeAttribute("srcset");
      img.src = "/icon.svg";
      img.style.objectFit = "contain";
      img.style.padding = "18%";
      img.style.opacity = "0.35";
    };
    window.addEventListener("error", onError, true);
    return () => window.removeEventListener("error", onError, true);
  }, []);
  return <Analytics beforeSend={stripQuery} />;
}
