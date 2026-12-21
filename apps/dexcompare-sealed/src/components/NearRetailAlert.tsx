"use client";

import { useState, type FormEvent } from "react";
import { track } from "@vercel/analytics";
import { xpSignup } from "@/components/Xp";
import { ALERT_PRIVACY, ALERT_SERVICE } from "@/components/PriceAlertForm";

/**
 * /us/in-stock-at-msrp's alert (lib/near-retail.ts): "Email me when it's in stock at $54.98 or less". ONE price alert on
 * RiftCompare's shared service (DECISIONS.md 2026-11-02) at the near-retail ceiling, sent with restock: true (lib/follow.ts, US), so
 * the same row fires when a store has it at or under that price, and once when it is back after selling out. Same double opt-in as
 * every alert; this site keeps no address. Inline only: a button that opens one email field, no pop-up.
 * Events: `alert_created` {region, from: "near-retail", restock} (the alerts every page counts) and `near_retail_alert` {product}.
 */
export function NearRetailAlert({ site, productId, slug, ceilingCents, ceilingText }: { site: string; productId: string; slug: string; ceilingCents: number; ceilingText: string }) {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<{ t: "idle" | "busy" } | { t: "done"; confirm: boolean } | { t: "error"; m: string }>({ t: "idle" });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (String(f.get("website") ?? "")) return setS({ t: "done", confirm: true });
    setS({ t: "busy" });
    try {
      const r = await fetch(ALERT_SERVICE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site, productId, region: "US", email: String(f.get("email") ?? ""), weekly: false, targetCents: ceilingCents, restock: true }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; status?: string; error?: string };
      if (r.ok && j.ok) {
        track("alert_created", { region: "US", from: "near-retail", restock: true });
        track("near_retail_alert", { product: slug });
        xpSignup();
        setS({ t: "done", confirm: j.status !== "active" });
      } else setS({ t: "error", m: j.error || "Couldn't save that. Please try again." });
    } catch {
      setS({ t: "error", m: "Couldn't save that. Check your connection and try again." });
    }
  }

  if (s.t === "done") {
    return (
      <p className="text-sm" aria-live="polite">
        {s.confirm ? `Check your inbox: one click in the email we just sent, and we'll tell you when a store has it at ${ceilingText} or less.` : `Done. We'll email you when a store has it at ${ceilingText} or less.`}
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" className="btn-ghost min-h-11 w-full text-sm" onClick={() => setOpen(true)}>
        Email me when it&rsquo;s {ceilingText} or less
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="text-sm">
      <div className="flex flex-wrap gap-2">
        <label htmlFor={`nr-${productId}`} className="sr-only">
          Your email
        </label>
        <input id={`nr-${productId}`} name="email" type="email" required autoComplete="email" placeholder="Your email address" className="min-w-0 flex-[1_1_180px] rounded-lg border border-line bg-transparent px-3 py-2 text-base" />
        <div aria-hidden="true" style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }}>
          <label>
            Website <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button type="submit" className="btn-primary min-h-11 px-4" disabled={s.t === "busy"}>
          {s.t === "busy" ? "Saving…" : "Email me"}
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">
        Free, no account. We email once to confirm, then when a US store has it at {ceilingText} or less, or it is back in stock; every email has a stop link and alerts end after six months. Sent by our shared alert service (
        <a className="underline" href={ALERT_PRIVACY}>
          privacy
        </a>
        ).
      </p>
      {s.t === "error" && (
        <p className="mt-1" role="alert">
          {s.m}
        </p>
      )}
    </form>
  );
}
