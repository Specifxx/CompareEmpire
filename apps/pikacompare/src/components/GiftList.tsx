"use client";
// My gift list: what this browser saved, or the list in a shared link (/list#g=…). Prices are today's, in the visitor's region.
import { useEffect, useMemo, useState } from "react";
import { track } from "@vercel/analytics";
import GiftTile from "./GiftTile";
import { useRegion } from "./useRegion";
import type { GiftItem } from "@/lib/gift-item";
import { cleanList, fromHash, readList, shareHash, writeList } from "@/lib/gift-list";
import { money } from "@/lib/regions";

export default function GiftList({ items }: { items: GiftItem[] }) {
  const r = useRegion();
  const [list, setList] = useState<string[] | null>(null);
  const [shared, setShared] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => {
    const read = () => {
      const h = fromHash(location.hash);
      setShared(!!h);
      setList(h ?? readList());
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  const bySlug = useMemo(() => new Map(items.map((i) => [i.s, i])), [items]);
  if (!list) return <p className="muted">Loading your list…</p>;
  const gifts = list.flatMap((s) => bySlug.get(s) ?? []);
  const priced = gifts.filter((g) => g.p[r]);
  const total = priced.reduce((n, g) => n + g.p[r]!, 0);
  const missing = gifts.length - priced.length;

  if (!gifts.length)
    return (
      <div className="empty">
        <p>
          <b>Your list is empty.</b> Open any gift and tap &ldquo;Add to my gift list&rdquo;. Then send the list to whoever is buying.
        </p>
        <a className="btn" href="/find">
          Find a gift
        </a>
      </div>
    );

  async function share() {
    const url = `${location.origin}/list${shareHash(gifts.map((g) => g.s))}`;
    track("gift_list", { action: "share", items: gifts.length });
    try {
      if (navigator.share) return void (await navigator.share({ title: "Pokémon gift list", url }));
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote(url);
    }
  }

  return (
    <div className="gift-list">
      {shared ? <p className="shared-note">Someone shared this gift list with you. Prices are today&apos;s, in your country.</p> : null}
      <p className="list-total">
        {gifts.length} gift{gifts.length === 1 ? "" : "s"}, <b>{money(total, r)}</b> at today&apos;s cheapest stores
        {missing ? <span className="muted"> ({missing} out of stock today)</span> : null}
      </p>
      <div className="hero-cta">
        {shared ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              writeList(cleanList([...readList(), ...gifts.map((g) => g.s)]));
              track("gift_list", { action: "copy" });
              location.hash = "";
            }}
          >
            Save to my list
          </button>
        ) : null}
        <button type="button" className={`btn${shared ? " ghost" : ""}`} onClick={share}>
          Share this list
        </button>
        <span role="status" className="muted share-note">
          {note}
        </span>
      </div>
      <div className="grid">
        {gifts.map((it) => (
          <div key={it.s} className="list-item">
            <GiftTile it={it} r={r} />
            {shared ? null : (
              <button
                type="button"
                className="remove"
                aria-label={`Remove ${it.n}`}
                onClick={() => {
                  const next = list.filter((s) => s !== it.s);
                  writeList(next);
                  setList(next);
                }}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
