"use client";
// The gift finder: every product's per-region price is in the page (static), filtered in the browser. No request is made.
import { useEffect, useMemo, useState } from "react";
import { KIND_LABEL, type Kind } from "@/lib/kinds";
import { AGE_KINDS, BUDGET_TIERS, GUIDE_BY_SLUG, inTier, tierRange, type AgeGroup, type BudgetTier } from "@/lib/gifts";
import { money, REGIONS, type Region } from "@/lib/regions";

export interface FinderItem {
  s: string;
  n: string;
  k: Kind;
  i: string | null;
  p: Partial<Record<Region, number>>;
  c: Partial<Record<Region, number>>;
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
  const [r, setR] = useState<Region>("us");
  const [tier, setTier] = useState<BudgetTier | "">("");
  const [age, setAge] = useState<AgeGroup | "">("");
  const [kind, setKind] = useState<Kind | "">("");
  const [q, setQ] = useState("");
  const [n, setN] = useState(24);
  useEffect(() => {
    const read = () => {
      const v = document.documentElement.getAttribute("data-r") as Region | null;
      if (v && REGIONS[v]) setR(v);
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-r"] });
    return () => mo.disconnect();
  }, []);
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
        {list.length} gift{list.length === 1 ? "" : "s"} in stock in {REGIONS[r].name}
      </p>
      <div className="grid">
        {list.slice(0, n).map((it) => (
          <a key={it.s} className="tile" href={`/p/${it.s}`}>
            <div className="tile-img">{it.i ? <img src={it.i} alt="" loading="lazy" width={300} height={300} /> : <span className="noimg">🎁</span>}</div>
            <div className="tile-kind">{KIND_LABEL[it.k]}</div>
            <div className="tile-name">{it.n}</div>
            <div className="tile-price">
              <span className="from">from</span> <b>{money(it.p[r]!, r)}</b>
            </div>
            <div className="tile-stores">
              {it.c[r] ?? 0} store{it.c[r] === 1 ? "" : "s"} in stock
            </div>
          </a>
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
