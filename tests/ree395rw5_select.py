"""The forward selection within a family of tools/studies/ree395/rewrite-pr5/levelfit.py (select), on simulated test
results, for tests/ree395rw5.test.js. Standard library only: each level's test is a made-up figure that depends on the
levels already switched on, as a real refit would. Prints one JSON object.

    python3 tests/ree395rw5_select.py
"""
import importlib.util
import json
import os

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'studies', 'ree395', 'rewrite-pr5')
spec = importlib.util.spec_from_file_location('levelfit', os.path.join(DIR, 'levelfit.py'))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)

PLAYERS = 10


def tester(signal, calls):
    """signal: {level: the signal it carries}. Two levels with one signal are perfectly correlated: once one is on, the
    other explains nothing more (its spread goes to 0 and its gain to chance); a level of its own signal keeps passing.
    A level whose signal is None is noise."""

    def test(on, name, tested):
        calls.append((list(on), name))
        mine = signal[name]
        taken = mine is not None and any(signal[o] == mine for o in on)
        if mine is None:
            fig = {'tau': 0.1, 'gain': -0.0002, 'p': 0.7}
        elif taken:
            fig = {'tau': 0.0, 'gain': -0.0001, 'p': 0.8}
        else:
            fig = {'tau': 0.5, 'gain': 0.01 if name != 'lin:A' else 0.012, 'p': 0.001 if name != 'lin:B' else 0.002}
        return {'id': name, 'tested_players': PLAYERS, 'better': 9, 'worse': 1, **fig}

    return test


def run(signal):
    calls = []
    tests, chosen = L.select(list(signal), tester(signal, calls))
    return {
        'on': {t['id']: t['on'] for t in tests},
        'chosen': chosen,
        'step': {t['id']: t.get('step') for t in tests},
        'p_holm': {t['id']: t['p_holm'] for t in tests},
        'calls': calls,
    }


def main():
    print(json.dumps({
        # lin:A and lin:B carry one signal; lin:C is noise
        'correlated': run({'lin:A': 's', 'lin:B': 's', 'lin:C': None}),
        # lin:A and lin:D carry two signals: both switch on, the second on top of the first, Holm's step-down
        'independent': run({'lin:A': 's', 'lin:D': 't', 'lin:C': None}),
    }))


if __name__ == '__main__':
    main()
