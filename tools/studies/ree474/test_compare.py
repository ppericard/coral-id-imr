"""Small made-up histories for the three-way comparison. No sheet access."""
import math
from importlib.util import find_spec
import unittest
from unittest.mock import patch

import compare as C


class Comparison(unittest.TestCase):
    @unittest.skipUnless(find_spec('numpy') and find_spec('scipy'), 'fit needs numpy and scipy')
    def test_incomplete_run_keeps_only_complete_players(self):
        people = {str(i): [{}] * 100 for i in range(6)}
        data = {'coral': people, 'fish': people}
        # Force an expired real Q316 clock before any of the queued fits builds its design.
        self.assertIsNone(C.evaluate(data, {'coral': [], 'fish': []}, {'study': None}, '0', 1))
        row = dict(y=1, pred=[.6, .65, .7], fmt='k4', kind='first', nu=0)
        result = {(k, s): [row] for k in ('study', 'drift') for s in data}
        with patch.object(C, 'ProcessPoolExecutor') as executor:
            submit = executor.return_value.__enter__.return_value.submit
            submit.side_effect = [unittest.mock.Mock(result=lambda x=x: x)
                                  for x in [result, None, result, result, result, result]]
            record = C.compare(data)
            submit.side_effect = [unittest.mock.Mock(result=lambda: result) for _ in people]
            complete = C.compare(data)
        self.assertEqual(complete['status'], 'complete')
        self.assertEqual(complete['held_out'], 6)
        self.assertIn('contrasts', complete['results']['study']['fish']['all'])
        self.assertEqual((record['planned'], record['held_out']), (6, 5))
        self.assertEqual(record['status'], C.L.CANNOT_TELL)
        for subjects in record['results'].values():
            for subject in subjects.values():
                self.assertEqual(subject['all']['answers'], 5)
                self.assertIn('loss', subject['all'])
                self.assertNotIn('contrasts', subject['all'])

    def test_history(self):
        def row(i, minute, photo, observation, fit=True):
            return dict(r=i, s='s', p='a', u='u', row=[None, minute, None, None, None, None, photo],
                        ob=[observation], fit=fit)
        data = C.histories([row(1, 2, 'b', 'one'), row(2, 1, 'a', 'one', False),
                            row(4, 3, 'x', 'x'), row(3, 3, 'c', 'two')])
        hist = data['s']['a']
        self.assertEqual([(r['nu'], r['kind']) for r in hist],
                         [(1, 'repeat'), (2, 'fresh'), (3, 'unknown')])

    def test_no_person_leaks_between_subjects(self):
        self.assertEqual(C.training({'s': {'a': [1], 'b': [2]}, 't': {'c': [3], 'a': [4]}}, 'a'), [2, 3])

    def test_only_the_prior_is_shared(self):
        rows = [dict(s=s, p='a', nu=3, met=0, u='u') for s in ('s', 't')]
        for arm in C.ARMS:
            _, names, cols, fixed, factor = C.design(['s', 't'], {'s': [], 't': []}, arm)
            self.assertEqual(len(cols), len(fixed(rows[0])))
            self.assertFalse(factor('t/player')[1](rows[0]))
            if arm == 'shared':
                self.assertEqual([fixed(r)[-1] for r in rows], [math.log1p(3)] * 2)
                keys = factor(C.RATE)[1]
                self.assertNotEqual(keys(rows[0]), keys(rows[1]))
            elif arm == 'subject':
                self.assertEqual(fixed(rows[0])[-2:], [math.log1p(3), 0.])
                self.assertEqual(fixed(rows[1])[-2:], [0., math.log1p(3)])
                self.assertFalse(factor('s/' + C.RATE)[1](rows[1]))
            else:
                self.assertFalse(any(C.RATE in f for f in names))

    def test_predict_before_answer(self):
        m = dict(factors=['player', 'pu'], sd={C.RATE: .2, 'player': .9, 'pu': .5},
                 effects={}, c=0., rate=.3, met=.2, growth=True)
        a = dict(u='u', nu=0, y=0, met=0, g=.25)
        b = dict(a, nu=1)
        pred = lambda seq: C.predict(m, seq, None)
        self.assertEqual(pred([a, b]), pred([a, dict(b, y=1)]))
        self.assertGreater(pred([dict(a, y=1), b])[1], pred([a, b])[1])
        self.assertEqual(pred([a])[0], .625)

    @unittest.skipUnless(find_spec('numpy') and find_spec('scipy'), 'fit needs numpy and scipy')
    def test_estimating_the_shared_prior(self):
        train = [dict(s=s, p=str(i), u='u', nu=j, y=int((i + j) % 3 != 0), fmt='k4', g=.25, met=0)
                 for s in ('a', 'b') for i in range(3) for j in range(4)]
        m = C.fit(train, ['a', 'b'], {'a': [], 'b': []}, 'shared')
        self.assertEqual(m['a']['rate'], m['b']['rate'])
        self.assertEqual(m['a']['spread'], m['b']['spread'])
        self.assertTrue(math.isfinite(m['a']['rate']))
        self.assertGreater(m['a']['spread'], 0)

    @unittest.skipUnless(find_spec('numpy'), 'calibration needs numpy')
    def test_player_weight_and_holm(self):
        r = dict(pred=[.5, .6, .7], y=1)
        group = [[r] * 10, [r], [r], [r], [dict(r, y=0)]]
        result = C.summary(group, lambda x: True, True)
        self.assertAlmostEqual(result['loss'][2], -(4 * math.log(.7) + math.log(.3)) / 5)
        self.assertEqual(result['wins'], [4, 4, 4])
        self.assertNotIn('loss', C.summary(group[:4], lambda x: True))
        test = C.contrasts([[.5, .4, .3]] * 5)
        self.assertEqual([t['holm'] for t in test], [3 / 32] * 3)


if __name__ == '__main__':
    unittest.main()
