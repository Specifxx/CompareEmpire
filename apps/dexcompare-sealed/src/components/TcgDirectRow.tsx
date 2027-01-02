"use client";

import { useEffect, useState } from "react";
import { OutboundLink } from "./OutboundLink";
import { REL_SPONSORED, TCGPLAYER_RETAILER } from "@/lib/affiliate";
import { directNote, withSharedId, type DirectNote } from "@/lib/tcg-direct";

/** A card page's TCGplayer row. Server HTML is the plain row; a browser in Canada, the UK or Australia adds what shipping there costs. */
export function TcgDirectRow({ href, what, card }: { href: string; what: string; card: string }) {
  const [direct, setDirect] = useState<DirectNote | null>(null);
  useEffect(() => {
    let saved: string | null = null;
    let tz: string | undefined;
    try {
      saved = localStorage.getItem("dex-region");
    } catch {
      /* storage blocked: the time zone decides */
    }
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      /* no Intl time zone */
    }
    setDirect(directNote(saved, tz));
  }, []);
  return (
    <li className="card flex items-center justify-between gap-3 px-4 py-3">
      <span className="min-w-0">
        <span className="block font-semibold">
          TCGplayer <span className="text-xs font-normal text-muted">Ad</span>
        </span>
        <span className="block truncate text-xs text-muted">{what}</span>
        {direct && <span className="block text-xs text-muted">{direct.note}</span>}
      </span>
      <OutboundLink href={direct ? withSharedId(href, direct.sharedId) : href} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement="card-tcgplayer" className="btn-buy min-h-11 shrink-0" aria-label={`${card}: TCGplayer`}>
        {/market price/.test(what) ? "View deal" : "Check on TCGplayer"}
      </OutboundLink>
    </li>
  );
}
