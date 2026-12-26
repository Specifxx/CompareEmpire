// WEB PUSH ALERTS (owner, 2026-12-21: "a no-account notify me button with browser push", DexCompare's MSRP and pre-order pages only,
// a two-week trial, extended on 2026-12-26 past the winter launches; DECISIONS.md "Web push alerts"). This site stores nothing: the browser's subscription goes to RiftCompare's shared
// push service (the same service that keeps the price-alert addresses), which keeps it and sends from a GitHub Actions job twice a day
// from this site's /push-feed.json. Opt-in only on a click, never an automatic prompt; a stop link is the same button.
export const PUSH_SERVICE = "https://riftcompare.com/api/sister-push";
export const PUSH_SITE = "dex";
export type PushTopic = "msrp" | "preorders";
export const PUSH_TOPICS: readonly PushTopic[] = ["msrp", "preorders"];
/** The button is on the MSRP and pre-order pages until this day (was 18 January; past the launches of January to March). Subscribers keep their pushes. */
export const PUSH_TRIAL_END = "2027-03-31";

export const pushTrialOpen = (now: number = Date.now()): boolean => now < Date.parse(`${PUSH_TRIAL_END}T00:00:00Z`);

/** The public VAPID key (NEXT_PUBLIC_VAPID_PUBLIC_KEY, a Vercel variable); the button draws nothing without it. */
export const vapidPublicKey = (): string => (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim();

/** The campaign tag a notification's link carries: SiteAnalytics counts the visit, campaign_buy the buy click (lib/campaign.ts). */
export const pushCampaign = (topic: PushTopic): string => `push-${topic}`;

/** Browser: the applicationServerKey for pushManager.subscribe. */
export function urlBase64ToBytes(b64: string): Uint8Array {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
