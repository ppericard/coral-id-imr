#!/usr/bin/env python3
"""REE-395 rewrite, the time block of the offline fit (REE-406, lane T1 of the response-time study): the second observed
variable of an answer (its seconds, or its enlarging mark), fitted per subject beside the levels of params.json, each
part with the fit's acceptance test (tools/studies/ree395/rewrite-pr5/README.md, "The time block"). Offline only:
nothing here is served, and no score, draw or progress reads its output.

    python3 tools/studies/ree395/rewrite-pr5/timefit.py run <export.json> [--params <params.json>] [--subject <id>] [--jobs N]
    python3 tools/studies/ree395/rewrite-pr5/timefit.py --selftest

run: the export of timeprep.js (kept outside the repository). It prints the block of each subject and, with --params,
writes it into the parameters file as the subject's "time" key, every other key kept as it is. Standard library only.
It takes the machine slot (rule W24) and one clock of 40 minutes at most (rule L11). levelfit.py --check applies the
rule again to the block's recorded gains (check_block).

The model (docs/reviews/2026-12-08-response-time-dimension.md, section 3). PR 6's state (core/ability.js stateStep) is
kept as it is: a part is [mean, variance], the chance of a right answer is g + (1 - g) R sig(eta), one answer gives one
surprise shared by the variances. The block adds a second observed variable to the same answer, with its own
likelihood, and one joint update of every part:

  seconds   log seconds = mu(format cell, outcome) + pace(player) + intensity(unit) + intensity(photos)
                          - L(outcome) eta + noise
            noise: Huber's least-favourable density (a normal centre, exponential tails), scale sigma
  enlarged  logit P(enlarged) = base + habit(player) + propensity(photos) - gamma (eta - its mean)

eta is the same sum of parts as the answer's; kappa (kappa_e) puts a node's time intensity (enlarging propensity) into
eta as difficulty. With A the loadings of the parts on the two observations, D their variances and W the observations'
informations, the parts move by D A (I - M B) g and lose diag(D A M A' D), B = A' D A, M = W^1/2 (I + W^1/2 B W^1/2)^-1
W^1/2: with the answer alone this is stateStep to the last digit (checked at each run against PR 6's own replay, CHECK).

The acceptance rule (RULE), the study's section 2.1 as declared before its run:
  - players are the unit (rule L12), the device their stand-in; a test player has 100 answers the fit reads (PR 5);
  - every estimated number of a test player's model comes from the other players: the pooled side (PR 6's fold), the
    process noises (PR 6), the time side (the cell means, sigma, the spreads, the pace's noise: the other players' own
    one-step-ahead likelihood of their seconds) and each link (the value that predicts the other players' next answers
    best, 0 tried too);
  - the test is the fit's (levelfit.py maxt): the gain is a test player's mean loss without the part minus with it; a
    part is on when the mean gain over the players is positive and the one-sided sign-flip test over the players,
    corrected within its family by Westfall and Young's step-down max-T over the same sign patterns, is at 5%; within a
    family the selection is forward (every open part is tested on the same base, the passing one with the smallest
    adjusted p switches on, the others are tested again on top of it);
  - the families, each judged on what it predicts:
      time side        U   the unit's own time intensity        } the test players' seconds: the one-step-ahead
                       P   each photo's own time intensity      } negative log-likelihood per timed answer
      time links       R   a right answer's seconds move the ability (L_right >= 0)        } the test players'
                       W   a wrong answer's seconds move it, either sign (L_wrong)         } next answers: the
                       X   a time intensity counts as difficulty (kappa >= 0; with U or P on) } log-loss per answer
      enlarging side   EP  each photo's propensity to be enlarged: the test players' marks, per marked answer
      enlarging links  E   enlarging moves the ability (gamma >= 0), against the player's habit } next answers
                       EX  a photo's propensity counts as difficulty (kappa_e >= 0; with EP on) }
  - the time channel reads an answer with seconds, a name chosen (not typed) and no photo enlarged;
  - fewer than 5 test players, or (the two enlarging families) fewer than 5 test players with 10 enlarged answers: the
    measure cannot tell, and the parts are off.
Each step of a family records [part, the per-player gains at full precision, passes], so check_block applies the rule
again to them. A part that is off keeps its estimated size and its figures. The block's own numbers (the cell means,
sigma, the pace, the spreads, the nodes, each link's size) are estimated on every player, the pooled side and the noises
held at the fit on every player; the test's figures come from the folds.
"""
import importlib.util
import json
import math
import os
import sys
import time
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
PARAMS = os.path.join(HERE, 'params.json')


def _levelfit():
    spec = importlib.util.spec_from_file_location('levelfit', os.path.join(HERE, 'levelfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


LF = _levelfit()
maxt = LF.maxt  # (t, p, p_adj) of each part, one list of per-player gains per part (the fit's step-down max-T)

# ---- Declared before the real run (the README repeats them; tests/ree395rw5time.test.js checks they agree).
RULE = {
    'min_answers': 100,  # PR 5's test player
    'min_players': 5,  # fewer: the measure cannot tell (rule L11's default gate)
    'alpha': 0.05,  # one-sided, corrected within a family (PR 5's convention)
    'correction': 'step-down max-T',  # the fit's (levelfit.py RULE)
    'min_enlarged': 10,  # a test player informs the enlarging families from this many enlarged answers
    'families': {'time side': ['U', 'P'], 'time links': ['R', 'W', 'X'], 'enlarging side': ['EP'], 'enlarging links': ['E', 'EX']},
}
FAMILY = {c: f for f, cs in RULE['families'].items() for c in cs}
NAME = {'U': "the unit's time intensity", 'P': "each photo's time intensity", 'R': 'L_right', 'W': 'L_wrong', 'X': 'kappa',
        'EP': "each photo's enlarging propensity", 'E': 'gamma', 'EX': 'kappa_e'}
LINK = {'R': 'LR', 'W': 'LW', 'X': 'kap', 'E': 'gam', 'EX': 'kap'}
BOTH = {'W'}  # the links searched on both signs
# The links that move a player's ability by their own seconds or marks. One that passes here is recorded on, and goes
# back to Pierre before anything switches it on: whether a right but slow answer may lower the level is his question 2
# of the study, which he has not decided (README, "The time block").
PLAYER_SIDE = ('R', 'W', 'E')
NODES = {'U': 'tu', 'P': 'tp', 'EP': 'ep'}
CANNOT_TELL = 'the measure cannot tell'
UNTESTABLE = 'not testable on this base'
# Conventions, one constant each (the study's section 5)
HUBER = 1.345  # Huber's constant (95% efficiency at the normal): the time noise's tails
LN = math.pi / 8  # core.js ST_LN
SD_FLOOR = 0.02  # Q316's boundary (PR 5, PR 6)
SIGN = {'unit': -1, 'species': -1, 'fmt': 1, 'mem': 1}  # rewrite-pr6/replay.js SIGN
MIN_CELL = 20  # a format cell has its own mean time from this many answers, else the outcome's mean
LINK_BOUNDS = (-2.5, 0.0)  # log10 of a link's size, searched as PR 6 searches its noises; 0 is tried too
CHECK = 2e-4  # the largest difference allowed between this tool's state and PR 6's replay, on a chance
BUDGET = 40 * 60  # rule L11's cap, seconds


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


def median(xs):
    return sorted(xs)[len(xs) // 2]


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


# ---- The rule, standard library only: run and check_block call the same functions.
TQ = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11,
      2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042]


def tq(df):
    """The 97.5% quantile of Student's t: the table to 30 degrees of freedom, then Cornish-Fisher's first term."""
    if df < len(TQ):
        return TQ[df]
    z = 1.959964
    return z + (z ** 3 + z) / (4 * df)


def figures(g, t, p, adj):
    """A part's figures from its per-player gains and max-T's (t, own p, adjusted p), and the rule's verdict."""
    n = len(g)
    m = sum(g) / n
    se = math.sqrt(sum((x - m) ** 2 for x in g) / (n - 1) / n) if n > 1 else 0.0
    if n < RULE['min_players']:
        on, why = False, CANNOT_TELL
    elif m > 0 and adj <= RULE['alpha']:
        on, why = True, 'held-out gain beyond chance'
    else:
        on, why = False, 'held-out gain within chance'
    return {'players': n, 'gain': m, 'gain_ci95': [m - tq(n - 1) * se, m + tq(n - 1) * se], 't': t, 'p': p, 'p_maxt': adj,
            'better': sum(1 for x in g if x > 0), 'worse': sum(1 for x in g if x < 0), 'on': on, 'why': why}


def judge(entries, floor):
    """One step of a family: entries [(part, per-player gains)], the floor (the adjusted p of the part switched on at the
    step before). Returns ({part: figures}, the part the step switches on or None): the passing part with the smallest
    adjusted p, then the largest t, then the first named. Under RULE min_players players the measure cannot tell:
    nothing is tested."""
    if not entries:
        return {}, None
    n = len(entries[0][1])
    if n < RULE['min_players']:
        return {c: {'players': len(g), 'on': False, 'why': CANNOT_TELL} for c, g in entries}, None
    t, p, adj = maxt([list(g) for _, g in entries], floor)
    F = {c: figures(list(g), tc, pc, ac) for (c, g), tc, pc, ac in zip(entries, t, p, adj)}
    ok = [c for c, _ in entries if F[c]['on']]
    return F, (min(ok, key=lambda c: (F[c]['p_maxt'], -F[c]['t'])) if ok else None)


def testable(c, on):
    """Whether a part can be tested given the parts on so far (every family's): X reads a time intensity, EX a propensity."""
    if c == 'X':
        return 'U' in on or 'P' in on
    if c == 'EX':
        return 'EP' in on
    return True


def forward(fam, gains_of, on_before=()):
    """The fit's forward selection within one family. gains_of(on, live) -> {part: per-player gains on top of the parts
    on}, one gain per test player in one order, not a number (NaN) for a player with no observation the family is judged
    on (no timed answer, no mark, no judged answer). Such a player is left out of the step for every part at once, so
    the sign patterns stay shared; the gate of RULE min_players applies to the players left. Returns (the parts on, the
    recorded steps, {part: its last figures})."""
    on, steps, floor, left, last = [], [], 0.0, list(RULE['families'][fam]), {}
    while left:
        live = [c for c in left if testable(c, list(on_before) + on)]
        nt = [c for c in left if c not in live]
        G = gains_of(list(on), live) if live else {}
        if live:
            keep = [i for i in range(len(G[live[0]])) if all(math.isfinite(G[c][i]) for c in live)]
            G = {c: [G[c][i] for i in keep] for c in live}
        F, best = judge([(c, G[c]) for c in live], floor)
        last.update(F)
        step = {'on': best, 'tested': [[c, G[c], F[c]['on']] for c in live]}
        if nt:
            step['not_testable'] = nt
        steps.append(step)
        if not best:
            break
        on.append(best)
        left.remove(best)
        floor = F[best]['p_maxt']
    return on, steps, last


def reading(F):
    """A part's figures as the block keeps them for reading (the decision's own figures are the recorded gains). Under
    RULE min_players players: their number only."""
    if 'gain' not in F:
        return {'players': F['players']}
    return {'players': F['players'], 'gain': round(F['gain'], 5), 'gain_ci95': [round(x, 5) for x in F['gain_ci95']],
            'p': round(F['p'], 6), 'p_maxt': round(F['p_maxt'], 6), 'better': F['better'], 'worse': F['worse']}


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


# ---- The time side and the enlarging side, fitted on the players given.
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
    n = {k: a[1] for k, a in acc.items()}
    return mu, mu0, n


def time_pass(train, m0, T):
    """The players' seconds through the time side alone, in the order given: the one-step-ahead negative log-likelihood
    (per timed answer) and the pooled time nodes at the end."""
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


def fit_time_side(train, m0, use_u, use_p, LR=0.0, LW=0.0):
    """sigma^2, the pace's spread and noise, and the intensities' spreads: each the value that gives the players' seconds
    the best one-step-ahead likelihood, in turn, twice (0 tried for a noise or a spread)."""
    mu, mu0, _ = cell_means(train, m0, LR, LW, True)
    T = {'mu': mu, 'mu0': mu0, 'by_y': True, 'LR': LR, 'LW': LW, 'kap': 0.0, 'fix': False,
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
    """The players' enlarging marks through the enlarging side alone: the one-step-ahead negative log-likelihood per
    marked answer and the photos' propensities at the end."""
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
def search_link(f, both=False):
    """The link's size that gives f its lowest value: a golden-section search on its log10, 0 tried too; both: the
    negative side as well. Returns (the size, f there, f at 0)."""
    f0 = f(0.0)
    cand = [(f0, 0.0)]
    for sgn in ((1, -1) if both else (1,)):
        x, fx = golden(lambda v, sgn=sgn: f(sgn * 10 ** v), LINK_BOUNDS[0], LINK_BOUNDS[1])
        cand.append((fx, sgn * 10 ** x))
    fb, vb = min(cand)
    return vb, fb, f0


def split(rows, p):
    """The other players in the order of their answers (the pooled time nodes) and by player (the state), and the test
    player's own rows. p None: every player is in the training side."""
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


def key_of(on, keys='UP'):
    return ''.join(k for k in keys if k in on)


def fold_sides(args):
    """Round 1 of a fold: the state alone on the test player; the time side with each set of intensities and the
    enlarging side without and with the photos' propensities, each fitted on the others and read on the test player."""
    p, rows, fold, q, enl = args
    train, train_by, test = split(rows, p)
    m0 = eta0(train_by, fold, q)
    out = {'p': p, 'T': {}, 'E': {}, 'nll': {}, 'enll': {}}
    out['base'] = replay(test, fold, q, False)
    for key, (u, pp) in NODESETS.items():
        T = fit_time_side(train, m0, u, pp)
        out['T'][key] = T
        _, TN = time_pass(train, m0, T)
        _, Dt = replay(test, fold, q, False, T, None, TN, True)
        out['nll'][key] = mean([v['nll'] for v in Dt.values() if 'nll' in v])
    for key, ph in ((('', False), ('P', True)) if enl else ()):
        E = fit_enl_side(train, m0, ph)
        out['E'][key] = E
        _, TN = enl_pass(train, m0, E)
        _, De = replay(test, fold, q, False, None, E, TN, True)
        out['enll'][key] = mean([v['nll'] for v in De.values() if 'nll' in v])
    return out


def link_run(fam, side, train, m0, fold, q):
    """The model of a links family on given training players: run(par, who, fix) replays who with the links par (fix:
    the training players' own next-answer log-loss; else the chances)."""

    def run(par, who, fix):
        if fam == 'time links':
            LR, LW = par.get('LR', 0.0), par.get('LW', 0.0)
            mu, mu0, _ = cell_means(train, m0, LR, LW, True)
            T = dict(side, mu=mu, mu0=mu0, LR=LR, LW=LW, kap=0.0)
            _, TN = time_pass(train, m0, T)
            T = dict(T, kap=par.get('kap', 0.0), fix=fix)
            return train_loss(who, fold, q, T, None, TN) if fix else replay(who, fold, q, False, T, None, TN)
        E = dict(side, gam=par.get('gam', 0.0), kap=0.0)
        _, TN = enl_pass(train, m0, E)
        E = dict(E, kap=par.get('kap', 0.0), fix=fix)
        return train_loss(who, fold, q, None, E, TN) if fix else replay(who, fold, q, False, None, E, TN)

    return run


def fold_links(args):
    """A later round of a fold: on the side given, with the links already on at their values, each open link's size
    searched on the others' next answers, then the test player replayed with it."""
    p, rows, fold, q, fam, side, par, cands = args
    train, train_by, test = split(rows, p)
    run = link_run(fam, side, train, eta0(train_by, fold, q), fold, q)
    out = {'p': p, 'base': run(par, test, False), 'c': {}}
    for c in cands:
        name = LINK[c]
        v, fv, f0 = search_link(lambda x: run(dict(par, **{name: x}), train_by, True), c in BOTH)
        out['c'][c] = {'val': v, 'loss': fv, 'loss0': f0, 'pred': run(dict(par, **{name: v}), test, False)}
    return out


class Deadline(Exception):
    pass


# ---- One subject: the folds, the four families, then the block's numbers on every player.
def subject(s, rows, info, jobs=1, log=None, deadline=None, spy=None):
    log = log or (lambda x: None)

    def tick():
        if deadline is not None and time.time() > deadline:
            raise Deadline()

    rows = sorted(rows, key=lambda r: (r['p'], r['ms'], r['r']))
    test = list(info['test'])
    B = {'levels': list(info.get('levels', [])),
         'answers': {'all': len(rows), 'seconds': sum(1 for r in rows if r['sec'] is not None), 'timed': sum(1 for r in rows if timed_row(r)),
                     'typed': sum(1 for r in rows if r['k'] is None), 'marked': sum(1 for r in rows if r['enl'] is not None),
                     'enlarged': sum(1 for r in rows if r['enl'] == 1)},
         'players': len({r['p'] for r in rows}), 'tested_players': len(test)}
    enl_n = {p: sum(1 for r in rows if r['p'] == p and r['enl'] == 1) for p in test}
    B['enlarging_players'] = sum(1 for p in test if enl_n[p] >= RULE['min_enlarged'])
    parts = {c: {'id': c, 'family': FAMILY[c], 'name': NAME[c], 'on': False, 'why': CANNOT_TELL} for c in FAMILY}
    if len(test) < RULE['min_players']:
        B.update({'verdict': CANNOT_TELL, 'parts': [parts[c] for c in FAMILY], 'selection': {}})
        return B
    B['verdict'] = None
    enl = B['enlarging_players'] >= RULE['min_players']
    pool = None
    if jobs > 1:
        from multiprocessing import Pool

        pool = Pool(jobs)
    pmap = pool.map if pool else lambda f, a: [f(x) for x in a]
    try:
        F = {f['p']: f for f in pmap(fold_sides, [(p, rows, info['folds'][p], info['noise'][p], enl) for p in test])}
        tick()
        mine = {p: [r for r in rows if r['p'] == p and r['judged']] for p in test}
        J = [r for p in test for r in mine[p] if r.get('ps') is not None]
        worst = max([abs(F[r['p']]['base'][r['r']] - r['ps']) for r in J if r['r'] in F[r['p']]['base']] or [0.0])
        B['state_check'] = round(worst, 6)
        if worst > CHECK:
            raise ValueError(f'{s}: the state here is not PR 6\'s (largest difference {worst:.5f} > {CHECK})')
        ll_of = lambda pred: [mean([logloss(pred[p][r['r']], r['y']) for r in mine[p] if r['r'] in pred[p]]) for p in test]  # noqa: E731
        sel, last, on_all = {}, {}, []

        # the time side, judged on the test players' seconds
        on_t, sel['time side'], L = forward('time side', lambda on, live: {
            c: [F[p]['nll'][key_of(on)] - F[p]['nll'][key_of(on + [c])] for p in test] for c in live})
        last.update(L)
        on_all += on_t
        side_key = key_of(on_t)
        log(f'  {s} time side: on {on_t}')

        # a family of links, judged on the test players' next answers; the sizes found on the other players kept
        sizes = {}

        def links(fam, side_of):
            par = {p: {} for p in test}
            res = {}

            def gains_of(on, live):
                tick()
                R = {f['p']: f for f in pmap(fold_links, [(p, rows, info['folds'][p], info['noise'][p], fam, side_of(p), par[p], live) for p in test])}
                res['last'] = R
                b = ll_of({p: R[p]['base'] for p in test})
                for c in live:
                    vals = [R[p]['c'][c]['val'] for p in test]
                    sizes[c] = {'size_folds': [median(vals), min(vals), max(vals)], 'zero_folds': sum(1 for v in vals if v == 0),
                                'train_gain': median([R[p]['c'][c]['loss0'] - R[p]['c'][c]['loss'] for p in test])}
                return {c: [x - y for x, y in zip(b, ll_of({p: R[p]['c'][c]['pred'] for p in test}))] for c in live}

            def gains_on(on, live):
                if on:  # the link switched on at the step before: its fold values carried
                    for p in test:
                        par[p][LINK[on[-1]]] = res['last'][p]['c'][on[-1]]['val']
                return gains_of(on, live)

            return forward(fam, gains_on, on_all)

        on_l, sel['time links'], L = links('time links', lambda p: F[p]['T'][side_key])
        last.update(L)
        on_all += on_l
        log(f'  {s} time links: on {on_l}')
        if enl:
            tick()
            on_e, sel['enlarging side'], L = forward('enlarging side', lambda on, live: {c: [F[p]['enll'][''] - F[p]['enll']['P'] for p in test] for c in live})
            last.update(L)
            on_all += on_e
            on_x, sel['enlarging links'], L = links('enlarging links', lambda p: F[p]['E']['P' if 'EP' in on_all else ''])
            last.update(L)
            on_all += on_x
            log(f'  {s} enlarging: side on {on_e}, links on {on_x}')
    finally:
        if pool:
            pool.close()

    # the parts' verdicts and figures: from the last step each was tested at
    for c, P in parts.items():
        if FAMILY[c].startswith('enlarging') and not enl:
            continue
        if c not in last:
            P['why'] = UNTESTABLE
            continue
        P.update({'on': c in on_all, 'why': last[c]['why'], 'test': reading(last[c])})
        if c in sizes:
            P['test'].update({'size_folds': [r4(x) for x in sizes[c]['size_folds']], 'zero_folds': sizes[c]['zero_folds'],
                              'train_gain': round(sizes[c]['train_gain'], 5)})
    B['selection'] = sel
    tick()
    whole(B, parts, rows, info, on_all, enl, log, spy)
    B['parts'] = [parts[c] for c in FAMILY]
    return B


def whole(B, parts, rows, info, on, enl, log, spy=None):
    """The block's own numbers, on every player: the pooled side and the noises held at the fit on every player; the
    time side with the parts on; each link's size on top of the links on (in the order they switched on); the spread of
    a part that is off on top of the parts on, so that it is kept with its figures. spy (the self-test): takes the
    time side the block's spreads, sigma, pace and nodes come from."""
    every, every_by, _ = split(rows, None)
    fold, q = info['full'], info['full_noise']
    m0 = eta0(every_by, fold, q)
    T = fit_time_side(every, m0, 'U' in on, 'P' in on)
    T_all = T if ('U' in on and 'P' in on) else fit_time_side(every, m0, True, True)
    for c, k in (('U', 'sd_tu'), ('P', 'sd_tp')):
        parts[c]['sd'] = r4((T if c in on else T_all)[k])
    par = {}

    def sizes(fam, side):
        for c in [x for x in on if FAMILY[x] == fam] + [x for x in RULE['families'][fam] if x not in on]:
            if c in on or testable(c, on):
                run = link_run(fam, side, every, m0, fold, q)
                v, _, _ = search_link(lambda x: run(dict(par, **{LINK[c]: x}), every_by, True), c in BOTH)
                parts[c]['size'] = r4(v)
                if c in on:
                    par[LINK[c]] = v

    sizes('time links', T)
    LR, LW = par.get('LR', 0.0), par.get('LW', 0.0)
    if LR or LW:
        # the time side fitted again with the links on: the spreads of the intensities on, like sigma, the pace and the
        # nodes below, are this model's
        T = fit_time_side(every, m0, 'U' in on, 'P' in on, LR, LW)
        for c, k in (('U', 'sd_tu'), ('P', 'sd_tp')):
            if c in on:
                parts[c]['sd'] = r4(T[k])
    if spy is not None:
        spy['T'] = T
    mu, mu0, n = cell_means(every, m0, LR, LW, True)
    cells = {}
    for (cell, y), k in sorted(n.items()):
        if cell:
            c = cells.setdefault(cell, [None, None, 0, 0])
            c[2 if y else 3] = k
            if (cell, y) in mu:
                c[0 if y else 1] = r4(mu[(cell, y)])
    B['cells'] = cells
    B['cell_default'] = [r4(mu0[1]), r4(mu0[0])]
    B['sigma'] = r4(math.sqrt(T['sig2']))
    B['pace'] = {'sd': r4(T['sd_s']), 'noise': float('%.3g' % T['q_s'])}
    T = dict(T, mu=mu, mu0=mu0, LR=LR, LW=LW, kap=par.get('kap', 0.0))
    _, TN = time_pass(every, m0, T)
    for c in ('U', 'P'):
        if c in on:
            cnt = defaultdict(int)
            for r in every:
                if timed_row(r):
                    for k in ([r['u']] if c == 'U' else r['ph']):
                        cnt[k] += 1
            parts[c]['nodes'] = {k: [r4(v[0]), r4(v[1]), cnt[k]] for k, v in sorted(TN[NODES[c]].items())}
    B['enlarging'] = None
    if enl:
        par.clear()
        E = fit_enl_side(every, m0, 'EP' in on)
        E_all = E if 'EP' in on else fit_enl_side(every, m0, True)
        parts['EP']['sd'] = r4(E_all['sd_ep'])
        B['enlarging'] = {'base': r4(E['a0']), 'eta_mean': r4(E['mref']), 'habit': {'sd': r4(E['sd_a']), 'noise': float('%.3g' % E['q_a'])}}
        sizes('enlarging links', E)
        if 'EP' in on:
            E = dict(E, gam=par.get('gam', 0.0), kap=par.get('kap', 0.0))
            _, TN = enl_pass(every, m0, E)
            cnt = defaultdict(int)
            for r in every:
                if r['st'] and r['enl'] is not None:
                    for k in r['ph']:
                        cnt[k] += 1
            parts['EP']['nodes'] = {k: [r4(v[0]), r4(v[1]), cnt[k]] for k, v in sorted(TN['ep'].items())}
    log(f'  every player: sigma {B["sigma"]}, pace {B["pace"]}, ' + ', '.join(f'{c} {parts[c].get("size", parts[c].get("sd"))}' for c in FAMILY))


# ---- check_block: a subject's committed block against the rule and the repository. Standard library only.
READ = ('players', 'gain', 'gain_ci95', 'p', 'p_maxt', 'better', 'worse')


def check_block(s, R, log_rows, units):
    """The problems of one subject's time block: R is the subject as params.json keeps it (head, levels, time)."""
    bad = []
    B = R['time']
    lv = [t['id'] for t in R.get('levels', []) if t.get('on')]
    if B.get('levels') != lv:
        bad.append(f'{s} time: read the levels {B.get("levels")}, the levels on are {lv} (run timefit.py again)')
    if B.get('log') != log_rows:
        bad.append(f'{s} time: fitted on the rows {B.get("log")}, the levels on {log_rows}')
    P = {t.get('id'): t for t in B.get('parts', [])}
    if sorted(P) != sorted(FAMILY):
        return bad + [f'{s} time: the parts are {sorted(P)}, the rule has {sorted(FAMILY)}']
    for c, t in P.items():
        if t.get('family') != FAMILY[c]:
            bad.append(f'{s} time {c}: in the family {t.get("family")}, the rule puts it in {FAMILY[c]}')
        if bool(t.get('nodes')) != bool(t['on'] and c in NODES):
            bad.append(f'{s} time {c}: nodes are given for the intensity and propensity parts switched on, and only for them')
        for k, v in (t.get('nodes') or {}).items():
            if LF.PLAYER_LABEL.match(k):
                bad.append(f'{s} time {c}: a player label ({k})')
            if c == 'U' and k not in units:
                bad.append(f'{s} time U {k}: not in data/units.json')
            if len(v) != 3 or v[1] < 0 or v[1] > (t.get('sd') or 0) ** 2 * 1.01 + 1e-4:
                bad.append(f'{s} time {c} {k}: [mean, variance, answers] with a variance within the level\'s spread')
    for k, v in (B.get('cells') or {}).items():
        if LF.PLAYER_LABEL.match(k):
            bad.append(f'{s} time cells: a player label ({k})')
        if len(v) != 4 or any((v[i] is not None) != (v[i + 2] >= MIN_CELL) for i in (0, 1)):
            bad.append(f'{s} time cells {k}: a mean is given from {MIN_CELL} answers, and only then')
    sel = B.get('selection') or {}
    n = B.get('tested_players', 0)
    if n < RULE['min_players'] or B.get('verdict'):
        if B.get('verdict') != CANNOT_TELL or n >= RULE['min_players'] or sel or any(t['on'] or t['why'] != CANNOT_TELL for t in P.values()):
            bad.append(f'{s} time: {n} tested players: the verdict is "{CANNOT_TELL}", no part tested, every part off')
        return bad
    enl = B.get('enlarging_players', 0) >= RULE['min_players']
    on = []
    for fam, cands in RULE['families'].items():
        if fam.startswith('enlarging') and not enl:
            if fam in sel or any(P[c]['on'] or P[c]['why'] != CANNOT_TELL or 'test' in P[c] for c in cands):
                bad.append(f'{s} time {fam}: fewer than {RULE["min_players"]} test players with {RULE["min_enlarged"]} enlarged answers: nothing tested, every part off')
            continue
        bad += [f'{s} time {fam} {b}' for b in check_family(fam, sel.get(fam), P, on, n)]
        on += [c for c in cands if P[c]['on']]
    return bad


def check_family(fam, steps, P, on_before, n):
    """The recorded steps of one family, the rule applied again to their gains (judge), against the family's parts."""
    bad = []
    if not steps:
        return ['no recorded selection']
    left, floor, on, last = list(RULE['families'][fam]), 0.0, [], {}
    for k, st in enumerate(steps):
        try:
            entries = [(e[0], [float(x) for x in e[1]]) for e in st['tested']]
            if any(not math.isfinite(x) for _, g in entries for x in g):
                return bad + [f'step {k}: a gain that is not a number (a player with no observation is left out)']
            F, best = judge(entries, floor)
        except (TypeError, ValueError, IndexError, KeyError, ZeroDivisionError) as e:
            return bad + [f'step {k}: the recorded steps cannot be read ({e!r})']
        live = [c for c in left if testable(c, list(on_before) + on)]
        nt = [c for c in left if c not in live]
        if [e[0] for e in st['tested']] != live or st.get('not_testable', []) != nt:
            bad.append(f'step {k}: tests {[e[0] for e in st["tested"]]} with {st.get("not_testable", [])} not testable; the open parts are {live}, {nt} not testable')
        for e in st['tested']:
            if len(e[1]) > n or len(e[1]) != len(st['tested'][0][1]):
                bad.append(f'step {k} {e[0]}: {len(e[1])} gains for {n} tested players, one per player the step kept')
            if e[0] in F:
                last[e[0]] = F[e[0]]
                if bool(e[2]) != F[e[0]]['on']:
                    bad.append(f'step {k} {e[0]}: recorded as {"passing" if e[2] else "failing"}, the rule gives '
                               f'{"passing" if F[e[0]]["on"] else "failing"} ({F[e[0]]["why"]})')
        if st.get('on') != best:
            bad.append(f'step {k}: switches on {st.get("on")}, the rule switches on {best}')
        if best is None:
            if k != len(steps) - 1:
                bad.append(f'step {k}: switches nothing on, yet the selection goes on')
            break
        on.append(best)
        left.remove(best)
        floor = F[best]['p_maxt']
        if k == len(steps) - 1 and left:
            bad.append(f'step {k}: switches on {best} and the others are not tested again on top of it')
    for c in RULE['families'][fam]:
        t = P[c]
        if bool(t['on']) != (c in on):
            bad.append(f'{c}: {"on" if t["on"] else "off"} in the parts, {"on" if c in on else "off"} in the selection')
        if c not in last:
            if t['on'] or t['why'] != UNTESTABLE or 'test' in t:
                bad.append(f'{c}: never tested, so off and "{UNTESTABLE}"')
            continue
        mine = reading(last[c])
        a = t.get('test') or {}
        # a field the rule's reading has must be recorded as it gives it, and one it lacks (under the gate: the players
        # only) must not be recorded at all
        if t['why'] != last[c]['why'] or any(a.get(k) != mine.get(k) or (k in a) != (k in mine) for k in READ):
            bad.append(f'the reading of {c} is not what its recorded gains give')
    return bad


# ---- The block in the parameters file: one part per line, one node per line, one recorded test per line.
def dump_block(B):
    head = {k: v for k, v in B.items() if k not in ('parts', 'selection', 'cells')}
    out = [json.dumps(head)[:-1] + ', "cells": {']
    out.append(',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in B.get('cells', {}).items()) + '},')
    ps = []
    for t in B['parts']:
        meta = {k: v for k, v in t.items() if k != 'nodes'}
        if 'nodes' not in t:
            ps.append(json.dumps(meta))
            continue
        ns = ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in t['nodes'].items())
        ps.append(json.dumps(meta)[:-1] + ', "nodes": {\n' + ns + '\n}}')
    out.append('"parts": [\n' + ',\n'.join(ps) + '],')
    fams = []
    for fam, steps in B.get('selection', {}).items():
        sts = []
        for st in steps:
            extra = ', "not_testable": %s' % json.dumps(st['not_testable']) if 'not_testable' in st else ''
            sts.append('    {"on": %s%s, "tested": [\n%s]}' % (json.dumps(st['on']), extra, ',\n'.join('      ' + json.dumps(e) for e in st['tested'])))
        fams.append('  %s: [\n' % json.dumps(fam) + ',\n'.join(sts) + ']')
    out.append('"selection": {\n' + ',\n'.join(fams) + '}}')
    return '\n'.join(out)


def show(s, B):
    print(f"== {s}: {json.dumps(B['answers'])}; {B['tested_players']} test players, {B['enlarging_players']} with {RULE['min_enlarged']} enlarged")
    if B.get('verdict'):
        print('   ' + B['verdict'])
    print(f"   the state against PR 6's replay: {B.get('state_check')}; sigma {B.get('sigma')}, pace {B.get('pace')}, enlarging {B.get('enlarging')}")
    for t in B['parts']:
        x = t.get('test')
        fig = f" {x['players']} players" if x and 'gain' not in x else '' if not x else (f" gain {x['gain']:+.5f} [{x['gain_ci95'][0]:+.5f}, {x['gain_ci95'][1]:+.5f}] {x['better']}/{x['worse']} of {x['players']}"
                                f" p {x['p']:.4f} max-T {x['p_maxt']:.4f}" + (f" folds {x['size_folds']}" if 'size_folds' in x else ''))
        print(f"   {t['id']:2} {t['name']}: {'ON' if t['on'] else 'off'} ({t['why']}) size {t.get('size', t.get('sd'))}{fig}"
              + (f" nodes {len(t['nodes'])}" if t.get('nodes') else ''))
        if t['on'] and t['id'] in PLAYER_SIDE:
            print("      a player-side link passed: it goes back to Pierre (Q2) before anything switches it on")


# ---- A self-test on made-up players (no real answer): the joint update with the answer alone is stateStep's; a planted
# link and a planted unit intensity are found on the other players and switch on; without them nothing switches on.
def world(L, sd_unit, seed, players=10, answers=100, units='abcdefghijklmnopqrst', noise=0.35, photos=200, typed=0):
    """Made-up players: P(right) = 0.25 + 0.75 sig(eta), eta = root + their unit deviation; log seconds = 1.5 + pace +
    the unit's intensity - L eta (right answers) + noise. No mark of enlarging is logged. typed: as many more players
    who type every answer (a test player with no timed answer: no observation for the time channel)."""
    import random

    rg = random.Random(seed)
    inten = {u: rg.gauss(0, sd_unit) for u in units}
    rows, n = [], 0
    for pi in range(players + typed):
        root = rg.gauss(1.0, 0.9)
        pace = rg.gauss(0, 0.3)
        dev = {u: rg.gauss(0, 0.8) for u in units}
        typing = pi >= players
        for i in range(answers):
            u = rg.choice(units)
            eta = root + dev[u]
            y = 1 if rg.random() < (sig(eta) if typing else 0.25 + 0.75 * sig(eta)) else 0
            sec = math.exp(1.5 + pace + inten[u] - (L if y else 0.0) * eta + rg.gauss(0, noise))
            n += 1
            rows.append({'r': n, 'p': f'X{pi}', 's': 'x', 'u': u, 't': u, 'from': None, 'fmt': 'typed' if typing else 'k4',
                         'cell': 'q:t:1:' if typing else 'q:k4:1:', 'k': None if typing else 4, 'y': y, 'sp': '',
                         'ph': [f'{u}{rg.randrange(photos)}'], 'sec': round(min(600.0, sec), 1), 'enl': None, 'R': 1, 'st': 1, 'judged': 1,
                         'ms': i * (players + typed) + pi, 'ps': None})
    fold = {'c': 1.0, 'sd': {'player': 0.9, 'pu': 0.8}, 'nodes': {}}
    test = sorted({r['p'] for r in rows})
    return rows, {'test': test, 'levels': [], 'folds': {p: fold for p in test}, 'noise': {p: [0, 0] for p in test}, 'full': fold, 'full_noise': [0, 0]}


def selftest(jobs=1):
    import random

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
    # 2. a player with no observation for a family is left out of its step for every part, then the gate applies
    nan = float('nan')
    _, st6, L6 = forward('enlarging side', lambda on, live: {c: [0.01, 0.02, 0.01, 0.03, 0.02, 0.01, nan] for c in live})
    _, st4, L4 = forward('enlarging side', lambda on, live: {c: [0.01, 0.02, nan, 0.03, nan, 0.01, nan] for c in live})
    extra = {'kept': [L6['EP']['players'], L4['EP']['players']], 'on': [L6['EP']['on'], L4['EP']['on']], 'why4': L4['EP']['why'],
             'recorded': [len(st6[0]['tested'][0][1]), len(st4[0]['tested'][0][1])]}
    if extra['kept'] != [6, 4] or extra['on'] != [True, False] or extra['why4'] != CANNOT_TELL or extra['recorded'] != [6, 4]:
        bad.append(f'players with no observation: {extra}')
    # 3. six test players, two of whom type every answer: the time side keeps 4, under the gate it cannot tell and its
    # parts carry their players only; the links keep 6; check_block accepts the honest block and refuses it changed on
    # that family
    rows, info = world(0.6, 0.4, 11, players=4, typed=2)
    B = subject('x', rows, info, jobs)
    B['log'] = {'tab': 'Answers', 'first_row': 1, 'last_row': len(rows)}
    G = {t['id']: t for t in B['parts']}
    units = {r['u'] for r in rows}
    chk = lambda: check_block('x', {'levels': [], 'time': B}, B['log'], units)  # noqa: E731
    gate = {'tested_players': B['tested_players'], 'U': [G['U']['why'], G['U'].get('test')], 'P': [G['P']['why'], G['P'].get('test')],
            'R_players': (G['R'].get('test') or {}).get('players'), 'honest': chk()}
    G['U']['test']['gain'] = 0.01
    gate['reading'] = chk()
    del G['U']['test']['gain']
    st = B['selection']['time side'][0]
    st['tested'][0][2], st['on'] = True, 'U'
    gate['passing'] = chk()
    extra['gate'] = gate
    if (gate['tested_players'] != 6 or gate['U'] != [CANNOT_TELL, {'players': 4}] or gate['P'] != [CANNOT_TELL, {'players': 4}]
            or gate['R_players'] != 6 or gate['honest'] or not gate['reading'] or not gate['passing']):
        bad.append(f'the gate within a family: {gate}')
    # 4. made-up players: what was planted switches on, what was not stays off, and check_block accepts both records;
    # the planted world has an 11th test player who types every answer (no timed answer); the parameters file refuses
    # a number that is not one
    out = {}
    for name, L, sd in (('planted', 0.6, 0.4), ('none', 0.0, 0.0)):
        rows, info = world(L, sd, 11, typed=1 if L else 0)
        spy = {}
        B = subject('x', rows, info, jobs, spy=spy)
        B['log'] = {'tab': 'Answers', 'first_row': 1, 'last_row': len(rows)}
        P = {t['id']: t for t in B['parts']}
        out[name] = {c: {'on': t['on'], 'why': t['why'], 'size': t.get('size'), 'sd': t.get('sd'), **(t.get('test') or {})} for c, t in P.items()}
        if L > 0:
            T = spy['T']
            extra['typed'] = {'tested_players': B['tested_players'], 'time_side_players': P['U']['test']['players'], 'links_players': P['R']['test']['players']}
            # the links on refit the time side: the spreads written are that fit's, like its nodes, sigma and pace
            extra['refit'] = {'LR': r4(T['LR']), 'sd_tu': r4(T['sd_tu']), 'U_sd': P['U']['sd'], 'sigma': r4(math.sqrt(T['sig2'])), 'B_sigma': B['sigma']}
            if extra['typed'] != {'tested_players': 11, 'time_side_players': 10, 'links_players': 11}:
                bad.append(f'the typed-only test player: {extra["typed"]}')
            if not T['LR'] > 0 or P['U']['sd'] != r4(T['sd_tu']) or B['sigma'] != r4(math.sqrt(T['sig2'])):
                bad.append(f'the spreads are not those of the time side refitted with the links on: {extra["refit"]}')
            import tempfile

            with tempfile.TemporaryDirectory() as d:
                f = os.path.join(d, 'p.json')
                Pf = {'v': LF.FORMAT, 'log': B['log'], 'rule': LF.RULE, 'time_rule': RULE, 'subjects': {'x': {'levels': [], 'selection': {}, 'names': {}, 'time': B}}}
                LF.write_params(f, Pf)
                with open(f, encoding='utf-8') as fh:
                    json.loads(fh.read(), parse_constant=lambda t: bad.append(f'{t} written'))
                P['U']['test']['gain'] = nan
                try:
                    LF.write_params(f, Pf)
                    bad.append('a NaN was written into the parameters')
                except ValueError:
                    extra['nan_refused'] = True
                P['U']['test']['gain'] = out[name]['U']['gain']
        want = {'R': L > 0, 'U': sd > 0, 'W': False, 'P': False, 'X': False}
        got = {c: P[c]['on'] for c in want}
        if got != want:
            bad.append(f'{name}: on {got}, planted {want}')
        # the size is the value that predicts the others' next answers best, not an estimate of the planted value: on
        # these players it lands at or above it, within the search's range
        if L > 0 and not (0.3 < P['R']['test']['size_folds'][0] <= 1.0 and 0.3 < P['R']['size'] <= 1.0):
            bad.append(f'{name}: L_right estimated at {P["R"]["size"]} (folds {P["R"]["test"]["size_folds"]}), planted {L}')
        if sd > 0 and not 0.25 < P['U']['sd'] < 0.6:
            bad.append(f'{name}: the units\' intensity spread estimated at {P["U"]["sd"]}, planted {sd}')
        if P['E']['why'] != CANNOT_TELL or P['EP']['on']:
            bad.append(f'{name}: no enlarging logged, yet the enlarging parts are {P["E"]["why"]}, {P["EP"]["on"]}')
        for b in check_block('x', {'levels': [], 'time': B}, B['log'], {r['u'] for r in rows}):
            bad.append(f'{name}: check_block: {b}')
        out[name]['block'] = B
    print(json.dumps({'bad': bad, 'extra': extra, 'parts': {k: {c: v for c, v in o.items() if c != 'block'} for k, o in out.items()}}))
    return out, bad


def main(argv):
    if argv[:1] == ['--selftest']:
        return 1 if selftest()[1] else 0
    if len(argv) < 2 or argv[0] != 'run':
        print(__doc__)
        return 2
    opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d  # noqa: E731
    src = argv[1]
    if not LF.outside_repo(src):
        print('the export stays outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/rewrite-pr5/timefit.py')  # one heavy run at a time on the machine (rule W24)
    deadline = time.time() + BUDGET
    with open(src, encoding='utf-8') as f:
        X = json.load(f)
    log_rows = {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}
    blocks = {}
    for s in sorted(X['subjects']):
        if opt('--subject') and s != opt('--subject'):
            continue
        t0 = time.time()
        try:
            B = subject(s, [r for r in X['rows'] if r['s'] == s], X['subjects'][s], int(opt('--jobs', '1')), lambda x: print(x, flush=True), deadline)
        except Deadline:
            print(f'{s}: stopped at the clock (rule L11): {CANNOT_TELL}; no block written')
            continue
        B = {'log': log_rows, **B}
        show(s, B)
        print(f'   {time.time() - t0:.0f} s', flush=True)
        blocks[s] = B
    if opt('--params'):
        path = opt('--params')
        P = LF.read_params(path)
        if P['log'] != log_rows:
            print(f'the parameters were fitted on {P["log"]}, the export holds {log_rows}: fit the levels on the same rows first')
            return 1
        P['time_rule'] = RULE
        for s, B in blocks.items():
            if s in P['subjects']:
                P['subjects'][s]['time'] = B
        LF.write_params(path, P)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
