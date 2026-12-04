"""Which photo of a near-duplicate group tools/find_dups.py suggests to keep (tests/judgingp1.test.js).

Rule P1 (docs/rules/photos.md): no source priority anywhere, the IMR lecture photos and the admin's own included. The
twin kept is the larger image, the one that shows the most of the same shot; between two of the same size, the licence
decides last (rights.rights_rank: CC0, CC BY and the admin's own before the rest, a tie-break only), then the file name,
a fixed order. Never the photo's source: it is a suggestion in the admin's Triage (Keep / Exclude), and no photo is
excluded for being an IMR one, nor kept for it.
"""
from rights import rights_rank


def keep_key(p, size, f):
    """Sort key of one photo of a group: p its record, size its pixel count (width x height), f its file id.
    The first of the group, sorted by this key, is the one to keep."""
    return (-size, rights_rank(p), f)


def keep_order(group, records, sizes):
    """The photos of one group (ids), the one to keep first."""
    return sorted(group, key=lambda f: keep_key(records[f], sizes[f], f))
