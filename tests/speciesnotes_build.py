"""Runs tools/apply_species_notes.py build() on made-up notes for tests/speciesnotes.test.js.

  python3 tests/speciesnotes_build.py <value of w, as JSON, or "absent">

Prints the species rows build() writes as JSON, or the script's own refusal on stderr with exit status 1.
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import apply_species_notes as A  # noqa: E402

w = sys.argv[1]
row = {'n': 'Alpha two', 't': 'Short.', 's': [['k', 'p. 1']], 'p': 'a-2'}
if w != 'absent':
    row['w'] = json.loads(w)
N = {
    'src': {'k': {'t': 'A made-up paper'}},
    'nodes': {'Alpha': {'spp': {'h': 'Two species', 'l': [
        {'n': 'Alpha one', 't': 'Long.', 's': [['k', 'p. 1']], 'p': 'a-1'}, row]}}},
}
d = {'gen': {'Alpha': {'views': {'close': [{'f': 'a-1', 't': 'Alpha one', 'own': 1}, {'f': 'a-2', 't': 'Alpha two', 'own': 1}]}}}}
taxo = {'Alpha': {'worms': {'spp': ['one', 'two']}}}
try:
    tax, _ = A.build(N, d, taxo, {}, 'imr', {})
except SystemExit as e:
    print(e, file=sys.stderr)
    sys.exit(1)
print(json.dumps(tax['Alpha']['spp']['l']))
