# Checks and imports the judging agent's results (judging/out/<Genus>.json, format: judging/schema.json, rules:
# judging/BRIEF.md) as SUGGESTIONS. The admin's choices (curation.json) are never read for writing, never changed.
#   python3 tools/judging_import.py --check [Genus ...]   check only, write nothing (exit 1 on any error)
#   python3 tools/judging_import.py [--by astra] [Genus ...]   check, then import every genus that passes
# Import writes:
#   data/suggest.json   quality ratings (kept so tools/photo_quality.py re-runs keep them); per photo: view / set aside
#                  ("genus": "exclude" or "cmp" only, never a genus: visual criteria only) / multi suggestions;
#                  near-duplicates; candidates worth adding
#                  (listed one at a time in admin.html Triage: Accept runs the normal admin action, Dismiss is kept)
#   forms.json     "gf" {f: IMR growth form letter, + 'p' when polyps are extended} (dashed first guess in the admin);
#                  unsure ones also go to "gunsure". The legacy keys "form" and "unsure" are left untouched.
#   quality.json   "q" {f: 1-3} (dashed first guess in the admin)
#   picks.json     "feat" {genus: {view: [f]}} (used only where the admin has not picked Featured photos)
# Re-importing a genus replaces that genus's previous suggestions; other genera are kept.
# Rule P1 (docs/rules/photos.md): no source priority. The check never looks at who took a photo to decide which twin is
# kept or which photos are featured, IMR's and Pierre's own included; it keeps the checks that protect the data (a
# dropped photo has a kept twin that stays, a featured photo is live, not hidden, not dropped).
import json, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
import autoq  # never Poor for an IMR lecture photo (rule P1)
import cliargs  # strict arguments: --help and an unknown flag never reach the import (REE-385)
if __name__ == '__main__':
    # Parsed before anything is read: --help prints the usage and exits 0, an unknown flag prints it and exits 2.
    USAGE = '\n'.join(l[2:] for l in open(__file__, encoding='utf-8').read().split('\n')[:12] if l.startswith('# ') or l == '#')
    REST, FLAGS, VALS = cliargs.parse(sys.argv[1:], USAGE, flags=('--check',), valued=('--by',))
def load(p, d=None):
    try: return json.load(open(P(p)))
    except FileNotFoundError: return d
def dump(p, o, indent=None):
    with open(P(p), 'w') as fh: json.dump(o, fh, indent=indent, ensure_ascii=False, separators=None if indent else (',', ':')); fh.write('\n')

# rule C4: the polyps flag only for the Coral Finder "extended by day" genera, never on a macro photo.
POLYPS = {'Alveopora', 'Duncanopsammia', 'Goniopora', 'Heliofungia', 'Plerogyra', 'Tubastraea'}
VIEWS, FIELDS = ('wide', 'medium', 'macro'), {'form', 'polyps', 'quality', 'view', 'aside', 'multi', 'unsure', 'note'}
# Visual criteria only (Pierre, 2026-11-04 for the fish and the sea slugs; 2026-12-09 for the corals, judging/BRIEF.md
# "Visual criteria only"): the genus is the one the photo is filed under, taken as given. The judge never says which genus
# a photo shows, so a "genus" field or an "unsure": ["genus"] is refused, never imported. "aside" sets a photo aside on
# what is seen: "exclude" (unusable) or "cmp" (a look-alike comparison plate).
ASIDE, UNSURE = ('exclude', 'cmp'), {'form', 'polyps', 'quality', 'view', 'aside', 'multi'}
NO_ID = 'the judge never judges which genus a photo shows (visual criteria only: Pierre, 2026-11-04 and 2026-12-09; judging/BRIEF.md)'
M = load('judging/manifest.json')
if not M: sys.exit('judging/manifest.json is missing: run python3 tools/judging_manifest.py first.')
GEN, PH = M['genera'], {p['f']: p for p in M['photos']}
# The IMR growth forms (IMR Lecture 6), defined once in forms.json "forms" and copied into the manifest.
FORMS = [x['id'] for x in M.get('forms') or []] + ['x']
if len(FORMS) < 2: sys.exit('No growth forms in the manifest: forms.json "forms" is missing; re-run tools/judging_manifest.py.')

def check(n):
    """Returns (errors, warnings, judgments or None) for genus n."""
    E, W = [], []
    j = load(f'judging/out/{n}.json')
    if j is None: return [f'{n}: no judging/out/{n}.json'], W, None
    if not isinstance(j, dict): return [f'{n}: the file must hold one JSON object'], W, None
    # "scope": "forms" = growth-form pass only: form (and polyps) for the photos flagged form_todo in the manifest.
    fo = j.get('scope') == 'forms'
    if 'scope' in j and not fo: E.append(f'{n}: "scope" is "forms" or omitted')
    extra = set(j) - ({'genus', 'scope', 'photos'} if fo else {'genus', 'photos', 'duplicates', 'featured', 'add'})
    if extra: E.append(f'{n}: unknown top-level keys {sorted(extra)}')
    if j.get('genus') != n: E.append(f'{n}: "genus" must be "{n}" (the file name)')
    mine = [f for f, p in PH.items() if p['genus'] == n and (not fo or p.get('form_todo'))]
    J = j.get('photos') or {}
    if not isinstance(J, dict): return E + [f'{n}: "photos" must be an object {{photo id: judgment}}'], W, None
    views = GEN[n]['views']
    for f, x in J.items():
        p, at = PH.get(f), f'{n}/{f}'
        if not p: E.append(f'{at}: not in the manifest (typo, or an excluded photo)'); continue
        if p['genus'] != n: E.append(f'{at}: belongs to {p["genus"]} in the manifest; judge it in that file'); continue
        if not isinstance(x, dict): E.append(f'{at}: must be an object'); continue
        bad = set(x) - ({'form', 'polyps', 'unsure', 'note'} if fo else FIELDS) - {'genus'}
        if fo and not p.get('form_todo'): W.append(f'{at}: not flagged form_todo; imported anyway')
        if 'genus' in x: E.append(f'{at}: "genus" is refused: {NO_ID}; "aside" sets a photo aside on what is seen')
        if bad: E.append(f'{at}: unknown fields {sorted(bad)}')
        if 'form' in x and x['form'] not in FORMS: E.append(f'{at}: form must be ONE of {" ".join(FORMS)}, not {x["form"]!r}')
        if 'polyps' in x and x['polyps'] is not True: E.append(f'{at}: polyps is true or omitted')
        if x.get('polyps') and (n not in POLYPS or x.get('view', p['view']) == 'macro'):
            E.append(f'{at}: polyps only for {", ".join(sorted(POLYPS))}, never on a macro photo (rule C4): omit it')
        if 'form' not in x and 'form' not in p.get('pierre', {}): E.append(f'{at}: form missing')
        if fo: pass
        elif x.get('quality') not in (1, 2, 3) and 'quality' not in p.get('pierre', {}): E.append(f'{at}: quality must be 1, 2 or 3')
        elif x.get('quality') == 1 and autoq.is_imr(f): W.append(f'{at}: an IMR lecture photo is never auto-rated Poor (rule P1): imported as Fair (2)')
        if not fo and x.get('view') not in views: E.append(f'{at}: view must be one of {views}' + (' (two-view genus: no medium)' if len(views) == 2 and x.get('view') == 'medium' else ''))
        g = x.get('aside')
        if g is not None:
            if g not in ASIDE: E.append(f'{at}: aside is "exclude" or "cmp", not {g!r} ({NO_ID})')
            if p['source'] == 'imr' and g != 'exclude': E.append(f'{at}: IMR lecture photos are never set aside as a comparison; only "exclude"')
        if 'multi' in x and x['multi'] is not True: E.append(f'{at}: multi is true or omitted')
        u = x.get('unsure', [])
        if isinstance(u, list) and 'genus' in u: E.append(f'{at}: unsure "genus" is refused: {NO_ID}')
        elif not isinstance(u, list) or set(u) - UNSURE: E.append(f'{at}: unsure must be a list of field names ({", ".join(sorted(UNSURE))})')
        if (g or u) and not x.get('note'): E.append(f'{at}: note required when aside is set or unsure is not empty')
        if len(x.get('note', '')) > 140: E.append(f'{at}: note longer than 140 characters')
    missing = [f for f in mine if f not in J]
    if missing: E.append(f'{n}: {len(missing)} photo(s) not judged yet, e.g. {missing[:3]}')
    vw = lambda f: (J.get(f) or {}).get('view') or PH[f]['view']
    live = lambda f: PH[f]['status'] == 'live'
    # Rule P1: no source priority. Which twin is kept is the judge's call on the photos' own qualities, whoever took them
    # (IMR's and Pierre's own included), so nothing here looks at a photo's source. What is checked is that a dropped
    # photo always keeps a twin that stays: the kept photo is named, live or a candidate, not judged away, never dropped
    # by another set.
    dropped = {f for d in j.get('duplicates') or [] if isinstance(d, dict) and isinstance(d.get('drop'), list) for f in d['drop'] if isinstance(f, str)}
    for i, dup in enumerate(j.get('duplicates') or []):
        if not isinstance(dup, dict) or not isinstance(dup.get('keep'), str) or not isinstance(dup.get('drop'), list) or not dup['drop']:
            E.append(f'{n}: duplicates[{i}] needs "keep" (one photo) and "drop" (a non-empty list)'); continue
        S = [dup['keep'], *dup['drop']]
        if not all(isinstance(f, str) and f in PH and PH[f]['genus'] == n for f in S): E.append(f'{n}: duplicates[{i}] lists photos not in {n}'); continue
        if len(set(S)) != len(S): E.append(f'{n}: duplicates[{i}] repeats a photo')
        k = dup['keep']
        if PH[k]['status'] not in ('live', 'candidate'): E.append(f'{n}: duplicates[{i}] keeps {k}, which is {PH[k]["status"]}: no twin would stay')
        if (J.get(k) or {}).get('aside'): E.append(f'{n}: duplicates[{i}] keeps {k}, which is set aside (excluded or a comparison): no twin would stay')
        if k in dropped: E.append(f'{n}: duplicates[{i}] keeps {k}, which another set drops: merge the sets so one photo stays')
    for v, L in (j.get('featured') or {}).items():
        if v not in views: E.append(f'{n}: featured.{v}: not a view of this genus'); continue
        if len(L) > 3 or len(set(L)) != len(L): E.append(f'{n}: featured.{v}: at most 3 distinct photos')
        for f in L:
            p = PH.get(f)
            if not p or p['genus'] != n: E.append(f'{n}: featured.{v}: {f} is not a photo of {n}'); continue
            if not live(f) and f not in (j.get('add') or []): E.append(f'{n}: featured.{v}: {f} is a candidate not listed in "add"')
            if vw(f) != v: E.append(f'{n}: featured.{v}: {f} is judged as view {vw(f)}')
            if p.get('multi') or (J.get(f) or {}).get('multi'): E.append(f'{n}: featured.{v}: {f} shows several corals')
            if p['status'] == 'hidden': E.append(f'{n}: featured.{v}: {f} is hidden by Pierre')
            if f in dropped: E.append(f'{n}: featured.{v}: {f} is listed as a duplicate to drop')
        # Rule P1: no source priority in the featured photos either. They lead with the easiest, most reference-like
        # photos, whoever took them (IMR's and Pierre's own included), so a Good IMR or Pierre photo left out is no warning.
    for f in j.get('add') or []:
        p = PH.get(f)
        if not p or p['genus'] != n: E.append(f'{n}: add: {f} is not a photo of {n}')
        elif p['status'] != 'candidate': E.append(f'{n}: add: {f} is not a candidate')
        elif (J.get(f) or {}).get('aside'): E.append(f'{n}: add: {f} is set aside (excluded or a comparison)')
    return E, W, j

def main():
    only_check = '--check' in FLAGS
    by = VALS.get('--by', 'astra')
    names = REST or [n for n in GEN if os.path.exists(P('judging', 'out', f'{n}.json'))]
    unknown = [n for n in names if n not in GEN]
    if unknown: cliargs.usage_error(USAGE, f'Unknown genus: {unknown}')
    if not names: sys.exit('Nothing in judging/out/ yet.')
    ok, bad = {}, []
    for n in names:
        E, W, j = check(n)
        for w in W: print('warning:', w)
        for e in E: print('ERROR:', e)
        if E: bad.append(n)
        else: ok[n] = j
    done = sum(1 for n in GEN if os.path.exists(P('judging', 'out', f'{n}.json')))
    print(f'{len(ok)} genus file(s) pass, {len(bad)} fail{": " + ", ".join(bad) if bad else ""}. {done}/{len(GEN)} genera have a file.')
    if only_check or not ok: sys.exit(1 if bad else 0)
    imp(ok, by)
    sys.exit(1 if bad else 0)

def imp(ok, by):
    S = load('data/suggest.json', {}) or {}
    S = {'v': 1, 'note': 'Suggestions from an outside judging agent, imported by tools/judging_import.py. Shown in admin.html Triage; '
         'Pierre accepts (normal admin action) or dismisses (curation.json "seen"). Never edit by hand.',
         'by': S.get('by', {}), 'photo': S.get('photo', {}), 'quality': S.get('quality', {}), 'dup': S.get('dup', []), 'add': S.get('add', {}),
         # the candidate pass (tools/judging_cand.py) is kept as it is
         **({'cand': S['cand']} if 'cand' in S else {})}
    F = load('forms.json', {}); Q = load('quality.json', {}); K = load('picks.json', {'v': 1, 'feat': {}})
    F.setdefault('gf', {}); Q.setdefault('q', {}); K.setdefault('feat', {})
    unsure = set(F.get('gunsure', []))
    stamp = datetime.date.today().isoformat()
    for n, j in ok.items():
        if j.get('scope') == 'forms':
            for f, x in j['photos'].items():
                if 'form' in x:
                    F['gf'][f] = x['form'] + ('p' if x.get('polyps') else '')
                    (unsure.add if set(x.get('unsure', [])) & {'form', 'polyps'} else unsure.discard)(f)
            S['by'].setdefault(n, {})['forms'] = {'by': by, 'at': stamp}
            continue
        mine = {f for f, p in PH.items() if p['genus'] == n}
        for k in ('photo', 'quality'):
            for f in list(S[k]):
                if f in mine: del S[k][f]
        S['dup'] = [x for x in S['dup'] if x.get('genus') != n]
        S['add'].pop(n, None)
        for f, x in j['photos'].items():
            p, me, u = PH[f], PH[f].get('pierre', {}), set(x.get('unsure', []))
            if 'form' in x:
                # The admin's own form or polyps choice (curation.json gf) wins in the admin and the app, part by part.
                F['gf'][f] = x['form'] + ('p' if x.get('polyps') else '')
                (unsure.add if u & {'form', 'polyps'} else unsure.discard)(f)
            # Rule P1: an automatic rating never calls an IMR lecture photo Poor (tools/autoq.py): the agent's 1 is kept as 2.
            if 'quality' in x and 'quality' not in me: Q['q'][f] = S['quality'][f] = autoq.cap(f, x['quality'])
            s = {}
            if x['view'] != p['view'] and p['status'] == 'live': s['view'] = x['view']
            # data/suggest.json keeps its "genus" key for a photo set aside, whose only values are "exclude" and "cmp" (never
            # a genus: NO_ID); the doubt on it is "aside".
            if x.get('aside') in ASIDE and 'genus' not in me and not me.get('hidden'): s['genus'] = x['aside']
            if x.get('multi') and not p.get('multi'): s['multi'] = True
            if s:
                s['from'] = n
                doubt = u & ({k for k in s if k in ('view', 'multi')} | ({'aside'} if 'genus' in s else set()))
                if doubt: s['unsure'] = sorted(doubt)
                if x.get('note'): s['note'] = x['note']
                S['photo'][f] = s
        for d in j.get('duplicates') or []:
            S['dup'].append({'genus': n, 'keep': d['keep'], 'f': d['drop'], **({'note': d['note']} if d.get('note') else {})})
        add = {f: j['photos'][f]['view'] for f in j.get('add') or []}
        if add: S['add'][n] = add
        feat = {v: L for v, L in (j.get('featured') or {}).items() if L}
        if feat: K['feat'][n] = feat
        else: K['feat'].pop(n, None)
        S['by'][n] = {**S['by'].get(n, {}), 'by': by, 'at': stamp}
    S['photo'] = dict(sorted(S['photo'].items())); S['quality'] = dict(sorted(S['quality'].items()))
    F['gunsure'] = sorted(unsure)
    F['gf'] = dict(sorted(F['gf'].items())); Q['q'] = dict(sorted(Q['q'].items()))
    dump('data/suggest.json', S, 1); dump('quality.json', Q); dump('picks.json', K)
    # forms.json: big {photo: value} maps one entry per line (readable diffs), every other key on one line.
    big = lambda v: isinstance(v, dict) and len(v) > 20 and all(isinstance(y, str) for y in v.values())
    with open(P('forms.json'), 'w') as fh:
        fh.write('{' + ',\n'.join(f'{json.dumps(k)}:' + ('{\n' + ',\n'.join(f'{json.dumps(a)}:{json.dumps(b)}' for a, b in v.items()) + '\n}' if big(v) else json.dumps(v, ensure_ascii=False)) for k, v in F.items()) + '}\n')
    print(f'Imported {len(ok)} genus file(s): {len(S["photo"])} photo suggestions, {len(S["dup"])} duplicate sets, '
          f'{sum(len(v) for v in S["add"].values())} candidates to add in data/suggest.json; forms.json, quality.json and picks.json updated.')

if __name__ == '__main__':
    main()
