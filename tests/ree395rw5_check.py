"""The estimator's own checks of tools/studies/ree395/rewrite-pr5/levelfit.py, on simulated answers with made-up
players (rule D2), for tests/ree395rw5.test.js: the fit recovers known spreads (a spread of 0 included, which stays
off), the acceptance test switches a real level on and rejects a pure-noise one. Prints one JSON object.

    python3 tests/ree395rw5_check.py [seed]
"""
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

TRUTH = {'unit': 1.0, 'species': 1.0, 'player': 0.5, 'pu': 0.3}
PLAYERS, ANSWERS, UNITS, SPECIES = 8, 200, 10, 2


def world(rng):
    """Made-up answers: 10 units of 2 species each in 5 families, and a grouping drawn at random (lin:Noise) that
    carries nothing. The answers follow the model with TRUTH's spreads; the family and the noise level have spread 0."""
    b_u = rng.normal(0, TRUTH['unit'], UNITS)
    b_s = rng.normal(0, TRUTH['species'], (UNITS, SPECIES))
    noise = rng.integers(0, 4, (UNITS, SPECIES))
    rows = []
    for p in range(PLAYERS):
        a = rng.normal(0, TRUTH['player'])
        d = rng.normal(0, TRUTH['pu'], UNITS)
        seen = {}
        for i in range(ANSWERS):
            u, s = int(rng.integers(UNITS)), int(rng.integers(SPECIES))
            k = 4 if rng.random() < 0.7 else 2
            eta = 1.0 + a + d[u] - b_u[u] - b_s[u, s]
            g = 1 / k
            y = int(rng.random() < g + (1 - g) / (1 + math.exp(-eta)))
            rows.append({'p': f'P{p + 1}', 's': 'made-up', 'u': f'u{u}', 'fmt': 'k4' if k == 4 else 'again', 'g': 1 / k, 'y': y,
                         'sp': f'u{u} s{s}', 'lin': {'Family': f'l:{u % 5}', 'Noise': f'l:n{noise[u, s]}'}, 'tags': {},
                         'np': i, 'nu': seen.get(u, 0)})
            seen[u] = seen.get(u, 0) + 1
    return rows


def main():
    rng = np.random.default_rng(int(sys.argv[1]) if len(sys.argv) > 1 else 11)
    S = L.Study(world(rng))
    base = list(L.NUISANCE)
    unit = L.family([S.test_level(base, 'unit')])[0]
    base.append('unit')
    species = L.family([S.test_level(base, 'species')])[0]
    base.append('species')
    lineage = L.family([S.test_level(base, 'lin:Family'), S.test_level(base, 'lin:Noise')])
    # a level with the units' own partition, and one with a single node: nothing to estimate
    for r in S.rows:
        r['lin']['Same'] = 'l:s' + r['u']
        r['lin']['One'] = 'l:one'
    skips = [S.test_level(base, 'lin:Same')['why'], S.test_level(base, 'lin:One')['why']]
    pick = lambda t: {k: t.get(k) for k in ('tau', 'ci95', 'on', 'why', 'gain', 'p', 'p_holm', 'better', 'worse')}  # noqa: E731
    M = S.fit_full(base)
    var = L.variances(M['D'], M, 'species')
    print(json.dumps({
        'truth': TRUTH,
        'unit': pick(unit),
        'species': pick(species),
        'family': pick(lineage[0]),
        'noise': pick(lineage[1]),
        'skips': skips,
        'var_ok': all(0 < v <= M['sd']['species'] ** 2 + 1e-9 for v in var.values()),
        'sign': [L.sign_flip([1.0] * 5), L.sign_flip([1.0, -1.0, 1.0, -1.0]), L.sign_flip([0.2] * 20)],
        'holm': L.holm([0.01, 0.04, 0.03]),
        'decide': [L.decide(0.5, 6, 0.01, 0.02), L.decide(0.001, 6, 0.01, 0.02), L.decide(0.5, 4, 0.01, 0.02),
                   L.decide(0.5, 6, 0.2, 0.02), L.decide(0.5, 6, 0.01, -0.02)],
    }))


if __name__ == '__main__':
    main()
