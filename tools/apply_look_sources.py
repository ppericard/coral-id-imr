# Keeps only look-alike pairs found in an existing reference and records the source of each pair (data.json gen[*].lsrc).
# Sources, in order: the IMR lecture or the Coral Finder comparing the two genera in words; the same Coral Finder box;
# the same IMR lecture group. Run once: python3 tools/apply_look_sources.py
# The lecture's pairs (its words, its groups) are the IMR instance's layer since 2026-11-19 (tools/instances/imr/coral.json
# pairs): dump() lays them on again, so a re-run gives the same data.json.
import json, sys
import cliargs  # strict arguments (REE-385)
cliargs.parse_none(sys.argv[1:],'usage: python3 tools/apply_look_sources.py   (no argument: writes data.json look-alike sources)')
from datajson import dump  # the one data.json layout (one genus per line)
P='data.json'; d=json.load(open(P)); G=d['gen']
TEXT={('Leptoria','Platygyra'):'IMR Lecture 6: Leptoria "could be confused for Platygyra"',
 ('Montipora','Porites'):'IMR Lecture 6: Montipora "can be confused for Porites"',
 ('Astrea','Favites'):'IMR Lecture 6: Favites "could be confused for Astrea"',
 ('Dipsastraea','Favites'):'IMR Lecture 6: Dipsastraea vs Favites budding',
 ('Pocillopora','Stylophora'):'IMR Lecture 6: Stylophora smooth from afar, unlike Pocillopora',
 ('Ctenactis','Fungia'):'IMR Lecture 6: septal teeth vs the striations of Fungia',
 ('Fungia','Lobactis'):'IMR Lecture 6: septal teeth vs the striations of Fungia',
 ('Goniastrea','Leptoria'):'IMR Lecture 6 and Coral Finder p. 18: neat, zipper, ragged',
 ('Goniastrea','Platygyra'):'Coral Finder p. 17-18: Goniastrea neater, with paliform lobes',
 ('Seriatopora','Stylophora'):'Coral Finder p. 5: Seriatopora finer than Stylophora, no hoods',
 ('Acropora','Anacropora'):'Coral Finder p. 8: like Acropora without axial corallites',
 ('Acropora','Echinopora'):'Coral Finder p. 9: like Acropora without axial corallite',
 ('Acropora','Cyphastrea'):'Coral Finder p. 8: axial corallite like Acropora but undifferentiated',
 ('Astrea','Dipsastraea'):'Coral Finder p. 23: Astrea vs Dipsastraea',
 ('Danafungia','Fungia'):'Coral Finder p. 63: Fungia smaller than Danafungia',
 ('Fungia','Lithophyllon'):'Coral Finder p. 63-64: Fungia larger than Lithophyllon',
 ('Danafungia','Lithophyllon'):'Coral Finder p. 64: Lithophyllon neater than Danafungia',
 ('Hydnophora','Montipora'):'Coral Finder p. 11: monticules coarser than Montipora ornament',
 ('Astreopora','Cyphastrea'):'Coral Finder p. 25: Cyphastrea smaller and finer than Astreopora',
 ('Favites','Goniastrea'):'Coral Finder p. 32: Goniastrea neater than Favites',
 ('Goniopora','Porites'):'Coral Finder p. 71: small-polyp Goniopora confused with Porites'}
from genera import genus_id  # the table above names genera; data.json holds their unit ids (a pair is sorted the same either way)
TEXT={tuple(genus_id(g) for g in k):v for k,v in TEXT.items()}
box={}
for k in d['key']:
    for l in k['leaves']:
        for g in l['g']: box.setdefault(g,{})[l['id']]=l
def source(a,b):
    p=tuple(sorted((a,b)))
    if p in TEXT: return TEXT[p]
    sh=sorted(set(box.get(a,{}))&set(box.get(b,{})))
    if sh:
        l=box[a][sh[0]]; return f'Same Coral Finder box: {l["t"]}' + (f' ({l["s"]})' if l['s'] else '') + f', p. {l["a"]}' + (f'-{l["b"]}' if l['b']!=l['a'] else '')
    if G[a]['ig'] and G[a]['ig']==G[b]['ig']:
        return f'Same IMR lecture group: {G[a]["ig"]}. {d["imrg"][G[a]["ig"]-1]["t"]}'
    return None
dropped=[]
for a,v in G.items():
    keep=[b for b in v['look'] if source(a,b)]
    dropped+=[(a,b) for b in v['look'] if b not in keep]
    v['look']=keep
for a,v in G.items():
    others=[b for b in G if b!=a and (b in v['look'] or a in G[b]['look'])]
    v['lsrc']={b:source(a,b) for b in others}
dump(d, P)
print('dropped',dropped)
