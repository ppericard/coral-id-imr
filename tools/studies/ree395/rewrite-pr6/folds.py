#!/usr/bin/env python3
"""REE-395 rewrite, PR 6: the pooled side the state starts from, with each test player left out in turn.

    python3 tools/studies/ree395/rewrite-pr6/folds.py <export.json> <folds.json> [--variants a,b] [--subject <id>]
                                                       [--jobs n] [--cross]

Read-only and offline (tools/studies/ree395/rewrite-pr6/README.md). It fits PR 5's model (rewrite-pr5/levelfit.py: the
same design, the same estimator, the levels params.json switched on) on the rows PR 5's fit reads, once on every player
and once without each player who has enough answers, so the replay predicts a player from the others' answers only.
Both files stay outside the repository (rule D2): a fold is an aggregate, but of a private extract.

Three fits per subject by default, for the replay to judge between (replay.js):
  pure   without the two practice slopes: the state's own update is all that follows a player's learning;
  prac   PR 5's fit as it is (params.json), its two practice slopes exported;
  mem    prac with one more pooled level, the device's history with the photos shown (never shown, shown and never
         right, right once, right twice or more: core.js memBucket, the most familiar photo of the question).
Three more, asked for by name (--variants; the refit of REE-478, ../refit/README.md), each pure with the levels of the
photo part beside (rows of ../refit/prep.js, which carry st and z):
  photo   the part per photo shown (levelfit.py's photo level, step 3's);
  desc    the descriptor prior alone (levelfit.py's regression part desc, REE-494): its nodes are the columns' weights;
  photod  both.
A variant named with a subject (--variants pure,photo,fish:desc) is fitted for that subject only. --subject: one
subject only. --jobs: that many fits at once (the folds of a variant are independent). --cross: each subject is also
fitted without each test player of another subject who has answers in it (its "also" list: no test player of that
subject, a fold all the same), so a number shared by the subjects is estimated for a player from fits that never saw
them.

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
# The levels a variant adds to the levels on, and the variants fitted without the practice slopes.
EXTRA = {'mem': ['mem'], 'photo': ['photo'], 'desc': ['desc'], 'photod': ['photo', 'desc']}
NO_PRACTICE = ('pure', 'photo', 'desc', 'photod')
KNOWN = VARIANTS + ('photo', 'desc', 'photod')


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
    if variant in NO_PRACTICE:
        L.FIXED, L.fixed_vals = ('c',), lambda r: (1.0,)
    else:
        L.FIXED, L.fixed_vals = L.base_fixed, L.base_fixed_vals


def facs_of(L, params, subject, variant):
    return list(L.NUISANCE) + levels_on(params, subject) + EXTRA.get(variant, [])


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


def also_of(test, counts):
    """--cross: per subject, the players it is also fitted without: each test player of another subject who has answers
    in it and is no test player of it, so that nothing estimated for that player, in any subject, has seen their
    answers. test: {subject: its test players}; counts: {subject: {player: answers the fit reads}}."""
    union = {p for s in test for p in test[s]}
    return {s: sorted(p for p in union if p not in test[s] and counts[s].get(p, 0) > 0) for s in test}


# One fit of the pool (--jobs): a variant of a subject without a player (None: every player). The module and the rows
# are the parent's, read through the fork.
_CTX = {}


def _fit(task):
    s, v, t, psi = task
    L, params = _CTX['L'], _CTX['params']
    setup(L, v)
    mine = _CTX['rows'][s]
    return s, v, t, fold_of(L, mine if t is None else [r for r in mine if r['p'] != t], facs_of(L, params, s, v), psi)


def main(argv):
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None  # noqa: E731
    pos = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] not in ('--variants', '--subject', '--jobs'))]
    if '--cross' in argv and opt('--subject'):
        print('--cross reads every subject: not with --subject')
        return 2
    if len(pos) != 2:
        print(__doc__)
        return 2
    src, out = pos
    # a variant named with a subject (fish:desc) is fitted for that subject only
    asked = [tuple(v.split(':')) if ':' in v else (None, v) for v in opt('--variants').split(',')] if opt('--variants') else [(None, v) for v in VARIANTS]
    if any(v not in KNOWN for _, v in asked):
        print('--variants: among ' + ', '.join(KNOWN))
        return 2
    jobs = max(1, int(opt('--jobs') or 1))
    L = levelfit()
    if not L.outside_repo(src) or not L.outside_repo(out):
        print('the export and the folds stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/rewrite-pr6/folds.py')
    L.base_factor, L.base_fixed, L.base_fixed_vals = L.factor, L.FIXED, L.fixed_vals
    rows = [r for r in json.load(open(src))['rows'] if r.get('fit') and (not opt('--subject') or r['s'] == opt('--subject'))]
    params = json.load(open(L.PARAMS))
    by = {s: [r for r in rows if r['s'] == s] for s in sorted({r['s'] for r in rows})}
    _CTX.update(L=L, params=params, rows=by)
    res, tasks = {}, []
    for s, mine in by.items():
        n = {}
        for r in mine:
            n[r['p']] = n.get(r['p'], 0) + 1
        test = [p for p in n if n[p] >= L.RULE['min_answers']]
        res[s] = {'levels': levels_on(params, s), 'answers': len(mine), 'players': len(n), 'test': test, 'variants': {}, 'n': n}
        for only, v in asked:
            if only in (None, s):
                tasks.append((s, v, None, None))
    also = also_of({s: res[s]['test'] for s in res}, {s: res[s].pop('n') for s in res}) if '--cross' in argv else {}
    for s in res:
        res[s]['also'] = also.get(s, [])

    def run(todo):
        if jobs > 1 and len(todo) > 1:
            import multiprocessing

            with multiprocessing.get_context('fork').Pool(jobs) as pool:
                return pool.map(_fit, todo, chunksize=1)
        return [_fit(t) for t in todo]

    folds = []
    for s, v, _, (full, psi) in run(tasks):
        R = res[s]
        R['variants'][v] = {'full': full, 'folds': {}}
        print(s, v, 'answers', R['answers'], 'players', R['players'], 'test', len(R['test']), 'c', full['c'], full.get('prac'), full['sd'], flush=True)
        if len(R['test']) >= L.RULE['min_players']:  # under it the measure cannot tell: no player is left out
            folds += [(s, v, t, psi) for t in R['test'] + R['also']]
    for s, v, t, (fold, _) in run(folds):
        res[s]['variants'][v]['folds'][t] = fold
    # each variant's folds in the test players' order, whatever order the pool returned them in
    for s in res:
        for v in res[s]['variants']:
            F = res[s]['variants'][v]['folds']
            res[s]['variants'][v]['folds'] = {t: F[t] for t in res[s]['test'] + res[s]['also'] if t in F}
    with open(out, 'w') as f:
        json.dump({'v': 1, 'subjects': res}, f)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
