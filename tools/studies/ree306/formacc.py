#!/usr/bin/env python3
"""REE-306: how accurate are the judging pass's growth-form guesses, per form? Read-only.

Reads only committed files (curation.json, forms.json, data/suggest.json, data.json) and their git history. It writes
nothing, judges nothing, and never touches the sheet. No player or staff name is in any input.

Three parts, in this order:
  1. The reference inventory: which growth forms in the repository are Pierre's own (not the pass's, not an accepted
     proposal), by reading curation.json "gf" against the auto-sort's log "auto" and the history of the file.
  2. The guess against Pierre's own forms: guess x reference, per form, with exact (Clopper-Pearson) 95% intervals.
  3. The guess against itself: the same photos judged by two runs of the judging pass (data/suggest.json at the first
     import, 2026-11-01, and at the calibrated import, 2026-11-03), per form of the current guess. This is a
     reproducibility measure, not an accuracy: it says nothing about a bias the two runs share.

    python3 tools/studies/ree306/formacc.py            # the tables, as Markdown
    python3 tools/studies/ree306/formacc.py --json     # the same figures as JSON
"""
import json
import math
import os
import re
import subprocess
import sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))
import cliargs  # noqa: E402  strict arguments (REE-385)

USAGE = 'usage: python3 tools/studies/ree306/formacc.py [--json]'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FORMS = 'BETUMSF'
NAMES = {'B': 'Branching', 'E': 'Encrusting', 'T': 'Tabulate', 'U': 'Mushroom', 'M': 'Massive', 'S': 'Submassive',
         'F': 'Foliose/Plating', 'x': 'Form not visible'}
ORDER = list(FORMS) + ['x']
# The two imports of the candidate pass that judged the same photos (git log of suggest.json, commit subjects):
FIRST_RUN = '7f2a9d29'  # 2026-11-01 "candidate pass imported (1803 photos judged)"
SECOND_RUN = 'b3302efe'  # 2026-11-03 "the calibrated pass imported (1622 judged ...)"


def git(*args):
    return subprocess.check_output(['git', '-C', ROOT, *args], stderr=subprocess.DEVNULL).decode()


def load(path):
    with open(os.path.join(ROOT, path)) as fh:
        return json.load(fh)


def at(rev, path):
    return json.loads(git('show', f'{rev}:{path}'))


def letter(v):
    """A form as curation.json "gf" and forms.json write it, without the polyps flag: 'Mp' -> 'M', 'xn' -> 'x'."""
    return re.sub('[pn]', '', v or '')


def _log_choose(n, k):
    return math.lgamma(n + 1) - math.lgamma(k + 1) - math.lgamma(n - k + 1)


def _binom_sf(k, n, p):
    """P(X >= k) for X ~ Binomial(n, p)."""
    if k <= 0:
        return 1.0
    if p <= 0:
        return 0.0
    if p >= 1:
        return 1.0
    lp, lq = math.log(p), math.log1p(-p)
    return min(1.0, sum(math.exp(_log_choose(n, i) + i * lp + (n - i) * lq) for i in range(k, n + 1)))


def cp(k, n, alpha=0.05):
    """Exact (Clopper-Pearson) two-sided interval for k successes in n trials, by bisection."""
    if n == 0:
        return (None, None)
    lo = 0.0
    if k > 0:
        a, b = 0.0, 1.0
        for _ in range(60):
            m = (a + b) / 2
            if _binom_sf(k, n, m) < alpha / 2:
                a = m
            else:
                b = m
        lo = (a + b) / 2
    hi = 1.0
    if k < n:
        a, b = 0.0, 1.0
        for _ in range(60):
            m = (a + b) / 2
            if _binom_sf(k + 1, n, m) > 1 - alpha / 2:
                b = m
            else:
                a = m
        hi = (a + b) / 2
    return (lo, hi)


def pct(k, n):
    if not n:
        return 'n/a'
    lo, hi = cp(k, n)
    return f'{100 * k / n:.0f}% ({100 * lo:.0f}-{100 * hi:.0f})'


# ---------------------------------------------------------------- 1. the reference inventory
AUTO_RE = re.compile(r'^([?-]?)([arx])(?:([wmc])([1-3.])([A-Za-z.]+)(#?))?(?:@([0-9a-z]+))?$')


def auto_index(cur):
    """{photo: {check, undone, kind, form, answered}} from the auto-sort's log, the latest day winning (autosort.js autoIdx)."""
    idx = {}
    for day in sorted(cur.get('auto', {})):
        for p, code in cur['auto'][day].items():
            m = AUTO_RE.match(code)
            if m:
                idx[p] = {'check': m[1] == '?', 'undone': m[1] == '-', 'kind': m[2], 'form': m[5] if m[5] and m[5] != '.' else None,
                          'answered': m[7] is not None}
    return idx


def curation_history():
    """First commit, and every later change, of each curation.json "gf" entry (the file Pierre publishes from the admin)."""
    revs = [ln.split(' ', 1) for ln in git('log', '--format=%H %ad', '--date=short', '--reverse', '--', 'curation.json').strip().split('\n')]
    first, changed, prev = {}, set(), {}
    for h, d in revs:
        try:
            gf = at(h, 'curation.json').get('gf', {})
        except (subprocess.CalledProcessError, ValueError):
            continue
        for p, v in gf.items():
            first.setdefault(p, (h, d, v))
            if p in prev and prev[p] != v:
                changed.add(p)
        prev = gf
    return first, changed, len(revs)


def inventory(cur, forms, sug):
    gf = cur.get('gf', {})
    idx = auto_index(cur)
    first, changed, ncommits = curation_history()
    auto_written, hand = [], []
    for p, v in gf.items():
        a = idx.get(p)
        # A form in "gf" that the auto-sort's applied add logged with the same letter is the pass's own value (the auto-sort
        # writes gf for the photos it adds, autosort.js autoRun); one with no auto log is a click of Pierre's.
        if a and a['kind'] == 'a' and not a['check'] and not a['undone'] and a['form'] and letter(a['form']) == letter(v):
            auto_written.append(p)
        else:
            hand.append(p)
    checks = [p for p, a in idx.items() if a['check']]
    # The admin's agreement line (admin.js formAgree) read from the same files: his form against the dashed guess, which is the
    # candidate pass's fm when the photo has one, else forms.json gf (admin.js sugCands).
    both = ok = off_auto = off_hand = 0
    for p, v in gf.items():
        g = letter((sug.get(p) or {}).get('fm')) or letter(forms['gf'].get(p))
        if letter(v) and g:
            both += 1
            ok += letter(v) == g
            if letter(v) != g:
                off_auto += p in auto_written
                off_hand += p not in auto_written
    # IMR lecture photos from the form slides (slides 3-10): none is in data.json.
    slides = []

    def walk(o):
        if isinstance(o, dict):
            if 'f' in o and isinstance(o.get('slide'), int):
                slides.append(o['slide'])
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(load('data.json'))
    return {
        'gf_entries': len(gf),
        'auto_written': len(auto_written),
        'hand': sorted(hand),
        'hand_first': {p: first[p] for p in hand},
        'entries_ever_changed': len(changed),
        'curation_commits': ncommits,
        'checks_logged': len(checks),
        'checks_answered': sum(idx[p]['answered'] for p in checks),
        'admin_line': {'both': both, 'ok': ok, 'off_auto_written': off_auto, 'off_hand': off_hand},
        'imr_form_slide_photos': sum(1 for s in slides if s <= 10),
        'imr_photos_with_slide': len(slides),
    }


# ---------------------------------------------------------------- 2. the guess against Pierre's own forms
def confusion(pairs):
    """pairs: [(guess, reference)] -> {guess: {reference: n}}."""
    M = defaultdict(Counter)
    for g, r in pairs:
        M[g][r] += 1
    return M


def per_form_vs_reference(pairs):
    """For each form: precision (the guess says F, the reference agrees) and recall (the reference says F, the guess agrees)."""
    rows = []
    for f in ORDER:
        gn = sum(1 for g, r in pairs if g == f)
        gk = sum(1 for g, r in pairs if g == f and r == f)
        rn = sum(1 for g, r in pairs if r == f)
        rk = sum(1 for g, r in pairs if r == f and g == f)
        if gn or rn:
            rows.append({'form': f, 'guessed': gn, 'guessed_right': gk, 'reference': rn, 'reference_found': rk})
    return rows


def vs_pierre(inv, forms, sug):
    out = []
    for p in inv['hand']:
        h, d, v = inv['hand_first'][p]
        try:
            seen = letter(at(h, 'forms.json')['gf'].get(p))  # the dashed guess in the file Pierre had when he set it
        except (subprocess.CalledProcessError, ValueError, KeyError):
            seen = ''
        now = letter((sug.get(p) or {}).get('fm')) or letter(forms['gf'].get(p))
        out.append({'photo': p, 'date': d, 'pierre': letter(v), 'guess_then': seen, 'guess_now': now})
    return out


# ---------------------------------------------------------------- 3. the guess against itself (two runs of the pass)
def run_pairs():
    r1 = at(FIRST_RUN, 'suggest.json')['cand']
    r2 = at(SECOND_RUN, 'suggest.json')['cand']
    out = []
    for p, v2 in r2.items():
        v1 = r1.get(p)
        if v1 and v1.get('fm') and v2.get('fm'):
            out.append({'photo': p, 'run1': letter(v1['fm']), 'run2': letter(v2['fm']), 'unsure2': 'form' in (v2.get('u') or []),
                        'unsure1': 'form' in (v1.get('u') or []), 'view2': v2.get('v')})
    return out, len(r1), len(r2)


def kappa(pairs):
    n = len(pairs)
    po = sum(a == b for a, b in pairs) / n
    ca, cb = Counter(a for a, b in pairs), Counter(b for a, b in pairs)
    pe = sum(ca[f] * cb[f] for f in set(ca) | set(cb)) / (n * n)
    return (po - pe) / (1 - pe)


def stability(P):
    pairs = [(r['run1'], r['run2']) for r in P]
    rows = []
    for f in ORDER:
        S = [r for r in P if r['run2'] == f]
        if not S:
            continue
        k = sum(r['run1'] == f for r in S)
        rows.append({'form': f, 'n': len(S), 'same': k, 'M1': dict(Counter(r['run1'] for r in S if r['run1'] != f))})
    return rows, pairs


def split(P, key, label):
    rows = []
    for val in (True, False):
        S = [r for r in P if r[key] == val]
        rows.append({label: val, 'n': len(S), 'same': sum(r['run1'] == r['run2'] for r in S)})
    return rows


# ---------------------------------------------------------------- 4. what a reference sample would take
def half_width_n(acc, half, alpha=0.05):
    """The smallest n whose exact interval at the expected accuracy `acc` has a half-width of at most `half`."""
    for n in range(5, 1000):
        lo, hi = cp(round(acc * n), n, alpha)
        if (hi - lo) / 2 <= half:
            return n
    return None


def population(cur, forms, sug):
    """The guesses in force by form (the candidate pass's fm, else forms.json gf), and the Checks still waiting."""
    guess = {}
    for p, v in forms['gf'].items():
        guess[p] = letter(v)
    for p, v in sug.items():
        if v.get('fm'):
            guess[p] = letter(v['fm'])
    pop = Counter(g for g in guess.values() if g)
    idx = auto_index(cur)
    waiting = Counter(a['form'] and letter(a['form']) for p, a in idx.items() if a['check'] and a['kind'] == 'a' and not a['answered']
                      and p not in cur.get('gf', {}))
    return pop, waiting


def main():
    _, given, _ = cliargs.parse(sys.argv[1:], USAGE, flags=('--json',))
    cur, forms = load('curation.json'), load('forms.json')
    sug = load('data/suggest.json')['cand']
    inv = inventory(cur, forms, sug)
    ref = vs_pierre(inv, forms, sug)
    P, n1, n2 = run_pairs()
    st, pairs = stability(P)
    both = [r for r in P if r['run1'] != 'x' and r['run2'] != 'x']
    # Of the photos the two runs disagree on: which run's form the auto-sort wrote into curation.json "gf" (the game reads it).
    gfv = cur.get('gf', {})
    dis = [r for r in P if r['run1'] != r['run2']]
    applied = {'run1': sum(letter(gfv.get(r['photo'])) == r['run1'] for r in dis if gfv.get(r['photo'])),
               'run2': sum(letter(gfv.get(r['photo'])) == r['run2'] for r in dis if gfv.get(r['photo'])),
               'not_applied': sum(1 for r in dis if not gfv.get(r['photo']))}
    res = {
        'inventory': {k: v for k, v in inv.items() if k != 'hand_first'},
        'pierre_reference': ref,
        'runs': {'run1_photos': n1, 'run2_photos': n2, 'photos_in_both_with_form': len(P),
                 'same': sum(a == b for a, b in pairs), 'kappa': kappa(pairs), 'per_form': st,
                 'unsure_split': split(P, 'unsure2', 'unsure_in_run2'), 'disagreements_applied_to_gf': applied,
                 'both_not_x': {'n': len(both), 'same': sum(r['run1'] == r['run2'] for r in both)}},
    }
    pop, waiting = population(cur, forms, sug)
    res['sample'] = {'guesses_in_force': dict(pop), 'checks_waiting': dict(waiting),
                     'n_for_half_width_10': half_width_n(0.8, 0.10), 'n_for_half_width_15': half_width_n(0.8, 0.15)}
    if '--json' in given:
        print(json.dumps(res, indent=1, sort_keys=True))
        return

    print('## 1. The reference inventory\n')
    print(f"- curation.json `gf` entries (what the admin counts as Pierre's forms): {inv['gf_entries']}")
    print(f"- written by the auto-sort with the pass's own form (same letter as its log code): {inv['auto_written']}")
    print(f"- with no auto-sort log: {len(inv['hand'])} (Pierre's own clicks)")
    print(f"- entries whose value ever changed over {inv['curation_commits']} commits of curation.json: {inv['entries_ever_changed']}")
    print(f"- Checks logged (blind retests of a sure add): {inv['checks_logged']}, answered: {inv['checks_answered']}")
    a = inv['admin_line']
    print(f"- the admin's line read from the files: {a['ok']} of {a['both']} agree = {100 * a['ok'] / a['both']:.1f}%; "
          f"its {a['both'] - a['ok']} disagreements: {a['off_auto_written']} on forms the auto-sort wrote, {a['off_hand']} on Pierre's own")
    print(f"- IMR lecture photos from the form slides (slides 3-10) in data.json: {inv['imr_form_slide_photos']} "
          f"(of {inv['imr_photos_with_slide']} lecture photos with a slide)\n")

    print('## 2. The guess against Pierre\'s own forms\n')
    print('| photo | set on | Pierre | guess he saw | guess now |\n|---|---|---|---|---|')
    for r in sorted(ref, key=lambda r: (r['date'], r['photo'])):
        print(f"| {r['photo']} | {r['date']} | {r['pierre']} | {r['guess_then'] or '-'} | {r['guess_now'] or '-'} |")
    shown = None
    for label, key in (('the guess he saw', 'guess_then'), ('the guess now', 'guess_now')):
        pr = [(r[key], r['pierre']) for r in ref if r[key]]
        if pr == shown:
            print(f'\n{label}: the same pairs as the guess he saw (no guess changed since)')
            continue
        shown = pr
        print(f"\n{label}:{sum(g == r for g, r in pr)} of {len(pr)} agree = {pct(sum(g == r for g, r in pr), len(pr))}")
        nx = [(g, r) for g, r in pr if g != 'x' and r != 'x']
        print(f"leaving out any photo where either side says x: {sum(g == r for g, r in nx)} of {len(nx)} = "
              f"{pct(sum(g == r for g, r in nx), len(nx))}\n")
        print('| form | guess says it | and Pierre agrees (95% interval) | Pierre says it | and the guess agrees (95% interval) |\n|---|---|---|---|---|')
        for row in per_form_vs_reference(pr):
            print(f"| {row['form']} {NAMES[row['form']]} | {row['guessed']} | {pct(row['guessed_right'], row['guessed'])} | "
                  f"{row['reference']} | {pct(row['reference_found'], row['reference'])} |")
        M = confusion(pr)
        print('\nconfusion (rows = guess, columns = Pierre): ' + '; '.join(
            f"{g}->" + ','.join(f'{r}:{n}' for r, n in sorted(M[g].items())) for g in ORDER if g in M))

    R = res['runs']
    print('\n## 3. The guess against itself: two runs of the pass on the same photos\n')
    print(f"- run 1 (2026-11-01): {n1} photos; run 2 (2026-11-03): {n2} photos; both gave a form: {len(P)}")
    print(f"- the same form in both: {R['same']} of {len(P)} = {pct(R['same'], len(P))}; Cohen's kappa {R['kappa']:.2f}")
    print(f"- leaving out the photos either run called x: {R['both_not_x']['same']} of {R['both_not_x']['n']} = "
          f"{pct(R['both_not_x']['same'], R['both_not_x']['n'])}\n")
    ap = R['disagreements_applied_to_gf']
    print(f"- of the {len(dis)} photos the runs disagree on, the form curation.json `gf` holds is run 1's for {ap['run1']}, "
          f"run 2's for {ap['run2']}, and none is written yet for {ap['not_applied']}\n")
    # Where the two runs differ at least one is wrong, so the mean of their two accuracies on a set of photos is at most
    # 1 - (share that differ) / 2 = (1 + share that agree) / 2: a ceiling, before sampling error, and only if one true form exists.
    print('| form of run 2 (the latest import) | photos | run 1 gave the same (95% interval) | ceiling on the two runs\' mean accuracy | run 1 gave instead |\n|---|---|---|---|---|')
    for r in st:
        inst = ', '.join(f'{f} {n}' for f, n in sorted(r['M1'].items(), key=lambda x: -x[1]))
        print(f"| {r['form']} {NAMES[r['form']]} | {r['n']} | {pct(r['same'], r['n'])} | {100 * (1 + r['same'] / r['n']) / 2:.0f}% | {inst or '-'} |")
    print(f"| all | {len(P)} | {pct(R['same'], len(P))} | {100 * (1 + R['same'] / len(P)) / 2:.0f}% | |")
    print('\n| run 2 flagged the form unsure | photos | the same in both (95% interval) |\n|---|---|---|')
    for r in R['unsure_split']:
        print(f"| {'yes' if r['unsure_in_run2'] else 'no'} | {r['n']} | {pct(r['same'], r['n'])} |")
    print('\nconfusion, run 1 (rows) x run 2 (columns):\n')
    M = confusion(pairs)
    cols = [f for f in ORDER if any(M[g][f] for g in M)]
    print('| run 1 \\ run 2 | ' + ' | '.join(cols) + ' |\n|---|' + '---|' * len(cols))
    for g in ORDER:
        if g in M:
            print(f'| {g} | ' + ' | '.join(str(M[g][c] or '') for c in cols) + ' |')

    # Where the disagreements sit: by genus (the candidate ids start with the genus), and the biggest genus x change cells.
    tot, off, cell = Counter(), Counter(), Counter()
    for r in P:
        g = r['photo'].split('-')[0]
        tot[g] += 1
        if r['run1'] != r['run2']:
            off[g] += 1
            cell[(g, r['run1'], r['run2'])] += 1
    print('\n| genus | photos in both runs | the runs differ |\n|---|---|---|')
    for g, n in off.most_common(10):
        print(f'| {g} | {tot[g]} | {n} |')
    print('\nthe largest single changes (genus, run 1 -> run 2): ' + '; '.join(
        f'{g} {a}->{b} {n}' for (g, a, b), n in cell.most_common(10)))

    S = res['sample']
    print('\n## 4. What a reference sample would take\n')
    print(f"- photos per form of the guess in force: {sum(pop.values())} photos with a guess")
    print('- Checks still waiting for Pierre (a sure add the auto-sort held back, blind, not answered, no form of his yet), by the pass\'s form: '
          f"{sum(waiting.values())}")
    print(f"- photos needed per form for a 95% exact interval of at most +-10 points at an expected 80% accuracy: {S['n_for_half_width_10']}; "
          f"at most +-15 points: {S['n_for_half_width_15']}\n")
    print('| form | photos with this guess | Checks waiting |\n|---|---|---|')
    for f in ORDER:
        print(f'| {f} {NAMES[f]} | {pop.get(f, 0)} | {waiting.get(f, 0)} |')


if __name__ == '__main__':
    main()
