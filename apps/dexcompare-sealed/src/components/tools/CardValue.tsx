"use client";

import { useEffect, useRef, useState } from "react";
import { OutboundLink } from "@/components/OutboundLink";
import { REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl } from "@/lib/affiliate";
import { cardImage, finishesOf, money, tcgplayerCardUrl, type Prices } from "@/lib/card-prices";
import type { Region } from "@/lib/regions";
import { Figure, INPUT, ToolCard, useRemembered } from "./ui";

// "What is my Pokémon card worth?": the number printed on the card finds it, its photo confirms it, and each card tapped joins a list
// that adds up. Prices are TCGplayer's market price in US dollars, as on /card-prices, never converted. The list stays in this browser.
interface Found {
  id: number;
  n: string;
  no: string;
  setName: string;
  p: Prices;
}
interface Mine {
  id: number;
  n: string;
  no: string;
  setName: string;
  finish: string;
  cents: number;
  qty: number;
}
const EXAMPLES = ["4/102", "199/165", "Umbreon ex 161/131"];
const same = (a: Mine, id: number, finish: string) => a.id === id && a.finish === finish;

export function CardValue({ region }: { region: Region }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ q: string; cards: Found[]; total: number } | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const [mine, setMine] = useRemembered<Mine[]>("dex-tool-my-cards", []);
  const [copied, setCopied] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const text = q.trim();
    const n = ++seq.current;
    if (text.length < 2) {
      setRes(null);
      setState("idle");
      return;
    }
    const t = setTimeout(async () => {
      setState("loading");
      try {
        const r = await fetch(`/api/cards/find?q=${encodeURIComponent(text.toLowerCase())}`);
        if (!r.ok) throw new Error(String(r.status));
        const d = (await r.json()) as { cards: Found[]; total: number };
        if (n !== seq.current) return;
        setRes({ q: text, ...d });
        setState("idle");
      } catch {
        if (n === seq.current) setState("failed");
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const add = (c: Found, finish: string) =>
    setMine((p) =>
      p.some((x) => same(x, c.id, finish))
        ? p.map((x) => (same(x, c.id, finish) ? { ...x, qty: x.qty + 1, cents: c.p[finish] } : x))
        : [{ id: c.id, n: c.n, no: c.no, setName: c.setName, finish, cents: c.p[finish], qty: 1 }, ...p],
    );
  const setQty = (m: Mine, qty: number) => setMine((p) => (qty < 1 ? p.filter((x) => x !== m) : p.map((x) => (x === m ? { ...x, qty: Math.min(999, qty) } : x))));
  const total = mine.reduce((s, m) => s + m.cents * m.qty, 0);
  const count = mine.reduce((s, m) => s + m.qty, 0);
  const copy = async () => {
    const text = [...mine.map((m) => `${m.qty} ${m.n} ${m.no} (${m.setName}, ${m.finish}) ${money(m.cents * m.qty, "USD")}`), `Total ${money(total, "USD")}`].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* no clipboard here: nothing to do */
    }
  };

  return (
    <ToolCard label="Card value lookup">
      <label htmlFor="card-no" className="block font-display text-lg font-bold">
        Type the number on your card
      </label>
      <p className="mt-1 text-sm leading-6 text-muted">It is in a bottom corner, such as 199/165. Add the name if you like, or use the name alone.</p>
      <input id="card-no" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder="199/165" className={`${INPUT} mt-3 max-w-xl`} />
      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" onClick={() => setQ(e)} className="chip min-h-10">
            {e}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-4 text-sm text-muted">
        {state === "loading" && "Looking…"}
        {state === "failed" && "That did not load. Check your connection and type it again."}
        {state === "idle" && res && (res.total === 0 ? "No English card matches. Check the number, or try the name alone." : res.total > res.cards.length ? `The first ${res.cards.length} of ${res.total}. Add the card's name to narrow it.` : `${res.total} ${res.total === 1 ? "card" : "cards"}. Which picture is yours?`)}
      </div>
      {res && res.cards.length > 0 && (
        <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {res.cards.map((c) => {
            const fs = finishesOf(c.p).filter((f) => c.p[f] > 0);
            return (
              <li key={c.id} className="flex gap-3 rounded-xl border border-line bg-surface p-3">
                <img src={cardImage(c.id)} alt={`${c.n} ${c.no}`} width={200} height={279} loading="lazy" decoding="async" className="h-auto w-24 shrink-0 self-start rounded-md bg-raised" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold leading-snug">{c.n}</span>
                  <span className="text-xs leading-5 text-muted">
                    {c.setName} · {c.no}
                  </span>
                  {fs.length ? (
                    <span className="mt-2 grid gap-1.5">
                      {fs.map((f) => (
                        <button key={f} type="button" onClick={() => add(c, f)} aria-label={`Add ${c.n}, ${f}, ${money(c.p[f], "USD")}`} className="btn-ghost flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 px-3 py-1.5 text-left text-sm">
                          <span>{f}</span>
                          <b className="tabular">{money(c.p[f], "USD")} +</b>
                        </button>
                      ))}
                    </span>
                  ) : (
                    <span className="mt-2 text-sm text-muted">No recent sales</span>
                  )}
                  <OutboundLink href={tcgplayerAffiliateUrl(tcgplayerCardUrl(c.id), "us", "card-value")} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement="card-value" className="mt-auto inline-flex min-h-10 items-center text-sm text-brand hover:underline">
                    See it on TCGplayer <span className="ml-1.5 text-xs text-muted">Ad</span>
                  </OutboundLink>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <section className="mt-6 border-t border-line pt-5" aria-label="Your cards">
        <div className="grid max-w-xl grid-cols-2 gap-3" aria-live="polite">
          <Figure label="Your cards" value={count.toLocaleString("en-US")} />
          <Figure label="Market value" value={money(total, "USD")} />
        </div>
        {mine.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-muted">Press a price to add that card. Keep going through the pile and the total adds up here.</p>
        ) : (
          <>
            <ul className="mt-4 divide-y divide-line">
              {mine.map((m) => (
                <li key={`${m.id}|${m.finish}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block font-medium leading-snug">{m.n}</span>
                    <span className="block text-xs text-muted">
                      {m.setName} · {m.no} · {m.finish}
                    </span>
                  </span>
                  <span className="flex items-center">
                    <button type="button" onClick={() => setQty(m, m.qty - 1)} className="btn-ghost h-11 w-11 px-0" aria-label={m.qty === 1 ? `Remove ${m.n}` : `One fewer ${m.n}`}>
                      −
                    </button>
                    <span className="tabular w-8 text-center text-sm font-semibold">{m.qty}</span>
                    <button type="button" onClick={() => setQty(m, m.qty + 1)} className="btn-ghost h-11 w-11 px-0" aria-label={`One more ${m.n}`}>
                      +
                    </button>
                  </span>
                  <span className="tabular ml-auto min-w-24 text-right font-semibold">{money(m.cents * m.qty, "USD")}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" onClick={copy} className="btn-ghost min-h-11 px-4">
                {copied ? "Copied" : "Copy the list"}
              </button>
              <button type="button" onClick={() => setMine([])} className="min-h-11 text-sm font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
                Clear it
              </button>
              <a href={`/${region}/tools/selling-fee-calculator`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
                What you keep after eBay fees
              </a>
            </div>
          </>
        )}
      </section>
    </ToolCard>
  );
}
