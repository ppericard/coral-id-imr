"""Combine Answers chunks read through the Sheets connector into one JSON list of dicts (names kept: private scratch only).

python3 -I combine.py <out.json> <chunk1.json> <chunk2.json> ...   (chunks in sheet order; the first holds the header row)
Each chunk is a connector reply {range, values}. Prints freshness checks, no names.
"""
import json, sys, collections

out_f, chunks = sys.argv[1], sys.argv[2:]
rows, hdr = [], None
for f in chunks:
    v = json.load(open(f))['values']
    if hdr is None:
        hdr, v = v[0], v[1:]
    rows += v
out = [dict(zip(hdr, r + [''] * (len(hdr) - len(r)))) for r in rows]
for i, r in enumerate(out):
    r['_row'] = i + 2
json.dump(out, open(out_f, 'w'))
t = [r['Time'] for r in out]
print(len(out), 'rows; last row', out[-1]['_row'], 'at', t[-1], '; max time', max(t))
print('rows out of time order (late syncs)', sum(1 for i in range(1, len(t)) if t[i] < t[i - 1]))
print('UTC offset column', collections.Counter(r['UTC offset'] for r in out).most_common(5))
print('answers per date, last 5', sorted(collections.Counter(x[:10] for x in t).items())[-5:])
