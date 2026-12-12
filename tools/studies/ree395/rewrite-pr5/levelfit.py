"""REE-395 rewrite, PR 5: the offline fit of the pooled parts, coarse first, and each level's acceptance test
(tools/studies/ree395/rewrite-pr5/README.md). Offline only: nothing here is served, and no score, draw or progress
reads its output.

Model, one answer of player p on a question of unit u (Q316's form, tools/studies/q316/fit.py, whose estimator this
tool calls: maximum marginal likelihood under the Laplace approximation):

    P(right) = g + (1 - g) sig(eta),   g the guess rate the game logged (core.js guessOf: 1 over the plausible names,
                                       |kN in the mode when fewer than the names shown), 0 for a name typed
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
    (c) the mean gain over the players is positive and the one-sided sign-flip test over the players, corrected within
        the level's family by Westfall and Young's step-down max-T (the lineage ranks of a subject are one family, its
        tags another; see maxt), is at RULE alpha.
A level whose partition of the answers is one already in the model, or that has a single node, has nothing to estimate.
A regression part (regression: the photos' descriptors as the prior mean of a photo part, REE-494, judged by
../photo-prior/priorfit.py) is tested the same way; no level of params.json is one.
Each step of a family's selection records what the decision rests on at full precision (each open level's spread and
per-player gains), so --check applies the rule again to it exactly (check_selection).

    python3 tools/studies/ree395/rewrite-pr5/levelfit.py run <export.json> <report.json> [--subject <id>]
                                                          [--params <params.json>] [--budget <minutes>]
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py inert <export.json> <report.json> --observers <observers.json>
                                                          [--subject <id>] [--params <params.json>] [--budget <minutes>]
    python3 tools/studies/ree395/rewrite-pr5/levelfit.py --check [<params.json>]

inert: the inert levels (README, "The inert levels"; run_inert), a Find the X's own format node and the observer of
the photos shown (observers.py), each judged by RULE on top of the levels on, written as a subject's "inert" key; the
levels are not fitted again.

run: the export of prep.js (kept outside the repository). The report (per-fold figures, calibration) is written outside
the repository; --params writes the fitted parameters (aggregates per node, no player data), replacing the subjects run.
--check: changes nothing; exit 1 when the committed parameters disagree with the repository (a node the lineage, the unit
registry or RULE no longer holds, a recorded selection that RULE applied again to its own figures does not give, a
reading of a level that its recorded figures do not give, a player label, or a file the game or the sheet loads that
names the parameters); a subject's time block (timefit.py) is checked the same way, the rule applied again to its
recorded gains (timefit.py check_block). Standard library only. One clock per run, 40 minutes at most (rule L11); run
takes the machine slot (rule W24, tools/slot.py), --check does not. run --params keeps every other subject as it is and
drops the time block of a subject it fits again (the block reads the levels: timefit.py runs after the levels).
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
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
PARAMS = os.path.join(HERE, 'params.json')

# ---- Declared before the real run (the README and the note repeat them; levelfit.test.js checks they agree).
RULE = {
    'min_answers': 100,  # a player is a test unit from this many answers in the subject (rule L11's default gate)
    'min_players': 5,  # fewer test units: the measure cannot tell (rule L11's default gate)
    'alpha': 0.05,  # one-sided, corrected within a family: the repository's 95% convention (tools/abilityeval.js), not structural
    'sd_floor': 0.02,  # Q316's boundary: a spread under it is 0
    'correction': 'step-down max-T',  # within a family, over the same sign patterns (Pierre, 2026-12-08 05:17; maxt)
}
FORMAT = 2  # params.json: 2 keeps each step's spreads and per-player gains at full precision (REE-399)
FIXED = ('c', 'prac_s', 'prac_u')
NUISANCE = ('player', 'pu', 'fmt')
TAGS = {'coral': ('view', 'quality', 'source', 'photos'), 'fish': ('ease', 'phase', 'framing', 'whole')}
NO_VALUE = (None, '', 'unknown', 'partly unknown')
CANNOT_TELL = 'the measure cannot tell'
SIGN = {'exact': 16, 'draws': 9999, 'seed': 12345}
# A format tested for a node of its own, and the format it is otherwise taken to be: a Find the X (one name, four
# tiles, one tapped) as a name chosen among four (k4), the same guess rate and the same number of alternatives. With
# the root in the model, a format with no node at all would only become the reference the others deviate from.
FMT_AS = {'find': 'k4'}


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
    if name.startswith('slope:'):  # a player's own slope on a count of their practice (REE-474): one node per player, weighted (weight)
        return 1.0, lambda r: [r['p']]
    if name.startswith('own:'):  # a player's own part at each node the row's own[<key>] names (REE-496, REE-498: ../../ree495/README.md)
        k = name[4:]
        return 1.0, lambda r: [r['p'] + '|' + x for x in (r.get('own') or {}).get(k, [])]
    if name == 'pair':  # the pooled closeness of each pair offered, the mean the player's own part deviates from (REE-496)
        return -1.0, lambda r: list((r.get('own') or {}).get('pair', []))
    if name == 'kind':  # a kind (life stage, sex, phase) under its unit, when the photos carry one (REE-500)
        return -1.0, lambda r: [r['kind']] if r.get('kind') else []
    if name.startswith('fmt-'):  # the formats, one of them read as the one it would be the same as (FMT_AS): no node of its own
        f = name[4:]
        return 1.0, lambda r: [FMT_AS[f] if r['fmt'] == f else r['fmt']]
    if name == 'observer':  # the observer of the photos shown (observers.py), when they have one
        return -1.0, lambda r: [r['ob']] if r.get('ob') else []
    # The levels of the photo part (../photo-part/prep.js gives a row its o, st and key; README there):
    if name == 'obs':  # the specimen: the observation the photos shown come from
        return -1.0, lambda r: [r['o']] if r.get('o') else []
    if name == 'photo':  # the photos shown: one photo, or the set a question shows together (one node: one set of parameters)
        return -1.0, lambda r: [r['st']] if r.get('st') else []
    if name.startswith('key:'):  # a rank of the subject's hand-made Key view above the unit asked
        rank = name[4:]
        return -1.0, lambda r: [r['key'][rank]] if rank in (r.get('key') or {}) else []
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


def regression(name):
    """A regression part (REE-494; ../photo-prior/README.md): (sign in eta, a row's {column: value}), or None for a
    factor. Each column takes a fitted weight, and the weights of one part are drawn around 0 with one fitted spread,
    as a level's nodes are (a weight the answers do not support stays near 0). It gives the prior mean a level's nodes
    deviate from. desc: the descriptors of the photos shown (../photo-prior/prep.js gives a row its z), a difficulty;
    a row without one takes nothing from it."""
    if name == 'desc':
        return -1.0, lambda r: r.get('z') or {}
    return None


def weight(name):
    """What a row weighs on its node of a factor: None for 1, every level's. A player's own slope (slope:<count>, REE-474:
    ../../ree474/README.md) weighs the log of 1 + that count of the row (np: the player's earlier answers in the subject;
    nu: on the unit), so its node is a rate, in logits per unit of that log."""
    if name.startswith('slope:'):
        k = name[6:]
        return lambda r: math.log1p(r.get(k, 0))
    return None


def player_side(name):
    """A factor of the player's own side: the held-out filter starts it at 0 and moves it with the player's answers."""
    return name in ('player', 'pu') or name.startswith('slope:') or name.startswith('own:')


def nuisance(name):
    """A part every model holds, never tested as a level: the player side, the formats (one of them pooled or not)."""
    return name in NUISANCE or name.startswith('fmt-')


def fixed_vals(r):
    return (1.0, math.log1p(r.get('np', 0)), math.log1p(r.get('nu', 0)))


def guess(r):
    """The guess rate prep.js exports (core.js guessOf)."""
    return r['g']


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
        reg = regression(name)
        if reg:  # a regression part: one column per descriptor, the row's value on it; one spread for its weights
            sign, feats = reg
            cols = {}
            for i, r in enumerate(rows):
                for k, v in feats(r).items():
                    if not v:
                        continue
                    if k not in cols:
                        cols[k] = len(cols)
                    I.append(i)
                    J.append(col + cols[k])
                    V.append(sign * v)
            if cols:
                blocks.append({'name': name, 'start': col, 'q': len(cols), 'levels': list(cols), 'par': name})
                col += len(cols)
            continue
        sign, keys = factor(name)
        wt = weight(name)
        lv = {}
        for i, r in enumerate(rows):
            for key in keys(r):
                if key not in lv:
                    lv[key] = len(lv)
                I.append(i)
                J.append(col + lv[key])
                V.append(sign if wt is None else sign * wt(r))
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


def reg_mean(r, M, name):
    """What a regression part gives a row at the fit M: the sum of its weights times the row's columns (0 without one)."""
    w = M['effects'].get(name, {})
    return sum(w.get(k, 0.0) * v for k, v in regression(name)[1](r).items())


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
        if player_side(name):
            continue
        if regression(name):
            eta += regression(name)[0] * reg_mean(r, M, name)
            continue
        sign, keys = factor(name)
        eff = M['effects'].get(name, {})
        for key in keys(r):
            eta += sign * eff.get(key, 0.0)
    return eta


# Two more keys of predict's side (REE-485, ../../ree485/README.md), each off when absent (the filter is then what it
# was, to the last digit). vol: the level's drift learned per player, an object with q (the drift added to the level's
# variance before this answer) and step(surprise, information, the variance of the answer's logit without q), called
# after the answer, whose new q is read from the next answer on (../../ree485/drift.py Vol: Glicko-2's volatility, one
# answer a rating period). learn: a function of the row; an answer it refuses is predicted and moves no part.
def predict(rows, M, facs, side=None):
    """The next-answer chance of each row of one held-out player, in their order. Their level a (variance SD_player^2)
    and unit deviations d_u (SD_pu^2) start at 0; after each answer each moves by its variance times the surprise,
    damped by 1 + V h (V the sum of the two variances, h the Fisher information). The chance integrates the
    uncertainty left (the logistic-normal approximation eta / sqrt(1 + pi V / 8)).
    A player's own slopes (the factors slope:<count> among facs; REE-474) are parts like the level: each starts at 0
    with its spread, loads its row's weight (weight) on eta, and takes its share of the same surprise.
    A player's own parts at other nodes (the factors own:<key>; REE-496, REE-498) are parts like their unit deviations:
    one per node the row names, from 0 with the level's spread at its first answer, moved by the same surprise.
    side (none: the filter above, to the last digit): {q: (root, unit), the process noise a part's variance grows by
    before each answer that reads it (the state's answer clock, core.js stateStep); trace: a function called after each
    answer with (its index, its row, {a, va, d, vd, slopes: {factor: [mean, variance]}, h}), the filter's own state,
    read and never changed; grow: (bs, bu), study B's diminishing practice gains (REE-480): after the update on an
    answer, the level's mean moves by bs log((N + 2) / (N + 1)) and the unit part's by bu log((n + 2) / (n + 1)), N and n
    the player's earlier answers in these rows and on the unit, the variances unchanged; eta: each row's pooled_eta,
    computed once by the caller (the same numbers, faster when one player is filtered many times)}."""
    va = M['sd'].get('player', 0.0) ** 2
    vu0 = M['sd'].get('pu', 0.0) ** 2
    vol, learn = (side or {}).get('vol'), (side or {}).get('learn')
    q = (side or {}).get('q') or (0.0, 0.0)
    trace = (side or {}).get('trace')
    bs, bu = (side or {}).get('grow') or (0.0, 0.0)
    eta0 = (side or {}).get('eta')
    slopes = [(n, weight(n), [0.0, M['sd'].get(n, 0.0) ** 2]) for n in facs if n.startswith('slope:')]
    owns = [(factor(n)[1], M['sd'].get(n, 0.0) ** 2, {}) for n in facs if n.startswith('own:')]
    a, d, vd, out, nu = 0.0, {}, {}, [], {}
    for i, r in enumerate(rows):
        g, u = guess(r), r['u']
        # an answer learn refuses is predicted from the state with the drift it would add, and then leaves the state as it
        # was: no mean, no variance (not the drift's growth either), no volatility step
        moves = not (learn and not learn(r))
        va0 = va + (vol.q if vol else 0.0) + q[0]
        if moves:
            va = va0
        ws = [w(r) for _, w, _ in slopes]
        m = (pooled_eta(r, M, facs) if eta0 is None else eta0[i]) + a + d.get(u, 0.0) + sum(w * x[2][0] for w, x in zip(ws, slopes))
        vu = vd.get(u, vu0) + q[1]
        V = va0 + vu + sum(w * w * x[2][1] for w, x in zip(ws, slopes))
        # a player's own parts (own:<key>), each [mean, variance] from 0 and its level's spread at its first answer
        mine = [st.setdefault(k, [0.0, v0]) for keys, v0, st in owns for k in keys(r)]
        m, V = m + sum(x[0] for x in mine), V + sum(x[1] for x in mine)
        out.append(g + (1 - g) * sig(m / math.sqrt(1 + math.pi * V / 8)))
        s = sig(m)
        p = min(max(g + (1 - g) * s, 1e-12), 1 - 1e-12)
        d1 = (1 - g) * s * (1 - s)
        grad = (r['y'] - p) * d1 / (p * (1 - p))
        h = d1 * d1 / (p * (1 - p))
        if moves:
            den = 1 + V * h
            if vol:
                vol.step(grad, h, V - vol.q)
            a += va * grad / den
            d[u] = d.get(u, 0.0) + vu * grad / den
            va -= va * va * h / den
            vd[u] = vu - vu * vu * h / den
            for w, x in zip(ws, slopes):
                v = x[2][1]
                x[2][0] += w * v * grad / den
                x[2][1] = v - w * w * v * v * h / den
            if bs or bu:
                n = nu.get(u, 0)
                a += bs * math.log((i + 2) / (i + 1))
                d[u] += bu * math.log((n + 2) / (n + 1))
                nu[u] = n + 1
            for x in mine:
                x[0], x[1] = x[0] + x[1] * grad / den, x[1] - x[1] * x[1] * h / den
        else:
            h = 0.0
        if trace:
            trace(i, r, {'a': a, 'va': va, 'd': d, 'vd': vd, 'slopes': {x[0]: x[2] for x in slopes}, 'h': h})
    return out


def logloss(p, y):
    p = min(max(p, 1e-12), 1 - 1e-12)
    return -(math.log(p) if y else math.log(1 - p))


# ---- The test over the players and its correction within a family. Standard library only: --check runs it again.
def sign_patterns(n):
    """The sign patterns over n players, one list of +1 / -1 per pattern, and whether they are all of them: every one of
    the 2^n up to SIGN exact players (the observed pattern, all +1, among them), else SIGN draws seeded draws (Python's
    own generator, so --check draws the same ones)."""
    if n <= SIGN['exact']:
        return [[1 - 2 * ((k >> i) & 1) for i in range(n)] for k in range(2**n)], True
    rng = random.Random(SIGN['seed'])
    out = []
    for _ in range(SIGN['draws']):
        bits = rng.getrandbits(n)
        out.append([1 - 2 * ((bits >> i) & 1) for i in range(n)])
    return out, False


def t_of(total, n, ss):
    """The one-sample t of n gains from their sum and their sum of squares (a sign pattern keeps the sum of squares, so
    t is a monotone function of the sum: each level's own sign-flip p is the same with t or with the mean). All the
    gains of one sign and one size: +-infinity; all 0: 0."""
    m = total / n
    v = ss / n - m * m
    if v <= ss / n * 1e-12:
        return 0.0 if m == 0 else math.copysign(math.inf, m)
    return m * math.sqrt((n - 1) / v)


def at_least(x, ref):
    """x reaches ref, a tie included (up to the rounding of the sums)."""
    if math.isinf(ref):
        return x >= ref
    return x >= ref - 1e-9 * max(1.0, abs(ref))


def maxt(G, floor=0.0):
    """Westfall and Young's step-down max-T (1993) over the levels open at one step of a family. G: one list of
    per-player gains per level, the players in one order. Every level is flipped by the same sign pattern of the players
    (a player's gains move together), so the dependence between the levels is kept. The statistic of a level is the t
    of its gains. Ordered by their observed t, largest first, the r-th level's adjusted p is the share of patterns whose
    largest t among the levels from the r-th on reaches its observed t, and never below the one before it nor below
    floor (the adjusted p of the level the family switched on at the step before). Returns (t, p, p_adj) in the order of
    G: each level's observed t, its own sign-flip p (max-T over itself alone) and its adjusted p."""
    m, n = len(G), len(G[0])
    pats, exact = sign_patterns(n)
    share = (lambda k: k / len(pats)) if exact else (lambda k: (1 + k) / (len(pats) + 1))  # the observed one: +1
    ss = [sum(x * x for x in g) for g in G]
    obs = [t_of(sum(g), n, ss[j]) for j, g in enumerate(G)]
    T = [[t_of(sum(s * x for s, x in zip(pat, g)), n, ss[j]) for j, g in enumerate(G)] for pat in pats]
    p = [share(sum(1 for row in T if at_least(row[j], obs[j]))) for j in range(m)]
    order = sorted(range(m), key=lambda j: (-obs[j], j))
    adj, run = [0.0] * m, floor
    for r, j in enumerate(order):
        rest = order[r:]
        run = max(run, share(sum(1 for row in T if at_least(max(row[i] for i in rest), obs[j]))))
        adj[j] = run
    return obs, p, adj


def sign_flip(d):
    """One-sided sign-flip test that the mean of d (one value per player) is above 0: max-T over one level."""
    return maxt([list(d)])[1][0]


def decide(tau, tested, p_adj, gain):
    """RULE's verdict from a level's own figures: (on, why)."""
    if tested < RULE['min_players']:
        return False, CANNOT_TELL
    if tau < RULE['sd_floor']:
        return False, 'spread at 0'
    if gain is None or p_adj is None:
        return False, CANNOT_TELL
    if gain > 0 and p_adj <= RULE['alpha']:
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
            if regression(o):  # a regression part has no nodes: it splits no answers
                continue
            _, kb = factor(o)
            ab, ba, ok = {}, {}, True
            for r in self.rows:
                x, y = tuple(ka(r)), tuple(kb(r))
                # a row with no node in one factor and a node in the other: the two terms differ on that row
                if bool(x) != bool(y) or ab.setdefault(x, y) != y or ba.setdefault(y, x) != x:
                    ok = False
                    break
            if ok:
                return o
        return None

    def test_level(self, base, name, tested=()):
        """One level on top of base: its spread on the whole log and its held-out gain per player. tested: the levels
        of its family already tested (a level with the partition of one of them is that level: tested once)."""
        if regression(name):
            return self.test_reg(base, name)
        nodes = self.nodes_of(name)
        res = {'id': name, 'nodes_seen': len(nodes), 'answers': sum(nodes.values()), 'tested_players': len(self.test)}
        pooled = [f for f in base if not nuisance(f)] + list(tested)
        same = self.same_partition(name, pooled) if len(nodes) > 1 else None
        if len(nodes) < 2 or same:
            res.update({'on': False, 'why': 'one node: nothing to estimate' if len(nodes) < 2 else f'the same partition as {same}', 'skip': True})
            return res
        with_ = list(base) + [name]
        M = self.fit_full(with_, self.fit_full(base)['psi'])
        res['tau'] = M['sd'][name]
        res['ci95'] = self.interval(M, name)
        return self.compare(res, base, with_)

    def test_reg(self, base, name):
        """One regression part (regression) on top of base, judged like a level. The figure RULE reads as its spread
        (tau) is the standard deviation, over the answers that have a column, of what the part gives them at the fit
        on the whole log: under RULE sd_floor the model is the one without it. (Its weights' own spread, weights_sd, is
        in logits per unit of a column, not what a question takes from the part.)"""
        _, feats = regression(name)
        cols, mine = {}, []
        for r in self.rows:
            z = {k: v for k, v in feats(r).items() if v}
            if z:
                mine.append(r)
            for k in z:
                cols[k] = cols.get(k, 0) + 1
        res = {'id': name, 'nodes_seen': len(cols), 'answers': len(mine), 'tested_players': len(self.test)}
        if not cols:
            res.update({'on': False, 'why': 'no descriptor: nothing to estimate', 'skip': True})
            return res
        with_ = list(base) + [name]
        M = self.fit_full(with_, self.fit_full(base)['psi'])
        m = [reg_mean(r, M, name) for r in mine]
        mu = sum(m) / len(m)
        res['tau'] = math.sqrt(sum((x - mu) ** 2 for x in m) / len(m))
        var = variances(M['D'], M, name)
        res['weights'] = {k: [w, var[k]] for k, w in M['effects'][name].items()}
        res['weights_sd'] = [M['sd'][name], self.interval(M, name)]
        return self.compare(res, base, with_)

    def compare(self, res, base, with_):
        """The held-out test of res's level: with_ (the model with it) against base (without), over the test players."""
        import numpy as np
        from scipy import stats

        if len(self.test) < RULE['min_players']:
            res.update({'on': False, 'why': CANNOT_TELL})
            return res
        a, b = self.heldout(base), self.heldout(with_)
        gains = [float(a[t][0] - b[t][0]) for t in self.test]  # one per test player, in one order for every level
        n = len(gains)
        mean = sum(gains) / n
        se = float(np.std(gains, ddof=1) / math.sqrt(n))
        tq = float(stats.t.ppf(0.975, n - 1))
        res.update({
            'gains': gains,
            'gain': mean,
            'gain_ci95': [mean - tq * se, mean + tq * se],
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
    """Max-T within one family (floor: see maxt), then RULE's verdict of each level. A level with fewer tested players
    than RULE asks has no gains and is not in the correction."""
    live = [t for t in tests if t.get('gains')]
    if live:
        for t, *fig in zip(live, *maxt([t['gains'] for t in live], floor)):
            t['t'], t['p'], t['p_maxt'] = fig
    for t in tests:
        if not t.get('skip') and 'on' not in t:
            t['on'], t['why'] = decide(t.get('tau', 0.0), t['tested_players'], t.get('p_maxt'), t.get('gain'))
    return tests


def pick(ok):
    """The level a step switches on among those that pass: the smallest adjusted p, then the largest t (max-T's own
    order), then the first named."""
    return min(ok, key=lambda t: (t['p_maxt'], -t['t'])) if ok else None


def select(names, test):
    """Forward selection within one family. test(on, name, tested) tests one level on top of the base and the family's
    levels already switched on (on). Step 0 tests every level on the base (a level with the partition of one tested
    before it is skipped, once). At each step the open levels are corrected together by step-down max-T over the same
    sign patterns (maxt), never below the adjusted p of the level switched on before; the passing level with the
    smallest adjusted p switches on, and the others are tested again on top of it: the next step's max runs over the
    levels that remain. The selection stops when none passes: two levels that carry one signal cannot both switch on by
    passing on the same base. Returns (the tests in the order of names, each with its last figures; the levels switched
    on, in order; the steps, each {'on': the level switched on or None, 'tested': [step_entry, ...] for every level open
    at that step})."""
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
        best = pick([t for t in live if t['on']])
        steps.append({'on': best and best['id'], 'tested': [step_entry(t) for t in live]})
        if not best:
            break
        chosen.append(best['id'])
        floor = best['p_maxt']
        live = [test(list(chosen), t['id'], ()) for t in live if t is not best]
        for t in live:
            out[t['id']] = t
    return [out[n] for n in names], chosen, steps


def step_entry(t):
    """One level of one step of the selection, as the parameters file keeps it: [id, tau, gains, passes], the spread
    and the per-player gains at full precision (what RULE decides on; None when the level was not tested over the
    players), so that --check applies RULE again to them exactly."""
    return [t['id'], None if t.get('tau') is None else float(t['tau']), t.get('gains'), bool(t['on'])]


def replay(steps):
    """RULE applied again to the recorded steps of one family: for each step, {id: the level's figures as the run made
    them (tau, players, gain, t, p, p_maxt, better, worse, on, why)} and the level the rule switches on."""
    out, floor = [], 0.0
    for st in steps:
        tests = []
        for e in st['tested']:
            g = e[2] or None
            t = {'id': e[0], 'tau': e[1] if e[1] is not None else 0.0, 'tested_players': len(g) if g else 0}
            if g:
                t.update({'gains': g, 'gain': sum(g) / len(g), 'better': sum(1 for x in g if x > 0), 'worse': sum(1 for x in g if x < 0)})
            tests.append(t)
        family(tests, floor)
        best = pick([t for t in tests if t['on']])
        out.append(({t['id']: t for t in tests}, best and best['id']))
        if best:
            floor = best['p_maxt']
    return out


def check_selection(steps, levels):
    """The recorded steps of one family against RULE and the family's levels. RULE is applied again to each step's
    recorded figures, kept at full precision (replay): each level's verdict and the level switched on must be the ones
    recorded. Also checked: step 0 opens the family's tested levels; the next step tests the open levels less the one
    switched on; only the last step switches nothing on; the levels on are exactly those the steps switched on; and each
    level's reading (its spread, gain, p values and counts, rounded) is what its last recorded figures give."""
    bad = []
    live = [t for t in levels if 'tau' in t]
    want = {t['id'] for t in live}
    if not steps:
        return [f'{levels[0]["family"]}: no recorded selection'] if live else []
    try:
        again = replay(steps)
    except (TypeError, ValueError, IndexError, ZeroDivisionError) as e:
        return [f'the recorded steps cannot be read ({e!r})']
    last = {}
    for k, (st, (R, best)) in enumerate(zip(steps, again)):
        T = {e[0]: e for e in st['tested']}
        if set(T) != want or len(T) != len(st['tested']):
            bad.append(f'step {k}: tests {sorted(T)}, the open levels are {sorted(want)}')
        for i, e in T.items():
            last[i] = R[i]
            if bool(e[3]) != R[i]['on']:
                bad.append(f'step {k} {i}: recorded as {"passing" if e[3] else "failing"}, the rule gives '
                           f'{"passing" if R[i]["on"] else "failing"} ({R[i]["why"]})')
        if st['on'] != best:
            bad.append(f'step {k}: switches on {st["on"]}, the rule switches on {best}')
        if st['on'] is None:
            if k != len(steps) - 1:
                bad.append(f'step {k}: switches nothing on, yet the selection goes on')
            continue
        if st['on'] not in T:
            bad.append(f'step {k}: switches on {st["on"]}, which it did not test')
        want = want - {st['on']}
        if k == len(steps) - 1 and want:
            bad.append(f'step {k}: switches on {st["on"]} and the others are not tested again on top of it')
    on = {st['on'] for st in steps if st['on']}
    for t in live:
        if bool(t['on']) != (t['id'] in on):
            bad.append(f'{t["id"]}: {"on" if t["on"] else "off"} in the levels, {"on" if t["id"] in on else "off"} in the selection')
        if t['id'] in last:
            mine = level_entry(last[t['id']])
            a, b = t.get('test') or {}, mine.get('test') or {}
            if any(t.get(k) != mine.get(k) for k in ('tau', 'why')) or bool(a) != bool(b) or any(a.get(k) != b[k] for k in READ if k in b):
                bad.append(f'the reading of {t["id"]} is not what its recorded gains give')
    return bad


def ranks_of(rows, field='lin'):
    """The ranks the rows hold in a path field ({rank: node}, written from the unit up: prep.js `lin`, the photo part's
    `key`), broadest first: a rank's depth is the most ranks found above it on any path."""
    ranks = []
    for r in rows:
        for k in r.get(field) or {}:
            if k not in ranks:
                ranks.append(k)
    depth = {k: 0 for k in ranks}
    for r in rows:
        ks = list(r.get(field) or {})
        for i, k in enumerate(ks):
            depth[k] = max(depth[k], len(ks) - 1 - i)
    ranks.sort(key=lambda k: depth[k])
    return ranks


def run_subject(subject, rows, nodes, clock=None, log=None):
    """The whole sequence for one subject: {players, levels: [...], fixed, player_side}."""
    log = log or (lambda s: None)
    S = Study(rows, clock, log)
    ranks = ranks_of(rows)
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


# ---- The inert levels (README, "The inert levels"): each judged by RULE on top of the levels on, none switched on in the
# served model here. Switching one on goes through a refit (run) and a rules version, later.
FIND = 'fmt:find'  # a Find the X's own format node, against a Find the X taken as a k4 question (fmt-find, FMT_AS)
OBSERVER = 'observer'  # the observer of the photos shown (observers.py), a photo grouping level beside the tags
INERT = {'formats': (FIND,), 'photos': ('tag:*', OBSERVER)}  # the families, each with its own max-T
# The guess rate the inert levels read: the one the game logged (core.js guessOf; a Find the X's four tiles, 1 / 4).
# PR 7's computed guess (#1851) is switched off (its test did not pass): the Find the X's node absorbs what the logged
# one misses, until a refit at which the computed guess switches on.
GUESS = 'logged'
OBSERVER_ID = re.compile(r'^o:[0-9a-f]{12}$')  # observers.py observer_id: no login, no credit


def one_value(vals):
    """The value every photo of a question shares (survey-b/count.js oneValue), else None: no photo, a photo without
    one, or photos of several."""
    if not vals or any(v is None for v in vals):
        return None
    return vals[0] if len(set(vals)) == 1 else None


def with_observers(rows, obs):
    """Each row's observer ('ob'): the one its photos (prep.js keyPhotos) share in obs ({photo: observer id})."""
    for r in rows:
        r['ob'] = one_value([obs.get(f) for f in r.get('ph') or []])
    return rows


def run_inert(subject, rows, P, clock=None, log=None):
    """The inert levels of one subject, on top of its levels on in P (the subject as params.json holds it; nothing is
    fitted again there). Family 'formats': the Find the X's own format node against a Find the X read as a name chosen
    among four (FMT_AS). Family 'photos': the subject's tags and the observer, the forward selection and max-T of the tags' family,
    on top of the formats' verdict. Returns the block's figures (inert_of keeps them)."""
    log = log or (lambda s: None)
    S = Study(rows, clock, log)
    on = [t['id'] for t in P['levels'] if t['on']]
    base = list(NUISANCE) + on
    pooled = ['fmt-find' if f == 'fmt' else f for f in base]
    n_find = sum(1 for r in rows if r['fmt'] == 'find')

    def test_find(chosen, name, tested):
        res = {'id': FIND, 'family': 'formats', 'nodes_seen': 1 if n_find else 0, 'answers': n_find, 'tested_players': len(S.test)}
        if not n_find:
            res.update({'on': False, 'why': 'no Find the X answer: nothing to estimate', 'skip': True})
            return res
        psi = S.fit_full(pooled)['psi']
        M = S.fit_full(base, {**psi, 'fmt': psi['fmt-find']})
        res['tau'] = M['sd']['fmt']  # the formats' spread, the Find the X's node among them
        res['ci95'] = S.interval(M, 'fmt')
        t = S.compare(res, pooled, base)
        log(f'  {subject} {FIND}: ' + json.dumps({k: v for k, v in t.items() if k != 'calibration'}))
        return t

    tests_f, chosen_f, sel_f = select([FIND], test_find)
    base2 = base if chosen_f else pooled

    def test_photo(chosen, name, tested):
        t = S.test_level(base2 + chosen, name, tested)
        t['family'] = 'photos'
        log(f'  {subject} {name} on top of {chosen}: ' + json.dumps({k: v for k, v in t.items() if k != 'calibration'}))
        return t

    names = ['tag:' + t for t in TAGS.get(subject, ())] + [OBSERVER]
    tests_p, chosen_p, sel_p = select(names, test_photo)
    levels = tests_f + tests_p
    M = S.fit_full(base2 + chosen_p)
    for t in tests_p:
        if t['on']:
            var, cnt = variances(M['D'], M, t['id']), S.nodes_of(t['id'])
            t['tau_joint'] = M['sd'][t['id']]
            t['nodes'] = {k: [M['effects'][t['id']][k], var[k], cnt[k]] for k in sorted(cnt)}
    find = None
    if n_find:  # the Find the X's node, on or off: at the fit where it has one, the photo levels on included
        Mf = S.fit_full(base + chosen_p)
        find = [Mf['effects']['fmt']['find'], variances(Mf['D'], Mf, 'fmt')['find'], n_find]
        if chosen_f:
            tests_f[0]['tau_joint'] = Mf['sd']['fmt']
            tests_f[0]['nodes'] = {'find': find}
    return {
        'base': on,
        'guess': GUESS,
        'answers': {'all': len(rows), 'find': n_find, 'find_right': sum(r['y'] for r in rows if r['fmt'] == 'find'),
                    'observed': sum(1 for r in rows if r.get('ob')), 'observers': len({r['ob'] for r in rows if r.get('ob')})},
        'players': len(S.players),
        'tested_players': len(S.test),
        'verdict': None if len(S.test) >= RULE['min_players'] else CANNOT_TELL,
        'levels': levels,
        'find': find,
        'selection': {'formats': sel_f, 'photos': sel_p},
    }


def inert_of(R, log):
    """The block params.json keeps: aggregates only (a node by its format or its observer id, never a login)."""
    lv = []
    for t in R['levels']:
        e = level_entry(t)
        if t.get('nodes'):
            e['tau_joint'] = r4(t['tau_joint'])
            e['nodes'] = {k: [r4(v[0]), r4(v[1]), v[2]] for k, v in t['nodes'].items()}
        lv.append(e)
    f = R['find']
    return {'log': log, 'base': R['base'], 'guess': R['guess'], 'answers': R['answers'], 'players': R['players'],
            'tested_players': R['tested_players'], 'verdict': R['verdict'], 'levels': lv,
            'find': None if f is None else [r4(f[0]), r4(f[1]), f[2]], 'selection': R['selection']}


def check_inert(s, B, R, log):
    """One subject's inert block against RULE, its family's ids and the levels beside it (R: the subject's record)."""
    bad = []
    if B.get('log') != log:
        bad.append(f'{s} inert: fitted on {B.get("log")}, the levels on {log}')
    if B.get('base') != [t['id'] for t in R['levels'] if t['on']]:
        bad.append(f'{s} inert: its base is not the levels on beside it')
    if B.get('guess') != GUESS:
        bad.append(f'{s} inert: guess {B.get("guess")!r}, levelfit.py reads {GUESS!r}')
    want = {'formats': [FIND], 'photos': ['tag:' + t for t in TAGS.get(s, ())] + [OBSERVER]}
    fam = {}
    for t in B.get('levels', []):
        fam.setdefault(t.get('family'), []).append(t)
        for k, v in (t.get('nodes') or {}).items():
            ok = (k == 'find') if t['id'] == FIND else bool(OBSERVER_ID.match(k)) if t['id'] == OBSERVER else True
            if PLAYER_LABEL.match(k) or not ok:
                bad.append(f'{s} inert {t["id"]}: node {k} is not a format or an anonymous observer id')
            if node_bad(v, t.get('tau_joint')):
                bad.append(f'{s} inert {t["id"]} {k}: [effect, variance, answers] with a variance within the level\'s spread')
        if bool(t.get('nodes')) != bool(t['on']):
            bad.append(f'{s} inert {t["id"]}: nodes are given for the levels switched on, and only for them')
    if {k: [t['id'] for t in v] for k, v in fam.items()} != want:
        bad.append(f'{s} inert: the levels are not {want}')
    for name, tests in fam.items():
        for b in check_selection(B.get('selection', {}).get(name, []), tests):
            bad.append(f'{s} inert {name} {b}')
    n = (B.get('answers') or {}).get('find')
    f = B.get('find')
    if (f is None) != (not n) or (f is not None and (len(f) != 3 or f[1] < 0 or f[2] != n)):
        bad.append(f'{s} inert: the Find the X node is [effect, variance, answers] when it has answers, else null')
    return bad


# ---- The committed parameters: aggregates per level and per node, nothing of a player.
def r4(x):
    return None if x is None else round(float(x), 4)


CURV = 0.25  # the most curvature one right answer can add to log(g + (1 - g) sig(eta)): its supremum over g and eta


def node_bad(v, tau_joint):
    """Whether a recorded node [effect, variance, answers] cannot come from the fit: not three figures, a negative
    variance, or a variance above what its level's spread allows. A node's variance is the inverse curvature at the mode
    (Q316: the observed curvature), its prior's share 1 / tau^2. Without a guess every answer adds curvature, so the
    variance stays under tau^2. With a guess a right answer can take some away, at most CURV each, so the variance of a
    node of n answers is at most tau^2 / (1 - n tau^2 CURV) while that is positive, and has no bound past it (a node of
    one or two answers on rows 4268 to 11748 stood 1 to 3% above tau^2: REE-437). 1% and 1e-4 for the two figures'
    rounding. A level recorded without its joint spread has no upper bound."""
    if len(v) != 3 or v[1] < 0:
        return True
    if not tau_joint:
        return False
    room = 1 - v[2] * tau_joint ** 2 * CURV
    return room > 0 and v[1] > tau_joint ** 2 / room * 1.01 + 1e-4


READ = ('players', 'gain', 'p', 'p_maxt', 'better', 'worse')  # the reading of a test that --check derives again


def level_entry(t):
    """One level as the parameters file keeps it for reading: its figures rounded (the decision's own figures are in
    the recorded steps, at full precision). The keys a made-up or replayed test lacks are left out."""
    e = {'id': t['id'], **({'family': t['family']} if 'family' in t else {}), 'on': bool(t['on']), 'why': t['why']}
    e.update({k: t[k] for k in ('nodes_seen', 'answers') if k in t})
    if 'tau' in t:
        e['tau'] = r4(t['tau'])
        if 'ci95' in t:
            e['ci95'] = [r4(x) for x in t['ci95']]
    if 'p' in t:
        e['test'] = {'players': t['tested_players'], 'gain': round(t['gain'], 5)}
        if 'gain_ci95' in t:
            e['test']['gain_ci95'] = [round(x, 5) for x in t['gain_ci95']]
        e['test'].update({'p': round(t['p'], 6), 'p_maxt': round(t['p_maxt'], 6), 'better': t['better'], 'worse': t['worse']})
    return e


def params_of(subject, R):
    lv = []
    for t in R['levels']:
        e = level_entry(t)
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


def timefit():
    """The time block's tool (timefit.py), loaded by path: it writes and checks a subject's "time" key."""
    spec = importlib.util.spec_from_file_location('timefit', os.path.join(HERE, 'timefit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read_params(path):
    """The parameters file as write_params takes it: each subject's head merged with its levels, selection, names and,
    when it has one, its time block (timefit.py)."""
    with open(path, encoding='utf-8') as f:
        P = json.load(f)
    out = {k: P[k] for k in ('v', 'log', 'rule', 'time_rule') if k in P}
    out['subjects'] = {k: {**v['head'], 'levels': v['levels'], 'selection': v.get('selection', {}), 'names': v['names'],
                           **({'time': v['time']} if 'time' in v else {}), **({'inert': v['inert']} if 'inert' in v else {})}
                       for k, v in P.get('subjects', {}).items()}
    return out


def dump_inert(B):
    """A subject's inert block as params.json writes it: one level per line, one step of a family per line."""
    head = {k: v for k, v in B.items() if k not in ('levels', 'selection')}
    lvs = []
    for t in B['levels']:
        meta = {k: v for k, v in t.items() if k != 'nodes'}
        if 'nodes' not in t:
            lvs.append(json.dumps(meta))
            continue
        ns = ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v)) for k, v in t['nodes'].items())
        lvs.append(json.dumps(meta)[:-1] + ', "nodes": {\n' + ns + '\n}}')
    fams = []
    for fam, steps in B['selection'].items():
        sts = ['    {"on": %s, "tested": [\n%s]}' % (json.dumps(st['on']), ',\n'.join('      ' + json.dumps(e) for e in st['tested']))
               for st in steps]
        fams.append('  %s: [%s]' % (json.dumps(fam), ('\n' + ',\n'.join(sts)) if sts else ''))
    return json.dumps(head)[:-1] + ', "levels": [\n' + ',\n'.join(lvs) + '], "selection": {\n' + ',\n'.join(fams) + '}}'


def write_params(path, P):
    """One level per line, one node per line: a diff reads node by node. A subject's time block, when it has one, comes
    last, written by timefit.py (one part, node and recorded test per line); the rule it was decided under beside RULE."""
    timed = any('time' in R for R in P['subjects'].values())
    tr = ', "time_rule": %s' % json.dumps(P['time_rule']) if timed and P.get('time_rule') else ''
    out = ['{"v": %d, "log": %s, "rule": %s%s, "subjects": {' % (P['v'], json.dumps(P['log']), json.dumps(P['rule']), tr)]
    subs = []
    for s, R in P['subjects'].items():
        head = {k: v for k, v in R.items() if k not in ('levels', 'names', 'selection', 'time', 'inert')}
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
            # one level of one step per line: [id, spread, the per-player gains at full precision, passes]
            sts = ['    {"on": %s, "tested": [\n%s]}' % (json.dumps(st['on']), ',\n'.join('      ' + json.dumps(e) for e in st['tested']))
                   for st in steps]
            fams.append('  %s: [\n' % json.dumps(fam) + ',\n'.join(sts) + ']')
        lines.append('], "selection": {\n' + ',\n'.join(fams) + '}')
        lines.append(', "names": ' + json.dumps(R['names'], ensure_ascii=False))
        if 'time' in R:
            lines.append(', "time": ' + timefit().dump_block(R['time']))
        if 'inert' in R:
            lines.append(', "inert": ' + dump_inert(R['inert']))
        lines[-1] += '}'
        subs.append('\n'.join(lines))
    out.append(',\n'.join(subs))
    out.append('}}')

    def strict(token):
        raise ValueError(f'the parameters hold {token}, which JSON readers refuse: nothing is written')

    json.loads('\n'.join(out), parse_constant=strict)  # NaN or Infinity never reaches the file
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
    if P.get('v') != FORMAT:
        bad.append(f'the file\'s format is {P.get("v")}, levelfit.py writes {FORMAT}')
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
                if node_bad(v, t.get('tau_joint')):
                    bad.append(f'{s} {t["id"]} {k}: [effect, variance, answers] with a variance within the level\'s spread')
            if bool(t.get('nodes')) != bool(t['on']):
                bad.append(f'{s} {t["id"]}: nodes are given for the levels switched on, and only for them')
        for name, tests in fam.items():
            for b in check_selection(R.get('selection', {}).get(name, []), tests):
                bad.append(f'{s} {name} {b}')
            for t in tests:
                if 'tau' not in t:
                    if t['on']:
                        bad.append(f'{s} {t["id"]}: on without a spread')
                    continue
    timed = [s for s, R in P.get('subjects', {}).items() if 'time' in R]
    if timed:  # the time block (timefit.py): its rule, then each subject's block with the rule applied again
        T = timefit()
        if P.get('time_rule') != T.RULE:
            bad.append('the file\'s time_rule is not timefit.py RULE')
        for s in timed:
            bad += T.check_block(s, P['subjects'][s], P.get('log'), units)
    for s, R in P.get('subjects', {}).items():  # the inert levels: the rule applied again to their recorded gains
        if 'inert' in R and lineage.get(s):
            bad += check_inert(s, R['inert'], R, P.get('log'))
    return bad + served_by('rewrite-pr5', repo)


def served_by(rel, repo=REPO):
    """The files the game or the sheet loads that name a study folder (rel): none may, while its output is offline."""
    bad = []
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
    if len(argv) < 3 or argv[0] not in ('run', 'inert') or (argv[0] == 'inert' and '--observers' not in argv):
        print('usage: levelfit.py run <export.json> <report.json> [--subject <id>] [--params <params.json>] [--budget <minutes>]'
              ' | levelfit.py inert <export.json> <report.json> --observers <observers.json> [--subject <id>] [--params <params.json>]'
              ' [--budget <minutes>] | levelfit.py --check [<params.json>]')
        return 2
    if argv[0] == 'inert':
        return main_inert(argv)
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
        old = read_params(path) if os.path.exists(path) else {'subjects': {}}
        P = {'v': FORMAT, 'log': {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}, 'rule': RULE,
             **({'time_rule': old['time_rule']} if 'time_rule' in old else {}), 'subjects': old['subjects']}
        for s, R in report['subjects'].items():
            if not R.get('cut'):
                if 'time' in P['subjects'].get(s, {}):
                    log(f'{s}: the levels are fitted again, so its time block is dropped: run timefit.py run again')
                if 'inert' in P['subjects'].get(s, {}):
                    log(f'{s}: the levels are fitted again, so its inert levels are dropped: run levelfit.py inert again')
                P['subjects'][s] = params_of(s, R)
        P['subjects'] = dict(sorted(P['subjects'].items()))
        write_params(path, P)
    return 0


def main_inert(argv):
    """levelfit.py inert: the inert levels of each subject on top of its levels on in the parameters file, written as
    the subject's "inert" key; the levels and every other key stay as they are (nothing served is fitted again)."""
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None  # noqa: E731
    src, out, obs = argv[1], argv[2], opt('--observers')
    if not all(outside_repo(f) for f in (src, out, obs)):
        print('the export, the observers and the report stay outside the repository (rule D2)')
        return 2
    path = opt('--params') or PARAMS
    P = read_params(path)
    with open(src, encoding='utf-8') as f:
        X = json.load(f)
    log_rows = {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}
    if log_rows != P.get('log'):
        print(f'the export holds {log_rows}, the levels were fitted on {P.get("log")}: the inert levels read the same rows')
        return 2
    with open(obs, encoding='utf-8') as f:
        O = json.load(f)['observers']
    if any(not OBSERVER_ID.match(v) for v in O.values()):
        print('the observers are not anonymous ids (observers.py observer_id)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/rewrite-pr5/levelfit.py')  # one heavy run at a time on the machine (rule W24)
    Q = q316()
    clock = Q.Clock(budget=float(opt('--budget') or Q.BUDGET_MIN))
    log = lambda s: print(s, flush=True)  # noqa: E731
    subjects = [opt('--subject')] if opt('--subject') else sorted(s for s in P['subjects'] if any(r['s'] == s for r in X['rows']))
    report = {'rule': RULE, 'subjects': {}}
    for s in subjects:
        rows = with_observers([r for r in X['rows'] if r['s'] == s], O)
        t0 = time.time()
        try:
            R = run_inert(s, rows, P['subjects'][s], clock, log)
        except Q.Deadline:
            log(f'{s}: stopped at the clock ({CANNOT_TELL})')
            continue
        report['subjects'][s] = R
        P['subjects'][s]['inert'] = inert_of(R, P['log'])
        log(f'{s}: {len(rows)} answers, {time.time() - t0:.0f} s')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=1)
    write_params(path, P)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
