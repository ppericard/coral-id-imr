"""The genera the games play, read from core.js so they are defined once (Pierre, 2026-11-03: no genus-specific case).

core.js BENTHIC (Millepora, a slate genus) and BONUS (the opt-in bonus genera) are the genera of data.json "x" that the
games ask, beside the IMR coral slate (data.json "gen"). The other "x" genera are Key-only: Identify > Coral ID Key
and their genus sheet, never a game. Same rules as core.js slateOf / gameOf.

A genus is its unit id, `coral:genus:Acropora` (tools/unitids.py), in data.json and in every list here; its name is its
record's `name`. core.js writes BENTHIC and BONUS as names, so `lists()` gives names and `genus_id` spells them as units.

    from genera import game_genera, key_only, genus_id   # scripts in tools/ (python3 tools/x.py puts tools/ on sys.path)
"""
import functools
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unitids  # noqa: E402  (the one way a unit id is made or read: core/ids.js)

CORE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'core.js')


@functools.lru_cache(maxsize=None)
def genus_id(name):
    """The unit id of the coral genus called name: coral:genus:<name>."""
    return unitids.of('coral', 'genus', name)


def _list(src, name):
    m = re.search(r'\b' + name + r"\s*=\s*(\[[^\]]*\])", src)
    if not m: raise ValueError(f'core.js: no {name} list')
    return json.loads(m.group(1).replace("'", '"'))


def lists():
    """(BENTHIC, BONUS) as core.js defines them: genus names."""
    src = open(CORE, encoding='utf-8').read()
    return _list(src, 'BENTHIC'), _list(src, 'BONUS')


def cap_sheet():
    """core.js CAP.sheet: the photos a genus sheet shows per view, the cap of a Key-only genus (admin.js capOf)."""
    m = re.search(r'\bCAP\s*=\s*\{[^}]*\bsheet:\s*(\d+)', open(CORE, encoding='utf-8').read())
    if not m: raise ValueError('core.js: no CAP.sheet')
    return int(m.group(1))


def game_genera(d):
    """core.js gameOf: the IMR coral slate, then BENTHIC and BONUS genera present in data.json "x". Unit ids."""
    X = (d.get('x') or {}).get('gen') or {}
    benthic, bonus = lists()
    return [n for n in d['gen'] if n not in X] + [genus_id(n) for n in benthic + bonus if genus_id(n) in X]


def key_only(d):
    """The genera of data.json "x" no game asks, in data.json order. Unit ids."""
    G = set(game_genera(d))
    return [n for n in ((d.get('x') or {}).get('gen') or {}) if n not in G]
