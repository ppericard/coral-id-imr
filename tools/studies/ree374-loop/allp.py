"""All coral players: does a missed observation (photo, pair, unit) come back more than others? Players as the unit.

python3 -I allp.py <coral.json> [minAnswers]
Prints aggregates and per-pseudonym lines only.
"""
import json, sys, collections, statistics as st

rows = json.load(open(sys.argv[1]))
MIN = int(sys.argv[2]) if len(sys.argv) > 2 else 100
by = collections.defaultdict(list)
for x in rows:
    by[x['p']].append(x)
players = {p: L for p, L in by.items() if len(L) >= MIN}
print('players with >= %d coral answers: %d of %d; answers %d' % (MIN, len(players), len(by), sum(len(L) for L in players.values())))

# observed pool per unit: observations ever shown for it (any player) -- inferred proxy of the draw's pool
pool = collections.defaultdict(set)
for x in rows:
    for o in x['obs']:
        pool[x['shown']].add(o)


def bucket(h):
    if not h or not h[0]:
        return 0
    if not h[1]:
        return 1
    return 2 if h[1] == 1 else 3


H = 10  # the hold: RECENT questions
W = 50  # window for "comes back"
res = {}


class Mem:
    """The engine's memory: a history [shown, right] per photo (core/ability.js), and an observation's bucket the
    highest bucket of its photos', ties to the most shown (model.js colonyMem)."""

    def __init__(self):
        self.ph = {}
        self.of = collections.defaultdict(set)

    def add(self, x):
        for f, o in zip(x['photos'], x['pobs']):
            h = self.ph.setdefault(f, [0, 0])
            h[0] += 1
            h[1] += 1 if x['right'] else 0
            self.of[o].add(f)

    def get(self, o):
        best = None
        for f in self.of.get(o, ()):
            h = self.ph[f]
            if h[0] and (best is None or bucket(h) > bucket(best) or (bucket(h) == bucket(best) and h[0] > best[0])):
                best = h
        return best


for p, L in sorted(players.items(), key=lambda kv: int(kv[0][1:])):
    n = len(L)
    # 1. per-photo history and the draw's choice among a unit's observations, by the observation's bucket
    hist = Mem()
    last = {}
    risk = collections.Counter()
    pick = collections.Counter()
    # 2. comes back within W after an answer, by outcome / bucket after
    back = collections.Counter()
    tot = collections.Counter()
    gaps = collections.defaultdict(list)
    for i, x in enumerate(L):
        if x['route'] in ('draw', 'open') and len(x['obs']) >= 1:
            shown = set(x['obs'])
            for o in pool[x['shown']]:
                if o in last and i - last[o] <= H:
                    st_ = 'held'
                else:
                    st_ = 'b%d' % bucket(hist.get(o))
                risk[st_] += 1
                if o in shown:
                    pick[st_] += 1
        hist.add(x)
        for o in x['obs']:
            last[o] = i
    # returns: for each answer, next appearance of any of its observations
    nxt = {}
    nextpos = [None] * n
    for i in range(n - 1, -1, -1):
        x = L[i]
        js = [nxt[o] for o in x['obs'] if o in nxt]
        nextpos[i] = (min(js) if js else None)
        for o in x['obs']:
            nxt[o] = i
    hist2 = Mem()
    for i, x in enumerate(L):
        hist2.add(x)
        if i + W >= n:
            continue
        b = bucket(hist2.get(x['obs'][0])) if x['obs'] else 0
        key = 'miss' if not x['right'] else 'right'
        for k in (key, 'b%d' % b):
            tot[k] += 1
            j = nextpos[i]
            if j is not None and j - i <= W:
                back[k] += 1
                gaps[k].append(j - i)
    rate = {k: pick[k] / risk[k] if risk[k] else None for k in risk}
    res[p] = dict(n=n, rate=rate, risk=dict(risk), pick=dict(pick),
                  back={k: (back[k], tot[k]) for k in tot}, gaps={k: st.median(v) for k, v in gaps.items() if v})

print('\n1. The draw (routes draw/open): share of a unit\'s draws that pick a given observation, by its state for the player.')
print('   b0 unseen, b1 shown never right, b2 right once, b3 right twice+, held = shown in the last %d answers. Ratio to b0.' % H)
ratios = collections.defaultdict(list)
for p, r in res.items():
    R = r['rate']
    b0 = R.get('b0')
    line = []
    for k in ('b0', 'b1', 'b2', 'b3', 'held'):
        if R.get(k) is None:
            line.append('%s -' % k)
            continue
        line.append('%s %.3f (%d/%d)' % (k, R[k], r['pick'].get(k, 0), r['risk'][k]))
        if b0 and k != 'b0' and r['pick'].get('b1' if k == 'b1' else k, 0) + 0 >= 0 and r['risk'][k] >= 30:
            ratios[k].append(R[k] / b0)
    print(' ', p, r['n'], '; '.join(line))
for k, v in ratios.items():
    v = sorted(v)
    print('  ratio %s/b0 over %d players: median %.2f, range %.2f-%.2f, players above 1: %d' % (
        k, len(v), st.median(v), v[0], v[-1], sum(1 for x in v if x > 1)))

print('\n2. An answered observation comes back within %d answers (any route), by outcome and bucket after the answer.' % W)
agg = collections.defaultdict(list)
for p, r in res.items():
    parts = []
    for k in ('right', 'miss', 'b1', 'b2', 'b3'):
        if k in r['back'] and r['back'][k][1]:
            b, t = r['back'][k]
            parts.append('%s %d/%d=%.0f%% med gap %s' % (k, b, t, 100 * b / t, r['gaps'].get(k, '-')))
            if t >= 5:
                agg[k].append(b / t)
    print(' ', p, '; '.join(parts))
for k, v in agg.items():
    print('  %s: median over %d players %.0f%%' % (k, len(v), 100 * st.median(v)))
paired = [(r['back']['miss'][0] / r['back']['miss'][1], r['back']['right'][0] / r['back']['right'][1])
          for r in res.values() if r['back'].get('miss', (0, 0))[1] >= 5 and r['back'].get('right', (0, 0))[1] >= 5]
print('  players where a missed observation comes back more often than a right one: %d of %d' % (
    sum(1 for m, rr in paired if m > rr), len(paired)))

print('\n3. Unit and pair after a miss (all routes).')
U = collections.defaultdict(list)
for p, L in players.items():
    n = len(L)
    gm, gr, pr_back, pr_tot, pr_routes, pr_right = [], [], 0, 0, collections.Counter(), 0
    for i, x in enumerate(L):
        j = next((k for k in range(i + 1, min(n, i + 51)) if L[k]['shown'] == x['shown']), None)
        if i + 50 < n:
            (gr if x['right'] else gm).append(j - i if j else 51)
        if not x['right'] and x['ans'] and i + 10 < n:
            pr = {x['shown'], x['ans']}
            pr_tot += 1
            k = next((k for k in range(i + 1, i + 11) if L[k]['shown'] in pr and pr <= set([L[k]['shown']] + L[k]['choices'])), None)
            if k:
                pr_back += 1
                pr_routes[L[k]['route']] += 1
                pr_right += L[k]['right']
    if gm and gr:
        U['gm'].append(st.median(gm)); U['gr'].append(st.median(gr))
    if pr_tot:
        U['pr'].append(pr_back / pr_tot)
        U['prr'].append(pr_right / pr_back if pr_back else None)
        U['routes'].append(pr_routes)
    print(' ', p, 'unit back after miss median gap %s, after right %s; pair back within 10: %d/%d %s right %d' % (
        st.median(gm) if gm else '-', st.median(gr) if gr else '-', pr_back, pr_tot, dict(pr_routes), pr_right))
print('  median over players: unit gap after miss %.1f vs after right %.1f; pair back within 10: %.0f%%' % (
    st.median(U['gm']), st.median(U['gr']), 100 * st.median(U['pr'])))
rt = collections.Counter()
for c in U['routes']:
    rt.update(c)
print('  routes of pair returns (pooled count, descriptive):', rt.most_common())
