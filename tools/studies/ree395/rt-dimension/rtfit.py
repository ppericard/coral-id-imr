#!/usr/bin/env python3
"""REE-406 (part of REE-395): response time and enlarging a photo as observed variables of the player state.

    python3 tools/studies/ree395/rt-dimension/rtfit.py <export.json> [--results <results.json>] [--subject <id>] [--jobs N]
    python3 tools/studies/ree395/rt-dimension/rtfit.py --selftest

Read-only and offline (tools/studies/ree395/rt-dimension/README.md). It reads the export of prep.js (outside the
repository, rule D2) and prints aggregates only; --results writes the aggregates the note quotes (no device label).
Standard library only.

The model (the note's section 3). PR 6's state (core/ability.js stateStep) is kept as it is: a part is [mean, variance],
the chance of a right answer is g + (1 - g) R sig(eta), one answer gives one surprise shared by the variances. This
tool adds a second observed variable to the same answer, with its own likelihood, and one joint update of every part:

  seconds   log seconds = mu(format cell, outcome) + pace(player) + intensity(unit) + intensity(photos)
                          - L(outcome) eta + noise
            noise: Huber's least-favourable density (a normal centre, exponential tails), scale sigma
  enlarged  logit P(enlarged) = base + habit(player) + propensity(photos) - gamma (eta - its mean)

eta is the same sum of parts as the answer's. With A the loadings of the parts on the two observations, D their
variances and W the observations' informations, the parts move by D A (I - M B) g and lose diag(D A M A' D), B = A' D A,
M = W^1/2 (I + W^1/2 B W^1/2)^-1 W^1/2: with the answer alone this is stateStep to the last digit (checked at each run
against PR 6's own replay, CHECK below).

Declared before the real run (RULE; the note's section 2 repeats them):
  - players are the unit (rule L12), the device their stand-in; a test player has 100 answers the fit reads (PR 5);
  - every estimated number of a test player's model comes from the other players: the pooled side (PR 6's fold), the
    process noises (PR 6), the time side (the cell means, sigma, the spreads, the pace's noise: the other players' own
    one-step-ahead likelihood of their seconds) and each link (the value that predicts the other players' next answers
    best, 0 tried too);
  - the acceptance test is the fit's (rewrite-pr5/levelfit.py as PR #1832 writes it): the gain is a test player's mean
    next-answer log-loss without the part minus with it; a part is on when the mean gain over the players is positive
    and the one-sided sign-flip test over the players, corrected within its family by Westfall and Young's step-down
    max-T over the same sign patterns, is at 5%; within a family the selection is forward (every open part is tested on
    the same base, the passing one with the smallest adjusted p switches on, the others are tested again on top of it);
  - the families:
      time side   U  the unit's own time intensity      } judged on the test players' seconds: the one-step-ahead
                  P  each photo's own time intensity    } negative log-likelihood without it minus with it
      time links  R  a right answer's seconds move the ability (L_right >= 0)
                  W  a wrong answer's seconds move it, with their own sign (L_wrong, either sign)
                  X  a unit's or a photo's time intensity counts as difficulty (kappa >= 0; only with U or P on)
      enlarging   E  enlarging moves the ability (gamma >= 0), against the player's own habit
                  EX a photo's enlarging propensity counts as difficulty (kappa_e >= 0), judged on the answers
  - the time channel reads an answer with seconds, a name chosen (not typed) and no photo enlarged (an enlarged
    answer's seconds hold the time spent enlarged); typed answers are counted apart;
  - fewer than 5 test players, or (enlarging) fewer than 5 test players with 10 enlarged answers: the measure cannot tell.
"""
import json
import math
import os
import random
import sys
from collections import defaultdict
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))

RULE = {
    'min_answers': 100,  # PR 5's test player
    'min_players': 5,  # fewer: the measure cannot tell (rule L11's default gate)
    'alpha': 0.05,  # one-sided, corrected within a family (PR 5's convention)
    'correction': 'step-down max-T',  # PR #1832's (Pierre, 2026-12-08 05:17, as that PR quotes him)
    'min_enlarged': 10,  # a test player informs the enlarging family from this many enlarged answers
    'families': {'time side': ['U', 'P'], 'time links': ['R', 'W', 'X'], 'enlarging': ['E', 'EX']},
}
HUBER = 1.345  # Huber's constant (95% efficiency at the normal): the time noise's tails, a convention
LN = math.pi / 8  # core.js ST_LN
SD_FLOOR = 0.02  # Q316's boundary (PR 5, PR 6)
SIGN = {'unit': -1, 'species': -1, 'fmt': 1, 'mem': 1}  # rewrite-pr6/replay.js SIGN
MIN_CELL = 20  # a format cell has its own mean time from this many answers, else the outcome's mean
LINK_BOUNDS = (-2.5, 0.0)  # log10 of a link's size, searched as PR 6 searches its noises; 0 is tried too
CHECK = 2e-4  # the largest difference allowed between this tool's state and PR 6's replay, on a chance
KAPPA_HI = None  # --explore-kappa N: the upper bound of log10 kappa in an exploratory run (the declared one: LINK_BOUNDS)
LINK = {'R': 'LR', 'W': 'LW', 'X': 'kap', 'E': 'gam', 'EX': 'kap'}
BOTH = {'W'}  # the links searched on both signs


def sig(x):
    if x >= 0:
        return 1.0 / (1.0 + math.exp(-x))
    e = math.exp(x)
    return e / (1.0 + e)


def r4(x):
    return math.floor(x * 1e4 + 0.5) / 1e4


def logloss(p, y):
    p = min(1 - 1e-12, max(1e-12, p))
    return -math.log(p if y else 1 - p)


def mean(a):
    return sum(a) / len(a) if a else float('nan')


# ---- The test over the players and its correction within a family: PR #1832's (levelfit.py sign_patterns, t_of,
# at_least, maxt), copied while that PR is open; exact here (at most 16 test players).
TQ = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12]


def sign_patterns(n):
    return [[1 - 2 * ((k >> i) & 1) for i in range(n)] for k in range(2 ** n)]


def t_of(total, n, ss):
    m = total / n
    v = ss / n - m * m
    if v <= ss / n * 1e-12:
        return 0.0 if m == 0 else math.copysign(math.inf, m)
    return m * math.sqrt((n - 1) / v)


def at_least(x, ref):
    if math.isinf(ref):
        return x >= ref
    return x >= ref - 1e-9 * max(1.0, abs(ref))


def maxt(G, floor=0.0):
    """Westfall and Young's step-down max-T over the parts open at one step of a family. G: one list of per-player
    gains per part. Returns (t, p, p_adj) in the order of G."""
    m, n = len(G), len(G[0])
    pats = sign_patterns(n)
    ss = [sum(x * x for x in g) for g in G]
    obs = [t_of(sum(g), n, ss[j]) for j, g in enumerate(G)]
    T = [[t_of(sum(s * x for s, x in zip(pat, g)), n, ss[j]) for j, g in enumerate(G)] for pat in pats]
    p = [sum(1 for row in T if at_least(row[j], obs[j])) / len(pats) for j in range(m)]
    order = sorted(range(m), key=lambda j: (-obs[j], j))
    adj, run = [0.0] * m, floor
    for r, j in enumerate(order):
        rest = order[r:]
        run = max(run, sum(1 for row in T if at_least(max(row[i] for i in rest), obs[j])) / len(pats))
        adj[j] = run
    return obs, p, adj


def sign_flip2(d):
    """Two-sided exact sign-flip p of the mean of d."""
    n = len(d)
    obs = abs(sum(d))
    return sum(1 for pat in sign_patterns(n) if abs(sum(s * x for s, x in zip(pat, d))) >= obs - 1e-12) / 2 ** n


def paired(d):
    n = len(d)
    if n < 2:
        return {'players': n}
    m = mean(d)
    se = math.sqrt(sum((x - m) ** 2 for x in d) / (n - 1) / n)
    t = TQ[min(n - 1, len(TQ) - 1)]
    return {'players': n, 'mean': m, 'ci95': [m - t * se, m + t * se], 'p': sign_flip2(d), 'p1': maxt([list(d)])[1][0],
            'better': sum(x > 0 for x in d), 'worse': sum(x < 0 for x in d)}


def forward(cands, gains_of):
    """The fit's forward selection within one family. gains_of(on, open) -> {part: per-player gains on top of the parts
    on}, or None for a part that cannot be tested on that base. Returns (the parts on, the steps)."""
    on, steps, floor, left = [], [], 0.0, list(cands)
    while left:
        G = gains_of(list(on), list(left))
        live = [c for c in left if G.get(c)]
        if not live:
            steps.append({'on': None, 'tested': [{'part': c, 'verdict': 'not testable on this base'} for c in left]})
            break
        t, p, adj = maxt([G[c] for c in live], floor)
        tested = []
        for c, tc, pc, ac in zip(live, t, p, adj):
            o = paired(G[c])
            o.update({'part': c, 'on_top_of': list(on), 't': tc, 'p1': pc, 'p_maxt': ac, 'passes': o['mean'] > 0 and ac <= RULE['alpha']})
            tested.append(o)
        ok = [o for o in tested if o['passes']]
        best = min(ok, key=lambda o: (o['p_maxt'], -o['t'])) if ok else None
        steps.append({'on': best and best['part'], 'tested': tested})
        if not best:
            break
        on.append(best['part'])
        left.remove(best['part'])
        floor = best['p_maxt']
    return on, steps


def slope(xs, ys):
    n = len(xs)
    if n < 3:
        return None
    mx, my = mean(xs), mean(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    return sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx if sxx > 1e-12 else None


def golden(f, a, b, it=10):
    G = (math.sqrt(5) - 1) / 2
    c, d = b - G * (b - a), a + G * (b - a)
    fc, fd = f(c), f(d)
    for _ in range(it):
        if fc < fd:
            b, d, fd = d, c, fc
            c = b - G * (b - a)
            fc = f(c)
        else:
            a, c, fc = c, d, fd
            d = a + G * (b - a)
            fd = f(d)
    return (c, fc) if fc < fd else (d, fd)


# ---- The filter. One player's records: root, units, pace, habit. Pooled: the fold's levels and the time nodes.
def new_player():
    return {'root': None, 'u': {}, 'sp': None, 'hab': None}


def model_of(fold, q):
    """PR 6's modelOf: the root, the two player spreads with their noises, the pooled levels over the floor (copied)."""
    return {'c': fold['c'], 'sdp': fold['sd']['player'], 'sdu': fold['sd']['pu'], 'q0': q[0], 'q1': q[1],
            'levels': [(k, SIGN.get(k, -1), fold['sd'][k], {n: list(v) for n, v in fold['nodes'][k].items()})
                       for k in fold['nodes'] if fold['sd'][k] >= SD_FLOOR]}


def rho(u):
    a = abs(u)
    return 0.5 * u * u if a <= HUBER else HUBER * a - 0.5 * HUBER * HUBER


def timed_row(r):
    return bool(r['st']) and r['sec'] is not None and r['k'] is not None and r['enl'] != 1


def step(r, P, M, fix, T=None, E=None, TN=None, out=None):
    """One answer on its parts, moved in place. T: the time side (None: off); E: the enlarging side; TN: the pooled
    nodes of that side {'tu', 'tp'} or {'ep'}. Returns the chance before the answer; out takes the diagnostics."""
    parts = []  # [ref, ay (loading on the answer), ao (loading on the second observation), q, fixed]
    if P['root'] is None:
        P['root'] = [M['c'], M['sdp'] ** 2]
    parts.append([P['root'], 1.0, 0.0, M['q0'], False])
    t, fr = r['t'], r['from']
    if fr and fr != t and fr in P['u']:
        parts.append([P['u'][fr], 1.0, 0.0, M['q1'], False])
    if t not in P['u']:
        P['u'][t] = [0.0, M['sdu'] ** 2]
    parts.append([P['u'][t], 1.0, 0.0, M['q1'], False])
    for lid, sg, sd, nodes in M['levels']:
        k = r['u'] if lid == 'unit' else r['sp'] if lid == 'species' else r['fmt'] if lid == 'fmt' else None
        if not k:
            continue
        if k not in nodes:
            if fix:
                parts.append([[0.0, sd * sd], float(sg), 0.0, 0.0, True])
                continue
            nodes[k] = [0.0, sd * sd]
        parts.append([nodes[k], float(sg), 0.0, 0.0, fix])
    npure = len(parts)
    m_pure = 0.0
    for x in parts:
        m_pure += x[1] * x[0][0]
    y = r['y']
    g = 1.0 / r['k'] if r['k'] else 0.0
    R = r['R']
    obs = None
    if T is not None:
        timed = timed_row(r)
        L = (T['LR'] if y else T['LW']) if timed else 0.0
        if timed:
            if P['sp'] is None:
                P['sp'] = [0.0, T['sd_s'] ** 2]
            parts.append([P['sp'], 0.0, 1.0, T['q_s'], False])
        if timed or T['kap']:
            w = 1.0 if timed else 0.0
            if T['sd_tu'] > 0:
                nd = TN['tu']
                if r['u'] not in nd:
                    nd[r['u']] = [0.0, T['sd_tu'] ** 2]
                parts.append([nd[r['u']], -T['kap'], w, 0.0, T['fix']])
            if T['sd_tp'] > 0 and r['ph']:
                nd = TN['tp']
                n = len(r['ph'])
                for f in r['ph']:
                    if f not in nd:
                        nd[f] = [0.0, T['sd_tp'] ** 2]
                    parts.append([nd[f], -T['kap'] / n, w / n, 0.0, T['fix']])
        if timed:
            for i in range(npure):
                parts[i][2] = -L * parts[i][1]
            mu = T['mu'].get((r['cell'], y if T['by_y'] else -1))
            if mu is None:
                mu = T['mu0'][y if T['by_y'] else -1]
            pred = mu - L * m_pure
            S = T['sig2']
            for x in parts:
                if x[2]:
                    S += x[2] * x[2] * (x[0][1] + x[3])
            for x in parts[npure:]:
                pred += x[2] * x[0][0]
            u = (math.log(r['sec']) - pred) / math.sqrt(S)
            obs = (max(-HUBER, min(HUBER, u)) * math.sqrt(S) / T['sig2'], 1.0 / T['sig2'])
            if out is not None:
                out['nll'] = rho(u) + 0.5 * math.log(S)
                out['z'] = math.log(r['sec']) - pred
    elif E is not None:
        marked = r['enl'] is not None
        if marked:
            if P['hab'] is None:
                P['hab'] = [0.0, E['sd_a'] ** 2]
            parts.append([P['hab'], 0.0, 1.0, E['q_a'], False])
        if E['sd_ep'] > 0 and r['ph'] and (marked or E['kap']):
            nd = TN['ep']
            n = len(r['ph'])
            w = 1.0 if marked else 0.0
            for f in r['ph']:
                if f not in nd:
                    nd[f] = [0.0, E['sd_ep'] ** 2]
                parts.append([nd[f], -E['kap'] / n, w / n, 0.0, E['fix']])
        if marked:
            for i in range(npure):
                parts[i][2] = -E['gam'] * parts[i][1]
            lin = E['a0'] - E['gam'] * (m_pure - E['mref'])
            V = 0.0
            for x in parts[npure:]:
                lin += x[2] * x[0][0]
                V += x[2] * x[2] * (x[0][1] + x[3])
            pe = min(1 - 1e-9, max(1e-9, sig(lin)))
            obs = (r['enl'] - pe, pe * (1 - pe))
            if out is not None:
                pp = min(1 - 1e-9, max(1e-9, sig(lin / math.sqrt(1 + LN * V))))
                out['nll'] = -math.log(pp if r['enl'] else 1 - pp)
    # the answer's own surprise (stateStep)
    m = 0.0
    V = 0.0
    for x in parts:
        if x[1]:
            m += x[1] * x[0][0]
            V += x[1] * x[1] * (x[0][1] + x[3])
    s = sig(m)
    p = min(1 - 1e-9, max(1e-9, g + (1 - g) * R * s))
    d1 = (1 - g) * R * s * (1 - s)
    gy = ((1 if y else 0) - p) * d1 / (p * (1 - p))
    hy = d1 * d1 / (p * (1 - p))
    e = g + (1 - g) * R * sig(m / math.sqrt(1 + LN * V))
    if out is not None:
        out['m'] = m_pure
        out['hy'] = hy
    if obs is None:
        den = 1 + V * hy
        for x in parts:
            if x[4]:
                continue
            v = x[0][1] + x[3]
            x[0][0] = r4(x[0][0] + x[1] * v * gy / den)
            x[0][1] = r4(v - v * v * x[1] * x[1] * hy / den)
        return e
    go, ho = obs
    b11 = b12 = b22 = 0.0
    for x in parts:
        v = x[0][1] + x[3]
        b11 += x[1] * x[1] * v
        b12 += x[1] * x[2] * v
        b22 += x[2] * x[2] * v
    det = (1 + hy * b11) * (1 + ho * b22) - hy * ho * b12 * b12
    m11, m12, m22 = hy * (1 + ho * b22) / det, -hy * ho * b12 / det, ho * (1 + hy * b11) / det
    t1, t2 = b11 * gy + b12 * go, b12 * gy + b22 * go
    c1, c2 = gy - (m11 * t1 + m12 * t2), go - (m12 * t1 + m22 * t2)
    for x in parts:
        if x[4]:
            continue
        v = x[0][1] + x[3]
        a1, a2 = x[1], x[2]
        x[0][0] = r4(x[0][0] + v * (a1 * c1 + a2 * c2))
        x[0][1] = r4(max(1e-4, v - v * v * (a1 * a1 * m11 + 2 * a1 * a2 * m12 + a2 * a2 * m22)))
    return e


def by_player(rows):
    d = defaultdict(list)
    for r in rows:
        d[r['p']].append(r)
    return d


def replay(rows, fold, q, fix, T=None, E=None, TN=None, diag=False):
    """Each player's rows in order through the filter. fix: the pooled side is read and never moved (the training
    players, whose answers are already in it); else each player starts from a fresh copy of it."""
    pred, D = {}, {}
    M = model_of(fold, q)
    TN0 = TN
    for p, mine in by_player(rows).items():
        if not fix:
            M = model_of(fold, q)
            if TN0 is not None:
                TN = {k: {n: list(v) for n, v in d.items()} for k, d in TN0.items()}
        P = new_player()
        for r in mine:
            if not r['st']:
                continue
            o = {} if diag else None
            pred[r['r']] = step(r, P, M, fix, T, E, TN, o)
            if diag:
                D[r['r']] = o
    return (pred, D) if diag else pred


# ---- The time side, fitted on the training players.
def cell_means(train, m0, LR, LW, by_y):
    acc = defaultdict(lambda: [0.0, 0])
    for r in train:
        if not timed_row(r):
            continue
        y = r['y']
        v = math.log(r['sec']) + (LR if y else LW) * m0[r['r']]
        for key in ((r['cell'], y if by_y else -1), ('', y if by_y else -1)):
            a = acc[key]
            a[0] += v
            a[1] += 1
    mu = {k: a[0] / a[1] for k, a in acc.items() if k[0] and a[1] >= MIN_CELL}
    mu0 = {k[1]: a[0] / a[1] for k, a in acc.items() if not k[0]}
    for y in (0, 1, -1):
        mu0.setdefault(y, mean(list(mu0.values())) if mu0 else 0.0)
    return mu, mu0


def time_pass(train, m0, T):
    """The training players' seconds through the time side alone, in the order they were given: the one-step-ahead
    negative log-likelihood (per timed answer) and the pooled time nodes at the end."""
    TN = {'tu': {}, 'tp': {}}
    sp = {}
    nll, n = 0.0, 0
    for r in train:
        if not timed_row(r):
            continue
        y = r['y']
        L = T['LR'] if y else T['LW']
        mu = T['mu'].get((r['cell'], y if T['by_y'] else -1))
        if mu is None:
            mu = T['mu0'][y if T['by_y'] else -1]
        if r['p'] not in sp:
            sp[r['p']] = [0.0, T['sd_s'] ** 2]
        parts = [(sp[r['p']], 1.0, T['q_s'])]
        if T['sd_tu'] > 0:
            if r['u'] not in TN['tu']:
                TN['tu'][r['u']] = [0.0, T['sd_tu'] ** 2]
            parts.append((TN['tu'][r['u']], 1.0, 0.0))
        if T['sd_tp'] > 0 and r['ph']:
            k = len(r['ph'])
            for f in r['ph']:
                if f not in TN['tp']:
                    TN['tp'][f] = [0.0, T['sd_tp'] ** 2]
                parts.append((TN['tp'][f], 1.0 / k, 0.0))
        pred = mu - L * m0[r['r']]
        S = T['sig2']
        for x, a, qq in parts:
            pred += a * x[0]
            S += a * a * (x[1] + qq)
        u = (math.log(r['sec']) - pred) / math.sqrt(S)
        nll += rho(u) + 0.5 * math.log(S)
        n += 1
        inn = max(-HUBER, min(HUBER, u)) * math.sqrt(S)
        for x, a, qq in parts:
            v = x[1] + qq
            x[0] += a * v * inn / S
            x[1] = max(1e-6, v - a * a * v * v / S)
    return nll / max(1, n), TN


def fit_time_side(train, m0, use_u, use_p):
    """sigma^2, the pace's spread and noise, and the intensities' spreads: each the value that gives the training
    players' seconds the best one-step-ahead likelihood, in turn, twice (0 tried for a noise or a spread)."""
    mu, mu0 = cell_means(train, m0, 0.0, 0.0, True)
    T = {'mu': mu, 'mu0': mu0, 'by_y': True, 'LR': 0.0, 'LW': 0.0, 'kap': 0.0, 'fix': False,
         'sig2': 0.35, 'sd_s': 0.3, 'q_s': 1e-3, 'sd_tu': 0.1 if use_u else 0.0, 'sd_tp': 0.15 if use_p else 0.0}
    names = [('sig2', -1.5, 0.5, False), ('sd_s', -2.0, 0.5, False), ('q_s', -6.0, -1.0, True)]
    if use_u:
        names.append(('sd_tu', -2.0, 0.0, True))
    if use_p:
        names.append(('sd_tp', -2.0, 0.0, True))
    best = time_pass(train, m0, T)[0]
    for _ in range(2):
        for name, lo, hi, zero in names:
            x, fx = golden(lambda v, name=name: time_pass(train, m0, dict(T, **{name: 10 ** v}))[0], lo, hi)
            cand = [(fx, 10 ** x)]
            if zero:
                cand.append((time_pass(train, m0, dict(T, **{name: 0.0}))[0], 0.0))
            fb, vb = min(cand)
            if fb < best:
                best = fb
                T[name] = vb
    T['nll'] = best
    return T


def enl_pass(train, m0, E):
    """The training players' enlarging marks through the enlarging side alone: the one-step-ahead negative
    log-likelihood per marked answer and the photos' propensities at the end."""
    TN = {'ep': {}}
    hab = {}
    nll, n = 0.0, 0
    for r in train:
        if not r['st'] or r['enl'] is None:
            continue
        if r['p'] not in hab:
            hab[r['p']] = [0.0, E['sd_a'] ** 2]
        parts = [(hab[r['p']], 1.0, E['q_a'])]
        if E['sd_ep'] > 0 and r['ph']:
            k = len(r['ph'])
            for f in r['ph']:
                if f not in TN['ep']:
                    TN['ep'][f] = [0.0, E['sd_ep'] ** 2]
                parts.append((TN['ep'][f], 1.0 / k, 0.0))
        lin = E['a0'] - E['gam'] * (m0[r['r']] - E['mref'])
        V = 0.0
        for x, a, qq in parts:
            lin += a * x[0]
            V += a * a * (x[1] + qq)
        pe = min(1 - 1e-9, max(1e-9, sig(lin / math.sqrt(1 + LN * V))))
        nll -= math.log(pe if r['enl'] else 1 - pe)
        n += 1
        p0 = min(1 - 1e-9, max(1e-9, sig(lin)))
        h = p0 * (1 - p0)
        den = 1 + V * h
        for x, a, qq in parts:
            v = x[1] + qq
            x[0] += a * v * (r['enl'] - p0) / den
            x[1] = max(1e-6, v - a * a * v * v * h / den)
    return nll / max(1, n), TN


def fit_enl_side(train, m0, photos):
    marked = [r for r in train if r['st'] and r['enl'] is not None]
    rate = min(0.999, max(0.001, mean([r['enl'] for r in marked]))) if marked else 0.05
    E = {'a0': math.log(rate / (1 - rate)), 'mref': mean([m0[r['r']] for r in marked]) if marked else 0.0, 'gam': 0.0, 'kap': 0.0,
         'fix': False, 'sd_a': 1.0, 'q_a': 1e-3, 'sd_ep': 0.5 if photos else 0.0}
    names = [('a0', None, None, False), ('sd_a', -1.5, 0.7, False), ('q_a', -6.0, -1.0, True)]
    if photos:
        names.append(('sd_ep', -1.5, 0.7, True))
    best = enl_pass(train, m0, E)[0]
    for _ in range(2):
        for name, lo, hi, zero in names:
            if name == 'a0':
                x, fx = golden(lambda v: enl_pass(train, m0, dict(E, a0=v))[0], E['a0'] - 3, E['a0'] + 3)
                cand = [(fx, x)]
            else:
                x, fx = golden(lambda v, name=name: enl_pass(train, m0, dict(E, **{name: 10 ** v}))[0], lo, hi)
                cand = [(fx, 10 ** x)]
                if zero:
                    cand.append((enl_pass(train, m0, dict(E, **{name: 0.0}))[0], 0.0))
            fb, vb = min(cand)
            if fb < best:
                best = fb
                E[name] = vb
    E['nll'] = best
    return E


# ---- One fold: everything a test player's model needs comes from the other players.
def search_link(f, both=False, hi=None):
    """The link's size that gives f its lowest value: a golden-section search on its log10, 0 tried too; both: the
    negative side as well; hi: another upper bound (--explore-kappa). Returns (the size, f there, f at 0)."""
    f0 = f(0.0)
    cand = [(f0, 0.0)]
    for sgn in ((1, -1) if both else (1,)):
        x, fx = golden(lambda v, sgn=sgn: f(sgn * 10 ** v), LINK_BOUNDS[0], LINK_BOUNDS[1] if hi is None else hi)
        cand.append((fx, sgn * 10 ** x))
    fb, vb = min(cand)
    return vb, fb, f0


def split(rows, p):
    train = sorted([r for r in rows if r['p'] != p], key=lambda r: (r['ms'], r['r']))
    return train, sorted(train, key=lambda r: (r['p'], r['ms'], r['r'])), [r for r in rows if r['p'] == p]


def eta0(train_by, fold, q):
    """The state alone on the training players (the pooled side held, as PR 6 estimates its noises): eta before each
    answer."""
    return {k: v['m'] for k, v in replay(train_by, fold, q, True, diag=True)[1].items()}


def train_loss(train_by, fold, q, T=None, E=None, TN=None):
    pred = replay(train_by, fold, q, True, T, E, TN)
    s, n = 0.0, 0
    for r in train_by:
        if r['judged'] and r['r'] in pred:
            s += logloss(pred[r['r']], r['y'])
            n += 1
    return s / max(1, n)


NODESETS = {'': (False, False), 'U': (True, False), 'P': (False, True), 'UP': (True, True)}


def fold_sides(args):
    """Round 1 of a fold: the state alone on the test player; the time side with each set of intensities and the
    enlarging side without and with the photos' propensities, each fitted on the others and read on the test player."""
    p, rows, fold, q = args
    train, train_by, test = split(rows, p)
    m0 = eta0(train_by, fold, q)
    out = {'p': p, 'T': {}, 'E': {}, 'nll': {}, 'z': {}, 'enll': {}}
    out['base'], D = replay(test, fold, q, False, diag=True)
    out['m'] = {k: v['m'] for k, v in D.items()}
    out['hy'] = {k: v['hy'] for k, v in D.items()}
    mu_all, mu0_all = cell_means(train, m0, 0.0, 0.0, False)
    out['mu_all'] = {r['r']: mu_all.get((r['cell'], -1), mu0_all[-1]) for r in test}
    for key, (u, pp) in NODESETS.items():
        T = fit_time_side(train, m0, u, pp)
        out['T'][key] = T
        _, TN = time_pass(train, m0, T)
        _, Dt = replay(test, fold, q, False, T, None, TN, True)
        out['nll'][key] = mean([v['nll'] for v in Dt.values() if 'nll' in v])
        if key in ('', 'UP'):  # the residuals the descriptive readings use: the cell means not split by outcome
            T2 = dict(T, mu=mu_all, mu0=mu0_all, by_y=False)
            _, TN2 = time_pass(train, m0, T2)
            _, Dz = replay(test, fold, q, False, T2, None, TN2, True)
            out['z'][key] = {k: v['z'] for k, v in Dz.items() if 'z' in v}
    for key, ph in (('', False), ('P', True)):
        E = fit_enl_side(train, m0, ph)
        out['E'][key] = E
        _, TN = enl_pass(train, m0, E)
        _, De = replay(test, fold, q, False, None, E, TN, True)
        out['enll'][key] = mean([v['nll'] for v in De.values() if 'nll' in v])
    return out


def fold_links(args):
    """A later round of a fold: on the side given, with the links already on at their values, each open link's size
    searched on the others' next answers, then the test player replayed with it."""
    p, rows, fold, q, fam, side, par, cands = args
    train, train_by, test = split(rows, p)
    m0 = eta0(train_by, fold, q)

    def run(par, who, fix):
        if fam == 'time':
            LR, LW = par.get('LR', 0.0), par.get('LW', 0.0)
            mu, mu0 = cell_means(train, m0, LR, LW, True)
            T = dict(side, mu=mu, mu0=mu0, LR=LR, LW=LW, kap=0.0)
            _, TN = time_pass(train, m0, T)
            T = dict(T, kap=par.get('kap', 0.0), fix=fix)
            return train_loss(who, fold, q, T, None, TN) if fix else replay(who, fold, q, False, T, None, TN)
        E = dict(side, gam=par.get('gam', 0.0), kap=0.0)
        _, TN = enl_pass(train, m0, E)
        E = dict(E, kap=par.get('kap', 0.0), fix=fix)
        return train_loss(who, fold, q, None, E, TN) if fix else replay(who, fold, q, False, None, E, TN)

    out = {'p': p, 'base': run(par, test, False), 'c': {}}
    for c in cands:
        name = LINK[c]
        v, fv, f0 = search_link(lambda x: run(dict(par, **{name: x}), train_by, True), c in BOTH, KAPPA_HI if name == 'kap' else None)
        out['c'][c] = {'val': v, 'loss': fv, 'loss0': f0, 'pred': run(dict(par, **{name: v}), test, False)}
    return out


# ---- Reading the folds.
def slopes(players, pick, min_n):
    out = []
    for p in players:
        xy = pick(p)
        if len(xy) >= min_n:
            b = slope([a for a, _ in xy], [c for _, c in xy])
            if b is not None:
                out.append(b)
    return out


def describe(d):
    o = paired(d)
    if o.get('players', 0) >= RULE['min_players']:
        return o
    return {'players': o.get('players', 0), 'verdict': 'the measure cannot tell'}


def clip(x, c=2.0):
    return max(-c, min(c, x))


def subject(s, rows, info, jobs):
    test = info['test']
    out = {'answers': len(rows), 'devices': len({r['p'] for r in rows}), 'test': len(test)}
    out['counts'] = {'seconds': sum(1 for r in rows if r['sec'] is not None), 'timed': sum(1 for r in rows if timed_row(r)),
                     'typed': sum(1 for r in rows if r['k'] is None), 'marked': sum(1 for r in rows if r['enl'] is not None),
                     'enlarged': sum(1 for r in rows if r['enl'] == 1)}
    if len(test) < RULE['min_players']:
        out['verdict'] = 'the measure cannot tell'
        return out
    pool = Pool(jobs) if jobs > 1 else None
    pmap = pool.map if pool else lambda f, a: [f(x) for x in a]
    F = {f['p']: f for f in pmap(fold_sides, [(p, rows, info['folds'][p], info['noise'][p]) for p in test])}
    J = [r for r in rows if r['p'] in test and r['judged'] and r['ps'] is not None and r['pt'] is not None]
    mineJ = {p: [r for r in J if r['p'] == p] for p in test}
    out['judged'] = len(J)
    worst = max(abs(F[r['p']]['base'][r['r']] - r['ps']) for r in J)
    out['check'] = {'max_abs_diff': worst, 'ok': worst <= CHECK}
    ll_of = lambda pred: [mean([logloss(pred[p][r['r']], r['y']) for r in mineJ[p]]) for p in test]  # noqa: E731
    arm = lambda k: [mean([logloss(r[k], r['y']) for r in mineJ[p]]) for p in test]  # noqa: E731
    base_ll = ll_of({p: F[p]['base'] for p in test})
    out['logloss'] = {'state': mean(base_ll), 'today': mean(arm('pt')), 'today_no_time_weight': mean(arm('pn')), 'logged': mean(arm('pl'))}
    out['today_rule'] = paired([a - b for a, b in zip(arm('pn'), arm('pt'))])  # without its time weight minus with it
    med = lambda xs: sorted(xs)[len(xs) // 2]  # noqa: E731
    fams = out['families'] = {}

    # the time side, judged on the test players' seconds
    key_of = lambda on: ''.join(k for k in 'UP' if k in on)  # noqa: E731
    on_side, steps = forward(RULE['families']['time side'], lambda on, left: {
        c: [F[p]['nll'][key_of(on)] - F[p]['nll'][key_of(on + [c])] for p in test] for c in left})
    fams['time side'] = {'on': on_side, 'steps': steps}
    side_key = key_of(on_side)
    out['time_side'] = {k: med([F[p]['T'][side_key][k] for p in test]) for k in ('sig2', 'sd_s', 'q_s', 'sd_tu', 'sd_tp')}
    out['time_side']['nll'] = {k or 'pace': mean([F[p]['nll'][k] for p in test]) for k in NODESETS}
    sd = lambda zk: mean([math.sqrt(mean([clip(v, 3) ** 2 for v in F[p]['z'][zk].values()])) for p in test])  # noqa: E731
    raw = lambda p: [math.log(r['sec']) - F[p]['mu_all'][r['r']] for r in rows if r['p'] == p and timed_row(r)]  # noqa: E731
    out['time_side']['resid_sd'] = {'cell': mean([math.sqrt(mean([clip(v, 3) ** 2 for v in raw(p)])) for p in test]), 'pace': sd(''), 'net': sd('UP')}

    # a family of links, judged on the test players' next answers
    def links(fam, cands, side_of, testable):
        state = {'par': {p: {} for p in test}, 'pred': None, 'vals': {}}

        def gains_of(on, left):
            live = [c for c in left if testable(c, on)]
            if not live:
                return {}
            res = {f['p']: f for f in pmap(fold_links, [(p, rows, info['folds'][p], info['noise'][p], fam, side_of(p, on + live), state['par'][p], live) for p in test])}
            b = ll_of({p: res[p]['base'] for p in test})
            state['last'] = res
            return {c: [x - y for x, y in zip(b, ll_of({p: res[p]['c'][c]['pred'] for p in test}))] for c in live}

        on, steps = [], []
        floor, left = 0.0, list(cands)
        while left:
            G = gains_of(on, left)
            live = [c for c in left if c in G]
            if not live:
                steps.append({'on': None, 'tested': [{'part': c, 'verdict': 'not testable on this base'} for c in left]})
                break
            t, p1, adj = maxt([G[c] for c in live], floor)
            tested = []
            for c, tc, pc, ac in zip(live, t, p1, adj):
                o = paired(G[c])
                vals = [state['last'][p]['c'][c]['val'] for p in test]
                o.update({'part': c, 'on_top_of': list(on), 't': tc, 'p1': pc, 'p_maxt': ac, 'passes': o['mean'] > 0 and ac <= RULE['alpha'],
                          'size_median': med(vals), 'size_range': [min(vals), max(vals)], 'size_zero_folds': sum(1 for v in vals if v == 0),
                          # what the size found gains on the other players' own answers, where it was chosen
                          'train_gain_median': med([state['last'][p]['c'][c]['loss0'] - state['last'][p]['c'][c]['loss'] for p in test])})
                tested.append(o)
            ok = [o for o in tested if o['passes']]
            best = min(ok, key=lambda o: (o['p_maxt'], -o['t'])) if ok else None
            steps.append({'on': best and best['part'], 'tested': tested, 'not_testable': [c for c in left if c not in live]})
            if not best:
                break
            c = best['part']
            for p in test:
                state['par'][p][LINK[c]] = state['last'][p]['c'][c]['val']
            state['pred'] = {p: state['last'][p]['c'][c]['pred'] for p in test}
            on.append(c)
            left.remove(c)
            floor = best['p_maxt']
        return {'on': on, 'steps': steps}, state

    tside = lambda p, parts: F[p]['T'][side_key]  # noqa: E731
    fams['time links'], _ = links('time', RULE['families']['time links'], tside, lambda c, on: c != 'X' or bool(side_key))
    enl_n = {p: sum(1 for r in rows if r['p'] == p and r['enl'] == 1) for p in test}
    out['enlarging_players'] = sum(1 for p in test if enl_n[p] >= RULE['min_enlarged'])
    out['enl_side'] = {'nll': {'habit': mean([F[p]['enll'][''] for p in test]), 'photos': mean([F[p]['enll']['P'] for p in test])},
                       'photos_gain': paired([F[p]['enll'][''] - F[p]['enll']['P'] for p in test])}
    out['enl_side'].update({k: med([F[p]['E'][''][k] for p in test]) for k in ('a0', 'sd_a', 'q_a')})
    out['enl_side']['sd_ep'] = med([F[p]['E']['P']['sd_ep'] for p in test])
    if out['enlarging_players'] >= RULE['min_players']:
        eside = lambda p, parts: F[p]['E']['P' if 'EX' in parts else '']  # noqa: E731
        fams['enlarging'], _ = links('enlarging', RULE['families']['enlarging'], eside, lambda c, on: True)
    else:
        fams['enlarging'] = {'on': [], 'verdict': 'the measure cannot tell'}
    if pool:
        pool.close()

    # ---- The descriptive readings. z: log seconds against the format cell (not split by outcome) and the player's
    # own pace before the answer (z_s), and net of the unit's and the photos' intensity from the others (z_n).
    Zs, Zn, Mm = {}, {}, {}
    for p in test:
        Zs.update(F[p]['z'][''])
        Zn.update(F[p]['z']['UP'])
        Mm.update(F[p]['m'])
    Z = {'z_s': Zs, 'z_n': Zn}
    mine = {p: [r for r in rows if r['p'] == p and r['st']] for p in test}
    D = out['readings'] = {}
    for zk in ('z_s', 'z_n'):
        for pk in ('ps', 'pl'):
            D[f'own_{zk}_{pk}'] = describe(slopes(test, lambda p: [(clip(Z[zk][r['r']]), r['y'] - r[pk]) for r in mine[p]
                                                                    if r['judged'] and r['r'] in Z[zk] and r[pk] is not None], 30))
    for name, keep in (('right', 1), ('wrong', 0)):
        D[f'seconds_on_eta_{name}'] = describe(slopes(test, lambda p: [(Mm[r['r']], clip(Zs[r['r']])) for r in mine[p] if r['r'] in Zs and r['y'] == keep], 20))
    zs = sorted(Zn[r['r']] for r in J if r['r'] in Zn)
    c1, c2 = zs[len(zs) // 3], zs[2 * len(zs) // 3]
    D['terciles'] = {'cuts': [c1, c2]}
    for name, f in (('fast', lambda z: z < c1), ('mid', lambda z: c1 <= z < c2), ('slow', lambda z: z >= c2)):
        xs = [r for r in J if r['r'] in Zn and f(Zn[r['r']])]
        own = [mean([r['y'] - r['ps'] for r in xs if r['p'] == p]) for p in test if sum(1 for r in xs if r['p'] == p) >= 10]
        D['terciles'][name] = {'answers': len(xs), 'right': mean([r['y'] for r in xs]), 'expected': mean([r['ps'] for r in xs]),
                               'players': len(own), 'right_minus_expected': mean(own), 'lower': sum(1 for v in own if v < 0)}

    def transitions(p, prev_y, zk='z_n'):
        last, xy = {}, []
        for r in mine[p]:
            j = last.get(r['t'])
            if j is not None and j['y'] == prev_y and j['r'] in Z[zk] and r['judged'] and r['ps'] is not None:
                xy.append((clip(Z[zk][j['r']]), r['y'] - r['ps']))
            last[r['t']] = r
        return xy
    D['next_after_right'] = describe(slopes(test, lambda p: transitions(p, 1), 20))
    D['next_after_wrong'] = describe(slopes(test, lambda p: transitions(p, 0), 20))
    D['next_after_right_pace_only'] = describe(slopes(test, lambda p: transitions(p, 1, 'z_s'), 20))

    # a unit the player has never missed so far (2 timed right answers or more, no miss): the mean time of those right
    # answers and the next answer on the unit (y), or its own time when right (z)
    def clean(p, what):
        hist, xy = {}, []
        for r in mine[p]:
            h = hist.setdefault(r['t'], {'miss': 0, 'z': []})
            if not h['miss'] and len(h['z']) >= 2:
                x = mean(h['z'])
                if what == 'y' and r['judged'] and r['ps'] is not None:
                    xy.append((x, r['y'] - r['ps']))
                if what == 'z' and r['y'] and r['r'] in Zn:
                    xy.append((x, clip(Zn[r['r']])))
            if not r['y']:
                h['miss'] += 1
            elif r['r'] in Zn:
                h['z'].append(clip(Zn[r['r']]))
        return xy
    D['never_missed_next_answer'] = describe(slopes(test, lambda p: clean(p, 'y'), 20))
    D['never_missed_next_time'] = describe(slopes(test, lambda p: clean(p, 'z'), 20))
    D['never_missed'] = {'answers': sum(len(clean(p, 'y')) for p in test), 'misses': sum(1 for p in test for x, d in clean(p, 'y') if d < 0)}
    acc = {p: mean([r['y'] for r in mine[p]]) for p in test}
    high = [p for p in test if acc[p] >= 0.9]
    D['high'] = {'players': len(high), 'answers': sum(len(mine[p]) for p in high)}
    D['high_never_missed_next_answer'] = describe(slopes(high, lambda p: clean(p, 'y'), 20))
    D['high_next_after_right'] = describe(slopes(high, lambda p: transitions(p, 1), 20))
    # what an answer's seconds are worth beside its outcome, at the median sizes: the information of each on eta
    hy = sorted(F[r['p']]['hy'][r['r']] for r in J)
    D['answer_information'] = {'q10': hy[len(hy) // 10], 'median': hy[len(hy) // 2], 'q90': hy[9 * len(hy) // 10]}

    # enlarging, against the player's own rate so far (core.js PTIME's definition)
    def enl_xy(p, what):
        n = e = 0
        last, xy = {}, []
        for r in mine[p]:
            if what == 'next':
                j = last.get(r['t'])
                if j is not None and j is not False and r['judged'] and r['ps'] is not None:
                    xy.append((j, r['y'] - r['ps']))
            rel = False
            if r['enl'] is not None:
                rel = r['enl'] - (e + 1.0) / (n + 10.0)
                if what in ('ps', 'pl') and r['judged'] and r[what] is not None:
                    xy.append((rel, r['y'] - r[what]))
                n += 1
                e += r['enl']
            last[r['t']] = rel
        return xy
    enl_players = [p for p in test if enl_n[p] >= RULE['min_enlarged']]
    D['enl_own_state'] = describe(slopes(enl_players, lambda p: enl_xy(p, 'ps'), 30))
    D['enl_own_logged'] = describe(slopes(enl_players, lambda p: enl_xy(p, 'pl'), 30))
    D['enl_next'] = describe(slopes(enl_players, lambda p: enl_xy(p, 'next'), 30))
    D['formats'] = {}
    for f in sorted({r['fmt'] for r in J}):
        D['formats'][f] = dict(describe(slopes(test, lambda p: [(clip(Zn[r['r']]), r['y'] - r['ps']) for r in mine[p]
                                                                if r['judged'] and r['fmt'] == f and r['r'] in Zn and r['ps'] is not None], 20)),
                               answers=sum(1 for r in J if r['fmt'] == f and r['r'] in Zn))
    typed = [r for r in rows if r['k'] is None and r['sec'] is not None and r['p'] in test]
    D['typed'] = {'answers': len(typed), 'players_with_20': sum(1 for p in test if sum(1 for r in typed if r['p'] == p) >= 20),
                  'right': mean([r['y'] for r in typed]) if typed else None,
                  'median_seconds': sorted(r['sec'] for r in typed)[len(typed) // 2] if typed else None}
    D['typed']['verdict'] = 'the measure cannot tell' if D['typed']['players_with_20'] < RULE['min_players'] else 'read'
    pace = [mean([math.log(r['sec']) - F[p]['mu_all'][r['r']] for r in mine[p] if timed_row(r)]) for p in test]
    level = [mean([Mm[r['r']] for r in mine[p] if r['r'] in Mm]) for p in test]
    rk = lambda v: [sorted(v).index(x) for x in v]  # noqa: E731
    n = len(test)
    D['pace_vs_eta_spearman'] = 1 - 6 * sum((a - b) ** 2 for a, b in zip(rk(pace), rk(level))) / (n * (n * n - 1))
    return out


def show(s, o):
    f4 = lambda x: '-' if x is None or (isinstance(x, float) and math.isnan(x)) else f'{x:+.4f}'  # noqa: E731
    print(f"\n== {s}: {o['answers']} rows, {o['devices']} devices, {o['test']} test players; {json.dumps(o['counts'])}")
    if o.get('verdict'):
        print('   ' + o['verdict'])
        return
    print(f"   judged {o['judged']}; the state here against PR 6's replay: max difference {o['check']['max_abs_diff']:.5f} ({'ok' if o['check']['ok'] else 'FAILS'})")
    print('   log-loss: ' + ', '.join(f'{k} {v:.4f}' for k, v in o['logloss'].items()))

    def line(name, x):
        if not isinstance(x, dict) or x.get('mean') is None or 'ci95' not in x:
            print(f"   {name}: {x.get('verdict', x) if isinstance(x, dict) else x}")
            return
        extra = ''.join(f' {k} {x[k]:.4f}' for k in ('t', 'p_maxt') if k in x)
        if 'passes' in x:
            extra += ' PASSES' if x['passes'] else ' fails'
        if 'size_median' in x:
            extra += f" size {x['size_median']:.4f} [{x['size_range'][0]:.4f}, {x['size_range'][1]:.4f}] zero in {x['size_zero_folds']} folds, gain on the others {x['train_gain_median']:+.5f}"
        print(f"   {name}: {f4(x['mean'])} [{f4(x['ci95'][0])}, {f4(x['ci95'][1])}] {x['better']}/{x['worse']} of {x['players']} p {x['p']:.4f} p1 {x['p1']:.4f}{extra}")
    for fam, v in o['families'].items():
        print(f"   family {fam}: on {v['on']} {v.get('verdict', '')}")
        for k, stp in enumerate(v.get('steps', [])):
            for x in stp['tested']:
                line(f"     step {k} {x['part']} on {x.get('on_top_of')}", x)
            if stp.get('not_testable'):
                print(f"     step {k} not testable: {stp['not_testable']}")
    line("today's scorer: without its time weight minus with", o['today_rule'])
    print('   time side: ' + json.dumps({k: (round(v, 5) if isinstance(v, float) else v) for k, v in o['time_side'].items() if k not in ('nll', 'resid_sd')}))
    print('   time side nll: ' + json.dumps({k: round(v, 4) for k, v in o['time_side']['nll'].items()}) + ' residual sd: ' + json.dumps({k: round(v, 3) for k, v in o['time_side']['resid_sd'].items()}))
    print(f"   enlarging: {o['enlarging_players']} test players with {RULE['min_enlarged']} enlarged; side " + json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in o['enl_side'].items() if k not in ('photos_gain', 'nll')}) + ' nll ' + json.dumps({k: round(v, 4) for k, v in o['enl_side']['nll'].items()}))
    line('   photos propensity on the marks', o['enl_side']['photos_gain'])
    for k, v in o['readings'].items():
        if k == 'formats':
            for f, x in v.items():
                line(f"reading format {f} ({x['answers']} answers)", x)
        elif isinstance(v, dict) and ('ci95' in v or 'verdict' in v) and 'answers' not in v:
            line('reading ' + k, v)
        else:
            print(f'   reading {k}: {json.dumps(v)}')


def strip(o):
    """The aggregates kept for the repository: rounded, no per-player vector."""
    if isinstance(o, float):
        return None if math.isnan(o) or math.isinf(o) else round(o, 5)
    if isinstance(o, dict):
        return {k: strip(v) for k, v in o.items()}
    if isinstance(o, list):
        return [strip(v) for v in o]
    return o


# ---- A self-test on made-up players (no real answer): the joint update with the answer alone is stateStep's, a
# planted link is found and passes, and without one the link is not switched on.
def selftest():
    rng = random.Random(7)
    bad = []
    # 1. the answer alone: the closed form of stateStep, on random parts
    for _ in range(200):
        fold = {'c': rng.uniform(-1, 2), 'sd': {'player': rng.uniform(0.3, 1.5), 'pu': rng.uniform(0.2, 1), 'unit': 0.6}, 'nodes': {'unit': {'a': [rng.uniform(-1, 1), rng.uniform(0.01, 0.5)]}}}
        r = {'t': 'a', 'from': None, 'u': 'a', 'sp': '', 'fmt': 'k4', 'y': rng.random() < 0.7, 'k': rng.choice([2, 4, None]), 'R': rng.choice([1, 0.8]),
             'sec': 5.0, 'enl': 0, 'ph': ['x'], 'cell': 'c', 'st': 1}
        M = model_of(fold, [1e-3, 1e-4])
        P = new_player()
        e = step(r, P, M, False)
        g = 1 / r['k'] if r['k'] else 0.0
        parts = [[fold['c'], fold['sd']['player'] ** 2 + 1e-3, 1], [0.0, fold['sd']['pu'] ** 2 + 1e-4, 1], [fold['nodes']['unit']['a'][0], fold['nodes']['unit']['a'][1], -1]]
        m = sum(a * x for x, _, a in parts)
        V = sum(v for _, v, _ in parts)
        sg = sig(m)
        p = g + (1 - g) * r['R'] * sg
        d1 = (1 - g) * r['R'] * sg * (1 - sg)
        gr, h = ((1 if r['y'] else 0) - p) * d1 / (p * (1 - p)), d1 * d1 / (p * (1 - p))
        want = [r4(x + a * v * gr / (1 + V * h)) for x, v, a in parts]
        got = [P['root'][0], P['u']['a'][0], M['levels'][0][3]['a'][0]]
        if any(abs(a - b) > 1e-9 for a, b in zip(want, got)) or abs(e - (g + (1 - g) * r['R'] * sig(m / math.sqrt(1 + LN * V)))) > 1e-12:
            bad.append('the answer alone is not stateStep')
            break
    # 2. max-T: one part is its own sign-flip test; a clear part passes beside a null one
    g1 = [0.02, 0.03, 0.01, 0.04, 0.02, 0.03, 0.05, 0.01]
    g0 = [0.01, -0.02, 0.015, -0.01, 0.005, -0.012, 0.02, -0.018]
    t, p, adj = maxt([g1, g0])
    if abs(p[0] - 1 / 256) > 1e-12 or adj[0] > 0.05 or adj[1] < 0.2 or adj[1] < adj[0]:
        bad.append('max-T')
    # 3. made-up players: with a planted link the search finds it on the others and the test players gain; without, not
    def world(L, seed):
        rg = random.Random(seed)
        rows, n = [], 0
        for pi in range(8):
            root = rg.gauss(1.0, 0.9)
            pace = rg.gauss(0, 0.3)
            dev = {u: rg.gauss(0, 0.8) for u in 'abcdefgh'}
            for i in range(220):
                u = rg.choice('abcdefgh')
                eta = root + dev[u]
                y = 1 if rg.random() < 0.25 + 0.75 * sig(eta) else 0
                sec = math.exp(1.5 + pace - (L if y else 0.0) * eta + rg.gauss(0, 0.45))
                n += 1
                rows.append({'r': n, 'p': f'P{pi}', 's': 'x', 'u': u, 't': u, 'from': None, 'fmt': 'k4', 'cell': 'q:k4:1:', 'k': 4, 'y': y, 'sp': '',
                             'ph': [f'{u}{rg.randrange(30)}'], 'sec': round(min(600.0, sec), 1), 'enl': 0, 'R': 1, 'st': 1, 'judged': 1, 'ms': i * 8 + pi})
        fold = {'c': 1.0, 'sd': {'player': 0.9, 'pu': 0.8}, 'nodes': {}}
        return rows, fold
    for L, want in ((0.35, True), (0.0, False)):
        rows, fold = world(L, 11)
        test = sorted({r['p'] for r in rows})
        gains, sizes = [], []
        for p in test:
            train, train_by, mine = split(rows, p)
            m0 = eta0(train_by, fold, [0, 0])
            side = fit_time_side(train, m0, False, False)
            res = fold_links((p, rows, fold, [0, 0], 'time', side, {}, ['R']))
            ll = lambda pred: mean([logloss(pred[r['r']], r['y']) for r in mine])  # noqa: E731
            gains.append(ll(res['base']) - ll(res['c']['R']['pred']))
            sizes.append(res['c']['R']['val'])
        _, p1, _ = maxt([gains])
        passes = mean(gains) > 0 and p1[0] <= RULE['alpha']
        if passes != want:
            bad.append(f'planted link {L}: passes {passes}, sizes {sizes}')
        if want and not (0.15 < sorted(sizes)[len(sizes) // 2] < 0.7):
            bad.append(f'planted link {L}: sizes {sizes}')
    print('selftest: ' + ('ok' if not bad else '; '.join(bad)))
    return 1 if bad else 0


def main(argv):
    if argv[:1] == ['--selftest']:
        return selftest()
    if not argv or argv[0].startswith('-'):
        print(__doc__)
        return 2
    src = os.path.abspath(argv[0])
    opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d  # noqa: E731
    if src.startswith(REPO + os.sep):
        print('the export stays outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/rt-dimension/rtfit.py')
    X = json.load(open(src))
    if opt('--explore-kappa'):
        global KAPPA_HI
        KAPPA_HI = float(opt('--explore-kappa'))
        print(f'EXPLORATORY: log10 kappa searched up to {KAPPA_HI}, not the declared bound {LINK_BOUNDS[1]}')
    report = {'v': 1, 'explore_kappa': KAPPA_HI, 'log': {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}, 'rule': RULE,
              'conventions': {'huber': HUBER, 'sd_floor': SD_FLOOR, 'min_cell': MIN_CELL, 'link_bounds_log10': list(LINK_BOUNDS)}, 'subjects': {}}
    bad = False
    for s in sorted(X['subjects']):
        if opt('--subject') and s != opt('--subject'):
            continue
        rows = sorted([r for r in X['rows'] if r['s'] == s], key=lambda r: (r['p'], r['ms'], r['r']))
        o = subject(s, rows, X['subjects'][s], int(opt('--jobs', '1')))
        show(s, o)
        sys.stdout.flush()
        report['subjects'][s] = strip(o)
        bad = bad or bool(o.get('check') and not o['check']['ok'])
    if opt('--results'):
        with open(opt('--results'), 'w') as f:
            json.dump(report, f, indent=1, sort_keys=True)
            f.write('\n')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
