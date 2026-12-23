#!/bin/bash
# The ONLY safe way to deploy zippyscale.in. Adds the built site on top of what is live.
# Client pages (prathima, zs, saasya, ego-master, carcart ...) exist only on gh-pages: this never deletes or overwrites them.
#   scripts/deploy.sh          dry run: builds origin/main, lists what would change, pushes nothing
#   scripts/deploy.sh --push   the same, then a normal push (never forced)
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d); SRC=$TMP/src; LIVE=$TMP/live
trap 'cd /; git -C "$ROOT" worktree remove --force "$SRC" 2>/dev/null || true; git -C "$ROOT" worktree remove --force "$LIVE" 2>/dev/null || true; rm -rf "$TMP"' EXIT
git -C "$ROOT" fetch -q origin main gh-pages
git -C "$ROOT" worktree add -q --detach "$SRC" origin/main
git -C "$ROOT" worktree add -q --detach "$LIVE" origin/gh-pages
MODS=${NODE_MODULES:-$ROOT/node_modules}
ln -s "$MODS" "$SRC/node_modules"
(cd "$SRC" && npm run build >"$TMP/build.log" 2>&1) || { tail -30 "$TMP/build.log"; exit 1; }
test -s "$SRC/dist/index.html"
# No --delete, on purpose. client-login is edited live, so the live one always wins.
rsync -rc --exclude='/client-login/' --exclude='.DS_Store' "$SRC/dist/" "$LIVE/"
cd "$LIVE"; git add -A
# Only the site's own files may change: what main builds, and nothing that is deleted.
BAD=$(git diff --cached --no-renames --name-status | awk -F'\t' '$1!="M" && $1!="A"{print} $2 ~ /^(prathima|zs|saasya|ego|ego-master|carcart|vaarahi|royale|gladucame|srinova|agentic-cockpit|privacy|data-deletion|client-login)\//{print}')
if [ -n "$BAD" ]; then echo "STOPPED, client pages would change:"; echo "$BAD"; exit 1; fi
git diff --cached --stat | tail -15
if git diff --cached --quiet; then echo "Nothing to deploy."; exit 0; fi
if [ "${1:-}" != "--push" ]; then echo "DRY RUN, nothing pushed. Run with --push to deploy."; exit 0; fi
git -c user.name="$(git log -1 --format=%an)" -c user.email="$(git log -1 --format=%ae)" commit -qm "Site deploy from main $(git -C "$SRC" rev-parse --short HEAD)"
git push origin HEAD:gh-pages
