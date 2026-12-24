#!/usr/bin/env bash
# Called only by the main branch workflows. Never deploy a superseded checkout.
set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
current() {
  local tip
  tip=$(gh api "$repo/git/ref/heads/main" --jq '.object.sha') || exit 1
  [[ "$tip" == "$1" ]]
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
    if ! current "$base"; then
      echo '::notice::Newer main revision pending. Skip stale update.'
      exit 0
    fi
    # A counter-only refresh must never publish an unchecked or failed main push.
    if [[ "$1" == visitors ]] && ! published "$base"; then
      echo '::notice::Waiting for the checked site to go live before the next counter update.'
      exit 0
    fi
    if git diff --cached --quiet; then
      if [[ "$1" == visitors ]] || published "$base"; then
        echo 'No new release needed.'
        exit 0
      fi
    else
      git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "$2"
      if ! git push origin HEAD:main; then
        if current "$base"; then exit 1; fi
        # A lost response may also mean this exact commit reached GitHub.
      fi
    fi
    sha=$(git rev-parse HEAD)
    if current "$sha"; then
      gh workflow run pages.yml --ref main -f revision="$sha"
    fi
    ;;
  *) exit 2 ;;
esac
