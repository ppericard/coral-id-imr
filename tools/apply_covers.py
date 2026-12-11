# Applies tools/covers.txt to data.json: sets gen[g].cover, checking the photo is one of the genus's view photos.
import json, os, sys
import cliargs  # strict arguments (REE-385)
cliargs.parse_none(sys.argv[1:],'usage: python3 tools/apply_covers.py   (no argument: writes data.json gen cover from tools/covers.txt)')
from datajson import dump  # the one data.json layout (one genus per line)
from genera import genus_id  # covers.txt names genera; data.json holds their unit ids
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(f'{R}/data.json'))
for l in open(f'{R}/tools/covers.txt'):
    l = l.split('#')[0].split()
    if not l: continue
    g, f = genus_id(l[0]), l[1]
    assert any(p['f'] == f for v in d['gen'][g]['views'].values() for p in v), (g, f)
    d['gen'][g]['cover'] = f
dump(d, f'{R}/data.json')
