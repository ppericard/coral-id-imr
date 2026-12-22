"""Three offline REE-474 fits. See README.md for the private export.

The study A filter predicts a quiz answer from earlier answers in the same subject. Every fit excludes the
test player in **all** subjects. Time orders answers, with sheet order breaking ties. The three arms use the
same question rows, guess rule, subject-specific starting levels, formats, player and player-unit effects,
active study A levels and a fitted offset per subject for seeing any observation again.

1. Control has no explicit growth.
2. Shared fits a single mean and between-player spread across the eligible subjects. The random effect
   belongs to a player **within** a subject. Sharing the prior never transfers one player's practice.
3. Subject fits the mean and spread separately for each subject.

Growth multiplies the personal rate by log(1 + earlier attempts on the unit). A spread at or below 0.02
keeps the fitted mean alone. A subject needs five players with at least 100 eligible answers apiece.
Smaller histories can inform that subject's training fit. Only qualifying players are evaluated.
For each arm, average next-answer log loss within each player, then across players with equal weight.
The contrasts in order are shared against control, subject against control, subject against shared.
Positive favours the challenger. Apply Holm within each subject to the three one-sided player sign flips.
The leave-one-out range drops one player's contribution to the mean at a time, keeping the fits fixed.

Other readings are descriptive. The fresh subset requires a practised unit, no previously encountered
observation and a known observation for each photo. A different view of the same observation counts as a
repeat. When a photo serves as its own observation key, a first encounter remains unverified. Calibration
compares observed and forecast accuracy per answer, including by format and by control probability below
65%, 65% to under 85%, and 85% or higher. Only counts are shown for fewer than five players.

The main comparison uses the original study A filter. A sensitivity analysis adds the shared drift from
the previous refit, which used overlapping histories. Neither run validates the displayed level or replaces
the full app replay and acceptance checks in the learning term design.
"""
import json
import math
import os
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path
from statistics import mean
import sys
import time

import learnfit

L = learnfit.levelfit()
# Loading the estimator by path creates a new Deadline class. Keep the same one within each worker.
q316 = lru_cache(maxsize=1)(L.q316)
HERE = Path(__file__).resolve().parent
ARMS = ('control', 'shared', 'subject')
PAIRS = ((0, 1), (0, 2), (1, 2))
RATE = 'slope:nu'


def histories(rows):
    """Use earlier trials only, with sheet order breaking ties within a minute."""
    groups = defaultdict(list)
    for r in rows:
        groups[r['s'], r['p']].append(r)
    result = defaultdict(dict)
    for (s, p), seq in groups.items():
        seen, units, eligible = set(), Counter(), []
        for r in sorted(seq, key=lambda x: (x['row'][1], x['r'])):
            photos = set(r['row'][6].split())
            obs = set(r['ob'])
            repeated = bool(obs & seen)
            identified = bool(obs) and not obs.intersection(photos)
            before = units[r['u']]
            if r['fit']:
                kind = ('repeat' if repeated else 'fresh' if identified and before else
                        'first' if identified else 'unknown')
                eligible.append(dict(r, nu=before, met=int(repeated), kind=kind))
            seen.update(obs)
            units[r['u']] += 1
        if eligible:
            result[s][p] = eligible
    return result


def players(by):
    return [p for p, seq in by.items() if len(seq) >= L.RULE['min_answers']]


def training(data, person):
    return [r for by in data.values() for p, seq in by.items() if p != person for r in seq]


def design(subjects, levels, arm):
    """Separate all nuisance terms. Only the mean and spread of the rate can be shared."""
    base = L.factor
    slope = arm != 'control'
    shared = arm == 'shared'
    factors = {s: [*L.NUISANCE, *levels[s]] for s in subjects}
    names = [s + '/' + f for s in subjects for f in factors[s]]
    if slope:
        names.extend([RATE] if shared else [s + '/' + RATE for s in subjects])
    columns = [s + '/' + k for s in subjects for k in ('c', 'met')]
    if slope:
        columns.extend(['rate'] if shared else [s + '/rate' for s in subjects])

    def fixed(r):
        here = [float(r['s'] == s) for s in subjects]
        vals = [v for h in here for v in (h, h * r['met'])]
        if slope:
            vals += [h * math.log1p(r['nu']) for h in ([1.] if shared else here)]
        return vals

    def factor(name):
        if name == RATE:
            return 1., lambda r: [r['s'] + '/' + r['p']]
        s, f = name.split('/', 1)
        sign, keys = base(f)
        return sign, lambda r: keys(r) if r['s'] == s else []

    return factors, names, columns, fixed, factor


def fit(train, subjects, levels, arm, deadline=None):
    factors, names, cols, fixed, factor = design(subjects, levels, arm)
    old = L.FIXED, L.fixed_vals, L.factor, L.weight
    L.FIXED, L.fixed_vals, L.factor = cols, fixed, factor
    L.weight = lambda name: old[3](name.split('/')[-1])
    try:
        estimator = q316()
        clock = estimator.Clock(deadline)
        clock.check()
        model = L.fit_sd(estimator, L.build(train, names), clock)
    finally:
        L.FIXED, L.fixed_vals, L.factor, L.weight = old
    out = {}
    coefs = dict(zip(cols, model['fixed']))
    for s in subjects:
        prefix = s + '/'
        sd = {k[len(prefix):]: v for k, v in model['sd'].items() if k.startswith(prefix)}
        effects = {k[len(prefix):]: v for k, v in model['effects'].items() if k.startswith(prefix)}
        rate = coefs.get('rate' if arm == 'shared' else prefix + 'rate', 0.)
        spread = model['sd'].get(RATE if arm == 'shared' else prefix + RATE, 0.)
        sd[RATE] = spread if spread > L.RULE['sd_floor'] else 0.
        out[s] = dict(sd=sd, effects=effects, factors=factors[s], c=coefs[prefix + 'c'],
                      met=coefs[prefix + 'met'], rate=rate, spread=spread, growth=arm != 'control')
    return out


def predict(m, seq, q):
    """Study A's filter, with memory of earlier encounters as a common nuisance covariate."""
    slope = learnfit.set_variant(L, 'grow_u' if m['growth'] else 'base')
    params = dict(m, fixed=[m['c'], m['rate']] if slope else [m['c']])
    fs = m['factors'] + slope
    eta = [L.pooled_eta(r, params, fs) + m['met'] * r['met'] for r in seq]
    return L.predict(seq, params, fs, dict(eta=eta, q=q))


def contrasts(losses):
    diffs = [[a[i] - a[j] for a in losses] for i, j in PAIRS]
    ps = [L.sign_flip(d) for d in diffs]
    adjusted = [0.] * len(ps)
    last = 0.
    for k, i in enumerate(sorted(range(len(ps)), key=ps.__getitem__)):
        last = adjusted[i] = min(1., max(last, (len(ps) - k) * ps[i]))
    return [dict(gain=mean(d), better=sum(v > 0 for v in d), raw=p, holm=adj,
                 omit_one=[(sum(d) - f(d)) / (len(d) - 1) for f in (max, min)])
            for d, p, adj in zip(diffs, ps, adjusted)]


def summary(streams, take, primary=False):
    losses, y, probs = [], [], [[], [], []]
    for stream in streams:
        rows = [r for r in stream if take(r)]
        if not rows:
            continue
        y.extend(r['y'] for r in rows)
        loss = []
        for j in range(3):
            probs[j].extend(r['pred'][j] for r in rows)
            loss.append(mean(L.logloss(r['pred'][j], r['y']) for r in rows))
        losses.append(loss)
    n = len(losses)
    ans = dict(players=n, answers=len(y))
    if n >= L.RULE['min_players']:
        ans.update(loss=list(map(mean, zip(*losses))), right=mean(y), expected=list(map(mean, probs)),
                   bins=[L.calibration(a, y)['abs_gap'] for a in probs],
                   wins=[sum(a[j] < a[i] for a in losses) for i, j in PAIRS])
        if primary:
            ans['contrasts'] = contrasts(losses)
    return ans


def report(streams, complete):
    out = {'all': summary(streams, lambda r: True, complete)}
    for k in ('first', 'fresh', 'repeat', 'unknown'):
        out[k] = summary(streams, lambda r: r['kind'] == k)
    out['fresh20'] = summary(streams, lambda r: r['kind'] == 'fresh' and r['nu'] >= 20)
    for fmt in sorted({r['fmt'] for seq in streams for r in seq}):
        out['format ' + fmt] = summary(streams, lambda r: r['fmt'] == fmt)
    for b in range(3):
        out['risk ' + str(b)] = summary(streams, lambda r: sum(r['pred'][0] >= x for x in (.65, .85)) == b)
    return out


def evaluate(data, levels, checks, person, deadline):
    # A partial player would unpair the arms. Catch the dynamic exception before it crosses processes.
    try:
        q316().Clock(deadline).check()
        return evaluate_fold(data, levels, checks, person, deadline)
    except q316().Deadline:
        return None


def evaluate_fold(data, levels, checks, person, deadline):
    active = [s for s in sorted(data) if person in players(data[s])]
    train = training(data, person)
    shared = fit(train, sorted(data), levels, 'shared', deadline)
    result = {}
    for s in active:
        # Control and subject have block diagonal likelihoods. Fit just the relevant block.
        subset = [r for r in train if r['s'] == s]
        models = [fit(subset, [s], levels, 'control', deadline)[s], shared[s],
                  fit(subset, [s], levels, 'subject', deadline)[s]]
        seq = data[s][person]
        for key, q in checks.items():
            pred = [predict(m, seq, q) for m in models]
            result[key, s] = [dict(y=r['y'], kind=r['kind'], fmt=r['fmt'], nu=r['nu'], pred=pv)
                              for r, pv in zip(seq, zip(*pred, strict=True), strict=True)]
    return result


def compare(data):
    counts = {s: dict(players=len(by), eligible=len(players(by)), answers=sum(map(len, by.values())))
              for s, by in data.items()}
    print(counts, flush=True)
    data = {s: by for s, by in data.items() if len(players(by)) >= L.RULE['min_players']}
    subjects = sorted(data)
    if len(subjects) < 2:
        raise ValueError('Need two subjects with enough histories')
    params = json.loads(Path(L.PARAMS).read_text())['subjects']
    levels = {s: [v['id'] for v in params[s]['levels'] if v['on']] for s in subjects}
    drift = json.loads((HERE.parent / 'ree395/refit/refit.json').read_text())['numbers']['shared']['q']
    checks = {'study': None, 'drift': drift}
    results = {k: defaultdict(list) for k in checks}
    tests = sorted(set().union(*(players(by) for by in data.values())))
    start = time.monotonic()
    deadline = q316().Clock().end
    finished = 0
    with ProcessPoolExecutor(max_workers=min(4, os.cpu_count() or 1)) as pool:
        jobs = [pool.submit(evaluate, data, levels, checks, p, deadline) for p in tests]
        for job in jobs:
            fold = job.result()
            if fold is None:
                continue
            finished += 1
            for (key, s), seq in fold.items():
                results[key][s].append(seq)
            print('fold', finished, '/', len(tests), 'elapsed', round(time.monotonic() - start, 1), flush=True)
    complete = finished == len(tests)
    if not complete:
        print('Stopped at the clock.', L.CANNOT_TELL, flush=True)
    return dict(counts=counts, planned=len(tests), held_out=finished, drift=drift, arms=ARMS,
                status='complete' if complete else L.CANNOT_TELL,
                results={k: {s: report(v, complete) for s, v in streams.items()} for k, streams in results.items()})


if __name__ == '__main__':
    if len(sys.argv) != 3 or not all(L.outside_repo(os.path.realpath(p)) for p in sys.argv[1:]):
        sys.exit('compare.py <private export-ob.json> <new private report.json> outside the repo')
    sys.path.insert(0, str(HERE.parents[1]))
    import slot
    slot.guard('tools/studies/ree474/compare.py')
    os.environ.update(OPENBLAS_NUM_THREADS='1', OMP_NUM_THREADS='1')
    rows = json.loads(Path(sys.argv[1]).read_text())['rows']
    record = compare(histories(rows))
    with open(sys.argv[2], 'x') as f:
        json.dump(record, f, allow_nan=False, indent=2)
