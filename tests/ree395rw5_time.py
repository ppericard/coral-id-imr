"""The time block in the parameters file (tools/studies/ree395/rewrite-pr5/timefit.py), for tests/ree395rw5.test.js:
read_params then write_params gives the committed file byte for byte (the time block carried), and without the time
block the file is what today's readers read, the time block left out. Standard library only; no real answer is read."""
import importlib.util
import json
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, '..', 'tools', 'studies', 'ree395', 'rewrite-pr5')
spec = importlib.util.spec_from_file_location('levelfit', os.path.join(DIR, 'levelfit.py'))
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)

src = sys.argv[1] if len(sys.argv) > 1 else L.PARAMS
with open(src, encoding='utf-8') as f:
    text = f.read()
committed = json.loads(text)
out = {}
with tempfile.TemporaryDirectory() as d:
    P = L.read_params(src)
    a = os.path.join(d, 'a.json')
    L.write_params(a, P)
    out['round_trip'] = open(a, encoding='utf-8').read() == text
    for R in P['subjects'].values():
        R.pop('time', None)
    P.pop('time_rule', None)
    b = os.path.join(d, 'b.json')
    L.write_params(b, P)
    stripped = json.load(open(b, encoding='utf-8'))
    want = json.loads(text)
    want.pop('time_rule', None)
    for R in want['subjects'].values():
        R.pop('time', None)
    out['without_time'] = stripped == want
    out['check_without_time'] = L.check(b)
out['subjects_timed'] = sorted(s for s, R in committed['subjects'].items() if 'time' in R)
print(json.dumps(out))
