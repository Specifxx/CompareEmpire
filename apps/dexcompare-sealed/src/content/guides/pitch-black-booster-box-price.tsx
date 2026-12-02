// Guide: the Pitch Black booster box price (Search Recovery weekly guide batch, 2026-12-02; owner: "useful guides to get our seo up").
// set-booster-box-price.tsx with this set's codes: today's box, ETB and bundle with the price per pack, against Chaos Rising, and the checks before buying.
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { setBoxBody, setBoxOutline, type SetBoxSpec } from "./set-booster-box-price";

const SPEC: SetBoxSpec = {
  slug: "pitch-black-booster-box-price",
  code: "me5",
  other: "me4",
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
