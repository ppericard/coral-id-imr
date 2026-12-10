"""The Python side of tools/core_cli.js: a Python tool asks a named function of the shared JS rules (core.js,
autosort.js) instead of writing the rule again (REE-421 step 0, REE-425; Pierre, 2026-12-10: one module per rule, whatever
the language). This file holds no rule: it sends the calls and reads the answer, one Node start per batch, the way
tools/build_site.py runs Node. Only the functions core_cli.js allows can be called (its ALLOW).

    call(fn, args)       the value of one call
    batch(calls)         the values of [(fn, args), ...] in order, one Node start for all of them

    python3 tools/corecall.py FN [ARGS_JSON]     prints one call's value (ARGS_JSON: a JSON list, default [])
"""
import json
import os
import subprocess
import sys

JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'core_cli.js')


def _ask(q):
    # allow_nan=False: JSON.parse cannot read Infinity or NaN in an argument; say so here, before Node.
    r = subprocess.run(['node', JS], input=json.dumps(q, allow_nan=False), capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f'tools/core_cli.js failed ({r.returncode}): {r.stderr.strip()}')
    return json.loads(r.stdout)


def call(fn, args=()):
    return _ask({'fn': fn, 'args': list(args)})


def batch(calls):
    calls = [{'fn': fn, 'args': list(args)} for fn, args in calls]
    return _ask(calls) if calls else []


def main(argv):
    if not argv or len(argv) > 2:
        sys.exit(__doc__)
    print(json.dumps(call(argv[0], json.loads(argv[1]) if len(argv) > 1 else [])))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
