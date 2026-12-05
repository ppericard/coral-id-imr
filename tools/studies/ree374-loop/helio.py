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
# Each Again is matched to the mix-up that queued its pair (quiz.js rematchAdd: one entry per pair, the first mix-up
# kept while it waits, several pairs waiting at once): the pending queue is rebuilt from the log, keyed by the pair, with
# the observations of every mix-up on that pair while it waited. An Again whose two names match no waiting pair is
# left out (ambiguous), never compared with an unrelated miss.
same = tot = unmatched = 0
for L in by.values():
    pending = {}
    for x in L:
        if x['route'] == 'again':
            k = frozenset(x['choices'])
            if len(k) == 2 and k in pending:
                tot += 1
                same += bool(pending.pop(k) & set(x['obs']))
            else:
                unmatched += 1
        if not x['right'] and x['ans'] and x['ans'] != x['shown']:
            pending.setdefault(frozenset((x['shown'], x['ans'])), set()).update(x['obs'])
print('\nAgain rows matched to the mix-up that queued their pair: %d (unmatched, left out: %d); '
      'sharing an observation with a mix-up of that pair: %d' % (tot, unmatched, same))
