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

work=$(mktemp -d)
trap 'git worktree remove --force "$work" >/dev/null 2>&1 || true; rm -rf "$work"' EXIT

if git ls-remote --exit-code --heads origin gh-pages >/dev/null; then
  git fetch -q --depth 1 origin gh-pages
  git worktree add -q --detach "$work" FETCH_HEAD
else
  git worktree add -q --orphan "$work"
fi

cd "$work"
if [ "$dest" = . ]; then
  find . -mindepth 1 -maxdepth 1 ! -name .git ! -name preview -exec rm -rf {} +
else
  rm -rf "$dest"
fi
if [ -n "$src" ]; then
  mkdir -p "$dest"
  cp -R "$src"/. "$dest"/
fi
touch .nojekyll

git add -A
if git diff --cached --quiet; then
  echo "gh-pages: nothing changed in $dest"
  exit 0
fi
if [ -n "$src" ]; then action=Publish; done_msg=published; else action=Remove; done_msg=removed; fi
git -c user.name='github-actions[bot]' \
    -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
    commit -q -m "$action $dest"
git push -q origin HEAD:gh-pages
echo "gh-pages: $done_msg $dest"
