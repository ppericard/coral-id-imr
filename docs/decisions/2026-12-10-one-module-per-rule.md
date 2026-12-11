# One module per rule, whatever the language: Python calls the JS module, and each rule has one home

Date: 2026-12-10. PR: #1877. Rules or docs touched: W12; docs/spec/tools.md "core_cli.js, corecall.py"; REE-421,
REE-425.

## Context

One rule, the photos counted toward a target, was written separately in `admin.js`, `autosort.js` and two Python tools
(#1852); Codex found the copies one at a time. Pierre, 06:39 (REE-421): «Ce principe d'avoir un module pour une chose,
quel que soit finalement le langage de code, moi j'aimerais qu'il soit appliqué partout». The audit of REE-421 found 88
rules written more than once across JS, the sheet's `.gs` and Python, 11 of whose copies disagree today (P1).

The rules run on the phone, in the admin and in the Apps Script sheet, all JS. The data tools are Python.

## Decision

- At 07:59 Pierre approved the plan's step 0 (the foundations), then the P1s, the P2s zone by zone, the migrations and
  every P3. In the same message he asked a question about the tests: «D'ailleurs, tu parles des tests. Est-ce qu'on
  n'a pas le même problème sur les tests? C'est-à-dire qu'en fait, des tests qui sont dupliqués parce que le code est
  dupliqué. Et du coup, ce qui permettrait de réduire les tests en ne testant qu'une seule fois un module, un bout de
  code qui est unique.» The integrator answered yes and put it in the plan: one module, one test suite, the parity
  tests between copies going with the copies. Pierre approved that plan in the same message («Ensuite, oui, ok…»).
- At 08:58, on the language, he answered «ok» to the integrator's recommendation: (a) the Python tools call the JS
  module through a Node entry point now, then (b) the tools that are mostly rule logic are ported to Node over time.
  Option (c), rules as data, stays for simple tables only.

## Consequences

- `tools/core_cli.js` is the one Node entry point: a Python tool calls a named function of `core.js` or `autosort.js`
  through `tools/corecall.py`, one Node start per batch. Only the functions of its allow-list run.
- `tests/onehome.test.js` names each rule's one home. A done rule fails on any copy; a pending one lists today's copies
  and fails on a new one. Each P1 fix flips its entry to done.
- A rule only Python applies (photo download, the licence lists) gets one Python module.
- Rule W12: a rule is tested once, at its home; a parity test between copies goes in the PR that removes the copy.
