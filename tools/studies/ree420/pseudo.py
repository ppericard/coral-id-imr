"""REE-420 study A, step 1: the Answers tab extract (Sheets connector JSON of Answers!B1:Y, so without the Name
column, which is never read) into a private working file: [row index, device label D1.., then the tab's columns from Time
on, the Device cell blanked]. Labels by first appearance; no device id is written. A row with no Device (logged before
the column existed) keeps the label '' and is counted apart by the readers. The input and the output stay outside the
repository (rule L12).

usage: python3 -I tools/studies/ree420/pseudo.py <get_values.json> <out.json>"""
import json
import sys

src = json.load(open(sys.argv[1]))
vals = src['values']
head = vals[0]
assert head[0] == 'Time' and 'Name' not in head, head[:3]
DEV = head.index('Device')
lab = {}
out = []
for i, r in enumerate(vals[1:], start=2):
    if not r:
        continue
    r = r + [''] * (len(head) - len(r))
    k = str(r[DEV]).strip()
    if k and k not in lab:
        lab[k] = 'D%d' % (len(lab) + 1)
    row = list(r)
    row[DEV] = ''
    out.append([i, lab.get(k, '')] + row)
json.dump({'head': ['row', 'dev'] + head, 'rows': out}, open(sys.argv[2], 'w'))
nodev = sum(1 for r in out if not r[1])
subj = {}
S = head.index('Subject') + 2
for r in out:
    subj[r[S] or '(blank)'] = subj.get(r[S] or '(blank)', 0) + 1
print('rows', len(out), 'devices', len(lab), 'rows with no device', nodev, 'by subject', subj)
print('header', head)
