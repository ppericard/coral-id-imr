#!/usr/bin/env python3
"""For tests/syncgs.test.js: tools/sync_core.py's join and its parts-list reader on a parts list that is not core's (REE-380).
Reads ROOT, DIR, LIST, PATTERN, HEAD and TAIL from argv, prints the joined text; the reader's refusals exit with their reason.

    python3 tests/joinparts_probe.py ROOT DIR LIST PATTERN HEAD TAIL
"""
import os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
from sync_core import join_parts, load_parts

root, directory, listfile, pattern, head, tail = sys.argv[1:7]
names = load_parts(root, directory, listfile, re.compile(pattern))
texts = [open(os.path.join(root, directory, n), encoding='utf-8').read() for n in names]
sys.stdout.write(join_parts(texts, head, tail))
