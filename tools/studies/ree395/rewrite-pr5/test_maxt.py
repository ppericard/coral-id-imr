"""The multiple-testing correction of tools/studies/ree395/rewrite-pr5/levelfit.py (Westfall-Young step-down max-T over
the sign-flip patterns of the players) against Holm's, on simulated per-player gains, for levelfit.test.js.
Standard library only. Made-up players (rule D2). Prints one JSON object.

    python3 tools/studies/ree395/rewrite-pr5/test_maxt.py

The simulated family: M nested levels (a rank and the ranks under it split the answers almost the same way), so the
held-out gain of one player is almost the same for all of them: gain[player][level] = mu + SD * (sqrt(RHO) z_player +
sqrt(1 - RHO) e_player,level), z and e standard normal. With mu = 0 the gains of each player are symmetric about 0
jointly over the levels, the null hypothesis of every level at once; with mu > 0 every level carries one real effect.
"""
import importlib.util
import json
import math
import os
import random

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')
DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('levelfit', os.path.join(DIR, 'levelfit.py'))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)

PLAYERS, LEVELS, RHO, SD, ALPHA = 8, 4, 0.9, 0.01, 0.05
REPS = {'null': 3000, 'effect': 400}
MU = 0.008  # the real effect, in nats per answer: about 0.8 of a player's spread


def holm(ps):
    """Holm's adjusted p of each test, in the order given (the correction levelfit.py used before max-T)."""
    order = sorted(range(len(ps)), key=lambda i: ps[i])
    out, run = [0.0] * len(ps), 0.0
    for rank, i in enumerate(order):
        run = max(run, min(1.0, (len(ps) - rank) * ps[i]))
        out[i] = run
    return out


def family(rng, mu):
    """One simulated family: one list of per-player gains per level, the players in one order."""
    z = [rng.gauss(0, 1) for _ in range(PLAYERS)]
    return [[mu + SD * (math.sqrt(RHO) * z[i] + math.sqrt(1 - RHO) * rng.gauss(0, 1)) for i in range(PLAYERS)]
            for _ in range(LEVELS)]


def rates(mu, reps, seed):
    """The share of families where at least one level is rejected at ALPHA, by max-T and by Holm, and the share where
    max-T's smallest adjusted p is at most Holm's."""
    rng = random.Random(seed)
    hit = {'maxt': 0, 'holm': 0, 'maxt_le_holm': 0}
    for _ in range(reps):
        G = family(rng, mu)
        _, p, adj = L.maxt(G)
        h = holm(p)
        hit['maxt'] += min(adj) <= ALPHA
        hit['holm'] += min(h) <= ALPHA
        hit['maxt_le_holm'] += min(adj) <= min(h) + 1e-12
    return {k: v / reps for k, v in hit.items()}


def through_select(seed, reps):
    """The forward selection under the null: the share of families where some level switches on (the family-wise
    error of the whole selection, as levelfit.py runs it). A level tested on top of another is given fresh null gains."""
    rng = random.Random(seed)
    wrong = 0
    for _ in range(reps):
        G = dict(zip(['lin:%d' % j for j in range(LEVELS)], family(rng, 0.0)))

        def test(on, name, tested):
            g = G[name] if not on else family(rng, 0.0)[0]
            return {'id': name, 'tau': 0.5, 'tested_players': PLAYERS, 'gains': g, 'gain': sum(g) / len(g)}

        _, chosen, _ = L.select(list(G), test)
        wrong += bool(chosen)
    return wrong / reps


def main():
    null, effect = rates(0.0, REPS['null'], 1), rates(MU, REPS['effect'], 2)
    print(json.dumps({
        'reps': REPS,
        'alpha': ALPHA,
        'null': null,
        'effect': effect,
        'select_null': through_select(3, REPS['effect']),
        # the exact counts on a hand-made family: two identical levels and one of the opposite sign
        'hand': L.maxt([[1.0, 2.0, 3.0], [1.0, 2.0, 3.0], [-1.0, -2.0, -3.0]]),
    }))


if __name__ == '__main__':
    main()
