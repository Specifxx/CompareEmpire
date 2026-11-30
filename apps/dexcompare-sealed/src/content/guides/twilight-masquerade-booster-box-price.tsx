// Guide: the Twilight Masquerade booster box price (Search Recovery, 2026-11-30; owner: "useful guides to get our seo up"). set-booster-box-price.tsx
// with this set's codes: today's box, ETB and bundle with the price per pack, against Temporal Forces, and the checks before buying.
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { setBoxBody, setBoxOutline, type SetBoxSpec } from "./set-booster-box-price";

const SPEC: SetBoxSpec = {
  slug: "twilight-masquerade-booster-box-price",
  code: "sv6",
  other: "sv5",
  relation: "before",
  links: [
    { slug: "cheapest-pokemon-booster-box", label: "The cheapest booster box" },
    { slug: "booster-box-vs-etb-vs-booster-bundle", label: "Booster box vs ETB vs booster bundle" },
  ],
};

export function outline(r: RegionInfo, data: GuideData) {
  return setBoxOutline(SPEC, r, data);
}
export const Body = setBoxBody(SPEC);
