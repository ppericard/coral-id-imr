"""The observers of tools/studies/ree395/rewrite-pr5/observers.py on made-up photo records and a made-up iNaturalist
client (no request is sent; rules D1, D2), for tests/ree395rw5.test.js. Standard library only. Prints one JSON object."""
import importlib.util
import json
import os
import re

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'studies', 'ree395', 'rewrite-pr5')
spec = importlib.util.spec_from_file_location('observers', os.path.join(DIR, 'observers.py'))
O = importlib.util.module_from_spec(spec)
spec.loader.exec_module(O)

RECS = {
    'p1': {'f': 'p1', 'o': 'https://www.inaturalist.org/observations/11', 'a': '(c) Made Up, some rights reserved (CC BY)'},
    'p2': {'f': 'p2', 'o': '12', 'a': '(c) Made Up, some rights reserved (CC BY)'},  # a bare observation id (fish records)
    'p3': {'f': 'p3', 'o': '13', 'own': True, 'a': '(c) The Admin, some rights reserved (CC BY)'},  # the admin's own: no special case
    'p4': {'f': 'p4', 'o': 'https://www.fishbase.se/photos/x.jpg', 'a': '(c) A. Diver, via FishBase, some rights reserved (CC BY-NC 4.0)'},
    'p5': {'f': 'p5', 'imr': True},  # an IMR lecture photo with no credit
    'p6': {'f': 'p6', 'a': 'B. Writer / Some Book'},
    'p7': {'f': 'p7', 'o': '14'},  # an observation the API no longer serves
}
LOGINS = {'11': 'made_up_login', '12': 'made_up_login', '13': 'admin_login'}
asked = []


def get(url):
    asked.append(url)
    ids = re.search(r'id=([0-9,]+)', url).group(1).split(',')
    return {'results': [{'id': int(i), 'user': {'login': LOGINS[i]}} for i in ids if i in LOGINS]}


out, n = O.observers({'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'gone'}, RECS, get)
text = json.dumps(out)
print(json.dumps({
    'out': out,
    'counts': n,
    'asked': asked,
    'no_login': not any(x in text for x in ('made_up_login', 'admin_login', 'Diver', 'Writer')),
    'ids': all(O.ID.match(v) for v in out.values()),
    'same': O.observer_id('inat', 'Made_Up_Login') == out['p1'],
    'sources': [O.source_of(RECS[f]) for f in ('p4', 'p5', 'p6')],
}))
