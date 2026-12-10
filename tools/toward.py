"""The bridge from the Python tools to the one rule of what counts toward a target, a cap or a level: autosort.js
towardTarget / towardObs, run under Node by tools/toward.js (Pierre, 2026-12-10 06:36: one module of code that implements
the rule, called by every tool, rather than a change in each tool; docs/decisions/2026-12-09-own-photos-bonus.md). This
file holds no rule of its own: it sends the records and reads the answer, one Node call per batch.

    flags(records)  [bool]: whether each record counts (towardTarget), in order
    counts(groups)  {key: int}: the distinct observations of each group that count (towardObs)
    Flags           a cache of flags by record, primed with every record a run will ask about (one call), asked with f(r)
"""
import json
import os
import subprocess

JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'toward.js')


def ask(records=(), groups=None):
    """One Node call: {"flags": [...], "counts": {...}} for records and groups (tools/toward.js)."""
    q = json.dumps({'records': list(records), 'groups': groups or {}})
    r = subprocess.run(['node', JS], input=q, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f'tools/toward.js failed ({r.returncode}): {r.stderr.strip()}')
    return json.loads(r.stdout)


def flags(records):
    records = list(records)
    return ask(records)['flags'] if records else []


def counts(groups):
    return ask((), groups)['counts'] if groups else {}


def key(r):
    """A record's identity for the cache: the record itself, whatever fields the rule reads."""
    return json.dumps(r, sort_keys=True, default=str)


class Flags:
    """Flags of the records a run asks about. prime(records) asks Node once for every record not known yet; f(r) answers
    from the cache, priming r alone when it was not primed (one more call)."""

    def __init__(self, records=()):
        self.known = {}
        self.prime(records)

    def prime(self, records):
        new = {}
        for r in records:
            k = key(r)
            if k not in self.known:
                new[k] = r
        if new:
            self.known.update(zip(new, flags(new.values())))
        return self

    def __call__(self, r):
        k = key(r)
        if k not in self.known:
            self.prime([r])
        return self.known[k]
