"""REE-395 rewrite, PR 5: the offline fit of the pooled parts, coarse first, and each level's acceptance test
(tools/studies/ree395/rewrite-pr5/README.md). Offline only: nothing here is served, and no score, draw or progress
reads its output.

Model, one answer of player p on a question of unit u (Q316's form, tools/studies/q316/fit.py, whose estimator this
tool calls: maximum marginal likelihood under the Laplace approximation):

    P(right) = g + (1 - g) sig(eta),   g = 1 / (names shown), 0 for a name typed
    eta = c + b1 log(1 + earlier answers in the subject) + b2 log(1 + earlier answers on the unit)
          + a_p + d_(p, u) + f_format
          - sum over the pooled levels switched in of beta_(the question's node at that level)

c is the subject's root. Every other part is a deviation with mean 0 and one spread (SD) per level, estimated from the
answers: a node with no answer is 0 relative to its parent, with the level's spread as its uncertainty (Pierre's Q3 (a),
the coarser fallback). A question with no node at a level (a photo identified to the genus only, a rank its lineage does
not have, a tag unknown) takes nothing from it.

The levels, coarse to fine, each tested on top of the levels already switched on (within a family, forward
selection: the passing level with the smallest p switches on, the others are tested again on top of it; see select):
    1. unit            the units the game rates today (root and units are today's levels)
    2. species         the species of the photo shown, under its unit
    3. lin:<Rank>      each rank of the WoRMS lineage (tools/taxonomy.json `lineage`), broadest first
    4. tag:<name>      each photo tag the public files give (the corals' view, quality, source and one or several
                       photos; the fish's judged ease, phase, framing and whole fish)

The acceptance test of one level (RULE), players as the unit (rule L12): each player with RULE min_answers answers in
the subject is left out in turn; the model is fitted with and without the level on the others; the held-out player's
answers are predicted one after the other, their own level and their own unit deviations filtered from their earlier
answers only (the same filter on both sides: a mean and a variance per part, one surprise shared by variance); the
gain is the player's mean next-answer log-loss without the level minus with it. The level switches on only when
    (a) at least RULE min_players such players exist (else "the measure cannot tell"),
    (b) its spread is above the boundary SD_FLOOR on the whole log (at the boundary the model is the one without it),
    (c) the mean gain over the players is positive and the one-sided sign-flip test over the players, Holm-corrected
        within the level's family (the lineage ranks of a subject are one family, its tags another; Holm's step-down
        at each step of the selection), is at RULE alpha.
A level whose partition of the answers is one already in the model, or that has a single node, has nothing to estimate.

    python3 tools/studies/ree395/rewrite-pr5/levelfit.py run <export.json> <report.json> [--subject <id>]
                                                          [--params <params.json>] [--budget <minutes>]
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py --check [<params.json>]

run: the export of prep.js (kept outside the repository). The report (per-fold figures, calibration) is written outside
the repository; --params writes the fitted parameters (aggregates per node, no player data), replacing the subjects run.
--check: changes nothing; exit 1 when the committed parameters disagree with the repository (a node the lineage, the unit
registry or RULE no longer holds, an on/off that RULE does not give from the file's own figures, a recorded step of the
selection that disagrees with itself, the step before it or RULE, a player label, or a
file the game or the sheet loads that names the parameters). One clock per run, 40 minutes at most (rule L11); run
takes the machine slot (rule W24, tools/slot.py), --check does not.
"""
import importlib.util
import json
import math
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
PARAMS = os.path.join(HERE, 'params.json')

# ---- Declared before the real run (the README and the note repeat them; tests/ree395rw5.test.js checks they agree).
RULE = {
    'min_answers': 100,  # a player is a test unit from this many answers in the subject (rule L11's default gate)
    'min_players': 5,  # fewer test units: the measure cannot tell (rule L11's default gate)
    'alpha': 0.05,  # one-sided, Holm within a family: the repository's 95% convention (tools/abilityeval.js), not structural
    'sd_floor': 0.02,  # Q316's boundary: a spread under it is 0
}
FIXED = ('c', 'prac_s', 'prac_u')
NUISANCE = ('player', 'pu', 'fmt')
TAGS = {'coral': ('view', 'quality', 'source', 'photos'), 'fish': ('ease', 'phase', 'framing', 'whole')}
NO_VALUE = (None, '', 'unknown', 'partly unknown')
CANNOT_TELL = 'the measure cannot tell'
SIGN = {'exact': 16, 'draws': 9999, 'seed': 12345}


def q316():
    """Q316's estimator, loaded by path (both files are named for what they do)."""
    spec = importlib.util.spec_from_file_location('q316fit', os.path.join(HERE, '..', '..', 'q316', 'fit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ---- The design.
def factor(name):
    """(sign in eta, the keys of a row) of a factor."""
    if name == 'player':
        return 1.0, lambda r: [r['p']]
    if name == 'pu':
        return 1.0, lambda r: [r['p'] + '|' + r['u']]
    if name == 'fmt':
        return 1.0, lambda r: [r['fmt']]
    if name == 'unit':
        return -1.0, lambda r: [r['u']]
    if name == 'species':
        return -1.0, lambda r: [r['sp']] if r.get('sp') else []
    if name.startswith('lin:'):
        rank = name[4:]
        return -1.0, lambda r: [r['lin'][rank]] if rank in (r.get('lin') or {}) else []
    if name.startswith('tag:'):
        t = name[4:]
        return -1.0, lambda r: [str(r['tags'][t])] if (r.get('tags') or {}).get(t) not in NO_VALUE else []
    raise ValueError(name)


def fixed_vals(r):
    return (1.0, math.log1p(r.get('np', 0)), math.log1p(r.get('nu', 0)))


def guess(r):
    return 1.0 / r['k'] if r.get('k') else 0.0


def build(rows, facs):
    """The design in the shape Q316's estimator reads (its build): fixed columns, then each factor's nodes."""
    import numpy as np
    from scipy import sparse
    from scipy.sparse.linalg import splu

    n = len(rows)
    I, J, V = [], [], []
    for i, r in enumerate(rows):
        for j, v in enumerate(fixed_vals(r)):
            if v:
                I.append(i)
                J.append(j)
                V.append(v)
    col = len(FIXED)
    blocks = []
    for name in facs:
        sign, keys = factor(name)
        lv = {}
        for i, r in enumerate(rows):
            for key in keys(r):
                if key not in lv:
                    lv[key] = len(lv)
                I.append(i)
                J.append(col + lv[key])
                V.append(sign)
        if lv:
            blocks.append({'name': name, 'start': col, 'q': len(lv), 'levels': list(lv), 'par': name})
            col += len(lv)
    A = sparse.csr_matrix((V, (I, J)), shape=(n, col))
    o = splu((A.T @ A + sparse.identity(col)).tocsc(), permc_spec='MMD_AT_PLUS_A', diag_pivot_thresh=0, options={'SymmetricMode': True})
    order = np.argsort(o.perm_c)
    Ap = A[:, order].tocsr()
    return {
        'A': A,
        'Ap': Ap,
        'ApT': Ap.T.tocsr(),
        'order': order,
        'fixed': list(FIXED),
        'blocks': blocks,
        'par': [b['par'] for b in blocks],
        'n': n,
        'p': col,
        'y': np.array([r['y'] for r in rows], float),
        'g': np.array([guess(r) for r in rows], float),
        'off': np.zeros(n),
    }


def fit_sd(Q, D, clock=None, start=None):
    """The spreads that maximise the Laplace marginal likelihood, and the mode there: {sd, fixed, effects, psi}."""
    import numpy as np
    from scipy.optimize import minimize

    F = Q.Laplace(D, clock)
    m = len(D['par'])
    lo, hi = math.log(Q.SD_LO), math.log(Q.SD_HI)
    x0 = np.array([(start or {}).get(p, math.log(0.3)) for p in D['par']])
    res = minimize(lambda x: -F(x), np.clip(x0, lo, hi), method='L-BFGS-B', bounds=[(lo, hi)] * m, options={'maxiter': 200, 'eps': 1e-4})
    F(res.x)
    th, cv = F.last
    return {
        'psi': dict(zip(D['par'], res.x.tolist())),
        'sd': dict(zip(D['par'], np.exp(res.x).tolist())),
        'fixed': th[: len(FIXED)].tolist(),
        'effects': {b['name']: dict(zip(b['levels'], th[b['start'] : b['start'] + b['q']].tolist())) for b in D['blocks']},
        'th': th,
        'cv': cv,
    }


def variances(D, M, name):
    """The posterior variance of each node of a factor at the mode: the diagonal of the inverse curvature."""
    import numpy as np

    out = {}
    for b in D['blocks']:
        if b['name'] != name:
            continue
        for i, key in enumerate(b['levels']):
            e = np.zeros(D['p'])
            e[b['start'] + i] = 1.0
            out[key] = max(float(M['cv'].solve(e)[b['start'] + i]), 0.0)
    return out


# ---- The held-out player: next-answer predictions, their own parts filtered from their earlier answers.
def sig(x):
    return 1.0 / (1.0 + math.exp(-max(-35.0, min(35.0, x))))


def pooled_eta(r, M, facs):
    """What the others' fit says of a row before anything is known of its player: fixed parts, format, pooled nodes
    (a node the others never answered: 0, its prior mean)."""
    eta = sum(b * v for b, v in zip(M['fixed'], fixed_vals(r)))
    for name in facs:
        if name in ('player', 'pu'):
            continue
        sign, keys = factor(name)
        eff = M['effects'].get(name, {})
        for key in keys(r):
            eta += sign * eff.get(key, 0.0)
    return eta


def predict(rows, M, facs):
    """The next-answer chance of each row of one held-out player, in their order. Their level a (variance SD_player^2)
    and unit deviations d_u (SD_pu^2) start at 0; after each answer each moves by its variance times the surprise,
    damped by 1 + V h (V the sum of the two variances, h the Fisher information). The chance integrates the
    uncertainty left (the logistic-normal approximation eta / sqrt(1 + pi V / 8))."""
    va = M['sd'].get('player', 0.0) ** 2
    vu0 = M['sd'].get('pu', 0.0) ** 2
    a, d, vd, out = 0.0, {}, {}, []
    for r in rows:
        g, u = guess(r), r['u']
        m = pooled_eta(r, M, facs) + a + d.get(u, 0.0)
        vu = vd.get(u, vu0)
        V = va + vu
        out.append(g + (1 - g) * sig(m / math.sqrt(1 + math.pi * V / 8)))
        s = sig(m)
        p = min(max(g + (1 - g) * s, 1e-12), 1 - 1e-12)
        d1 = (1 - g) * s * (1 - s)
        grad = (r['y'] - p) * d1 / (p * (1 - p))
        h = d1 * d1 / (p * (1 - p))
        den = 1 + V * h
        a += va * grad / den
        d[u] = d.get(u, 0.0) + vu * grad / den
        va -= va * va * h / den
        vd[u] = vu - vu * vu * h / den
    return out


def logloss(p, y):
    p = min(max(p, 1e-12), 1 - 1e-12)
    return -(math.log(p) if y else math.log(1 - p))


def sign_flip(d):
    """One-sided sign-flip (randomisation) test that the mean of d (one value per player) is above 0: the share of sign
    patterns whose mean is at least the observed one. Exact up to SIGN exact players, else seeded draws."""
    import numpy as np

    d = np.asarray(d, float)
    n = len(d)
    obs = d.sum()
    if n <= SIGN['exact']:
        bits = ((np.arange(2**n)[:, None] >> np.arange(n)) & 1) * 2 - 1
        sums = bits @ d
        return float(np.mean(sums >= obs - 1e-12))
    rng = np.random.default_rng(SIGN['seed'])
    sums = (rng.integers(0, 2, (SIGN['draws'], n)) * 2 - 1) @ d
    return float((1 + np.sum(sums >= obs - 1e-12)) / (SIGN['draws'] + 1))


def holm(ps, m=None, floor=0.0):
    """Holm's adjusted p of each test of one family, in the order given. m: the tests still open in the family (default
    len(ps)); floor: the adjusted p of the last level the family switched on (a later step's p is never below it)."""
    m = len(ps) if m is None else m
    order = sorted(range(len(ps)), key=lambda i: ps[i])
    out, run = [0.0] * len(ps), floor
    for rank, i in enumerate(order):
        run = max(run, min(1.0, (m - rank) * ps[i]))
        out[i] = run
    return out


def decide(tau, tested, p_holm, gain):
    """RULE's verdict from a level's own figures: (on, why)."""
    if tested < RULE['min_players']:
        return False, CANNOT_TELL
    if tau < RULE['sd_floor']:
        return False, 'spread at 0'
    if gain is None or p_holm is None:
        return False, CANNOT_TELL
    if gain > 0 and p_holm <= RULE['alpha']:
        return True, 'held-out gain beyond chance'
    return False, 'held-out gain within chance'


def calibration(P, Y, bins=10):
    """Descriptive, per answer: the mean right minus expected, and the mean absolute gap over equal-count bins."""
    import numpy as np

    P, Y = np.asarray(P), np.asarray(Y)
    o = np.argsort(P)
    gaps = [abs(float(Y[ix].mean() - P[ix].mean())) * len(ix) for ix in np.array_split(o, bins) if len(ix)]
    return {'right_minus_expected': float(Y.mean() - P.mean()), 'abs_gap': float(sum(gaps) / len(P))}


class Study:
    """One subject's rows, its leave-one-player-out folds and the fits, cached by model."""

    def __init__(self, rows, clock=None, log=None):
        self.Q = q316()
        self.rows, self.clock, self.log = rows, clock, log or (lambda s: None)
        n = {}
        for r in rows:
            n[r['p']] = n.get(r['p'], 0) + 1
        self.players = n
        self.test = [p for p in n if n[p] >= RULE['min_answers']]
        self.full, self.lopo = {}, {}

    def fit_full(self, facs, start=None):
        key = tuple(facs)
        if key not in self.full:
            D = build(self.rows, facs)
            M = fit_sd(self.Q, D, self.clock, start)
            M['D'] = D
            self.full[key] = M
        return self.full[key]

    def heldout(self, facs):
        """{player: (mean log-loss, chances, answers)} with each test player left out of the fit in turn."""
        key = tuple(facs)
        if key in self.lopo:
            return self.lopo[key]
        start = self.fit_full(facs)['psi']
        out = {}
        for t in self.test:
            train = [r for r in self.rows if r['p'] != t]
            mine = [r for r in self.rows if r['p'] == t]
            M = fit_sd(self.Q, build(train, facs), self.clock, start)
            P = predict(mine, M, facs)
            Y = [r['y'] for r in mine]
            out[t] = (sum(logloss(p, y) for p, y in zip(P, Y)) / len(Y), P, Y)
        self.lopo[key] = out
        return out

    def nodes_of(self, name):
        _, keys = factor(name)
        n = {}
        for r in self.rows:
            for k in keys(r):
                n[k] = n.get(k, 0) + 1
        return n

    def same_partition(self, name, others):
        """The factor already in the model whose partition of the answers is this one's (a one-to-one match of the
        nodes, on the same answers), or None."""
        _, ka = factor(name)
        for o in others:
            _, kb = factor(o)
            ab, ba, ok = {}, {}, True
            for r in self.rows:
                x, y = tuple(ka(r)), tuple(kb(r))
                if ab.setdefault(x, y) != y or ba.setdefault(y, x) != x:
                    ok = False
                    break
            if ok:
                return o
        return None

    def test_level(self, base, name, tested=()):
        """One level on top of base: its spread on the whole log and its held-out gain per player. tested: the levels
        of its family already tested (a level with the partition of one of them is that level: tested once)."""
        import numpy as np
        from scipy import stats

        nodes = self.nodes_of(name)
        res = {'id': name, 'nodes_seen': len(nodes), 'answers': sum(nodes.values()), 'tested_players': len(self.test)}
        pooled = [f for f in base if f not in NUISANCE] + list(tested)
        same = self.same_partition(name, pooled) if len(nodes) > 1 else None
        if len(nodes) < 2 or same:
            res.update({'on': False, 'why': 'one node: nothing to estimate' if len(nodes) < 2 else f'the same partition as {same}', 'skip': True})
            return res
        with_ = list(base) + [name]
        M = self.fit_full(with_, self.fit_full(base)['psi'])
        res['tau'] = M['sd'][name]
        res['ci95'] = self.interval(M, name)
        if len(self.test) < RULE['min_players']:
            res.update({'on': False, 'why': CANNOT_TELL})
            return res
        a, b = self.heldout(base), self.heldout(with_)
        gains = [a[t][0] - b[t][0] for t in self.test]
        n = len(gains)
        mean = float(np.mean(gains))
        se = float(np.std(gains, ddof=1) / math.sqrt(n))
        tq = float(stats.t.ppf(0.975, n - 1))
        res.update({
            'gain': mean,
            'gain_ci95': [mean - tq * se, mean + tq * se],
            'p': sign_flip(gains),
            'better': sum(1 for x in gains if x > 0),
            'worse': sum(1 for x in gains if x < 0),
            'logloss': [float(np.mean([a[t][0] for t in self.test])), float(np.mean([b[t][0] for t in self.test]))],
            'calibration': [calibration(sum((a[t][1] for t in self.test), []), sum((a[t][2] for t in self.test), [])),
                            calibration(sum((b[t][1] for t in self.test), []), sum((b[t][2] for t in self.test), []))],
        })
        return res

    def interval(self, M, name):
        """The 95% interval of one spread on the whole log, the other spreads held at their estimates: Wald on log SD
        from the curvature of the marginal likelihood; [0, the likelihood-ratio bound] at the boundary or without
        curvature (Q316's rule). Never above the estimator's own bound (Q316's SD_HI: an interval that reaches it says
        the log does not bound the spread from above)."""
        import numpy as np

        Q, D = self.Q, M['D']
        F = Q.Laplace(D, self.clock)
        F.th = M['th'].copy()
        psi = np.array([M['psi'][p] for p in D['par']])
        i = D['par'].index(name)
        best = F(psi)
        z = Q.zq(0.95)
        if math.exp(psi[i]) >= RULE['sd_floor']:
            h = 0.05
            e = np.zeros(len(psi))
            e[i] = h
            curv = -(F(psi + e) - 2 * best + F(psi - e)) / h**2
            if curv > 0:
                se = 1 / math.sqrt(curv)
                return [math.exp(psi[i] - z * se), min(math.exp(psi[i] + z * se), Q.SD_HI)]
        return [0.0, Q._lr_upper(F, psi, i, best, z**2 / 2)]


def family(tests, floor=0.0):
    """Holm within one family (floor: see holm), then RULE's verdict of each level."""
    live = [t for t in tests if 'p' in t]
    for t, ph in zip(live, holm([t['p'] for t in live], floor=floor)):
        t['p_holm'] = ph
    for t in tests:
        if not t.get('skip') and 'on' not in t:
            t['on'], t['why'] = decide(t.get('tau', 0.0), t['tested_players'], t.get('p_holm'), t.get('gain'))
    return tests


def select(names, test):
    """Forward selection within one family. test(on, name, tested) tests one level on top of the base and the family's
    levels already switched on (on). Step 0 tests every level on the base (a level with the partition of one tested
    before it is skipped, once). At each step the open levels are corrected by Holm together, never below the adjusted
    p of the level switched on before (Holm's step-down: the j-th level switched on in a family of m is held to
    alpha / (m - j)); the passing level with the smallest p switches on, and the others are tested again on top of it.
    The selection stops when none passes: two levels that carry one signal cannot both switch on by passing on the
    same base. Returns (the tests in the order of names, each with its last figures; the levels switched on, in order;
    the steps, each {'on': the level switched on or None, 'tested': [[id, tau, gain, p, Holm's p, passes], ...] for
    every level open at that step}, rounded as the parameters file keeps them)."""
    out, tested = {}, []
    for name in names:
        t = test([], name, list(tested))
        out[name] = t
        if not t.get('skip'):
            tested.append(name)
    live = [out[n] for n in tested]
    chosen, floor, steps = [], 0.0, []
    while live:
        family(live, floor)
        ok = [t for t in live if t['on']]
        best = min(ok, key=lambda t: (t['p'], -t['gain'])) if ok else None
        steps.append({'on': best and best['id'], 'tested': [step_entry(t) for t in live]})
        if not best:
            break
        chosen.append(best['id'])
        floor = best['p_holm']
        live = [test(list(chosen), t['id'], ()) for t in live if t is not best]
        for t in live:
            out[t['id']] = t
    return [out[n] for n in names], chosen, steps


def step_entry(t):
    """One level of one step of the selection, as the parameters file keeps it: [id, tau, gain, p, Holm's p, passes]."""
    rd = lambda x, n: None if x is None else round(float(x), n)  # noqa: E731
    return [t['id'], rd(t.get('tau'), 4), rd(t.get('gain'), 5), rd(t.get('p'), 6), rd(t.get('p_holm'), 6), bool(t['on'])]


def check_selection(steps, levels, players):
    """The recorded steps of one family against themselves and the family's levels (no figure recomputed from another
    step): each step's Holm from its own p and the floor of the step before, each verdict from RULE, the level switched
    on the passing one with the smallest p, the next step the open levels less it, the selection stopped when none
    passes, and each level's figures and on/off those of its last step."""
    bad, floor, last = [], 0.0, {}
    live = [t for t in levels if 'tau' in t]
    want = {t['id'] for t in live}
    if not steps:
        return [f'{levels[0]["family"]}: no recorded selection'] if live else []
    for k, st in enumerate(steps):
        T = st['tested']
        ids = {e[0] for e in T}
        if ids != want:
            bad.append(f'step {k}: tests {sorted(ids)}, the open levels are {sorted(want)}')
        ps = [e for e in T if e[3] is not None]
        for e, ph in zip(ps, holm([e[3] for e in ps], floor=floor)):
            if abs(ph - e[4]) > 1e-4:
                bad.append(f'step {k} {e[0]}: Holm\'s p is not the step\'s')
        for e in T:
            on, _ = decide(e[1] if e[1] is not None else 0.0, players, e[4], e[2])
            if on != e[5]:
                bad.append(f'step {k} {e[0]}: RULE gives {"passes" if on else "fails"}, the file says {"passes" if e[5] else "fails"}')
            last[e[0]] = e
        ok = [e for e in T if e[5]]
        best = min(ok, key=lambda e: (e[3], -e[2]))[0] if ok else None
        if st['on'] != best:
            bad.append(f'step {k}: switches on {st["on"]}, the passing level with the smallest p is {best}')
        if st['on'] is None and k != len(steps) - 1:
            bad.append(f'step {k}: nothing passes, yet the selection goes on')
        if st['on'] is not None and k == len(steps) - 1 and len(T) > 1:
            bad.append(f'step {k}: a level switched on and the others not tested again on top of it')
        if st['on'] is not None:
            floor = next(e[4] for e in T if e[0] == st['on'])
            want = want - {st['on']}
    on = {st['on'] for st in steps if st['on']}
    for t in live:
        e, te = last.get(t['id']), t.get('test') or {}
        if bool(t['on']) != (t['id'] in on):
            bad.append(f'{t["id"]}: {"on" if t["on"] else "off"} in the levels, {"on" if t["id"] in on else "off"} in the selection')
        if e and (abs((e[1] or 0) - t['tau']) > 1e-4 or e[3] != te.get('p') or e[4] != te.get('p_holm') or e[2] != te.get('gain')):
            bad.append(f'{t["id"]}: its figures are not those of its last step')
    return bad


def run_subject(subject, rows, nodes, clock=None, log=None):
    """The whole sequence for one subject: {players, levels: [...], fixed, player_side}."""
    log = log or (lambda s: None)
    S = Study(rows, clock, log)
    ranks = []
    for r in rows:
        for k in r.get('lin') or {}:
            if k not in ranks:
                ranks.append(k)
    # broadest first: a rank's depth is the most ranks found above it on any path
    depth = {k: 0 for k in ranks}
    for r in rows:
        ks = list(r.get('lin') or {})  # prep.js writes a path from the genus up
        for i, k in enumerate(ks):
            depth[k] = max(depth[k], len(ks) - 1 - i)
    ranks.sort(key=lambda k: depth[k])
    stages = [('units', ['unit']), ('species', ['species']), ('lineage', ['lin:' + k for k in ranks]),
              ('tags', ['tag:' + t for t in TAGS.get(subject, ())])]
    base, levels, sel = list(NUISANCE), [], {}
    for fam, names in stages:

        def test(on, name, tested, fam=fam):
            t = S.test_level(base + on, name, tested)
            t['family'] = fam
            log(f'  {subject} {name} on top of {on}: ' + json.dumps({k: v for k, v in t.items() if k not in ('calibration',)}))
            return t

        tests, chosen, sel[fam] = select(names, test)
        base += chosen
        levels += tests
    # the parts of the levels switched on, fitted together on the whole log
    M = S.fit_full(base)
    for t in levels:
        if not t['on']:
            continue
        var, cnt = variances(M['D'], M, t['id']), S.nodes_of(t['id'])
        t['tau_joint'] = M['sd'][t['id']]
        t['nodes'] = {k: [M['effects'][t['id']][k], var[k], cnt[k]] for k in sorted(cnt)}
    side = {k: [M['sd'][k], S.interval(M, k)] for k in NUISANCE if k in M['sd']}
    return {
        'answers': len(rows),
        'players': len(S.players),
        'tested_players': len(S.test),
        'verdict': None if len(S.test) >= RULE['min_players'] else CANNOT_TELL,
        'fixed': dict(zip(FIXED, M['fixed'])),
        'player_side': side,
        'levels': levels,
        'selection': sel,
        'names': {k: v for k, v in nodes.items() if any(k in (t.get('nodes') or {}) for t in levels)},
    }


# ---- The committed parameters: aggregates per level and per node, nothing of a player.
def r4(x):
    return None if x is None else round(float(x), 4)


def params_of(subject, R):
    lv = []
    for t in R['levels']:
        e = {'id': t['id'], 'family': t['family'], 'on': bool(t['on']), 'why': t['why'], 'nodes_seen': t['nodes_seen'], 'answers': t['answers']}
        if 'tau' in t:
            e.update({'tau': r4(t['tau']), 'ci95': [r4(x) for x in t['ci95']]})
        if 'p' in t:
            e['test'] = {'players': t['tested_players'], 'gain': round(t['gain'], 5), 'gain_ci95': [round(x, 5) for x in t['gain_ci95']],
                         'p': round(t['p'], 6), 'p_holm': round(t['p_holm'], 6), 'better': t['better'], 'worse': t['worse']}
        if t.get('nodes'):
            e['tau_joint'] = r4(t['tau_joint'])
            e['nodes'] = {k: [r4(v[0]), r4(v[1]), v[2]] for k, v in t['nodes'].items()}
        lv.append(e)
    return {
        'answers': R['answers'],
        'players': R['players'],
        'tested_players': R['tested_players'],
        'verdict': R['verdict'],
        'fixed': {k: r4(v) for k, v in R['fixed'].items()},
        'player_side': {k: {'sd': r4(v[0]), 'ci95': [r4(x) for x in v[1]]} for k, v in R['player_side'].items()},
        'levels': lv,
        'selection': R['selection'],
        'names': R['names'],
    }


def write_params(path, P):
    """One level per line, one node per line: a diff reads node by node."""
    out = ['{"v": %d, "log": %s, "rule": %s, "subjects": {' % (P['v'], json.dumps(P['log']), json.dumps(P['rule']))]
    subs = []
    for s, R in P['subjects'].items():
        head = {k: v for k, v in R.items() if k not in ('levels', 'names', 'selection')}
        lines = ['%s: {"head": %s, "levels": [' % (json.dumps(s), json.dumps(head))]
        lvs = []
        for t in R['levels']:
            meta = {k: v for k, v in t.items() if k != 'nodes'}
            if 'nodes' not in t:
                lvs.append(json.dumps(meta))
                continue
            ns = ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in t['nodes'].items())
            lvs.append(json.dumps(meta)[:-1] + ', "nodes": {\n' + ns + '\n}}')
        lines.append(',\n'.join(lvs))
        fams = []
        for fam, steps in R.get('selection', {}).items():
            fams.append('  %s: [\n' % json.dumps(fam) + ',\n'.join('    ' + json.dumps(st) for st in steps) + ']')
        lines.append('], "selection": {\n' + ',\n'.join(fams) + '}')
        lines.append(', "names": ' + json.dumps(R['names'], ensure_ascii=False) + '}')
        subs.append('\n'.join(lines))
    out.append(',\n'.join(subs))
    out.append('}}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out) + '\n')


# ---- --check: the committed parameters against the repository. Standard library only.
PLAYER_LABEL = re.compile(r'^[DP]\d+($|\|)')
GAME_FILES = ('.js', '.html', '.gs', '.webmanifest')


def check(path=PARAMS, repo=REPO):
    bad = []
    with open(path, encoding='utf-8') as f:
        P = json.load(f)
    rd = lambda f: json.load(open(os.path.join(repo, f), encoding='utf-8'))  # noqa: E731
    if P.get('rule') != RULE:
        bad.append('the file\'s rule is not levelfit.py RULE')
    lineage = rd('tools/taxonomy.json').get('lineage', {})
    units = {u['id'] for u in rd('data/units.json')['units']}
    for s, R in P.get('subjects', {}).items():
        L = lineage.get(s)
        if not L:
            bad.append(f'{s}: no lineage in tools/taxonomy.json')
            continue
        fam = {}
        for t in R['levels']:
            fam.setdefault(t['family'], []).append(t)
            if t['id'].startswith('lin:') and not any(n['rank'] == t['id'][4:] for n in L['nodes'].values()):
                bad.append(f'{s} {t["id"]}: the lineage has no such rank')
            if t['id'].startswith('tag:') and t['id'][4:] not in TAGS.get(s, ()):
                bad.append(f'{s} {t["id"]}: not a tag of the subject')
            for k, v in (t.get('nodes') or {}).items():
                if PLAYER_LABEL.match(k):
                    bad.append(f'{s} {t["id"]}: a player label ({k})')
                if t['id'] == 'unit' and k not in units:
                    bad.append(f'{s} unit {k}: not in data/units.json')
                if t['id'].startswith('lin:'):
                    n = L['nodes'].get(k[2:])
                    if not k.startswith('l:') or not n or n['rank'] != t['id'][4:] or R['names'].get(k, {}).get('name') != n['name']:
                        bad.append(f'{s} {t["id"]} {k}: not this node of the lineage')
                if len(v) != 3 or v[1] < 0 or (t.get('tau_joint') and v[1] > t['tau_joint'] ** 2 * 1.01 + 1e-4):
                    bad.append(f'{s} {t["id"]} {k}: [effect, variance, answers] with a variance within the level\'s spread')
            if bool(t.get('nodes')) != bool(t['on']):
                bad.append(f'{s} {t["id"]}: nodes are given for the levels switched on, and only for them')
        for name, tests in fam.items():
            for b in check_selection(R.get('selection', {}).get(name, []), tests, R['head']['tested_players']):
                bad.append(f'{s} {name} {b}')
            for t in tests:
                if 'tau' not in t:
                    if t['on']:
                        bad.append(f'{s} {t["id"]}: on without a spread')
                    continue
                te = t.get('test') or {}
                on, why = decide(t['tau'], te.get('players', R['head']['tested_players']), te.get('p_holm'), te.get('gain'))
                if on != t['on'] or why != t['why']:
                    bad.append(f'{s} {t["id"]}: RULE gives {"on" if on else "off"} ({why}), the file says {"on" if t["on"] else "off"} ({t["why"]})')
    rel = 'rewrite-pr5'
    for root in ('', 'core', 'tools/sync', 'tools/sync/src'):  # the app's files, the sheet script and its parts
        d = os.path.join(repo, root)
        for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            if f.endswith(GAME_FILES) and rel in open(os.path.join(d, f), encoding='utf-8', errors='replace').read():
                bad.append(f'{os.path.join(root, f)} names the parameters: nothing the game or the sheet loads reads them yet')
    return bad


def outside_repo(path):
    rel = os.path.relpath(os.path.abspath(path), REPO)
    return rel.startswith('..') or os.path.isabs(rel)


def main(argv):
    if argv and argv[0] == '--check':
        bad = check(argv[1] if len(argv) > 1 else PARAMS)
        for b in bad:
            print('levelfit --check: ' + b)
        print('levelfit --check: ' + ('%d problem(s)' % len(bad) if bad else 'ok'))
        return 1 if bad else 0
    if len(argv) < 3 or argv[0] != 'run':
        print('usage: levelfit.py run <export.json> <report.json> [--subject <id>] [--params <params.json>] [--budget <minutes>] | levelfit.py --check [<params.json>]')
        return 2
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None  # noqa: E731
    src, out = argv[1], argv[2]
    if not outside_repo(src) or not outside_repo(out):
        print('the export and the report stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/rewrite-pr5/levelfit.py')  # one heavy run at a time on the machine (rule W24)
    Q = q316()
    clock = Q.Clock(budget=float(opt('--budget') or Q.BUDGET_MIN))
    log = lambda s: print(s, flush=True)  # noqa: E731
    with open(src, encoding='utf-8') as f:
        X = json.load(f)
    subjects = [opt('--subject')] if opt('--subject') else sorted({r['s'] for r in X['rows']})
    report = {'rule': RULE, 'subjects': {}}
    for s in subjects:
        rows = [r for r in X['rows'] if r['s'] == s]
        t0 = time.time()
        try:
            report['subjects'][s] = run_subject(s, rows, X.get('nodes', {}), clock, log)
        except Q.Deadline:
            log(f'{s}: stopped at the clock ({CANNOT_TELL})')
            report['subjects'][s] = {'verdict': CANNOT_TELL, 'cut': True}
            continue
        log(f'{s}: {len(rows)} answers, {time.time() - t0:.0f} s')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=1)
    if opt('--params'):
        path = opt('--params')
        P = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {'subjects': {}}
        P = {'v': 1, 'log': {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}, 'rule': RULE,
             'subjects': {k: {**v['head'], 'levels': v['levels'], 'selection': v.get('selection', {}), 'names': v['names']} for k, v in P.get('subjects', {}).items()}}
        for s, R in report['subjects'].items():
            if not R.get('cut'):
                P['subjects'][s] = params_of(s, R)
        P['subjects'] = dict(sorted(P['subjects'].items()))
        write_params(path, P)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
