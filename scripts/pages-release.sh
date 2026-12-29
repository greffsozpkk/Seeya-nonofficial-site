#!/usr/bin/env bash
# Called only by the main branch workflows. Never deploy a superseded checkout.
set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
current() {
  # A successful push may not yet be visible to the ref API. Only skip a
  # revision when a newer main is confirmed. Fail closed on an unclear result.
  local expected=$1 compare_from=${2:-$1} tip delay relation
  for delay in 0 1 2 4 8 15; do
    if (( delay )); then sleep "$delay"; fi
    if ! tip=$(gh api "$repo/git/ref/heads/main" -H 'Cache-Control: no-cache' --jq '.object.sha'); then
      tip=''
    fi
    if [[ -n "$tip" && "$tip" == "$expected" ]]; then return 0; fi
    echo "Checking main: expected $expected, observed ${tip:-unavailable} (delay ${delay}s)." >&2
  done
  if [[ -n "$tip" && "$tip" != "$compare_from" ]]; then
    relation=$(gh api "$repo/compare/$compare_from...$tip?per_page=1" --jq '.status') || exit 1
    if [[ "$relation" == ahead ]]; then
      echo "::notice::Newer main $tip supersedes $expected. Skipping this revision." >&2
      return 1
    fi
  fi
  echo "::error::Could not confirm main $expected after retries (last observed ${tip:-unavailable})." >&2
  exit 1
}
published() {
  local id state
  id=$(gh api "$repo/deployments?environment=github-pages&sha=$1&per_page=1" --jq '.[0].id // empty') || exit 1
  [[ -n "$id" ]] || return 1
  state=$(gh api "$repo/deployments/$id/statuses?per_page=1" --jq '.[0].state // empty') || exit 1
  [[ "$state" == success ]]
}
if [[ "$GITHUB_REF" != refs/heads/main ]]; then exit 0; fi
case "$1" in
  check)
    if current "$GITHUB_SHA" && ! published "$GITHUB_SHA"; then
      echo "ready=true" >> "$GITHUB_OUTPUT"
    fi
    ;;
  confirm)
    if current "$GITHUB_SHA"; then echo "ready=true" >> "$GITHUB_OUTPUT"; fi
    ;;
  site|visitors)
    base=$(git rev-parse HEAD)
    current "$base" || exit 0
    # A counter-only refresh must never publish an unchecked or failed main push.
    if [[ "$1" == visitors ]] && ! published "$base"; then
      echo '::notice::Waiting for the checked site to go live before the next counter update.'
      exit 0
    fi
    sha=$base
    if git diff --cached --quiet; then
      if [[ "$1" == visitors ]] || published "$base"; then
        echo 'No new release needed.'
        exit 0
      fi
      current "$sha" || exit 0
    else
      git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "$2"
      sha=$(git rev-parse HEAD)
      if git push origin HEAD:main; then
        current "$sha" || exit 0
      else
        # The push response may have been lost. A rejected commit may exist
        # only locally, so use the previous main to detect a competing push.
        echo "::warning::Push did not report success. Verifying main before dispatch." >&2
        current "$sha" "$base" || exit 0
      fi
    fi
    echo "Requesting Pages deployment for $sha." >&2
    gh workflow run pages.yml --ref main -f revision="$sha"
    ;;
  *) exit 2 ;;
esac
