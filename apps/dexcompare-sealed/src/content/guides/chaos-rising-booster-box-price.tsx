// Guide: the Chaos Rising booster box price (trend guide batch, 2026-12-07: the Chaos Rising box is among the most-clicked products this week,
// data/demand.json, and had no box-price page). set-booster-box-price.tsx with this set's codes: today's box, ETB and bundle with
// the price per pack, against Perfect Order, and the checks before buying.
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { setBoxBody, setBoxOutline, type SetBoxSpec } from "./set-booster-box-price";

const SPEC: SetBoxSpec = {
  slug: "chaos-rising-booster-box-price",
  code: "me4",
  other: "me3",
  relation: "before",
  links: [
    { slug: "pokemon-chaos-rising-vs-perfect-order", label: "Chaos Rising vs Perfect Order" },
    { slug: "booster-box-vs-etb-vs-booster-bundle", label: "Booster box vs ETB vs booster bundle" },
  ],
};

export function outline(r: RegionInfo, data: GuideData) {
  return setBoxOutline(SPEC, r, data);
}
export const Body = setBoxBody(SPEC);
