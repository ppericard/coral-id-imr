#!/usr/bin/env bash
# Bring a PR branch up to date with origin/main (merge, never rebase). Conflicts it settles alone: the decisions index
# (regenerated from the records), append-only files (main's lines, then the branch's), generated data, and core.js with
# the core.js block of Code.gs (regenerated from the merged core/*.js; rule W27, by part). Anything else: abort, report.
# Usage: bash uptodate.sh PR_NUMBER
set -u
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
n=$1
cd "$REPO_DIR" || exit 1
ref=$(gh api $R/pulls/$n --jq .head.ref)
git fetch -q origin main "$ref" || exit 1
# one worktree per branch, chosen the same way every time (lib.sh branch_worktree); none holds it: a queue-owned one
wt=$(branch_worktree "$ref"); rc=$?
if [ $rc = 2 ]; then echo "#$n: every worktree of $ref has local changes, left alone: $(echo $wt)"; exit 1; fi
if [ $rc = 1 ]; then
  wt=.claude/worktrees/up$n
  git worktree add -q "$wt" -B "$ref" "origin/$ref" || exit 1
fi
cd "$wt" || exit 1
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then echo "#$n: $wt has local changes, left alone"; exit 1; fi
git merge -q --ff-only "origin/$ref" 2>/dev/null
if git merge-base --is-ancestor origin/main HEAD; then echo "#$n: already holds origin/main"; exit 0; fi
# Code.gs is generated from tools/sync/src/*.gs and core/*.js (REE-380): when the branch kept it so, it is written again
# from the merged parts below, a conflict in it included (the branch's side first, never main's whole file).
GS_GEN=; gs_generated && GS_GEN=1
git merge -q --no-edit origin/main >/dev/null 2>&1
for f in $(git diff --name-only --diff-filter=U); do
  case "$f" in
    docs/decisions/README.md|docs/decisions/OLDER.md) git checkout -q --theirs "$f" 2>/dev/null || git rm -q -f "$f" ;;
    fish.json) git checkout -q --ours "$f"; REBUILD_FISH=1 ;;
    seaslug.json) git checkout -q --ours "$f"; REBUILD_SLUG=1 ;;
    # core.js and Code.gs's copy of it are generated from core/*.js (rule W27, by part): the branch's side, which its own
    # check kept equal to its parts joined, then main's sync_core.py --fix joins the merged parts. In Code.gs only the
    # core.js block; its hand-written code and version lines, like a part both sides changed, stay "needs a hand". A branch
    # that keeps Code.gs generated (GS_GEN) has its own code in tools/sync/src/*.gs, where a conflict is "needs a hand".
    core.js) git checkout -q --ours "$f"; REGEN_CORE=1 ;;
    tools/sync/Code.gs) if [ -n "$GS_GEN" ]; then git checkout -q --ours "$f"
      else python3 -I "$Q/resolve_gs.py" --core-only "$f" >/dev/null || { echo "#$n: conflict in $f outside the core.js block: merge aborted, needs a hand"; git merge --abort; exit 2; }; fi; REGEN_CORE=1 ;;
    docs/ANSWERS.md|docs/reviews/README.md|tools/sync/HISTORY.md) python3 -I "$Q/resolve_append.py" "$f" >/dev/null || { echo "#$n: conflict in $f not append-only: merge aborted, needs a hand"; git merge --abort; exit 2; } ;;
    *) echo "#$n: conflict in $f: merge aborted, needs a hand"; git merge --abort; exit 2 ;;
  esac
  git add "$f"
done
# Every tool below is origin/main's reviewed copy, run on this checkout's data (trusted_root, lib.sh): the PR's own
# tools/*.py never run with the queue's credentials (security review of #1315).
need_trusted
# Generated data files are rebuilt from the merged sources, never hand-merged (INTEGRATOR "Generated files").
if [ -n "${REBUILD_FISH:-}" ]; then python3 -E "$T/tools/build_fish.py" --regroup >/dev/null 2>&1 && git add fish.json || { echo "#$n: fish.json rebuild failed, needs a hand"; git merge --abort; exit 2; }; fi
if [ -n "${REGEN_CORE:-}" ]; then python3 -E "$T/tools/sync_core.py" --fix >/dev/null && git add core.js tools/sync/Code.gs || { echo "#$n: core.js not regenerated from its parts, needs a hand"; git merge --abort; exit 2; }; fi
if [ -n "$GS_GEN" ]; then python3 -E "$T/tools/sync_gs.py" --fix >/dev/null && git add tools/sync/Code.gs || { echo "#$n: Code.gs not written from its parts, needs a hand"; git merge --abort; exit 2; }; fi
if [ -n "${REBUILD_SLUG:-}" ]; then python3 -E "$T/tools/seaslug_game.py" >/dev/null 2>&1 && git add seaslug.json seaslug-game.json || { echo "#$n: seaslug rebuild failed, needs a hand"; git merge --abort; exit 2; }; fi
if [ -f "$T/tools/decisions_index.py" ]; then [ -e docs/decisions/OLDER.md ] && ! git cat-file -e origin/main:docs/decisions/OLDER.md 2>/dev/null && git rm -q -f docs/decisions/OLDER.md; python3 -E "$T/tools/decisions_index.py" --root "$PWD" --fix >/dev/null && git add -A docs/decisions/; fi
staged=$(git diff --cached --name-only)
if [ -n "$staged" ] && grep -l '^<<<<<<<\|^>>>>>>>' $staged </dev/null 2>/dev/null; then echo "#$n: markers left"; git merge --abort; exit 2; fi
if [ -f "$(git rev-parse --git-dir)/MERGE_HEAD" ]; then git commit -q --no-edit || exit 1
elif [ -n "$(git status --porcelain --untracked-files=no)" ]; then git commit -q -m "Decisions index regenerated after merging main" || exit 1; fi
# The version checks read the merge-base, so they run on the committed merge; a failure leaves it unpushed.
python3 -E "$T/tools/check_versions.py" >/dev/null || { echo "#$n: check_versions failed, merge committed locally, not pushed"; exit 2; }
python3 -E "$T/tools/sync_core.py" --check >/dev/null || { echo "#$n: sync_core failed, merge committed locally, not pushed"; exit 2; }
python3 -E "$T/tools/sync_gs.py" --check >/dev/null || { echo "#$n: sync_gs failed (Code.gs is not its parts joined), merge committed locally, not pushed"; exit 2; }
git push -q origin "HEAD:$ref" || exit 1
gh api -X POST $R/issues/$n/comments -f body="@codex review

---
_Generated by [Claude Code](https://claude.ai/code)_" >/dev/null
echo "#$n: merged origin/main, pushed $(git rev-parse --short HEAD)"
