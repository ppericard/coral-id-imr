"""P1's coral session of 2026-12-04: sequence, returns after a miss by photo, observation and pair.

python3 -I session.py <coral.json>   (prep.py's output; prints a pseudonymous sequence: keep the output private)
"""
import json, sys, collections

rows = [x for x in json.load(open(sys.argv[1])) if x['p'] == 'P1']
print('P1 coral rows total', len(rows), 'dates', collections.Counter(x['time'][:10] for x in rows))
s = [x for x in rows if x['time'].startswith('2026-12-04')]
print('session', len(s), s[0]['time'], s[-1]['time'], 'right %.0f%%' % (100 * sum(x['right'] for x in s) / len(s)))
print('routes', collections.Counter(x['route'] for x in s).most_common(), 'logged', sum(x['route_logged'] for x in s))
print('modes by route', collections.Counter((x['route'], x['mode'], x['route_logged']) for x in s).most_common())
print('units asked', len(set(x['shown'] for x in s)))

# compact sequence
print('\nSEQ i time route shown->ans ok obs')
for i, x in enumerate(s):
    print(i + 1, x['time'][11:], x['route'], x['shown'], '->', x['ans'] or '-', 'OK' if x['right'] else 'MISS',
          ','.join(o.split('/')[-1] for o in x['obs']), '/'.join(sp for sp in x['sp'] if sp), x['exp'])


def returns(key):
    """For each item (by key fn), each miss and what happened at its next appearance."""
    last_miss = {}
    ev = []
    for i, x in enumerate(s):
        for k in key(x):
            if k in last_miss:
                j = last_miss.pop(k)
                ev.append((k, j + 1, i + 1, i - j, x['route'], x['right']))
            if not x['right']:
                last_miss[k] = i
    return ev, last_miss


for name, key in [('photo', lambda x: x['photos']), ('observation', lambda x: x['obs']),
                  ('unit', lambda x: [x['shown']])]:
    ev, open_ = returns(key)
    gaps = sorted(e[3] for e in ev)
    print('\n%s: misses that came back %d (never came back %d); gap median %s, min %s; routes %s; right at return %d/%d' % (
        name, len(ev), len(open_), gaps[len(gaps) // 2] if gaps else '-', gaps[0] if gaps else '-',
        collections.Counter(e[4] for e in ev).most_common(), sum(e[5] for e in ev), len(ev)))
    c = collections.Counter(k for x in s for k in key(x))
    miss = collections.Counter(k for x in s if not x['right'] for k in key(x))
    top = [(k.split('/')[-1], c[k], miss[k]) for k, _ in c.most_common(12)]
    print('  most asked (item, times, misses):', top)
    if name != 'unit':
        for e in ev:
            print('  return:', e[0].split('/')[-1], 'missed at', e[1], 'back at', e[2], 'gap', e[3], e[4], 'right' if e[5] else 'MISS')

# pairs: a mix-up A->B; it comes back when a later question shows A or B with the other among the choices
print('\npairs')
mix = collections.Counter()
pairev = []
pending = {}
for i, x in enumerate(s):
    names = set([x['shown']] + x['choices'])
    for pr, j in list(pending.items()):
        a, b = pr
        if (x['shown'] in pr) and (names >= set(pr)):
            pairev.append((pr, j + 1, i + 1, i - j, x['route'], x['right'], x['shown'], x['ans']))
            del pending[pr]
    if not x['right'] and x['ans']:
        pr = tuple(sorted([x['shown'], x['ans']]))
        mix[pr] += 1
        pending[pr] = i
print('mix-ups', mix.most_common(10))
gaps = sorted(e[3] for e in pairev)
print('pair returns', len(pairev), 'gap median', gaps[len(gaps) // 2] if gaps else '-',
      collections.Counter(e[4] for e in pairev).most_common(), 'right', sum(e[5] for e in pairev))
for e in pairev:
    if 'Heliofungia' in e[0] or 'Lithophyllon' in e[0]:
        print('  ', e)
