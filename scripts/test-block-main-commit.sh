#!/usr/bin/env bash
# Fixture test for .claude/hooks/block-main-commit.py. Builds a throwaway git
# repo, checks out `main` or `task/x`, and pipes a Bash tool payload to the
# hook from inside it.
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOOK="$ROOT/.claude/hooks/block-main-commit.py"
PASSED=0
FAILED=0
D="$(mktemp -d)"
trap 'rm -rf "$D"' EXIT

git -C "$D" init -q -b main
git -C "$D" -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -q --allow-empty -m init
git -C "$D" branch -q task/x

# expect <deny|allow> <branch> <command>
expect() {
  local out
  git -C "$D" checkout -q "$2"
  out="$(cd "$D" && jq -n --arg c "$3" '{tool_name:"Bash",tool_input:{command:$c}}' | python3 "$HOOK" 2>&1)"
  if { [ "$1" = deny ] && grep -q '"permissionDecision": "deny"' <<< "$out"; } || { [ "$1" = allow ] && [ -z "$out" ]; }; then
    PASSED=$((PASSED + 1))
  else
    FAILED=$((FAILED + 1)); echo "FAIL: on $2, want $1: $3" >&2; echo "$out" | sed 's/^/    /' >&2
  fi
}

expect deny main 'git commit -m x'
expect deny main $'git add .\ngit commit -m x'
expect deny main 'git -C . commit -m x'
expect deny main 'git -c user.name=a commit -m x'
expect deny main '(git commit -m x)'
expect deny main 'git merge task/x'
expect deny task/x 'git push origin HEAD:main'
expect allow task/x $'git push -u origin task/x\ngh pr create --base main'
expect allow task/x 'git commit -m "docs: never git push origin main"'
expect allow task/x 'git commit -m x'
expect allow main 'echo "git commit"'

# The hook process can start in another folder than the session's: a session in
# a linked worktree, the hook in the main checkout. The payload's `cwd` names
# the session's folder, so its branch decides.
git -C "$D" checkout -q main
W="$D/wt"
git -C "$D" worktree add -q "$W" task/x
mkdir "$W/sub"

# expect_from <deny|allow> <process folder> <payload cwd> <command>
expect_from() {
  local out
  out="$(cd "$2" && jq -n --arg d "$3" --arg c "$4" '{tool_name:"Bash",cwd:$d,tool_input:{command:$c}}' | python3 "$HOOK" 2>&1)"
  if { [ "$1" = deny ] && grep -q '"permissionDecision": "deny"' <<< "$out"; } || { [ "$1" = allow ] && [ -z "$out" ]; }; then
    PASSED=$((PASSED + 1))
  else
    FAILED=$((FAILED + 1)); echo "FAIL: process in $2, cwd $3, want $1: $4" >&2; echo "$out" | sed 's/^/    /' >&2
  fi
}

expect_from allow "$D" "$W" 'git commit -m x'
expect_from allow "$D" "$W/sub" 'git commit -m x'
expect_from allow "$D" "$W" 'git merge origin/main'
expect_from allow "$D" "$W" 'git push -u origin task/x'
expect_from deny "$D" "$W" 'git push origin HEAD:main'
expect_from deny "$W" "$D" 'git commit -m x'
expect_from deny "$D" "$D/gone" 'git commit -m x'
# Leaving the worktree for a folder on main stays blocked.
expect_from deny "$W" "$W" "git -C $D commit -m x"
expect_from deny "$W" "$W" 'git -C .. commit -m x'
expect_from deny "$W" "$W" "cd $D && git commit -m x"
expect_from deny "$W" "$W" "cd \"$D\" && git merge task/x"
expect_from deny "$W" "$W/sub" 'cd .. && cd .. && git commit -m x'

echo "block-main-commit: $PASSED passed, $FAILED failed"
[ "$FAILED" -eq 0 ]
