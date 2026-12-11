// The count toward a target, a cap or a level, for the Python tools: the one rule of autosort.js (towardTarget,
// towardObs), which the admin runs in the browser, run here under Node, so a tool and the admin cannot count differently
// (rule P1, docs/decisions/2026-12-09-own-photos-bonus.md; Pierre: one module of code that implements the rule, called by
// every tool). tools/toward.py calls it once per batch.
//   node tools/toward.js < request.json > answer.json
// request: {"records": [photo record...], "groups": {key: [photo record...]}}, both optional.
// answer: {"flags": [towardTarget(record)...] in the order of records, "counts": {key: towardObs(group)}}.
const {towardTarget, towardObs} = require('../autosort.js');

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', d => (input += d));
process.stdin.on('end', () => {
  const q = JSON.parse(input || '{}'),
    out = {
      flags: (q.records || []).map(r => towardTarget(r)),
      counts: Object.fromEntries(Object.entries(q.groups || {}).map(([k, L]) => [k, towardObs(L)]))
    };
  process.stdout.write(JSON.stringify(out));
});
