"""The forward selection within a family of tools/studies/ree395/rewrite-pr5/levelfit.py (select) and the parts of its
--check that need a made-up case, for tests/ree395rw5.test.js. Standard library only: each level's test is a made-up
figure that depends on the levels already switched on, as a real refit would. Prints one JSON object.

    python3 tests/ree395rw5_select.py
"""
import importlib.util
import json
import os
import shutil
import tempfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DIR = os.path.join(ROOT, 'tools', 'studies', 'ree395', 'rewrite-pr5')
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


def fixed(figs, calls):
    """Figures that do not move when the level is tested again on top of others."""

    def test(on, name, tested):
        calls.append((list(on), name))
        return {'id': name, 'tested_players': PLAYERS, 'better': 9, 'worse': 1, **figs[name]}

    return test


def run(names, test, calls):
    tests, chosen, steps = L.select(names, test)
    # the levels as the parameters file keeps them, and --check's verdict on the recorded steps
    levels = [{'id': t['id'], 'family': 'lineage', 'on': bool(t['on']), 'why': t['why'], 'tau': round(t['tau'], 4),
               'test': {'gain': round(t['gain'], 5), 'p': round(t['p'], 6), 'p_holm': round(t['p_holm'], 6)}} for t in tests]
    return {
        'on': {t['id']: t['on'] for t in tests},
        'chosen': chosen,
        'step': {t['id']: max(k for k, st in enumerate(steps) if any(e[0] == t['id'] for e in st['tested'])) for t in tests},
        'p_holm': {t['id']: t['p_holm'] for t in tests},
        'calls': calls,
        'steps': steps,
        'check': L.check_selection(json.loads(json.dumps(steps)), levels),
    }


def scan():
    """--check on a made-up repository whose sheet script and one of its parts name the parameters."""
    d = tempfile.mkdtemp(prefix='rw5-')
    try:
        for f in ('tools/taxonomy.json', 'data/units.json'):
            os.makedirs(os.path.join(d, os.path.dirname(f)), exist_ok=True)
            shutil.copy(os.path.join(ROOT, f), os.path.join(d, f))
        os.makedirs(os.path.join(d, 'tools', 'sync', 'src'))
        for f in ('tools/sync/Code.gs', 'tools/sync/src/made_up.gs'):
            with open(os.path.join(d, f), 'w', encoding='utf-8') as o:
                o.write("// reads tools/studies/ree395/rewrite-pr5/params.json\n")
        return [b for b in L.check(L.PARAMS, d) if 'names the parameters' in b]
    finally:
        shutil.rmtree(d)


def same():
    """Study.same_partition on made-up rows (no fit, so no Study built): a rank that one unit lacks and that splits the
    others one node per unit is not the units' partition; one every row has, in one-to-one match, is."""

    class Rows:
        rows = [{'u': u, 'lin': lin} for u, lin in (('u0', {}), ('u1', {'Family': 'l:f1'}), ('u2', {'Family': 'l:f2'}),
                                                       ('u0', {}), ('u1', {'Family': 'l:f1'}))]

    missing = L.Study.same_partition(Rows, 'lin:Family', ['unit'])
    Rows.rows[0]['lin'] = Rows.rows[3]['lin'] = {'Family': 'l:f0'}
    full = L.Study.same_partition(Rows, 'lin:Family', ['unit'])
    return {'missing': missing, 'full': full}


def part(f):
    """Each case on its own: one that raises says so, and the others still report."""
    try:
        return f()
    except Exception as e:  # noqa: BLE001
        return {'error': repr(e)}


def main():
    c = [[], [], []]
    print(json.dumps({
        # lin:A and lin:B carry one signal; lin:C is noise
        'correlated': part(lambda: run(['lin:A', 'lin:B', 'lin:C'], tester({'lin:A': 's', 'lin:B': 's', 'lin:C': None}, c[0]), c[0])),
        # lin:A and lin:D carry two signals: both switch on, the second on top of the first, Holm's step-down
        'independent': part(lambda: run(['lin:A', 'lin:D', 'lin:C'], tester({'lin:A': 's', 'lin:D': 't', 'lin:C': None}, c[1]), c[1])),
        # the smaller p fails the spread gate: the later level switches on at step 0 with Holm's 0.02, the first is
        # tested again at step 1
        'gate': part(lambda: run(['lin:A', 'lin:B'], fixed({'lin:A': {'tau': 0.01, 'gain': 0.01, 'p': 0.001},
                                                            'lin:B': {'tau': 0.5, 'gain': 0.01, 'p': 0.02}}, c[2]), c[2])),
        'scan': part(scan),
        'same': part(same),
    }))


if __name__ == '__main__':
    main()
