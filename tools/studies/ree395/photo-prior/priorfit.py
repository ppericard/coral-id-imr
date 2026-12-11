"""REE-494: the photo's prior difficulty as the prior of a photo part, judged by the offline fit (README.md beside this
file; docs/reviews/2026-12-11-photo-prior-part.md, whose section 1 was committed before any fit was run). Offline only:
nothing here is served, and no score, draw or progress reads its output. No level is switched on anywhere.

The fit is the offline fit's own (../rewrite-pr5/levelfit.py, loaded through step 3's tool, ../photo-part/photofit.py,
whose readings this one calls): its model, its estimator, its held-out filter, its rule (RULE), its forward selection
and step-down max-T. This file names one family of two levels on top of a subject's base (the player side, the formats
and the pooled levels on in ../rewrite-pr5/params.json), and keeps the record:

    photo part   desc    the descriptor prior alone: w . z, the photos' descriptors (prep.js) times fitted weights
                 photo   step 3's form: a part per photo shown (a set shown together is one node), around 0

The three forms the note asks about are read from the selection: desc on the base (the prior alone), photo on the base
(without descriptors), and both on (the photo part with its prior: the second level passes on top of the first).

    python3 tools/studies/ree395/photo-prior/priorfit.py run <export.json> <report.json> [--subject <id>]
                                                          [--out <prior.json>] [--budget <minutes>]
    python3 tools/studies/ree395/photo-prior/priorfit.py --check [<prior.json>]

run: the export of prep.js beside this file (kept outside the repository). The report is written outside the
repository; --out writes the record (aggregates per level, the weights, the recorded steps, no player label, no
answer), replacing the subjects run. A level's nodes stay in the report: the record keeps their summary (a refit of
the levels estimates them again before anything is served). One clock per run, 40 minutes at most (rule L11); it takes the machine slot (rule
W24).
--check: changes nothing; exit 1 when the record disagrees with the repository: a rule that is not levelfit.py RULE, a
base that is not the levels on in params.json, levels that are not this file's, a recorded selection that RULE applied
again to its own figures does not give, a level on under the gate, a player label, or a file the game or the sheet
loads that names this folder. Standard library only.
"""
import importlib.util
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
PRIOR = os.path.join(HERE, 'prior.json')

FORMAT = 1
FAMILY = 'photo part'
LEVELS = ('desc', 'photo')  # the descriptor prior alone; step 3's photo part around 0
BANDS = ((1, 2), (3, 3), (4, 5))  # the ease reading's bands: judged hard, medium, easy
SHIFT = (0.1, 0.3)  # the nodes' summary: effects this far from their prior, in logits (descriptive)


def photofit():
    """Step 3's tool (../photo-part/photofit.py), loaded by path: the fit (its L) and the readings beside the gate."""
    spec = importlib.util.spec_from_file_location('photofit', os.path.join(HERE, '..', 'photo-part', 'photofit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


F = photofit()
L = F.L


# ---- The readings beside the gate (the note's section 1.5): descriptive, no verdict reads them.
def together(S, base, order):
    """Both levels against the base, per test player: the gain of the model with both, its own one-sided sign-flip p
    (uncorrected: exploratory). None under the gate."""
    if len(S.test) < L.RULE['min_players']:
        return None
    a, b = S.heldout(base), S.heldout(list(base) + list(order))
    g = [float(a[t][0] - b[t][0]) for t in S.test]
    return {'players': len(g), 'gain': round(sum(g) / len(g), 5), 'better': sum(1 for x in g if x > 0), 'worse': sum(1 for x in g if x < 0),
            'p': round(L.sign_flip(g), 6), 'logloss': [round(sum(a[t][0] for t in S.test) / len(g), 4), round(sum(b[t][0] for t in S.test) / len(g), 4)]}


def ease_bands(S, base, with_):
    """Per band of the judged ease (rows that show one photo with an ease: prep.js e): the answers, and right minus
    expected without the prior and with it, the mean over the test players who have an answer in the band."""
    a, b = S.lopo.get(tuple(base)), S.lopo.get(tuple(with_))
    if not a or not b:
        return None
    out = []
    for lo, hi in BANDS:
        g0, g1, n = [], [], 0
        for t in S.test:
            mine = [r for r in S.rows if r['p'] == t]
            ix = [i for i, r in enumerate(mine) if r.get('e') and lo <= r['e'] <= hi]
            if not ix:
                continue
            n += len(ix)
            y = a[t][2]
            g0.append(sum(y[i] - a[t][1][i] for i in ix) / len(ix))
            g1.append(sum(y[i] - b[t][1][i] for i in ix) / len(ix))
        if g0:
            out.append({'ease': [lo, hi], 'answers': n, 'players': len(g0), 'without': round(sum(g0) / len(g0), 4), 'with': round(sum(g1) / len(g1), 4)})
    return out or None


def described(rows):
    """What the rows hold for the prior: the answers with a photo logged, those whose every photo has a descriptor,
    those with none, and those that show several photos."""
    k = [len(r.get('ph') or []) for r in rows]
    return {'photo': sum(1 for x in k if x), 'all': sum(1 for r, x in zip(rows, k) if x and r.get('zn') == x),
            'none': sum(1 for r, x in zip(rows, k) if x and not r.get('zn')), 'several': sum(1 for x in k if x > 1)}


def run_subject(subject, rows, on, clock=None, log=None):
    """The family for one subject, on top of the levels on (on): each level's figures, the recorded steps, the readings."""
    log = log or (lambda s: None)
    S = L.Study(rows, clock, log)
    base = list(L.NUISANCE) + list(on)

    def test(chosen, name, tested):
        under = base + chosen
        t = S.test_level(under, name, tested)
        t['family'] = FAMILY
        if not t.get('skip'):
            if not L.regression(name):
                t['volume'] = F.volume(S, name)
            t['hard'] = F.hard_quarter(S, under, under + [name])
            if L.regression(name):
                t['ease'] = ease_bands(S, under, under + [name])
        log(f'  {subject} {name} on top of {chosen}: ' + json.dumps({k: v for k, v in t.items() if k != 'calibration'}))
        return t

    tests, chosen, steps = L.select(list(LEVELS), test)
    live = [t['id'] for t in tests if not t.get('skip')]
    order = chosen + [n for n in live if n not in chosen]
    both = together(S, base, order) if len(live) == 2 else None
    log(f'  {subject} both against the base: {json.dumps(both)}')
    M = S.fit_full(base + chosen)
    for t in tests:
        if t['on'] and not L.regression(t['id']):
            var, cnt = L.variances(M['D'], M, t['id']), S.nodes_of(t['id'])
            t['tau_joint'] = M['sd'][t['id']]
            t['nodes'] = {k: [M['effects'][t['id']][k], var[k], cnt[k]] for k in sorted(cnt)}
        if t['on'] and L.regression(t['id']):  # the weights at the fit with every level on: what a served model would take
            var = L.variances(M['D'], M, t['id'])
            t['weights_joint'] = {k: [w, var[k]] for k, w in M['effects'][t['id']].items()}
    return {
        'base': list(on),
        'answers': len(rows),
        'players': len(S.players),
        'tested_players': len(S.test),
        'verdict': None if len(S.test) >= L.RULE['min_players'] else L.CANNOT_TELL,
        'described': described(rows),
        'both': both,
        'levels': tests,
        'selection': {FAMILY: steps},
    }


# ---- The record: aggregates per level, the weights, the recorded steps at full precision, nothing of a player.
def weights_of(W):
    """{column: [weight, standard error]} rounded, the columns in one order."""
    return {k: [L.r4(W[k][0]), L.r4(math.sqrt(W[k][1]))] for k in sorted(W)}


def nodes_summary(N):
    """What the record keeps of a level's nodes ({key: [effect, variance, answers]}): how many, the range of their
    effects, how many stand SHIFT logits or more from their prior, and how many rest on FEW answers or more."""
    eff = [v[0] for v in N.values()]
    return {'nodes': len(N), 'least': L.r4(min(eff)), 'most': L.r4(max(eff)),
            'shifted': {str(x): sum(1 for e in eff if abs(e) >= x) for x in SHIFT},
            'few': sum(1 for v in N.values() if v[2] >= F.FEW)}


def block_of(R):
    lv = []
    for t in R['levels']:
        e = L.level_entry(t)
        for k in ('volume', 'hard', 'ease'):
            if t.get(k):
                e[k] = t[k]
        if t.get('weights'):
            e['weights'] = weights_of(t['weights'])
            e['weights_sd'] = [L.r4(t['weights_sd'][0]), [L.r4(x) for x in t['weights_sd'][1]]]
        if t.get('weights_joint'):
            e['weights_joint'] = weights_of(t['weights_joint'])
        if t.get('nodes'):
            e['tau_joint'] = L.r4(t['tau_joint'])
            e['nodes_summary'] = nodes_summary(t['nodes'])
        lv.append(e)
    return {**{k: R[k] for k in ('log', 'base', 'answers', 'players', 'tested_players', 'verdict', 'described', 'both') if k in R},
            'levels': lv, 'selection': R['selection']}


def check(path=PRIOR, repo=REPO, params=None):
    bad = []
    with open(path, encoding='utf-8') as f:
        P = json.load(f)
    if P.get('rule') != L.RULE:
        bad.append('the record\'s rule is not levelfit.py RULE')
    if P.get('v') != FORMAT:
        bad.append(f'the record\'s format is {P.get("v")}, priorfit.py writes {FORMAT}')
    served = L.read_params(params or os.path.join(repo, 'tools', 'studies', 'ree395', 'rewrite-pr5', 'params.json'))
    for s, B in P.get('subjects', {}).items():
        on = [t['id'] for t in (served['subjects'].get(s) or {}).get('levels', []) if t['on']]
        g = B.get('log') or {}
        if g.get('tab') != 'Answers' or not all(isinstance(g.get(k), int) for k in ('first_row', 'last_row')) or g['first_row'] > g['last_row']:
            bad.append(f'{s}: its block does not name the rows it was fitted on (log: tab, first_row, last_row)')
        if B.get('base') != on:
            bad.append(f'{s}: its base {B.get("base")} is not the levels on in params.json {on}')
        lv = B.get('levels', [])
        if [t.get('id') for t in lv] != list(LEVELS) or any(t.get('family') != FAMILY for t in lv):
            bad.append(f'{s}: its levels are not {list(LEVELS)} of the family {FAMILY!r}')
        for t in lv:
            if 'nodes' in t:
                bad.append(f'{s} {t["id"]}: the record keeps a summary of the nodes, never the nodes')
            if L.regression(t['id']):
                if t.get('nodes_summary') or bool(t.get('weights_joint')) != bool(t['on']):
                    bad.append(f'{s} {t["id"]}: a regression has weights, no nodes, and its joint weights only when it is on')
                if any(len(w) != 2 or w[1] < 0 for w in (t.get('weights') or {}).values()):
                    bad.append(f'{s} {t["id"]}: a weight is [weight, standard error]')
            elif bool(t.get('nodes_summary')) != bool(t['on']):
                bad.append(f'{s} {t["id"]}: the nodes\' summary is given for the levels switched on, and only for them')
            if t['on'] and (B.get('verdict') or B.get('tested_players', 0) < L.RULE['min_players']):
                bad.append(f'{s} {t["id"]}: on under the gate ({L.RULE["min_players"]} test players)')
        if (B.get('verdict') == L.CANNOT_TELL) != (B.get('tested_players', 0) < L.RULE['min_players']):
            bad.append(f'{s}: its verdict does not follow from its {B.get("tested_players")} test players')
        steps = B.get('selection', {}).get(FAMILY, [])
        if any(e[2] and len(e[2]) != B.get('tested_players') for st in steps for e in st.get('tested', [])):
            bad.append(f'{s}: a recorded test does not hold one gain per test player ({B.get("tested_players")})')
        for b in L.check_selection(steps, lv):
            bad.append(f'{s} {b}')
    return bad + L.served_by('ree395/photo-prior', repo)  # the folder, not the note of the same name


def main(argv):
    if argv and argv[0] == '--check':
        bad = check(argv[1] if len(argv) > 1 else PRIOR)
        for b in bad:
            print('priorfit --check: ' + b)
        print('priorfit --check: ' + ('%d problem(s)' % len(bad) if bad else 'ok'))
        return 1 if bad else 0
    if len(argv) < 3 or argv[0] != 'run':
        print('usage: priorfit.py run <export.json> <report.json> [--subject <id>] [--out <prior.json>] [--budget <minutes>]'
              ' | priorfit.py --check [<prior.json>]')
        return 2
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None  # noqa: E731
    src, out = argv[1], argv[2]
    if not L.outside_repo(src) or not L.outside_repo(out):
        print('the export and the report stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/photo-prior/priorfit.py')  # one heavy run at a time on the machine (rule W24)
    Q = L.q316()
    clock = Q.Clock(budget=float(opt('--budget') or Q.BUDGET_MIN))
    log = lambda s: print(s, flush=True)  # noqa: E731
    with open(src, encoding='utf-8') as f:
        X = json.load(f)
    served = L.read_params(L.PARAMS)
    subjects = [opt('--subject')] if opt('--subject') else sorted({r['s'] for r in X['rows']})
    report = {'rule': L.RULE, 'subjects': {}}
    for s in subjects:
        rows = [r for r in X['rows'] if r['s'] == s]
        on = [t['id'] for t in (served['subjects'].get(s) or {}).get('levels', []) if t['on']]
        t0 = time.time()
        try:
            report['subjects'][s] = run_subject(s, rows, on, clock, log)
        except Q.Deadline:
            log(f'{s}: stopped at the clock ({L.CANNOT_TELL})')
            report['subjects'][s] = {'verdict': L.CANNOT_TELL, 'cut': True}
            continue
        log(f'{s}: {len(rows)} answers, {time.time() - t0:.0f} s')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=1)
    if opt('--out'):
        path = opt('--out')
        old = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {'subjects': {}}
        P = {'v': FORMAT, 'levels_log': served.get('log'), 'rule': L.RULE, 'subjects': old.get('subjects', {})}
        for s, R in report['subjects'].items():
            if not R.get('cut'):
                P['subjects'][s] = block_of({'log': {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}, **R})
        P['subjects'] = dict(sorted(P['subjects'].items()))
        F.write(path, P)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
