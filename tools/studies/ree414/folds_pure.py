#!/usr/bin/env python3
"""REE-414, step 1: the pooled side without each test device, the "pure" variant only.

    python3 tools/studies/ree414/folds_pure.py <export.json> <folds.json>

Read-only and offline. It runs ../ree395/rewrite-pr6/folds.py (PR 5's model fitted once on every device and once
without each device with 100 answers or more) for its "pure" variant alone, the one T3's held-out replay builds its
models from (../ree395/rewrite-pr6/timereplay.js foldModel). The other two variants are not needed here and would
double the compute. Both files stay outside the repository (rule D2). It takes the machine slot (rule W24) through
folds.py.
"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'ree395', 'rewrite-pr6', 'folds.py')


def main(argv):
    spec = importlib.util.spec_from_file_location('folds', SRC)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.VARIANTS = ('pure',)
    return mod.main(argv)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
