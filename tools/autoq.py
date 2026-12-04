"""The automatic quality rating never calls an IMR lecture photo Poor (rule P1, docs/rules/photos.md: "IMR photos are
never auto-rated Poor and never auto-excluded: they are always evaluated for entry"). The Python copy of what the app
(core.js `applySlots` autoQ) and the admin (admin.js `autoQ`) already do when they read quality.json: an IMR lecture
photo's automatic 1 reads as 2 there. The writers of quality.json (tools/photo_quality.py, tools/judging_import.py) apply
it too, so the file never holds an automatic Poor for an IMR photo. Only the admin's own rating (curation.json "quality",
rule A1) can say Poor; the measures themselves (data/metrics.json) are kept as they are.
(tests/judgingp1.test.js)
"""
import re

IMR_ID = re.compile(r'^imrl?-')  # the lecture's photo ids and its look-alike comparison photos' (core.js, admin.js)


def is_imr(f):
    return bool(IMR_ID.match(f or ''))


def cap(f, q):
    """The automatic rating q (1 Poor, 2 Fair, 3 Good) of photo f, as it may be written: never 1 for an IMR lecture photo."""
    return 2 if q == 1 and is_imr(f) else q
