import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { INVITE_KEEP_MS, INVITE_RETRY_MS, inviteDue, inviteLink, inviteSettled, parseInvite, validRef } from "../src/lib/invite";

// Member invites (owner, 2026-11-29). DECISIONS.md.

test("invite: a kept code is used for 30 days, then dropped", () => {
  const now = Date.now();
  assert.deepEqual(parseInvite(JSON.stringify({ r: "cmabc123xyz", at: now - 1000 }), now), { r: "cmabc123xyz", at: now - 1000, tried: 0 });
  assert.equal(parseInvite(JSON.stringify({ r: "cmabc123xyz", at: now - INVITE_KEEP_MS - 1 }), now), null);
  assert.equal(parseInvite(JSON.stringify({ r: "bad code!", at: now }), now), null);
  assert.equal(parseInvite("not json", now), null);
  assert.equal(parseInvite(null, now), null);
  assert.ok(validRef("cmabc123xyz") && !validRef("ab") && !validRef(5));
});

test("invite: only a definite answer drops the code; an unconfirmed email or an outage tries again", () => {
  for (const s of [200, 400, 404, 409]) assert.equal(inviteSettled(s), true, String(s));
  for (const s of [401, 403, 429, 500, 503]) assert.equal(inviteSettled(s), false, String(s));
  // Never a call per page: a try waits six hours after the last one.
  const k = { r: "cmabc123xyz", at: 0, tried: 1_000_000 };
  assert.equal(inviteDue(k, 1_000_000 + INVITE_RETRY_MS - 1), false);
  assert.equal(inviteDue(k, 1_000_000 + INVITE_RETRY_MS), true);
  assert.equal(inviteDue({ ...k, tried: 0 }, Date.now()), true);
  assert.equal(inviteLink("https://dexcompare.io", "cm1234567"), "https://dexcompare.io/?ref=cm1234567");
});

test("invite: the capture never prompts, and the layout mounts it", () => {
  const cap = readFileSync("src/components/InviteCapture.tsx", "utf8");
  assert.match(cap, /return null;\s*}\s*$/);
  assert.doesNotMatch(cap, /window\.open|location\.(href|assign|replace)\s*=|alert\(|confirm\(/);
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<InviteCapture \/>/);
});
