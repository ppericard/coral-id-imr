"""Summarise the identifications of downloaded iNaturalist observation JSON files (untrusted data: printed, never executed).

python3 -I inat.py obs-1.json obs-2.json ...
"""
import json, sys

for f in sys.argv[1:]:
    r = json.load(open(f))['results'][0]
    t = r.get('taxon') or {}
    ct = r.get('community_taxon_id')
    print('\n==', r['id'], r.get('uri'), 'observed', r.get('observed_on'), 'by', (r.get('user') or {}).get('login'))
    print('  taxon', t.get('name'), t.get('rank'), '| quality', r.get('quality_grade'), '| community_taxon_id', ct,
          '| ids', r.get('identifications_count'), '| comments', r.get('comments_count'), '| place', r.get('place_guess'))
    for i in r.get('identifications', []):
        it = i.get('taxon') or {}
        print('  ID', i.get('created_at', '')[:10], (i.get('user') or {}).get('login'), '->', it.get('name'), it.get('rank'),
              '| current' if i.get('current') else '| withdrawn', '| cat', i.get('category'),
              '| disagreement' if i.get('disagreement') else '', '|', (i.get('body') or '')[:300].replace('\n', ' '))
    for c in r.get('comments', []):
        print('  COMMENT', c.get('created_at', '')[:10], (c.get('user') or {}).get('login'), '|', (c.get('body') or '')[:500].replace('\n', ' '))
