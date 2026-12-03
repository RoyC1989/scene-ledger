#!/usr/bin/env bash
# Publish a folder into the gh-pages branch, which GitHub Pages serves.
#
#   publish-pages.sh <dest> <src>   copy <src> into <dest> (replacing what was there)
#   publish-pages.sh <dest>         delete <dest>
#
# <dest> is "." for the main site, or "preview/<slug>" for a PR preview.
# The main site never touches preview/, and a preview only touches its own folder.
# Run from inside the repository, with push access to origin.
set -euo pipefail

dest=${1:?usage: publish-pages.sh <dest> [<src>]}
src=${2:-}
case "$dest" in
  . | preview/?*) ;;
  *) echo "dest must be '.' or 'preview/<slug>', got '$dest'" >&2; exit 1 ;;
esac
case "$dest" in *..*) echo "dest must not contain '..'" >&2; exit 1 ;; esac
if [ -n "$src" ]; then src=$(realpath "$src"); fi

if [ -n "$src" ]; then action=Publish; done_msg=published; else action=Remove; done_msg=removed; fi
repo=$(pwd)
work=''
cleanup() {
  if [ -n "$work" ]; then
    git -C "$repo" worktree remove --force "$work" >/dev/null 2>&1 || true
    rm -rf "$work"
  fi
}
trap cleanup EXIT

# One try: start from the latest gh-pages, change only our folder, push.
# Returns 1 when the push is rejected because someone else published in between.
attempt() {
  cleanup
  work=$(mktemp -d)
  if git ls-remote --exit-code --heads origin gh-pages >/dev/null; then
    git fetch -q --depth 1 origin gh-pages || return 1
    git worktree add -q --detach "$work" FETCH_HEAD || return 1
  else
    git worktree add -q --orphan "$work" || return 1
  fi
  # Every step says "|| exit 1": `set -e` is switched off inside a function called from `if`.
  (
    cd "$work" || exit 1
    if [ "$dest" = . ]; then
      find . -mindepth 1 -maxdepth 1 ! -name .git ! -name preview -exec rm -rf {} + || exit 1
    else
      rm -rf "$dest" || exit 1
    fi
    if [ -n "$src" ]; then
      mkdir -p "$dest" && cp -R "$src"/. "$dest"/ || exit 1
    fi
    touch .nojekyll && git add -A || exit 1
    if git diff --cached --quiet; then
      echo "gh-pages: nothing changed in $dest"
      exit 0
    fi
    git -c user.name='github-actions[bot]' \
        -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
        commit -q -m "$action $dest" || exit 1
    git push -q origin HEAD:gh-pages || exit 1
    echo "gh-pages: $done_msg $dest"
  )
}

# Deploys and previews can publish at the same moment; the loser starts again from the new gh-pages.
for try in 1 2 3 4 5; do
  if attempt; then exit 0; fi
  echo "gh-pages: someone else published first, trying again ($try)" >&2
  sleep $((try * 2))
done
echo "gh-pages: gave up after 5 tries" >&2
exit 1
