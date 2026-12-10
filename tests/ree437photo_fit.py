"""The photo part of the offline fit (tools/studies/ree395/photo-part/photofit.py) on simulated answers with made-up
players, specimens and photos (rules D1, D2), for tests/ree437photofit.test.js: a specimen spread planted in the answers
switches the specimen on through the fit's acceptance test and leaves the photo off on top of it; a spread planted on
each photo shown (a set of two a node of its own) switches the photo on; with nothing planted nothing switches on; the
record passes photofit.py's check, and a changed copy fails it. Prints one JSON object ({"skip": true} without numpy
and scipy).

    python3 tests/ree437photo_fit.py [seed]
"""
import copy
import importlib.util
import json
import math
import os
import sys
import tempfile

try:
    import numpy as np
    import scipy  # noqa: F401
except ImportError:
    print(json.dumps({'skip': True}))
    sys.exit(0)

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'studies', 'ree395', 'photo-part')
spec = importlib.util.spec_from_file_location('photofit', os.path.join(DIR, 'photofit.py'))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
L = F.L

PLAYERS, ANSWERS, UNITS, SPECIMENS = 8, 220, 10, 60
LOG = {'tab': 'Answers', 'first_row': 2, 'last_row': 1 + PLAYERS * ANSWERS}


def world(rng, sd_obs, sd_photo):
    """Made-up answers on 10 units in 3 hand-made groups; 60 specimens of two photos each. A question shows one photo
    (4 in 5) or both (1 in 5: the set, a node of its own). The specimen's part has spread sd_obs, each thing shown (a
    photo alone, a set) its own part of spread sd_photo."""
    b_u = rng.normal(0, 1.0, UNITS)
    unit_of = rng.integers(0, UNITS, SPECIMENS)
    b_o = rng.normal(0, sd_obs, SPECIMENS) if sd_obs else np.zeros(SPECIMENS)
    b_x = rng.normal(0, sd_photo, (SPECIMENS, 3)) if sd_photo else np.zeros((SPECIMENS, 3))
    rows = []
    for p in range(PLAYERS):
        a = rng.normal(0, 0.5)
        seen = {}
        for i in range(ANSWERS):
            o = int(rng.integers(SPECIMENS))
            u = int(unit_of[o])
            v = int(rng.integers(5))
            shown, x = ([f'ph{o}a', f'ph{o}b'], 2) if v == 0 else ([f'ph{o}a'], 0) if v < 3 else ([f'ph{o}b'], 1)
            g = 0.25
            eta = 1.0 + a - b_u[u] - b_o[o] - b_x[o][x]
            y = int(rng.random() < g + (1 - g) / (1 + math.exp(-eta)))
            rows.append({'p': f'P{p + 1}', 's': 'made-up', 'u': f'u{u}', 'fmt': 'k4', 'g': g, 'y': y, 'sp': '', 'lin': {}, 'tags': {},
                         'np': i, 'nu': seen.get(u, 0), 'ph': shown, 'o': f'i{o}', 'st': ' '.join(shown), 'key': {'group': f'k:{u % 3 + 1}'}})
            seen[u] = seen.get(u, 0) + 1
    return rows


def repo(tmp):
    """A made-up checkout for check(): the subject's Key view, the levels on (the units), and no game file."""
    os.makedirs(os.path.join(tmp, 'data'))
    nodes = [{'id': f'k:{k}', 'name': f'{k} · Group', 'rank': 'group'} for k in (1, 2, 3)]
    with open(os.path.join(tmp, 'data', 'made-up-tree.json'), 'w', encoding='utf-8') as f:
        json.dump({'v': 1, 'views': {'key': {'nodes': nodes}}}, f)
    params = os.path.join(tmp, 'params.json')
    with open(params, 'w', encoding='utf-8') as f:
        json.dump({'v': 2, 'log': LOG, 'rule': L.RULE,
                   'subjects': {'made-up': {'head': {}, 'levels': [{'id': 'unit', 'family': 'units', 'on': True}], 'names': {}}}}, f)
    return params


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 11
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        params = repo(tmp)
        path = os.path.join(tmp, 'parts.json')

        def checked(B):
            F.write(path, {'v': F.FORMAT, 'levels_log': LOG, 'rule': L.RULE, 'subjects': {'made-up': B}})
            return F.check(path, tmp, params)

        for name, sd_obs, sd_photo in (('specimen', 1.2, 0.0), ('photo', 0.0, 1.2), ('null', 0.0, 0.0)):
            rows = world(np.random.default_rng(seed), sd_obs, sd_photo)
            B = F.block_of({'log': LOG, **F.run_subject('made-up', rows, ['unit'])})
            lv = {t['id']: t for t in B['levels']}
            out[name] = {
                'levels': {k: {x: t.get(x) for x in ('family', 'on', 'why', 'tau', 'test', 'volume', 'hard')} for k, t in lv.items()},
                'steps': {fam: [st['on'] for st in steps] for fam, steps in B['selection'].items()},
                'nodes': {k: len(t.get('nodes') or {}) for k, t in lv.items()},
                'check': checked(B),
            }
            # the rule applied again to changed records: a passing level's gains turned around (or a failing one's made to
            # pass), a base that is not the levels on, a player label among the nodes, a level on under the gate
            C = copy.deepcopy(B)
            for st in C['selection']['below']:
                for e in st['tested']:
                    if e[2]:
                        e[2] = [-abs(x) - 1e-4 for x in e[2]] if e[3] else [abs(x) + 0.05 for x in e[2]]
            out[name]['check_flipped'] = checked(C)
            C = copy.deepcopy(B)
            C['base'] = []
            del C['log']  # a block that does not name its rows
            out[name]['check_base'] = checked(C)
            C = copy.deepcopy(B)
            C['tested_players'], C['verdict'] = 3, L.CANNOT_TELL
            out[name]['check_gate'] = checked(C)
            on = [t for t in C['levels'] if t.get('nodes')]
            if on:
                D = copy.deepcopy(B)
                t = next(t for t in D['levels'] if t.get('nodes'))
                t['nodes']['D3'] = [0.0, 0.01, 4]
                out[name]['check_label'] = checked(D)
    print(json.dumps(out))


if __name__ == '__main__':
    main()
