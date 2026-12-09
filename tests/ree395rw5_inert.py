"""The inert levels of tools/studies/ree395/rewrite-pr5/levelfit.py (README, "The inert levels") on simulated answers
with made-up players, photos and observers (rules D1, D2), for tests/ree395rw5.test.js: an observer spread planted in
the answers switches the observer level on through the acceptance test, none planted leaves it off; the Find the X's
format node is fitted and tested; the block's record passes check_inert, and the rule applied again to a changed copy
fails it. Prints one JSON object.

    python3 tests/ree395rw5_inert.py [seed]
"""
import copy
import importlib.util
import json
import math
import os
import sys

import numpy as np

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'studies', 'ree395', 'rewrite-pr5')
spec = importlib.util.spec_from_file_location('levelfit', os.path.join(DIR, 'levelfit.py'))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)

PLAYERS, ANSWERS, UNITS, PHOTOS, OBSERVERS = 8, 200, 10, 80, 16
LOG = {'tab': 'Answers', 'first_row': 2, 'last_row': 1601}


def world(rng, sd_obs, find_off):
    """Made-up answers on 10 units; each photo has one of 16 made-up observers, whose part has spread sd_obs; 15% of the
    questions are Find the X with the format's offset find_off (logits)."""
    b_u = rng.normal(0, 1.0, UNITS)
    unit_of = rng.integers(0, UNITS, PHOTOS)
    obs_of = rng.integers(0, OBSERVERS, PHOTOS)
    b_o = rng.normal(0, sd_obs, OBSERVERS) if sd_obs else np.zeros(OBSERVERS)
    ids = {f'ph{k}': 'o:%012x' % (int(obs_of[k]) + 1) for k in range(PHOTOS)}
    rows = []
    for p in range(PLAYERS):
        a = rng.normal(0, 0.5)
        seen = {}
        for i in range(ANSWERS):
            k = int(rng.integers(PHOTOS))
            u = int(unit_of[k])
            fmt = 'find' if rng.random() < 0.15 else ('k4' if rng.random() < 0.7 else 'again')
            g = 0.5 if fmt == 'again' else 0.25
            eta = 1.0 + a - b_u[u] - b_o[obs_of[k]] + (find_off if fmt == 'find' else 0.0)
            y = int(rng.random() < g + (1 - g) / (1 + math.exp(-eta)))
            rows.append({'p': f'P{p + 1}', 's': 'made-up', 'u': f'u{u}', 'fmt': fmt, 'g': g, 'y': y, 'sp': '', 'lin': {},
                         'tags': {}, 'np': i, 'nu': seen.get(u, 0), 'ph': [f'ph{k}']})
            seen[u] = seen.get(u, 0) + 1
    # a photo without a known observer takes nothing from the level
    del ids['ph0']
    return L.with_observers(rows, ids)


def subject(rows):
    """The subject's record as params.json holds it, the units on (its levels are not fitted here)."""
    return {'levels': [{'id': 'unit', 'family': 'units', 'on': True}], 'selection': {}}


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 7
    out = {}
    for name, sd_obs, find_off in (('planted', 1.0, -1.5), ('null', 0.0, 0.0)):
        rows = world(np.random.default_rng(seed), sd_obs, find_off)
        P = subject(rows)
        R = L.run_inert('made-up', rows, P)
        B = L.inert_of(R, LOG)
        lv = {t['id']: t for t in B['levels']}
        pick = lambda t: {k: t.get(k) for k in ('on', 'why', 'tau', 'nodes_seen', 'answers', 'test')}  # noqa: E731
        out[name] = {'find': pick(lv[L.FIND]), 'observer': pick(lv[L.OBSERVER]), 'find_node': B['find'], 'answers': B['answers'],
                     'check': L.check_inert('made-up', B, P, LOG),
                     'nodes': sorted(lv[L.OBSERVER].get('nodes') or {})}
        # the rule applied again to a changed record: the observer's gains turned around, a login among the nodes
        C = copy.deepcopy(B)
        for st in C['selection']['photos']:
            for e in st['tested']:
                if e[0] == L.OBSERVER and e[2]:
                    e[2] = [-abs(x) - 1e-4 for x in e[2]] if e[3] else [abs(x) + 0.05 for x in e[2]]
        out[name]['check_flipped'] = L.check_inert('made-up', C, P, LOG)
        D = copy.deepcopy(B)
        D['base'] = []
        out[name]['check_base'] = L.check_inert('made-up', D, P, LOG)
    print(json.dumps(out))


if __name__ == '__main__':
    main()
