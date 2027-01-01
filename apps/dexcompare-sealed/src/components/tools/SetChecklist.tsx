"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { OutboundLink } from "@/components/OutboundLink";
import { REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl } from "@/lib/affiliate";
import { money, tcgplayerCardUrl } from "@/lib/card-prices";
import { checklist, costOf, GOAL_NAME, GOALS, hasItem, printedTotal, setInHash, toggleItem, type CheckRow, type Goal } from "@/lib/set-cost";
import { Figure, INPUT, ToolCard, useRemembered } from "./ui";

// The set checklist: tick what you have, see what the rest costs today, print it. Ticks stay in this browser, one list a set. The first
// set's rows come with the page; any other is one CDN-kept file. The table under it links here with "#<set>".
type SetName = { slug: string; name: string; year: string };

/** On paper only the checklist: everything that neither holds it nor sits in it is left out. */
const PRINT = `@media print{:root,html,body{color-scheme:light!important;background:#fff!important}[data-tool]{border:0!important;background:none!important;padding:0!important;box-shadow:none!important}[data-checklist] *{font-size:9px!important}[data-checklist] input{color-scheme:light}body *:not(:has([data-checklist])):not([data-checklist]):not([data-checklist] *){display:none!important}[data-checklist]{columns:3;column-gap:14px;color:#000}[data-checklist] li{break-inside:avoid;font-size:9px;line-height:1.3;padding:1px 0!important;border:0!important;min-height:0!important}[data-screen]{display:none!important}[data-paper]{display:block!important;column-span:all}}`;

export function SetChecklist({ sets, first, firstRows }: { sets: readonly SetName[]; first: string; firstRows: readonly CheckRow[] }) {
  const [slug, setSlug] = useState(first);
  const [loaded, setLoaded] = useState<{ slug: string; rows: readonly CheckRow[] }>({ slug: first, rows: firstRows });
  const [failed, setFailed] = useState(false);
  const [goal, setGoal] = useState<Goal>("every");
  const [left, setLeft] = useState(false);
  const [saved, setSaved] = useRemembered<Record<string, string[]>>("dex-tool-checklists", {});
  const [copied, setCopied] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const names = useMemo(() => new Map(sets.map((s) => [s.slug, s.name])), [sets]);

  // "#<set>" from the table, and on arrival.
  useEffect(() => {
    const go = () => {
      const s = setInHash(window.location.hash);
      if (!s || !names.has(s)) return;
      setSlug(s);
      top.current?.scrollIntoView({ block: "start" });
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [names]);

  useEffect(() => {
    if (loaded.slug === slug) return;
    let live = true;
    setFailed(false);
    fetch(`/api/cards/set/${slug}`)
      .then((r) => (r.ok ? (r.json() as Promise<CheckRow[]>) : Promise.reject(new Error(String(r.status)))))
      .then((rows) => live && setLoaded({ slug, rows }))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [slug, loaded.slug]);

  const ready = loaded.slug === slug;
  const rows = loaded.rows;
  const numbered = useMemo(() => printedTotal(rows) != null, [rows]);
  const use: Goal = goal === "main" && !numbered ? "every" : goal;
  const items = useMemo(() => checklist(rows, use), [rows, use]);
  const have = useMemo(() => new Set(saved[loaded.slug] ?? []), [saved, loaded.slug]);
  const missing = useMemo(() => items.filter((i) => !hasItem(have, i)), [items, have]);
  const cost = costOf(missing);
  const owned = items.length - missing.length;
  const shown = left ? missing : items;
  const store = (next: Set<string>) => setSaved((p) => ({ ...p, [loaded.slug]: [...next] }));
  const name = names.get(loaded.slug) ?? "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText([`${name}: ${missing.length} to find`, ...missing.map((i) => `${i.no} ${i.name}${use === "master" && i.finish ? ` (${i.finish})` : ""}`)].join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* no clipboard here: nothing to do */
    }
  };
  const years = [...new Set(sets.map((s) => s.year))];

  return (
    <ToolCard label="Set checklist">
      <style dangerouslySetInnerHTML={{ __html: PRINT }} />
      <div ref={top} className="grid scroll-mt-24 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="check-set" className="mb-1.5 block text-sm font-semibold">
            Set
          </label>
          <select id="check-set" value={slug} onChange={(e) => setSlug(e.target.value)} className={INPUT}>
            {years.map((y) => (
              <optgroup key={y} label={y}>
                {sets.filter((s) => s.year === y).map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="check-goal" className="mb-1.5 block text-sm font-semibold">
            What you collect
          </label>
          <select id="check-goal" value={use} onChange={(e) => setGoal(e.target.value as Goal)} className={INPUT}>
            {GOALS.filter((g) => g !== "main" || numbered).map((g) => (
              <option key={g} value={g}>
                {!numbered && g === "every" ? "One of every card" : GOAL_NAME[g]}
                {g === "master" ? " (every printing)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>
      {failed ? (
        <p className="mt-4 text-sm text-muted">That set did not load. Check your connection and pick it again.</p>
      ) : (
        <div className={ready ? "" : "opacity-50"} aria-busy={!ready}>
          <div className="mt-5 grid grid-cols-2 gap-3" aria-live="polite">
            <Figure label="You have" value={`${owned} of ${items.length}`} sub={items.length ? `${Math.floor((owned / items.length) * 100)}% of the set` : undefined} />
            <Figure label="The rest costs" value={money(cost.cents, "USD")} sub={cost.unpriced ? `${cost.unpriced} without a recent sale left out` : missing.length ? "TCGplayer market price, before shipping" : "Set complete"} />
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-raised" aria-hidden="true">
            <div className="h-full rounded-full bg-brand" style={{ width: `${items.length ? (owned / items.length) * 100 : 0}%` }} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={left} onClick={() => setLeft((v) => !v)} className={`chip min-h-11 ${left ? "chip-on" : ""}`}>
              Only what I need
            </button>
            <button type="button" onClick={() => window.print()} className="chip min-h-11">
              Print
            </button>
            <button type="button" onClick={copy} className="chip min-h-11">
              {copied ? "Copied" : "Copy what I need"}
            </button>
            {have.size > 0 && (
              <button type="button" onClick={() => store(new Set())} className="min-h-11 px-2 text-sm font-semibold text-muted hover:text-ink hover:underline">
                Clear my ticks
              </button>
            )}
          </div>
          <ul data-checklist="" className="mt-4 max-h-[34rem] overflow-y-auto overscroll-contain rounded-xl border border-line px-3 print:max-h-none print:overflow-visible print:border-0 print:px-0">
            <li data-paper="" className="hidden pb-2 font-bold">
              {name}, {GOAL_NAME[use].toLowerCase()}: {owned} of {items.length}. dexcompare.io
            </li>
            {shown.map((i) => (
              <li key={`${i.id}|${i.finish}`} className="flex items-center gap-3 border-b border-line last:border-0">
                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 py-1.5 print:min-h-0 print:gap-1.5 print:py-0">
                  <input type="checkbox" checked={hasItem(have, i)} onChange={() => store(toggleItem(have, i))} className="h-5 w-5 shrink-0 accent-brand print:h-3 print:w-3" />
                  <span className="tabular w-10 shrink-0 text-sm text-muted print:w-auto print:text-inherit">{i.no.split("/")[0]}</span>
                  <span className="min-w-0 leading-snug">
                    {i.name}
                    {use === "master" && i.finish && <span className="text-sm text-muted print:text-inherit"> · {i.finish}</span>}
                    {i.rarity && <span data-screen="" className="block text-xs text-muted">{i.rarity}</span>}
                  </span>
                </label>
                <span data-screen="" className="tabular shrink-0 text-sm font-semibold">{i.cents == null ? <span className="font-normal text-muted">No sale</span> : money(i.cents, "USD")}</span>
                <span data-screen="" className="shrink-0">
                  <OutboundLink href={tcgplayerAffiliateUrl(tcgplayerCardUrl(i.id), "us", "set-checklist")} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement="set-checklist" aria-label={`${i.name} ${i.no} on TCGplayer`} className="inline-flex min-h-11 items-center px-1 text-sm text-brand hover:underline">
                    link
                  </OutboundLink>
                </span>
              </li>
            ))}
            {shown.length === 0 && <li className="py-6 text-center text-muted">{left ? "You have every card of this list." : "No cards."}</li>}
          </ul>
          <p className="mt-2 text-xs leading-5 text-muted">Links go to TCGplayer and are ads: we may earn a commission. Your ticks stay in this browser.</p>
        </div>
      )}
    </ToolCard>
  );
}
