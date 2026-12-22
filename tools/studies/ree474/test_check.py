"""The checks of tools/studies/ree474/learnfit.py and of the held-out filter's new inputs in
tools/studies/ree395/rewrite-pr5/levelfit.py (a player's own slope, the process noise, the trace), on simulated answers
with made-up players (rule D2), for learnfit.test.js beside it. Prints one JSON object.

    python3 tools/studies/ree474/test_check.py [seed]
"""
import importlib.util
import json
import math
import os
import sys

import numpy as np

DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('learnfit', os.path.join(DIR, 'learnfit.py'))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
L = F.levelfit()
spec_b = importlib.util.spec_from_file_location('studyb', os.path.join(DIR, 'studyb.py'))
B = importlib.util.module_from_spec(spec_b)
spec_b.loader.exec_module(B)

PLAYERS, ANSWERS, UNITS = 10, 320, 10


def world(rng, rate, spread):
    """Made-up answers: each player learns each unit at their own rate (rate + their deviation, of spread `spread`) per
    unit of log(1 + their earlier answers on it). rate 0 and spread 0: nobody learns."""
    b = rng.normal(0, 0.8, UNITS)
    rows = []
    for p in range(PLAYERS):
        a, s = rng.normal(0, 0.6), rng.normal(0, spread)
        d = rng.normal(0, 0.3, UNITS)
        seen = {}
        for i in range(ANSWERS):
            u = int(rng.integers(UNITS))
            nu = seen.get(u, 0)
            eta = 0.2 + a + d[u] - b[u] + (rate + s) * math.log1p(nu)
            y = int(rng.random() < 0.25 + 0.75 / (1 + math.exp(-eta)))
            rows.append({'r': 10 + p * ANSWERS + i, 'p': f'P{p + 1}', 's': 'made-up', 'u': f'u{u}', 'fmt': 'k4', 'g': 0.25, 'y': y, 'sp': '', 'np': i,
                         'nu': nu, 'e': 0.8, 'ab': 0.0, 'd': float(b[u]), 'lk': 0, 'fs': f'u{u}-{int(rng.integers(3))}.jpg'})
            seen[u] = nu + 1
    return rows


def main():
    rng = np.random.default_rng(int(sys.argv[1]) if len(sys.argv) > 1 else 7)
    out = {}
    # 1. the filter: no side is the side with nothing in it, to the last digit; a noise keeps the variance up
    rows = world(rng, 0.6, 0.3)
    R = F.Run(L, rows, ['unit'])
    M = R.model('base')
    mine = R.by['P1']
    seen = {}
    plain = R.filt('base', M, mine)
    zero = R.filt('base', M, mine, {'q': (0.0, 0.0), 'trace': lambda i, r, S: seen.setdefault('va0', []).append(S['va'])})
    R.filt('base', M, mine, {'q': (0.01, 0.0), 'trace': lambda i, r, S: seen.setdefault('va1', []).append(S['va'])})
    out['filter'] = {'same': plain == zero, 'answers': len(plain), 'va_last': [seen['va0'][-1], seen['va1'][-1]],
                     'falls': all(b <= a for a, b in zip(seen['va0'], seen['va0'][1:]))}
    # 1b. study B's growth (REE-480): no slope is the filter above; the pooled etas given are the same numbers; a slope
    # at the root raises every later chance, and the first answer is scored at the start
    F.set_variant(L, 'base')
    eta = [L.pooled_eta(r, M, M['facs']) for r in mine]
    g0 = L.predict(mine, M, M['facs'], {'grow': (0.0, 0.0), 'eta': eta})
    g1 = L.predict(mine, M, M['facs'], {'grow': (0.3, 0.0)})
    out['grow'] = {'same': g0 == plain, 'first_same': g1[0] == plain[0], 'later_higher': all(b > a for a, b in zip(plain[1:], g1[1:]))}
    out['studyb'] = {'recipes': [len(B.recipes(0.001)), len(B.recipes(0.0))],
                     'tie': [B.better((0.5, (1, 1, 0.0, 0.0)), (0.5, (2, 1, 0.0, 0.0))), B.better((0.5, (2, 1, 0.0, 0.0)), (0.5, (1, 1, 0.0, 0.0))),
                             B.better((0.5, (1, 1, 0.02, 0.0)), (0.5, (1, 1, 0.0, 0.05))), B.better((0.49, (4, 4, 0.4, 0.4)), (0.5, (1, 1, 0.0, 0.0)))],
                     'loss_clip': [round(B.loss(0.0, 1), 3), round(B.loss(1.0, 0), 3)]}
    # 2. planted learning: the players' own rate is found, passes the gate, and their level rises under it
    G = F.gate(R)
    full = R.model('grow_u')
    out['planted'] = {'growth': {t['id']: [t['on'], t.get('test', {}).get('gain'), t['tau'], t['slopes']] for t in G['growth']['parts']}, 'on': G['growth']['on'],
                      'rate': full['fx']['g_u'], 'spread': full['sd']['slope:nu'], 'steps_ok': [b for _, b in L.replay([
                          {'on': s['on'], 'tested': [[e[0], 1.0 if e[1] is None else e[1], e[2], e[3]] for e in s['tested']]} for s in G['growth']['steps']]) if b]}
    R.long = R.players[:2]  # no made-up player is long: the two first stand in
    c = F.r2(R, ['base', 'grow_u'])
    out['curves'] = [{v: [x['curves'][v]['rise_level'], x['curves'][v]['rise_root'], x['curves'][v]['points'][-1]['growth']] for v in ('base', 'grow_u')} for x in c]
    out['r0'] = [x['rise_points'] for x in F.r0(R)]
    out['r6'] = F.r6(R)[0]
    out['r4b'] = F.r4b(R)['warm_up_last_row']
    # 3. nobody learns: nothing in the growth family passes
    R0 = F.Run(L, world(rng, 0.0, 0.0), ['unit'])
    G0 = F.gate(R0)
    out['flat'] = {'on': G0['growth']['on'], 'growth': {t['id']: [t['on'], t.get('test', {}).get('gain')] for t in G0['growth']['parts']}, 'noise': G0['noise']['on']}
    # 4. R7, a level known against a level found: the reading of a run's errors, and 60 simulated players of each kind
    w = F.SIM['window']
    out['found'] = [F.found_at([0.1] * 50), F.found_at([2.0] * 20 + [0.1] * 30), F.found_at([0.1] * 30 + [2.0] * 20), F.found_at([0.1] * 20 + [2.0] + [0.1] * 29), w]
    S = F.simulate(L, 0.95, 0.46, 60)
    out['r7'] = {who: {arm: [S[who][arm]['found'][1], S[who][arm]['known'][1], S[who][arm]['bias']['50'], S[who][arm]['right_50']] for arm in ('aim', 'capped')}
                 for who in ('typical', 'expert')}
    print(json.dumps(out))


if __name__ == '__main__':
    main()
