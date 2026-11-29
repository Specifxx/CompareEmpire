"use client";

// Keeps a friend's invite code from a ?ref= link and, once this browser is signed in, sends it (lib/invite.ts): at most once every
// six hours until a definite answer. Renders nothing.
import { useEffect } from "react";
import { GIVEAWAY_REF_KEY, INVITE_KEY, inviteDue, inviteSettled, parseInvite, validRef } from "@/lib/invite";
import { checkToken, PREMIUM_SERVICE, readStored, writeStored } from "@/lib/premium-member";

export function InviteCapture() {
  useEffect(() => {
    try {
      const ls = window.localStorage;
      const now = Date.now();
      const r = new URLSearchParams(window.location.search).get("ref");
      // The newest link wins, for rewards and the giveaway alike (GiveawayEnter does the same).
      if (validRef(r)) {
        ls.setItem(INVITE_KEY, JSON.stringify({ r, at: now, tried: 0 }));
        ls.setItem(GIVEAWAY_REF_KEY, r);
      }
      const kept = parseInvite(ls.getItem(INVITE_KEY), now);
      if (!kept) {
        ls.removeItem(INVITE_KEY);
        return;
      }
      const stored = readStored();
      if (!stored || !inviteDue(kept, now)) return;
      ls.setItem(INVITE_KEY, JSON.stringify({ ...kept, tried: now }));
      fetch(`${PREMIUM_SERVICE}/api/loyalty`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: stored.t, action: "invite", ref: kept.r }),
      })
        .then(async (res) => {
          const j = (await res.json().catch(() => null)) as { invite?: { invited?: boolean } } | null;
          // A 200 counts only when the account now shows the invite (a service without invites yet answers 200 too).
          const ok = res.status === 200 && j?.invite?.invited === true;
          if (ok || (res.status !== 200 && inviteSettled(res.status))) ls.removeItem(INVITE_KEY);
          if (!ok) return;
          // The welcome week is on the account now: show it here at once, not at the next hourly check.
          const c = await checkToken(stored.t);
          if (c.kind === "ok") writeStored({ ...stored, premium: c.premium, until: c.until, who: c.who || stored.who, checkedAt: Date.now() });
        })
        .catch(() => {});
    } catch {
      // storage blocked: the invite just doesn't count
    }
  }, []);
  return null;
}
