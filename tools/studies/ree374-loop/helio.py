"""Heliofungia: pool by species (data.json) and every player's answers on it by species; the Again's photo vs the miss's.

python3 -I helio.py <coral.json> <data.json>
"""
import json, sys, collections

rows = json.load(open(sys.argv[1]))
data = json.load(open(sys.argv[2]))
ph = {}


def walk(x):
    if isinstance(x, dict):
        if isinstance(x.get('f'), str) and 'o' in x:
            ph[x['f']] = x
        for v in x.values():
            walk(v)
    elif isinstance(x, list):
        for v in x:
            walk(v)


walk(data)
hel = {f: p for f, p in ph.items() if f.startswith('heliofungia')}
obs = collections.defaultdict(set)
for f, p in hel.items():
    obs[p.get('t', '')].add(p['o'])
print('Heliofungia photos in data.json', len(hel), {k: len(v) for k, v in obs.items()})
for k, v in obs.items():
    if 'fralinae' in k:
        print('  fralinae observations', sorted(v))
        for f, p in hel.items():
            if p.get('t') == k:
                print('   ', f, p['o'], p.get('vg', ''), 'own' if p.get('own') else '')

H = [x for x in rows if x['shown'] == 'Heliofungia']
per = collections.defaultdict(lambda: collections.Counter())
for x in H:
    sp = 'fralinae' if any('fralinae' in s for s in x['sp']) else ('actiniformis' if any('actiniformis' in s for s in x['sp']) else 'other/unknown')
    per[x['p']][(sp, x['right'])] += 1
print('\nHeliofungia shown, per player: (species, right) counts')
fr_m, ac_m = [], []
for p, c in sorted(per.items(), key=lambda kv: int(kv[0][1:])):
    print(' ', p, dict(c))
    f = c[('fralinae', True)] + c[('fralinae', False)]
    a = c[('actiniformis', True)] + c[('actiniformis', False)]
    if f and a:
        fr_m.append(c[('fralinae', False)] / f)
        ac_m.append(c[('actiniformis', False)] / a)
print('players with both species: %d; fralinae miss share per player %s; actiniformis %s' % (
    len(fr_m), [round(x, 2) for x in fr_m], [round(x, 2) for x in ac_m]))
wrong = collections.Counter(x['ans'] for x in H if not x['right'] and any('fralinae' in s for s in x['sp']))
print('fralinae answered as', wrong.most_common())
wrong = collections.Counter(x['ans'] for x in H if not x['right'] and not any('fralinae' in s for s in x['sp']))
print('other Heliofungia answered as', wrong.most_common())
fob = collections.Counter()
for x in H:
    if any('fralinae' in s for s in x['sp']):
        for o in x['obs']:
            fob[(o, x['right'])] += 1
print('fralinae obs shown (obs, right): count', fob.most_common())

# Again: does it reuse the missed question's observation?
by = collections.defaultdict(list)
for x in rows:
    by[x['p']].append(x)
same = tot = 0
for L in by.values():
    for i, x in enumerate(L):
        if x['route'] != 'again':
            continue
        j = next((k for k in range(i - 1, max(-1, i - 6), -1) if not L[k]['right']), None)
        if j is None:
            continue
        tot += 1
        same += bool(set(L[j]['obs']) & set(x['obs']))
print('\nAgain rows with a miss in the 5 answers before: %d; sharing an observation with that miss: %d' % (tot, same))
