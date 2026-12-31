#!/bin/sh
# Line coverage of the working tree against a base branch (default origin/main), with the gate CI uses
# (coverage-gate job: a drop of more than 0.1 points fails the PR). Usage: npm run coverage:compare [-- <ref>]
set -e
base=${1:-origin/main}
dir=$(mktemp -d)
git worktree add -q --detach "$dir" "$base"
trap 'git worktree remove --force "$dir"' EXIT
ln -s "$PWD/node_modules" "$dir/node_modules"
echo "Coverage of $base ..."
(cd "$dir" && npx vitest run --coverage > /dev/null)
echo "Coverage of the working tree ..."
npx vitest run --coverage > /dev/null
node scripts/coverage-compare.mjs "$dir/coverage/coverage-summary.json" coverage/coverage-summary.json --threshold 0.1
