"""The Key of a unit or species as two files name it, for the length of the switch to the one id scheme (REE-256).

Two files that name the same species or genus meet at its Key: `s091`, `Acropora`. While the files are respelt one by one
(docs/reviews/2026-12-11-id-scheme-plan.md section 4), one may hold the Key alone and the other the full id
(`fish:species:s091`). A tool that joins them compares Keys through this one function, which asks the one parser
(tools/unitids.py parts) and spells nothing itself. It is a reader of two spellings and goes with the others (plan Z1):
once every file holds full ids, the tools compare ids and this file is deleted.

    key_of(x)   the Key of an id of the scheme; x itself for anything else (a Key alone, a name)
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unitids  # noqa: E402


def key_of(x):
    p = unitids.parts(x)
    return p['key'] if p else x
