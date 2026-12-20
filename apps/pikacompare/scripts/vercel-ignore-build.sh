#!/usr/bin/env bash
# Vercel "Ignored Build Step" for PikaCompare (vercel.json ignoreCommand), run in apps/pikacompare.
#   exit 0 -> skip this push      exit 1 -> build
#
# PikaCompare reads DexCompare's published files (apps/dexcompare-sealed/data/public) at build time, so it builds ONLY when
# DexCompare releases: production, a commit SUBJECT carrying the literal [deploy] marker, and something under this app or
# Dex's public data changed. That is DexCompare's own daily data release (one or two a day), nothing more. Previews are off.
# Never put [deploy] in a subject on your own initiative (CLAUDE.md, network-wide rule). Fail open on an unreadable diff.
set -u
DEPLOY_MARKER='[deploy]'
env="${VERCEL_ENV:-production}"
if [ "$env" != "production" ]; then
  echo "[vercel-ignore-build] VERCEL_ENV=$env: previews are off - skipping."
  exit 0
fi
msg="${VERCEL_GIT_COMMIT_MESSAGE:-}"
[ -z "$msg" ] && msg="$(git log -1 --format=%B 2>/dev/null || true)"
subject="$(printf '%s\n' "$msg" | head -n 1)"
if [ -n "$subject" ] && ! printf '%s' "$subject" | grep -qiF -- "$DEPLOY_MARKER"; then
  echo "[vercel-ignore-build] no '$DEPLOY_MARKER' in the subject - skipping (rides DexCompare's next release)."
  exit 0
fi
git diff --quiet HEAD^ HEAD -- . ../dexcompare-sealed/data/public 2>/dev/null
case $? in
  0) echo "[vercel-ignore-build] '$DEPLOY_MARKER' but neither PikaCompare nor Dex's public data changed - skipping."; exit 0 ;;
  *) echo "[vercel-ignore-build] DexCompare release - building PikaCompare."; exit 1 ;;
esac
