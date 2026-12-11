# Fetches candidate photos (iNaturalist, open licence) the site doesn't use yet: taken near Dauin (40 km), plus elsewhere
# in the Philippines for genera with few Dauin photos, nearest first: within REGION_KM of Dauin (Negros, Cebu, Bohol,
# Siquijor, northern Mindanao), then the rest of the country, so a species never seen in the Philippines does not come
# in through a wider search. Captive observations (aquariums) are left out at the source (captive=false).
# Last resort, when the Philippines tiers have nothing more: Research Grade photos taken elsewhere, only of species
# confirmed in the Philippines by the presence rule (tools/presence.py, rule C8), at most WORLD_CAP waiting (loc world).
# Accepted IDs: Research Grade, or, in the Philippines only, the genus (or a taxon below it) confirmed by the one rule
# of every rank (confirmed_line: two people's current identifications at or below it, or the trusted expert's, EXPERTS,
# with nobody disagreeing; docs/decisions/2026-12-09-taxon-counts-when-confirmed.md). Abroad: Research Grade only.
# Each candidate records its ct: the deepest taxon confirmed on its observation along its t's line (ct_of), the level the
# player state reads it down to. confirmed_line, ct_of and confirm are every fetch tool's (fetch_fish, fetch_seaslugs,
# fish_refs, build_extra; photo_recheck reports the drift).
# Licences: CC0, CC BY, CC BY-NC, never share-alike (it would block a later commercial reuse), checked photo by photo.
# drop_share_alike takes the waiting share-alike candidates out of data/cand.json at each run (never one curation.json names);
# the share-alike photos already on the site are the admin's to keep or remove (admin To do › Share-alike), never here.
# Pierre's own observations are no part of those caps (rule P1, docs/decisions/2026-11-24-own-observations-everywhere.md):
# one read of his observations of every genus (own_pool), every one taken with every usable photo before the caps, the
# Key-only need and PER_OBS apply, on the fish's and the sea slugs' criteria for his own (own_take: identified at the
# genus or below, Research Grade or Needs ID; his photo even without a licence). They are a bonus outside every cap
# (rule P1, docs/decisions/2026-12-09-own-photos-bonus.md): none of his, waiting or in play, counts in a genus's room, its Dauin count
# (POOR) or the variety of the shortlist, so the other observers fill the room as if his were not there. --own: his only.
# Caps, so the pile to sort stays small: at most DAUIN_CAP Dauin observations waiting per genus, Philippines ones only
# while the genus has fewer than POOR Dauin photos, at most PH_CAP waiting. Each observation brings all its photos
# (PER_OBS guards against an odd one with dozens; a game question shows the views of one colony); sorting by view,
# quality and near-duplicates is the judging pass's (judging/BRIEF.md).
# Key-only genera (data.json "x" genera no game asks, tools/genera.py): a sheet and the Coral ID Key show at most
# CAP.sheet (core.js, 6) photos of a view, and only Colony and Close-up matter, so such a genus keeps at most as many
# observations waiting, over all sources, as the colonies it still lacks (key_need); one that lacks none gets nothing.
# Only waiting candidates count, so a re-run (GitHub Action after each publish) refills what the admin sorted. Lists them
# in data.json "cand"; the app ignores it, the admin approves candidates in admin.html. Run from the repo root.
# New candidates are not downloaded (r: 1 = shown straight from iNaturalist): only those the admin adds are, by
# tools/fetch_approved.py (GitHub Action on each curation.json publish), so the repo never stores rejected photos.
# --plan: offline, prints as JSON what a run would refill (new observations it may add per genus and source, and a
# Key-only genus's need) without asking iNaturalist; tests/fetch_local.test.js checks it.
# --tidy: offline, refills nothing: only puts back the photos the admin restored, drops the excluded photos and the waiting
# share-alike candidates, and re-splits data.json / data/cand.json (tidy(), which every refill ends with), so the lists follow
# a Publish without asking iNaturalist.
import json, math, re, sys, urllib.request
import inat  # the one paced, retried iNaturalist client (rule C7)
from collections import Counter
from datajson import load_all, dump_all, curated  # data.json + data/cand.json (candidates waiting live in data/cand.json)
from excluded import excluded, drop_excluded, restore_unexcluded, load_gone, save_gone, set_aside, SUG
from genera import key_only, cap_sheet
from presence import confirmed_species  # the presence rule, defined once
from taxonomy import inat_taxon  # the iNaturalist taxon of each genus, from tools/taxonomy.json
from rights import licence, rights_rank  # a photo's licence and its rights tie-break, as core.js licOf / rightsRank
import toward  # what counts toward a room, a cap or a level: autosort.js towardTarget, run by tools/toward.js
# The run's answers of that rule, by record: main primes every record of the files once (one Node call); a function
# primes what it reads, so a record new to the run costs one call per batch, and a test's records one call.
COUNTS = toward.Flags()
UA = {'User-Agent': inat.UA}
LIC = 'cc-by,cc-by-nc,cc0'  # never share-alike: cc-by-sa and cc-by-nc-sa left out
LICS = set(LIC.split(','))
# Trusted identifiers: `thamnasteroid` is by far the top identifier of stony corals in the
# Philippines; an observation whose identification by them is at the genus searched or below, with no other current
# identification disagreeing, is accepted in the Philippines tiers, as a genus-level community taxon is (gid).
EXPERTS = {'thamnasteroid'}
# The iNaturalist taxon searched for a genus is the one tools/taxonomy.json gives it (gen.<genus>.inat.id): no search by name, so no homonym guard (the Astrea snail and plant, the
# fire, blue and organ pipe corals off Scleractinia). A genus the file does not hold (new in data.json: run
# tools/taxonomy.py) or whose taxon is inactive is skipped and said so. Another taxon only by the admin's decision.
DAUIN = 'lat=9.19&lng=123.26&radius=40'
REGION_KM = 250  # the second ring around Dauin, then all the Philippines
REGION = f'lat=9.19&lng=123.26&radius={REGION_KM}'
DAUIN_CAP, PH_CAP, WORLD_CAP, PER_OBS = 15, 6, 6, 12
# One-off backlog runs, mainly for the genera that lack photos:
#   python3 tools/fetch_local.py --dauin 30 --ph 20 --ph-all [Genus...]
# --dauin / --ph raise the caps (observations waiting), --ph-all fetches Philippines candidates whatever the Dauin count.
USAGE = '''usage: python3 tools/fetch_local.py [Genus ...] [--plan | --tidy] [--own] [--dauin N] [--ph N] [--ph-all]
  no argument     refill the coral candidates from iNaturalist (every genus), then tidy and write data.json / data/cand.json
  Genus ...       only these genera (names as in data.json)
  --plan          offline: print what a run would refill, as JSON; nothing written
  --tidy          offline: only tidy the photo lists (restored and excluded photos, share-alike candidates)
  --own           Pierre's own observations only
  --dauin N       Dauin observations waiting per genus at most (default 15)
  --ph N          Philippines observations waiting at most (default 6)
  --ph-all        Philippines candidates whatever the Dauin count
  -h, --help      this usage, nothing is read, fetched or written'''
def flag(name, default):
    a = sys.argv
    return int(a[a.index(name) + 1]) if name in a else default
PHILIPPINES = 'place_id=6873'
POOR = 15  # fewer Dauin photos (site + candidates) than this: also fetch Philippines candidates
# iNaturalist slows clients down with HTTP 429 ("normal_throttling"). Every request goes through tools/inat.py
# (rule C7, shared by every iNaturalist tool): it waits PACE (1 s) after the last one and, on 429, 5xx or a network
# error, waits (Retry-After when given, else WAITS: 5, 15, 30, 60, 120 s) and tries again, failing only after the last.
# The searches below are one per genus and source on purpose: they are in votes order, and iNaturalist orders the
# observations of equal votes in no fixed way, so a search over several genera at once would not give each genus the
# same 200. The presence rule's counts are batched.


def get(u):
    return inat.get(u)


# API v2 (REE-122) answers only the fields asked: every observation field the rules below read (the same observations,
# fields and photo licences as v1 gave; the reply weighs about a fiftieth: 139 KB for 109 observations, v1 6.2 MB).
FIELDS = ('id,quality_grade,location,place_ids,community_taxon_id,identifications_most_agree,cached_votes_total,'
          'taxon.id,taxon.name,taxon.ancestor_ids,user.login,photos.id,photos.url,photos.license_code,photos.attribution,'
          'annotations.controlled_attribute_id,annotations.controlled_value_id,annotations.vote_score,'
          'identifications.current,identifications.vision,identifications.user.login,identifications.taxon.id,'
          'identifications.taxon.name,identifications.taxon.ancestor_ids')


OWN = 'ppericard'  # Pierre's iNaturalist login: his observations come in whatever the room (rule P1)
DAUIN_LL, DAUIN_KM = (9.19, 123.26), 40  # DAUIN, as the fish's tier_of reads it
DEAD = (17, 19)  # iNaturalist's annotation Alive or Dead: Dead (the fish's DEAD)


def own_pool(get, tids):
    """Every observation of Pierre's in the genus taxa `tids`, one search read to its end (a few hundred in all, 200 a
    request; rule C7): Research Grade or Needs ID, never captive, with a photo (its licence is checked photo by photo in
    own_take: his photo needs none). Each genus then takes its own from this one read, whatever its room: no per-genus
    search of his."""
    ids = ','.join(map(str, sorted(set(tids))))
    q = f'{inat.V2}observations?taxon_id={ids}&user_login={OWN}&quality_grade=research,needs_id&captive=false&photos=true&order_by=id&order=desc&per_page=200&fields={FIELDS}'
    out, below = [], None
    while ids:
        r = get(q + (f'&id_below={below}' if below else ''))['results']
        out += r
        if len(r) < 200: break
        below = min(o['id'] for o in r)
    return out


def own_place(o):
    """Where an observation was made: 'dauin' (within DAUIN_KM of Dauin), 'ph' (the Philippines) or 'world'."""
    try:
        la, lo = (float(x) for x in (o.get('location') or '').split(','))
    except ValueError:
        la = lo = None
    if la is not None:
        a, b = math.radians(DAUIN_LL[0]), math.radians(la)
        h = math.sin((b - a) / 2) ** 2 + math.cos(a) * math.cos(b) * math.sin(math.radians(lo - DAUIN_LL[1]) / 2) ** 2
        if 6371 * 2 * math.asin(math.sqrt(h)) <= DAUIN_KM: return 'dauin'
    return 'ph' if 6873 in (o.get('place_ids') or []) else 'world'


def own_take(pool, tid, usedp, confirmed=lambda: (), skip=lambda pid: False):
    """Pierre's own observations of the genus tid in `pool` (own_pool), as [(observation, its photos, loc)], whatever the
    genus's room, caps and waiting count (rule P1, docs/decisions/2026-11-24-own-observations-everywhere.md), as the
    fish's and the sea slugs' (fetch_fish.usable_obs): identified at the genus or below, Research Grade or Needs ID,
    whoever named it, in the Philippines; abroad (the one difference, rules P1 and C8) Research Grade of a species
    confirmed in the Philippines (confirmed() gives their taxon ids). EVERY photo with an accepted licence or none (his
    own: never share-alike nor ND) not taken yet (usedp, updated here: photo ids; skip(id): an excluded photo), never cut
    to PER_OBS. The caller records them; they are a bonus outside every cap (REE-412): they take no room from others."""
    out = []
    for o in pool:
        if (o.get('user') or {}).get('login') != OWN or not in_genus(o.get('taxon'), tid):
            continue
        if any((a.get('controlled_attribute_id'), a.get('controlled_value_id')) == DEAD and (a.get('vote_score') or 0) >= 0 for a in o.get('annotations') or []):
            continue  # annotated Dead (Alive or Dead: Dead), as the fish's usable_obs; a down-voted annotation does not count
        loc = own_place(o)
        if loc == 'world' and not (accepted(o, tid, loc) and {(o.get('taxon') or {}).get('id'), *((o.get('taxon') or {}).get('ancestor_ids') or [])} & set(confirmed())):
            continue
        P = [ph for ph in o['photos'] if (photo_ok(ph) or not ph.get('license_code')) and str(ph['id']) not in usedp and not skip(ph['id'])]
        if P:
            usedp.update(str(ph['id']) for ph in P)
            out.append((o, P, loc))
    return out


def dauin_count(x, cand, gone=lambda f: False):
    """Dauin photos of a genus for POOR: those of its views x (data.json) taken near Dauin, and its candidates near Dauin
    still in the files (gone(f): rejected, sent away or excluded). Pierre's own count in neither, in play or waiting: they
    are a bonus outside every cap (rule P1, REE-412), so a genus he photographed still looks for others in the
    Philippines as if his were not there (COUNTS: autosort.js towardTarget). tools/cand_gaps.py counts the same."""
    COUNTS.prime([*(p for L in x['views'].values() for p in L), *cand])
    site = sum(p.get('loc') == 'dauin' and COUNTS(p) for L in x['views'].values() for p in L)
    return site + sum(p.get('loc') == 'dauin' and COUNTS(p) and not gone(p['f']) for p in cand)


def cand_record(g, o, ph, loc):
    """The candidate of genus g for photo ph of observation o, found in `loc` (data.json "cand"'s fields); ct: the deepest
    taxon confirmed along its t's line (ct_of; none: nothing beyond the acceptance's genus), which the player state reads
    it down to (core.js stateTaxon). The genus's name is g's (its taxon in tools/taxonomy.json); another ancestor no
    identification names is asked for its name (taxon_names)."""
    t = o['taxon']['name']
    k, line = ct_line(o, t)
    known = {**named(o), **({inat_taxon(g, 'coral'): g} if inat_taxon(g, 'coral') else {})}
    ct = ct_of(o, t, {**known, **(taxon_names(get, [k[-1]]) if k and k != line and k[-1] not in known else {})})
    return dict(f=f'{g.lower()}-cand-{ph["id"]}', a=ph['attribution'], lic=ph['license_code'] or 'own', o=f'https://www.inaturalist.org/observations/{o["id"]}', t=t, **({'ct': ct} if ct else {}), own=o['user']['login'] == OWN, loc=loc, src=ph['url'].replace('square', 'original'), r=1, **({} if o['quality_grade'] == 'research' else {'gid': 1}))


def tie_key(o, P, rank):
    """The last keys of an observation in the shortlist (main): Research Grade before the genus-level and expert IDs (the
    order main lists them in; Codex review #742), then its votes (iNaturalist's order, most first), then its rights
    (rights_rank of its best photo P: an open licence or Pierre's own first; Pierre, 2026-11-08, Q270: a tie-break only),
    then its place in the list. An observation without a votes count keeps its place (rank), as before."""
    own = (o.get('user') or {}).get('login') == 'ppericard'
    v = o.get('cached_votes_total')
    best = min(rights_rank({'lic': ph.get('license_code'), 'own': own}) for ph in P)
    grade = 0 if o.get('quality_grade') == 'research' else 1
    return (grade, -v, best, rank) if isinstance(v, int) else (grade, rank, best, rank)


def share_alike(p):
    """A share-alike photo (CC BY-SA, CC BY-NC-SA): no longer accepted for corals (Pierre, 2026-11-05)."""
    return (licence(p) or '').endswith('-sa')


def drop_share_alike(d, keep):
    """Takes the waiting share-alike candidates out of d['cand'], except those curation.json names (keep:
    datajson.curated(), e.g. a candidate Pierre added) and those Pierre restored from Excluded (restored: 1,
    excluded.py restore_unexcluded). Returns the photo ids dropped."""
    gone = []
    for g, L in list((d.get('cand') or {}).items()):
        k = [p for p in L if p['f'] in keep or p.get('restored') or not share_alike(p)]
        gone += [p['f'] for p in L if p not in k]
        if k: d['cand'][g] = k
        else: del d['cand'][g]
    return gone


def in_genus(t, tid):
    """Taxon t is the genus tid or below it."""
    t = t or {}
    return t.get('id') == tid or tid in (t.get('ancestor_ids') or [])


# genus_ok and expert_ok (a genus-level community taxon; the trusted expert's undisputed identification) gave way to
# the one rule of every rank, confirmed_line (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md): its expert
# reads a disagreement as expert_ok did (off the expert's line of descent), its two people stand for the community taxon.


BINOM = re.compile(r'^[A-Z][a-z-]+ [a-z][a-z.-]*( |$)')


def binom(name):
    """The species a taxon name names: its genus and epithet ('Acropora florida', a subspecies' first two words), '' for a
    genus or above (core.js binomOf)."""
    name = name if isinstance(name, str) else ''
    return ' '.join(name.split(' ')[:2]) if BINOM.match(name) else ''


def chain(t):
    """The line of taxon t: its ancestors' ids, root first, then its own; [] for a taxon without an id."""
    if not isinstance(t, dict) or t.get('id') is None:
        return []
    return [x for x in (t.get('ancestor_ids') or []) if x != t['id']] + [t['id']]


def on_line(a, b):
    """Two lines (chain) on one line of descent: one is the start of the other."""
    n = min(len(a), len(b))
    return a[:n] == b[:n]


def common(a, b):
    """The line two lines share: their deepest common taxon's (root first)."""
    n = 0
    while n < min(len(a), len(b)) and a[n] == b[n]:
        n += 1
    return a[:n]


def who(i):
    return ((i.get('user') or {}).get('login') or '').lower()


def confirmed_line(o):
    """The line (chain) of the deepest taxon confirmed on iNaturalist observation o, [] when none is: the one rule of
    every subject, at every rank (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md). A taxon is confirmed when
      - the observation is Research Grade at it (its taxon, or a taxon below it);
      - at least two people's current identifications are at it or below it (their deepest common taxon);
      - a trusted expert's (EXPERTS) current identification is at it or below it, with no current identification off
        its line (an expert's identification below a disagreement confirms the deepest taxon nobody disputes); an
        identification chosen from iNaturalist's computer-vision suggestion (vision: true) is no disagreement there,
        while it counts as its person among the two people (Pierre, 2026-12-09 13:18 Manila).
    The deepest of these; when they do not lie on one line, their deepest common taxon. Pierre's own identification is
    one person's (his observation enters the game at its unit all the same: rule P1, the acceptance's floor, accepted).
    Missing data confirms nothing: an identification counts only when it says it is current and gives its taxon, and one
    whose currency or taxon is not given counts as a disagreement."""
    if not isinstance(o, dict):
        return []
    ids = [i for i in (o.get('identifications') or []) if isinstance(i, dict) and i.get('current') is not False]
    people = {}  # one current identification per person: (its line, chosen from the vision suggestion)
    for i in ids:
        c = chain(i.get('taxon'))
        if i.get('current') is True and who(i) and c:
            people.setdefault(who(i), (c, i.get('vision') is True))
    cands = [(chain(o.get('taxon')), False)] if o.get('quality_grade') == 'research' else []  # (line, by vision alone)
    P = list(people.items())
    cands += [(common(a[1][0], b[1][0]), a[1][1] and b[1][1]) for k, a in enumerate(P) for b in P[k + 1:]]
    ex = []
    for w, (e, _) in P:
        if w in EXPERTS:
            # an identification taken from iNaturalist's computer-vision suggestion (vision: true) never blocks the expert;
            # one made without it, or that does not say (vision absent), does
            others = [chain(i.get('taxon')) for i in ids if who(i) != w and i.get('vision') is not True]
            ex.append(e[:next((n for n in range(len(e), 0, -1) if all(x and on_line(x, e[:n]) for x in others)), 0)])
    # A line two people confirm by the vision suggestion alone never overrides the expert's: off his line, it is left
    # out (Pierre, 2026-12-09 13:18: the expert wins over vision-based disagreements, whatever their number).
    cands = [c for c, v in cands if c and not (v and any(x and not on_line(c, x) for x in ex))] + [x for x in ex if x]
    if not cands:
        return []
    best = max(cands, key=len)
    if all(on_line(best, c) for c in cands):
        return best
    out = cands[0]
    for c in cands[1:]:
        out = common(out, c)
    return out


def confirmed_in(o, tid):
    """The taxon tid is confirmed on observation o along its own taxon's line (confirmed_line): the game's acceptance of
    a genus-level unit (ph_ok)."""
    return tid in common(confirmed_line(o), chain(o.get('taxon'))) if isinstance(o, dict) else False


def named(o):
    """{taxon id: name} of the taxa observation o names (its own and its identifications')."""
    out = {}
    for t in [(o or {}).get('taxon')] + [i.get('taxon') for i in (o or {}).get('identifications') or [] if isinstance(i, dict)]:
        if isinstance(t, dict) and t.get('id') is not None and t.get('name'):
            out.setdefault(t['id'], t['name'])
    return out


def ct_line(o, name):
    """(the line of the deepest confirmed taxon on the line of the taxon `name` names, that line) on observation o: the
    taxon a photo record names (its t) is the observation's or one of its identifications'; ([], []) when o names none so
    (a record whose name iNaturalist no longer gives: nothing is confirmed on it)."""
    if not isinstance(o, dict) or not isinstance(name, str) or not name:
        return [], []
    for t in [o.get('taxon')] + [i.get('taxon') for i in o.get('identifications') or [] if isinstance(i, dict)]:
        if isinstance(t, dict) and t.get('name') == name and chain(t):
            line = chain(t)
            return common(confirmed_line(o), line), line
    return [], []


def ct_of(o, name, names=None):
    """A photo record's ct: the name of the deepest confirmed taxon (confirmed_line) on the line of its taxon `name` (its t),
    '' when none is or its name is not known (names: {taxon id: name} besides those o names). Research Grade at that very
    taxon needs no identification (the fish's and the sea slugs' searches ask none)."""
    if not isinstance(o, dict) or not isinstance(name, str) or not name:
        return ''
    if o.get('quality_grade') == 'research' and (o.get('taxon') or {}).get('name') == name:
        return name
    k, line = ct_line(o, name)
    if not k:
        return ''
    if k == line:
        return name
    return {**named(o), **(names or {})}.get(k[-1]) or ''


# What confirmed_line reads of an observation asked by id (confirm).
CT_FIELDS = ('id,quality_grade,taxon.id,taxon.name,taxon.ancestor_ids,identifications.current,identifications.vision,identifications.user.login,'
             'identifications.taxon.id,identifications.taxon.name,identifications.taxon.ancestor_ids')
OBS_NUM = re.compile(r'^(?:https?://(?:www\.)?inaturalist\.org/observations/)?(\d+)$')


def put_ct(p, ct):
    """Sets photo record p's ct (right after t), or takes it off for '' (and the former cs), in place; True when p changed."""
    if p.get('ct', '') == (ct or '') and 'cs' not in p and (ct or 'ct' not in p):
        return False
    items = [(k, v) for k, v in p.items() if k not in ('ct', 'cs')]
    p.clear()
    for k, v in items:
        p[k] = v
        if k == 't' and ct:
            p['ct'] = ct
    if ct and 'ct' not in p:
        p['ct'] = ct
    return True


def taxon_names(get, ids):
    """{taxon id: name} of iNaturalist taxa, 30 a request (/v2/taxa; rule C7)."""
    out, ids = {}, sorted({int(i) for i in ids})
    for k in range(0, len(ids), 30):
        d = get(f'{inat.V2}taxa/{",".join(map(str, ids[k:k + 30]))}?per_page=30&fields=id,name') or {}
        out.update({t['id']: t['name'] for t in d.get('results') or [] if t.get('id') is not None and t.get('name')})
    return out


def confirm(get, records, every=False):
    """ct on iNaturalist photo records, as ct_of reads their observation now, asked by id (CT_FIELDS, inat.OBS_PAGE a
    request through get: rule C7; an ancestor's name by /v2/taxa when no identification names it). Only records whose o
    is an iNaturalist observation and that name a taxon (t); every=False: only those whose t is not wholly confirmed (ct
    is not t: a fetch's new records its search could not confirm, as Pierre's own Needs ID observations: the fish's and
    the sea slugs' searches ask no identification). A record whose observation iNaturalist does not return loses its ct
    (missing data confirms nothing). Returns {'asked': observations, 'whole': records with ct = t, 'part': ct above t,
    'none': no ct, 'gone': observation not returned}."""
    todo = [p for p in records if isinstance(p, dict) and isinstance(p.get('t'), str) and p['t']
            and OBS_NUM.match(str(p.get('o') or '')) and (every or p.get('ct') != p['t'])]
    obs = sorted({OBS_NUM.match(str(p['o'])).group(1) for p in todo}, key=int)
    got = {}
    for i in range(0, len(obs), inat.OBS_PAGE):
        B = obs[i:i + inat.OBS_PAGE]
        d = get(f'{inat.V2}observations?id={",".join(B)}&per_page={inat.OBS_PAGE}&fields={CT_FIELDS}') or {}
        for o in d.get('results') or []:
            got[str(o.get('id'))] = o
    need = set()
    for p in todo:
        o = got.get(OBS_NUM.match(str(p['o'])).group(1))
        k, line = ct_line(o, p['t'])
        if k and k != line and k[-1] not in named(o):
            need.add(k[-1])
    names = taxon_names(get, need) if need else {}
    out = {'asked': len(obs), 'whole': 0, 'part': 0, 'none': 0, 'gone': 0}
    for p in todo:
        o = got.get(OBS_NUM.match(str(p['o'])).group(1))
        ct = ct_of(o, p['t'], names) if o is not None else ''
        put_ct(p, ct)
        out['whole' if ct == p['t'] else 'part' if ct else 'none'] += 1
        out['gone'] += o is None
    return out


def ph_ok(o, tid):
    """An observation the Philippines tiers accept for genus tid: Research Grade, or Needs ID with the genus or a taxon
    below it confirmed on it (confirmed_in: two people, or the trusted expert with nobody disagreeing), its taxon in the
    genus. One evaluation with the photo's ct (docs/decisions/2026-12-09-taxon-counts-when-confirmed.md)."""
    return o.get('quality_grade') == 'research' or (o.get('quality_grade') == 'needs_id' and in_genus(o.get('taxon'), tid)
                                                    and confirmed_in(o, tid))


def accepted(o, tid, loc):
    """The identification a tier accepts for genus tid: the Philippines tiers (dauin, ph) take what ph_ok takes; abroad
    (loc world) takes Research Grade only. Pierre's own observation in the Philippines tiers is accepted whatever its
    grade and agreement (the fish's and the sea slugs' rule for him; the caller checks the genus: in_genus). main and
    own_take use it, and tools/photo_recheck.py asks it again of a photo in play."""
    if loc != 'world' and (o.get('user') or {}).get('login') == OWN:
        return True
    return o.get('quality_grade') == 'research' if loc == 'world' else ph_ok(o, tid)


def photo_ok(ph):
    """A photo with an accepted licence (checked photo by photo: one observation may mix licences)."""
    return (ph.get('license_code') or '').lower() in LICS


def kept_views(g, G, cur):
    """A Key-only genus's Colony and Close-up views: wide + medium, or wide + macro for a 2-level genus (curation lv,
    else data.json levels), whose macro photos are its close-ups (admin.js label, capViews)."""
    lv = ((cur.get('genera') or {}).get(g) or {}).get('lv') or (2 if G[g].get('levels') == 2 else 3)
    return ('wide', 'macro') if lv == 2 else ('wide', 'medium')


def colonies(g, G, cand, cur, excl=lambda f: False):
    """{view: distinct colonies (observations)} of genus g's photos as the admin's gamePool counts them (Codex review
    #390: one rule, mirrored here): data.json views, moved (curation move) and the candidates Pierre added (curation
    add, whichever genus list holds them), with "Not this genus" (curation out) applied both ways; without hidden,
    excluded, sheet-only (curation use 'ref'), extra, several-corals or coral skeleton (skel, rule P6) photos. Views as admin.js
    viewOf: a genus switched to 2 levels by curation (lv) has its medium photos join wide, a genus with 2 levels in
    data.json keeps them apart. A colony photo counts whatever its growth form (REE-366). Only colonies toward the cap
    count (COUNTS: autosort.js towardTarget through tools/toward.py; never Pierre's own), as the admin's cell does (admin.js covCell cap; rule P1,
    docs/decisions/2026-12-09-own-photos-bonus.md): what key_need and the Key-only full test compare with the cap."""
    gens = cur.get('genera') or {}
    k = gens.get(g) or {}
    hide, move, add, out = set(k.get('hide') or []), k.get('move') or {}, k.get('add') or {}, k.get('out') or {}
    ref = {f for f, u in (cur.get('use') or {}).items() if u == 'ref'}
    merge = kept_views(g, G, cur)[1] == 'macro' and G[g].get('levels') != 2
    got = []  # (view, photo): every photo of the genus as curated, before the game filters
    def put(p, v, mv=move):
        v = mv.get(p['f'], v)
        got.append(('wide' if merge and v == 'medium' else v, p))
    for v, L in (G[g].get('views') or {}).items():
        for p in L:
            if p['f'] not in out: put(p, v)
    for L in cand.values():
        for p in L:
            if p['f'] in add and p['f'] not in out: put(p, add[p['f']])
    for m, km in gens.items():
        if m == g or m not in G: continue
        sent = {f for f, t in (km.get('out') or {}).items() if t == g}
        if not sent: continue
        for v, L in (G[m].get('views') or {}).items():
            for p in L:
                if p['f'] in sent: put(p, v, km.get('move') or {})
        madd = km.get('add') or {}
        for L in cand.values():
            for p in L:
                if p['f'] in sent and p['f'] in madd: put(p, madd[p['f']], {})
    by = {}
    COUNTS.prime(p for _, p in got)
    for v, p in got:
        if p.get('multi') or p.get('extra') or p.get('skel') or not COUNTS(p) or p['f'] in hide or p['f'] in ref or excl(p['f']): continue
        by.setdefault(v, set()).add(p.get('o') or p['f'])
    return {v: len(s) for v, s in by.items()}


def key_need(g, G, cand, cur, excl=lambda f: False, cap=None):
    """Colonies a Key-only genus still lacks: cap (core.js CAP.sheet) per Colony and Close-up view, minus those it has.
    Those it has are the other observers' colonies, as the admin's cap counts a cell (colonies): Pierre's own, in play or
    waiting, count in no cap (REE-412)."""
    cap = cap_sheet() if cap is None else cap
    have = colonies(g, G, cand, cur, excl)
    return sum(max(0, cap - have.get(v, 0)) for v in kept_views(g, G, cur))


def room(cap, waiting_here, need=None, waiting_all=0):
    """New observations a run may add for one genus and source: up to the source's cap of observations waiting; for a
    Key-only genus (need not None) also no more, over all sources, than the colonies it lacks."""
    r = cap - waiting_here
    return r if need is None else min(r, need - waiting_all)


def tidy(d, gone=None):
    """Brings the photo lists in line with curation.json, offline: puts back the photos Pierre restored (un-excluded in
    admin Genera › Excluded) from data/excluded.json, drops the photos he excluded (tools/excluded.py drop_excluded: from every
    list, candidates included, each kept in data/excluded.json; the auto-sort's exclusions keep their candidate entry, for its
    Undo), then the waiting share-alike candidates. dump_all then splits the candidates: data.json keeps those
    curation.json uses, data/cand.json the others. Every refill ends with it; --tidy runs it alone. gone: data/excluded.json
    "photos" (read and written here when not given)."""
    own = gone is None
    if own: gone = load_gone()
    back, held = restore_unexcluded(d, gone)
    if back: print('restored (no longer excluded):', ', '.join(back))
    if held: print('not excluded any more, held in data/excluded.json (its file is not in img/, or its genus left):', ', '.join(held))
    drop_excluded(d, gone)  # first, so an excluded share-alike candidate is kept too, for a Restore
    sa = drop_share_alike(d, curated())
    if sa: print('share-alike candidates dropped:', len(sa))
    if own: save_gone(gone)
    return d


def main():
    import cliargs  # strict arguments (REE-385): --help exits 0, an unknown argument exits 2, before iNaturalist, any read or write
    pos, given, vals = cliargs.parse(sys.argv[1:], USAGE, flags=('--ph-all', '--plan', '--tidy', '--own'), valued=('--dauin', '--ph'))
    for k, v in vals.items():
        if not v.isdigit(): cliargs.usage_error(USAGE, f'{k} needs a whole number, not {v!r}')
    DAUIN_CAP_, PH_CAP_ = flag('--dauin', DAUIN_CAP), flag('--ph', PH_CAP)
    PH_ALL = '--ph-all' in given
    PLAN = '--plan' in given
    d = load_all()
    if '--tidy' in given:
        if pos or vals or given - {'--tidy'}: cliargs.usage_error(USAGE, '--tidy stands alone: no genus and no other option')
        # Offline, no iNaturalist: the Candidate photos workflow runs it last, before its commit, so a Publish with
        # exclusions or un-added candidates leaves data.json and data/cand.json consistent.
        dump_all(tidy(d))
        print('photo lists tidied')
        return
    # The Coral Finder's extra genera (data.json x, tools/build_extra.py) get candidates too.
    GEN = {**d['gen'], **((d.get('x') or {}).get('gen') or {})}
    KEY_ONLY = set(key_only(d))
    ONLY = set(pos)
    if ONLY - set(GEN): cliargs.usage_error(USAGE, f'Unknown genus: {", ".join(sorted(ONLY - set(GEN)))}')
    used = {p.get('o') for g in GEN.values() for L in [*g['views'].values(), *(g.get('more') or {}).values()] for p in L}
    usedp = {re.sub(r'\D', '', p['f'].split('-')[-1]) for g in GEN.values() for L in [*g['views'].values(), *(g.get('more') or {}).values()] for p in L}
    cand = d.get("cand") or {}
    # Every record of the files, asked of the one rule at once (one Node call: COUNTS, tools/toward.py).
    COUNTS.prime([*(p for g in GEN.values() for L in g['views'].values() for p in L), *(p for L in cand.values() for p in L)])
    usedp |= {p['f'].split('-')[-1] for L in cand.values() for p in L}
    # A photo the admin restored comes back under its own name at the end (tidy), never as a new candidate.
    usedp |= {re.sub(r'\D', '', f.split('-')[-1]) for f in load_gone()}
    # The admin's decisions on candidates (curation.json): added, rejected (seen 'cand:f'), sent to another genus, excluded.
    CUR = json.load(open('curation.json'))
    ADDED = {f for k in (CUR.get('genera') or {}).values() for f in (k.get('add') or {})}
    GONE = {f for k in (CUR.get('genera') or {}).values() for f in (k.get('out') or {})} | {k[5:] for k in (CUR.get('seen') or {}) if k.startswith('cand:')}
    # Candidates still waiting for the admin: the caps count only these, so each run refills what he has sorted.
    # Pierre's own are a bonus outside every cap (rule P1, REE-412): never waiting in a room, nor in the Dauin count.
    waiting = lambda p: p['f'] not in ADDED and p['f'] not in GONE and not excluded(p['f']) and not set_aside(p['f']) and not p.get('skel') and COUNTS(p)
    def dauin_n(g):
        return dauin_count(GEN[g], cand.get(g, []), lambda f: f in GONE or excluded(f))
    # Observations waiting for genus g: from one source (loc) or all.
    # A Key-only genus's candidates guessed to be in a view it does not keep (Corallites) are not shown (admin.js
    # candQueue, capViews): they do not count as waiting either, or they would hold the room.
    # Nor do those of a view that already has its colonies: admin.js candQueue marks them full and
    # hides them, and they would hold the room another view lacks.
    HAVE, CAPS = {}, cap_sheet()
    def shown(g, p):
        if g not in KEY_ONLY: return True
        v = (SUG.get(p['f']) or {}).get('v') or p.get('vg')
        keep = kept_views(g, GEN, CUR)
        if keep[1] == 'macro' and v == 'medium': v = 'wide'
        if not v: return True
        if g not in HAVE: HAVE[g] = colonies(g, GEN, cand, CUR, excluded)
        return v in keep and HAVE[g].get(v, 0) < CAPS
    def waiting_obs(g, loc=None):
        COUNTS.prime(cand.get(g, []))  # the records this run added to the genus: one call for them, none otherwise
        return {p.get('o') for p in cand.get(g, []) if (loc is None or p.get('loc') == loc) and waiting(p) and shown(g, p)}
    need = lambda g: key_need(g, GEN, cand, CUR, excluded) if g in KEY_ONLY else None
    def room_for(g, where):
        loc = 'dauin' if where == DAUIN else 'world' if where == 'world' else 'ph'
        if where != DAUIN and dauin_n(g) >= POOR and not PH_ALL: return loc, 0
        return loc, room({'dauin': DAUIN_CAP_, 'ph': PH_CAP_, 'world': WORLD_CAP}[loc], len(waiting_obs(g, loc)), need(g), len(waiting_obs(g)))
    if PLAN:
        # drop: waiting share-alike candidates a run would take out of data/cand.json (drop_share_alike), shown only when some.
        keep = curated()
        drop = Counter(g for g, L in cand.items() for p in L if p['f'] not in keep and not p.get('restored') and share_alike(p))
        print(json.dumps({g: {'keyonly': g in KEY_ONLY, 'need': need(g), **{k: max(0, r) for k, r in (room_for(g, w) for w in (DAUIN, PHILIPPINES))}, **({'drop': drop[g]} if drop[g] else {})} for g in GEN if not ONLY or g in ONLY}))
        return
    # Pierre's own observations of every genus, one read (own_pool), taken whatever the genus's room, caps and Key-only need
    # (rule P1: every one that meets the usual criteria, with every usable photo; a bonus outside every cap, REE-412: the
    # others fill the room as if his were not there). --own: his alone, no other search.
    TIDS = {g: inat_taxon(g, 'coral') for g in GEN if not ONLY or g in ONLY}
    POOL = own_pool(get, [t for t in TIDS.values() if t])
    for g in GEN:
        if ONLY and g not in ONLY: continue
        tid = TIDS[g]
        if not tid: print(g, 'has no active iNaturalist taxon in tools/taxonomy.json (run python3 tools/taxonomy.py): skipped'); continue
        def confirmed(tid=tid, memo={}):  # the species of the genus confirmed in the Philippines: asked once, only for an observation abroad
            if 'sp' not in memo: memo['sp'] = list(confirmed_species(get, tid, 'coral', '&captive=false'))
            return memo['sp']
        mine_ = own_take(POOL, tid, usedp, confirmed, lambda i: excluded(photo_id=i))
        for o, P, loc in mine_:
            for ph in P: cand.setdefault(g, []).append(cand_record(g, o, ph, loc))
        if mine_: print(g, "Pierre's own:", len(mine_), 'observations,', sum(len(P) for _, P, _ in mine_), 'photos')
        if '--own' in sys.argv: continue
        if need(g) == 0:
            print(g, 'enough for a Key-only genus, not refilled'); continue
        # The region around Dauin fills the Philippines room first; the whole country only takes what room is left.
        ph_room = 0
        for where in (DAUIN, REGION, PHILIPPINES, 'world'):
            loc, r = room_for(g, where)
            if where == 'world':
                if ph_room <= 0: continue  # the Philippines still had candidates: no need to look further
                # Only species the presence rule confirms in the Philippines (tools/presence.py, rule C8).
                sp = sorted(confirmed_species(get, tid, 'coral', '&captive=false'))
                if not sp: continue  # no species confirmed in the Philippines: nothing from abroad
                where = f'taxon_id={",".join(map(str, sp))}&not_in_place=6873'
            if r <= 0: continue
            out = cand.setdefault(g, [])
            W = waiting_obs(g, loc)  # observations already waiting
            q = where if loc == 'world' else f'taxon_id={tid}&{where}'
            grade = 'research' if loc == 'world' else 'research,needs_id'  # abroad: species-level IDs only
            res = get(f'{inat.V2}observations?{q}&quality_grade={grade}&captive=false&photos=true&photo_license={LIC}&order_by=votes&per_page=200&fields={FIELDS}')
            obs, more = res['results'], res.get('total_results', 0) > len(res['results'])
            # Research Grade first, then genus-level community IDs and expert IDs (votes order within each); abroad
            # Research Grade only (the query asks for nothing else).
            obs = [o for o in obs if o['quality_grade'] == 'research'] + [o for o in obs if o['quality_grade'] != 'research' and accepted(o, tid, loc)]
            # Shortlist that varies: pick one by one the observation whose species and observer are least represented
            # so far (votes order breaks ties), and take all its photos. Between observations of as many votes, one with an
            # open licence (CC0, CC BY) or the admin's own before CC BY-NC (tie_key: rights_rank of its best photo, a
            # tie-break only), then the votes order. Pierre's own come by own_take alone, never through this room, and his
            # species do not count in the variety (REE-412: as if his were not there).
            pool = []
            for rank, o in enumerate(obs):
                if (o.get('user') or {}).get('login') == OWN: continue
                P = [ph for ph in o['photos'] if photo_ok(ph) and str(ph['id']) not in usedp and not excluded(photo_id=ph['id'])][:PER_OBS]
                if P: pool.append((o, P, tie_key(o, P, rank)))
            n = Counter()
            COUNTS.prime(out)
            for p in out:
                if COUNTS(p): n['t', p.get('t')] += 1
            while pool and r > 0:
                o, P, _k = min(pool, key=lambda x: (n['t', x[0]['taxon']['name']], n['u', x[0]['user']['login']], x[2]))
                pool = [x for x in pool if x[0]['id'] != o['id']]
                url = f'https://www.inaturalist.org/observations/{o["id"]}'
                n['t', o['taxon']['name']] += 1; n['u', o['user']['login']] += 1
                # An observation already waiting (more of its photos) is not a new one: only new observations use the room.
                if url not in W: W.add(url); r -= 1
                for ph in P:
                    usedp.add(str(ph['id']))
                    out.append(cand_record(g, o, ph, loc))
            # Room the whole country could not fill, from ALL its observations: when the one page read is not all of them,
            # later pages may still hold some, so nothing from abroad.
            if where == PHILIPPINES: ph_room = 0 if more else r
        if g in cand and not cand[g]: del cand[g]
        print(g, len(cand.get(g, [])))
    d['cand'] = cand
    tidy(d)
    dump_all(d)
    print('total', sum(map(len, d.get('cand', {}).values())))


if __name__ == '__main__':
    main()
