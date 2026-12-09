"""REE-395 rewrite: the observer of each photo the fit's rows show, for the observer level (levelfit.py inert; README,
"The inert levels"). Offline only.

    python3 tools/studies/ree395/rewrite-pr5/observers.py <export.json> <observers.json>

The observer of a photo is the iNaturalist observer of its observation (the login, asked of iNaturalist's API v2
through tools/inat.py: one request a second, 200 observations a request, rule C7), or, for a photo that is not an
iNaturalist observation's, its source as its record credits it (a FishBase photo's "J.E. Randall, via FishBase", a
Corals of the World photo's "Charlie Veron / Corals of the World"; an IMR lecture photo with no credit, "IMR lecture").
Every photo record of the public files is read (the game's, the candidates', the excluded ones: a photo the stock no
longer holds keeps its record there); the logins are not in them ("observers: logins are not stored",
tools/fetch_fish.py), hence the request. Pierre's own photos are one observer like any other: no special case.

Nothing of a login leaves this tool: each observer becomes "o:" and the first 12 hex digits of the SHA-256 of
"inat:<login>" or "source:<credit>", lower case (the same observer, the same id, at every run). The map
{photo file: observer id} is private like the export (written outside the repository, deleted after the run): the id
of a known login can be computed again, so it is not committed either. Only the level's aggregates are (its spread
and test; its nodes, by id, only once it is switched on).
"""
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
# Every public file that holds photo records ({f, o, a, ...}), the game's and the others'.
FILES = ('data.json', 'data/cand.json', 'data/excluded.json', 'fish-game.json', 'fish-photos.json', 'data/fish-cand.json',
         'seaslug-game.json', 'data/seaslug-cand.json')
INAT_OBS = re.compile(r'^(?:https?://(?:www\.)?inaturalist\.org/observations/)?(\d+)$')
BATCH = 200  # observations a request (iNaturalist's most per page)
ID = re.compile(r'^o:[0-9a-f]{12}$')


def records(repo=REPO):
    """{photo file: its first record that names an observation or a credit}, over FILES."""
    out = {}

    def walk(x):
        if isinstance(x, list):
            for y in x:
                walk(y)
        elif isinstance(x, dict):
            f = x.get('f')
            if isinstance(f, str) and f and f not in out and (x.get('o') or x.get('a') or x.get('imr')):
                out[f] = x
            for y in x.values():
                if isinstance(y, (dict, list)):
                    walk(y)

    for name in FILES:
        p = os.path.join(repo, name)
        if os.path.exists(p):
            with open(p, encoding='utf-8') as fh:
                walk(json.load(fh))
    return out


def credit(a):
    """The name a credit gives, its licence words left out ("(c) Name, some rights reserved (CC BY)" -> "Name")."""
    a = re.sub(r'^\(c\)\s*', '', str(a or '').strip())
    a = re.sub(r',\s*(some|all|no) rights reserved.*$', '', a, flags=re.I)
    return a.strip()


def source_of(rec):
    """('inat', observation id) for an iNaturalist observation's photo; ('source', credit) for another; None when the
    record gives neither."""
    m = INAT_OBS.match(str(rec.get('o') or ''))
    if m:
        return 'inat', m.group(1)
    c = credit(rec.get('a'))
    if c:
        return 'source', c
    if rec.get('imr'):
        return 'source', 'IMR lecture'
    return None


def observer_id(kind, value):
    """The anonymous id of one observer: kind 'inat' (a login) or 'source' (a credit)."""
    return 'o:' + hashlib.sha256(f'{kind}:{str(value).strip().lower()}'.encode('utf-8')).hexdigest()[:12]


def logins(obs, get):
    """{observation id: its observer's login} for the observations obs, BATCH a request."""
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import inat

    out = {}
    for B in inat.chunks(sorted(obs, key=int), BATCH):
        d = get(f'{inat.V2}observations?id={",".join(B)}&per_page={BATCH}&fields=id,user.login') or {}
        for o in d.get('results') or []:
            login = (o.get('user') or {}).get('login')
            if login:
                out[str(o.get('id'))] = login
    return out


def observers(photos, recs, get):
    """({photo: observer id}, counts) for the photos, their records recs and an iNaturalist client get."""
    src = {f: source_of(recs[f]) for f in photos if f in recs}
    obs = {v for k, v in (s for s in src.values() if s) if k == 'inat'}
    L = logins(obs, get) if obs else {}
    out, n = {}, {'photos': len(photos), 'no_record': 0, 'no_source': 0, 'inat': 0, 'inat_unanswered': 0, 'source': 0}
    for f in sorted(photos):
        if f not in recs:
            n['no_record'] += 1
            continue
        s = src[f]
        if not s:
            n['no_source'] += 1
        elif s[0] == 'inat' and s[1] not in L:
            n['inat_unanswered'] += 1  # an observation iNaturalist no longer serves (deleted, or made private)
        else:
            n[s[0]] += 1
            out[f] = observer_id('inat', L[s[1]]) if s[0] == 'inat' else observer_id('source', s[1])
    n['observers'] = len(set(out.values()))
    return out, n


def outside_repo(path):
    rel = os.path.relpath(os.path.abspath(path), REPO)
    return rel.startswith('..') or os.path.isabs(rel)


def main(argv):
    if len(argv) != 2:
        print('usage: observers.py <export.json> <observers.json>')
        return 2
    src, dst = argv
    if not outside_repo(src) or not outside_repo(dst):
        print('the export and the observers stay outside the repository (rule D2)')
        return 2
    sys.path.insert(0, os.path.join(REPO, 'tools'))
    import inat

    with open(src, encoding='utf-8') as fh:
        X = json.load(fh)
    photos = {f for r in X['rows'] for f in r.get('ph') or []}
    out, n = observers(photos, records(), inat.get)
    with open(dst, 'w', encoding='utf-8') as fh:
        json.dump({'v': 1, 'observers': out}, fh)
    print('observers: ' + json.dumps(n) + f'; {sum(inat.calls.values())} request(s)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
