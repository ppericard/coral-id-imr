"""REE-437, step 3 of the engine rewrite: the photo's and the specimen's own part in the offline fit, with the hand-made
groupings (README.md beside this file; docs/reviews/2026-12-10-engine-step3-photo-specimen-part.md, whose section 1 was
committed before any row was read). Offline only: nothing here is served, and no score, draw or progress reads its
output. No level is switched on anywhere: a level that passes is recorded as passing, with what its switch-on takes.

The fit is the offline fit's own (../rewrite-pr5/levelfit.py, loaded by path): its model, its estimator, its held-out
filter, its acceptance rule (RULE), its forward selection and step-down max-T. This file only names the levels, in two
families, and keeps the record:

    groupings   key:<rank>   each rank of the subject's hand-made Key view above the unit asked, broadest first
    below       species      the species of the photo, where the subject's base does not hold it already
                obs          the specimen: the observation the photos shown come from
                photo        the photos shown: one photo, or the set a question shows together (one node)

on top of a subject's base: the player side, the formats and the pooled levels switched on in
../rewrite-pr5/params.json (which levels are in is not decided again; their values are estimated on the rows read).
The groupings first; then the levels below the unit on top of the groupings that passed.

    python3 tools/studies/ree395/photo-part/photofit.py run <export.json> <report.json> [--subject <id>]
                                                          [--out <parts.json>] [--budget <minutes>]
    python3 tools/studies/ree395/photo-part/photofit.py --check [<parts.json>]

run: the export of prep.js beside this file (kept outside the repository). The report (the figures with their
calibration) is written outside the repository; --out writes the record (aggregates per level, the recorded steps of
each selection, no player label, no answer), replacing the subjects run. One clock per run, 40 minutes at most (rule
L11); it takes the machine slot (rule W24).
--check: changes nothing; exit 1 when the record disagrees with the repository: a rule that is not levelfit.py RULE, a
base that is not the levels on in params.json, a level the subject's Key view or this file does not name, a recorded
selection that RULE applied again to its own figures does not give, a level on under the gate, a player label, or a
file the game or the sheet loads that names this folder. Standard library only.
"""
import importlib.util
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
PARTS = os.path.join(HERE, 'parts.json')
FIT = os.path.join(HERE, '..', 'rewrite-pr5')

FORMAT = 2  # 2: each subject's block names the rows it was fitted on (`log`): two subjects may be judged on other rows
BELOW = ('species', 'obs', 'photo')  # coarse to fine under the unit; one already in the base is not tested again
FAMILIES = ('groupings', 'below')  # each with its own forward selection and max-T, in this order
HARD = 0.25  # the calibration reading's share of a player's answers: the quarter the level lowers most (note 1.6)
FEW = 5  # the volume reading's "enough answers on a node" (descriptive: no verdict reads it)


def levelfit():
    """The offline fit (../rewrite-pr5/levelfit.py), loaded by path: every figure here is computed by its functions."""
    spec = importlib.util.spec_from_file_location('levelfit', os.path.join(FIT, 'levelfit.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


L = levelfit()


def families(rows, on):
    """The levels of each family for these rows, on top of the levels on (on): {family: [level ids]}."""
    return {'groupings': ['key:' + k for k in L.ranks_of(rows, 'key')], 'below': [n for n in BELOW if n not in on]}


# ---- The readings beside the gate (the note's section 1.6): descriptive, no verdict reads them.
def volume(S, name):
    """What the log holds on a level: its nodes, the answers per node (median, the share of nodes with FEW answers or
    more) and the share of its answers on a node that at least two test players answered."""
    _, keys = L.factor(name)
    n, who, test = {}, {}, set(S.test)
    for r in S.rows:
        for k in keys(r):
            n[k] = n.get(k, 0) + 1
            if r['p'] in test:
                who.setdefault(k, set()).add(r['p'])
    if not n:
        return {'nodes': 0, 'answers': 0}
    c = sorted(n.values())
    m = len(c)
    total = sum(c)
    return {
        'nodes': m,
        'answers': total,
        'median': (c[(m - 1) // 2] + c[m // 2]) / 2,
        'share_few': round(sum(1 for x in c if x >= FEW) / m, 4),
        'share_two_players': round(sum(v for k, v in n.items() if len(who.get(k, ())) >= 2) / total, 4),
    }


def hard_quarter(S, base, with_):
    """Per test player, on the HARD share of their answers whose held-out chance the level lowers most: right minus
    expected without the level and with it. Returns the means over the players and how many are nearer 0 with it; None
    when the level was not tested over the players."""
    a, b = S.lopo.get(tuple(base)), S.lopo.get(tuple(with_))
    if not a or not b:
        return None
    g0, g1, n_ans = [], [], 0
    for t in S.test:
        p0, p1, y = a[t][1], b[t][1], a[t][2]
        order = sorted(range(len(y)), key=lambda i: (p1[i] - p0[i], i))[: max(1, math.ceil(len(y) * HARD))]
        n_ans += len(order)
        g0.append(sum(y[i] - p0[i] for i in order) / len(order))
        g1.append(sum(y[i] - p1[i] for i in order) / len(order))
    n = len(g0)
    return {
        'players': n,
        'answers': n_ans,
        'without': round(sum(g0) / n, 4),
        'with': round(sum(g1) / n, 4),
        'nearer': sum(1 for x, z in zip(g0, g1) if abs(z) < abs(x)),
        'under_without': sum(1 for x in g0 if x < 0),
    }


def run_subject(subject, rows, on, clock=None, log=None):
    """Both families for one subject, on top of the levels on (on): the figures of each level and the recorded steps."""
    log = log or (lambda s: None)
    S = L.Study(rows, clock, log)
    base = list(L.NUISANCE) + list(on)
    levels, sel = [], {}
    for fam, names in families(rows, on).items():

        def test(chosen, name, tested, fam=fam, under=list(base)):
            t = S.test_level(under + chosen, name, tested)
            t['family'] = fam
            if not t.get('skip'):
                t['volume'] = volume(S, name)
                t['hard'] = hard_quarter(S, under + chosen, under + chosen + [name])
            log(f'  {subject} {name} on top of {chosen}: ' + json.dumps({k: v for k, v in t.items() if k != 'calibration'}))
            return t

        tests, chosen, sel[fam] = L.select(names, test)
        base += chosen
        levels += tests
    M = S.fit_full(base)
    for t in levels:
        if t['on']:
            var, cnt = L.variances(M['D'], M, t['id']), S.nodes_of(t['id'])
            t['tau_joint'] = M['sd'][t['id']]
            t['nodes'] = {k: [M['effects'][t['id']][k], var[k], cnt[k]] for k in sorted(cnt)}
    return {
        'base': list(on),
        'answers': len(rows),
        'players': len(S.players),
        'tested_players': len(S.test),
        'verdict': None if len(S.test) >= L.RULE['min_players'] else L.CANNOT_TELL,
        'levels': levels,
        'selection': sel,
    }


# ---- The record: aggregates per level, the recorded steps at full precision, nothing of a player.
def block_of(R):
    """One subject as the record keeps it: each level in the fit's own form (levelfit.py level_entry), with its two
    readings, and its nodes [effect, variance, answers] when it is on."""
    lv = []
    for t in R['levels']:
        e = L.level_entry(t)
        for k in ('volume', 'hard'):
            if t.get(k):
                e[k] = t[k]
        if t.get('nodes'):
            e['tau_joint'] = L.r4(t['tau_joint'])
            e['nodes'] = {k: [L.r4(v[0]), L.r4(v[1]), v[2]] for k, v in t['nodes'].items()}
        lv.append(e)
    return {**{k: R[k] for k in ('log', 'base', 'answers', 'players', 'tested_players', 'verdict') if k in R}, 'levels': lv,
            'selection': R['selection']}


def write(path, P):
    """One level per line, one recorded test per line (levelfit.py dump_inert: the shape of its own blocks)."""
    subs = ',\n'.join('%s: %s' % (json.dumps(s), L.dump_inert(B)) for s, B in P['subjects'].items())
    head = {k: v for k, v in P.items() if k != 'subjects'}
    text = json.dumps(head)[:-1] + ', "subjects": {\n' + subs + '}}\n'

    def strict(token):
        raise ValueError(f'the record holds {token}, which JSON readers refuse: nothing is written')

    json.loads(text, parse_constant=strict)  # NaN or Infinity never reaches the file
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def key_nodes(subject, repo=REPO):
    """{rank: the ids of the nodes of that rank} in the subject's Key view (data/<subject>-tree.json), {} without one."""
    path = os.path.join(repo, 'data', subject + '-tree.json')
    if not os.path.exists(path):
        return {}
    with open(path, encoding='utf-8') as f:
        nodes = ((json.load(f).get('views') or {}).get('key') or {}).get('nodes') or []
    out = {}
    for n in nodes:
        if n.get('rank'):
            out.setdefault(n['rank'], set()).add(str(n['id']))
    return out


def check(path=PARTS, repo=REPO, params=None):
    bad = []
    with open(path, encoding='utf-8') as f:
        P = json.load(f)
    if P.get('rule') != L.RULE:
        bad.append('the record\'s rule is not levelfit.py RULE')
    if P.get('v') != FORMAT:
        bad.append(f'the record\'s format is {P.get("v")}, photofit.py writes {FORMAT}')
    served = L.read_params(params or os.path.join(repo, 'tools', 'studies', 'ree395', 'rewrite-pr5', 'params.json'))
    for s, B in P.get('subjects', {}).items():
        on = [t['id'] for t in (served['subjects'].get(s) or {}).get('levels', []) if t['on']]
        g = B.get('log') or {}
        if g.get('tab') != 'Answers' or not all(isinstance(g.get(k), int) for k in ('first_row', 'last_row')) or g['first_row'] > g['last_row']:
            bad.append(f'{s}: its block does not name the rows it was fitted on (log: tab, first_row, last_row)')
        if B.get('base') != on:
            bad.append(f'{s}: its base {B.get("base")} is not the levels on in params.json {on}')
        K = key_nodes(s, repo)
        fam = {f: [] for f in FAMILIES}
        for t in B.get('levels', []):
            fam.setdefault(t.get('family'), []).append(t)
            if t['id'].startswith('key:') and t['id'][4:] not in K:
                bad.append(f'{s} {t["id"]}: the Key view has no such rank')
            for k, v in (t.get('nodes') or {}).items():
                if L.PLAYER_LABEL.match(k):
                    bad.append(f'{s} {t["id"]}: a player label ({k})')
                if t['id'].startswith('key:') and k not in K.get(t['id'][4:], ()):
                    bad.append(f'{s} {t["id"]} {k}: not a node of that rank in the Key view')
                if L.node_bad(v, t.get('tau_joint')):
                    bad.append(f'{s} {t["id"]} {k}: [effect, variance, answers] with a variance within the level\'s spread')
            if bool(t.get('nodes')) != bool(t['on']):
                bad.append(f'{s} {t["id"]}: nodes are given for the levels switched on, and only for them')
            if t['on'] and (B.get('verdict') or B.get('tested_players', 0) < L.RULE['min_players']):
                bad.append(f'{s} {t["id"]}: on under the gate ({L.RULE["min_players"]} test players)')
        if set(fam) != set(FAMILIES):
            bad.append(f'{s}: its families are {sorted(fam)}, photofit.py tests {list(FAMILIES)}')
        if any(not t['id'].startswith('key:') for t in fam['groupings']):
            bad.append(f'{s}: a grouping that is not a rank of the Key view')
        if [t['id'] for t in fam['below']] != [n for n in BELOW if n not in on]:
            bad.append(f'{s}: the levels below the unit are not {[n for n in BELOW if n not in on]}')
        if (B.get('verdict') == L.CANNOT_TELL) != (B.get('tested_players', 0) < L.RULE['min_players']):
            bad.append(f'{s}: its verdict does not follow from its {B.get("tested_players")} test players')
        for name in FAMILIES:
            steps = B.get('selection', {}).get(name, [])
            if any(e[2] and len(e[2]) != B.get('tested_players') for st in steps for e in st.get('tested', [])):
                bad.append(f'{s} {name}: a recorded test does not hold one gain per test player ({B.get("tested_players")})')
            for b in L.check_selection(steps, fam[name]):
                bad.append(f'{s} {name} {b}')
    return bad + L.served_by('photo-part', repo)


def main(argv):
    if argv and argv[0] == '--check':
        bad = check(argv[1] if len(argv) > 1 else PARTS)
        for b in bad:
            print('photofit --check: ' + b)
        print('photofit --check: ' + ('%d problem(s)' % len(bad) if bad else 'ok'))
        return 1 if bad else 0
    if len(argv) < 3 or argv[0] != 'run':
        print('usage: photofit.py run <export.json> <report.json> [--subject <id>] [--out <parts.json>] [--budget <minutes>]'
              ' | photofit.py --check [<parts.json>]')
        return 2
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None  # noqa: E731
    src, out = argv[1], argv[2]
    if not L.outside_repo(src) or not L.outside_repo(out):
        print('the export and the report stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import slot

    slot.guard('tools/studies/ree395/photo-part/photofit.py')  # one heavy run at a time on the machine (rule W24)
    Q = L.q316()
    clock = Q.Clock(budget=float(opt('--budget') or Q.BUDGET_MIN))
    log = lambda s: print(s, flush=True)  # noqa: E731
    with open(src, encoding='utf-8') as f:
        X = json.load(f)
    served = L.read_params(L.PARAMS)
    subjects = [opt('--subject')] if opt('--subject') else sorted({r['s'] for r in X['rows']})
    report = {'rule': L.RULE, 'subjects': {}}
    for s in subjects:
        rows = [r for r in X['rows'] if r['s'] == s]
        on = [t['id'] for t in (served['subjects'].get(s) or {}).get('levels', []) if t['on']]
        t0 = time.time()
        try:
            report['subjects'][s] = run_subject(s, rows, on, clock, log)
        except Q.Deadline:
            log(f'{s}: stopped at the clock ({L.CANNOT_TELL})')
            report['subjects'][s] = {'verdict': L.CANNOT_TELL, 'cut': True}
            continue
        log(f'{s}: {len(rows)} answers, {time.time() - t0:.0f} s')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=1)
    if opt('--out'):
        path = opt('--out')
        old = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {'subjects': {}}
        P = {'v': FORMAT, 'levels_log': served.get('log'), 'rule': L.RULE, 'subjects': old.get('subjects', {})}
        for s, R in report['subjects'].items():
            if not R.get('cut'):
                P['subjects'][s] = block_of({'log': {'tab': 'Answers', 'first_row': X.get('first'), 'last_row': X.get('last')}, **R})
        P['subjects'] = dict(sorted(P['subjects'].items()))
        write(path, P)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
