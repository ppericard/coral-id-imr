# Approved corrections to the IMR wording: where the references checked for the plain sentences
# (tools/plain_sources.json) differ from the lecture wording, these four lines follow the references. An approved
# exception to rule C1. The ID tips themselves are corrected in
# tools/id_tips.txt (tools/apply_id_tips.py); this script corrects the lecture notes (gen[g].imr, review slides included),
# the mnemonic, the short description (sum) and Herpolitha's "to check" note. Re-runnable: python3 tools/apply_imr_corrections.py
# The lecture notes and the mnemonic live in the IMR instance's coral layer (tools/instances/imr/coral.json): written
# there, then laid on data.json.
#
# - Seriatopora: corallites in neat rows, not "black" (pale ones are seen at Dauin; Corals of the World,
#   S. hystrix: "Corallites are arranged in neat rows along branches", colour pink, cream, blue or green; Wikipedia and
#   Naturalis: rows, no dark colour). The lecture's mnemonic "Serius Black" (serial black pores) goes too, for a better
#   one: the name itself says it, Latin seriatus "in rows" + pora, so SERIA_MN.
# - Lobactis: tentacular lobes "often green, blue or white", not "pale" (Corals of the World, Fungia (Lobactis) scutaria:
#   "Usually brown, blue or yellow, often with bright green, blue or white tentacular lobes").
# - Heliofungia: tentacle tips "white or pink" (Corals of the World, H. actiniformis: "tentacles with white or pink tips").
# - Herpolitha, solitary or colonial: no contradiction once the words are defined. The IMR lecture puts it in group 8
#   "Solitary" (the free-living mushroom corals, one disc each, growth form Mushroom: "Solitary (single polyp) and
#   free-living"). The Coral Finder (p. 65) and Corals of the World ("Colonies are usually elongate ... Secondary mouths
#   outside the furrow are numerous") call it colonial because one disc has many mouths. Hoeksema (1989, Zoologische
#   Verhandelingen 254, p. 17) prefers "monostomatous" / "polystomatous" for that reason ("the terms 'solitary' and
#   'colonial' may lead to confusion") and describes Herpolitha as "free-living ... polystomatous" (p. 167), juveniles with
#   one mouth, then mouths dividing inside the axial groove and secondary mouths beside it (p. 171); Naturalis: "polystomatous
#   by additional mouths along and alongside central fossa, free-living, elongate". So the ID tip says both: free-living
#   like a mushroom coral, but many mouths along the furrow; the "to check" note becomes an "Other sources" note.
import json, os
from datajson import dump  # the one data.json layout (one genus per line)
from instance import CORAL_AFTER, coral_compose, load_layer, write_layer  # the IMR instance's coral layer
from genera import genus_id  # the tables below name genera; data.json holds their unit ids

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data.json')
# genus -> field -> [(old, new)]; a pair whose old text is gone and new text is there is already applied.
FIX = {
    'Seriatopora': {
        'imr': [('Black corallites arranged in rows.', 'Corallites arranged in neat rows.')],
    },
    'Lobactis': {
        'imr': [('Regular septal teeth with tall, pale tentacular lobes.',
                 'Regular septal teeth with tall tentacular lobes, often green, blue or white.'),
                ('Review slide: Oval disc; pale tentacular lobes; regular septa.',
                 'Review slide: Oval disc; tentacular lobes (often green, blue or white); regular septa.')],
        'sum': [('with tall pale tentacular lobes raised on the major septa.',
                 'with tall tentacular lobes, often green, blue or white, raised on the major septa.')],
    },
    'Heliofungia': {
        'imr': [('Long, anemone-like tentacles out by day, white tips.', 'Long, anemone-like tentacles out by day, white or pink tips.'),
                ('Review slide: Round disc; daytime extended polyps; white tips on tentacles.',
                 'Review slide: Round disc; daytime extended polyps; white or pink tips on tentacles.')],
        # Then both species (REE-397, docs/reviews/2026-12-05-heliofungia-two-species.md section 3; Gittenberger et al.
        # 2011 fig. 10, Corals of the World): the whole summary, white or pink tips kept for H. actiniformis.
        'sum': [('Free-living disc hidden by long anemone-like tentacles with white or pink tips, extended by day.',
                 'Free-living disc with tentacles out by day: very long with white or pink tips (H. actiniformis), '
                 'or shorter with tiny violet tips (H. fralinae).')],
    },
}
SERIA_MN = '"Seria-topora": pores in series, tiny holes lined up in rows along the twigs.'
HERPO_INFO = ('Solitary or colonial? Both are said, and both are true: the IMR lecture groups it with the solitary '
              'mushroom corals (free-living, one disc), while the Coral Finder (p. 65) and Corals of the World call it '
              'colonial because one disc has many mouths. Hoeksema (1989), the mushroom coral revision, says '
              '"monostomatous" / "polystomatous" (one mouth / many mouths) instead, as the two words lead to confusion.')


def main():
    # The lecture notes (imr) and the mnemonic (mn) are the IMR instance's: edited in its coral layer file
    # (tools/instance.py), then laid on data.json; sum, check and info are data.json's own.
    lay = load_layer('coral')
    d = coral_compose(json.load(open(P, encoding='utf-8')), lay)
    for n, fields in FIX.items():
        n = genus_id(n)
        for k, pairs in fields.items():
            g = lay['gen'][n] if k in CORAL_AFTER else d['gen'][n]
            for old, new in pairs:
                if isinstance(g[k], list):
                    if old in g[k]:
                        g[k] = [new if x == old else x for x in g[k]]
                    assert new in g[k], (n, k, new)
                else:
                    g[k] = g[k].replace(old, new)
                    assert new in g[k], (n, k, new)
    seria = lay['gen'][genus_id('Seriatopora')]
    if seria.get('mn', '').startswith('"Serius Black"'):
        seria['mn'] = SERIA_MN
    assert seria['mn'] == SERIA_MN
    h = d['gen'][genus_id('Herpolitha')]
    h.pop('check', None)
    h['info'] = [x for x in h.get('info', []) if not x.startswith('Solitary or colonial?')] + [HERPO_INFO]
    write_layer('coral', lay)
    dump(coral_compose(d, lay), P)


if __name__ == '__main__':
    import sys, cliargs  # strict arguments (REE-385)
    cliargs.parse_none(sys.argv[1:],'usage: python3 tools/apply_imr_corrections.py   (no argument: writes the coral layer and data.json)')
    main()
