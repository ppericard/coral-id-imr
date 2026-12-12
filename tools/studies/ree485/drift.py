#!/usr/bin/env python3
"""REE-485: why the fitted level drift differs between corals and fish, and whether the state should learn it per player
(tools/studies/ree485/README.md; docs/reviews/2026-12-11-level-drift.md, whose section 1 was committed before any row was
read). Offline only: nothing here is served, and no score, draw or progress reads its output (rules D1, L11, L12).

    python3 tools/studies/ree485/drift.py run <export-ob.json> <folds.json> --part q1|q2|q3|breaks|swing [--jobs n]
                                                                             [--out results.json]
    python3 tools/studies/ree485/drift.py sim [--out results.json]
    python3 tools/studies/ree485/drift.py q4 <name>=<report.json> ... [--out results.json]
    python3 tools/studies/ree485/drift.py --check [results.json]

One filter, the offline fit's (../ree395/rewrite-pr5/levelfit.py predict, loaded by path), with its options: q (the two
drifts), trace, a player's own slope (slope:), and the two this study adds there, vol and learn. Nothing is copied from
it. The pooled side is rewrite-pr6/folds.py's `pure` fit, each test player left out in turn. The export is
photo-memory/prep.js's (rewrite-pr6/prep.js's rows with the observations shown), private, outside the repository.

run --part q1   the fixed drifts under each weighting, each history's own drift and where its gain falls, the candidate
                causes measured, the counterfactuals (the note's 1.4)
run --part q2   drift against photo memory: the level only new photos move (M1), Pierre's few-observations hypothesis
                (M2) (the note's 1.5; M3 is q1's counterfactual C1, M4 is engine.js's)
run --part q3   the arms (ARMS) on held-out players, the gate, the honesty of each arm's uncertainty (the note's 1.6, 5)
run --part breaks, swing; sim   added on Pierre's later words: the first answers back after a break; how far a few
                misses move a settled level; made-up players of known level (the note's 2.2, 5.4 to 5.7)
q4              the computed guess's four runs (rewrite-pr7/replay.js --json reports): the classes arm against the state
                per player, the players split by the window, the test's power (the note's 1.7)
--check         standard library only: every recorded comparison gives its recorded figures and verdict when the gate
                is applied again to its recorded gains; RULE is levelfit.py's; no player label in the record

Each run takes the machine slot (rule W24) and has one clock, rule L11's 40 minutes. The record holds aggregates only: one
unlabeled entry per test player, in the order of their answer counts.
"""
import importlib.util
import json
import math
import os
import random
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
RESULTS = os.path.join(HERE, 'results.json')

# ---- Declared before the rows were read (the note's section 1).
GRID = [0, 1e-5, 3e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1]  # a history's own drift
ASKS = 1.92  # nats: half of 3.84, the 5% point of a likelihood ratio on one number
CARRIER = 3.0  # a player whose leaving out moves the players-equal estimate by this factor
DAY = 86400000  # a break: a day or more between two answers
VISIT = 30 * 60000  # a new visit: 30 minutes without an answer (rule L1's), the break the warm-up reads
AFTER = 20  # the answers after (and before) a break that are read
START = 100  # the first answers: finding the level
WINDOWS = (20, 10, 50)  # M2: the previous answers on the unit (the first is declared, the others exploratory)
MIN_RETURNS = 10  # a player informs a reading on seen-again answers from this many (PR 1's number)
CONTRAST = (1e-3, 1e-4)  # the random-effects weights' contrast against no drift (the first is declared)
BOUNDS = {'away': (-4.0, 0.0), 'back': (0.0, 2.0), 'warm': (-3.0, 1.0), 'drift': (-6.0, 0.0), 'tau': (-2.0, 3.0), 'spread': (math.log10(0.005), math.log10(5.0)), 'half': (0.0, 3.0), 'mean': (-3.0, 3.0)}
PRIMARY = (('vol', 'subject'), ('dir', 'subject'), ('dir', 'vol'))
BESIDE = (('shared', 'subject'), ('shared', 'none'), ('vol', 'shared'), ('dir', 'shared'), ('vol+dir', 'subject'), ('vol+dir', 'shared'), ('vol+dir', 'vol'), ('vol+dir', 'dir'), ('subject', 'none'))
# Added after the declaration, before any result of question 3 was read (the note's section 2): vol with a rating
# period of PERIOD answers, where a simulation on made-up players showed one answer a period to learn nothing.
PERIOD = 15
# shared_re, added after question 1 was read: `shared` with the random-effects weights of the note's 1.4 in place of
# players equal, which is the value the rule of 1.6 serves when it recommends `shared`.
LATE = (('vol15', 'subject'), ('vol15', 'shared'), ('vol15', 'vol'), ('vol15', 'none'), ('shared_re', 'subject'), ('shared_re', 'shared'), ('shared_re', 'none'))
# stable, added on Pierre's words of 14:24, before its run (the note's section 2): his model of the level as the primary
# candidate. Its own family under max-T: against today's served drift, the fitted one per subject, the learned drift.
# served: today's served drift, nothing estimated.
STABLE = (('stable', 'served'), ('stable', 'subject'), ('stable', 'vol'))
STABLE_BESIDE = (('stable', 'vol15'), ('stable', 'shared'), ('stable', 'shared_re'), ('stable', 'none'), ('stable', 'dir'), ('subject', 'served'), ('shared', 'served'), ('shared_re', 'served'), ('none', 'served'))
# stable2, added on Pierre's words of 14:47, before its run: stable with forgetting on two time scales in place of the
# level's fall and widening. The same family under max-T, and the same comparisons beside.
STABLE2 = (('stable2', 'served'), ('stable2', 'subject'), ('stable2', 'vol'))
STABLE2_BESIDE = (('stable2', 'stable'), ('stable2', 'vol15'), ('stable2', 'shared'), ('stable2', 'shared_re'), ('stable2', 'none'), ('stable2', 'dir'))
ARMS = ('none', 'served', 'subject', 'shared', 'vol', 'dir', 'vol+dir', 'vol15', 'shared_re', 'stable', 'stable2')
POINTS = 400 / math.log(10)  # points shown per logit of the fit (core.js ELO_SHOW.P)
BAND_FROM = 500  # the band's floor reads the information of the answers past this one
POWER = {'draws': 10000, 'seed': 485, 'gain': 0.0058, 'target': 0.8}
BUDGET = 40 * 60
TQ = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086]


def levelfit():
    spec = importlib.util.spec_from_file_location('levelfit', os.path.join(HERE, '..', 'ree395', 'rewrite-pr5', 'levelfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Vol:
    """A player's volatility, after Glicko-2 (Glickman 2012, step 5), with one answer as the rating period: q is the
    drift added to the level's variance before the next answer. step: delta = the answer's surprise over its information,
    v = 1 over that information, phi2 = the variance of the answer's logit; the new ln q is the root of Glickman's
    f(x) = e^x (delta^2 - phi2 - v - e^x) / (2 (phi2 + v + e^x)^2) - (x - ln q) / tau^2, found by his Illinois steps.
    tau 0, or a drift of 0: the drift never moves.
    period (added after the declaration, the note's section 2): a rating period of that many answers, as Glickman
    advises (10 to 15 games). The surprises and the informations of the period's answers are summed, phi2 is the
    variance at its first answer, and the step is taken at its last, on the drift of the whole period (period times q)."""

    EPS = 1e-6

    def __init__(self, q, tau, period=1):
        self.q, self.tau, self.period = float(q), float(tau), int(period)
        self.acc = [0.0, 0.0, 0.0, 0]

    def step(self, grad, h, phi2):
        if self.period > 1:
            A = self.acc
            if A[3] == 0:
                A[2] = phi2
            A[0] += grad
            A[1] += h
            A[3] += 1
            if A[3] < self.period:
                return
            grad, h, phi2 = A[0], A[1], A[2]
            self.acc = [0.0, 0.0, 0.0, 0]
        if self.tau <= 0 or self.q <= 0 or h <= 0:
            return
        v, d2, a, t2 = 1 / h, (grad / h) ** 2, math.log(self.period * self.q), self.tau**2

        def f(x):
            ex = math.exp(x)
            s = phi2 + v + ex
            return ex * (d2 - s) / (2 * s * s) - (x - a) / t2

        A = a
        if d2 > phi2 + v:
            B = math.log(d2 - phi2 - v)
        else:
            k = 1
            while f(a - k * self.tau) < 0:
                k += 1
            B = a - k * self.tau
        fA, fB = f(A), f(B)
        for _ in range(100):
            if abs(B - A) <= self.EPS or fB == fA:
                break
            C = A + (A - B) * fA / (fB - fA)
            fC = f(C)
            if fC * fB <= 0:
                A, fA = B, fB
            else:
                fA /= 2
            B, fB = C, fC
        self.q = min(1.0, max(1e-12, math.exp(A) / self.period))


# ---- Statistics over players (the gate's own are levelfit.py's: maxt, sign_flip).
def mean(a):
    return sum(a) / len(a) if a else float('nan')


def two_sided(L, d):
    """The exact sign-flip test of the mean of d, two-sided, over levelfit.py's patterns."""
    pats, exact = L.sign_patterns(len(d))
    obs = abs(sum(d))
    hit = sum(1 for pat in pats if abs(sum(s * x for s, x in zip(pat, d))) >= obs - 1e-12 * max(1.0, obs))
    return hit / len(pats) if exact else (1 + hit) / (len(pats) + 1)


def paired(L, d):
    """A comparison's figures from its per-player gains."""
    n, m = len(d), mean(d)
    if n < 2:
        return {'players': n, 'gains': list(d)}
    se = math.sqrt(sum((x - m) ** 2 for x in d) / (n - 1) / n)
    t = TQ[n - 1] if n - 1 < len(TQ) else 1.96
    return {'players': n, 'gains': list(d), 'mean': m, 'ci95': [m - t * se, m + t * se], 'better': sum(1 for x in d if x > 0), 'worse': sum(1 for x in d if x < 0), 'p1': L.sign_flip(d), 'p2': two_sided(L, d)}


def spearman(x, y):
    def rank(v):
        o = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(o):
            j = i
            while j + 1 < len(o) and v[o[j + 1]] == v[o[i]]:
                j += 1
            for k in range(i, j + 1):
                r[o[k]] = (i + j) / 2 + 1
            i = j + 1
        return r

    ok = [i for i in range(len(x)) if x[i] is not None and y[i] is not None and not (math.isnan(x[i]) or math.isnan(y[i]))]
    if len(ok) < 3:
        return None
    a, b = rank([x[i] for i in ok]), rank([y[i] for i in ok])
    ma, mb = mean(a), mean(b)
    va, vb = sum((u - ma) ** 2 for u in a), sum((u - mb) ** 2 for u in b)
    return sum((u - ma) * (w - mb) for u, w in zip(a, b)) / math.sqrt(va * vb) if va > 0 and vb > 0 else None


# ---- The search of rewrite-pr6/replay.js `noises`, for any numbers: a golden section on each coordinate in turn, twice;
# 0 tried too where the coordinate allows it. scale: 'log' (log10 between the bounds) or 'lin'.
def golden(f, lo, hi):
    G = (math.sqrt(5) - 1) / 2
    a, b = lo, hi
    c, d = b - G * (b - a), a + G * (b - a)
    fc, fd = f(c), f(d)
    for _ in range(12):
        if fc < fd:
            b, d, fd = d, c, fc
            c = b - G * (b - a)
            fc = f(c)
        else:
            a, c, fc = c, d, fd
            d = a + G * (b - a)
            fd = f(d)
    return (c, fc) if fc < fd else (d, fd)


def search(loss, start, coords, rounds=2):
    """coords: one (bounds, scale, whether 0 is tried) per number. Returns (the numbers at 3 digits, their loss)."""
    q, best = list(start), loss(list(start))
    for _ in range(rounds):
        for i, (bounds, scale, zero) in enumerate(coords):
            at = lambda v, i=i: q[:i] + [v] + q[i + 1 :]
            tr = (lambda v: 10**v) if scale == 'log' else (lambda v: v)
            x, fx = golden(lambda v: loss(at(tr(v))), *bounds)
            f0 = loss(at(0.0)) if zero else math.inf
            if min(fx, f0) < best:
                q, best = at(0.0 if f0 <= fx else tr(x)), min(fx, f0)
    return [float('%.3g' % x) for x in q], best


DRIFT = (BOUNDS['drift'], 'log', True)
LOG_SC = 22  # core.js LOG_SC: the scoring record's place in a log row


class Away:
    """The uncertainty time away adds to a level (the arm `stable`): before each answer, kappa times the log of 1 + the
    days since the player's previous answer (the row's lg). Read by the filter as its `vol` key: q before the answer,
    step after it."""

    def __init__(self, kappa, rows):
        self.kappa, self.rows, self.i = kappa, rows, 0
        self.q = kappa * rows[0]['lg'] if rows else 0.0

    def step(self, grad, h, phi2):
        self.i += 1
        self.q = self.kappa * self.rows[self.i]['lg'] if self.i < len(self.rows) else 0.0


# ---- The data: each history (one player's answers the fit reads in one subject, in time order), each row annotated
# from every row of the player in the subject (an answer the fit does not read still shows its photos).
def histories(rows):
    by = {}
    for r in rows:
        by.setdefault((r['s'], r['p']), []).append(r)
    out = {}
    for key, rs in by.items():
        rs.sort(key=lambda r: (r['row'][1] or 0, r['r']))
        met, last, units, prev_t, since, broke, i = set(), {}, {}, None, None, False, 0
        cg = cg_fit = 0.0
        bd, kb = 0.0, 0  # the last break of a visit's length (VISIT) in days, and the answers since it
        for r in rs:
            ob = r.get('ob') or []
            if prev_t is not None and (r['row'][1] or 0) - prev_t >= VISIT:
                bd, kb = ((r['row'][1] or 0) - prev_t) / DAY, 0
            r['bd'], r['lb'], r['kb'] = bd, math.log1p(bd), kb
            kb += 1
            # the time away before this answer: cg, the sum so far of log(1 + the days since the player's previous
            # answer in the subject); lg, what it gained since their previous answer the fit reads. R: the recall after
            # a break the game logged in the scoring record (1 without one)
            if prev_t is not None:
                cg += math.log1p(max(0.0, ((r['row'][1] or 0) - prev_t) / DAY))
            sc = r['row'][LOG_SC] if len(r['row']) > LOG_SC else None
            r['cg'], r['lg'], r['R'] = cg, cg - cg_fit, sc['r'] if isinstance(sc, dict) and isinstance(sc.get('r'), (int, float)) else 1.0
            if r.get('fit'):
                cg_fit = cg
            r['seen'] = any(o in met for o in ob)
            before = [last[o] for o in ob if o in last]
            r['back'] = 'new' if not before else ('missed' if any(v == 0 for v in before) else 'right')
            hist = units.setdefault(r['u'], [])
            r['nd'] = {w: len({o for obs in hist[-w:] for o in obs}) for w in WINDOWS}
            r['prev'] = len(hist)
            t = r['row'][1] or 0
            if prev_t is not None and t - prev_t >= DAY:
                since, broke = 0, True
                r['brk'] = True
            r['after'] = broke and since is not None and since < AFTER
            if since is not None:
                since += 1
            prev_t = t
            for o in ob:
                met.add(o)
                last[o] = r['y']
            hist.append(ob)
            if r.get('fit'):
                r['i'] = i
                i += 1
        fit = [r for r in rs if r.get('fit')]
        if fit:
            out[key] = fit
    return out


class World:
    """One run's data: the histories, the folds, the filter with its pooled side cached per fold."""

    def __init__(self, export=None, folds=None):
        self.L = L = levelfit()
        L.FIXED, L.fixed_vals = ('c',), lambda r: (1.0,)  # the `pure` fit: no practice curve (rewrite-pr6/folds.py setup)
        self.base_eta, self.base_weight = L.pooled_eta, L.weight
        self.dir, self.lam, self.two = {'mu': 0.0, 'rho': 1.0}, 0.0, None
        L.pooled_eta = lambda r, M, facs: r['_e'] + (self.dir['mu'] * (1 - self.dir['rho'] ** r['nu']) if self.dir['mu'] else 0.0) - (self.lam * r['cg'] if self.lam else 0.0) - (self.away2(r) if self.two else 0.0)
        L.weight = self.weight
        if export is None:  # a made-up world (sim): no log, no fold
            self.F = {'made-up': {'levels': []}}
            return
        X = json.load(open(export))
        self.log = {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last'), 'read': {k: v for k, v in (X.get('read') or {}).items() if k in ('rows', 'kept', 'dropped')}}
        self.H = histories(X['rows'])
        F = json.load(open(folds))['subjects']
        self.F = {s: {'levels': F[s]['levels'], 'test': F[s]['test'], 'full': F[s]['variants']['pure']['full'], 'folds': F[s]['variants']['pure']['folds']} for s in F}
        self.subjects = [s for s in sorted(self.F) if len(self.F[s]['folds']) >= L.RULE['min_players']]
        self.M, self.E = {}, {}
        # the test players of a subject, in the order of their answer counts (the record's order, unlabeled)
        self.test = {s: sorted(self.F[s]['folds'], key=lambda p: (-len(self.H[(s, p)]), p)) for s in self.subjects}

    def away2(self, r):
        """Forgetting on two time scales (the arm `stable2`; Pierre, 2026-12-11 14:47), in logits taken from the answer:
        a warm-up decrement, w times the log of 1 + the days of the last break, halved every hw answers since the
        return (retrieval, Adams 1961; Bjork and Bjork 1992); and a lasting loss on the unit, l times the summed logs
        of 1 + the days away so far, times rho^n for a unit answered n times before: the units known least lose most,
        and practice on the unit takes the loss away at the pace the unit is learned (rho, the direction's fading)."""
        w, hw, l = self.two
        return (w * r['lb'] * 0.5 ** (r['kb'] / max(hw, 1e-9)) if w else 0.0) + (l * r['cg'] * self.dir['rho'] ** r['nu'] if l else 0.0)

    def weight(self, name):
        """What a row weighs on a player's own part: slope:dir, how far the unit has risen with the player's answers on
        it; slope:fmt:<format>, 1 on the answers of that format (a player's own part per format); else levelfit.py's."""
        if name == 'slope:dir':
            return lambda r: 1 - self.dir['rho'] ** r['nu']
        if name.startswith('slope:fmt:'):
            f = name[10:]
            return lambda r: 1.0 if r['fmt'] == f else 0.0
        return self.base_weight(name)

    def facs(self, s, extra=()):
        return list(self.L.NUISANCE) + list(self.F[s]['levels']) + list(extra)

    def model(self, s, fold):
        """The pooled side of subject s without player `fold` (None, or a player with no fold there: every player)."""
        fold = fold if fold in self.F[s]['folds'] else None
        if (s, fold) not in self.M:
            f = self.F[s]['folds'][fold] if fold else self.F[s]['full']
            self.M[(s, fold)] = {'sd': dict(f['sd']), 'fixed': [f['c']], 'effects': {k: {n: v[0] for n, v in f['nodes'][k].items()} for k in f['nodes']}}
        return fold, self.M[(s, fold)]

    def entry(self, s, p, fold):
        """(rows, model, the pooled side of each row) of history (s, p) under the fold without player `fold`."""
        fold, M = self.model(s, fold)
        k = (s, p, fold)
        if k not in self.E:
            self.E[k] = [self.base_eta(r, M, self.facs(s)) for r in self.H[(s, p)]]
        return self.H[(s, p)], M, self.E[k], s

    def run(self, entry, side=None, dirn=None, sd=None, away=None):
        """The filter on one history: the chance of each answer. dirn: (mean, spread, half-life) of the learned
        direction, the part slope:dir. sd: spreads that replace or add to the fold's ({'player': x}, {'pu': x}; a
        slope:fmt:<format> adds that part). away: (lambda, kappa), what time away does to the level: its mean falls by
        lambda times the log of 1 + the days since the player's previous answer (the level is additive, so the fall is
        carried in each row's pooled side), and its variance grows by kappa times the same (Away)."""
        rows, M, etas, s = entry
        for r, e in zip(rows, etas):
            r['_e'] = e
        self.lam = away[0] if away else 0.0
        self.two = tuple(away[2:5]) if away and len(away) >= 5 and (away[2] or away[4]) else None
        if away and away[1]:
            side = dict(side or {}, vol=Away(away[1], rows))
        extra = [k for k in (sd or {}) if k.startswith('slope:')]
        if sd:
            M = dict(M, sd=dict(M['sd'], **sd))
        if dirn and (dirn[0] or dirn[1]):
            self.dir = {'mu': dirn[0], 'rho': 0.5 ** (1 / max(dirn[2], 1e-9))}
            M, extra = dict(M, sd=dict(M['sd'], **{'slope:dir': dirn[1]})), extra + ['slope:dir']
        else:
            self.dir = {'mu': 0.0, 'rho': 1.0}
        return self.L.predict(rows, M, self.facs(s, extra), side)

    def losses(self, entry, side=None, dirn=None, sd=None, away=None):
        return [self.L.logloss(p, r['y']) for p, r in zip(self.run(entry, side, dirn, sd, away), entry[0])]

    def sums(self, T, mk, judge=None, dirn=None, sd=None, away=None):
        """Per history of T: (the sum of the losses judged, their number) under the side mk() makes."""
        out = []
        for e in T:
            ls = self.losses(e, mk(), dirn, sd, away)
            if judge:
                ls = [x for x, r in zip(ls, e[0]) if judge(r)]
            out.append((sum(ls), len(ls)))
        return out


def weigh(S, how, w=None):
    """The loss of a set of histories from their sums: 'answers' pooled, 'players' equal, or with the weights w."""
    S = [(a, n, i) for i, (a, n) in enumerate(S) if n]
    if not S:
        return 0.0
    if how == 'answers':
        return sum(a for a, _, _ in S) / sum(n for _, n, _ in S)
    if how == 'players':
        return mean([a / n for a, n, _ in S])
    return sum(w[i] * a / n for a, n, i in S) / sum(w[i] for _, _, i in S)


def re_weights(W, T, q1):
    """The random-effects weights of the histories T on the contrast between no drift and a drift q1: each history of n
    answers weighs n / (n + c), c = the variance of one answer's loss difference within a history over the variance
    between histories of their true mean difference (DerSimonian and Laird 1986). Returns (weights, {c, within, between})."""
    D = []
    for e in T:
        a, b = W.losses(e, {'q': (0.0, 0.0)}), W.losses(e, {'q': (q1, 0.0)})
        D.append([x - y for x, y in zip(a, b)])
    n = [len(d) for d in D]
    m = [mean(d) for d in D]
    within = sum(sum((x - mi) ** 2 for x in d) for d, mi in zip(D, m)) / max(1, sum(n) - len(D))
    if within <= 0:
        return [float(x) for x in n], {'c': None, 'within': within, 'between': 0.0}
    w = [x / within for x in n]
    mw = sum(wi * mi for wi, mi in zip(w, m)) / sum(w)
    Q = sum(wi * (mi - mw) ** 2 for wi, mi in zip(w, m))
    between = max(0.0, (Q - (len(D) - 1)) / (sum(w) - sum(x * x for x in w) / sum(w)))
    if between <= 0:
        return [float(x) for x in n], {'c': None, 'within': within, 'between': 0.0}
    c = within / between
    return [x / (x + c) for x in n], {'c': c, 'within': within, 'between': between}


def fixed(W, T, how='players', w=None, judge=None, learn=None, unit=True):
    """The fixed drifts (level, unit) that give the histories T the lowest loss under a weighting; unit False: the
    level's alone."""
    side = lambda q: (lambda: {'q': (q[0], q[1] if unit else 0.0), **({'learn': learn} if learn else {})})
    loss = lambda q: weigh(W.sums(T, side(q), judge), how, w)
    q, _ = search(loss, [1e-3, 1e-3] if unit else [1e-3], [DRIFT, DRIFT] if unit else [DRIFT])
    return q if unit else [q[0], 0.0]


def floor_of(q, h):
    """The floor of the level's 95% half-width under a drift q, in points shown: the fixed point of the filter's step for
    an information h per answer."""
    if not h or h <= 0:
        return None
    w = (q * h + math.sqrt(q * q * h * h + 4 * q * h)) / (2 * h)
    return 1.96 * math.sqrt(max(0.0, w - q)) * POINTS


# ---- Question 1.
def trace_of(W, entry, q=0.0):
    """The no-drift filter on a history: per answer the level's variance of its unit before it, and the information;
    the last state."""
    rows, M = entry[0], entry[1]
    vu0 = M['sd'].get('pu', 0.0) ** 2
    T = {'vd': {}, 'new': [], 'h': [], 'a': 0.0, 'd': {}, 'halved': {}, 'count': {}}

    def tr(i, r, st):
        u = r['u']
        T['new'].append(T['vd'].get(u, vu0) > vu0 / 2)
        T['count'][u] = T['count'].get(u, 0) + 1
        T['vd'][u] = st['vd'][u]
        if u not in T['halved'] and st['vd'][u] <= vu0 / 2:
            T['halved'][u] = T['count'][u]
        T['h'].append(st['h'])
        T['a'], T['d'] = st['a'], st['d']

    W.run(entry, {'q': (q, 0.0), 'trace': tr})
    return T


def own_drift(W, entry, judge=None, learn=None):
    """A history's own drift on GRID: (the drift, its total gain over none, per answer, the losses per drift)."""
    per = []
    for q in GRID:
        ls = W.losses(entry, {'q': (q, 0.0), **({'learn': learn} if learn else {})})
        per.append([x if (judge is None or judge(r)) else None for x, r in zip(ls, entry[0])])
    tot = [sum(x for x in p if x is not None) for p in per]
    n = sum(1 for x in per[0] if x is not None)
    k = min(range(len(GRID)), key=lambda j: tot[j])
    return {'q': GRID[k], 'gain': tot[0] - tot[k], 'per_answer': (tot[0] - tot[k]) / max(1, n), 'n': n, 'k': k, 'per': per}


def replayed(r):
    """An answer the state's own replay judges: a logged Expected and a scoring record (engine.js, rewrite-pr6/replay.js)."""
    return isinstance(r.get('e'), (int, float)) and len(r['row']) > LOG_SC and bool(r['row'][LOG_SC])


RANKS = ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 10), (10, 20), (20, None))  # a player's earlier answers on the unit


def rank_curve(W, s):
    """Right minus expected by the answer's rank on its unit (the player's earlier answers on it), under the no-drift
    filter, each test player left out: per bin of RANKS, the mean over the players of their own mean (a player counts
    from 5 answers in the bin) and its standard error. Then N, the answers a unit stays newly opened: the ranks from the
    first on whose mean is under 0, up to the first bin at or above 0 (none under 0: no dip, N 0)."""
    per = []
    for p in W.test[s]:
        e = W.entry(s, p, p)
        per.append([(r['nu'], r['y'] - x) for r, x in zip(e[0], W.run(e, {'q': (0.0, 0.0)}))])
    curve, N, open_ = [], 0, True
    for lo, hi in RANKS:
        m = [mean([d for k, d in rows if k >= lo and (hi is None or k < hi)]) for rows in per if sum(1 for k, _ in rows if k >= lo and (hi is None or k < hi)) >= 5]
        mm = mean(m) if m else None
        se = math.sqrt(sum((x - mm) ** 2 for x in m) / (len(m) - 1) / len(m)) if len(m) > 1 else None
        curve.append({'from': lo, 'to': hi, 'players': len(m), 'mean': mm, 'se': se})
        if open_ and mm is not None and mm < 0 and hi is not None:
            N = hi
        else:
            open_ = False
    return curve, N


def history_reading(W, s, p, N):
    entry = W.entry(s, p, p)
    rows, M, etas, _ = entry
    L, T = W.L, trace_of(W, entry)
    O = own_drift(W, entry)
    gain = [a - b for a, b in zip(O['per'][0], O['per'][O['k']])]
    for r in rows:
        r['newu'] = r['nu'] < N
    # the candidates, measured: right minus expected under a constant level (the no-drift filter's last state)
    res = []
    for r, e in zip(rows, etas):
        g = r['g']
        res.append(r['y'] - (g + (1 - g) * L.sig(e + T['a'] + T['d'].get(r['u'], 0.0))))
    n = len(rows)
    fifths = [mean(res[n * k // 5 : n * (k + 1) // 5]) for k in range(5)]
    brk = [r['i'] for r in rows if r.get('brk')]
    jumps = [mean(res[j : j + AFTER]) - mean(res[max(0, j - AFTER) : j]) for j in brk if j >= AFTER // 2 and n - j >= AFTER // 2]
    runs = 1 + sum(1 for a, b in zip(rows, rows[1:]) if a['fmt'] != b['fmt'])
    times = [r['row'][1] or 0 for r in rows]
    gaps = [b - a for a, b in zip(times, times[1:])]
    units = {}
    for r in rows:
        units[r['u']] = units.get(r['u'], 0) + 1
    groups = {
        'start': lambda r: r['i'] < START,
        'after_break': lambda r: bool(r.get('after')),
        'seen_again': lambda r: r['seen'],
        'new_unit': lambda r: r['newu'],
    }
    where = {k: [sum(1 for r in rows if f(r)), sum(x for x, r in zip(gain, rows) if f(r))] for k, f in groups.items()}
    fmts = {}
    for x, r in zip(gain, rows):
        c = fmts.setdefault(r['fmt'], [0, 0.0])
        c[0] += 1
        c[1] += x
    blocks, first = [], set()
    for b in range(0, n, 100):
        part, opened = rows[b : b + 100], 0
        for r in part:
            if r['u'] not in first:
                first.add(r['u'])
                opened += 1
        nw, es = [r['y'] for r in part if r['newu']], [r['y'] for r in part if not r['newu']]
        blocks.append([opened, len(nw), sum(nw), len(es), sum(es)])
    past = T['h'][BAND_FROM:]
    return {
        'answers': n,
        'own': {'q': O['q'], 'gain': O['gain'], 'per_answer': O['per_answer'], 'asks': O['gain'] >= ASKS, 'loss_by_q': [sum(x) / n for x in O['per']]},
        'where': where,
        'formats': fmts,
        'learning': {'fifths': fifths, 'rise': fifths[-1] - fifths[0], 'range': max(fifths) - min(fifths)},
        'breaks': {'n': len(brk), 'longest_days': max(gaps) / DAY if gaps else 0.0, 'jump': mean(jumps) if jumps else None, 'days': (times[-1] - times[0]) / DAY if times else 0.0},
        'repeats': mean([1.0 if r['seen'] else 0.0 for r in rows]),
        'units': {'met': len(units), 'per_unit': sorted(units.values())[len(units) // 2], 'new_share': mean([1.0 if r['newu'] else 0.0 for r in rows]), 'unit_half_known': mean([0.0 if x else 1.0 for x in T['new']]), 'to_halve': sorted(T['halved'].values())},
        'format_run': n / runs,
        'blocks': blocks,
        'start': abs(T['a']) / M['sd']['player'],
        'level': T['a'],
        'info': {'all': mean(T['h']), 'past': mean(past) if past else None, 'n_past': len(past)},
    }


def q1(W, clock):
    out = {}
    for s in W.subjects:
        t0 = time.time()
        test = W.test[s]
        every = [p for (ss, p) in W.H if ss == s]
        Tall = [W.entry(s, p, None) for p in every]
        Ttest = [W.entry(s, p, None) for p in test]
        o = out[s] = {'players': len(every), 'test': len(test), 'answers': sum(len(W.H[(s, p)]) for p in every), 'fixed': {}, 're': {}}
        # the fixed values under each weighting, on every player's fold and without each test player
        ways = {'answers': (lambda T: T, 'answers'), 'players_all': (lambda T: T, 'players'), 'players_100': (lambda T: [e for e in T if len(e[0]) >= W.L.RULE['min_answers']], 'players')}
        for name, (keep, how) in ways.items():
            o['fixed'][name] = {'every': fixed(W, keep(Tall), how), 'without': []}
        for c in CONTRAST:
            w, info = re_weights(W, Tall, c)
            o['re'][str(c)] = {**info, 'weights_minmax': [min(w), max(w)]}
            o['fixed']['re_' + str(c)] = {'every': fixed(W, Tall, 'w', w), 'without': []}
        o['fixed']['level_alone'] = {'every': fixed(W, Ttest, 'players', unit=False), 'without': []}
        for p in test:
            T = [W.entry(s, x, p) for x in every if x != p]
            for name, (keep, how) in ways.items():
                o['fixed'][name]['without'].append(fixed(W, keep(T), how))
            w, _ = re_weights(W, T, CONTRAST[0])
            o['fixed']['re_' + str(CONTRAST[0])]['without'].append(fixed(W, T, 'w', w))
            if time.time() - clock > BUDGET:
                raise TimeoutError
        # each history
        o['rank_curve'], o['new_unit_answers'] = rank_curve(W, s)
        o['histories'] = [history_reading(W, s, p, o['new_unit_answers']) for p in test]
        ref = o['fixed']['players_100']['every'][0]
        for h, q in zip(o['histories'], o['fixed']['players_100']['without']):
            h['without'] = q[0]
            lo, hi = sorted([max(q[0], 1e-12), max(ref, 1e-12)])
            h['carrier'] = hi / lo >= CARRIER and max(q[0], ref) > 1e-6
        col = lambda f: [f(h) for h in o['histories']]
        gain = col(lambda h: h['own']['per_answer'])
        o['spearman'] = {
            k: spearman(gain, col(f))
            for k, f in {
                'rise': lambda h: h['learning']['rise'],
                'range': lambda h: h['learning']['range'],
                'breaks': lambda h: float(h['breaks']['n']),
                'jump': lambda h: abs(h['breaks']['jump']) if h['breaks']['jump'] is not None else None,
                'repeats': lambda h: h['repeats'],
                'units': lambda h: float(h['units']['met']),
                'new_share': lambda h: h['units']['new_share'],
                'start': lambda h: h['start'],
                'answers': lambda h: float(h['answers']),
            }.items()
        }
        # the counterfactuals: the players-equal estimate of the level's drift alone, and each history's own drift
        never, later, old = (lambda r: not r['seen']), (lambda r: r['i'] >= START), (lambda r: not r['newu'])
        cf = o['counterfactuals'] = {}

        def one(name, judge=None, learn=None):
            own = [own_drift(W, W.entry(s, p, p), judge, learn) for p in test]
            cf[name] = {'estimate': fixed(W, Ttest, 'players', None, judge, learn, unit=False)[0], 'own': [[x['q'], x['gain'], x['n']] for x in own]}

        one('as_it_is')
        one('C1_without_repeats', never, never)
        one('C2_without_start', later)
        one('C3_without_new_units', old)

        def spread_loss(q):
            T = [(e[0], dict(e[1], sd=dict(e[1]['sd'], pu=q[1])), e[2], e[3]) for e in Ttest]
            return weigh(W.sums(T, lambda: {'q': (q[0], 0.0)}), 'players')

        qs, _ = search(spread_loss, [1e-3, W.F[s]['full']['sd']['pu']], [DRIFT, (BOUNDS['spread'], 'log', True)])
        cf['C3_unit_spread_searched'] = {'estimate': qs[0], 'unit_spread': qs[1], 'unit_spread_fit': W.F[s]['full']['sd']['pu']}
        cf['C4_unit_drift_searched'] = {'estimate': fixed(W, Ttest, 'players')}
        # Added after the rows were read (the note's section 2), from the declared readings: the drift searched together
        # with what else could hold the same movement. Each with the players-equal loss it reaches, beside the drift
        # alone's (as_it_is).
        base = lambda q: weigh(W.sums(Ttest, lambda: {'q': (q, 0.0)}), 'players')
        cf['as_it_is']['loss'] = base(cf['as_it_is']['estimate'])
        cf['as_it_is']['loss_none'] = base(0.0)
        qd, ld = search(
            lambda v: weigh(W.sums(Ttest, lambda: {'q': (v[0], 0.0)}, None, (v[2], v[1], v[3])), 'players'),
            [1e-3, 0.3, 0.0, 10.0],
            [DRIFT, (BOUNDS['spread'], 'log', True), (BOUNDS['mean'], 'lin', False), (BOUNDS['half'], 'log', False)],
        )
        cf['C5_with_direction'] = {'estimate': qd[0], 'spread': qd[1], 'mean': qd[2], 'half_life': qd[3], 'loss': ld}
        fmts = sorted({r['fmt'] for e in Ttest for r in e[0]})
        qf, lf = search(
            lambda v: weigh(W.sums(Ttest, lambda: {'q': (v[0], 0.0)}, None, None, {'slope:fmt:' + f: v[1] for f in fmts} if v[1] else None), 'players'),
            [1e-3, 0.3],
            [DRIFT, (BOUNDS['spread'], 'log', True)],
        )
        cf['C6_with_format_parts'] = {'estimate': qf[0], 'spread': qf[1], 'formats': len(fmts), 'loss': lf}
        qp, lp = search(
            lambda v: weigh(W.sums(Ttest, lambda: {'q': (v[0], 0.0)}, None, None, {'player': v[1]}), 'players'),
            [1e-3, W.F[s]['full']['sd']['player']],
            [DRIFT, (BOUNDS['spread'], 'log', False)],
        )
        cf['C7_player_spread_searched'] = {'estimate': qp[0], 'player_spread': qp[1], 'player_spread_fit': W.F[s]['full']['sd']['player'], 'loss': lp}
        # the rows the state's own replay reads (a logged Expected and a scoring record: engine.js's judged): judged alone,
        # then also alone to move the parts; and the rows it does not read, judged alone. With both weightings.
        o['replay_rows'] = {'read': sum(1 for e in Ttest for r in e[0] if replayed(r)), 'not_read': sum(1 for e in Ttest for r in e[0] if not replayed(r)), 'per_history': [sum(1 for r in e[0] if replayed(r)) for e in Ttest]}
        early = lambda r: not replayed(r)
        gone = [r['r'] for e in Ttest for r in e[0] if early(r)]
        o['replay_rows']['not_read_sheet_rows'] = [min(gone), max(gone), sum(1 for x in gone if x < 4268)] if gone else None
        for name, judge, learn in (('C8_replay_rows_judged', replayed, None), ('C8_replay_rows_alone', replayed, replayed), ('C8_other_rows_judged', early, None)):
            cf[name] = {'estimate': fixed(W, Ttest, 'players', None, judge, learn, unit=False)[0], 'answers_pooled': fixed(W, Ttest, 'answers', None, judge, learn, unit=False)[0]}
            if name == 'C8_replay_rows_judged':
                cf[name]['own'] = [[x['q'], x['gain'], x['n']] for x in (own_drift(W, W.entry(s, p, p), replayed) for p in test)]
        o['seconds'] = round(time.time() - t0, 1)
        print(s, 'q1', o['seconds'], 's', {k: v['every'] for k, v in o['fixed'].items()}, flush=True)
    # one drift for every subject, on every player of the subjects read: each weighting, then the band's floor each
    # value gives per subject (the mean information per answer of the test players past their BAND_FROM-th answer)
    T = [W.entry(s, p, None) for (s, p) in sorted(W.H) if s in W.subjects]
    w, info = re_weights(W, T, CONTRAST[0])
    big = [e for e in T if len(e[0]) >= W.L.RULE['min_answers']]
    every = {
        'histories': len(T),
        're': info,
        'answers': fixed(W, T, 'answers'),
        'players_100': fixed(W, big, 'players'),
        're_' + str(CONTRAST[0]): fixed(W, T, 'w', w),
        'level_alone_answers': fixed(W, T, 'answers', unit=False),
        'level_alone_players_100': fixed(W, big, 'players', unit=False),
        'replay_rows_answers': fixed(W, T, 'answers', None, replayed, None, unit=False),
        'replay_rows_players_100': fixed(W, big, 'players', None, replayed, None, unit=False),
    }
    for s in W.subjects:
        hs = [h['info'] for h in out[s]['histories'] if h['info']['past']]
        h = sum(x['past'] * x['n_past'] for x in hs) / max(1, sum(x['n_past'] for x in hs)) if hs else None
        out[s]['band'] = {'information': h, 'players_past': len(hs), 'floors': {}}
    return out, every


def band(q1r, extra):
    """The floor of the level's band per subject, in points shown, for each drift of extra ({name: drift})."""
    for s, o in q1r['subjects'].items():
        o['band']['floors'] = {k: floor_of(v, o['band']['information']) for k, v in extra.items()}


# ---- Question 2.
def q2(W, clock):
    out = {}
    never = lambda r: not r['seen']
    for s in W.subjects:
        test = W.test[s]
        per = []
        for p in test:
            entry = W.entry(s, p, p)
            P = W.run(entry, {'q': (0.0, 0.0), 'learn': never})
            per.append([(r, r['y'] - e) for r, e in zip(entry[0], P)])
        seen_all = [r for rows in per for r, _ in rows if r['seen']]
        o = out[s] = {'test': len(test), 'answers': sum(len(x) for x in per), 'seen_again': len(seen_all), 'per_player_seen': [sum(1 for r, _ in rows if r['seen']) for rows in per]}
        # M1: seen again minus never seen, per player with MIN_RETURNS seen-again answers
        ok = [rows for rows in per if sum(1 for r, _ in rows if r['seen']) >= MIN_RETURNS]
        res = lambda rows, f: mean([d for r, d in rows if f(r)])
        o['M1'] = {
            'seen': mean([res(rows, lambda r: r['seen']) for rows in ok]) if ok else None,
            'never': mean([res(rows, never) for rows in ok]) if ok else None,
            **paired(W.L, [res(rows, lambda r: r['seen']) - res(rows, never) for rows in ok]),
        }
        o['M1_by_last'] = {}
        for k in ('missed', 'right'):
            f = lambda r, k=k: r['seen'] and r['back'] == k
            okk = [rows for rows in per if sum(1 for r, _ in rows if f(r)) >= MIN_RETURNS]
            o['M1_by_last'][k] = {'answers': sum(1 for rows in per for r, _ in rows if f(r)), **paired(W.L, [res(rows, f) - res(rows, never) for rows in okk])}
        # M2: few distinct observations of the unit in the previous answers on it, against many
        # full (added after M2 was read, exploratory): only the seen-again answers with a whole window of previous answers
        # on the unit, so that few observations is not just few answers on the unit yet
        o['M2'] = {}
        for w, full in [(w, False) for w in WINDOWS] + [(WINDOWS[0], True)]:
            inw = (lambda r: r['seen'] and r['prev'] >= w) if full else (lambda r: r['seen'])
            nd = sorted(r['nd'][w] for r in seen_all if inw(r))
            if not nd:
                o['M2'][str(w) + ('_full' if full else '')] = {'players': 0}
                continue
            med = nd[(len(nd) - 1) // 2]
            few, many = (lambda r: inw(r) and r['nd'][w] <= med), (lambda r: inw(r) and r['nd'][w] > med)
            okk = [rows for rows in per if sum(1 for r, _ in rows if few(r)) >= MIN_RETURNS and sum(1 for r, _ in rows if many(r)) >= MIN_RETURNS]
            o['M2'][str(w) + ('_full' if full else '')] = {
                'median': med,
                'answers': [sum(1 for r in seen_all if few(r)), sum(1 for r in seen_all if many(r))],
                'few': mean([res(rows, few) for rows in okk]) if okk else None,
                'many': mean([res(rows, many) for rows in okk]) if okk else None,
                **paired(W.L, [res(rows, few) - res(rows, many) for rows in okk]),
            }
        print(s, 'q2', {k: (v.get('mean'), v.get('players')) for k, v in o['M2'].items()}, 'M1', o['M1'].get('mean'), flush=True)
    return out


# ---- Question 3.
WORLD = [None]  # the run's data, read by the workers of q3 (forked: nothing is pickled)


def held_out(p):
    """Every number of every arm for one held-out player, from the other players; then that player's histories under
    each arm. Returns {subject: {arm: mean loss}}, the numbers found."""
    W = WORLD[0]
    T = {s: [W.entry(s, x, p) for x in W.test[s] if x != p] for s in W.subjects}
    Tall = [e for s in W.subjects for e in T[s]]
    loss = lambda TT, side, dirn=None: weigh(W.sums(TT, side, None, dirn), 'players')
    shared, _ = search(lambda q: loss(Tall, lambda: {'q': (q[0], q[1])}), [1e-3, 1e-3], [DRIFT, DRIFT])
    vol, _ = search(lambda v: loss(Tall, lambda: {'q': (0.0, shared[1]), 'vol': Vol(v[0], v[1])}), [shared[0] or 1e-4, 1.0], [DRIFT, (BOUNDS['tau'], 'log', True)])
    dirn, _ = search(
        lambda v: loss(Tall, lambda: {'q': (shared[0], shared[1])}, (v[1], v[0], v[2])),
        [0.3, 0.0, 10.0],
        [(BOUNDS['spread'], 'log', True), (BOUNDS['mean'], 'lin', False), (BOUNDS['half'], 'log', False)],
    )
    dirn = (dirn[1], dirn[0], dirn[2])  # (mean, spread, half-life)
    vol15, _ = search(lambda v: loss(Tall, lambda: {'q': (0.0, shared[1]), 'vol': Vol(v[0], v[1], PERIOD)}), [shared[0] or 1e-4, 1.0], [DRIFT, (BOUNDS['tau'], 'log', True)])
    w, _ = re_weights(W, Tall, CONTRAST[0])
    shared_re, _ = search(lambda q: weigh(W.sums(Tall, lambda: {'q': (q[0], q[1])}), 'w', w), [1e-3, 1e-3], [DRIFT, DRIFT])
    # stable (Pierre, 14:24): no drift per answer; a learned direction; time away lowers the level and widens it
    st, _ = search(
        lambda v: weigh(W.sums(Tall, lambda: {'q': (0.0, 0.0)}, None, (v[1], v[0], v[2]), None, (v[3], v[4])), 'players'),
        [0.3, 0.0, 10.0, 0.01, 1e-3],
        [(BOUNDS['spread'], 'log', True), (BOUNDS['mean'], 'lin', False), (BOUNDS['half'], 'log', False), (BOUNDS['away'], 'log', True), DRIFT],
    )
    stable = {'dir': (st[1], st[0], st[2]), 'away': (st[3], st[4])}
    # stable2 (Pierre, 14:47): no drift per answer; a learned direction; forgetting on two time scales (World.away2)
    s2, _ = search(
        lambda v: weigh(W.sums(Tall, lambda: {'q': (0.0, 0.0)}, None, (v[1], v[0], v[2]), None, (0.0, 0.0, v[3], v[4], v[5])), 'players'),
        [0.3, 0.0, 10.0, 0.1, 5.0, 0.01],
        [(BOUNDS['spread'], 'log', True), (BOUNDS['mean'], 'lin', False), (BOUNDS['half'], 'log', False), (BOUNDS['warm'], 'log', True), (BOUNDS['back'], 'log', False), (BOUNDS['away'], 'log', True)],
    )
    stable2 = {'dir': (s2[1], s2[0], s2[2]), 'away': (0.0, 0.0, s2[3], s2[4], s2[5])}
    out = {
        'numbers': {'shared': shared, 'vol': vol, 'dir': list(dirn), 'vol15': vol15, 'shared_re': shared_re, 'stable': [st[1], st[0], st[2], st[3], st[4]], 'stable2': [s2[1], s2[0], s2[2], s2[3], s2[4], s2[5]]},
        'subjects': {},
    }
    for s in W.subjects:
        if p not in W.test[s]:
            continue
        subject, _ = search(lambda q: loss(T[s], lambda: {'q': (q[0], q[1])}), [1e-3, 1e-3], [DRIFT, DRIFT])
        e = W.entry(s, p, p)
        V, V15 = Vol(vol[0], vol[1]), Vol(vol15[0], vol15[1], PERIOD)
        ways = {
            'none': ({'q': (0.0, 0.0)}, None, None),
            'served': ({'q': (SERVED[s], 0.0)}, None, None),
            'subject': ({'q': tuple(subject)}, None, None),
            'shared': ({'q': tuple(shared)}, None, None),
            'vol': ({'q': (0.0, shared[1]), 'vol': V}, None, None),
            'dir': ({'q': tuple(shared)}, dirn, None),
            'vol+dir': ({'q': (0.0, shared[1]), 'vol': Vol(vol[0], vol[1])}, dirn, None),
            'vol15': ({'q': (0.0, shared[1]), 'vol': V15}, None, None),
            'shared_re': ({'q': tuple(shared_re)}, None, None),
            'stable': ({'q': (0.0, 0.0)}, stable['dir'], stable['away']),
            'stable2': ({'q': (0.0, 0.0)}, stable2['dir'], stable2['away']),
        }
        ev = {a: evaluate(W, e, *w) for a, w in ways.items()}
        # the recall after a break the game logged, applied to the chances of `none` (the filter itself does not read it)
        P0 = ev['none']['P']
        rec = [x['g'] + (1 - x['g']) * x['R'] * max(0.0, (pp - x['g']) / (1 - x['g'])) if x['g'] < 1 else pp for pp, x in zip(P0, e[0])]
        lapse = [i for i, x in enumerate(e[0]) if x['R'] < 1]
        out['subjects'][s] = {
            'arms': {a: v['loss'] for a, v in ev.items()},
            'honest': {a: {k: v[k] for k in ('cover', 'band', 'bins')} for a, v in ev.items()},
            'subject': subject,
            'vol_last': V.q,
            'vol15_last': V15.q,
            'recall': [len(lapse), sum(W.L.logloss(P0[i], e[0][i]['y']) - W.L.logloss(rec[i], e[0][i]['y']) for i in lapse), len(e[0])],
        }
    return p, out


BLOCK = 50  # the answers of a forecast (the honesty reading)
FROM = 100  # the first forecast starts after this many answers
BINS = 10  # the calibration's bins of predicted chance (0 to 1 in tenths)


def count_var(mu, d1, cv):
    """The variance of the number right among answers y_i whose chance p_i depends on one uncertain latent state: the
    answers are independent given the state, mu_i = E[p_i] and d1_i = dE[p_i]/d(state), cv(i, j) the state's covariance
    as it loads on answers i and j. By the law of total variance, Var(y_i) = E[p_i(1 - p_i)] + Var(p_i) = mu_i(1 - mu_i)
    exactly (a 0/1 answer), so the state's uncertainty is already in each answer's own term; for i != j, Cov(y_i, y_j) =
    Cov(p_i, p_j) ~ d1_i d1_j cv(i, j) (the linear approximation). Var(sum y) = sum mu_i(1 - mu_i) + the i != j terms only
    (Codex on #1922: the diagonal was counted twice before)."""
    var = sum(x * (1 - x) for x in mu)
    for i in range(len(mu)):
        for j in range(len(mu)):
            if i != j:
                var += d1[i] * d1[j] * cv(i, j)
    return var


def evaluate(W, entry, side, dirn, away):
    """One way to set the drift on one held-out history: its mean loss; its chances (P); per tenth of predicted chance
    [answers, the sum of the chances, the right answers] (bins); the mean half-width of the level's 95% band past FROM,
    in points (band); and the honesty of its uncertainty on forecasts (cover): at answers FROM, FROM + BLOCK, ... the
    filter's state is frozen and the number right among the next BLOCK answers is forecast, with its variance (count_var:
    each answer's own mu(1 - mu), plus, between two answers, what the filter says it does not know: the level's, the
    units' and the learned parts' variances and the drift to come, as they load on both). cover: [forecasts, those whose count falls inside
    the forecast's central 95%, the sum of their squared z]. An honest filter: 95% inside, a mean squared z of 1."""
    rows, M, etas, s = entry
    L, snaps = W.L, {}
    vol = side.get('vol')

    def tr(i, r, st):
        if i + 1 >= FROM and (i + 1 - FROM) % BLOCK == 0 and i + 1 + BLOCK <= len(rows):
            snaps[i + 1] = (st['a'], st['va'], dict(st['d']), dict(st['vd']), {k: list(v) for k, v in st['slopes'].items()}, vol.q if isinstance(vol, Vol) else 0.0)
        widths.append(st['va'])

    widths = []
    P = W.run(entry, dict(side, trace=tr), dirn, None, away)
    bins = [[0, 0.0, 0] for _ in range(BINS)]
    for pp, r in zip(P, rows):
        b = bins[min(BINS - 1, int(pp * BINS))]
        b[0] += 1
        b[1] += pp
        b[2] += r['y']
    # the forecasts: W.run left the row's pooled side, the direction and the time away set as this way reads them
    q0, q1 = side.get('q') or (0.0, 0.0)
    kappa = away[1] if away else 0.0
    vu0 = M['sd'].get('pu', 0.0) ** 2
    facs = W.facs(s)
    cover = [0, 0, 0.0]
    for c, (a, va, d, vd, slopes, vq) in snaps.items():
        blk = rows[c : c + BLOCK]
        ws = {k: W.weight(k) for k in slopes}
        mu, d1, add, seen, cum, nu = [], [], [], {}, 0.0, []
        for r in blk:
            u = r['u']
            cum += q0 + vq + kappa * r['lg']
            seen[u] = seen.get(u, 0) + 1
            nu.append(seen[u])
            Vk = va + cum + vd.get(u, vu0) + q1 * seen[u] + sum(v[1] * ws[k](r) ** 2 for k, v in slopes.items())
            m = L.pooled_eta(r, M, facs) + a + d.get(u, 0.0) + sum(v[0] * ws[k](r) for k, v in slopes.items())
            sc = math.sqrt(1 + math.pi * Vk / 8)
            sg, g = L.sig(m / sc), r['g']
            mu.append(g + (1 - g) * sg)
            d1.append((1 - g) * sg * (1 - sg) / sc)
            add.append(cum)
        def cv(i, j):
            ri, rj = blk[i], blk[j]
            c = va + add[min(i, j)] + sum(v[1] * ws[k](ri) * ws[k](rj) for k, v in slopes.items())
            # two answers on one unit also share the unit's own variance and the unit drift added through the earlier one
            return c + vd.get(ri['u'], vu0) + q1 * nu[min(i, j)] if ri['u'] == rj['u'] else c

        z = (sum(r['y'] for r in blk) - sum(mu)) / math.sqrt(count_var(mu, d1, cv))
        cover[0] += 1
        cover[1] += abs(z) <= 1.96
        cover[2] += z * z
    past = widths[FROM:]
    return {'loss': mean([L.logloss(pp, r['y']) for pp, r in zip(P, rows)]), 'P': P, 'bins': bins, 'cover': cover, 'band': 1.96 * POINTS * mean([math.sqrt(v) for v in past]) if past else None}


def q3(W, clock, jobs):
    players = sorted({p for s in W.subjects for p in W.test[s]})
    WORLD[0] = W
    if jobs > 1:
        import multiprocessing

        with multiprocessing.get_context('fork').Pool(jobs) as pool:
            res = dict(pool.imap_unordered(held_out, players))
    else:
        res = dict(held_out(p) for p in players)
    if time.time() - clock > BUDGET:
        raise TimeoutError
    out = {}
    for s in W.subjects:
        test = W.test[s]
        o = out[s] = {'test': len(test), 'answers': [len(W.H[(s, p)]) for p in test]}
        o['arms'] = {a: [res[p]['subjects'][s]['arms'][a] for p in test] for a in ARMS}
        o['numbers'] = {
            'subject': [res[p]['subjects'][s]['subject'] for p in test],
            'shared': [res[p]['numbers']['shared'] for p in test],
            'vol': [res[p]['numbers']['vol'] for p in test],
            'vol_last': [res[p]['subjects'][s]['vol_last'] for p in test],
            'dir': [res[p]['numbers']['dir'] for p in test],
            'vol15': [res[p]['numbers']['vol15'] for p in test],
            'shared_re': [res[p]['numbers']['shared_re'] for p in test],
            'vol15_last': [res[p]['subjects'][s]['vol15_last'] for p in test],
            'stable': [res[p]['numbers']['stable'] for p in test],
            'stable2': [res[p]['numbers']['stable2'] for p in test],
        }
        # the honesty of each arm's uncertainty: calibration by tenths of predicted chance, pooled over the test players'
        # answers (gap: the mean absolute right minus expected over the bins; bias: right minus expected overall); the
        # forecasts' coverage (pooled, and the mean of the players' own) and mean squared z; the band's mean half-width
        o['honest'] = {}
        for a in ARMS:
            H = [res[p]['subjects'][s]['honest'][a] for p in test]
            bins = [[sum(h['bins'][b][k] for h in H) for k in range(3)] for b in range(BINS)]
            n = sum(b[0] for b in bins)
            cov = [sum(h['cover'][k] for h in H) for k in range(3)]
            own = [h['cover'][1] / h['cover'][0] for h in H if h['cover'][0]]
            o['honest'][a] = {
                'gap': sum(abs(b[2] - b[1]) for b in bins) / n,
                'bias': sum(b[2] - b[1] for b in bins) / n,
                'forecasts': cov[0],
                'coverage': cov[1] / cov[0] if cov[0] else None,
                'coverage_players': mean(own) if own else None,
                'players': len(own),
                'z2': cov[2] / cov[0] if cov[0] else None,
                'band': mean([h['band'] for h in H if h['band'] is not None]),
            }
        rc = [res[p]['subjects'][s]['recall'] for p in test]
        o['recall'] = {'answers': sum(x[0] for x in rc), 'players': sum(1 for x in rc if x[0]), 'gain_nats': sum(x[1] for x in rc), **{k: v for k, v in paired(W.L, [x[1] / x[2] for x in rc]).items() if k != 'gains'}}
        o.update(judge(W.L, o['arms']))
        print(s, 'q3', {a: round(mean(v), 5) for a, v in o['arms'].items()}, [(c['a'], c['b'], round(c['mean'], 5), c['p_adj']) for c in o['primary']], flush=True)
    return out


def judge(L, arms):
    """The gate on the arms' per-player losses: the primary family under step-down max-T, the others beside."""
    gains = lambda a, b: [y - x for x, y in zip(arms[a], arms[b])]
    prim = [{'a': a, 'b': b, **paired(L, gains(a, b))} for a, b in PRIMARY]
    _, _, adj = L.maxt([c['gains'] for c in prim])
    for c, pa in zip(prim, adj):
        c['p_adj'] = pa
        c['passes'] = len(c['gains']) >= L.RULE['min_players'] and c['mean'] > 0 and pa <= L.RULE['alpha']
    beside = [{'a': a, 'b': b, **paired(L, gains(a, b))} for a, b in BESIDE]
    late = [{'a': a, 'b': b, **paired(L, gains(a, b))} for a, b in LATE]
    out = {'primary': prim, 'beside': beside, 'late': late}
    for arm, fam, beside2 in (('stable', STABLE, STABLE_BESIDE), ('stable2', STABLE2, STABLE2_BESIDE)):
        if arm not in arms:
            continue
        st = [{'a': a, 'b': b, **paired(L, gains(a, b))} for a, b in fam]
        _, _, adj = L.maxt([c['gains'] for c in st])
        for c, pa in zip(st, adj):
            c['p_adj'] = pa
            c['passes'] = len(c['gains']) >= L.RULE['min_players'] and c['mean'] > 0 and pa <= L.RULE['alpha']
        out[arm] = st
        out[arm + '_beside'] = [{'a': a, 'b': b, **paired(L, gains(a, b))} for a, b in beside2]
    return out


def not_worse(c):
    return c['mean'] >= 0 or c['p2'] > 0.05


def recommend(S):
    """The rule of the note's 1.6 on the subjects' comparisons: {arm, why}."""
    find = lambda o, a, b: next(c for k in ('primary', 'beside', 'stable', 'stable_beside', 'stable2', 'stable2_beside') for c in o.get(k, []) if c['a'] == a and c['b'] == b)
    ok = {}
    for arm in ('vol', 'dir') + tuple(x for x in ('stable', 'stable2') if all(x in o for o in S.values())):
        vs = [(find(o, arm, 'subject'), find(o, arm, 'shared')) for o in S.values()]
        passes = lambda c: c.get('passes', c['mean'] > 0 and c['p1'] <= 0.05)
        ok[arm] = any(passes(a) for a, _ in vs) and all(not_worse(a) for a, _ in vs) and any(passes(b) for _, b in vs) and all(not_worse(b) for _, b in vs)
    # Pierre's model is the primary candidate since his words of 14:24 (14:47 for its two time scales): when a form of
    # it qualifies by the same rule, it is taken, the later form first
    for arm in ('stable2', 'stable'):
        if ok.get(arm):
            return {'arm': arm, 'why': 'passes against subject and shared in a subject, not worse in the other'}
    if ok['vol'] and ok['dir']:
        return {'arm': 'dir' if any(find(o, 'dir', 'vol')['passes'] for o in S.values()) else 'vol', 'why': 'both learned arms qualify'}
    if ok['vol'] or ok['dir']:
        return {'arm': 'vol' if ok['vol'] else 'dir', 'why': 'passes against subject and shared in a subject, not worse in the other'}
    bad = [s for s, o in S.items() if not not_worse(find(o, 'shared', 'subject'))]
    if bad:
        return {'arm': None, 'why': 'shared is worse than subject beyond chance in ' + ', '.join(bad)}
    return {'arm': 'shared', 'why': 'no learned arm qualifies; shared is not worse than subject in any subject'}


# ---- Added on Pierre's words of 2026-12-11 14:47 (the note's section 2): the first answers back after a break.
GAPS = (('30 minutes to a day', 0.0, 1.0), ('1 to 7 days', 1.0, 7.0), ('7 days or more', 7.0, None))
BACK = ((0, 5), (5, 10), (10, 20), (20, 40))  # the answers since the return
WEAK = 10  # a unit the player has answered fewer times than this is weakly known


def breaks(W):
    """Right minus expected on the first answers back after a break (30 minutes or more without an answer), under the
    no-drift filter, each test player left out: by the break's length (GAPS), the answers since the return (BACK) and
    how well the unit is known (under WEAK answers on it, or more). Each cell: the players with 5 answers or more in it,
    the mean over them of their own mean, its standard error, the answers, and their share right."""
    out = {}
    for s in W.subjects:
        per = []
        for p in W.test[s]:
            e = W.entry(s, p, p)
            per.append([(r, r['y'] - x) for r, x in zip(e[0], W.run(e, {'q': (0.0, 0.0)}))])
        cells = []
        for name, lo, hi in GAPS:
            for b0, b1 in BACK:
                for strength in ('all', 'weak', 'strong'):
                    f = lambda r: r['bd'] > 0 and r['bd'] >= lo and (hi is None or r['bd'] < hi) and b0 <= r['kb'] < b1 and (strength == 'all' or (r['nu'] < WEAK) == (strength == 'weak'))
                    own = [mean([d for r, d in rows if f(r)]) for rows in per if sum(1 for r, _ in rows if f(r)) >= 5]
                    ys = [r['y'] for rows in per for r, _ in rows if f(r)]
                    m = mean(own) if own else None
                    cells.append({'gap': name, 'back': [b0, b1], 'units': strength, 'players': len(own), 'mean': m, 'se': math.sqrt(sum((x - m) ** 2 for x in own) / (len(own) - 1) / len(own)) if len(own) > 1 else None, 'answers': len(ys), 'right': mean(ys) if ys else None})
        out[s] = {'cells': cells, 'returns': {name: sum(1 for rows in per for r, _ in rows if r['kb'] == 0 and r['bd'] >= lo and (hi is None or r['bd'] < hi) and r['bd'] > 0) for name, lo, hi in GAPS}}
        print(s, 'breaks', out[s]['returns'], [(c['gap'][:6], c['back'][0], c['units'], c['players'], None if c['mean'] is None else round(c['mean'], 3)) for c in cells if c['units'] == 'all'], flush=True)
    return out


# ---- Added on Pierre's words of 2026-12-11 14:22 (the note's section 2): how far a few misses move a settled level.
LONG = 500  # a long history: this many answers the fit reads; the level is read past them
RUN = 20  # the window of answers a fall is read over
SERVED = {'coral': 0.000347 / 1.175**2, 'fish': 0.00158}  # today's served drifts, on the fit's scale (the corals': over k squared)


def swing(W, numbers):
    """For each long history, under each way to set the drift: what one miss and one right answer move the level by
    past the LONG-th answer (the mean, in points shown), the largest fall of the level over RUN consecutive answers
    there with the misses in that window, the band at the last answer, and the last day's answers (their number, their
    misses, the level's change from its start to its lowest point and to its end). numbers: question 3's record, whose
    vol15 and dir numbers of each player come from the other players."""
    out = {}
    for s in W.subjects:
        fixed_q = numbers['q1']['subjects'][s]['fixed']
        every = numbers['q1']['every_subject']
        q3s = numbers['q3']['subjects'][s]
        out[s] = []
        for k, p in enumerate(W.test[s]):
            entry = W.entry(s, p, p)
            rows = entry[0]
            if len(rows) < LONG:
                continue
            v15, dn, sh = q3s['numbers']['vol15'][k], q3s['numbers']['dir'][k], q3s['numbers']['shared'][k]
            sb = q3s['numbers']['stable'][k]
            ways = {
                'served': ({'q': (SERVED[s], 0.0)}, None, None),
                'subject_fitted': ({'q': tuple(fixed_q['players_100']['every'])}, None, None),
                'refit_1911': ({'q': ({'coral': 0.00408, 'fish': 0.000148}[s], 0.0)}, None, None),
                'shared_answers': ({'q': tuple(every['answers'])}, None, None),
                'shared_replay': ({'q': (1e-4, 0.0)}, None, None),
                'none': ({'q': (0.0, 0.0)}, None, None),
                'vol15': ({'q': (0.0, sh[1]), 'vol': Vol(v15[0], v15[1], PERIOD)}, None, None),
                'vol15+dir': ({'q': (0.0, sh[1]), 'vol': Vol(v15[0], v15[1], PERIOD)}, tuple(dn), None),
                'stable': ({'q': (0.0, 0.0)}, tuple(sb[:3]), tuple(sb[3:])),
                'stable2': ({'q': (0.0, 0.0)}, tuple(q3s['numbers']['stable2'][k][:3]), (0.0, 0.0) + tuple(q3s['numbers']['stable2'][k][3:])),
            }
            day = lambda r: (r['row'][1] or 0) // DAY
            last = [r['i'] for r in rows if day(r) == day(rows[-1])]
            h = {'answers': len(rows), 'right_share_past': mean([r['y'] for r in rows[LONG:]]), 'last_day': {'answers': len(last), 'misses': sum(1 - rows[i]['y'] for i in last)}, 'ways': {}}
            for name, (side, dirn, away) in ways.items():
                lv = []
                # the level shown: the filter's level, less what time away has taken from it so far (stable)
                lam = away[0] if away else 0.0
                W.run(entry, dict(side, trace=lambda i, r, st: lv.append(((st['a'] - lam * r['cg']) * POINTS, st['va']))), dirn, None, away)
                a = [0.0] + [x[0] for x in lv]  # the level before answer i is a[i], after it a[i + 1]
                miss = [a[i + 1] - a[i] for i in range(LONG, len(rows)) if not rows[i]['y']]
                right = [a[i + 1] - a[i] for i in range(LONG, len(rows)) if rows[i]['y']]
                falls = [(a[i + RUN] - a[i], i) for i in range(LONG, len(rows) - RUN + 1)]
                worst = min(falls) if falls else (None, None)
                h['ways'][name] = {
                    'per_miss': mean(miss) if miss else None,
                    'per_right': mean(right) if right else None,
                    'worst_fall': worst[0],
                    'worst_fall_misses': sum(1 - rows[i]['y'] for i in range(worst[1], worst[1] + RUN)) if falls else None,
                    'band': 1.96 * math.sqrt(lv[-1][1]) * POINTS,
                    'last_day': [min(a[i + 1] for i in last) - a[last[0]], a[last[-1] + 1] - a[last[0]]],
                }
            out[s].append(h)
            print(s, 'swing', len(rows), {k: (round(v['per_miss'], 1), round(v['worst_fall'], 0)) for k, v in h['ways'].items()}, flush=True)
    return out


# ---- Added on Pierre's words of 2026-12-11 14:25 (the note's section 2): is the band honest where the true level is
# known? A simulation of the filter on our own made-up players (rule L11: it decides what follows from each rule, and
# nothing about real players). Not the rated world (tools/ratedworld.js), whose players go through the game's state.
SIM = {'players': 40, 'answers': 800, 'units': 20, 'from': 100, 'seed': 485, 'rise': (0.85, 0.3, 10.0), 'walk': 0.001}


def sim(numbers):
    """Players of known level through the filter, under each way to set the drift with the numbers the real log gave
    (the medians over question 3's held-out sets). Three kinds: stable (a constant level), learner (each unit rises as
    it is practised, by the player's own amount), mover (a level that walks, SIM walk per answer). Units open as the
    game paces them (4, then 3 more every 15 answers); questions near the aim. After each answer past SIM from: the
    filter's estimate of the player on the unit just asked against the truth. Per way and kind: how often the truth is
    inside the 95% band (coverage), the band's mean half-width and the mean absolute error, in points."""
    W = World()
    L, rng = W.L, random.Random(SIM['seed'])
    M = {'sd': {'player': 0.8, 'pu': 0.4}, 'fixed': [0.0], 'effects': {}}
    med = lambda rows, k: sorted(x[k] for x in rows)[len(rows) // 2]
    N = [x for s in numbers['q3']['subjects'].values() for x in s['numbers']['stable']]
    V15 = [x for s in numbers['q3']['subjects'].values() for x in s['numbers']['vol15']]
    SR = [x for s in numbers['q3']['subjects'].values() for x in s['numbers']['shared_re']]
    stable = tuple(med(N, k) for k in range(3))
    ways = {
        'none': (lambda: {'q': (0.0, 0.0)}, None),
        'shared_replay': (lambda: {'q': (1e-4, 0.0)}, None),
        'shared_re': (lambda: {'q': (med(SR, 0), 0.0)}, None),
        'served_fish': (lambda: {'q': (SERVED['fish'], 0.0)}, None),
        'refit_coral': (lambda: {'q': (0.00408, 0.0)}, None),
        'vol15': (lambda: {'q': (0.0, 0.0), 'vol': Vol(med(V15, 0), med(V15, 1), PERIOD)}, None),
        'stable': (lambda: {'q': (0.0, 0.0)}, stable),
    }
    out = {'numbers': {'stable': list(stable), 'vol15': [med(V15, 0), med(V15, 1)], 'shared_re': med(SR, 0)}, 'kinds': {}}
    for kind in ('stable', 'learner', 'mover'):
        acc = {w: [0, 0, 0.0, 0.0] for w in ways}
        for _ in range(SIM['players']):
            a, dev, amp = rng.gauss(0, 0.8), [rng.gauss(0, 0.4) for _ in range(SIM['units'])], rng.gauss(SIM['rise'][0], SIM['rise'][1])
            rise = lambda n: amp * (1 - 0.5 ** (n / SIM['rise'][2])) if kind == 'learner' else 0.0
            rows, truth, seen = [], [], [0] * SIM['units']
            for i in range(SIM['answers']):
                if kind == 'mover':
                    a += rng.gauss(0, math.sqrt(SIM['walk']))
                u = rng.randrange(min(SIM['units'], 4 + 3 * (i // 15)))
                side = a + dev[u] + rise(seen[u])
                item = side - 1.0 + rng.gauss(0, 0.7)
                rows.append({'p': 'made-up', 'u': f'u{u}', 'fmt': 'k4', 'g': 0.25, 'y': int(rng.random() < 0.25 + 0.75 * L.sig(side - item)), 'nu': seen[u], 'cg': 0.0, 'lg': 0.0})
                seen[u] += 1
                truth.append(a + dev[u] + rise(seen[u]))  # the player on this unit at its next answer
                rows[-1]['item'] = item
            entry = (rows, M, [-r['item'] for r in rows], 'made-up')
            for w, (mk, dirn) in ways.items():
                A = acc[w]

                def tr(i, r, st, A=A, dirn=dirn):
                    if i < SIM['from']:
                        return
                    est, var = st['a'] + st['d'][r['u']], st['va'] + st['vd'][r['u']]
                    if dirn:
                        wt = 1 - W.dir['rho'] ** (r['nu'] + 1)
                        sl = st['slopes'].get('slope:dir', [0.0, 0.0])
                        est, var = est + (dirn[0] + sl[0]) * wt, var + sl[1] * wt * wt
                    err = est - truth[i]
                    A[0] += 1
                    A[1] += abs(err) <= 1.96 * math.sqrt(var)
                    A[2] += 1.96 * math.sqrt(var) * POINTS
                    A[3] += abs(err) * POINTS

                W.run(entry, dict(mk(), trace=tr), dirn)
        out['kinds'][kind] = {w: {'coverage': A[1] / A[0], 'band': A[2] / A[0], 'error': A[3] / A[0]} for w, A in acc.items()}
        print('sim', kind, {w: (round(v['coverage'], 3), round(v['band'])) for w, v in out['kinds'][kind].items()}, flush=True)
    return out


# ---- Question 4: the computed guess's runs (rewrite-pr7/replay.js reports).
GUESS_ARMS = ['state', 'guess', 'level', 'dev', 'rev', 'pooled', 'classes', 'today', 'logged']


def power(d, delta, rng):
    """The share of resamples of the players' gains, recentred on a true mean delta, where the one-sided sign-flip
    test is at 5%. Each resample's test is read by the normal approximation of its sign-flip distribution (the sum of
    the gains over the root of their sum of squares), not by every pattern: 10,000 exact tests would not fit the clock."""
    n, m = len(d), mean(d)
    c = [x - m + delta for x in d]
    hit = 0
    for _ in range(POWER['draws']):
        b = [c[rng.randrange(n)] for _ in range(n)]
        tot, ss = sum(b), sum(x * x for x in b)
        if tot > 0 and ss > 0 and 0.5 * math.erfc(tot / math.sqrt(2 * ss)) <= 0.05:
            hit += 1
    return hit / POWER['draws']


def q4(L, reports):
    out = {}
    window = {}
    data = {name: json.load(open(f))['subjects'] for name, f in reports}
    for name, S in data.items():
        if name.startswith('window'):
            for s, o in S.items():
                window.setdefault(s, set()).update(r[0] for r in o.get('perPlayer') or [])
    for name, S in data.items():
        out[name] = {}
        for s, o in S.items():
            rows = sorted(o.get('perPlayer') or [], key=lambda r: (-r[1], r[0]))
            rows = [r for r in rows if r[1] and all(isinstance(x, (int, float)) for x in r[2:])]
            if len(rows) < L.RULE['min_players']:
                out[name][s] = {'verdict': o.get('verdict') or L.CANNOT_TELL, 'players': len(rows)}
                continue
            col = lambda a: [r[2 + GUESS_ARMS.index(a)] for r in rows]
            st = col('state')
            res = {'judged': o.get('judged'), 'answers': [r[1] for r in rows], 'state': mean(st)}
            rng = random.Random(POWER['seed'])
            for arm in ('classes', 'guess', 'pooled'):
                d = [a - b for a, b in zip(st, col(arm))]
                c = paired(L, d)
                c['passes'] = c['mean'] > 0 and c['p1'] <= L.RULE['alpha']
                c['in_window'] = [r[0] in window.get(s, set()) for r in rows]
                inw, add = [x for x, r in zip(d, rows) if r[0] in window.get(s, set())], [x for x, r in zip(d, rows) if r[0] not in window.get(s, set())]
                c['split'] = {'in_window': {k: v for k, v in paired(L, inw).items() if k != 'gains'}, 'added': {k: v for k, v in paired(L, add).items() if k != 'gains'}}
                # added after the first run was read (exploratory): the players the judge reads at least RULE's 100
                # answers of (a test player has 100 answers the fit reads; the judge may read fewer of them), and the
                # players' count alone (a sign test: the share of 2^n outcomes with as many players better or more)
                c['judged_100'] = {k: v for k, v in paired(L, [x for x, r in zip(d, rows) if r[1] >= L.RULE['min_answers']]).items() if k != 'gains'}
                nz = c['better'] + c['worse']
                c['sign_test'] = sum(math.comb(nz, k) for k in range(c['better'], nz + 1)) / 2**nz if nz else None
                if arm == 'classes':
                    pw = power(d, POWER['gain'], rng)
                    lo, hi = 0.0, 0.2
                    for _ in range(14):
                        mid = (lo + hi) / 2
                        if power(d, mid, rng) < POWER['target']:
                            lo = mid
                        else:
                            hi = mid
                    c['power'] = {'at': POWER['gain'], 'share': pw, 'gain_for_80': hi, 'sd': math.sqrt(sum((x - c['mean']) ** 2 for x in d) / (len(d) - 1))}
                res[arm] = c
            out[name][s] = res
    return out


# ---- The record and its check (standard library only).
LABEL = re.compile(r'"[DP]\d+"')


def close(a, b):
    return a == b or (isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b)))


def check(path=RESULTS):
    L = levelfit()
    text = open(path).read()
    R = json.loads(text)
    bad = []
    if LABEL.search(text):
        bad.append('a player label in the record')
    if R.get('rule') != L.RULE:
        bad.append("the record's rule is not levelfit.py's RULE")

    def same(c, where):
        d = c.get('gains') or []
        if len(d) < 2:
            return
        ref = paired(L, d)
        for k in ('mean', 'better', 'worse', 'p1', 'p2'):
            if k in c and not close(c[k], ref[k]):
                bad.append(f'{where}: {k} recorded {c[k]}, its gains give {ref[k]}')

    q3r = R.get('q3') or {}
    for s, o in (q3r.get('subjects') or {}).items():
        n = o['test']
        if any(len(v) != n for v in o['arms'].values()):
            bad.append(f'q3 {s}: not one loss per test player')
        again = judge(L, o['arms'])
        for kind in ('primary', 'beside', 'late', 'stable', 'stable_beside', 'stable2', 'stable2_beside'):
            for c, ref in zip(o.get(kind, []), again.get(kind, [])):
                for k in ('mean', 'better', 'worse', 'p1', 'p2', 'p_adj', 'passes'):
                    if k in ref and not close(c.get(k), ref[k]):
                        bad.append(f'q3 {s} {c["a"]} over {c["b"]}: {k} recorded {c.get(k)}, the arms give {ref[k]}')
    if q3r.get('subjects'):
        ref = recommend(q3r['subjects'])
        if q3r.get('recommendation') != ref:
            bad.append(f'q3: the recommendation recorded is not what the rule gives ({ref})')
    for s, o in ((R.get('q2') or {}).get('subjects') or {}).items():
        same(o['M1'], f'q2 {s} M1')
        for k, c in o['M1_by_last'].items():
            same(c, f'q2 {s} M1 {k}')
        for k, c in o['M2'].items():
            same(c, f'q2 {s} M2 {k}')
    for s, o in ((R.get('q1') or {}).get('subjects') or {}).items():
        if len(o['histories']) != o['test']:
            bad.append(f'q1 {s}: not one history per test player')
        for h in o['histories']:
            if h['own']['asks'] != (h['own']['gain'] >= ASKS):
                bad.append(f'q1 {s}: a history asks for a drift against its own gain')
    for name, S in ((R.get('q4') or {}).get('runs') or {}).items():
        for s, o in S.items():
            for arm in ('classes', 'guess', 'pooled'):
                if arm in o:
                    same(o[arm], f'q4 {name} {s} {arm}')
                    if o[arm]['passes'] != (o[arm]['mean'] > 0 and o[arm]['p1'] <= L.RULE['alpha']):
                        bad.append(f'q4 {name} {s} {arm}: the verdict is not the rule\'s')
    for b in bad:
        print('✗', b)
    if not bad:
        print(f'✓ {os.path.relpath(path, REPO)}: every recorded comparison gives its figures again; no player label')
    return 1 if bad else 0


def record(path, key, value, W=None):
    R = json.load(open(path)) if os.path.exists(path) else {'v': 1}
    L = W.L if W else levelfit()
    R['rule'] = L.RULE
    R['declared'] = {'grid': GRID, 'asks': ASKS, 'carrier': CARRIER, 'after': AFTER, 'start': START, 'windows': list(WINDOWS), 'min_returns': MIN_RETURNS, 'contrast': list(CONTRAST), 'bounds': {k: list(v) for k, v in BOUNDS.items()}, 'primary': [list(x) for x in PRIMARY], 'power': POWER}
    if W:
        R['log'] = W.log
    R[key] = value
    with open(path, 'w') as f:
        json.dump(R, f, indent=1)
        f.write('\n')


def main(argv):
    opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
    if argv[:1] == ['--check']:
        return check(argv[1] if len(argv) > 1 else RESULTS)
    out = opt('--out', RESULTS)
    if argv[:1] == ['sim']:
        record(out, 'sim', {'declared': SIM, **sim(json.load(open(out)))})
        return 0
    if argv[:1] == ['q4']:
        reports = [a.split('=', 1) for a in argv[1:] if '=' in a and not a.startswith('--')]
        record(out, 'q4', {'runs': q4(levelfit(), reports)})
        return 0
    if argv[:1] != ['run'] or len(argv) < 3 or opt('--part') not in ('q1', 'q2', 'q3', 'swing', 'breaks'):
        print(__doc__)
        return 2
    L = levelfit()
    if not L.outside_repo(argv[1]) or not L.outside_repo(argv[2]):
        print('the export and the folds stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree485/drift.py')
    clock, part = time.time(), opt('--part')
    W = World(argv[1], argv[2])
    try:
        if part == 'q1':
            S, every = q1(W, clock)
            res = {'subjects': S, 'every_subject': every}
            # today's served drifts and REE-478's refit's, on the fit's scale (the corals' served 0.000347 is on the state's,
            # 1.175 squared times the fit's: REE-474's note), then this run's
            band(res, {'served_coral': 0.000347 / 1.175**2, 'served_fish': 0.00158, 'refit_coral': 0.00408, 'refit_fish': 0.000148, 'replay_shared': 1e-4, **{k: every[k][0] for k in ('answers', 'players_100', 're_' + str(CONTRAST[0]))}, **{'subject_' + s: S[s]['fixed']['players_100']['every'][0] for s in S}})
        elif part == 'q2':
            res = {'subjects': q2(W, clock)}
        elif part == 'breaks':
            res = {'subjects': breaks(W)}
        elif part == 'swing':
            res = {'subjects': swing(W, json.load(open(out))), 'long': LONG, 'run': RUN}
        else:
            S = q3(W, clock, int(opt('--jobs', '1')))
            res = {'subjects': S, 'recommendation': recommend(S)}
    except TimeoutError:
        res = {'verdict': L.CANNOT_TELL, 'why': "stopped by the clock (rule L11's cap)"}
    res['seconds'] = round(time.time() - clock, 1)
    record(out, part, res, W)
    print(part, 'done in', res['seconds'], 's')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
