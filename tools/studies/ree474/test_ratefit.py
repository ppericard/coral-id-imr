"""The three arms' pooled fits on made-up answers (ratefit.py). No sheet access."""
import math
import random
from importlib.util import find_spec
import unittest

import ratefit as F


def rows(rates, seed=3, players=14, n=360):
    R = random.Random(seed)
    out = []
    for s in F.SUBJECTS:
        hard = [R.gauss(0, .5) for _ in range(20)]
        for p in range(players):
            level, rate, seen = R.gauss(.6, .7), R.gauss(*rates[s]), {}
            for i in range(n):
                u = R.randrange(min(20, 3 + i // 15))
                k = seen.get(u, 0)
                seen[u] = k + 1
                eta = level + rate * math.log1p(k) - hard[u]
                out.append(dict(r=len(out), s=s, p='P%d' % p, u='%s%d' % (s, u), sp='', st='f%d-%d' % (u, i % 7), fmt='k4', g=.25, nu=k, np=i,
                                y=int(R.random() < .25 + .75 / (1 + math.exp(-eta))), z={}, lin={}, tags={}, key={}, fit=True))
    return out


@unittest.skipUnless(find_spec('numpy') and find_spec('scipy'), 'fit needs numpy and scipy')
class Fits(unittest.TestCase):
    def test_planted_rates(self):
        data = rows({'coral': (.45, .1), 'fish': (.1, .1)})
        apart = {s: F.fit([r for r in data if r['s'] == s], [s], 'subject')[0][s]['rate'] for s in F.SUBJECTS}
        self.assertAlmostEqual(apart['coral'][0], .45, delta=.13)
        self.assertAlmostEqual(apart['fish'][0], .1, delta=.13)
        both = F.fit(data, list(F.SUBJECTS), 'shared')[0]
        self.assertEqual(both['coral']['rate'], both['fish']['rate'])
        self.assertTrue(apart['fish'][0] < both['fish']['rate'][0] < apart['coral'][0])
        self.assertGreater(both['fish']['rate'][1], apart['fish'][1])
        # the other parts stay each subject's own, in the shape the replay reads
        self.assertTrue(all(k.startswith('coral') for k in both['coral']['nodes']['unit']))
        self.assertEqual(set(both['fish']['sd']), {'player', 'pu', 'fmt', 'unit', 'photo'})

    def test_control_is_the_fit_without_a_rate(self):
        data = [r for r in rows({'coral': (.2, .1), 'fish': (.1, .1)}, players=6, n=150) if r['s'] == 'coral' and r['p'] != 'P0']
        out = F.fit(data, ['coral'], 'control')[0]['coral']
        self.assertIsNone(out['rate'])
        self.assertNotIn('P0', out['players'])


if __name__ == '__main__':
    unittest.main()
