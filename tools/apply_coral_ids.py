#!/usr/bin/env python3
"""The corals' content files in the id scheme (REE-256, docs/reviews/2026-12-11-id-scheme-plan.md F2).

A coral genus was named by its bare name (`Acropora`); its unit is `coral:genus:Acropora` (docs/spec/data.md "Unit ids and
the registry"). This script writes the corals' files with that one spelling, wherever a unit is named, and nothing else:

- data.json: the keys of gen, x.gen, course and cand; every genus a record names (look, the keys of lsrc, ap and apsrc, the
  genus of a Coral Finder warning in root.warn, the extra groups' x.leaf lists, the genera of a lecture comparison, of a
  leaf of the Coral ID Key and of an extra group); each genus record carries its `name` (first: the id's Key only spells it,
  and code reads names from the record);
- the instance's coral layer (tools/instances/imr/coral.json: gen, pairs and their look, the slate) and its course layer
  (instances/imr/course.json: course, the genera of cmp);
- picks.json (feat, empty today).

Not units, so not moved: a photo's taxon (`t`, `ct`), the glossary and spelling tables, the sentences, and a name (`name`).
A pair is the two full ids joined by `|`.

    python3 tools/apply_coral_ids.py                rewrite the files above (it reads either spelling; a re-run changes nothing)
    python3 tools/apply_coral_ids.py --check        exit 1 when a file still names a unit in its old spelling
    python3 tools/apply_coral_ids.py --against REF  exit 1 unless each file is, key for key and value for value, the file at
                                                    git ref REF in the new spelling (the one-to-one proof of the switch)

Idempotent and re-runnable on a copy of data.json from `main` (rule W18). new() and old() are the tests' (tests/idcoralfiles.test.js).
"""
import copy
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import genera  # noqa: E402  (genus_id: the one way a coral genus's id is made)
import instance  # noqa: E402
import unitids  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA, PICKS = 'data.json', 'picks.json'


def _id(u):
    """A genus in either spelling, as its unit id."""
    return u if unitids.parts(u) else genera.genus_id(u)


def _name(u):
    """A genus in either spelling, as its name (the Key of its id)."""
    p = unitids.parts(u)
    return p['key'] if p and p['subject'] == 'coral' and p['rank'] == 'genus' else u


def _list(L, f):
    return [f(x) for x in L]


def _keys(m, f):
    return {f(k): v for k, v in m.items()}


def _pair(k, f):
    return '|'.join(f(x) for x in k.split('|'))


def _genus(r, f, name):
    """A genus record with the genera it names mapped by f; name: the name it carries first, or None for none."""
    r = {k: v for k, v in r.items() if k != 'name'}
    if 'look' in r:
        r['look'] = _list(r['look'], f)
    for k in ('lsrc', 'ap', 'apsrc'):
        if k in r:
            r[k] = _keys(r[k], f)
    if isinstance(r.get('root'), dict) and 'warn' in r['root']:
        r['root'] = {**r['root'], 'warn': [[f(w[0])] + list(w[1:]) for w in r['root']['warn']]}
    return r if name is None else {'name': name, **r}


def _data(d, f, named):
    """data.json d with every genus mapped by f; named: the records carry their name (the scheme's) or not (the old spelling)."""
    d = copy.deepcopy(d)
    for sec in (d['gen'], d['x']['gen']):
        rows = [(f(k), _genus(r, f, (r.get('name') or _name(k)) if named else None)) for k, r in sec.items()]
        sec.clear()
        sec.update(rows)
    d['course'] = _keys(d['course'], f)
    d['cand'] = _keys(d['cand'], f)
    d['cmp'] = [{**r, 'g': _list(r['g'], f)} if 'g' in r else r for r in d['cmp']]
    for part in (d['key'], d['x']['groups']):
        for grp in part:
            for leaf in grp['leaves']:
                leaf['g'] = _list(leaf['g'], f)
    d['x']['leaf'] = {k: _list(L, f) for k, L in d['x']['leaf'].items()}
    return d


def _layer(lay, f):
    lay = copy.deepcopy(lay)
    lay['gen'] = _keys(lay['gen'], f)
    lay['pairs'] = {_pair(k, f): {**x, **({'look': _keys(x['look'], f)} if 'look' in x else {})} for k, x in lay['pairs'].items()}
    s = lay['slate']
    lay['slate'] = {**s, 'order': _list(s['order'], f), 'benthic': _list(s['benthic'], f)}
    return lay


def _course(c, f):
    c = copy.deepcopy(c)
    c['course'] = _keys(c['course'], f)
    c['cmp'] = [{**r, 'g': _list(r['g'], f)} if 'g' in r else r for r in c['cmp']]
    return c


def _picks(p, f):
    p = copy.deepcopy(p)
    p['feat'] = _keys(p.get('feat') or {}, f)
    return p


def _rewrite(r, f):
    """tools/book_rewrite.json: each entry's `at` is a key path into data.json, so the genus in it is the record's key."""
    r = copy.deepcopy(r)
    for e in r['rewrites']:
        at = e['at']
        i = 1 if at[0] == 'gen' else 2 if at[:2] == ['x', 'gen'] else None
        if i is not None:
            at[i] = f(at[i])
        for j, k in enumerate(at[:-1]):  # a look-alike line (lsrc) or tell-apart line (ap, apsrc) is keyed by the other genus
            if k in ('lsrc', 'ap', 'apsrc') and isinstance(at[j + 1], str):
                at[j + 1] = f(at[j + 1])
    return r


KINDS = {'data': _data, 'layer': _layer, 'course': _course, 'picks': _picks, 'rewrite': _rewrite}


def new(x, kind):
    """x (a file read as JSON; kind: data, layer, course or picks) in the scheme, whichever spelling it holds."""
    return _data(x, _id, True) if kind == 'data' else KINDS[kind](x, _id)


def old(x, kind):
    """x in the spelling of before the scheme: the inverse of new(), for the tests and the one-to-one proof."""
    return _data(x, _name, False) if kind == 'data' else KINDS[kind](x, _name)


def files():
    """(kind, path from the root) of each file this script writes, the layers before data.json (dump() checks it against them)."""
    return [('layer', os.path.relpath(instance.layer_path('coral'), ROOT)),
            ('course', os.path.relpath(instance.layer_path('course'), ROOT)), ('picks', PICKS),
            ('rewrite', 'tools/book_rewrite.json'), ('data', DATA)]


def _read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as fh:
        return json.load(fh)


# The tools' hand-kept source files that name a genus (their layout is the editors': the text around a genus is never
# touched). Each is (path, the places a genus stands in it): a pattern whose genus groups are the ones moved.
_G = r'(?:coral:genus:)?'  # a genus in either spelling, before the name alternation
TEXTS = [
    ('tools/coral_apart.json', [r'^(  ")({G}{N})(\|)({G}{N})(": )', r'^(   ")({G}{N})(": \[)']),
    ('tools/species_notes.json', [r'^(  |   )(")({G}{N})(": \{{)$']),
    ('tools/plain_sources.json', [r'^(")({G}{N})(":\[)']),
    ('tools/instances/imr/imr_sources.json', [r'("genus": ")({G}{N})(")']),
    ('tools/instances/imr/lecture_cmp.tsv', ['TSV']),
    ('tools/covers.txt', [r'^({G}{N})([ \t])']),
    ('tools/id_tips.txt', [r'^({G}{N})(\t)']),
]


def names():
    """Every coral genus name of data.json, whichever spelling the file holds."""
    d = _read(DATA)
    return {r.get('name') or _name(k) for G in (d['gen'], d['x']['gen']) for k, r in G.items()}


def text(path, s, f):
    """The source file `path` (its text s) with each genus it names mapped by f (_id: to the scheme, _name: back)."""
    N = '|'.join(sorted(names(), key=lambda n: -len(n)))
    for pat in dict(TEXTS)[path]:
        if pat == 'TSV':  # photo id, genera (comma-separated), caption; # lines are comments
            s = '\n'.join(l if l.startswith('#') or l.count('\t') < 2 else '\t'.join(
                [(c := l.split('\t'))[0], ','.join(f(x) for x in c[1].split(',')), *c[2:]]) for l in s.split('\n'))
            continue
        rx = re.compile(pat.format(G=_G, N=N), re.M)
        s = rx.sub(lambda m: ''.join(f(g) if g and re.fullmatch(_G + '(?:' + N + ')', g) else (g or '') for g in m.groups()), s)
    return s


def _raw(path):
    with open(os.path.join(ROOT, path), encoding='utf-8', newline='') as fh:
        return fh.read()


def _at(ref, path):
    r = subprocess.run(['git', 'show', f'{ref}:{path}'], cwd=ROOT, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'git show {ref}:{path}: {r.stderr.strip()}')
    return json.loads(r.stdout)


def _at_text(ref, path):
    r = subprocess.run(['git', 'show', f'{ref}:{path}'], cwd=ROOT, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'git show {ref}:{path}: {r.stderr.strip()}')
    return r.stdout


def main(argv):
    import cliargs  # strict arguments (REE-385): --help exits 0, an unknown argument exits 2, before anything is read or written

    pos, given, values = cliargs.parse(argv, __doc__, flags=('--check',), valued=('--against',))
    if pos or ('--check' in given and values):
        cliargs.usage_error(__doc__, f'Unexpected argument {(pos or ["--check with --against"])[0]!r}')
    argv = ['--check'] if '--check' in given else ['--against', values['--against']] if values else []
    if argv[:1] == ['--check']:
        bad = [p for k, p in files() if new(_read(p), k) != _read(p)]
        bad += [p for p, _ in TEXTS if text(p, _raw(p), _id) != _raw(p)]
        if bad:
            sys.exit('not in the scheme: ' + ', '.join(bad) + ' (python3 tools/apply_coral_ids.py)')
        print('the corals files are in the scheme')
        return 0
    if argv[:1] == ['--against']:
        # (a layer file's _doc is its description, reworded with the spelling: not compared)
        body = lambda x: json.dumps({k: v for k, v in x.items() if k != '_doc'})
        bad = [p for k, p in files() if body(new(_at(argv[1], p), k)) != body(_read(p))]
        bad += [p for p, _ in TEXTS if text(p, _at_text(argv[1], p), _id) != _raw(p)]
        if bad:
            sys.exit(f'not the file at {argv[1]} in the scheme, key for key: ' + ', '.join(bad))
        print(f'each file is the file at {argv[1]} in the scheme: every key and value, and their order')
        return 0
    import datajson  # noqa: E402  (the one writer of data.json: it lays the layers on and writes the corals' tree section)

    for k, p in files():
        x = _read(p)
        n = new(x, k)
        if n == x:
            print(p, 'already in the scheme')
            continue
        if k == 'data':
            datajson.dump(n)
        elif k == 'picks':
            with open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='\n') as fh:
                fh.write(json.dumps(n) + '\n')
        elif k == 'rewrite':  # one entry per line: only the genus in each `at` changes, the text around it stays
            with open(os.path.join(ROOT, p), encoding='utf-8', newline='') as fh:
                s = fh.read()
            for e0, e1 in zip(x['rewrites'], n['rewrites']):
                if e0['at'] != e1['at']:
                    s = s.replace('"at": ' + json.dumps(e0['at']), '"at": ' + json.dumps(e1['at']), 1)
            with open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='') as fh:
                fh.write(s)
        else:
            instance.write_layer('coral' if k == 'layer' else k, n)
        print(p, 'rewritten')
    for p, _ in TEXTS:
        s = _raw(p)
        n = text(p, s, _id)
        if n != s:
            with open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='') as fh:
                fh.write(n)
            print(p, 'rewritten')
        else:
            print(p, 'already in the scheme')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
