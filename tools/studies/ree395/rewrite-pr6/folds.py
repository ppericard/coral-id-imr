#!/usr/bin/env python3
"""REE-395 rewrite, PR 6: the pooled side the state starts from, with each test player left out in turn.

    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json>

Read-only and offline (tools/studies/ree395/rewrite-pr6/README.md). It fits PR 5's model (rewrite-pr5/levelfit.py: the
same design, the same estimator, the levels params.json switched on) on the rows PR 5's fit reads, once on every player
and once without each player who has enough answers, so the replay predicts a player from the others' answers only.
Both files stay outside the repository (rule D2): a fold is an aggregate, but of a private extract.

Three fits per subject, for the replay to judge between (replay.js):
  pure   without the two practice slopes: the state's own update is all that follows a player's learning;
  prac   PR 5's fit as it is (params.json), its two practice slopes exported;
  mem    prac with one more pooled level, the device's history with the photos shown (never shown, shown and never
         right, right once, right twice or more: core.js memBucket, the most familiar photo of the question).

A fold: {c: the root, prac: [slope on log(1 + earlier answers in the subject), the same on the unit] or absent,
sd: {level: spread}, nodes: {level: {node: [effect, variance]}}}; the formats are a pooled level like the others (PR 5
fitted their spread and kept no node).
"""
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
VARIANTS = ('pure', 'prac', 'mem')


def levelfit():
    spec = importlib.util.spec_from_file_location('levelfit', os.path.join(HERE, '..', 'rewrite-pr5', 'levelfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def levels_on(params, subject):
    """The pooled levels PR 5 switched on for a subject, in its order."""
    return [t['id'] for t in params['subjects'].get(subject, {}).get('levels', []) if t.get('on')]


def setup(L, variant):
    """PR 5's module set for a variant: its fixed parts, and the memory level among its factors."""
    base = L.base_factor
    L.factor = lambda name: (1.0, lambda r: [str(r['mem'])]) if name == 'mem' else base(name)
    if variant == 'pure':
        L.FIXED, L.fixed_vals = ('c',), lambda r: (1.0,)
    else:
        L.FIXED, L.fixed_vals = L.base_fixed, L.base_fixed_vals


def fold_of(L, rows, facs, start=None):
    D = L.build(rows, facs)
    M = L.fit_sd(L.q316(), D, None, start)
    nodes = {}
    for name in facs:
        if name in ('player', 'pu'):
            continue
        var = L.variances(D, M, name)
        nodes[name] = {k: [round(M['effects'][name][k], 4), round(var[k], 4)] for k in sorted(var)}
    out = {'c': round(M['fixed'][0], 4), 'sd': {k: round(v, 4) for k, v in M['sd'].items()}, 'nodes': nodes}
    if len(L.FIXED) == 3:
        out['prac'] = [round(M['fixed'][1], 4), round(M['fixed'][2], 4)]
    return out, M['psi']


def main(argv):
    if len(argv) != 2:
        print(__doc__)
        return 2
    src, out = argv
    L = levelfit()
    if not L.outside_repo(src) or not L.outside_repo(out):
        print('the export and the folds stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/rewrite-pr6/folds.py')
    L.base_factor, L.base_fixed, L.base_fixed_vals = L.factor, L.FIXED, L.fixed_vals
    rows = [r for r in json.load(open(src))['rows'] if r.get('fit')]
    params = json.load(open(L.PARAMS))
    res = {}
    for s in sorted({r['s'] for r in rows}):
        mine = [r for r in rows if r['s'] == s]
        n = {}
        for r in mine:
            n[r['p']] = n.get(r['p'], 0) + 1
        test = [p for p in n if n[p] >= L.RULE['min_answers']]
        res[s] = {'levels': levels_on(params, s), 'answers': len(mine), 'players': len(n), 'test': test, 'variants': {}}
        for v in VARIANTS:
            setup(L, v)
            facs = list(L.NUISANCE) + levels_on(params, s) + (['mem'] if v == 'mem' else [])
            full, psi = fold_of(L, mine, facs)
            V = res[s]['variants'][v] = {'full': full, 'folds': {}}
            print(s, v, 'answers', len(mine), 'players', len(n), 'test', len(test), 'c', full['c'], full.get('prac'), full['sd'], flush=True)
            if len(test) < L.RULE['min_players']:
                continue  # the measure cannot tell: no player is left out
            for t in test:
                V['folds'][t], _ = fold_of(L, [r for r in mine if r['p'] != t], facs, psi)
    with open(out, 'w') as f:
        json.dump({'v': 1, 'subjects': res}, f)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
