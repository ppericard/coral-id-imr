"""Pseudonymise the coral answers, sort each player's rows by answer id time, tag routes, map photos to observations.

python3 -I prep.py <answers_named.json> <data.json> <out.json> <target name>
Writes the coral rows with Name replaced by P-ids (P1 = the target player, given on the command line and never
written here; the others by first appearance). Prints no name.
"""
import json, sys, collections

src, dataf, outf, target = sys.argv[1:5]
a = json.load(open(src))
data = json.load(open(dataf))

# photo stem -> (observation url, species label)
pmap = {}


def walk(x):
    if isinstance(x, dict):
        if 'f' in x and isinstance(x.get('f'), str) and 'o' in x:
            pmap[x['f']] = (str(x.get('o')), x.get('t', ''))
        for v in x.values():
            walk(v)
    elif isinstance(x, list):
        for v in x:
            walk(v)


walk(data)

U = lambda s: s.split(':')[-1] if s else s
# Coral rows: the Subject column, or (older rows, Subject blank) a unit with no fish or sea slug prefix.
coral = [r for r in a if r['Subject'] == 'coral' or (r['Subject'] == '' and not r['Genus shown'].startswith(('f:', 'g:', 's')))]
ids = {}
ids[target] = 'P1'
n = 1
for r in coral:
    if r['Name'] not in ids:
        n += 1
        ids[r['Name']] = 'P%d' % n


def t36(i):
    try:
        return int(i[:8], 36)
    except Exception:
        return 0


def route(r):
    m = r['Mode']
    try:
        cx = json.loads(r['Context']) if r['Context'] else {}
    except Exception:
        cx = {}
    s = cx.get('s') or {}
    if s.get('r'):
        return s['r'], True
    if m.startswith('quiz-duel'):
        return 'duel', False
    parts = m.split('|')
    if 'x' in parts or 'u' in parts or 'h' in parts:
        return 'exam', False
    if 'd' in parts:
        return 'duel', False
    if 'c' in parts:
        return 'comeback', False
    if 's' in parts:
        return 'custom', False
    nch = len(r['Choices'].split()) if r['Choices'] else 0
    if nch == 2:
        return 'again', False  # inferred: a two-name question in the photo quiz that is not a duel
    return 'draw', False  # draw or open: not told apart before the selection record


out = []
for r in coral:
    ph = r['Photos'].split()
    out.append({
        'p': ids[r['Name']], 'time': r['Time'], 't36': t36(r['Id']), 'row': r['_row'],
        'shown': U(r['Genus shown']), 'ans': U(r['Answered']), 'right': r['Right'] == '1',
        'mode': r['Mode'], 'route': route(r)[0], 'route_logged': route(r)[1],
        'photos': ph, 'obs': sorted(set(pmap.get(p, ('?' + p, ''))[0] for p in ph)),
        # each photo's observation, in the order of photos (a photo not in data.json is its own observation)
        'pobs': [pmap.get(p, ('?' + p, ''))[0] for p in ph],
        'sp': sorted(set(pmap.get(p, ('', ''))[1] for p in ph)),
        'choices': [U(c) for c in r['Choices'].split()], 'exp': r['Expected'], 'scoring': r['Scoring'],
        'secs': r['Seconds'], 'offset': r['UTC offset'],
    })
out.sort(key=lambda x: (x['p'], x['t36'] or 0, x['row']))
json.dump(out, open(outf, 'w'))
print('coral rows', len(out), 'players', len(set(x['p'] for x in out)))
print('photos without observation', sum(1 for x in out for o in x['obs'] if o.startswith('?')))
print('routes', collections.Counter(x['route'] for x in out).most_common())
