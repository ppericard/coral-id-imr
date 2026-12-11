"""The checks of tools/studies/ree495/parts.py and of the own: parts it reads in the held-out filter of
tools/studies/ree395/rewrite-pr5/levelfit.py, on made-up players (rules D1, D2), for parts.test.js beside it. Standard
library only. Prints one JSON object.

    python3 tools/studies/ree495/test_parts.py
"""
import importlib.util
import json
import math
import os
import random

DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('parts', os.path.join(DIR, 'parts.py'))
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
L = P.levelfit()
L.FIXED, L.fixed_vals = ('c',), lambda r: (1.0,)

UNITS = ['a', 'b', 'c', 'd']


def made_up(rng, n, trap):
    """One made-up player: four units, three wrong alternatives each question; this player misses the unit a whenever b
    is offered with it (trap), and answers the rest at a fixed chance."""
    rows = []
    for _ in range(n):
        t = rng.choice(UNITS)
        wr = rng.sample([u for u in UNITS if u != t], 2)
        pairs = sorted({(t + '|' + b) if t < b else (b + '|' + t) for b in wr})
        hard = trap and t == 'a' and 'b' in wr
        y = 0 if hard else int(rng.random() < 0.8)
        rows.append({'p': 'made-up', 'u': t, 'g': 1 / 3, 'y': y, 'own': {'pair': pairs}, 'fmt': 'k3'})
    return rows


def main():
    rng = random.Random(495)
    out = {}
    M = {'sd': {'player': 0.8, 'pu': 0.4, 'own:pair': 0.0}, 'fixed': [1.0], 'effects': {}}
    rows = made_up(rng, 400, True)
    base = L.predict(rows, M, ['player', 'pu'])
    zero = L.predict(rows, M, ['player', 'pu', 'own:pair'])
    out['spread0_same'] = base == zero
    out['no_own_same'] = base == L.predict(rows, dict(M, sd={'player': 0.8, 'pu': 0.4}), ['player', 'pu', 'own:pair'])
    # with a spread, the trapped pair's own part takes the misses: the chance on a with b offered falls below a without b
    M1 = dict(M, sd={'player': 0.8, 'pu': 0.4, 'own:pair': 1.0})
    P1 = L.predict(rows, M1, ['player', 'pu', 'own:pair'])
    late = range(300, 400)
    trap = [P1[i] for i in late if rows[i]['u'] == 'a' and 'a|b' in rows[i]['own']['pair']]
    free = [P1[i] for i in late if rows[i]['u'] == 'a' and 'a|b' not in rows[i]['own']['pair']]
    out['trap_gap'] = sum(free) / len(free) - sum(trap) / len(trap)
    loss = lambda P: sum(L.logloss(p, r['y']) for p, r in zip(P, rows)) / len(rows)
    out['own_better'] = loss(P1) < loss(base)
    del trap, free
    # a player with no trap loses little from the part
    rows2 = made_up(rng, 400, False)
    out['no_trap_small'] = loss(L.predict(rows2, M1, ['player', 'pu', 'own:pair'])) - loss(L.predict(rows2, M, ['player', 'pu'])) < 0.02
    # the recall: none and no time away are 1; FSRS's curve at its own stability; a part known better is recalled better
    out['recall'] = {
        'none': P.recall_of(None, 0.5, 30),
        'no_time': P.recall_of((0.4, 39.25), 0.5, None),
        'fsrs': P.recall_of((0.4, 1), 0.0, 10),
        'fsrs_want': (1 + 19 / 81 * 10 / 0.4) ** -0.5,
        'better_known': P.recall_of((0.4, 64), 0.9, 10) > P.recall_of((0.4, 64), 0.1, 10),
    }
    # the gate's reading
    out['reading'] = [
        P.reading(L, [0.01, 0.02, 0.01, 0.03, 0.02, 0.01], 'x')['verdict'],
        P.reading(L, [0.01, -0.02, 0.01, -0.03, 0.02, -0.01], 'x')['verdict'],
        P.reading(L, [0.01, 0.02], 'x')['verdict'],
    ]
    out['needed'] = [P.players_needed([0.01, 0.0, 0.02, -0.01, 0.01]), P.players_needed([-0.01, 0.0, -0.02])]
    print(json.dumps(out))


main()
