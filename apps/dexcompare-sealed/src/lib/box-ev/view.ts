// Box worth: what the page sends the browser (server side). The card lists shrink to prices only (the browser re-runs the average and
// the simulation when the reader changes the floor); names travel only for the best pulls, worked out here.
import { cardPath } from "../card-prices";
import { cardChances, hitsPerBox, type ResolvedBooster } from "./model";
import type { BoxView } from "./shared";
import type { BoxKind } from "./types";

export function boxView(kind: BoxKind, b: ResolvedBooster, pulls = 12): BoxView {
  return {
    kind,
    packs: b.packs,
    slots: b.slots.map((s) => ({
      label: s.label,
      count: s.count,
      outcomes: s.outcomes.filter((o) => o.p).map((o) => ({ label: o.label, p: o.p, vals: o.cards.map((c) => c.v).filter((v): v is number => v != null) })),
    })),
    hits: hitsPerBox(b),
    pulls: cardChances(b)
      .filter((c) => c.v != null && c.inBox > 0)
      .sort((a, c) => (c.v ?? 0) - (a.v ?? 0))
      .slice(0, pulls)
      .map((c) => ({ id: c.id, name: c.n, href: cardPath(c.g, c.s), v: c.v ?? 0, inBox: c.inBox })),
  };
}
