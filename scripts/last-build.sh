#!/usr/bin/env bash
# Prints "<sha> <commit epoch>" of the newest commit on HEAD that Vercel finished building for production (its GitHub commit
# status "Deployment has completed"; a [deploy] commit the build gate skipped says "Canceled by Ignored Build Step"), or nothing.
# The build gate (scripts/vercel-ignore-build.sh) measures its 12 hours from that commit's own time. Needs GH_TOKEN and REPO,
# and enough history checked out (fetch-depth 150). Used by dexcompare-freshness.yml (owner's UX review, 2026-11-23).
# Two Vercel projects build from this repository since 20 Dec 2026 (PikaCompare), so Vercel now names each status after its
# project: "Vercel – dexcompare", not "Vercel". Both names are read, and never the other project's.
set -uo pipefail
for sha in $(git log -60 --format=%H -F -i --grep='[deploy]' HEAD); do
  d=$(gh api "repos/$REPO/commits/$sha/statuses" --jq '[.[] | select(.context | test("^Vercel( . dexcompare)?$"))][0].description // ""' 2>/dev/null || true)
  case "$d" in *"Deployment has completed"*) echo "$sha $(git show -s --format=%ct "$sha")"; exit 0 ;; esac
done
exit 0
