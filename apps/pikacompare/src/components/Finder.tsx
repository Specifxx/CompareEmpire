"use client";
// The gift finder: every product's per-region price is in the page (static), filtered in the browser. No request is made.
import { useMemo, useState } from "react";
import GiftTile from "./GiftTile";
import { useRegion } from "./useRegion";
import { KIND_LABEL, type Kind } from "@/lib/kinds";
import { AGE_KINDS, BUDGET_TIERS, GUIDE_BY_SLUG, inTier, tierRange, type AgeGroup, type BudgetTier } from "@/lib/gifts";
import type { GiftItem } from "@/lib/gift-item";
import { money, REGIONS, type Region } from "@/lib/regions";

export interface FinderItem extends GiftItem {
  g: Record<Region, number>;
}

const AGES: [AgeGroup | "", string][] = [
  ["", "Any age"],
  ["first-cards", "6 to 8"],
  ["kids", "9 to 12"],
  ["learn-to-play", "Wants to play"],
  ["teens-collectors", "Teens & collectors"],
];

export default function Finder({ items }: { items: FinderItem[] }) {
  const r = useRegion();
  const [tier, setTier] = useState<BudgetTier | "">("");
  const [age, setAge] = useState<AgeGroup | "">("");
  const [kind, setKind] = useState<Kind | "">("");
  const [q, setQ] = useState("");
  const [n, setN] = useState(24);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items
      .filter((it) => {
        const price = it.p[r];
        if (!price) return false;
        if (tier && !inTier(price, tier, r)) return false;
        if (age && !AGE_KINDS[age].includes(it.k)) return false;
        if (kind && it.k !== kind) return false;
        const name = it.n.toLowerCase();
        return words.every((w) => name.includes(w));
      })
      .sort((a, b) => b.g[r] - a.g[r]);
  }, [items, r, tier, age, kind, q]);
  return (
    <div className="finder">
      <div className="filters">
        <label>
          Budget
          <select value={tier} onChange={(e) => setTier(e.target.value as BudgetTier | "")}>
            <option value="">Any budget</option>
            {BUDGET_TIERS.map((t) => {
              const [lo, hi] = tierRange(t, r);
              return (
                <option key={t} value={t}>
                  {hi == null ? `${money(lo, r)}+` : lo === 0 ? `Under ${money(hi, r)}` : `${money(lo, r)} to ${money(hi, r)}`} ({GUIDE_BY_SLUG.get(t)?.title})
                </option>
              );
            })}
          </select>
        </label>
        <label>
          Age
          <select value={age} onChange={(e) => setAge(e.target.value as AgeGroup | "")}>
            {AGES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Kind of box
          <select value={kind} onChange={(e) => setKind(e.target.value as Kind | "")}>
            <option value="">Any</option>
            {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Charizard, Eevee, 151…" />
        </label>
      </div>
      <p className="muted">
        {list.length} gift{list.length === 1 ? "" : "s"} in stock in {REGIONS[r].inName}
      </p>
      <div className="grid">
        {list.slice(0, n).map((it) => (
          <GiftTile key={it.s} it={it} r={r} />
        ))}
      </div>
      {list.length > n ? (
        <button className="btn ghost" onClick={() => setN(n + 24)}>
          Show more
        </button>
      ) : null}
    </div>
  );
}
