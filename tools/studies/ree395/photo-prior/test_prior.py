"""The descriptor prior of the offline fit (tools/studies/ree395/photo-prior/priorfit.py) on simulated answers with
made-up players and photos (rules D1, D2), for priorfit.test.js. Three worlds: descriptors that carry difficulty and
photos met about once (the prior alone passes, the photo's own part cannot); descriptors and a part per photo on
photos met often (both pass: the photo part with its prior); nothing planted (nothing passes). The record passes
priorfit.py's check, and a changed copy fails it. Prints one JSON object ({"skip": true} without numpy and scipy).

    python3 tools/studies/ree395/photo-prior/test_prior.py [seed]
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

DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('priorfit', os.path.join(DIR, 'priorfit.py'))
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
L, F = P.L, P.F

PLAYERS, ANSWERS, UNITS = 8, 220, 10
LOG = {'tab': 'Answers', 'first_row': 2, 'last_row': 1 + PLAYERS * ANSWERS}


def world(rng, w_ease, w_pose, sd_photo, photos):
    """Made-up answers on 10 units. Each photo has a judged ease 1 to 5 and a pose (reference or oblique); its
    difficulty is its unit's, plus w_ease a point of ease under its unit's mean, plus w_pose when oblique, plus its
    own part of spread sd_photo. The rows carry the descriptors centred on the unit's photos, as prep.js writes them;
    one photo in ten has no descriptor."""
    b_u = rng.normal(0, 1.0, UNITS)
    unit_of = rng.integers(0, UNITS, photos)
    ease = rng.integers(1, 6, photos)
    obl = rng.integers(0, 2, photos)
    known = rng.random(photos) > 0.1
    b_x = rng.normal(0, sd_photo, photos) if sd_photo else np.zeros(photos)
    z = {}
    for u in range(UNITS):
        ix = [i for i in range(photos) if unit_of[i] == u and known[i]]
        me, mo = np.mean(-ease[ix]), np.mean(obl[ix])
        for i in ix:
            z[i] = {'ease': float(-ease[i] - me), 'pose=o': float(obl[i] - mo), 'pose=p': float((1 - obl[i]) - (1 - mo))}
    rows = []
    for p in range(PLAYERS):
        a = rng.normal(0, 0.5)
        seen = {}
        for i in range(ANSWERS):
            x = int(rng.integers(photos))
            u = int(unit_of[x])
            g = 0.25
            zx = z.get(x, {})
            eta = 1.0 + a - b_u[u] - w_ease * zx.get('ease', 0.0) - w_pose * zx.get('pose=o', 0.0) - b_x[x]
            y = int(rng.random() < g + (1 - g) / (1 + math.exp(-eta)))
            rows.append({'p': f'P{p + 1}', 's': 'made-up', 'u': f'u{u}', 'fmt': 'k4', 'g': g, 'y': y, 'sp': '', 'lin': {}, 'tags': {},
                         'np': i, 'nu': seen.get(u, 0), 'ph': [f'ph{x}'], 'st': f'ph{x}', 'z': zx, 'zn': 1 if zx else 0,
                         **({'e': int(ease[x])} if zx else {})})
            seen[u] = seen.get(u, 0) + 1
    return rows


def params(tmp):
    """A made-up checkout for check(): the levels on (the units), and no game file."""
    path = os.path.join(tmp, 'params.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'v': 2, 'log': LOG, 'rule': L.RULE,
                   'subjects': {'made-up': {'head': {}, 'levels': [{'id': 'unit', 'family': 'units', 'on': True}], 'names': {}}}}, f)
    return path


def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 11
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        par = params(tmp)
        path = os.path.join(tmp, 'prior.json')

        def checked(B):
            F.write(path, {'v': P.FORMAT, 'levels_log': LOG, 'rule': L.RULE, 'subjects': {'made-up': B}})
            return P.check(path, tmp, par)

        for name, w_ease, w_pose, sd_photo, photos in (('prior', 0.6, 0.8, 0.0, 1500), ('both', 0.6, 0.8, 1.2, 60), ('null', 0.0, 0.0, 0.0, 1500)):
            rows = world(np.random.default_rng(seed), w_ease, w_pose, sd_photo, photos)
            B = P.block_of({'log': LOG, **P.run_subject('made-up', rows, ['unit'])})
            lv = {t['id']: t for t in B['levels']}
            out[name] = {
                'levels': {k: {x: t.get(x) for x in ('family', 'on', 'why', 'tau', 'test', 'weights', 'weights_joint', 'hard', 'ease', 'volume')}
                           for k, t in lv.items()},
                'steps': [st['on'] for st in B['selection'][P.FAMILY]],
                'nodes': {k: (t.get('nodes_summary') or {}).get('nodes', 0) for k, t in lv.items()},
                'both': B['both'],
                'described': B['described'],
                'check': checked(B),
            }
            C = copy.deepcopy(B)
            for st in C['selection'][P.FAMILY]:
                for e in st['tested']:
                    if e[2]:
                        e[2] = [-abs(x) - 1e-4 for x in e[2]] if e[3] else [abs(x) + 0.05 for x in e[2]]
            out[name]['check_flipped'] = checked(C)
            C = copy.deepcopy(B)
            C['base'] = []
            out[name]['check_base'] = checked(C)
            C = copy.deepcopy(B)
            C['tested_players'], C['verdict'] = 3, L.CANNOT_TELL
            out[name]['check_gate'] = checked(C)
    print(json.dumps(out))


if __name__ == '__main__':
    main()
