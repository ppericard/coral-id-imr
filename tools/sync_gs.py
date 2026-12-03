#!/usr/bin/env python3
"""Builds the deployed sheet script, tools/sync/Code.gs, from its source parts and checks it byte for byte. Run from the
repo root (or anywhere: it finds the repo from its own place).

    python3 tools/sync_gs.py           # same as --check
    python3 tools/sync_gs.py --check   # fails, writing nothing, when Code.gs is not its parts joined (CI)
    python3 tools/sync_gs.py --fix     # writes Code.gs from its parts (an edit made in Code.gs itself is replaced: it says where)
    python3 tools/sync_gs.py --cut     # carries an edit made in Code.gs's own code back into its part (the parts' own edits are lost)
    python3 tools/sync_gs.py --where N # the part, and its line, that holds Code.gs line N
    python3 tools/sync_gs.py --list    # the parts, in order

REE-380 (the blind comparison of studies A and B, 2026-12-03; step 1 #1745, step 2 the cut): the sheet stays one deployed
Code.gs, because the self-update installs one file (autoUpdate, unchanged), and that file is generated and committed, as
core.js is (tools/sync_core.py). Its parts, in order:
- the sheet script's own code, cut into tools/sync/src/*.gs along its seams, in the order tools/sync/src/parts.txt gives
  (each part whole lines; each a lane of its own, rule W27: Pierre, 2026-12-03 08:34, Q1 (a));
- then the generated core block (tools/sync_core.py block: the parts of core/parts.txt joined into core.js, in the wrapper
  that gives the copy a module of its own), built here straight from core/*.js, so this check also stands when core.js is
  stale. The block ends Code.gs: nothing is written after it.
The join is sync_core.py's own function (join_parts), not a copy.

Write in the part (--where N names the one holding Code.gs line N), then --fix. How the two tools chain: a change to a
core part runs python3 tools/sync_core.py --fix (core.js, and the block in Code.gs), a change to a sheet part runs this
--fix (all of Code.gs from both lists); each --check passes only when the other's files agree too, so CI runs both. Rule
D3 is unchanged: line 1 and `const VERSION` sit in head.gs, the first part, and only tools/sheet_version.py --assign
changes them, at merge. That version record only goes up, and the join takes the newer of Code.gs's and head.gs's (wanted),
so a version assigned on main while a PR waits leaves the PR's head.gs a copy behind in the merged tree, which passes with
a note, and --fix writes the copy (the merge train merges a PR as it is, with no regeneration); it writes Code.gs's new text through its parts (write_text below), as --digest does for
MANIFEST_SHA256 (selfupdate.gs). --cut is the way back for an edit made in Code.gs itself (a branch from before the cut, or
a habit): it cuts Code.gs's own code at the first line of each part, which --check keeps unique in Code.gs.

The parts list is read the way core's is (sync_core.load_parts, REE-365): from the PR's own checkout, one plain part name a
line (lower-case letters and .gs), each once, each a plain file of tools/sync/src (never a link). The merge queue runs
main's copy of this tool on a shadow root whose data files are links into the PR's checkout (tools/queue/lib.sh
trusted_root): the files are then read in the checkout Code.gs's link points into (checkout below), where links are refused.
"""
import argparse, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync_core import BEGIN, END, GS, HEAD, PARTS_DIR, ROOT, TAIL, block, join, join_parts, load_parts

MARK_OPEN, MARK_CLOSE = HEAD + BEGIN, END + TAIL
SRC = 'tools/sync/src'
SRC_LIST = SRC + '/parts.txt'
SRC_NAME = re.compile(r'[a-z]+\.gs')
CORE_NAME = 'the core block (core/*.js joined: tools/sync_core.py block)'


def checkout(root):
    """The checkout the sheet script's files are read in: root, or, when Code.gs there is a link (the merge queue's shadow
    root, tools/queue/lib.sh trusted_root: a link to the same path in the PR's checkout), the checkout it points into. One
    hop only; Code.gs there must be a plain file."""
    p = os.path.join(root, GS)
    if os.path.islink(p):
        t, tail = os.readlink(p), os.sep + GS
        if not (os.path.isabs(t) and t.endswith(tail)):
            sys.exit('✗ %s is a link that does not point to %s in a checkout' % (GS, GS))
        root = t[:-len(tail)]
    if os.path.islink(os.path.join(root, GS)) or not os.path.isfile(os.path.join(root, GS)):
        sys.exit('✗ %s: missing, or not a plain file' % GS)
    return root


def read(root, rel):
    return open(os.path.join(root, rel), encoding='utf-8').read()


def core_parts(root):
    """core.js's parts: (names, texts), the PR's own core/parts.txt as sync_core.py reads it."""
    names = load_parts(root)
    return names, [read(root, os.path.join(PARTS_DIR, n)) for n in names]


def own_parts(root):
    """The sheet script's own code: (names, texts), in the order of tools/sync/src/parts.txt."""
    names = load_parts(root, SRC, SRC_LIST, SRC_NAME)
    return names, [read(root, SRC + '/' + n) for n in names]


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
    """The sheet script's source parts, in order, as (name, text): each part of tools/sync/src/parts.txt, then the core block
    the parts of core/parts.txt make. root is the checkout (checkout())."""
    names, texts = own_parts(root)
    out = [(SRC + '/' + n, t) for n, t in zip(names, texts)]
    for _, t in out:
        if BEGIN in t or END in t:
            sys.exit('✗ %s: a part holds a core.js marker: the core block is generated after the parts, never written in one' % SRC)
    return out + [(CORE_NAME, block(join(core_parts(root)[1])))]


def joined(parts):
    return join_parts([text for _, text in parts])


# The version record (rule D3): line 1's version and date, and `const VERSION = N;`. Code.gs holds the one that is assigned
# (tools/sheet_version.py --assign, the queue's mainver.py, the self-update reads it there), and head.gs a copy of it.
# The join takes the newer of the two (wanted), so a version assigned on main while a branch waits never makes the merged
# Code.gs "not its parts" (the merge train merges the PR as it is: REE-380, #1762's red train of 2026-12-03); --fix,
# --cut and --assign write the copy in head.gs again, and --check says when that copy lags.
LINE1 = re.compile(r'^// IMR Reef ID: progress sync for the RAs, stored in this Google Sheet\. VERSION \d+ \(\d{4}-\d\d-\d\d\)\.'
                   r' History: tools/sync/HISTORY\.md in the repository\.$')
VERSION_LINE = re.compile(r'^const VERSION = \d+;', re.M)


def version_record(text):
    """(line 1 when it is the short header, the `const VERSION = N;` it holds first), each None when absent."""
    first = text.split('\n', 1)[0]
    m = VERSION_LINE.search(text)
    return (first if LINE1.match(first) else None), (m.group(0) if m else None)


def with_version(text, gs):
    """text (the parts joined, or a part) with Code.gs's version record in place of its own, where both have one."""
    (l1, v), (t1, tv) = version_record(gs), version_record(text)
    if l1 and t1:
        text = l1 + text[len(t1):]
    if v and tv:
        text = VERSION_LINE.sub(lambda m: v, text, count=1)
    return text


def version_of(text):
    m = VERSION_LINE.search(text)
    return int(m.group(0)[len('const VERSION = '):-1]) if m else -1


def wanted(parts, gs):
    """Code.gs as its parts make it, with the newer of the two version records, Code.gs's on a tie. VERSION only ever goes
    up (rule D3), and either copy can be the one left behind by a merge: head.gs in the merge train (a version assigned on
    main while the PR waited), Code.gs in the queue (its branch's side taken on a conflict, the merged head.gs holding
    main's). tools/sheet_version.py --check still holds the record to its base."""
    own = joined(parts)
    return with_version(own, own if version_of(own) > version_of(gs) else gs)


def first_line(text):
    return text.split('\n', 1)[0] + '\n'


def where(n, parts):
    """(part name, its line) of Code.gs line n as the parts make it, or None past the end."""
    k = n
    for name, text in parts:
        c = text.count('\n')
        if k <= c:
            return name, k
        k -= c
    return None


def first_diff(a, b):
    """The first line two texts differ at (1-based), with each side's line."""
    la, lb = a.split('\n'), b.split('\n')
    for n, (x, y) in enumerate(zip(la, lb), 1):
        if x != y:
            return n, x, y
    n = min(len(la), len(lb)) + 1
    return n, la[n - 1] if n <= len(la) else '(end of file)', lb[n - 1] if n <= len(lb) else '(end of file)'


def at(n, parts):
    """Where Code.gs line n comes from, said for a person: a part and its line, or core.js's line in the block."""
    w = where(n, parts)
    if not w:
        return 'past the end of the parts'
    k = w[1] - MARK_OPEN.count('\n')
    if w[0] == CORE_NAME and 1 <= k <= parts[-1][1].count('\n') - MARK_OPEN.count('\n') - MARK_CLOSE.count('\n'):
        return 'the core block: core.js line %d, python3 tools/sync_core.py --where %d names its part' % (k, k)
    return '%s line %d' % w


def part_problems(root, parts):
    """What is wrong with the parts themselves (--fix writes nothing then): a .gs file the list leaves out, a part that is
    not whole lines, or whose first line is not found once in their join (--cut could not cut there)."""
    out = []
    names = [n for n, _ in parts[:-1]]
    extra = sorted(f for f in os.listdir(os.path.join(root, SRC)) if f.endswith('.gs') and SRC + '/' + f not in names)
    if extra:
        out.append('%s not in %s: Code.gs would leave it out' % (', '.join(SRC + '/' + f for f in extra), SRC_LIST))
    want = joined(parts)
    lines = want.splitlines(keepends=True)
    for i, (name, text) in enumerate(parts[:-1]):
        if not text or not text.endswith('\n'):
            out.append('%s: a part is whole lines, at least one' % name)
        elif i and lines.count(first_line(text)) != 1:
            out.append('%s: its first line is not unique in Code.gs, so --cut could not carry an edit of Code.gs back there:'
                       ' start the part on a line found once (its own comment)' % name)
    return out


def problems(root):
    """What --check refuses: part_problems, and Code.gs that is not its parts joined (the line it first differs at, and the
    part it comes from)."""
    parts = sources(root)
    out = part_problems(root, parts)
    gs = read(root, GS)
    want = wanted(parts, gs)
    if gs != want:
        if split(gs)[0] is None:
            out.append(split(gs)[2])
        n, has, wants = first_diff(gs, want)
        out.append('%s is not its source parts joined (%s + the core block): it first differs at line %d (%s), it has %r and'
                   ' the parts make %r. Code.gs is generated: write in the part, then python3 tools/sync_gs.py --fix; an edit made'
                   ' in Code.gs itself goes into its part with --cut; a core part changed: python3 tools/sync_core.py --fix.'
                   ' A sheet change adds tools/sync/changes/<branch>.md (rule D3)'
                   % (GS, SRC_LIST, n, at(n, parts), has[:100], wants[:100]))
    return out


def cut_text(root, gs):
    """{part path: new text} for the parts whose text changes when the text gs of Code.gs is carried into them: its own code
    (before the core block) cut at the first line of each part after the first, each found once, in order. The core block
    is core's (tools/sync_core.py), never carried. Exits with the reason, writing nothing, when gs cannot be cut so."""
    if any(l.startswith(('<<<<<<< ', '>>>>>>> ')) for l in gs.splitlines()):
        sys.exit('✗ %s holds conflict markers: settle them first' % GS)
    before, _, after = split(gs)
    if before is None:
        sys.exit('✗ ' + after)
    if after:
        sys.exit('✗ %s: text after the core block: the block ends Code.gs, write that code in a part' % GS)
    parts = sources(root)[:-1]
    lines = before.splitlines(keepends=True)
    cuts = []
    for name, text in parts[1:]:
        line = first_line(text)
        hits = [i for i, l in enumerate(lines) if l == line]
        if len(hits) != 1:
            sys.exit('✗ %s: the first line of %s is found %d times in its own code, so it cannot be cut there: make the change'
                     ' in the part itself' % (GS, name, len(hits)))
        if cuts and hits[0] <= cuts[-1]:
            sys.exit('✗ %s: the first line of %s comes before the part ahead of it: make the change in the parts' % (GS, name))
        cuts.append(hits[0])
    bounds = [0] + cuts + [len(lines)]
    new = [''.join(lines[a:b]) for a, b in zip(bounds, bounds[1:])]
    return {name: text for (name, old), text in zip(parts, new) if text != old}


def write_text(root, gs):
    """Code.gs's new text gs written, with each part it changes (tools/sheet_version.py --assign and --digest: line 1,
    VERSION and MANIFEST_SHA256 go into the parts that hold them). Returns the lines saying what changed. root may be the
    merge queue's shadow root: the parts are read in the checkout, written through root."""
    co = checkout(root)
    edits = cut_text(co, gs)
    for rel, text in edits.items():
        open(os.path.join(root, rel), 'w', encoding='utf-8').write(text)
    open(os.path.join(root, GS), 'w', encoding='utf-8').write(gs)
    return ['%s: written from %s' % (rel, GS) for rel in sorted(edits)]


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group()
    g.add_argument('--check', action='store_true')
    g.add_argument('--fix', action='store_true')
    g.add_argument('--cut', action='store_true')
    g.add_argument('--where', type=int, metavar='N')
    g.add_argument('--list', action='store_true')
    ap.add_argument('--root', default=ROOT, help=argparse.SUPPRESS)
    a = ap.parse_args()
    root = a.root
    co = checkout(root)
    if a.list:
        print('\n'.join(name for name, _ in sources(co)))
        return
    if a.where is not None:
        print(at(a.where, sources(co)))
        return
    if a.cut:
        edits = cut_text(co, read(co, GS))
        for rel, text in edits.items():
            open(os.path.join(root, rel), 'w', encoding='utf-8').write(text)
            print('%s carried back into %s' % (GS, rel))
        if not edits:
            print('%s: its own code is already in its parts' % GS)
    elif a.fix:
        parts = sources(co)
        bad = part_problems(co, parts)
        if bad:
            sys.exit('✗ ' + '\n✗ '.join(bad) + '\n✗ nothing written')
        gs = read(co, GS)
        want = wanted(parts, gs)
        if gs != want:
            n, has, _ = first_diff(gs, want)
            open(os.path.join(root, GS), 'w', encoding='utf-8').write(want)
            print('%s written from its parts. It differed first at line %d (%s), where it had %r: an edit made in %s itself is'
                  ' replaced (git diff %s shows it; --cut carries one into its part)' % (GS, n, at(n, parts), has[:100], GS, GS))
        for name, text in parts[:-1]:  # the copy of the version record in its part (head.gs) follows Code.gs's
            new = with_version(text, want)
            if new != text:
                open(os.path.join(root, name), 'w', encoding='utf-8').write(new)
                print('%s: its version record set to %s\'s (%s)' % (name, GS, version_record(want)[1]))
    bad = problems(co)
    if bad:
        sys.exit('✗ ' + '\n✗ '.join(bad))
    lag = [n for n, t in sources(co)[:-1] if with_version(t, read(co, GS)) != t]
    if lag:
        print('note: %s still holds an older copy of the version record than %s (%s, rule D3: Code.gs holds the assigned one);'
              ' python3 tools/sync_gs.py --fix writes it' % (', '.join(lag), GS, version_record(read(co, GS))[1]))
    parts = sources(co)
    print('%s is its source parts joined, byte for byte (%d parts and the core block, %d bytes): OK' % (
        GS, len(parts) - 1, len(joined(parts).encode('utf-8'))))


if __name__ == '__main__':
    main()
