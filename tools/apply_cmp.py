# Moves the lecture comparison images listed in tools/instances/imr/lecture_cmp.tsv (the IMR instance's: the lecture's
# photo references live in its layer) out of course/views/more into data.json "cmp". --check: exit 1 when data.json is not
# as the list gives it, writing nothing.
import json, os, sys
import cliargs  # strict arguments (REE-385)
USAGE = ('usage: python3 tools/apply_cmp.py [--check]   (no argument: writes data.json cmp from '
         'tools/instances/imr/lecture_cmp.tsv; --check: exit 1 when data.json differs from it, writing nothing)')
pos, given, _ = cliargs.parse(sys.argv[1:], USAGE, flags=('--check',))
if pos: cliargs.usage_error(USAGE, f'Unexpected argument {pos[0]!r}')
from datajson import dump, dumps  # the one data.json layout (one genus per line)
from genera import genus_id  # the list names genera; data.json holds their unit ids
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(f'{R}/data.json'))
before = dumps(d)
cmp = {c['f']: c for c in d.get('cmp', [])}
for l in open(f'{R}/tools/instances/imr/lecture_cmp.tsv'):
    if not l.strip() or l.startswith('#'): continue
    f, gs, cap = l.rstrip('\n').split('\t')
    found = None
    for g, L in d['course'].items():
        for p in [p for p in L if p['f'] == f]: L.remove(p); found = found or p
    for x in d['gen'].values():
        for k in ('views', 'more'):
            for L in (x.get(k) or {}).values():
                for p in [p for p in L if p['f'] == f]: L.remove(p); found = found or p
    base = cmp.get(f) or {k: v for k, v in (found or {}).items() if k in ('f', 'imr', 'slide')} or {'f': f, 'imr': True}
    cmp[f] = {**base, 'g': [genus_id(g) for g in gs.split(',')], 'cap': cap}
d['cmp'] = list(cmp.values())
if '--check' in given:
    sys.exit(0 if dumps(d) == before else 'data.json cmp is not as tools/instances/imr/lecture_cmp.tsv gives it '
             '(python3 tools/apply_cmp.py)')
dump(d, f'{R}/data.json')
print(d['cmp'])
