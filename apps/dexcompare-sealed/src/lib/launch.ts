// Launch fortnight (owner, 2026-12-21): a new set's launch alert and launch board.
//
// - The alert is a watch on RiftCompare's shared alert service for the feed item launchAlertId(code, product). lib/alert-feed.ts
//   publishes that item ONLY after the street date and for LAUNCH_WINDOW_DAYS: the cheapest in-stock price of the set's Elite
//   Trainer Box or Booster Box in each region. So a pre-order never fires it. In the US, where TPCi publishes an MSRP
//   (lib/rrp.ts), the alert is a price alert at that MSRP ("in stock at or under MSRP"); elsewhere it is a back-in-stock watch
//   ("the first one in stock after release") and the form says no MSRP is published there. Never an invented MSRP.
// - The board is the pre-order page's released state for the same window: its price list (components/SetPriceList.tsx) with what is in
//   stock now, from the last price run.
import { SET_BY_CODE, SETS, type PokemonSet } from "./sets";

export const LAUNCH_WINDOW_DAYS = 45;
/** The products a launch alert can follow, by the label Product rows carry. */
export const LAUNCH_PRODUCTS = [
  { key: "etb", label: "Elite Trainer Box" },
  { key: "box", label: "Booster Box" },
] as const;
export type LaunchProductKey = (typeof LAUNCH_PRODUCTS)[number]["key"];

export const launchAlertId = (setCode: string, product: LaunchProductKey) => `launch:${setCode}:${product}`;

/** Released, and within LAUNCH_WINDOW_DAYS of the street date. Pure. */
export function inLaunchWindow(set: Pick<PokemonSet, "releaseDate">, now: Date = new Date()): boolean {
  const release = Date.parse(`${set.releaseDate}T00:00:00Z`);
  if (!Number.isFinite(release)) return false;
  const t = now.getTime();
  return t >= release && t < release + LAUNCH_WINDOW_DAYS * 86_400_000;
}

/** A set came out today or yesterday (UTC): the days prices and alerts are checked more often (docs/LAUNCH-RUNBOOK.md). Pure. */
export function isLaunchDay(sets: readonly Pick<PokemonSet, "releaseDate">[], now: Date = new Date()): boolean {
  const day = (offset: number) => new Date(now.getTime() - offset * 86_400_000).toISOString().slice(0, 10);
  return sets.some((s) => s.releaseDate === day(0) || s.releaseDate === day(1));
}

/** The launch alert can be signed up for: before the street date, or inside the launch window. Pure. */
export function launchSignupOpen(setCode: string, now: Date = new Date()): boolean {
  const s = SET_BY_CODE.get(setCode);
  if (!s) return false;
  return s.releaseDate > now.toISOString().slice(0, 10) || inLaunchWindow(s, now);
}

/** What the alert waits for is already so: a store here has the product, at or under its MSRP where one is published. Pure. */
export function launchAlertMet(cheapestStoreCents: number | null | undefined, msrpCents: number | null): boolean {
  return cheapestStoreCents != null && (msrpCents == null || cheapestStoreCents <= msrpCents);
}

/** How long before its street date a set's sign-up row stands on the home page. */
export const HOME_ROW_DAYS = 45;

/** The set whose sign-up row stands in `place`: still to come, and on the home page within HOME_ROW_DAYS of its street date. Pure. */
export function launchRowSet(setCode: string | null | undefined, place: "home" | "guide" | "set", now: Date = new Date()): PokemonSet | null {
  const s = setCode ? SET_BY_CODE.get(setCode) : undefined;
  if (!s || s.releaseDate <= now.toISOString().slice(0, 10)) return null;
  return place !== "home" || Date.parse(`${s.releaseDate}T00:00:00Z`) - now.getTime() <= HOME_ROW_DAYS * 86_400_000 ? s : null;
}

/** The coming set a guide is about, by its address ("nauctis-card-gallery"); a guide on several sets or an older one has none. Pure. */
export function guideLaunchSet(guideSlug: string, now: Date = new Date(), sets: readonly PokemonSet[] = SETS): string | null {
  const today = now.toISOString().slice(0, 10);
  return sets.find((s) => s.releaseDate > today && guideSlug.startsWith(`${s.slug}-`))?.code ?? null;
}
