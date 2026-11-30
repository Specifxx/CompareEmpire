"use client";

import { track } from "@vercel/analytics";
import { mktOrderClick } from "@/lib/mkt-order";
import type { ReactNode } from "react";
import { abClick, useAb } from "@/lib/ab-client";
import { rtClick, useRowsTest } from "@/lib/rows-test-client";
import { AMAZON_REL, amazonLabel, type AmazonPlacement } from "@/lib/amazon";
import type { Region } from "@/lib/regions";
import { amazonClickEvent, amazonGa4Params, buyEvents, networkGoHref } from "@/lib/click-events";
import type { Placement } from "@/lib/affiliate";
import { campaignEvent, readCampaign } from "@/lib/campaign";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * An Amazon link (lib/amazon.ts): a plain <a target="_blank" rel="sponsored nofollow noopener"> straight to the region's Amazon with
 * the owner's tag, built on the server (the href arrives as it will be followed: no redirect, no /go). A click (left, or middle through
 * auxclick, like OutboundLink) records:
 *   • buy_click { retailer: "Amazon AU" / "Amazon US" / …, placement } (Vercel), so Amazon sits beside the stores in the same report;
 *   • amazon_click { product, region } on Vercel's Pro plan ({ product, region, page } with Web Analytics Plus);
 *   • amazon_click { product, region, page } in GA4, when GA4 is loaded (lib/ga4.ts).
 * `product` is the product's slug, or what the link searches for ("set:phantasmal-flames", "type:elite-trainer-boxes", "guide:…").
 */
export function AmazonLink({ region, href, product, placement, className, children }: { region: Region; href: string; product: string; placement: AmazonPlacement; className?: string; children: ReactNode }) {
  const ab = useAb();
  const rt = useRowsTest();
  function record(el: Element | null) {
    abClick(ab, amazonLabel(region), placement, AMAZON_REL);
    mktOrderClick(el, amazonLabel(region));
    rtClick(rt, amazonLabel(region), placement, AMAZON_REL);
    try {
      const pathname = window.location.pathname;
      for (const [name, props] of buyEvents({ retailer: amazonLabel(region), placement, rel: AMAZON_REL, pathname, item: { product, store: region === "nz" ? "amazon-au" : `amazon-${region}` } })) track(name, props);
      const extra = campaignEvent(readCampaign(), amazonLabel(region));
      if (extra) track(extra[0], extra[1]);
      const [name, props] = amazonClickEvent({ product, pathname });
      track(name, props);
      window.gtag?.("event", "amazon_click", amazonGa4Params({ product, pathname }));
    } catch {
      /* analytics must never get in the way of the link */
    }
  }
  return (
    <a
      href={networkGoHref(href, placement as Placement, region)}
      target="_blank"
      rel={AMAZON_REL}
      className={className}
      data-amazon={placement}
      onClick={(e) => {
        if (e.button === 0) record(e.currentTarget);
      }}
      onAuxClick={(e) => {
        if (e.button === 1) record(e.currentTarget);
      }}
    >
      {children}
    </a>
  );
}
