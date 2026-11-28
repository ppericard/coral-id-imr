#!/usr/bin/env python3
"""Rule A1's guard: a pull request changes nothing in curation.json except players' report statuses.

    python3 tools/curation_guard.py --base HEAD^1 --head HEAD     # what Checks runs on a pull request

Rule A1 (docs/rules/admin.md): curation.json is Pierre's, published from the admin straight to main, never written in a
PR. One exception, his words of 2026-11-29 06:43 (REE-347): an agent may add or change a report's status once the report
is carried into Linear, and nothing else. This compares the file at the PR's base with the file at its head, parsed, and
refuses every difference that is not a report-status entry:
- `seen` keys that start with "rep:" (Done) and the `reps` map (Stand-by, Dismissed) may differ; every other key, at any
  depth, must be equal (key order and formatting do not count);
- an entry must be one the admin writes: the id matches core.js `REP_ID`, a Done mark is 1, a Stand-by or Dismissed value
  is "wait" or "drop", and no report is both Done and in `reps`;
- a report's status may go from open to Done, Stand-by or Dismissed, and from Stand-by to Done or Dismissed
  (tools/report_status.py `transition_ok`). A removal of a mark, which reopens the report or takes a Done back (the
  thanks), or a Done or Dismissed report taking another status, is refused: those stay Pierre's (his Reopen and Undo).
Checks runs it on every run but acts on a pull request only (`--if-pull-request`), whatever the branch name: rule A1 already forbade every PR, the exception only lets the
report entries through. Pierre's Publish reaches main without a PR and is not a case. Train and main runs are not
checked here: each PR was, on its own head.
Exit 1 and the reasons when refused; exit 0 when curation.json is unchanged or only report statuses differ.
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import report_status as rs  # noqa: E402  (beside this file)

FILE = "curation.json"


def rep_ids(cur):
    """Every report id a curation marks, in any status."""
    c = cur if isinstance(cur, dict) else {}
    ids = set(c["reps"]) if isinstance(c.get("reps"), dict) else set()
    if isinstance(c.get("seen"), dict):
        ids |= {k[4:] for k in c["seen"] if k.startswith("rep:")}
    return ids


def without_reports(cur):
    """cur without the report-status entries: `reps`, and the `seen` keys that start with "rep:"."""
    out = {k: v for k, v in cur.items() if k != "reps"}
    if isinstance(out.get("seen"), dict):
        seen = {k: v for k, v in out["seen"].items() if not k.startswith("rep:")}
        if seen:
            out["seen"] = seen
        else:
            del out["seen"]  # nothing left: the admin leaves an empty map out, so a missing `seen` and an empty one are equal
    return out


def diff_paths(a, b, path="", out=None, limit=8):
    """The paths where a and b differ (at most `limit`, a count after them)."""
    out = [] if out is None else out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                out.append(path + "/" + k + (" (added)" if k not in a else " (removed)"))
            else:
                diff_paths(a[k], b[k], path + "/" + k, out)
    elif a != b:
        out.append(path or "/")
    return out


def problems(base, head):
    """What a pull request's change from curation `base` to `head` breaks (both parsed): [] when it is allowed."""
    if not isinstance(base, dict) or not isinstance(head, dict):
        return ["curation.json is not a JSON object"]
    why = []
    for name, cur in (("base", base), ("head", head)):
        if (cur.get("seen") is not None and not isinstance(cur["seen"], dict)) or (cur.get("reps") is not None and not isinstance(cur["reps"], dict)):
            return ["curation.json at the %s: `seen` and `reps` must be maps" % name]
    rest = diff_paths(without_reports(base), without_reports(head))
    if rest:
        shown = ", ".join(rest[:8]) + (" and %d more" % (len(rest) - 8) if len(rest) > 8 else "")
        why.append("changes other than report statuses (rule A1: only `seen` keys starting \"rep:\" and `reps` may change): " + shown)
    for rid in sorted(rep_ids(base) | rep_ids(head)):
        seen_b, seen_h = base.get("seen") or {}, head.get("seen") or {}
        reps_b, reps_h = base.get("reps") or {}, head.get("reps") or {}
        raw = lambda s, r: (s.get("rep:" + rid, None), r.get(rid, None))  # noqa: E731
        if raw(seen_b, reps_b) == raw(seen_h, reps_h):
            continue  # not touched by this PR
        if not rs.REP_ID.match(rid):
            why.append("report id %r is not a report id (1 to 20 lowercase letters and digits)" % rid)
            continue
        seen_v, reps_v = raw(seen_h, reps_h)
        if "rep:" + rid in seen_h and (type(seen_v) is not int or seen_v != 1):
            why.append("report %s: its Done mark must be 1, not %r" % (rid, seen_v))
        if rid in reps_h and reps_v not in ("wait", "drop"):
            why.append("report %s: its `reps` value must be \"wait\" or \"drop\", not %r" % (rid, reps_v))
        if "rep:" + rid in seen_h and rid in reps_h:
            why.append("report %s is both Done and in `reps` (the admin keeps one status)" % rid)
        old, new = rs.status(base, rid), rs.status(head, rid)
        if not rs.transition_ok(old, new):
            what = "reopens it" if new == "open" else "takes it from %s to %s" % (old, new)
            why.append("report %s: the change %s; an agent only sets an open report, or one on Stand-by, to Done, Stand-by or Dismissed" % (rid, what))
    return why


def blob(ref):
    """curation.json at a git ref, or None when the ref has no such file."""
    r = subprocess.run(["git", "show", "%s:%s" % (ref, FILE)], capture_output=True, text=True, encoding="utf-8")
    return r.stdout if r.returncode == 0 else None


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--base", required=True, help="git ref of the PR's base (Checks: HEAD^1, main)")
    ap.add_argument("--head", required=True, help="git ref of the PR's head (Checks: HEAD, the merge of the PR into main)")
    ap.add_argument("--if-pull-request", action="store_true", help="do nothing unless this is a pull request run (Actions' own event)")
    a = ap.parse_args(argv)
    if a.if_pull_request and os.environ.get("GITHUB_EVENT_NAME") != "pull_request":
        print("curation.json: not a pull request run, not checked")
        return 0
    old, new = blob(a.base), blob(a.head)
    if old == new:
        print("curation.json: unchanged")
        return 0
    if old is None or new is None:
        print("curation.json: the PR %s the file (rule A1)" % ("adds" if old is None else "deletes"), file=sys.stderr)
        return 1
    try:
        why = problems(json.loads(old), json.loads(new))
    except ValueError as e:
        why = ["curation.json does not parse: %s" % e]
    for w in why:
        print("curation.json: " + w, file=sys.stderr)
    if not why:
        print("curation.json: only report statuses changed")
    return 1 if why else 0


if __name__ == "__main__":
    sys.exit(main())
