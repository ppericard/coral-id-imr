#!/usr/bin/env python3
"""Writes the admin's review set of this session, data/reviews/what-makes-a-5.json (docs/spec/reviews.md), from the same
rows build.py draws its page from: set.json (the 46 photos), prejudge.json (the eye marks) and the judging passes'
records in data/suggest.json (who judged each photo's unit, and when).

  python3 -B -I tools/studies/what-makes-a-5/to_set.py .      (the repository; run once: a set file is never rewritten)

Each photo is one item that checks one decision: the ease the judge typed (kind "ease"). Its lines are the nine criteria
C1-C9 as marked (tag or eye), and its marks give a grade (5 minus the ✗). The photos were drawn seeded and stratified
for a question (are these 4s really 5s?), one per family or genus in round robin, so no item has a known chance of
selection: every item is in the hunt lane, weight 0 (it counts in no rate).
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build  # noqa: E402  (its rows; importing it writes nothing)

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE.parents[2]
OUT = ROOT / "data" / "reviews" / "what-makes-a-5.json"
SUG = json.loads((ROOT / "data" / "suggest.json").read_text(encoding="utf-8"))
RUBRIC = {"fish": "judging/FISH.md", "seaslug": "judging/SEASLUG.md"}


def unit_of(f):
    """The unit id a candidate's name carries: fish-s039-cand-… → s039, seaslug-54668-cand-… → 54668; a reference
    photo's name (fi…, fb…) carries none."""
    p = f.split("-")
    return p[1] if len(p) > 2 and p[2] == "cand" else None


def judge_of(subject, f):
    """The judging pass of the photo's unit, as data/suggest.json records it ({by, at, n} per unit): a key and its record.
    The record names neither model nor effort, and a unit's date is its last pass, which may be later than this photo's."""
    rec = (SUG.get("by", {}).get(unit_of(f)) or {}).get(subject)
    if f not in (SUG.get(subject) or {}) or not rec:
        key = f"unrecorded-{subject}"
        return key, {"by": "unrecorded", "at": None, "model": None, "effort": None, "rubric": RUBRIC[subject],
                     "note": "a reference photo judged outside data/suggest.json (tools/fish_judge.json); no pass record"}
    key = f"{rec['by']}-{rec['at']}-{subject}"
    return key, {"by": rec["by"], "at": rec["at"], "model": None, "effort": None, "rubric": RUBRIC[subject],
                 "note": "the last pass over the photo's unit (data/suggest.json by); the pass records no model or effort"}


def main():
    judges, items = {}, []
    for r in build.build_rows():
        key, rec = judge_of(r["subject"], r["id"])
        judges[key] = rec
        items.append({
            "id": str(r["n"]),
            "f": r["id"],
            "subject": r["subject"],
            "unit": r["unit"],
            "sp": r["sp"],
            "img": r["url"],
            "big": r["big"],
            "o": r["obs"],
            "lane": "hunt",
            "w": 0,
            "kind": "ease",
            "decision": "ease:" + r["id"],
            "judge": key,
            "shown": r["typed"],
            "marks": r["marks"],
            "lines": [{"k": k, "m": m, "t": t, "by": s} for k, m, t, s in r["crit"]],
            **({"note": r["note"]} if r["note"] else {}),
        })
    out = {
        "v": 1,
        "id": "what-makes-a-5",
        "name": "What makes a 5",
        "at": "2026-11-24",
        "issue": "REE-275",
        "src": "tools/studies/what-makes-a-5/",
        "criteria": [{"k": k, "name": n, "help": h} for k, n, h in build.CRIT],
        "judges": dict(sorted(judges.items())),
        "items": items,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(items)} items, judges {sorted(judges)}")


if __name__ == "__main__":
    main()
