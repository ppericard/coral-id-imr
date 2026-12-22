#!/usr/bin/env python3
"""The notes on a genus's species and names (docs/spec/data.md "Species notes"; Heliofungia's two species:
docs/reviews/2026-12-05-heliofungia-two-species.md): lays tools/species_notes.json on data.json and on the instance's
coral layer.

tools/species_notes.json, hand-kept: {about, src, nodes, here}.
  - src {key: {t, u?}}: each source, t its name (u its public page when it has one).
  - nodes {genus: {spp: {h, l}}}: the sources' notes, true everywhere, written to data.json gen (or x.gen) tax. spp is the
    box of species that look different: h its heading, l its lines in order, each a line [text, [[src key, where], ...]]
    or a species row {n: its accepted name, t: text, s: [[src key, where], ...], p: a photo id, w?: 1}. w marks a species
    the unit's ID tips do not describe: a miss on its photo gets the warning line and, once per account, the card of the
    species side by side (quiz.js fbLine, sppShow).
  - here {instance id: {genus: {h, t, s, n}}}: the line under that instance's ID tips (it may name its place), written to
    its coral layer gen qn (tools/instances/<id>/coral.json); n the species the line says are there.
Text is plain, *words* in italics. data.json carries each source resolved: [its name, where] or [its name, where, its
address] (app.js spText, spSrc show them).

The script stops on anything else: a genus data.json does not hold, a line with no source or a source not in src, a
source never used, a line too long, a species name that is not an accepted species of the genus (tools/taxonomy.json
worms spp), a species photo that is not one of the genus's photos in data.json or whose sure species is not that name
(app.js coralTaxon: its two-word taxon, Pierre's own or not a genus-level identification), a species of a here line
not confirmed in the country (data/presence.json, rule C8), a here line for a genus without ID tips of the instance's.

  python3 tools/apply_species_notes.py           write data.json tax and the coral layer's qn
  python3 tools/apply_species_notes.py --check   exit 1 when they differ from tools/species_notes.json
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from datajson import load, dump  # noqa: E402  the one data.json layout
from instance import coral_compose, instance, load_layer, write_layer  # noqa: E402  the instance's coral layer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'species_notes.json')
TAXO = os.path.join(ROOT, 'tools', 'taxonomy.json')
PRESENCE = os.path.join(ROOT, 'data', 'presence.json')
LONGEST = {'h': 70, 'line': 260, 'species': 110, 'here': 160}  # characters, rule C3: short, read on a phone


class NotesError(SystemExit):
    pass


def bad(why):
    raise NotesError('tools/species_notes.json: ' + why)


def records(d):
    """{genus: its data.json record}: gen, then x.gen."""
    out = dict((d.get('x') or {}).get('gen') or {})
    out.update(d.get('gen') or {})
    return out


def photos(d, g):
    """{photo id: record} of genus g's photos in data.json: its views, more, its lecture photos and its candidates in play."""
    r, out = records(d)[g], {}
    L = [p for v in (r.get('views') or {}).values() for p in v] + list(r.get('more') or [])
    L += list((d.get('course') or {}).get(g) or []) + list((d.get('cand') or {}).get(g) or [])
    for p in L:
        if isinstance(p, dict) and p.get('f'):
            out.setdefault(p['f'], p)
    return out


def sure(p):
    """The photo's species when it is sure (app.js coralTaxon), else ''."""
    t = str(p.get('t', '')).split()
    return ' '.join(t) if len(t) == 2 and (p.get('own') or not p.get('gid')) else ''


def accepted(g, n, taxo):
    w = n.split()
    return len(w) == 2 and w[0] == g and w[1] in (((taxo.get(g) or {}).get('worms') or {}).get('spp') or [])


def resolve(src, used, S, where):
    if not isinstance(S, list) or not S:
        bad(f'{where}: no source')
    out = []
    for x in S:
        if not (isinstance(x, list) and len(x) == 2 and x[0] in src and isinstance(x[1], str)):
            bad(f'{where}: a source is [key of src, where], got {x!r}')
        used.add(x[0])
        s = src[x[0]]
        out.append([s['t'], x[1]] + ([s['u']] if s.get('u') else []))
    return out


def text(t, where, most):
    if not isinstance(t, str) or not t.strip() or t != t.strip():
        bad(f'{where}: no text')
    if len(t) > most:
        bad(f'{where}: {len(t)} characters, at most {most}')
    if t.count('*') % 2:
        bad(f'{where}: an unpaired * (italics)')
    return t


def build(N, d, taxo, presence, inst_id, lay):
    """(tax {genus: record}, qn {genus: line}) from the notes N, checked against data.json d and the layer lay."""
    src, used = N.get('src') or {}, set()
    for k, s in src.items():
        if not isinstance(s, dict) or not str(s.get('t', '')).strip() or set(s) - {'t', 'u'}:
            bad(f'src {k}: {{t, u?}}')
        if 'u' in s and not str(s['u']).startswith('https://'):
            bad(f'src {k}: its address is https')
    R, tax = records(d), {}
    for g, x in (N.get('nodes') or {}).items():
        if g not in R:
            bad(f'nodes {g}: not a genus of data.json')
        if set(x) != {'spp'}:
            bad(f'nodes {g}: spp only (the species count and former names are not built yet)')
        b = x['spp']
        if set(b) != {'h', 'l'} or not isinstance(b['l'], list) or not b['l']:
            bad(f'nodes {g} spp: {{h, l}}, l not empty')
        lines, P, seen = [], photos(d, g), set()
        for i, y in enumerate(b['l']):
            at = f'nodes {g} spp l[{i}]'
            if isinstance(y, list):
                if len(y) != 2:
                    bad(f'{at}: [text, sources]')
                lines.append({'t': text(y[0], at, LONGEST['line']), 's': resolve(src, used, y[1], at)})
                continue
            if not isinstance(y, dict) or not {'n', 't', 's', 'p'} <= set(y) <= {'n', 't', 's', 'p', 'w'}:
                bad(f'{at}: a species row is {{n, t, s, p, w?}}')
            if 'w' in y and y['w'] != 1:
                bad(f'{at}: w is 1 when given')
            if not accepted(g, y['n'], taxo):
                bad(f'{at}: {y["n"]} is not an accepted species of {g} (tools/taxonomy.json)')
            if y['n'] in seen:
                bad(f'{at}: {y["n"]} twice')
            seen.add(y['n'])
            p = P.get(y['p'])
            if not p:
                bad(f'{at}: photo {y["p"]} is not one of the photos of {g} in data.json')
            if sure(p) != y['n']:
                bad(f'{at}: photo {y["p"]} is not a sure {y["n"]} ({p.get("t")!r})')
            row = {'n': y['n'], 't': text(y['t'], at, LONGEST['species']), 's': resolve(src, used, y['s'], at), 'p': y['p']}
            if y.get('w'):
                row['w'] = 1
            lines.append(row)
        if len(seen) < 2:
            bad(f'nodes {g} spp: at least two species rows')
        tax[g] = {'spp': {'h': text(b['h'], f'nodes {g} spp h', LONGEST['h']), 'l': lines}}
    here, qn = N.get('here') or {}, {}
    for i in here:
        if i != inst_id and not os.path.exists(os.path.join(ROOT, 'tools', 'instances', i)):
            bad(f'here {i}: not an instance (tools/instances/)')
    for g, y in (here.get(inst_id) or {}).items():
        at = f'here {inst_id} {g}'
        if g not in R:
            bad(f'{at}: not a genus of data.json')
        if not ((lay.get('gen') or {}).get(g) or {}).get('qt'):
            bad(f'{at}: the instance gives {g} no ID tips to put the line under')
        if not isinstance(y, dict) or set(y) != {'h', 't', 's', 'n'}:
            bad(f'{at}: {{h, t, s, n}}')
        for n in y['n']:
            if not accepted(g, n, taxo):
                bad(f'{at}: {n} is not an accepted species of {g}')
            if not (presence.get(n) or {}).get('ok'):
                bad(f'{at}: {n} is not confirmed in the country (data/presence.json, rule C8)')
        qn[g] = {'h': text(y['h'], at + ' h', LONGEST['h']), 't': text(y['t'], at, LONGEST['here']),
                 's': resolve(src, used, y['s'], at)}
    unused = sorted(set(src) - used)
    if unused:
        bad(f'src never used: {", ".join(unused)}')
    return tax, qn


def read(path):
    with open(path, encoding='utf-8') as fh:
        return json.load(fh)


def species_of(presence):
    return presence.get('sp') or {}


def main(argv):
    import cliargs  # strict arguments (REE-385)

    usage = __doc__.split('\n\n')[-1]
    rest, given, _ = cliargs.parse(argv, usage, flags=('--check',))
    if rest:
        cliargs.usage_error(usage, f'Unexpected argument {rest[0]!r}')
    lay = load_layer('coral')
    d = coral_compose(load(), lay)
    inst_id = instance().get('id')
    taxo = (read(TAXO).get('coral') or {}).get('gen') or {}
    tax, qn = build(read(SRC), d, taxo, species_of(read(PRESENCE)), inst_id, lay)
    R = records(d)
    now_tax = {g: r['tax'] for g, r in R.items() if 'tax' in r}
    now_qn = {g: r['qn'] for g, r in (lay.get('gen') or {}).items() if 'qn' in r}
    if '--check' in given:
        if now_tax != tax or now_qn != qn:
            print('data.json tax or the coral layer qn differ from tools/species_notes.json: '
                  'python3 tools/apply_species_notes.py', file=sys.stderr)
            return 1
        print(f'species notes: {len(tax)} genus box(es), {len(qn)} line(s) under the ID tips, as written')
        return 0
    for g, r in R.items():
        if g in tax:
            r['tax'] = tax[g]
        else:
            r.pop('tax', None)
    for g, r in (lay.get('gen') or {}).items():
        if g in qn:
            r['qn'] = qn[g]
        else:
            r.pop('qn', None)
    write_layer('coral', lay)
    dump(coral_compose(d, lay))
    print(f'species notes: {len(tax)} genus box(es), {len(qn)} line(s) under the ID tips')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
