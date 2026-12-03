#!/usr/bin/env python3
"""Read-only check that the deployed sheet script, tools/sync/Code.gs, is its source parts joined, byte for byte. Run from
the repo root (or anywhere: it finds the repo from its own place).

    python3 tools/sync_gs.py           # same as --check
    python3 tools/sync_gs.py --check   # fails, writing nothing, when Code.gs is not its parts joined
    python3 tools/sync_gs.py --list    # the parts, in order

REE-380, step 1 (the blind comparison of studies A and B, 2026-12-03): the sheet stays one deployed Code.gs (the self-update
installs one file, tools/sync/Code.gs autoUpdate), built from separate source parts and checked byte for byte, as core.js is
(tools/sync_core.py). The join is sync_core.py's own function (join_parts), not a copy: any parts list is joined with it.

For now the sheet script's parts are two: the hand-written code (the text of Code.gs outside the core block, which the sheet
script's authors still edit in Code.gs itself) and the generated core block (tools/sync_core.py block: the parts of
core/parts.txt joined into core.js, in the wrapper that gives the copy a module of its own). This check builds the block
straight from core/*.js, not from core.js, so it also stands when core.js is stale; it fails when the block is not the one
the parts make, when a marker is missing or given twice, or when the hand-written text holds another copy of the block. It
passes on main as it stands. It cannot say that the hand-written part is whole: that part is Code.gs's own text until it is
cut into tools/sync/src/*.gs, a later step; sources() below is the one function that changes then (the hand-written parts
come from a list, as core's do).

It never writes: tools/sync_core.py --fix writes the block (and core.js); this tool only says whether Code.gs holds it.
"""
import argparse, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync_core import BEGIN, END, GS, HEAD, PARTS_DIR, ROOT, TAIL, block, join, join_parts, load_parts

MARK_OPEN, MARK_CLOSE = HEAD + BEGIN, END + TAIL


def core_parts(root):
    """core.js's parts: (names, texts), the PR's own core/parts.txt as sync_core.py reads it."""
    names = load_parts(root)
    texts = [open(os.path.join(root, PARTS_DIR, n), encoding='utf-8').read() for n in names]
    return names, texts


def split(gs):
    """(the text before the core block, the block as Code.gs holds it, the text after it), or (None, None, reason). The block
    runs from HEAD (its comment and the opening of the function around it) to TAIL (its closing): the span
    tools/sync_core.py --fix rewrites."""
    for mark in (MARK_OPEN, MARK_CLOSE, BEGIN, END):
        n = gs.count(mark)
        if n != 1:
            return None, None, '%s: %r is found %d times, it must be found once (tools/sync_core.py --fix writes the block)' % (
                GS, mark.rstrip('\n').split('\n')[-1], n)
    i = gs.index(MARK_OPEN)
    j = gs.index(MARK_CLOSE)
    if j < i:
        return None, None, '%s: the END core.js marker comes before the BEGIN core.js marker' % GS
    j += len(MARK_CLOSE)
    return gs[:i], gs[i:j], gs[j:]


def sources(root):
    """The sheet script's source parts, in order, as (name, text): the hand-written code before the core block, the core block
    the parts of core/parts.txt make, the hand-written code after it (none today: the block ends Code.gs). Exits with the
    reason when Code.gs's markers are not where they must be. Only the hand-written texts are read from Code.gs; when they move
    to tools/sync/src/*.gs this reads them from there (sync_core.load_parts takes the directory and the list file)."""
    gs = open(os.path.join(root, GS), encoding='utf-8').read()
    before, held, after = split(gs)
    if before is None:
        sys.exit('✗ ' + after)
    if BEGIN in before or BEGIN in after:
        sys.exit('✗ %s: another copy of the core block sits in its hand-written code' % GS)
    core = join(core_parts(root)[1])
    return [('the hand-written code (Code.gs outside the core block)', before), ('the core block (core/*.js joined: sync_core.py block)', block(core)),
            ('the hand-written code after the core block', after)]


def first_diff(a, b):
    """The first line two texts differ at (1-based), with each side's line."""
    la, lb = a.split('\n'), b.split('\n')
    for n, (x, y) in enumerate(zip(la, lb), 1):
        if x != y:
            return n, x, y
    n = min(len(la), len(lb)) + 1
    return n, la[n - 1] if n <= len(la) else '(end of file)', lb[n - 1] if n <= len(lb) else '(end of file)'


def problems(root):
    """What --check refuses: Code.gs is not its source parts joined (the line it first differs at)."""
    parts = sources(root)
    want = join_parts([text for _, text in parts])
    gs = open(os.path.join(root, GS), encoding='utf-8').read()
    if gs == want:
        return []
    n, has, wants = first_diff(gs, want)
    return ['%s is not its source parts joined (%s): it first differs at line %d, it has %r and the parts make %r: the core block is'
            ' generated, run python3 tools/sync_core.py --fix and add tools/sync/changes/<branch>.md (rule D3); write the rest in'
            ' Code.gs outside the block' % (GS, ' + '.join(name for name, _ in parts), n, has[:100], wants[:100])]


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group()
    g.add_argument('--check', action='store_true')
    g.add_argument('--list', action='store_true')
    ap.add_argument('--root', default=ROOT, help=argparse.SUPPRESS)
    a = ap.parse_args()
    if a.list:
        print('\n'.join(name for name, _ in sources(a.root)))
        return
    bad = problems(a.root)
    if bad:
        sys.exit('✗ ' + '\n✗ '.join(bad))
    parts = sources(a.root)
    print('%s is its source parts joined, byte for byte (%d parts, %d bytes): OK' % (GS, len(parts), len(join_parts([t for _, t in parts]).encode('utf-8'))))


if __name__ == '__main__':
    main()
