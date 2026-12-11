# Builds data.json "x": genera that are NOT on the IMR slate but are in the Coral Finder 2022 book AND present at Dauin
# (the IMR list is not exhaustive; rare genera can turn up on dives or photos). Shown only in the
# Identify > Coral ID Key (on by default, switch in ⚙), never in games, quizzes, progress or the Genera pages.
# Presence at Dauin: at least one iNaturalist observation within 40 km of Dauin that is Research Grade,
# or that 2+ people identified to this genus independently. Every text gives the facts of the Coral Finder book
# page(s) cited in "pages", in the app's own words (tools/apply_book_rewrite.py, tests/booktext.test.js: no 5-word run
# of the old near-book wording); boxes come from the book's A-Z index pages placed in the front-page key ranges.
# Photos: iNaturalist, open licences, Dauin first then the Philippines, shown straight from iNaturalist (r: 1).
# Run from the repo root: python3 tools/build_extra.py
# iNaturalist through tools/inat.py (rule C7): about one request a second, the project's User-Agent, 429 / 5xx retried;
# the genera's families in one request per 30 taxa.
import json
import inat
from datajson import dump  # the one data.json layout (one genus per line)
from genera import genus_id  # a genus's unit id (data.json keys, look, leaf lists)
from fetch_local import LIC, photo_ok  # accepted licences, never share-alike
from fetch_local import ct_of  # ct: the deepest taxon confirmed on the photo's observation, read by the player state
DAUIN, PH = 'lat=9.19&lng=123.26&radius=40', 'place_id=6873'
get = inat.get

# genus: (A-Z index pages, traits, criteria after the book in our own words, two short ID tips). Traits use the site's clue ids
# (sizes = Coral Finder box thresholds; walls = IMR slide 14 wording, set from the book's text).
X = {
 'Euphyllia': ([13, 70, 72], ['s3', 'plo', 'polyp'], ['Colony of stalked corallites (phaceloid) branching from a shared base, with separate walls.', 'Corallites 15-30 mm, septa clean and smooth, often hidden by tentacles.', 'Day tentacles are simple tubes (anemone-like); Fimbriaphyllia has more complex tentacle tips.'], ['Stalked corallites, separate walls', 'Simple tube tentacles by day']),
 'Fimbriaphyllia': ([13, 70, 72], ['s3', 'plo', 'mea', 'polyp'], ['Grows as meandering valleys (flabello-meandroid) or on stalks (phaceloid); each corallite keeps its own wall.', 'Tentacle tips complex: anchor / hammer shaped, or bubble-covered branchlets.', 'Euphyllia has simple tubular tentacles.'], ['Meandering or stalked, separate walls', 'Anchor, hammer or bubbly tentacle tips']),
 'Isopora': ([10, 45, 75], ['s1', 'axial'], ['Shape shifts with wave exposure, from columns and branches to ridges and, where roughest, thin crusts.', 'Usually a telling cream-brown; the surface is a jumble of small round corallites, 1-2 mm.', 'Axial corallites, if any, are faint and may come several together; a close relative of Acropora.'], ['Cream-brown, jumbled 1-2 mm corallites', 'Weak axial corallites, sometimes several']),
 'Leptoseris': ([16, 44, 52, 57, 59], ['none'], ['Flat fronds that fork, twisted tangles, or plates.', 'Corallites on a single face of each frond (unifacial), joined by smooth septo-costae and often leaning towards the edge.', 'In Pavona cactus both faces of a frond carry corallites; Leptoseris has fewer.'], ['Leafy fronds, corallites on one side only', 'Sparser than Pavona']),
 'Zoopilus': ([66], ['s3', 'solo', 'mouth'], ['A colony resting free on the seabed: fragile, uneven thin sheets or domes reaching 70 cm.', 'Corallites hard to make out; septal teeth tall; septo-costae often cross at right angles.', 'The skeleton is light and brittle and often lies in heaps of stacked broken pieces.'], ['Thin free-living sheets, corallites obscure', 'Fragile, in overlapping fragments']),
 'Polyphyllia': ([65], ['s3', 'solo', 'mouth', 'polyp'], ['Colonial, free-living, strongly arched elongate or domed plates (up to 30 cm).', 'Daytime extended tentacles (1 cm) give a hairy / shaggy look.', 'Retracted: petal-like septa and regularly spaced mouths.'], ['Free-living, arched and hairy by day', 'Many regularly spaced mouths']),
 'Sandalolitha': ([66], ['s3', 'solo', 'mouth'], ['A colony lying loose, round, oval or uneven, up to 40 cm; the skeleton is heavy with thick walls, its dome high or low.', 'Corallites 0.5-1 cm, close together, subtly inclined to the margin; septal teeth coarse and blunt.', 'Heavier than Halomitra, with closer corallites.'], ['Heavy free-living dome', 'Close corallites, coarse blunt teeth']),
 'Heliopora': ([77], ['s1'], ['Not a true hard coral: blue coral (soft coral with a skeleton).', 'Blades or thin clubs edged white along the top; each 1 mm corallite sits in a ring of tinier pores.', 'White or see-through polyps, 8 feathery tentacles; brownish-grey tissue often hides the blue skeleton.'], ['Blue coral: blue skeleton', 'Blades or clubs, white margins']),
 'Millepora': ([78], ['s1'], ['Not a true hard coral: fire coral (hydrozoan), it stings.', 'Massive with Porites-like nodules, or branching, plates, blades, pillars or crusts.', 'Smooth surface with extremely small pores (< 1 mm) and fine erect "hairs"; typically mustard yellow-brown with pale edges.'], ['Fire coral: mustard colour, pale edges', 'Smooth, pores barely visible, fine hairs']),
 'Tubipora': ([77], ['polyp'], ['Not a true hard coral: organ pipe coral (soft coral with a skeleton).', 'Masses or thick crusts of upright tubes tied together by flat cross-plates; each polyp has 8 feathery tentacles.', 'The red skeleton is usually covered and shows once the polyps pull back.'], ['Organ pipe: red tube skeleton', '8 feathery tentacles']),
 'Pleuractis': ([64], ['s3', 'solo'], ['Solitary mushroom coral with variable traits.', 'Septa trace wavy lines across the surface; septal teeth small.', 'Unattached oval with a central arch, or attached with distorted septa; Lobactis has more prominent tentacular lobes.'], ['Mushroom, wavy septa', 'Small septal teeth']),
 'Oxypora': ([46, 54, 58, 70], ['s2', 'none'], ['Thin wrinkled plates with ragged margins.', 'Corallites sparse (3-7 mm), poorly walled, not inclined, linked by coarse ornamented septo-costae.', 'Sparser, less regular than Echinopora; smaller than Echinophyllia.'], ['Thin ragged plates', 'Sparse corallites, coarse costae']),
 'Physogyra': ([21, 74], ['s3', 'cer', 'mea', 'vesic'], ['Massive or thick colonies with meandering valleys, shared walls and exsert blade-like septa.', 'Often obscured by small grape- or sock-like vesicles by day; feeding tentacles at night.', 'Plerogyra has separate walls and larger vesicles.'], ['Small vesicles over meanders', 'Shared walls, blade-like septa']),
 'Trachyphyllia': ([13, 68], ['s3', 'plo', 'mea', 'pali'], ['Small (5-15 cm) hourglass-shaped or larger convoluted colonies, giving the impression of separate walls.', 'Large paliform lobes; small septal teeth, less spiky than Lobophyllia.', 'Prefers soft sediment and inter-reef habitats.'], ['Hourglass shape on soft sediment', 'Large paliform lobes']),
 'Caulastraea': ([9, 13], ['s3', 'plo'], ['Branching colonies, tight or irregular; 8-15 mm corallites on stalks, sometimes joined in short meanders.', 'Strong septa and costae show through the tissue; septal teeth small.', 'Less spiky than small Lobophyllia.'], ['Corallites on stalks, 8-15 mm', 'Bold septa, small teeth']),
 'Catalaphyllia': ([13, 68, 73], ['plo', 'mea', 'polyp'], ['Lies loose, 10-30 cm; a fleshy mantle hides its meandering, separate-walled valleys.', 'Anemone-like by day; colour of tentacle tips and mantle pattern distinctive.', 'Prefers soft sediment.'], ['Anemone-like, on soft sediment', 'Coloured tentacle tips']),
 'Cynarina': ([69], ['s3', 'solo', 'teeth', 'pali'], ['Solitary, attached or free-living (about 6 cm), round or nearly so.', 'Big, thick, lobed teeth show through clear, bubbly tissue; paliform lobes wide.', 'Colours often stand out; found on walls, the lower slopes and patches between reefs.'], ['Solitary, translucent bubbly tissue', 'Large lobed teeth seen through']),
 'Cycloseris': ([67], ['s3', 'solo'], ['A single loose polyp, round or almost, usually 3-8 cm; septal teeth fine.', 'Some domed with a concave underside, others with a strong central arch.', 'Small size and life on soft sediment are generally diagnostic.'], ['Small mushroom, 3-8 cm', 'On soft sediment']),
 'Gardineroseris': ([33], ['s2', 'cer'], ['Massive, sub-massive or thick colonies.', 'Corallites 3-7 mm in sharp-edged excavated depressions: a scalloped surface.', 'Septo-costae numerous, tightly spaced, fusing towards the mouths.'], ['Scalloped surface', 'Sharp-edged pits, 3-7 mm']),
 'Oulophyllia': ([22, 38], ['s3', 'cer', 'mea'], ['Massive, sub-massive or thick; valleys short or long, 10-20 mm wide.', 'Shared walls taper from a wide base to a narrow upper edge; regular septa with fine-medium teeth.', 'Platygyra\'s valleys are smaller and narrower; Pectinia\'s walls are higher and less tapered.'], ['Wide valleys, walls taper to an edge', 'Wider than Platygyra']),
 'Plesiastrea': ([26], ['s2', 'plo', 'pali'], ['Massive, sub-massive or thick sheets.', 'Round, shallow 3-4 mm corallites; the costae can draw clear patterns; paliform lobes show.', 'Bigger corallites than Cyphastrea or Astreopora, with none of their beads or spinules.'], ['Round 3-4 mm corallites, paliform lobes', 'No beads or spinules']),
 'Podabacia': ([52, 60], ['s2', 'none'], ['Encrusting, laminar or tiered.', 'Corallites 3-5 mm, weakly inclined to the margin; septo-costae with blunt teeth thicken near the centres.', 'Like Leptoseris but with more corallites and coarser textures.'], ['Plates, corallites inclined to margin', 'Coarser than Leptoseris']),
 'Echinophyllia': ([46, 55, 70], ['s2', 's3'], ['Thin plates or crusts, sometimes with a central mound.', 'Corallites 5-10 mm, round, oval or tubular, heavily ornamented costae: ragged / untidy look.', 'Corallites irregularly oriented, larger and taller than Oxypora and Echinopora; mottled colours common.'], ['Ragged plates, 5-10 mm corallites', 'Heavily ornamented costae']),
 'Leptastrea': ([26, 34], ['s2', 'plo', 'cer'], ['Massive or thick.', '3-5 mm corallites of uneven shape and size, parted by a groove with small knobs (tubercles).', 'Wedge septa clearly alternate big and small; mostly pale cream to yellow.'], ['Irregular 3-5 mm corallites, grooves', 'Pale cream / yellow']),
 'Stylocoeniella': ([31], ['s1', 'spines'], ['Thin to thick crusts or sub-massive, some with knobs.', 'Corallites about 1 mm, widely spaced, level with the surface; simple spines (styles) around some or all of them.', 'A Porites look-alike with spines; hides on walls and in shady cave mouths.'], ['Tiny spaced corallites with spines', 'Shaded walls']),
 'Acanthastrea': ([14, 37], ['s3', 'plo', 'teeth'], ['From small single polyps or short stalks to flabello-meandroid colonies.', 'Walls separate; septal teeth big, blunt and lobed.', 'Colour and large smooth teeth distinctive.'], ['Separate walls, big blunt teeth', 'Fleshy, often colourful']),
 'Psammocora': ([8, 15, 29, 60, 61, 76], ['s1', 'none'], ['Sub-massive, thick crusts, sheets, columns or nodules.', 'Shallow valleys of ornamental ridges hold groups of small corallites (1-4 mm) without walls.', 'Grainy septo-costae make petal-like "flowers"; the surface is dimpled.'], ['Tiny wall-less corallites in groups', 'Petal-like granular septo-costae']),
}
NONSCL = {'Heliopora', 'Millepora', 'Tubipora'}
# Look-alikes the book itself names on the genus's page (shown under "Don't confuse with" on its sheet).
LOOK = {
 'Euphyllia': {'Fimbriaphyllia': 'Coral Finder p. 72: Fimbriaphyllia has more complex tentacle tips'},
 'Fimbriaphyllia': {'Euphyllia': 'Coral Finder p. 72: Euphyllia has simple tubular tentacles'},
 'Catalaphyllia': {'Euphyllia': 'Coral Finder p. 72: see also Catalaphyllia', 'Fimbriaphyllia': 'Coral Finder p. 72: see also Catalaphyllia'},
 'Isopora': {'Acropora': 'Coral Finder p. 10: closely related to Acropora; weak axial corallites'},
 'Leptoseris': {'Pavona': 'Coral Finder p. 57: in Pavona cactus both faces of a frond carry corallites'},
 'Zoopilus': {'Halomitra': 'Coral Finder p. 66: Halomitra has a heavier skeleton and obvious corallites', 'Sandalolitha': 'Coral Finder p. 66: Sandalolitha has a heavier skeleton and obvious corallites'},
 'Sandalolitha': {'Halomitra': 'Coral Finder p. 66: more heavily built than Halomitra, closer corallites'},
 'Pleuractis': {'Lobactis': 'Coral Finder p. 64: Lobactis looks alike but is oval, its tentacular lobes bigger'},
 'Oxypora': {'Echinopora': 'Coral Finder p. 46: Echinopora\'s corallites are denser and more regular', 'Echinophyllia': 'Coral Finder p. 46: smaller corallites than Echinophyllia'},
 'Echinophyllia': {'Oxypora': 'Coral Finder p. 46: corallites larger, taller than Oxypora', 'Echinopora': 'Coral Finder p. 46: corallites larger, taller than Echinopora'},
 'Physogyra': {'Plerogyra': 'Coral Finder p. 74: Plerogyra has separate walls and larger vesicles'},
 'Trachyphyllia': {'Lobophyllia': 'Coral Finder p. 13: less spiky septal teeth than Lobophyllia'},
 'Caulastraea': {'Lobophyllia': 'Coral Finder p. 13: less spiky than small Lobophyllia'},
 'Gardineroseris': {'Pavona': 'Coral Finder p. 33: superficially resembles Pavona varians & venosa'},
 'Oulophyllia': {'Platygyra': 'Coral Finder p. 22: Platygyra\'s valleys are smaller and narrower', 'Pectinia': 'Coral Finder p. 22: Pectinia\'s walls are higher and less tapered'},
 'Plesiastrea': {'Cyphastrea': 'Coral Finder p. 26: corallites larger than Cyphastrea, no beads / spinules', 'Astreopora': 'Coral Finder p. 26: corallites larger than Astreopora, no beads / spinules'},
 'Podabacia': {'Leptoseris': 'Coral Finder p. 60: like Leptoseris but more corallites and coarser textures', 'Halomitra': 'Coral Finder p. 60: see also Halomitra, domed and free-living'},
 'Stylocoeniella': {'Porites': 'Coral Finder p. 31: superficially like Porites, which has no spines'},
 'Millepora': {'Porites': 'Coral Finder p. 31, 78: massive colonies with Porites-like nodules'},
 'Cycloseris': {'Fungia': 'Coral Finder p. 67: easily taken for a young Fungia', 'Lithophyllon': 'Coral Finder p. 67: easily taken for a young Lithophyllon'},
}

d = json.load(open('data.json'))
key = d['key']
OLD = (d.get('x') or {}).get('gen') or {}
def leaves_for(pages):
    out = []
    for p in pages:
        if p >= 77: out.append('N1'); continue
        for k in key:
            for l in k['leaves']:
                if l['a'] <= p <= l['b'] and l['id'] not in out: out.append(l['id'])
    return out

# API v2 (REE-122) answers only the fields asked: the ones this script reads.
OBS = ('id,quality_grade,taxon.id,taxon.name,taxon.ancestor_ids,user.login,photos.id,photos.url,photos.attribution,photos.license_code,'
       'identifications.current,identifications.vision,identifications.user.login,identifications.taxon.id,identifications.taxon.name,'
       'identifications.taxon.ancestor_ids')

def taxon(g):
    T = [t for t in get(f'{inat.V2}taxa?q={g}&rank=genus&per_page=10&fields=id,name,iconic_taxon_name')['results'] if t['name'] == g and t.get('iconic_taxon_name') == 'Animalia']
    return T[0] if T else None

def agree(o, tid):
    ids = [i for i in o.get('identifications', []) if i.get('current')]
    return len({i['user']['login'] for i in ids if i['taxon']['id'] == tid or tid in (i['taxon'].get('ancestor_ids') or [])})

out, leaf = {}, {}
TID = {g: taxon(g)['id'] for g in X}
FAM = {t['id']: next((a['name'] for a in t['ancestors'] if a['rank'] == 'family'), '')
       for B in inat.chunks(sorted(set(TID.values())), 30) for t in get(inat.V2 + 'taxa/' + ','.join(map(str, B)) + '?per_page=30&fields=id,ancestors.name,ancestors.rank')['results']}
for g, (pages, tr, crit, qt) in X.items():
    tid = TID[g]
    fam = FAM[tid]
    pres = get(f'{inat.V2}observations?taxon_id={tid}&{DAUIN}&per_page=200&fields={OBS}')['results']
    rg = sum(o['quality_grade'] == 'research' for o in pres); two = sum(agree(o, tid) >= 2 for o in pres)
    if not rg and not two: print('NOT PRESENT', g); continue
    # Photos: accepted observations (Research Grade, or 2+ agreeing IDs), Dauin first, then the Philippines.
    views = {'wide': [], 'medium': [], 'macro': []}; seen = set(); n = 0
    for loc, where in (('dauin', DAUIN), ('ph', PH)):
        obs = get(f'{inat.V2}observations?taxon_id={tid}&{where}&photos=true&photo_license={LIC}&order_by=votes&per_page=100&fields={OBS}')['results']
        obs = [o for o in obs if o['quality_grade'] == 'research'] + [o for o in obs if o['quality_grade'] != 'research' and agree(o, tid) >= 2]
        for o in obs:
            if n >= 10 or o['id'] in seen: continue
            P = [p for p in o['photos'] if photo_ok(p)]
            if not P: continue
            seen.add(o['id']); n += 1
            url = f'https://www.inaturalist.org/observations/{o["id"]}'
            mk = (lambda p: dict(f=f'{g.lower()}-x-{p["id"]}', a=p['attribution'], lic=p['license_code'], o=url, t=o['taxon']['name'], **({'ct': ct_of(o, o['taxon']['name'])} if ct_of(o, o['taxon']['name']) else {}), own=o['user']['login'] == 'ppericard', loc=loc, src=p['url'].replace('square', 'original'), r=1))
            # An observation's first photo is usually the colony, its last a close-up (as in fetch_local.py).
            views['medium'].append(mk(P[0]))
            if len(P) > 1: views['macro'].append(mk(P[-1]))
    L = leaves_for(pages)
    u = genus_id(g)  # the tables above name genera; data.json holds their unit ids, each record its name
    for l in L: leaf.setdefault(l, []).append(u)
    lk = {genus_id(o): s for o, s in LOOK.get(g, {}).items()}
    out[u] = dict(name=g, fam=fam, pages=pages, tr=tr, crit=crit, qt=qt, sum=crit[0], look=list(lk), lsrc=lk, views=views, x={'rg': rg, 'two': two, 'nonscl': g in NONSCL})
    # A re-run keeps the photo selection already made (views, cover, levels), the plain line (tools/apply_plain_sheets.py) and the name roots (tools/apply_name_roots.py): only new genera get fresh photos.
    for k in ('views', 'cover', 'levels', 'plain', 'root'):
        if k in OLD.get(u, {}): out[u][k] = OLD[u][k]
    print(g, fam, L, 'rg', rg, 'two', two, 'photos', sum(map(len, views.values())))
# Coral Finder front page: the last group (book p. 77-78) is not in the IMR key, so it is added here.
groups = [{'id': 'N', 'name': 'Blue, fire, organ pipe corals', 'sub': 'Not true hard corals: they build skeletons and look coral-like', 'color': 'other',
           'leaves': [{'id': 'N1', 't': 'Blue, fire and organ pipe corals, lace corals, spiculites', 's': None, 'a': 77, 'b': 78, 'g': []}]}]
d['x'] = {'gen': out, 'leaf': leaf, 'groups': groups}
dump(d, 'data.json')
print(len(out), 'genera')
