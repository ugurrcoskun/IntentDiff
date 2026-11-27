#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

case "${1:-}" in
  -h|--help)
    printf 'Usage: %s [--dry-run|--publish]\n' "$0"
    exit 0
    ;;
  ''|--dry-run) publish=false ;;
  --publish) publish=true ;;
  *) printf 'Unknown option %s\n' "$1" >&2; exit 2 ;;
esac

fixture=fixtures/swap-usdc-sol.json
idl=fixtures/swap.idl.json
branches=(pass-baseline fail-builder-slippage fail-decimals-drift fail-blindspot-min-out)
titles=('Baseline clear signing passes' 'Builder writes the wrong minimum output' 'IDL display uses the wrong scale' 'Minimum output disappears from the preview')
notes=('The baseline passes both layers and its required mutations.' 'Intent requests 0.62 SOL. The candidate builder writes 0.60 SOL, which Codama accurately renders. Expected CLI exit 1.' 'The message carries 0.62 SOL. The changed Codama scale renders 6.2 SOL. Expected CLI exit 1.' 'The minimum output changes in the message while the preview stays the same. Expected BLIND_SPOT and CLI exit 1.')

patch_scenario() {
  node --input-type=module - "$1" "$fixture" "$idl" <<'NODE'
import { readFileSync, writeFileSync } from 'node:fs';
const [scenario, fixturePath, idlPath] = process.argv.slice(2);
const path = scenario === 'pass-baseline' || scenario === 'fail-builder-slippage' ? fixturePath : idlPath;
const data = JSON.parse(readFileSync(path, 'utf8'));
if (scenario === 'pass-baseline') {
  data.title = 'Baseline: 100 USDC with a 0.62 SOL minimum';
} else if (scenario === 'fail-builder-slippage') {
  data.faults = { ...data.faults, builderWrongMinOutSol: '0.60' };
} else {
  const swap = data.program.instructions.find(instruction => instruction.name === 'swapExactIn');
  const minimum = swap.arguments.find(argument => argument.name === 'minAmountOut');
  if (scenario === 'fail-decimals-drift') {
    minimum.type.display.decimals.number = 8;
  } else {
    minimum.display = { ...minimum.display, skip: 'always' };
    swap.display.interpolatedIntent = swap.display.interpolatedIntent.replace(' for at least ${data.minAmountOut}', '');
  }
}
writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
NODE
}

if "$publish"; then
  command -v gh >/dev/null
  gh auth status
  git fetch origin main
  if [[ -n "$(git status --porcelain)" || "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]]; then
    printf 'Start from a clean checkout at origin/main.\n' >&2
    exit 1
  fi
  for branch in "${branches[@]}"; do
    if git show-ref --verify --quiet "refs/heads/demo/$branch" ||
      [[ -n "$(git ls-remote --heads origin "refs/heads/demo/$branch")" ]]; then
      printf 'Demo branch already exists: demo/%s\n' "$branch" >&2
      exit 1
    fi
  done
fi

scratch=$(mktemp -d)
worktree="$scratch/worktree"
cleanup() {
  if "$publish"; then git worktree remove --force "$worktree" >/dev/null 2>&1 || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT

if "$publish"; then
  git worktree add --detach "$worktree" origin/main
else
  mkdir -p "$worktree/fixtures"
fi

for i in "${!branches[@]}"; do
  scenario=${branches[i]}
  printf '\n%s — %s\n%s\n' "demo/$scenario" "${titles[i]}" "${notes[i]}"
  if "$publish"; then
    (
      cd "$worktree"
      git switch -c "demo/$scenario" origin/main
      patch_scenario "$scenario"
      git add "$fixture" "$idl"
      git commit -m "${titles[i]}"
      git push -u origin "demo/$scenario"
      printf '%s\n' "${notes[i]}" > "$scratch/pr-body.md"
      gh pr create --base main --head "demo/$scenario" --title "${titles[i]}" --body-file "$scratch/pr-body.md"
    )
  else
    cp "$fixture" "$idl" "$worktree/fixtures/"
    (cd "$worktree" && patch_scenario "$scenario")
    diff -u "$fixture" "$worktree/$fixture" || [[ $? == 1 ]]
    diff -u "$idl" "$worktree/$idl" || [[ $? == 1 ]]
  fi
done
