"use client";

import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { ALERT_PRIVACY } from "@/components/PriceAlertForm";
import { PUSH_SERVICE, PUSH_SITE, pushTrialOpen, urlBase64ToBytes, vapidPublicKey, type PushTopic } from "@/lib/web-push";

// "Notify me" with browser push (lib/web-push.ts). Opt-in on a click only: nothing is asked or registered until the button is pressed,
// and the permission prompt is the browser's own. Hidden where push is not supported (most iPhone tabs), when the public key is not
// set, and after the trial. The same button turns it off. No account, no address: the subscription goes to the shared push service.
// Events: push_optin {topic}, push_optout {topic} (Vercel Web Analytics).
const LABEL: Record<PushTopic, { cta: string; on: string; what: string }> = {
  msrp: { cta: "Notify me when Pokémon is back at MSRP", on: "You'll get a notification when something is in stock near MSRP.", what: "a US store has a box, ETB or bundle at or near MSRP" },
  preorders: { cta: "Notify me about new pre-orders", on: "You'll get a notification when a new set's pre-orders open.", what: "a new set's pre-orders open at a US store" },
};

type State = "hidden" | "off" | "busy" | "on" | "denied" | "error";

async function post(body: unknown): Promise<boolean> {
  const r = await fetch(PUSH_SERVICE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean };
  return r.ok && !!j.ok;
}

export function WebPushButton({ topic }: { topic: PushTopic }) {
  const [s, setS] = useState<State>("hidden");
  const key = vapidPublicKey();

  useEffect(() => {
    if (!key || !pushTrialOpen() || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    if (Notification.permission === "denied") return setS("hidden");
    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setS(sub && localStorage.getItem(`dx_push_${topic}`) === "1" ? "on" : "off"))
      .catch(() => setS("off"));
  }, [key, topic]);

  async function enable() {
    setS("busy");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setS(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(key) as BufferSource }));
      const ok = await post({ action: "subscribe", site: PUSH_SITE, topic, subscription: sub.toJSON() });
      if (!ok) return setS("error");
      localStorage.setItem(`dx_push_${topic}`, "1");
      track("push_optin", { topic });
      setS("on");
    } catch {
      setS("error");
    }
  }

  async function disable() {
    setS("busy");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) await post({ action: "unsubscribe", site: PUSH_SITE, topic, endpoint: sub.endpoint });
      localStorage.removeItem(`dx_push_${topic}`);
      // The browser subscription is shared by the topics: drop it only when no topic is left.
      const left = ["msrp", "preorders"].some((t) => localStorage.getItem(`dx_push_${t}`) === "1");
      if (sub && !left) await sub.unsubscribe();
      track("push_optout", { topic });
      setS("off");
    } catch {
      setS("on");
    }
  }

  if (s === "hidden") return null;
  const t = LABEL[topic];
  return (
    <div className="max-w-md text-sm" data-web-push={topic}>
      {s === "on" ? (
        <p aria-live="polite">
          {t.on} <button type="button" className="underline" onClick={disable}>Turn off</button>
        </p>
      ) : (
        <button type="button" className="btn-ghost min-h-11 w-full" onClick={enable} disabled={s === "busy"}>
          {s === "busy" ? "Working…" : t.cta}
        </button>
      )}
      {s === "denied" && <p className="mt-1 text-xs text-muted">Notifications are blocked in this browser. Allow them for this site in the browser&rsquo;s settings, then try again.</p>}
      {s === "error" && <p className="mt-1 text-xs" role="alert">Couldn&rsquo;t turn that on. Please try again.</p>}
      {s !== "on" && (
        <p className="mt-1 text-xs text-muted">
          Free, no account, no email. One browser notification when {t.what}, at most one a day; turn it off here any time (
          <a className="underline" href={ALERT_PRIVACY}>privacy</a>).
        </p>
      )}
    </div>
  );
}
