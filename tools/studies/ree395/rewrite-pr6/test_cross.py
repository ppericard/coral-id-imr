"""folds.py --cross: the players a subject is also fitted without (tests/staterefit.test.js runs this). Standard
library only, no fit: the list alone."""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('folds', os.path.join(HERE, 'folds.py'))
folds = importlib.util.module_from_spec(spec)
spec.loader.exec_module(folds)

test = {'coral': ['P1', 'P2'], 'fish': ['P2', 'P3'], 'seaslug': []}
counts = {
    'coral': {'P1': 300, 'P2': 150, 'P3': 40, 'P4': 12},
    'fish': {'P2': 500, 'P3': 120, 'P4': 5},
    'seaslug': {'P1': 3, 'P5': 60},
}
got = folds.also_of(test, counts)
# P3 tests the fish and has 40 coral answers: the corals are fitted without them too. P1 has no fish answer: nothing to
# leave out of the fish. P4 and P5 test nothing. P1 has 3 sea slug answers.
assert got == {'coral': ['P3'], 'fish': [], 'seaslug': ['P1']}, got
assert folds.also_of({'coral': ['P1']}, {'coral': {'P1': 100}}) == {'coral': []}
print('ok')
sys.exit(0)
