"""Unit ids for the Python tools: <subject>:<rank>:<Key> (docs/spec/data.md "Unit ids and the registry"), read and minted
by core.js through tools/corecall.py, never by a rule written again here (REE-421: one module per rule, whatever the
language; REE-256: the new ids everywhere, the tools included). This file holds no rule: it names the calls.

    of(subject, rank, key)   the id, as core.js idOf mints it; ValueError naming a part that breaks the grammar
    parts(id)                {'subject', 'rank', 'key'} of an id of the scheme (core.js idParts), None for anything else
    path(id)                 the id's path form, 'fish/species/s091' (as core.js idPath), None for anything else
    of_path(p)               the id a path form spells (as core.js idOfPath), None for anything else
    load(name, root)         a content file of the repository (its path from root, default this checkout: 'data.json'), with
                             its units in the scheme whichever spelling the file holds (core.js idsOfFile, as the app and
                             the sheet read it). A file whose units idsOfFile does not know comes back as it is.
    dump(name, value, fmt, root)  writes value to that file as fmt(value) gives it (default: compact JSON and a newline; a
                             file with a layout of its own passes its writer, data.json datajson.dumps), and refuses a
                             value that load would still move: what a tool writes holds the scheme.

The calls go through one Node process kept open for the run (corecall.ask), so minting an id per record stays cheap.

    python3 tools/unitids.py of SUBJECT RANK KEY | parts ID | path ID | of_path PATH     prints the answer as JSON
"""
import json
import os
import sys
from functools import lru_cache

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import corecall  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


@lru_cache(maxsize=None)
def _parts(id):
    p = corecall.ask('idParts', [id])
    return None if p is None else (p['subject'], p['rank'], p['key'])


def parts(id):
    p = _parts(id) if isinstance(id, str) else None
    return None if p is None else {'subject': p[0], 'rank': p[1], 'key': p[2]}


# of, path and of_path join the parts and let core.js idParts say whether the result is an id: the same answers as core.js
# idOf, idPath and idOfPath (core/ids.js), which the door calls by name once core.js exports them.
def of(subject, rank, key):
    id = ':'.join(x if isinstance(x, str) else '\0' for x in (subject, rank, key))
    if _parts(id) != (subject, rank, key):
        # the part to blame, as idOf names it: each tried with good ones beside it
        ok = lambda s, r: isinstance(s, str) and isinstance(r, str) and _parts(f'{s}:{r}:A') is not None
        which = 'the subject' if not ok(subject, 'genus') else 'the rank' if not ok(subject, rank) else 'the Key'
        raise ValueError(f'unitids.of: {which} breaks the id grammar: {json.dumps([subject, rank, key])}')
    return id


def path(id):
    p = parts(id)
    return None if p is None else f"{p['subject']}/{p['rank']}/{p['key']}"


def of_path(p):
    L = p.split('/') if isinstance(p, str) else []
    return ':'.join(L) if len(L) == 3 and parts(':'.join(L)) else None


def _file(name, root):
    return os.path.join(ROOT if root is None else root, name)


def _moved(value, name):
    # idsOfFile hands the very value back when nothing moves; across the door that is a value equal to it.
    return corecall.ask('idsOfFile', [value, name, True])


def load(name, root=None):
    with open(_file(name, root), encoding='utf-8') as f:
        value = json.load(f)
    moved = _moved(value, name)
    # (equal: the value as read, so its key order is the file's)
    return value if moved == value else moved


def _compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n'


def dump(name, value, fmt=None, root=None):
    if _moved(value, name) != value:
        raise ValueError(f'unitids.dump: {name} still holds a unit in a spelling before the scheme')
    text = (fmt or _compact)(value)
    with open(_file(name, root), 'w', encoding='utf-8') as f:
        f.write(text)


def main(argv):
    fns = {'of': (of, 3), 'parts': (parts, 1), 'path': (path, 1), 'of_path': (of_path, 1)}
    if not argv or argv[0] not in fns or len(argv) != fns[argv[0]][1] + 1:
        sys.exit(__doc__)
    try:
        print(json.dumps(fns[argv[0]][0](*argv[1:])))
    except ValueError as e:
        sys.exit(str(e))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
