"use client";

import { OutboundLink } from "@/components/OutboundLink";
import { LaunchGallery, type LaunchGalleryProps } from "@/components/launch-gallery/LaunchGallery";
import { REL_SPONSORED, TCGPLAYER_RETAILER } from "@/lib/affiliate";

/** The launch card gallery with this site's own shop link, so a click to TCGplayer is counted like every other. */
export function GuideGallery(props: LaunchGalleryProps) {
  return (
    <LaunchGallery
      {...props}
      buy={(c, className) => (
        <OutboundLink href={c.href!} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement="launch-gallery-tcgplayer" className={className} aria-label={`${c.name} on TCGplayer, ad`}>
          {c.hrefLabel}
        </OutboundLink>
      )}
    />
  );
}
