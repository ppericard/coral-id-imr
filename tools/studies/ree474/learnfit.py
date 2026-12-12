#!/usr/bin/env python3
"""REE-474: which part of the model would follow a player's learning, judged by the offline fit's own acceptance test.

    python3 tools/studies/ree474/learnfit.py run <rows.json> <report.json> [--subject <id>] [--out <results.json>]
    python3 tools/studies/ree474/learnfit.py r1 <served.json> <results.json>
    python3 tools/studies/ree474/learnfit.py sim <results.json>
    python3 tools/studies/ree474/learnfit.py --check [results.json]

Read-only and offline (README.md beside this file; docs/reviews/2026-12-11-learning-in-the-player-state.md, whose
section 1 declares every part, the gate and each reading below). rows.json is served.js's, outside the repository.
One fit, not a second one: the model, Q316's estimator, the held-out filter, RULE, the forward selection and
step-down max-T are ../ree395/rewrite-pr5/levelfit.py's, loaded by path. This file adds the parts tested (PARTS), the
order they are tested in, and the readings beside the gate (R0, R2, R4a to R4c, R5). Nothing is switched on anywhere.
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
PTS = 400 / math.log(10)  # Elo-type points per logit (core.js ELO_SHOW.P)
LONG = {'answers': 1000, 'else': 500, 'under': 3}  # a long player: 1,000 answers; 500 when fewer than 3 reach it
CHECK = (200, 500, 1000, 1500, 2000)  # the answers a curve is read at, and the last
NOISE_GRID = (0.0, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2)  # per answer: root, unit
BLOCK = 200  # R5's block of answers
MIN_SHOWN = 6  # R4a: a photo asked this many times with a scoring record
FAMILIES = (('growth', ('prac', 'grow_u', 'grow_s')), ('noise', ('noise',)), ('noise_p', ('noise_p',)), ('served', ('served',)))
NOISES = {'noise': 'answer', 'noise_p': 'player'}  # the noise parts and how each search weighs the others (the note's 1.11)
WINDOWS = {'start': 200, 'early': (201, 300), 'late': 100}  # the note's 1.11: answers 201-300 against the last 100
log1p = math.log1p

# A part: (its pooled slopes' names, their values on a row, the player-side factors it adds). 'noise' changes the
# held-out filter only (the model is the base's).
# 'served' reads the logged photo difficulty alone. The note's section 1.4 declared the scoring record's look-alike
# mark (l) beside it; the first real run found that mark written after the answer's own mix-up is counted (core.js
# scoreAnswer: inc('conf') before look()), so it holds part of the outcome it would predict, and it was taken out (the
# note's section 2.2). The logged d is set before the answer (quiz.js d0).
PARTS = {
    'prac': (('prac_s', 'prac_u'), lambda r: (log1p(r.get('np', 0)), log1p(r.get('nu', 0))), ()),
    'grow_u': (('g_u',), lambda r: (log1p(r.get('nu', 0)),), ('slope:nu',)),
    'grow_s': (('g_s',), lambda r: (log1p(r.get('np', 0)),), ('slope:np',)),
    'served': (('sv_d',), lambda r: (r.get('d') or 0.0,), ()),
    'noise': ((), lambda r: (), ()),
    'noise_p': ((), lambda r: (), ()),
}


def levelfit():
    spec = importlib.util.spec_from_file_location('levelfit', os.path.join(HERE, '..', 'ree395', 'rewrite-pr5', 'levelfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def parts_of(v):
    return [x for x in v.split('+') if x and x != 'base']


def join(parts):
    return '+'.join(parts) or 'base'


def fitted(v):
    """The model a variant is fitted as: itself without its noise part."""
    return join([x for x in parts_of(v) if x not in NOISES])


def noise_of(v):
    """How a variant's noise is searched ('answer' or 'player'), or None without a noise part."""
    return next((NOISES[x] for x in parts_of(v) if x in NOISES), None)


def set_variant(L, v):
    """levelfit's fixed parts set for a variant (as ../ree395/rewrite-pr6/folds.py sets them); returns the player-side
    factors it adds."""
    names, fns, extra = ['c'], [], []
    for x in parts_of(v):
        n, f, e = PARTS[x]
        names += n
        fns.append(f)
        extra += e
    L.FIXED = tuple(names)
    L.fixed_vals = lambda r: (1.0,) + tuple(y for f in fns for y in f(r))
    return extra


def mean(a):
    return sum(a) / len(a) if a else None


class Run:
    """One subject's rows (in sheet order), its fits and its held-out filters, cached."""

    def __init__(self, L, rows, levels, clock=None, log=None):
        self.L, self.Q, self.clock, self.log = L, L.q316(), clock, log or (lambda s: None)
        self.rows = rows
        self.by = {}
        for r in rows:
            self.by.setdefault(r['p'], []).append(r)
        self.players = sorted(self.by, key=lambda p: -len(self.by[p]))
        self.test = [p for p in self.players if len(self.by[p]) >= L.RULE['min_answers']]
        self.facs0 = list(L.NUISANCE) + list(levels)
        self.half = sorted(r['r'] for r in rows)[(len(rows) - 1) // 2] if rows else 0  # the warm-up's last sheet row
        self.models, self.ho, self.q = {}, {}, {}
        n = [len(self.by[p]) for p in self.players]
        cut = LONG['answers'] if sum(1 for x in n if x >= LONG['answers']) >= LONG['under'] else LONG['else']
        self.long_from = cut
        self.long = [p for p in self.players if len(self.by[p]) >= cut]

    def model(self, v, out=None, warm=False):
        """A variant fitted on every row, or without player `out`, or on the warm-up rows only."""
        f = fitted(v)
        k = (f, out, warm)
        if k not in self.models:
            facs = self.facs0 + set_variant(self.L, f)
            rows = [r for r in self.rows if r['p'] != out and (not warm or r['r'] <= self.half)]
            first = self.models.get((f, None, False)) or self.models.get(('base', None, False))
            t0 = time.time()
            M = self.L.fit_sd(self.Q, self.L.build(rows, facs), self.clock, first and first['psi'])
            self.models[k] = {'psi': M['psi'], 'sd': M['sd'], 'fixed': list(M['fixed']), 'fx': dict(zip(self.L.FIXED, M['fixed'])), 'effects': M['effects'], 'facs': facs, 'n': len(rows)}
            self.log(f'   fit {f} out={"-" if out is None else "1"} warm={int(warm)} rows {len(rows)} {time.time() - t0:.1f}s')
        return self.models[k]

    def filt(self, v, M, mine, side=None):
        set_variant(self.L, fitted(v))
        return self.L.predict(mine, M, M['facs'], side)

    def noise(self, v, out, weigh='answer'):
        """The two process noises that predict the other players' next answers best under the fold's model (the pooled
        side held: their answers are in it), by coordinate search on NOISE_GRID from (0.001, 0.001), twice. weigh:
        'answer', the mean over the others' answers (the declared search); 'player', the mean over the others of each
        one's mean (each player weighing the same, the note's 1.11)."""
        k = (fitted(v), out, weigh)
        if k in self.q:
            return self.q[k]
        M = self.model(v, out)
        others = [p for p in self.players if p != out]

        def loss(q):
            s = n = 0
            for p in others:
                P = self.filt(v, M, self.by[p], {'q': q})
                lp = sum(self.L.logloss(x, r['y']) for x, r in zip(P, self.by[p]))
                s, n = (s + lp, n + len(P)) if weigh == 'answer' else (s + lp / max(1, len(P)), n + 1)
            return s / max(1, n)

        q = [1e-3, 1e-3]
        best = loss(tuple(q))
        for _ in range(2):
            for i in (0, 1):
                for x in NOISE_GRID:
                    c = list(q)
                    c[i] = x
                    if c == q:
                        continue
                    v2 = loss(tuple(c))
                    if v2 < best - 1e-12:
                        best, q = v2, c
        self.q[k] = tuple(q)
        return self.q[k]

    def heldout(self, v):
        """{test player: their next-answer chances}, each from the model fitted without them."""
        if v not in self.ho:
            out = {}
            for t in self.test:
                side = {'q': self.noise(v, t, noise_of(v))} if noise_of(v) else None
                out[t] = self.filt(v, self.model(v, t), self.by[t], side)
            self.ho[v] = out
        return self.ho[v]

    def loss(self, v, t, keep=None):
        P, mine = self.heldout(v)[t], self.by[t]
        xs = [self.L.logloss(p, r['y']) for p, r in zip(P, mine) if keep is None or keep(r)]
        return mean(xs)

    def test_part(self, top, on, name):
        """One part on top of top + on, in the form levelfit.select reads: its spread on every player (infinite for a
        part with no spread: the spread rule does not apply) and its held-out gain per test player."""
        base, with_ = join(list(top) + list(on)), join(list(top) + list(on) + [name])
        res = {'id': name, 'tested_players': len(self.test), 'on_top_of': base}
        full = self.model(with_)
        sds = [full['sd'][f] for f in PARTS[name][2]]
        res['tau'] = min(sds) if sds else math.inf
        res['slopes'] = {k: full['fx'][k] for k in PARTS[name][0]}
        if len(self.test) < self.L.RULE['min_players']:
            return res
        gains = [self.loss(base, t) - self.loss(with_, t) for t in self.test]
        n, m = len(gains), mean(gains)
        se = math.sqrt(sum((x - m) ** 2 for x in gains) / (n - 1) / n)
        from scipy import stats

        tq = float(stats.t.ppf(0.975, n - 1))
        res.update({
            'gains': gains,
            'gain': m,
            'gain_ci95': [m - tq * se, m + tq * se],
            'better': sum(1 for x in gains if x > 0),
            'worse': sum(1 for x in gains if x < 0),
            'logloss': [mean([self.loss(base, t) for t in self.test]), mean([self.loss(with_, t) for t in self.test])],
        })
        if name in NOISES:
            res['noise_folds'] = sorted(self.noise(with_, t, NOISES[name]) for t in self.test)
        return res


def entry(t):
    """A part's reading as the record keeps it."""
    out = {'id': t['id'], 'on': bool(t.get('on')), 'why': t.get('why'), 'on_top_of': t.get('on_top_of'),
           'tau': None if t.get('tau') in (None, math.inf) else round(t['tau'], 4), 'slopes': {k: round(v, 4) for k, v in (t.get('slopes') or {}).items()}}
    if t.get('gains'):
        out['test'] = {'players': len(t['gains']), 'gain': round(t['gain'], 5), 'gain_ci95': [round(x, 5) for x in t['gain_ci95']], 'better': t['better'],
                       'worse': t['worse'], 'p': round(t['p'], 4), 'p_maxt': round(t['p_maxt'], 4), 'logloss': [round(x, 4) for x in t['logloss']]}
        out['leans'] = (not out['on']) and t['gain'] > 0 and 3 * t['better'] >= 2 * len(t['gains'])
    if 'noise_folds' in t:
        out['noise_folds'] = [list(q) for q in t['noise_folds']]
    return out


def steps_out(steps):
    """levelfit's steps with an infinite spread (a part with none) written as None."""
    return [{'on': s['on'], 'tested': [[e[0], None if e[1] in (None, math.inf) else e[1], e[2], e[3]] for e in s['tested']]} for s in steps]


def gate(R, top=()):
    """Each family's forward selection on top of `top`: {family: {parts, on, steps}}."""
    out = {}
    for fam, names in FAMILIES:
        if any(n in top for n in names):
            continue
        tests, chosen, steps = R.L.select(list(names), lambda on, name, tested: R.test_part(top, on, name))
        out[fam] = {'parts': [entry(t) for t in tests], 'on': chosen, 'steps': steps_out(steps)}
        for t in tests:
            g = t.get('gain')
            R.log(f'   {fam}/{t["id"]} on {t.get("on_top_of")}: gain {g if g is None else round(g, 5)} better {t.get("better")} worse {t.get("worse")} '
                  f'p {t.get("p")} maxT {t.get("p_maxt")} tau {t.get("tau")} slopes {t.get("slopes")} -> {t.get("on")} ({t.get("why")})')
    return out


# ---- The readings beside the gate.
def r0(R):
    """Right minus expected by fifths of each long player's answers, their level and unit parts held at the constant
    values of the base fitted on every player; the offset of each fifth in logits (one Newton step: the sum of right
    minus expected over the sum of the chance's slope)."""
    L, M = R.L, R.model('base')
    set_variant(L, 'base')
    out = []
    for p in R.long:
        mine = R.by[p]
        res = []
        for r in mine:
            eta = L.pooled_eta(r, M, M['facs']) + M['effects']['player'].get(p, 0.0) + M['effects']['pu'].get(p + '|' + r['u'], 0.0)
            s = L.sig(eta)
            res.append((r['y'] - (r['g'] + (1 - r['g']) * s), (1 - r['g']) * s * (1 - s)))
        fifths = [res[len(res) * k // 5: len(res) * (k + 1) // 5] for k in range(5)]
        pts = [100 * mean([x[0] for x in f]) for f in fifths]
        lg = [sum(x[0] for x in f) / max(1e-9, sum(x[1] for x in f)) for f in fifths]
        out.append({'answers': len(mine), 'fifths_points': [round(x, 1) for x in pts], 'rise_points': round(pts[4] - pts[0], 1), 'rise_logits': round(lg[4] - lg[0], 3)})
    return out


def curve(R, v, t, side=None, marks=None, warm=False):
    """The held-out filter's state of long player t at the answers of CHECK and the last, in logits: the root, the mean
    of their unit parts over the units they meet in the log (one not met yet counts 0), the growth part at their
    practice counts, their sum (the level over those units), and the 95% half-widths of the root and of the sum."""
    mine, M = R.by[t], R.model(v, t, warm)
    U = sorted({r['u'] for r in mine})
    vu0, fx, cnt, pts = M['sd'].get('pu', 0.0) ** 2, M['fx'], {}, {}
    marks = set(marks or [k for k in CHECK if k < len(mine)] + [len(mine)])

    def trace(i, r, S):
        cnt[r['u']] = r.get('nu', 0) + 1
        if i + 1 not in marks:
            return
        ln, lu = log1p(r.get('np', 0) + 1), sum(log1p(cnt.get(u, 0)) for u in U) / len(U)
        g = fx.get('prac_s', 0.0) * ln + (fx.get('prac_u', 0.0) + fx.get('g_u', 0.0)) * lu + fx.get('g_s', 0.0) * ln
        vg = 0.0
        for name, (m, var) in S['slopes'].items():
            w = lu if name == 'slope:nu' else ln
            g += m * w
            vg += var * w * w
        md = sum(S['d'].get(u, 0.0) for u in U) / len(U)
        vd = sum(S['vd'].get(u, vu0) for u in U) / len(U) ** 2
        pts[i + 1] = {'root': S['a'], 'units': md, 'growth': g, 'level': S['a'] + md + g, 'half_root': 1.96 * math.sqrt(max(0.0, S['va'])),
                      'half': 1.96 * math.sqrt(max(0.0, S['va'] + vd + vg))}

    R.filt(v, M, mine, {**(side or {}), 'trace': trace})
    return pts


def points(pts):
    return [{'at': k, **{f: round(PTS * x) for f, x in pts[k].items()}} for k in sorted(pts)]


def window_marks(n):
    """The answers of the early and the late window of a player with n answers (the note's 1.11): answers 201 to 300,
    and the last 100. None early when n is under 400 (the windows would meet)."""
    a, b = WINDOWS['early']
    early = list(range(a, b + 1)) if n >= b + WINDOWS['late'] else []
    return early, list(range(n - WINDOWS['late'] + 1, n + 1))


def windows(C, early, late):
    """The windows' means of a curve's fields, in points, and the rise from the early window to the late one."""
    if not early:
        return None
    m = lambda ks, f: PTS * mean([C[k][f] for k in ks])
    out = {w: {f: round(m(ks, f)) for f in ('root', 'level', 'half_root', 'half')} for w, ks in (('early', early), ('late', late))}
    out['rise_root'] = out['late']['root'] - out['early']['root']
    out['rise_level'] = out['late']['level'] - out['early']['level']
    return out


def r2(R, variants):
    """Per long player and variant, the curve in points, and its rise from answer 200 to the last."""
    out = []
    for t in R.long:
        o = {'answers': len(R.by[t]), 'first_ability': R.by[t][0].get('ab'), 'curves': {}}
        for v in variants:
            side = {'q': R.noise(v, t, noise_of(v))} if noise_of(v) else None
            n = len(R.by[t])
            early, late = window_marks(n)
            C = curve(R, v, t, side, [k for k in CHECK if k < n] + [n] + early + late)
            P = points({k: C[k] for k in C if k in CHECK or k == n})
            a = next((x for x in P if x['at'] == 200), P[0])
            o['curves'][v] = {'points': P, 'rise_root': P[-1]['root'] - a['root'], 'rise_level': P[-1]['level'] - a['level'], 'half_last': P[-1]['half'],
                              'half_root_last': P[-1]['half_root'], 'windows': windows(C, early, late)}
        out.append(o)
    return out


def r4a(R):
    """The logged difficulty of the same photos over the log: for each photo set asked MIN_SHOWN times or more with a
    scoring record, its mean logged d over its last third of appearances minus over its first third; per unit, the mean
    over its photos."""
    seen = {}
    for r in R.rows:
        if r.get('d') is not None and r.get('fs'):
            seen.setdefault((r['u'], r['fs']), []).append(r['d'])
    per = {}
    for (u, _), ds in seen.items():
        if len(ds) < MIN_SHOWN:
            continue
        k = len(ds) // 3
        per.setdefault(u, []).append(mean(ds[-k:]) - mean(ds[:k]))
    units = {u: mean(x) for u, x in per.items()}
    allp = [x for xs in per.values() for x in xs]
    if not allp:
        return {'photos': 0}
    us = sorted(units.values())
    return {'photos': len(allp), 'units': len(units), 'mean_photo': round(mean(allp), 3), 'photos_falling': sum(1 for x in allp if x < 0),
            'photos_rising': sum(1 for x in allp if x > 0), 'mean_unit': round(mean(us), 3), 'median_unit': round(us[len(us) // 2], 3),
            'units_falling': sum(1 for x in us if x < 0), 'units_rising': sum(1 for x in us if x > 0)}


def r4b(R):
    """The pooled side frozen after the warm-up (the first half of the rows) against fitted on every row, each test
    player held out, both filtered with the noises of the fold. Per long player: the root's rise from the later of
    answer 200 and their last warm-up answer to their last answer, and the half-width at the last. Per test player with
    20 answers or more after the warm-up on nodes both arms hold: the log-loss gain of the frozen arm."""
    L = R.L
    out = {'warm_up_last_row': R.half, 'players': [], 'gains': []}
    for t in R.test:
        mine = R.by[t]
        q = R.noise('base', t)
        A, W = R.model('base', t), R.model('base', t, warm=True)
        pooled = [f for f in A['facs'] if not L.player_side(f) and f != 'fmt']

        def held(r):
            if r['r'] <= R.half:
                return False
            set_variant(L, 'base')
            return all(all(k in W['effects'].get(f, {}) for k in L.factor(f)[1](r)) for f in pooled)

        keep = [held(r) for r in mine]
        if sum(keep) >= 20:
            pa, pw = R.filt('base', A, mine, {'q': q}), R.filt('base', W, mine, {'q': q})
            la = mean([L.logloss(p, r['y']) for p, r, k in zip(pa, mine, keep) if k])
            lw = mean([L.logloss(p, r['y']) for p, r, k in zip(pw, mine, keep) if k])
            out['gains'].append(la - lw)
        if t in R.long:
            n0 = sum(1 for r in mine if r['r'] <= R.half)
            i0 = min(max(200, n0), len(mine) - 1)
            marks = [i0, len(mine)]
            ca, cw = curve(R, 'base', t, {'q': q}, marks), curve(R, 'base', t, {'q': q}, marks, warm=True)
            rise = lambda c: PTS * (c[len(mine)]['root'] - c[i0]['root'])
            out['players'].append({'answers': len(mine), 'in_warm_up': n0, 'from': i0, 'rise_all': round(rise(ca)), 'rise_frozen': round(rise(cw)),
                                   'half_all': round(PTS * ca[len(mine)]['half_root']), 'half_frozen': round(PTS * cw[len(mine)]['half_root'])})
    g = out['gains']
    if len(g) >= L.RULE['min_players']:
        _, p, _ = L.maxt([g])
        _, pn, _ = L.maxt([[-x for x in g]])
        out['later_answers'] = {'players': len(g), 'gain_frozen': round(mean(g), 5), 'better': sum(1 for x in g if x > 0), 'worse': sum(1 for x in g if x < 0),
                                'p_better': round(p[0], 4), 'p_worse': round(pn[0], 4)}
    return out


def r4c(R, best):
    """Each unit node under the base minus under the growth variant `best`, both fitted on every player, against the
    mean practice stage (log of 1 + the player's earlier answers in the subject) of its answers: the slope and the
    correlation, each node weighing its answers."""
    A, B = R.model('base')['effects'].get('unit', {}), R.model(best)['effects'].get('unit', {})
    st = {}
    for r in R.rows:
        st.setdefault(r['u'], []).append(log1p(r.get('np', 0)))
    xs = [(mean(st[u]), A[u] - B[u], len(st[u])) for u in A if u in B and u in st]
    if len(xs) < 3:
        return None
    w = sum(n for _, _, n in xs)
    mx, my = sum(x * n for x, _, n in xs) / w, sum(y * n for _, y, n in xs) / w
    sxx = sum(n * (x - mx) ** 2 for x, _, n in xs)
    syy = sum(n * (y - my) ** 2 for _, y, n in xs)
    sxy = sum(n * (x - mx) * (y - my) for x, y, n in xs)
    return {'against': best, 'units': len(xs), 'slope': round(sxy / sxx, 4) if sxx else None, 'correlation': round(sxy / math.sqrt(sxx * syy), 3) if sxx and syy else None,
            'root_base': round(R.model('base')['fx']['c'], 4), 'root_growth': round(R.model(best)['fx']['c'], 4)}


def r5(R):
    """The draw, per long player and block of BLOCK answers: success, the logged Expected, and what the state does not
    read (the logged d, the share with look-alike traps, the share typed, the plausible choices)."""
    out = []
    for p in R.long:
        mine = R.by[p]
        blocks = []
        for k in range(0, len(mine) - BLOCK + 1, BLOCK):
            b = mine[k:k + BLOCK]
            es = [r['e'] for r in b if isinstance(r.get('e'), (int, float))]
            ds = [r['d'] for r in b if r.get('d') is not None]
            ks = [1 / r['g'] for r in b if r['g'] > 0]
            blocks.append({'right': round(mean([r['y'] for r in b]), 3), 'expected': None if not es else round(mean(es), 3), 'd': None if not ds else round(mean(ds), 3),
                           'look': round(mean([float(r.get('lk') or 0) for r in b]), 3), 'typed': round(mean([1.0 if r['g'] == 0 else 0.0 for r in b]), 3),
                           'choices': None if not ks else round(mean(ks), 2)})
        xy = [(log1p(r.get('np', 0)), r['d']) for r in mine if r.get('d') is not None]
        mx, my = mean([x for x, _ in xy]), mean([y for _, y in xy])
        sxx = sum((x - mx) ** 2 for x, _ in xy)
        near = [b for b in blocks if b['expected'] is not None and abs(b['right'] - b['expected']) <= 0.05]
        out.append({'answers': len(mine), 'blocks': blocks, 'blocks_near_expected': len(near), 'd_slope': round(sum((x - mx) * (y - my) for x, y in xy) / sxx, 3) if sxx else None})
    return out


def r6(R):
    """Added after the log was read (the note's 1.9; Pierre, 2026-12-11 09:11, on recognising an expert fast): how fast
    the held-out filter finds a level. Per test player: the answer from which the root's standard deviation is under
    0.5 logits; the mean information an answer gives on the level (Fisher's, the filter's own h) over answers 1 to 20,
    21 to 50, 51 to 100 and later; the share right and the units met in the first 20 and 50 answers."""
    out = []
    for t in R.test:
        mine, hs, sd = R.by[t], [], []

        def trace(i, r, S):
            hs.append(S['h'])
            sd.append(math.sqrt(max(0.0, S['va'])))

        R.filt('base', R.model('base', t), mine, {'trace': trace})
        win = lambda a, b: None if len(hs) <= a else round(mean(hs[a:b]), 4)
        out.append({'answers': len(mine), 'sd_under_half_at': next((i + 1 for i, x in enumerate(sd) if x < 0.5), None),
                    'sd_at': {str(k): round(sd[k - 1], 3) for k in (10, 20, 30, 50, 100) if k <= len(sd)},
                    'info': [win(0, 20), win(20, 50), win(50, 100), win(100, len(hs))],
                    'right_20': round(mean([r['y'] for r in mine[:20]]), 2), 'right_50': round(mean([r['y'] for r in mine[:50]]), 2),
                    'units_20': len({r['u'] for r in mine[:20]}), 'units_50': len({r['u'] for r in mine[:50]}),
                    'typed_50': sum(1 for r in mine[:50] if r['g'] == 0)})
    return out


def run_subject(L, s, rows, levels, clock, log):
    R = Run(L, rows, levels, clock, log)
    out = {'answers': len(rows), 'players': len(R.players), 'tested_players': len(R.test), 'base': list(levels), 'verdict': None,
           'long_from': R.long_from, 'long_players': len(R.long), 'no_scoring_record': sum(1 for r in rows if r.get('d') is None)}
    if len(R.test) < L.RULE['min_players']:
        out['verdict'] = L.CANNOT_TELL
        return out
    base = R.model('base')
    out['base_fit'] = {'c': round(base['fx']['c'], 4), 'sd': {k: round(v, 4) for k, v in base['sd'].items()}}
    out['r0'] = r0(R)
    out['gate'] = gate(R)
    passing = {f: g['on'] for f, g in out['gate'].items() if g['on']}
    # one signal counted once: each passing family again on top of every other passing family's parts
    if len(passing) > 1:
        out['gate_on_top'] = {}
        for f, on in passing.items():
            top = [x for f2, o2 in passing.items() if f2 != f for x in o2]
            out['gate_on_top'][f] = {'top': top, **{k: v for k, v in gate(R, top).items() if k == f}}
    growth = out['gate']['growth']
    best = max(growth['parts'], key=lambda t: (t.get('test') or {}).get('gain', -1))['id']
    out['best_growth'] = best
    variants = ['base', 'noise', 'noise_p'] + [t['id'] for t in growth['parts']]
    # Exploratory, added after the first run (the note's section 2.2): when the served part passes and no growth part
    # does, the growth family again on top of it, to see whether learning shows once the difficulty served is read.
    if out['gate']['served']['on']:
        variants.append('served')
        if not growth['on']:
            out['growth_on_served'] = {k: v for k, v in gate(R, ['served']).items() if k == 'growth'}
            g2 = max(out['growth_on_served']['growth']['parts'], key=lambda t: (t.get('test') or {}).get('gain', -1))['id']
            variants.append('served+' + g2)
    out['r2'] = r2(R, variants)
    out['r4a'] = r4a(R)
    out['r4b'] = r4b(R)
    out['r4c'] = r4c(R, best)
    out['r5'] = r5(R)
    out['r6'] = r6(R)
    return out


def write(path, o):
    with open(path, 'w') as f:
        json.dump(o, f, indent=1)
        f.write('\n')


# ---- R7 (the note's 1.10): a level known against a level found, on simulated players whose true level is known.
SIM = {'answers': 200, 'seeds': 400, 'guess': 0.25, 'aim': 0.8, 'expert': 2.0, 'first': 4, 'more': 3, 'every': 15, 'window': 10, 'within': 0.5}


def recognise(L, sd_player, sd_pu, level, capped, seed):
    """One simulated player of constant true `level` (in logits around the pooled mean, the same on every unit) through
    levelfit's own held-out filter, without noise. The units open as the game paces them (SIM first, more, every); each
    question is on one open unit at random, at the difficulty that puts the filter's own estimate at SIM aim, and with
    `capped` never harder than the one that puts a typical player (level 0) there. Returns {err: the filter's level
    minus the true one after each answer, sd: its own standard deviation, right: the answers}."""
    import random

    rng = random.Random(seed)
    set_variant(L, 'base')
    g = SIM['guess']
    s = (SIM['aim'] - g) / (1 - g)
    aim = math.log(s / (1 - s))
    M = {'sd': {'player': sd_player, 'pu': sd_pu}, 'fixed': [0.0], 'effects': {'species': {}}}
    now = {'a': 0.0, 'd': {}}
    out = {'err': [], 'sd': [], 'right': [], 'units': []}

    def rows():  # each row is made from the filter's state after the answer before it (trace, below)
        for i in range(SIM['answers']):
            u = 'u%d' % rng.randrange(SIM['first'] + SIM['more'] * (i // SIM['every']))
            b = now['a'] + now['d'].get(u, 0.0) - aim
            if capped:
                b = min(b, -aim)
            M['effects']['species']['q%d' % i] = b  # the question's difficulty, one pooled node of its own
            yield {'p': 'sim', 'u': u, 'sp': 'q%d' % i, 'g': g, 'y': int(rng.random() < g + (1 - g) * L.sig(level - b))}

    def trace(i, r, S):
        now['a'], now['d'] = S['a'], S['d']
        out['err'].append(S['a'] - level)
        out['sd'].append(math.sqrt(max(0.0, S['va'])))
        out['right'].append(r['y'])
        out['units'].append(sum(S['d'].values()) / len(S['d']))  # the mean unit part over the units met: the truth is 0

    L.predict(rows(), M, ['player', 'pu', 'species'], {'trace': trace})
    return out


def found_at(err):
    """The first answer, from the SIM window-th, from which the mean absolute error over the last window answers stays
    at or under SIM within to the end; None when it never does."""
    w, n = SIM['window'], len(err)
    ok = [sum(abs(x) for x in err[i - w:i]) / w <= SIM['within'] for i in range(w, n + 1)]
    last_bad = max((i for i, x in enumerate(ok) if not x), default=-1)
    return None if last_bad == len(ok) - 1 else w + last_bad + 1


def quartiles(xs, never):
    """[q25, median, q75] of the answers xs, a None counted past the end (`never`)."""
    v = sorted(never if x is None else x for x in xs)
    return [v[len(v) // 4], v[len(v) // 2], v[(3 * len(v)) // 4]]


def simulate(L, sd_player, sd_pu, seeds=None):
    """R7 for one subject's spreads: {player: {arm: its figures over the seeds}}. The arm aim_no_unit (the arm at the
    aim with no unit part: the level is the only part of the player's side) and the mean unit part (units) were added
    after the declared run, to see where an expert's evidence goes: exploratory."""
    seeds = seeds or SIM['seeds']
    out = {}
    for who, level in (('typical', 0.0), ('expert', SIM['expert'] * sd_player)):
        out[who] = {'level': round(level, 3)}
        for arm, capped, pu in (('aim', False, sd_pu), ('capped', True, sd_pu), ('aim_no_unit', False, 0.0)):
            runs = [recognise(L, sd_player, pu, level, capped, 1000 + k) for k in range(seeds)]
            never = SIM['answers'] + 1
            out[who][arm] = {
                'found': quartiles([found_at(r['err']) for r in runs], never),
                'never_found': sum(1 for r in runs if found_at(r['err']) is None),
                'known': quartiles([next((i + 1 for i, x in enumerate(r['sd']) if x < SIM['within']), None) for r in runs], never),
                'bias': {str(k): round(mean([r['err'][k - 1] for r in runs]), 3) for k in (25, 50, 100)},
                'sd': {str(k): round(mean([r['sd'][k - 1] for r in runs]), 3) for k in (25, 50, 100)},
                'units': {str(k): round(mean([r['units'][k - 1] for r in runs]), 3) for k in (25, 50, 100)},
                'right_50': round(mean([mean(r['right'][:50]) for r in runs]), 3),
            }
    return out


TQ975 = (12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086)


def summary_bad(p, t, tau):
    """What a part's reported summary p (entry) says that its last recorded step does not give: t, levelfit.replay's
    figures for it (its verdict, the test over its gains); tau, the spread the step recorded (None: a part with none).
    The interval is checked up to 21 players (TQ975); the two mean log-losses only through their difference, the gain.
    A part's pooled slopes and the folds' noises are estimates of the fit, not figures the rule decides on: they are
    not in the steps."""
    bad = []
    if bool(p.get('on')) != t['on']:
        bad.append(f'reported {"on" if p.get("on") else "off"}, its steps give {"on" if t["on"] else "off"}')
    if p.get('why') != t['why']:
        bad.append(f'reported why {p.get("why")!r}, its steps give {t["why"]!r}')
    if p.get('tau') != (None if tau is None else round(tau, 4)):
        bad.append(f'reported spread {p.get("tau")}, its steps hold {tau}')
    g = t.get('gains')
    if not g:
        if p.get('test'):
            bad.append('reports a test its steps do not hold')
        return bad
    T, n = p.get('test') or {}, len(g)
    want = {'players': n, 'gain': round(t['gain'], 5), 'better': t['better'], 'worse': t['worse'], 'p': round(t['p'], 4), 'p_maxt': round(t['p_maxt'], 4)}
    for k, v in want.items():
        if T.get(k) != v:
            bad.append(f'reported {k} {T.get(k)}, its gains give {v}')
    ci, ll = T.get('gain_ci95') or [], T.get('logloss') or []
    if 1 < n <= len(TQ975) + 1:
        half = TQ975[n - 2] * math.sqrt(sum((x - t['gain']) ** 2 for x in g) / (n - 1) / n)
        if len(ci) != 2 or abs(ci[0] - (t['gain'] - half)) > 2e-5 or abs(ci[1] - (t['gain'] + half)) > 2e-5:
            bad.append(f'reported interval {ci}, its gains give [{t["gain"] - half:.5f}, {t["gain"] + half:.5f}]')
    if len(ll) != 2 or abs((ll[0] - ll[1]) - t['gain']) > 1.1e-4:
        bad.append(f'reported log-losses {ll}, whose difference is not the gain')
    if bool(p.get('leans')) != ((not t['on']) and t['gain'] > 0 and 3 * t['better'] >= 2 * n):
        bad.append(f'reported leans {p.get("leans")}, its gains say otherwise')
    return bad


def check(path=RESULTS):
    """The record against the rule: levelfit's RULE, each family's recorded steps giving the recorded verdicts when the
    rule is applied to them again (levelfit.replay), each part's reported summary being what its last step gives
    (summary_bad), the base the levels on in params.json, and no device label."""
    L = levelfit()
    text = open(path).read()
    X = json.loads(text)
    bad = []
    if X.get('rule') != L.RULE:
        bad.append('rule is not levelfit.py RULE')
    if re.search(r'"D\d+"', text):
        bad.append('a device label')
    params = json.load(open(L.PARAMS))
    for s, S in X.get('subjects', {}).items():
        on = [t['id'] for t in params['subjects'].get(s, {}).get('levels', []) if t.get('on')]
        if S.get('base') != on:
            bad.append(f'{s}: its base is not the levels on in params.json')
        if S.get('verdict'):
            if S.get('gate') or S['tested_players'] >= L.RULE['min_players']:
                bad.append(f'{s}: a verdict and a gate')
            continue
        for where in [S.get('gate', {}), S.get('growth_on_served', {})] + [v for v in S.get('gate_on_top', {}).values()]:
            for fam, G in where.items():
                if fam == 'top':
                    continue
                # a part with no spread has no spread rule (the note's 1.5): any spread above the floor stands in
                steps = [{'on': st['on'], 'tested': [[e[0], 1.0 if e[1] is None else e[1], e[2], e[3]] for e in st['tested']]} for st in G['steps']]
                again = L.replay(steps)
                on_again = [best for _, best in again if best]
                if on_again != G['on']:
                    bad.append(f'{s} {fam}: recorded on {G["on"]}, the rule gives {on_again}')
                last, taus = {}, {}
                for (res, _), st in zip(again, G['steps']):
                    last.update(res)
                    for e in st['tested']:
                        taus[e[0]] = e[1]
                        if bool(e[3]) != res[e[0]]['on']:
                            bad.append(f'{s} {fam} {e[0]}: recorded {e[3]}, the rule gives {res[e[0]]["on"]}')
                        if e[2] and len(e[2]) != S['tested_players']:
                            bad.append(f'{s} {fam} {e[0]}: not one gain per test player')
                # what the record reports of each part is what its last step gives
                ids = [p.get('id') for p in G.get('parts', [])]
                if sorted(ids) != sorted(last):
                    bad.append(f'{s} {fam}: reports the parts {sorted(ids)}, its steps test {sorted(last)}')
                for p in G.get('parts', []):
                    if p.get('id') in last:
                        bad += [f'{s} {fam} {p["id"]}: {b}' for b in summary_bad(p, last[p['id']], taus[p['id']])]
    for b in bad:
        print('results.json:', b)
    print('results.json: ok' if not bad else f'results.json: {len(bad)} problem(s)')
    return 1 if bad else 0


def main(argv):
    if argv[:1] == ['--check']:
        return check(*argv[1:2])
    if argv[:1] == ['sim'] and len(argv) == 2:  # R7, simulated, at each subject's spreads as the record's base holds them
        L, rec = levelfit(), json.load(open(argv[1]))
        rec['simulated'] = {'declared': SIM, 'subjects': {}}
        for s, S in rec['subjects'].items():
            if S.get('base_fit'):
                sd = S['base_fit']['sd']
                rec['simulated']['subjects'][s] = {'sd': [sd['player'], sd['pu']], **simulate(L, sd['player'], sd['pu'])}
                print(s, json.dumps(rec['simulated']['subjects'][s]), flush=True)
        write(argv[1], rec)
        return 0
    if argv[:1] == ['r1'] and len(argv) == 3:  # served.js's report (reading R1) copied into the record
        S, rec = json.load(open(argv[1])), json.load(open(argv[2]))
        rec['served'] = {'long': S['long'], 'subjects': S['subjects']}
        write(argv[2], rec)
        return 0
    if len(argv) < 3 or argv[0] != 'run':
        print(__doc__)
        return 2
    src, dst = argv[1], argv[2]
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None
    L = levelfit()
    if not L.outside_repo(src) or not L.outside_repo(dst):
        print('the rows and the report stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree474/learnfit.py')  # one heavy run at a time on the machine (rule W24)
    Q = L.q316()
    clock = Q.Clock(budget=float(opt('--budget') or Q.BUDGET_MIN))
    X = json.load(open(src))
    params = json.load(open(L.PARAMS))
    log = lambda m: print(m, flush=True)
    out = opt('--out')
    rec = json.load(open(out)) if out and os.path.exists(out) else {'v': 1, 'subjects': {}}
    rec.update({'log': {'tab': 'Answers', 'first_row': X['first'], 'last_row': X['last']}, 'rule': L.RULE})
    report = {'subjects': {}}
    for s in sorted({r['s'] for r in X['rows']}):
        if opt('--subject') and s != opt('--subject'):
            continue
        rows = sorted((r for r in X['rows'] if r['s'] == s), key=lambda r: r['r'])
        levels = [t['id'] for t in params['subjects'].get(s, {}).get('levels', []) if t.get('on')]
        t0 = time.time()
        log(f'== {s}: {len(rows)} answers, base {levels}')
        report['subjects'][s] = rec['subjects'][s] = run_subject(L, s, rows, levels, clock, log)
        rec['subjects'][s]['seconds'] = round(time.time() - t0)
        log(f'   {s} done in {time.time() - t0:.0f}s')
        write(dst, report)
    if out:
        write(out, rec)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
