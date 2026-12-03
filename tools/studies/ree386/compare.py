#!/usr/bin/env python3
"""REE-386 calibration batch: the blind ease 1-5 against Pierre's quality 1-3, read only after the judging.

Inputs: the judging file (judging/coral-ease-calibration.json, codes as typed) and the key (sample.js --key: the same
photos with his quality, curation.json quality). The ease is the code's after the rubric's caps (tools/fish_judge.py
cap, subject "coral"). Prints, in Markdown: the confusion table (ease x quality), Spearman's rho with a 95% bootstrap
interval (BOOT resamples, seeded), the same per view and for the Fungiidae, the clarity tag against his quality, and
the photos where the two disagree most.

  python3 -I tools/studies/ree386/compare.py judging/coral-ease-calibration.json KEY.json
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from fish_judge import cap  # noqa: E402  (the rubric's caps, one function for every subject)

BOOT = 4000
SEED = 20261203
VIEWS = (('wide', 'Colony'), ('medium', 'Close-up'), ('macro', 'Corallites'))


def ranks(x):
    """Average ranks (ties share the mean rank)."""
    order = sorted(range(len(x)), key=lambda i: x[i])
    r = [0.0] * len(x)
    i = 0
    while i < len(x):
        j = i
        while j + 1 < len(x) and x[order[j + 1]] == x[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


def pearson(a, b):
    n = len(a)
    ma, mb = sum(a) / n, sum(b) / n
    sa = sum((x - ma) ** 2 for x in a) ** 0.5
    sb = sum((y - mb) ** 2 for y in b) ** 0.5
    if not sa or not sb:
        return float('nan')
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (sa * sb)


def spearman(a, b):
    return pearson(ranks(a), ranks(b))


def boot_ci(a, b, rnd):
    n, out = len(a), []
    for _ in range(BOOT):
        idx = [rnd.randrange(n) for _ in range(n)]
        r = spearman([a[i] for i in idx], [b[i] for i in idx])
        if r == r:
            out.append(r)
    out.sort()
    return out[int(0.025 * len(out))], out[int(0.975 * len(out)) - 1]


def table(rows, title):
    q_levels = (1, 2, 3)
    lines = [f'**{title}** (n = {len(rows)}; rows: the judged ease, columns: his quality)', '',
             '| Ease \\ Quality | 1 Poor | 2 Fair | 3 Good | All |', '| --- | ---: | ---: | ---: | ---: |']
    for e in (5, 4, 3, 2, 1):
        c = [sum(1 for r in rows if r['e'] == e and r['q'] == q) for q in q_levels]
        lines.append(f'| {e} | ' + ' | '.join(str(x) for x in c) + f' | {sum(c)} |')
    tot = [sum(1 for r in rows if r['q'] == q) for q in q_levels]
    lines.append('| All | ' + ' | '.join(str(x) for x in tot) + f' | {len(rows)} |')
    mean = ['%.2f' % (sum(r['e'] for r in rows if r['q'] == q) / t) if t else '-' for q, t in zip(q_levels, tot)]
    lines.append('| Mean ease | ' + ' | '.join(mean) + ' | |')
    return '\n'.join(lines)


def rho_line(rows, rnd, label):
    if len(rows) < 5 or len({r['q'] for r in rows}) < 2:
        return f'- {label}: n = {len(rows)}, too few or a single quality level: no correlation.'
    a, b = [r['e'] for r in rows], [r['q'] for r in rows]
    lo, hi = boot_ci(a, b, rnd)
    return f'- {label}: n = {len(rows)}, Spearman rho = {spearman(a, b):.2f} (95% bootstrap interval {lo:.2f} to {hi:.2f})'


def main(jf, kf):
    J = json.load(open(jf, encoding='utf-8'))['photos']
    K = json.load(open(kf, encoding='utf-8'))['photos']
    rows = []
    for p in K:
        j = J[p['f']]
        e, _ = cap(j['code'], False, subject='coral')
        rows.append({**p, 'code': j['code'], 'e': e, 'typed': int(j['code'][-1]), 'note': j.get('note', ''),
                     'unsure': bool(j.get('unsure'))})
    rnd = random.Random(SEED)
    capped = [r for r in rows if r['e'] != r['typed']]
    print(f'# {len(rows)} photos; {len(capped)} ease changed by the caps; {sum(r["unsure"] for r in rows)} unsure\n')
    print(table(rows, 'All views'))
    print()
    print(rho_line(rows, rnd, 'All'))
    for v, name in VIEWS:
        print(rho_line([r for r in rows if r['view'] == v], rnd, name))
    fung = [r for r in rows if r['fam'] == 'Fungiidae']
    print(rho_line(fung, rnd, 'Fungiidae'))
    print(rho_line([r for r in rows if r['fam'] != 'Fungiidae'], rnd, 'Not Fungiidae'))
    print()
    for v, name in VIEWS:
        print(table([r for r in rows if r['view'] == v], name))
        print()
    print(table(fung, 'Fungiidae'))
    print()
    # The clarity tag (position 5) is the rubric's fine-detail read, as quality Good's tests 1 and 2.
    print('**Clarity tag against his quality** (rows: s sharp, m soft, b blurred)\n')
    print('| Clarity \\ Quality | 1 | 2 | 3 |\n| --- | ---: | ---: | ---: |')
    for c in 'smb':
        print(f'| {c} | ' + ' | '.join(str(sum(1 for r in rows if r['code'][4] == c and r['q'] == q)) for q in (1, 2, 3)) + ' |')
    print()
    # Agreement read as bands: quality 3 with ease 5, quality 2 with ease 3-4, quality 1 with ease 1-2.
    band = {1: (1, 2), 2: (3, 4), 3: (5, 5)}
    gap = lambda r: max(band[r['q']][0] - r['e'], r['e'] - band[r['q']][1], 0)  # noqa: E731
    inb = sum(1 for r in rows if gap(r) == 0)
    print(f'In band (q3 = 5, q2 = 3-4, q1 = 1-2): {inb} of {len(rows)} ({100 * inb / len(rows):.0f}%); '
          f'one level out: {sum(1 for r in rows if gap(r) == 1)}; two or more: {sum(1 for r in rows if gap(r) >= 2)}\n')
    # The largest disagreements: the distance on a common 0-1 scale, then the band gap.
    d = lambda r: abs((r['e'] - 1) / 4 - (r['q'] - 1) / 2)  # noqa: E731
    print('**Largest disagreements**\n')
    print('| # | Photo | Genus | View | Quality | Code | Ease | Note |\n| ---: | --- | --- | --- | ---: | --- | ---: | --- |')
    for r in sorted(rows, key=lambda r: (-gap(r), -d(r), r['n']))[:16]:
        print(f"| {r['n']} | {r['f']} | {r['genus']} | {r['view']} | {r['q']} | `{r['code']}` | {r['e']} | {r['note']} |")


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
