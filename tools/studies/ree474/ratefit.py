#!/usr/bin/env python3
"""REE-474: the pooled side of the three arms, with each test player left out of every subject.

    python3 tools/studies/ree474/ratefit.py <export-refit.json> <fits.json> [--jobs n]

Offline, read-only (docs/reviews/2026-12-22-learning-rate-test.md sections 4 and 9). The rows are ../ree395/refit/prep.js's
export, and both files stay outside the repository (rule D2). The estimator is Q316's through
../ree395/rewrite-pr5/levelfit.py, on the live build's parts: the root, the unit, the format, the levels params.json has on,
the part per photo, and the fish's descriptor prior. The arms:
  control  no rate;
  shared   each player's own rate within a subject, one mean and one spread for the subjects (one joint fit);
  subject  the same, with a mean and a spread per subject (the subjects then share nothing: one fit each).
A rate is a player's slope on the log of 1 + their earlier answers on the unit (levelfit.py slope:nu). Written per player
left out, arm and subject: {c, sd, nodes} as ../ree395/rewrite-pr6/folds.py writes a fold, rate: [mean, spread], and the
players the fit read; and each answer's class (compare.py histories: first, fresh, repeat, unknown).
"""
import json
import math
import multiprocessing
import os
from pathlib import Path
import sys
import time

os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
os.environ.setdefault('OMP_NUM_THREADS', '1')
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import compare  # noqa: E402

L = compare.L
SUBJECTS = ('coral', 'fish')
EXTRA = {'coral': ['photo'], 'fish': ['photo', 'desc']}
ARMS = ('control', 'shared', 'subject')
RATE = 'slope:nu'
CTX = {}


def parts(s):
    params = json.loads(Path(L.PARAMS).read_text())['subjects'][s]
    return [*L.NUISANCE, *(t['id'] for t in params['levels'] if t['on']), *EXTRA[s]]


def fit(rows, subs, arm, clock=None, start=None):
    """The subjects' own parts side by side; the rate's mean and spread one for all (shared) or one each (subject)."""
    names = [s + '/' + f for s in subs for f in parts(s)]
    slope = [] if arm == 'control' else [RATE] if arm == 'shared' else [s + '/' + RATE for s in subs]
    old = L.FIXED, L.fixed_vals, L.factor, L.weight, L.regression
    base, weigh, regress = old[2], old[3], old[4]

    def factor(name):
        if name == RATE:
            return 1., lambda r: [r['s'] + '/' + r['p']]
        s, f = name.split('/', 1)
        sign, keys = base(f)
        return sign, lambda r: keys(r) if r['s'] == s else []

    def regression(name):
        s, _, f = name.rpartition('/')
        got = regress(f)
        return got and (got[0], lambda r: got[1](r) if r['s'] == s else {})

    def fixed(r):
        here = [float(r['s'] == s) for s in subs]
        g = math.log1p(r['nu'])
        return here + [g if x is RATE else g * h for x, h in zip(slope, [1.] if arm == 'shared' else here)]

    L.FIXED, L.fixed_vals = tuple(subs) + tuple('mean ' + x for x in slope), fixed
    L.factor, L.weight, L.regression = factor, lambda n: weigh(n.rpartition('/')[2]), regression
    try:
        D = L.build(rows, names + slope)
        M = L.fit_sd(compare.q316(), D, clock, start)
        var = {n: L.variances(D, M, n) for n in names if n.rpartition('/')[2] not in ('player', 'pu')}
    finally:
        L.FIXED, L.fixed_vals, L.factor, L.weight, L.regression = old
    out, coef = {}, dict(zip(tuple(subs) + tuple('mean ' + x for x in slope), M['fixed']))
    for s in subs:
        own = RATE if arm == 'shared' else s + '/' + RATE
        eff = {n.split('/', 1)[1]: {k: [round(M['effects'][n][k], 4), round(v, 4)] for k, v in sorted(var[n].items())}
               for n in names if n in var and n.startswith(s + '/') and n in M['effects']}
        out[s] = {'c': round(coef[s], 4), 'sd': {n.split('/', 1)[1]: round(M['sd'][n], 4) for n in names if n.startswith(s + '/') and n in M['sd']},
                  'nodes': eff, 'players': sorted({r['p'] for r in rows if r['s'] in (subs if arm == 'shared' else [s])}),
                  'rate': None if arm == 'control' else [round(coef['mean ' + own], 5), round(M['sd'].get(own, 0.), 5)]}
    return out, M['psi']


JOBS = [('control', ['coral']), ('control', ['fish']), ('subject', ['coral']), ('subject', ['fish']), ('shared', list(SUBJECTS))]


def task(t):
    """One fit without a player (None: with everyone, for the search's start)."""
    person, i, start = t
    arm, subs = JOBS[i]
    rows = [r for r in CTX['rows'] if r['s'] in subs and r['p'] != person]
    clock = compare.q316().Clock(CTX['end'])
    try:
        clock.check()
        return (person, i, *fit(rows, subs, arm, clock, start))
    except compare.q316().Deadline:
        return person, i, None, None


def run(rows, jobs):
    rows = [r for r in rows if r.get('fit') and r['s'] in SUBJECTS]
    count = {}
    for r in rows:
        count[r['s'], r['p']] = count.get((r['s'], r['p']), 0) + 1
    test = {s: sorted(p for (x, p), n in count.items() if x == s and n >= L.RULE['min_answers']) for s in SUBJECTS}
    people = sorted({p for s in SUBJECTS for p in test[s]}, key=lambda p: -sum(count.get((s, p), 0) for s in SUBJECTS))
    CTX.update(rows=rows, end=compare.q316().Clock().end)
    t0 = time.monotonic()
    fits = {p: {a: {} for a in ARMS} for p in people}
    with multiprocessing.get_context('fork').Pool(jobs) as pool:
        full = pool.map(task, [(None, i, None) for i in range(len(JOBS))], chunksize=1)
        print('every player:', round(time.monotonic() - t0), 's', flush=True)
        if any(x[2] is None for x in full):
            return None
        psi = {i: s for _, i, _, s in full}
        # the joint fits first: they are the longest
        todo = [(p, i, psi[i]) for i in (4, 2, 3, 1, 0) for p in people]
        for n, (p, i, out, _) in enumerate(pool.imap_unordered(task, todo, chunksize=1), 1):
            if out is None:
                return None
            fits[p][JOBS[i][0]].update(out)
            if n % 15 == 0:
                print(n, 'of', len(todo), 'fits,', round(time.monotonic() - t0), 's', flush=True)
    everyone = {a: {} for a in ARMS}
    for _, i, out, _ in full:
        everyone[JOBS[i][0]].update({s: {'rate': o['rate'], 'c': o['c'], 'sd': o['sd']} for s, o in out.items()})
    return {'v': 1, 'test': test, 'people': people, 'fits': fits, 'full': everyone,
            'answers': {s: sum(n for (x, _), n in count.items() if x == s) for s in SUBJECTS},
            'players': {s: sum(1 for x, _ in count if x == s) for s in SUBJECTS}}


def main(argv):
    pos = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] != '--jobs')]
    jobs = int(argv[argv.index('--jobs') + 1]) if '--jobs' in argv else 1
    if len(pos) != 2 or not all(L.outside_repo(os.path.realpath(p)) for p in pos):
        print('ratefit.py <private export-refit.json> <private fits.json> [--jobs n], both outside the repository')
        return 2
    sys.path.insert(0, str(HERE.parents[1]))
    import slot
    slot.guard('tools/studies/ree474/ratefit.py')
    rows = json.loads(Path(pos[0]).read_text())['rows']
    out = run(rows, jobs)
    if out is None:
        print('Stopped at the clock.', L.CANNOT_TELL)
        return 1
    out['kinds'] = {r['r']: [r['kind'], r['nu']] for by in compare.histories([r for r in rows if r['s'] in SUBJECTS]).values() for seq in by.values() for r in seq}
    Path(pos[1]).write_text(json.dumps(out))
    print(json.dumps({'answers': out['answers'], 'players': out['players'], 'test': {s: len(v) for s, v in out['test'].items()}, 'people': len(out['people'])}))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
