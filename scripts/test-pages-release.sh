#!/usr/bin/env bash
# Run the release gate against fake git and GitHub state. No network access.
set -euo pipefail
export GITHUB_REF=refs/heads/main GITHUB_SHA=base GITHUB_REPOSITORY=example/test GITHUB_OUTPUT=/dev/stdout
sleep() {
  # Advance the fake ref API without actually sleeping.
  if [[ "$1" == 4 && "$mock_tip" == lag ]]; then mock_tip=base; fi
  if [[ "$1" == 2 && "$mock_tip" == outage ]]; then mock_tip=$head; fi
  if [[ "$1" == 15 && "$push" == delayed ]]; then mock_tip=$head; fi
}
git() {
  case "$1" in
    rev-parse) echo "$head" ;;
    diff) [[ "$changed" == no ]] ;;
    -c) head=final ;;
    push)
      if [[ "$push" == fail ]]; then return 1; fi
      if [[ "$push" == raced ]]; then mock_tip=newer; return 1; fi
      if [[ "$push" == delayed || "$push" == stuck ]]; then return 0; fi
      if [[ "$push" == superseded ]]; then mock_tip=newer; return 0; fi
      if [[ "$push" == transient ]]; then mock_tip=outage; return 0; fi
      mock_tip=$head
      [[ "$push" != lost ]]
      ;;
    *) exit 2 ;;
  esac
}
gh() {
  case "$1 $2" in
    'workflow run') [[ "$push" != dispatch_error ]] || return 1; echo "$*" ;;
    'api repos/example/test/git/'*) [[ "$mock_tip" != outage && "$mock_tip" != down ]] || return 1; echo "$mock_tip" ;;
    'api repos/example/test/compare/'*...newer\?*) echo ahead ;;
    'api repos/example/test/compare/'*...base\?*) echo behind ;;
    'api repos/example/test/compare/'*...other\?*) echo diverged ;;
    'api repos/example/test/deployments?'*) if [[ "$status" != none ]]; then echo 1; fi ;;
    'api repos/example/test/deployments/1/statuses?'*) echo "$status" ;;
    *) exit 2 ;;
  esac
}
run() (
  head=base mock_tip=$2 status=$3 changed=$4 push=$5
  # Keep expected errors and notices from mock cases out of Actions annotations.
  exec 2> >(sed 's/::/[test]/g' >&2)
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
assert_run site newer none yes ok ''
assert_run visitors base success yes ok "${send}final"
assert_run visitors base failure yes ok '::notice::Waiting for the checked site to go live before the next counter update.'
assert_run visitors base success no ok 'No new release needed.'
assert_run check base success no ok ''
assert_run check base failure no ok 'ready=true'
assert_run check newer none no ok ''
assert_run confirm newer none no ok ''
assert_run confirm base none no ok 'ready=true'
assert_run site base success yes delayed "${send}final"
assert_run site base success yes transient "${send}final"
assert_run site base success yes superseded ''
assert_run visitors base success yes delayed "${send}final"
assert_run site lag none no ok "${send}base"
assert_run check lag none no ok 'ready=true'
assert_run confirm lag none no ok 'ready=true'
assert_failure() {
  local out
  if out=$(run "$@"); then echo "Expected failure for $*"; exit 1; fi
  [[ -z "$out" ]] || { echo "Unexpected dispatch or output for $*: $out"; exit 1; }
}
assert_failure site base success yes fail
assert_failure site base success yes stuck
assert_failure site base success yes dispatch_error
assert_failure site down none no ok
assert_failure check other none no ok
assert_failure confirm down none no ok
echo 'PASS: 27 Pages release cases'
