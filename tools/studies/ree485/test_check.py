"""The checks of tools/studies/ree485/drift.py and of the two keys it adds to the held-out filter's side in
tools/studies/ree395/rewrite-pr5/levelfit.py (vol, learn), on simulated answers with made-up players (rules D1, D2), for
drift.test.js beside it. Standard library only. Prints one JSON object.

    python3 tools/studies/ree485/test_check.py [seed]
"""
import importlib.util
import json
import math
import os
import random
import sys

DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('drift', os.path.join(DIR, 'drift.py'))
D = importlib.util.module_from_spec(spec)
spec.loader.exec_module(D)
L = D.levelfit()
L.FIXED, L.fixed_vals = ('c',), lambda r: (1.0,)

M = {'sd': {'player': 0.8, 'pu': 0.4}, 'fixed': [0.3], 'effects': {'unit': {f'u{k}': 0.2 * (k - 2) for k in range(5)}}}
FACS = ['player', 'pu', 'unit']


def player(rng, n, walk):
    """One made-up player's answers: a level that moves by a step of spread `walk` before each answer."""
    a, rows = rng.gauss(0, 0.8), []
    for i in range(n):
        a += rng.gauss(0, walk)
        u = rng.randrange(5)
        eta = 0.3 + a - 0.2 * (u - 2)
        rows.append({'p': 'made-up', 'u': f'u{u}', 'g': 0.25, 'y': int(rng.random() < 0.25 + 0.75 / (1 + math.exp(-eta))), 'odd': i % 2})
    return rows


def asked(rng, n, walk):
    """The same player asked near the aim: each question's difficulty follows the level (its pooled side in _e)."""
    a, rows = rng.gauss(0, 0.8), []
    for _ in range(n):
        a += rng.gauss(0, walk)
        b = a - 1.0 + rng.gauss(0, 0.7)
        rows.append({'p': 'made-up', 'u': 'u', 'g': 0.25, 'y': int(rng.random() < 0.25 + 0.75 / (1 + math.exp(b - a))), '_e': -b})
    return rows


def main(seed):
    rng = random.Random(seed)
    out = {}
    rows = player(rng, 400, 0.0)
    base = L.predict(rows, M, FACS)
    q = {'q': (0.002, 0.0)}
    # the filter: a side without the two keys is the filter as it was; a drift that never moves (tau 0) is the fixed one
    out['filter'] = {
        'same': base == L.predict(rows, M, FACS, {}) == L.predict(rows, M, FACS, {'learn': None, 'vol': None}),
        'tau0': L.predict(rows, M, FACS, q) == L.predict(rows, M, FACS, {'vol': D.Vol(0.002, 0.0)}),
        'zero': base == L.predict(rows, M, FACS, {'vol': D.Vol(0.0, 5.0)}),
    }
    # learn: an answer refused is predicted and moves nothing
    states = []
    L.predict(rows, M, FACS, {'learn': lambda r: False, 'trace': lambda i, r, st: states.append((st['a'], st['va']))})
    half = []
    P = L.predict(rows, M, FACS, {'learn': lambda r: not r['odd'], 'trace': lambda i, r, st: half.append(st['a'])})
    # with a drift on the root and the unit: a refused answer leaves every variance as it was (Codex on #1922), so a
    # filter that refuses every answer holds its start, and one that refuses the odd answers is, after each of them, as it
    # was before it, and gives later answers the variances of a filter that never saw the refused ones
    qd = {'q': (0.002, 0.001)}
    held = []
    L.predict(rows, M, FACS, dict(qd, learn=lambda r: False, trace=lambda i, r, st: held.append((st['a'], st['va'], dict(st['vd'])))))
    seen = []
    L.predict(rows, M, FACS, dict(qd, learn=lambda r: not r['odd'], trace=lambda i, r, st: seen.append((st['a'], st['va'], dict(st['vd'])))))
    accepted = [r for r in rows if not r['odd']]
    alone = []
    L.predict(accepted, M, FACS, dict(qd, trace=lambda i, r, st: alone.append((st['a'], st['va'], dict(st['vd'])))))
    out['learn_drift'] = {
        'never_moves': all(a == 0.0 and va == 0.8**2 and not vd for a, va, vd in held),
        'odd_rows_keep_state': all(seen[i] == seen[i - 1] for i in range(1, len(seen), 2)),
        'same_as_without_them': [s for i, s in enumerate(seen) if not rows[i]['odd']] == alone,
    }
    out['learn'] = {
        'never_moves': all(a == 0.0 and va == 0.8**2 for a, va in states),
        'odd_rows_move_nothing': all(half[i] == half[i - 1] for i in range(1, len(half), 2)),
        'even_rows_move': sum(1 for i in range(2, len(half), 2) if half[i] != half[i - 1]),
        'predicted': len(P),
    }
    # vol, on players asked near the aim as the game asks (asked): with a rating period of 15 answers the drift ends
    # lower for players whose level stays than for players whose level moves; with one answer a period it learns nothing
    base_eta = L.pooled_eta
    L.pooled_eta = lambda r, M, facs: r['_e']
    ends = {(per, name): [] for per in (1, 15) for name in ('walk', 'still')}
    for k in range(25):
        for name, walk in (('walk', 0.1), ('still', 0.0)):
            rows2 = asked(rng, 1500, walk)
            for per in (1, 15):
                V = D.Vol(0.003, 3.0, per)
                L.predict(rows2, M, ['player', 'pu'], {'vol': V})
                ends[(per, name)].append(math.log10(V.q))
    L.pooled_eta = base_eta
    out['vol'] = {'start': math.log10(0.003), **{f'{name}{per}': D.mean(v) for (per, name), v in ends.items()}}
    # one step by hand: the root of Glickman's f moves ln q toward ln(delta^2 - phi2 - v) when the answer surprises
    V = D.Vol(0.01, 1.0)
    V.step(-0.9, 0.1, 0.3)  # delta^2 = 81, v = 10: a surprise
    up = V.q
    V = D.Vol(0.01, 1.0)
    V.step(0.05, 0.1, 0.3)  # delta^2 = 0.25: as expected
    out['step'] = {'up': up, 'down': V.q}
    # the search: the minimum of a known function, 0 found when it is the best
    f = lambda v: (math.log10(max(v[0], 1e-9)) + 2.5) ** 2 + v[1]
    out['search'] = D.search(f, [1e-3, 1e-3], [D.DRIFT, D.DRIFT])[0]
    # the gate on made-up arms: an arm better for every player passes; the rule then names it
    arms = {a: [0.5 + 0.01 * i for i in range(8)] for a in D.ARMS}
    arms['vol'] = [x - 0.004 - 0.0005 * i for i, x in enumerate(arms['vol'])]
    J = D.judge(L, arms)
    S = {'made-up': dict(J, arms=arms, test=8)}
    out['gate'] = {'passes': [c['passes'] for c in J['primary']], 'p_adj': [c['p_adj'] for c in J['primary']], 'recommendation': D.recommend(S)['arm']}
    flat = {a: list(arms['none']) for a in D.ARMS}
    out['gate']['flat'] = D.recommend({'made-up': dict(D.judge(L, flat), arms=flat, test=8)})['arm']
    # weights: answers pooled, players equal, and the random-effects weights between them
    out['weigh'] = [D.weigh([(10.0, 100), (3.0, 10)], 'answers'), D.weigh([(10.0, 100), (3.0, 10)], 'players'), D.weigh([(10.0, 100), (3.0, 10)], 'w', [0.9, 0.5])]
    out['floor'] = D.floor_of(0.00158, 0.106)
    r2 = random.Random(1)
    d = [0.004, 0.006, 0.002, 0.008, 0.005, 0.007, 0.003, 0.006, 0.004, 0.005]
    out['power'] = [D.power(d, 0.0, r2), D.power(d, 0.005, r2)]
    # the forecast's variance (count_var) on a case with a known answer: a state of -1 or +1 with equal chances
    # (variance 1), three answers with chances linear in it (p_i = a_i + b_i * state, so the linear loading is exact),
    # independent given the state; the exact variance of the number right by enumerating every state and every answer
    a, b = [0.5, 0.7, 0.4], [0.2, 0.1, 0.3]
    dist = {}
    for st in (-1, 1):
        p = [ai + bi * st for ai, bi in zip(a, b)]
        for k in range(8):
            ys = [(k >> i) & 1 for i in range(3)]
            pr = 0.5 * math.prod(pi if y else 1 - pi for pi, y in zip(p, ys))
            dist[sum(ys)] = dist.get(sum(ys), 0.0) + pr
    m = sum(n * pr for n, pr in dist.items())
    out['count_var'] = {
        'exact': sum((n - m) ** 2 * pr for n, pr in dist.items()),
        'formula': D.count_var(a, b, lambda i, j: 1.0),
        'diagonal_twice': D.count_var(a, b, lambda i, j: 1.0) + sum(x * x for x in b),
    }
    print(json.dumps(out))


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 3)
