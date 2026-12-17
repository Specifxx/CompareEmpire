// Guide: Flowing Fists booster box vs ETB (blog batch, 2026-12-17). Built by set-reveal.tsx from REVEALS.me7, sourced there. The box
// and the ETB are this week's most-clicked Flowing Fists products (data/demand.json) and both are on pre-order.
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { REVEALS, revealBody, revealOutline } from "./set-reveal";

const GUIDE = GUIDE_BY_SLUG.get("flowing-fists-booster-box-vs-etb")!;
export const outline = (r: RegionInfo, data: GuideData) => revealOutline(GUIDE, "box-vs-etb", REVEALS.me7, r, data);
export const Body = revealBody(GUIDE, "box-vs-etb", REVEALS.me7);
