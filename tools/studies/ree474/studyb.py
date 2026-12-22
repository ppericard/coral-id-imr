#!/usr/bin/env python3
"""REE-480: study B's growth model against the no-growth recipe, by study B's own decision rule.

    python3 tools/studies/ree474/studyb.py run <rows.json> <report.json> [--subject <id>] [--out <results-b.json>]
    python3 tools/studies/ree474/studyb.py --check [results-b.json]

Read-only and offline (docs/reviews/2026-12-11-growth-test-study-b.md, whose section 1 declares the rule and how this
file implements it). rows.json is served.js's, outside the repository. One fit and one filter: the base, its estimator
and its held-out filter are ../ree395/rewrite-pr5/levelfit.py's, through learnfit.py's Run (the base fitted without
each test player, its noise search); the growth is levelfit.py predict's side.grow. Nothing is switched on anywhere.
"""
import importlib.util
import json
import math
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
RESULTS = os.path.join(HERE, 'results-b.json')
# The note's 1.1 and 1.2: study B's rule, and the grids this file searches.
RULE_B = {'min_answers': 100, 'min_players': 5, 'alpha': 0.05, 'clip': 1e-9, 'exact': 16, 'draws': 9999, 'seed': 474}
MULT = (1, 2, 4)  # on the fold's root noise and on the unit spread
BETA = (0.0, 0.02, 0.05, 0.1, 0.2, 0.4)  # bs and bu, logits; zero allowed, none negative
TIE = 1e-9
BEGINNER = {'ability': 0.005, 'answers': 1000}  # a long-playing beginner: a first logged ability of 0, 1,000 answers


def learnfit():
    spec = importlib.util.spec_from_file_location('learnfit', os.path.join(HERE, 'learnfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def mean(a):
    return sum(a) / len(a) if a else None


def loss(p, y):
    """Study B's loss of one answer: natural log, p clipped to [1e-9, 1 - 1e-9]."""
    c = RULE_B['clip']
    p = min(max(p, c), 1 - c)
    return -(math.log(p) if y else math.log(1 - p))


def sign_flip(L, d):
    """Study B's one-sided paired sign-flip p on the players' gains: every pattern up to 16 players, else 9,999 draws
    seeded 474 with the plus-one correction (levelfit.py's test, with study B's draws)."""
    keep = L.SIGN
    L.SIGN = {'exact': RULE_B['exact'], 'draws': RULE_B['draws'], 'seed': RULE_B['seed']}
    try:
        return L.sign_flip(d)
    finally:
        L.SIGN = keep


def recipes(q0):
    """Every recipe: (root noise multiplier, unit spread multiplier, bs, bu). A root noise of 0 makes its multipliers
    one recipe."""
    roots = MULT if q0 > 0 else (1,)
    return [(km, ku, bs, bu) for km in roots for ku in MULT for bs in BETA for bu in BETA]


def better(a, b):
    """Whether recipe score a = (loss, recipe) beats b: a lower loss, a tie to the smaller change (the multipliers' sum,
    then bs + bu)."""
    if a[0] < b[0] - TIE:
        return True
    if a[0] > b[0] + TIE:
        return False
    ka, kb = a[1], b[1]
    return (ka[0] + ka[1], ka[2] + ka[3]) < (kb[0] + kb[1], kb[2] + kb[3])


def side_of(M, q, k):
    """The model and the filter's side for recipe k on the fold's model M and its noise pair q."""
    km, ku, bs, bu = k
    M2 = {**M, 'sd': {**M['sd'], 'pu': M['sd'].get('pu', 0.0) * ku}}
    return M2, {'q': (q[0] * km, q[1]), 'grow': (bs, bu)}


def fold(LF, R, t):
    """One outer fold: the recipes chosen on the other players, and the test player's two arms."""
    L = R.L
    M = R.model('base', t)
    q = R.noise('base', t, 'answer')
    LF.set_variant(L, 'base')
    others = [p for p in R.players if p != t]
    eta = {p: [L.pooled_eta(r, M, M['facs']) for r in R.by[p]] for p in others + [t]}

    def score(k, players):
        M2, side = side_of(M, q, k)
        out = []
        for p in players:
            P = L.predict(R.by[p], M2, M2['facs'], {**side, 'eta': eta[p]})
            out.append(mean([loss(x, r['y']) for x, r in zip(P, R.by[p])]))
        return out

    comp = chal = None
    for k in recipes(q[0]):
        s = (mean(score(k, others)), k)
        if k[2] == 0 and k[3] == 0 and (comp is None or better(s, comp)):
            comp = s
        if chal is None or better(s, chal):
            chal = s
    lc, lg = score(comp[1], [t])[0], score(chal[1], [t])[0]
    # study B's interpretation, descriptive: the gain per answer split into first-seen and returns, early and late
    Mc, sc = side_of(M, q, comp[1])
    Mg, sg = side_of(M, q, chal[1])
    mine = R.by[t]
    pc = L.predict(mine, Mc, Mc['facs'], {**sc, 'eta': eta[t]})
    pg = L.predict(mine, Mg, Mg['facs'], {**sg, 'eta': eta[t]})
    seen, first, half = set(), [], len(mine) // 2
    for r in mine:
        first.append(r['u'] not in seen)
        seen.add(r['u'])
    g = [loss(a, r['y']) - loss(b, r['y']) for a, b, r in zip(pc, pg, mine)]
    part = lambda keep: (lambda xs: None if not xs else round(mean(xs), 5))([x for x, k in zip(g, keep) if k])
    ab = mine[0].get('ab')
    return {
        'answers': len(mine),
        'loss': [round(lc, 6), round(lg, 6)],
        'gain': lc - lg,
        'q_fold': [q[0], q[1]],
        'comparator': list(comp[1][:2]),
        'challenger': list(chal[1]),
        'split': {'first_seen': part(first), 'returns': part([not x for x in first]), 'early': part([i < half for i in range(len(mine))]),
                  'late': part([i >= half for i in range(len(mine))])},
        'beginner': isinstance(ab, (int, float)) and abs(ab) <= BEGINNER['ability'] and len(mine) >= BEGINNER['answers'],
    }


def run_subject(LF, L, rows, levels, clock, log):
    R = LF.Run(L, rows, levels, clock, log)
    test = [p for p in R.players if len(R.by[p]) >= RULE_B['min_answers']]
    out = {'answers': len(rows), 'players': len(R.players), 'tested_players': len(test), 'base': list(levels)}
    if len(test) < RULE_B['min_players']:
        out['verdict'] = 'the measure cannot tell'
        return out
    folds = []
    for t in test:
        t0 = time.time()
        f = fold(LF, R, t)
        folds.append(f)
        log(f'   fold n {f["answers"]}: loss {f["loss"]} gain {f["gain"]:+.5f} q {f["q_fold"]} comparator {f["comparator"]} challenger {f["challenger"]} '
            f'split {f["split"]} beginner {f["beginner"]} ({time.time() - t0:.0f}s)')
    d = [f['gain'] for f in folds]
    p = sign_flip(L, d)
    m = mean(d)
    out.update({
        'gains': [round(x, 6) for x in d],
        'gain': round(m, 6),
        'better': sum(1 for x in d if x > 0),
        'worse': sum(1 for x in d if x < 0),
        'p': round(p, 4),
        'verdict': 'enable' if m > 0 and p <= RULE_B['alpha'] else 'leave the current recipe',
        'folds': [{k: (round(v, 6) if k == 'gain' else v) for k, v in f.items()} for f in folds],
    })
    return out


def write(path, o):
    with open(path, 'w') as f:
        json.dump(o, f, indent=1)
        f.write('\n')


def check(path=RESULTS):
    """The record against study B's rule: one gain per tested player, each its fold's comparator loss minus its
    challenger loss, the mean, the counts, the sign-flip p and the verdict again; the comparator's recipe without
    growth; no player label."""
    LF = learnfit()
    L = LF.levelfit()
    text = open(path).read()
    X = json.loads(text)
    bad = []
    if X.get('rule') != RULE_B or X.get('grid') != {'mult': list(MULT), 'beta': list(BETA)}:
        bad.append('the rule or the grids are not studyb.py\'s')
    if re.search(r'"[DP]\d+"', text):
        bad.append('a player or device label')
    for s, S in X.get('subjects', {}).items():
        if S['tested_players'] < RULE_B['min_players']:
            if S.get('verdict') != 'the measure cannot tell' or S.get('gains'):
                bad.append(f'{s}: under {RULE_B["min_players"]} players, a verdict other than "cannot tell"')
            continue
        F, d = S['folds'], S['gains']
        if len(F) != S['tested_players'] or len(d) != len(F):
            bad.append(f'{s}: not one gain per tested player')
            continue
        if any(abs((f['loss'][0] - f['loss'][1]) - x) > 2e-6 for f, x in zip(F, d)):
            bad.append(f'{s}: a gain that is not its comparator loss minus its challenger loss')
        if any(len(f['challenger']) != 4 or len(f['comparator']) != 2 for f in F):
            bad.append(f'{s}: a recipe of the wrong shape')
        m, p = mean(d), sign_flip(L, d)
        if abs(m - S['gain']) > 1e-5 or abs(p - S['p']) > 1e-4:
            bad.append(f'{s}: the mean gain or the p is not what the gains give')
        if (S['better'], S['worse']) != (sum(1 for x in d if x > 0), sum(1 for x in d if x < 0)):
            bad.append(f'{s}: the counts are not what the gains give')
        want = 'enable' if m > 0 and p <= RULE_B['alpha'] else 'leave the current recipe'
        if S['verdict'] != want:
            bad.append(f'{s}: recorded {S["verdict"]}, the rule gives {want}')
    for b in bad:
        print('results-b.json:', b)
    print('results-b.json: ok' if not bad else f'results-b.json: {len(bad)} problem(s)')
    return 1 if bad else 0


def main(argv):
    if argv[:1] == ['--check']:
        return check(*argv[1:2])
    if len(argv) < 3 or argv[0] != 'run':
        print(__doc__)
        return 2
    src, dst = argv[1], argv[2]
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None
    LF = learnfit()
    L = LF.levelfit()
    if not L.outside_repo(src) or not L.outside_repo(dst):
        print('the rows and the report stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree474/studyb.py')  # one heavy run at a time on the machine (rule W24)
    Q = L.q316()
    clock = Q.Clock(budget=float(opt('--budget') or Q.BUDGET_MIN))
    if opt('--beta'):  # exploratory only (the note's section 2): another slope grid, never written to the record
        global BETA
        BETA = tuple(float(x) for x in opt('--beta').split(','))
        if opt('--out'):
            print('--beta is exploratory: no --out')
            return 2
    X = json.load(open(src))
    params = json.load(open(L.PARAMS))
    log = lambda m: print(m, flush=True)
    out = opt('--out')
    rec = json.load(open(out)) if out and os.path.exists(out) else {'v': 1, 'subjects': {}}
    rec.update({'log': {'tab': 'Answers', 'first_row': X['first'], 'last_row': X['last'], 'keyed_by': 'player'}, 'rule': RULE_B,
                'grid': {'mult': list(MULT), 'beta': list(BETA)}})
    report = {'subjects': {}}
    for s in sorted({r['s'] for r in X['rows']}):
        if opt('--subject') and s != opt('--subject'):
            continue
        rows = sorted((r for r in X['rows'] if r['s'] == s), key=lambda r: r['r'])
        levels = [t['id'] for t in params['subjects'].get(s, {}).get('levels', []) if t.get('on')]
        t0 = time.time()
        log(f'== {s}: {len(rows)} answers, base {levels}')
        report['subjects'][s] = rec['subjects'][s] = run_subject(LF, L, rows, levels, clock, log)
        rec['subjects'][s]['seconds'] = round(time.time() - t0)
        S = rec['subjects'][s]
        log(f'   {s}: {S.get("verdict")} gain {S.get("gain")} better {S.get("better")} worse {S.get("worse")} p {S.get("p")} ({time.time() - t0:.0f}s)')
        write(dst, report)
    if out:
        write(out, rec)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
