#!/usr/bin/env python3
"""The offline fit's own filter on made-up answers (tests/statetime.test.js): tools/studies/ree395/rewrite-pr5/timefit.py
step, the joint update the core's stateStep must give to the last digit. Reads one JSON world on stdin, writes its
chances and every part after the last answer on stdout. No real answer (rules D1, D2). Standard library only.

    world: {model: {c, sdp, sdu, q0, q1, levels: [[id, sign, sd, nodes]]}, fix, T: the time side or null, E: the
            enlarging side or null, TN: the pooled nodes of that side, rows: [timefit.py rows]}
    T's mu: [[cell, outcome, mean]], mu0: [[outcome, mean]] (JSON has no tuple keys).
"""
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'tools', 'studies', 'ree395', 'rewrite-pr5', 'timefit.py')


def load():
    spec = importlib.util.spec_from_file_location('timefit', SRC)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def main():
    tf = load()
    w = json.load(sys.stdin)
    m = w['model']
    M = {'c': m['c'], 'sdp': m['sdp'], 'sdu': m['sdu'], 'q0': m['q0'], 'q1': m['q1'],
         'levels': [(L[0], L[1], L[2], L[3]) for L in m['levels']]}
    T = w.get('T')
    if T is not None:
        T = dict(T, mu={(c, y): v for c, y, v in T['mu']}, mu0={y: v for y, v in T['mu0']})
    E = w.get('E')
    TN = w.get('TN')
    players, e = {}, []
    for r in w['rows']:
        P = players.setdefault(r['p'], tf.new_player())
        e.append(tf.step(r, P, M, w['fix'], T, E, TN))
    json.dump({'e': e, 'players': players, 'TN': TN, 'levels': [L[3] for L in M['levels']]}, sys.stdout)


if __name__ == '__main__':
    main()
