#!/usr/bin/env python3
"""REE-495's five follow-ups (REE-496 to REE-500): the parts the player state lacks, each judged by the offline fit's own
acceptance test on held-out players (tools/studies/ree495/README.md; docs/reviews/2026-12-11-state-missing-parts.md,
whose section 1 was committed before any row was read). Offline only: nothing here is served, and no score, draw or
progress reads its output (rules D1, L11, L12).

    python3 tools/studies/ree495/parts.py run <export-495.json> --part noise|mixups|seaslug|below|recall|kind
                                          [--subject <id>] [--out <results.json>]
    python3 tools/studies/ree495/parts.py --check [<results.json>]

One fit, the offline fit's (../ree395/rewrite-pr5/levelfit.py, loaded by path): its design, Q316's estimator, the
held-out filter (predict, with its own: parts), Study, select, maxt and RULE. Nothing is copied from it. Its `pure`
variant (no practice curve), as the state reads it (../ree395/rewrite-pr6/folds.py setup). The export is
prep.js's, private, outside the repository.

--part noise    the one process noise shared by every subject (the note's 1.3), read by every other part
--part mixups   REE-496: own:pair and own:mixed, one family, forward selection with max-T
--part seaslug  REE-497: the unit level on the sea slugs' base
--part below    REE-498: own:species
--part recall   REE-499: the recall applied to the base's held-out chances, none / logged / estimated
--part kind     REE-500: the kind under its unit
--check         standard library only: RULE is levelfit.py's; every recorded family gives its recorded verdicts when
                the rule is applied again to its recorded gains (levelfit.py check_selection); the recall's verdicts
                from its recorded gains; no player label

Each run takes the machine slot (rule W24) and has one clock, rule L11's 40 minutes. The record holds aggregates only:
one unlabeled gain per test player, in the order of their answer counts.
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
RESULTS = os.path.join(HERE, 'results.json')

# ---- Declared before the rows were read (the note's section 1).
NOISE_GRID = [0.0, 1e-5, 3e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2]
NOISE_ROUNDS = 2
FAMILIES = {
    'mixups': ('REE-496', ['own:pair', 'own:mixed'], ('coral', 'fish', 'seaslug')),
    'seaslug': ('REE-497', ['unit'], ('seaslug',)),
    'below': ('REE-498', ['own:species'], ('coral', 'fish', 'seaslug')),
    'kind': ('REE-500', ['kind'], ('coral', 'fish', 'seaslug')),
    # Added after the rows were read (the note's 2.2): the mix-ups' own parts around the pooled closeness of each pair
    # (the pooled level `pair`, fitted on the other players, in the base), as REE-496 asks.
    'mixups_pooled': ('REE-496', ['own:pair', 'own:mixed'], ('coral', 'fish', 'seaslug')),
}
EXTRA_BASE = {'mixups_pooled': ['pair']}
RECALL = {
    'F': 19 / 81,  # model.js FSRS.F
    'C': -0.5,  # model.js FSRS.C
    'S0': [0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.4],  # days
    'ratio': [1, 4, 16, 64, 256],  # S1 / S0
    'long': 7,  # days: a long break
    'short': 1,
    'per_player': 10,  # answers after a long break for a test player to inform the long breaks
}
POWER = {'z_alpha': 1.645, 'z_power': 0.842}  # one-sided 5%, 80% power
BUDGET = 40 * 60


def levelfit():
    spec = importlib.util.spec_from_file_location('levelfit', os.path.join(HERE, '..', 'ree395', 'rewrite-pr5', 'levelfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def mean(a):
    return sum(a) / len(a) if a else float('nan')


def players_needed(gains):
    """The test players a one-sided 5% test needs for 80% power at the observed mean and spread (normal
    approximation), or None when the mean is not positive."""
    n = len(gains)
    m = mean(gains)
    if n < 2 or not m > 0:
        return None
    sd = math.sqrt(sum((x - m) ** 2 for x in gains) / (n - 1))
    return math.ceil(((POWER['z_alpha'] + POWER['z_power']) * sd / m) ** 2)


class World:
    """The rows, the base of each subject and its Study (levelfit.py), the filter reading the shared noise."""

    def __init__(self, export, noise=None, clock=None):
        self.L = L = levelfit()
        L.FIXED, L.fixed_vals = ('c',), lambda r: (1.0,)  # the pure variant: no practice curve
        self.noise = tuple(noise or (0.0, 0.0))
        base_predict = L.predict
        L.predict = lambda rows, M, facs, side=None: base_predict(rows, M, facs, side if side is not None else {'q': self.noise})
        X = json.load(open(export))
        self.log = {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last'), 'read': {k: v for k, v in (X.get('read') or {}).items() if k in ('rows', 'kept', 'dropped')}}
        rows = [r for r in X['rows'] if r.get('fit')]
        rows.sort(key=lambda r: (r['row'][1] or 0, r['r']))  # each history in time order
        self.rows = {}
        for r in rows:
            self.rows.setdefault(r['s'], []).append(r)
        self.params = json.load(open(L.PARAMS))
        self.clock = clock
        self.S = {}

    def base(self, s):
        lv = [t['id'] for t in self.params['subjects'].get(s, {}).get('levels', []) if t.get('on')]
        return list(self.L.NUISANCE) + lv

    def study(self, s):
        if s not in self.S:
            self.S[s] = self.L.Study(self.rows[s], self.clock)
        return self.S[s]

    def order(self, s):
        """The test players of s, in the order of their answer counts (the record's order, unlabeled)."""
        S = self.study(s)
        return sorted(S.test, key=lambda p: (-S.players[p], p))


# ---- The shared process noise (the note's 1.3).
def noise(W):
    L = W.L
    M = {s: W.study(s).fit_full(W.base(s)) for s in W.rows}
    hist = {s: {} for s in W.rows}
    for s, rs in W.rows.items():
        for r in rs:
            hist[s].setdefault(r['p'], []).append(r)

    def loss(q):
        tot, n = 0.0, 0
        for s in W.rows:
            for rs in hist[s].values():
                P = L.predict(rs, M[s], W.base(s), {'q': tuple(q)})
                tot += sum(L.logloss(p, r['y']) for p, r in zip(P, rs))
                n += len(rs)
        return tot / n

    q, seen = [0.0, 0.0], {}
    for _ in range(NOISE_ROUNDS):
        for k in (0, 1):
            for v in NOISE_GRID:
                c = list(q)
                c[k] = v
                if tuple(c) not in seen:
                    seen[tuple(c)] = loss(c)
            q = list(min((c for c in seen if all(c[j] == q[j] for j in range(2) if j != k)), key=lambda c: seen[c]))
    return {'q': q, 'loss': seen[tuple(q)], 'none': seen[(0.0, 0.0)], 'answers': sum(len(v) for v in W.rows.values()),
            'grid': NOISE_GRID, 'tried': [[list(c), seen[c]] for c in sorted(seen)]}


# ---- A family of levels (REE-496, REE-497, REE-498, REE-500).
def level_family(W, s, fam, names, log):
    L, S, base = W.L, W.study(s), W.base(s) + EXTRA_BASE.get(fam, [])
    order = W.order(s)

    def test(on, name, tested):
        t = S.test_level(base + on, name, tested)
        if t.get('gains'):  # the record's order: by answer count, unlabeled
            g = dict(zip(S.test, t['gains']))
            t['gains'] = [g[p] for p in order]
        log(f'  {s} {name} on top of {on}: ' + json.dumps({k: v for k, v in t.items() if k not in ('calibration', 'gains')}))
        return t

    tests, chosen, steps = L.select(names, test)
    out = {'base': base, 'answers': len(S.rows), 'players': len(S.players), 'tested_players': len(S.test),
           'answers_per_test': [S.players[p] for p in order],
           'verdict': None if len(S.test) >= L.RULE['min_players'] else L.CANNOT_TELL,
           'levels': [], 'selection': {fam: steps}, 'on': chosen}
    for t in tests:
        e = L.level_entry(t)
        if t.get('logloss'):
            e['logloss'] = [round(x, 5) for x in t['logloss']]
        if t.get('gains') and not t['on']:
            e['players_needed'] = players_needed(t['gains'])
        out['levels'].append(e)
    for x in EXTRA_BASE.get(fam, []):  # beside, uncorrected: the base's added level judged on its own
        t = S.test_level(W.base(s), x, ())
        if t.get('gains'):
            g = dict(zip(S.test, t['gains']))
            t['gains'] = [g[p] for p in order]
        e = L.level_entry(L.family([t])[0])
        out.setdefault('beside', []).append(e)
        log(f'  {s} {x} on the base alone: ' + json.dumps(e))
    return out


# ---- The recall after a break (REE-499).
def recall_of(c, x, t):
    """FSRS's curve with the stability read from the state: c = (S0, ratio) or None (no recall)."""
    if c is None or t is None or t <= 0:
        return 1.0
    S = c[0] * c[1] ** max(0.0, min(1.0, x))
    return (1 + RECALL['F'] * t / S) ** RECALL['C']


def recall(W, s, log):
    L, S, base = W.L, W.study(s), W.base(s)
    order = W.order(s)
    if len(S.test) < L.RULE['min_players']:
        return {'answers': len(S.rows), 'players': len(S.players), 'tested_players': len(S.test), 'verdict': L.CANNOT_TELL}
    H = S.heldout(base)
    cands = [None] + [(a, b) for a in RECALL['S0'] for b in RECALL['ratio']]
    brk = {'judged': 0, 'short': 0, 'long': 0, 'long_players': 0}
    mine = {p: [r for r in S.rows if r['p'] == p] for p in order}

    def score(rows, P, count=False):
        """{'none', 'logged', 'c': per candidate} [loss sum, n] of one player's judged answers under the chances P."""
        acc = {'none': [0.0, 0], 'logged': [0.0, 0], 'c': [[0.0, 0] for _ in cands]}
        nl = 0
        for r, pp in zip(rows, P):
            if r.get('R') is None:
                continue  # judged: the answers the game scored with a logged recall
            g, y = L.guess(r), r['y']
            x = (pp - g) / (1 - g) if g < 1 else 0.0
            if count:
                brk['judged'] += 1
                if r.get('du') is not None and r['du'] >= RECALL['short']:
                    brk['short'] += 1
                if r.get('du') is not None and r['du'] >= RECALL['long']:
                    brk['long'] += 1
                    nl += 1
            for k, R in (('none', 1.0), ('logged', r['R'])):
                acc[k][0] += L.logloss(g + R * (pp - g), y)
                acc[k][1] += 1
            for i, c in enumerate(cands):
                acc['c'][i][0] += L.logloss(g + recall_of(c, x, r.get('du')) * (pp - g), y)
                acc['c'][i][1] += 1
        if count and nl >= RECALL['per_player']:
            brk['long_players'] += 1
        return acc

    per = {p: score(mine[p], H[p][1], True) for p in order}  # each test player's answers, their fit without them
    live = [p for p in order if per[p]['none'][1]]
    start = S.fit_full(base)['psi']
    G = {'logged': [], 'none': [], 'logged_vs_none': []}
    chosen = []
    for t in live:
        # the recall's numbers for t are chosen on the other test players, each predicted by a fit without t and
        # without themselves: no answer of t reaches the choice (Codex's finding on #1930)
        others = [p for p in live if p != t]
        inner = {}
        for p in others:
            M = L.fit_sd(S.Q, L.build([r for r in S.rows if r['p'] not in (t, p)], base), S.clock, start)
            inner[p] = score(mine[p], L.predict(mine[p], M, base))
        best = min(range(len(cands)), key=lambda i: sum(inner[p]['c'][i][0] for p in others) / max(1, sum(inner[p]['c'][i][1] for p in others)))
        chosen.append(cands[best])
        n = per[t]['none'][1]
        est = per[t]['c'][best][0] / n
        G['logged'].append(per[t]['logged'][0] / n - est)
        G['none'].append(per[t]['none'][0] / n - est)
        G['logged_vs_none'].append(per[t]['none'][0] / n - per[t]['logged'][0] / n)
    out = {'base': base, 'answers': len(S.rows), 'players': len(S.players), 'tested_players': len(S.test), 'judged_players': len(live),
           'breaks': brk, 'chosen': [None if c is None else list(c) for c in chosen], 'comparisons': {}}
    for k, name in (('logged', 'estimated against logged (the gate)'), ('none', 'estimated against none'), ('logged_vs_none', 'logged against none')):
        out['comparisons'][k] = reading(L, G[k], name)
    gate = out['comparisons']['logged']
    out['verdict'] = gate['verdict']
    if brk['long_players'] < L.RULE['min_players']:
        out['long_breaks'] = L.CANNOT_TELL
    return out


def reading(L, gains, name):
    """The gate's reading of one comparison from its per-player gains: RULE (5 players, a positive mean, the one-sided
    sign-flip p at alpha)."""
    n = len(gains)
    e = {'name': name, 'gains': gains, 'players': n}
    if n < L.RULE['min_players']:
        e['verdict'] = L.CANNOT_TELL
        return e
    p = L.sign_flip(gains)
    m = mean(gains)
    e.update({'gain': round(m, 6), 'p': round(p, 6), 'better': sum(1 for x in gains if x > 0), 'worse': sum(1 for x in gains if x < 0)})
    e['verdict'] = 'passes' if m > 0 and p <= L.RULE['alpha'] else 'fails'
    if e['verdict'] == 'fails':
        e['players_needed'] = players_needed(gains)
    return e


# ---- The record.
LABEL = re.compile(r'"[DP]\d+(\|[^"]*)?"')


def check(path=RESULTS):
    """Standard library only. Returns the list of what is wrong (empty: the record holds)."""
    L = levelfit()
    bad = []
    R = json.load(open(path))
    if R.get('rule') != L.RULE:
        bad.append('the rule is not levelfit.py RULE')
    if LABEL.search(json.dumps(R)):
        bad.append('a player label in the record')
    for part, by in (R.get('parts') or {}).items():
        for s, B in by.items():
            if part == 'recall':
                for k, e in (B.get('comparisons') or {}).items():
                    again = reading(L, e['gains'], e['name'])
                    for f in ('verdict', 'gain', 'p', 'better', 'worse'):
                        if again.get(f) != e.get(f):
                            bad.append(f'recall {s} {k}: {f} {e.get(f)} recorded, {again.get(f)} from the gains')
                continue
            for fam, steps in (B.get('selection') or {}).items():
                for msg in L.check_selection(steps, B['levels']):
                    bad.append(f'{part} {s} {fam}: {msg}')
    return bad


def record(path, part, value):
    R = json.load(open(path)) if os.path.exists(path) else {'v': 1}
    R['rule'] = W_RULE[0]
    R['declared'] = {'noise_grid': NOISE_GRID, 'noise_rounds': NOISE_ROUNDS, 'families': {k: [v[0], v[1], list(v[2])] for k, v in FAMILIES.items()}, 'recall': RECALL, 'power': POWER}
    if part == 'noise':
        R['noise'] = value
    else:
        R.setdefault('parts', {})[part] = value
    with open(path, 'w') as f:
        json.dump(R, f, indent=1, sort_keys=True)
        f.write('\n')


W_RULE = [None]


def main(argv):
    if argv[:1] == ['--check']:
        bad = check(argv[1] if len(argv) > 1 else RESULTS)
        for b in bad:
            print('✗ ' + b)
        print('✓ the record holds' if not bad else f'{len(bad)} problem(s)')
        return 1 if bad else 0
    if len(argv) < 2 or argv[0] != 'run' or '--part' not in argv:
        print(__doc__)
        return 2
    export = argv[1]
    part = argv[argv.index('--part') + 1]
    out = argv[argv.index('--out') + 1] if '--out' in argv else RESULTS
    only = argv[argv.index('--subject') + 1] if '--subject' in argv else None
    L0 = levelfit()
    if not L0.outside_repo(export):
        print('the export stays outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree495/parts.py')
    t0 = time.time()
    prior = json.load(open(out)) if os.path.exists(out) else {}
    parts = part.split(',')  # several parts in one run share the base's fits and one machine slot; each its own clock
    if 'noise' in parts and len(parts) > 1:
        print('--part noise runs alone: the other parts read its result')
        return 2
    if parts != ['noise'] and not (prior.get('noise') or {}).get('q'):
        print('run --part noise first: every part reads the shared noise')
        return 2
    W = World(export, None if parts == ['noise'] else prior['noise']['q'])
    W_RULE[0] = W.L.RULE
    log = lambda m: print(f'[{time.time() - t0:7.1f}s] {m}', flush=True)
    for part in parts:
        W.clock = W.L.q316().Clock(budget=BUDGET / 60)  # one clock per part, rule L11's 40 minutes
        for S in W.S.values():
            S.clock = W.clock
        prior = json.load(open(out)) if os.path.exists(out) else {}
        if part == 'noise':
            value = noise(W)
            log(f"noise {value['q']}: loss {value['loss']:.5f} (none {value['none']:.5f}) on {value['answers']} answers")
        elif part == 'recall':
            value = dict(prior.get('parts', {}).get('recall', {}))
            for s in sorted(W.rows):
                if only and s != only:
                    continue
                value[s] = recall(W, s, log)
                log(f"recall {s}: " + json.dumps({k: v for k, v in value[s].items() if k != 'comparisons'}))
                for k, e in (value[s].get('comparisons') or {}).items():
                    log(f"  {k}: " + json.dumps({f: x for f, x in e.items() if f != 'gains'}))
        else:
            issue, names, subjects = FAMILIES[part]
            value = dict(prior.get('parts', {}).get(part, {}))
            for s in subjects:
                if s not in W.rows or (only and s != only):
                    continue
                value[s] = level_family(W, s, part, names, log)
                log(f"{issue} {s}: on {value[s]['on']}, verdict {value[s]['verdict']}")
        record(out, part, value)
        R = json.load(open(out))
        R['log'] = W.log
        with open(out, 'w') as f:
            json.dump(R, f, indent=1, sort_keys=True)
            f.write('\n')
        log(f'{part} done')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
