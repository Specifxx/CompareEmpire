// Guide: the Astral Radiance booster box price (Search Recovery, 2026-11-29): set-booster-box-price.tsx with this set's codes. Search Console
// shows "astral radiance booster box" and its ETB searches with no page of our own for them; this answers them from the stores' listings.
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { setBoxBody, setBoxOutline, type SetBoxSpec } from "./set-booster-box-price";

const SPEC: SetBoxSpec = {
  slug: "astral-radiance-booster-box-price",
  code: "swsh10",
  other: "swsh9",
  relation: "before",
  links: [
    { slug: "cheapest-pokemon-booster-box", label: "The cheapest booster box" },
    { slug: "pokemon-center-etb-vs-elite-trainer-box", label: "Pokémon Center ETB vs Elite Trainer Box" },
  ],
};

export function outline(r: RegionInfo, data: GuideData) {
  return setBoxOutline(SPEC, r, data);
}
export const Body = setBoxBody(SPEC);
