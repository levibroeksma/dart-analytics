`.claude/hooks/block-main-commit.py` reads the branch in the session's folder (the payload's `cwd`) and in every folder a `cd` or `git -C` in the command moves to, instead of the folder its own process started in; one folder on `main` blocks ([pending:main-commit-hook-checks-session-folder]). `scripts/test-block-main-commit.sh` grows from 11 to 23 cases, 12 of them with a linked worktree. Both File Inventory rows are updated.

`scripts/run-related-tests.sh` reads the staged files with a `while read` loop instead of `mapfile`, so the pre-commit row runs on the bash 3.2 of macOS.
