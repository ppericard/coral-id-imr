#!/usr/bin/env python3
"""Sets players' reports to Done, Stand-by or Dismissed in curation.json, and touches nothing else (rule A1's one
exception: Pierre, 2026-11-29 06:43, REE-347).

    python3 tools/report_status.py done  mw24niwt279y mw24td26nhgk
    python3 tools/report_status.py wait  mw5oze0ikpnw
    python3 tools/report_status.py drop  mw5oze0ikpnw --file /tmp/copy.json    # another file, for a trial

The integrator (or an agent it briefs) runs it in a PR once a report is carried into a Linear issue. A report's status
is the admin's curation (reports.js `repStatus`, `repStatusSet`; docs/spec/player-reports.md): Done is
`seen["rep:<id>"] = 1` (the player who sent it is thanked), Stand-by and Dismissed are `reps[<id>] = "wait" | "drop"`.
The file is written as the admin's Publish writes it (admin.js `output()`: JSON.stringify(…, null, 2) and a newline;
`seen` and `reps` sorted by key, an empty map left out, `reps` last), so the PR's diff is the report lines only.

What it refuses (exit 1, nothing written):
- an id that is not a report id the app uses (core.js `REP_ID`: 1 to 20 lowercase letters and digits);
- a report already Done or Dismissed that would take another status, and any reopening: only the admin's Reopen does
  that (the same rule tools/curation_guard.py, run by Checks on an agent's PR, enforces: `transition_ok`);
- a file that is not in the admin's format byte for byte (the first rewrite would then change more than the reports).
Setting a report to the status it already has changes nothing.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CURATION = ROOT / "curation.json"
# core.js REP_ID (tests/reportstatus.test.js reads core.js and checks this is the same pattern).
REP_ID = re.compile(r"^[a-z0-9]{1,20}$")
STATUSES = ("done", "wait", "drop")
# Where `seen` goes when the file has none, and `reps`: after the keys admin.js output() writes before them, before the
# ones it writes after them (output() order: v, genera, quality, gf, form, exclude, flag, use, single, seen, mont, crop,
# rot, tile, auto, retest, the subjects' parts (fish, seaslug), content, points, reps).
AFTER_SEEN = ("mont", "crop", "rot", "tile", "auto", "retest", "fish", "seaslug", "content", "points", "reps")


def own(o, k):
    return isinstance(o, dict) and k in o


def status(cur, rid):
    """A report's status in a curation, as reports.js repStatus: done, wait, drop or open."""
    c = cur if isinstance(cur, dict) else {}
    if own(c.get("seen"), "rep:" + rid) and c["seen"]["rep:" + rid]:
        return "done"
    s = c["reps"][rid] if own(c.get("reps"), rid) else ""
    return s if s in ("wait", "drop") else "open"


def transition_ok(old, new):
    """Whether an agent may take a report from status old to new: open to any status, Stand-by to Done or Dismissed, the
    same status again. Never back to open, and never out of Done or Dismissed: Pierre's Reopen (and his own marks) stay
    his (rule A1; REE-347)."""
    return old == new or (old == "open" and new in STATUSES) or (old == "wait" and new in ("done", "drop"))


def set_status(cur, ids, new):
    """A new curation (cur is not changed) with every report in ids at status new, as repStatusSet puts it.
    Raises ValueError for a bad id or a refused transition."""
    if new not in STATUSES:
        raise ValueError("status must be one of: " + ", ".join(STATUSES))
    bad = [i for i in ids if not isinstance(i, str) or not REP_ID.match(i)]
    if bad:
        raise ValueError("not a report id (1 to 20 lowercase letters and digits): " + ", ".join(repr(b) for b in bad))
    out = json.loads(json.dumps(cur))
    seen = dict(out.get("seen") or {})
    reps = dict(out.get("reps") or {})
    for rid in dict.fromkeys(ids):
        old = status(out, rid)
        if not transition_ok(old, new):
            raise ValueError("report %s is %s: it cannot be set to %s by an agent (only the admin's Reopen or Undo)" % (rid, old, new))
        seen.pop("rep:" + rid, None)
        reps.pop(rid, None)
        if new == "done":
            seen["rep:" + rid] = 1
        else:
            reps[rid] = new
    for key, m in (("seen", seen), ("reps", reps)):
        if m:
            out[key] = {k: m[k] for k in sorted(m)}
        else:
            out.pop(key, None)
    return place(out)


def place(cur):
    """cur with `seen` and `reps` where admin.js output() writes them; every other key keeps its place."""
    keys = [k for k in cur if k not in ("seen", "reps")]
    if "seen" in cur:
        at = next((i for i, k in enumerate(keys) if k in AFTER_SEEN), len(keys))
        keys.insert(at, "seen")
    if "reps" in cur:
        keys.append("reps")
    return {k: cur[k] for k in keys}


def render(cur):
    """The file's text as the admin writes it (JSON.stringify(cur, null, 2) + newline)."""
    return json.dumps(cur, indent=2, ensure_ascii=False) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("status", choices=STATUSES)
    ap.add_argument("ids", nargs="+", help="report ids (the Reports tab's)")
    ap.add_argument("--file", default=str(CURATION), help="the curation file (default: curation.json)")
    a = ap.parse_args(argv)
    path = Path(a.file)
    text = path.read_text(encoding="utf-8")
    try:
        cur = json.loads(text)
        if render(cur) != text:
            raise ValueError("%s is not in the admin's format byte for byte: a rewrite would change more than the reports" % path)
        new = set_status(cur, a.ids, a.status)
    except ValueError as e:
        print("report_status: " + str(e), file=sys.stderr)
        return 1
    out = render(new)
    if out == text:
        print("No change: every report already has that status.")
        return 0
    path.write_text(out, encoding="utf-8")
    print("%d report(s) set to %s in %s" % (len(set(a.ids)), a.status, path))
    return 0


if __name__ == "__main__":
    sys.exit(main())
