// The product page's above-fold market stats (PokePrice, adapted: DexCompare is
// sealed-only, so no condition table and no graded prices). From the daily
// price history only (lib/price-history.ts priceHistoryStats): the cheapest
// in-stock price today, its % change over 7 and 30 days, and the high, low
// and average over 7 days, 30 days and all time. A figure with too little
// history is null and is left out, never guessed.
import { money } from "@/lib/format";
import type { PriceHistoryStats } from "@/lib/price-history";

export function PriceHistoryStats({ stats, market }: { stats: PriceHistoryStats; market: string }) {
  const change = (pct: number | null) => {
    if (pct == null || pct === 0) return null;
    return (
      <span className={pct < 0 ? "font-semibold text-open" : "font-semibold text-muted"}>
        {pct > 0 ? "+" : ""}
        {pct}% {pct < 0 ? "cheaper" : "dearer"}
      </span>
    );
  };
  const row = (label: string, high: number | null, low: number | null, avg: number | null) =>
    high != null && low != null && avg != null ? (
      <div>
        <dt className="inline">{label} </dt>
        <dd className="tabular inline font-semibold text-ink">
          {money(low, market)}–{money(high, market)} <span className="font-normal text-muted">· avg {money(avg, market)}</span>
        </dd>
      </div>
    ) : null;
  return (
    <div className="card mt-3 p-5" data-price-stats="">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-sm font-medium text-muted">Market price today</span>
        <span className="tabular font-display text-2xl font-extrabold tracking-tight">{money(stats.current, market)}</span>
        {change(stats.change7Pct) != null && (
          <span className="text-sm text-muted">
            7 days: {change(stats.change7Pct)}
          </span>
        )}
        {change(stats.change30Pct) != null && (
          <span className="text-sm text-muted">
            30 days: {change(stats.change30Pct)}
          </span>
        )}
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm text-muted sm:grid-cols-3">
        {row("Last 7 days", stats.high7, stats.low7, stats.avg7)}
        {row("Last 30 days", stats.high30, stats.low30, stats.avg30)}
        {row("All time", stats.highAll, stats.lowAll, stats.avgAll)}
      </dl>
      <p className="mt-2 text-xs text-muted">Cheapest in-stock price each day, from {stats.days} days of snapshots.</p>
    </div>
  );
}
