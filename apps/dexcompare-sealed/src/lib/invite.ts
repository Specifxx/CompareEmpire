// Member invites (owner, 2026-11-29: "lets add some loyalty and referral system on dexcompare"). A member's link is
// dexcompare.io/?ref=<account> (any page). The code is kept in this browser for INVITE_KEEP_MS; once the visitor has a NEW
// account here, it is sent once to RiftCompare's /api/loyalty ("invite"), which gives the friend a week of Premium and counts
// them toward the inviter's points when they've checked in on three days (RiftCompare lib/loyalty.ts INVITE). Nothing is shown
// or opened by it: no prompt. The giveaway keeps its own copy (gw_ref_v1), so the same link counts for an open giveaway too.

export const INVITE_KEY = "dex_invite_v1";
export const GIVEAWAY_REF_KEY = "gw_ref_v1";
export const INVITE_KEEP_MS = 30 * 24 * 60 * 60 * 1000;
/** After an answer that isn't final (email not confirmed, an outage), the next try waits this long: never a call per page. */
export const INVITE_RETRY_MS = 6 * 60 * 60 * 1000;

export interface KeptInvite {
  r: string;
  at: number;
  /** When it was last sent, 0 if never. */
  tried: number;
}

export function validRef(r: unknown): r is string {
  return typeof r === "string" && /^[A-Za-z0-9_-]{6,40}$/.test(r);
}

/** The kept invite, if it is still fresh. */
export function parseInvite(raw: string | null, now: number): KeptInvite | null {
  try {
    const v = JSON.parse(raw || "null") as { r?: unknown; at?: unknown; tried?: unknown } | null;
    if (!v || !validRef(v.r) || typeof v.at !== "number" || now - v.at > INVITE_KEEP_MS) return null;
    return { r: v.r, at: v.at, tried: typeof v.tried === "number" ? v.tried : 0 };
  } catch {
    return null;
  }
}

/** Whether to send the kept invite on this page: at most once every INVITE_RETRY_MS. */
export function inviteDue(k: KeptInvite, now: number): boolean {
  return now - k.tried >= INVITE_RETRY_MS;
}

/** Whether an answer from /api/loyalty settles the invite (drop the kept code), or a later visit should try again. */
export function inviteSettled(status: number): boolean {
  // 403: the email isn't confirmed yet; 401 (sign in again), 429 and 5xx (rewards off for a while, an outage): try again later.
  return status === 200 || status === 400 || status === 404 || status === 409;
}

/** The member's own link. */
export function inviteLink(origin: string, code: string): string {
  return `${origin}/?ref=${encodeURIComponent(code)}`;
}
