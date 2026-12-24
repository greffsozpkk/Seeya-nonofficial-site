#!/usr/bin/env bash
# Run the release gate against fake git and GitHub state. No network access.
set -euo pipefail
export GITHUB_REF=refs/heads/main GITHUB_SHA=base GITHUB_REPOSITORY=example/test GITHUB_OUTPUT=/dev/stdout
git() {
  case "$1" in
    rev-parse) echo "$head" ;;
    diff) [[ "$changed" == no ]] ;;
    -c) head=final ;;
    push)
      if [[ "$push" == fail ]]; then return 1; fi
      if [[ "$push" == raced ]]; then mock_tip=newer; return 1; fi
      mock_tip=$head
      [[ "$push" != lost ]]
      ;;
    *) exit 2 ;;
  esac
}
gh() {
  case "$1 $2" in
    'workflow run') echo "$*" ;;
    'api repos/example/test/git/'*) echo "$mock_tip" ;;
    'api repos/example/test/deployments?'*) if [[ "$status" != none ]]; then echo 1; fi ;;
    'api repos/example/test/deployments/1/statuses?'*) echo "$status" ;;
    *) exit 2 ;;
  esac
}
run() (
  head=base mock_tip=$2 status=$3 changed=$4 push=$5
  source scripts/pages-release.sh "$1" test
)
assert_run() {
  local out
  out=$(run "$1" "$2" "$3" "$4" "$5")
  [[ "$out" == "$6" ]] || { echo "Unexpected result for $*: $out"; exit 1; }
}
send='workflow run pages.yml --ref main -f revision='
assert_run site base success no ok 'No new release needed.'
assert_run site base none no ok "${send}base"
assert_run site base success yes ok "${send}final"
assert_run site base success yes raced ''
assert_run site base success yes lost "${send}final"
assert_run site newer none yes ok '::notice::Newer main revision pending. Skip stale update.'
assert_run visitors base success yes ok "${send}final"
assert_run visitors base failure yes ok '::notice::Waiting for the checked site to go live before the next counter update.'
assert_run visitors base success no ok 'No new release needed.'
assert_run check base success no ok ''
assert_run check base failure no ok 'ready=true'
assert_run check newer none no ok ''
assert_run confirm newer none no ok ''
assert_run confirm base none no ok 'ready=true'
if run site base success yes fail; then echo 'Push failure was swallowed'; exit 1; fi
echo 'PASS: 15 Pages release cases'
