// Server side of the launch gallery: reads data/launch/<slug>.json (scripts/launch-cards.ts). No card pages of our own here (DECISIONS.md
// 2026-11-30), so a card's link is TCGplayer's page, tagged.
import fs from "node:fs";
import path from "node:path";
import { tcgplayerAffiliateUrl } from "./affiliate";
import { tcgplayerCardUrl } from "./chase-cards";
import { orderLabel, toGallery, type LaunchRow } from "./launch-cards";
import { LAUNCHES } from "./launches";
import type { Region } from "./regions";

export function readLaunch(slug: string): { readAt: string; cards: LaunchRow[] } | null {
  const f = path.join(process.cwd(), "data", "launch", `${slug}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}

export function launchGallery(slug: string, region: Region) {
  const file = readLaunch(slug);
  const rows = file?.cards.filter((c) => c.pic) ?? [];
  if (!file || !rows.length) return null;
  const launch = LAUNCHES.find((l) => l.slug === slug);
  return {
    readAt: file.readAt,
    rows,
    order: orderLabel(rows),
    cards: toGallery(rows, (id) => ({ href: tcgplayerAffiliateUrl(tcgplayerCardUrl(id), region, "launch-gallery-tcgplayer"), hrefLabel: "See it on TCGplayer · Ad", ad: true }), launch?.fields.kind),
  };
}
