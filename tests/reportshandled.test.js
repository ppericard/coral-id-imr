'use strict';
require('./slot.js').testGuard();
// reports-handled.json: the reports an agent carried into a PR, a Linear issue or a repository file, by report id (Pierre,
// 2026-11-29 07:09). core.js handledSeen thanks the player and admin.js repHandled hides the report from the Reports page,
// both by id alone; this checks the file itself, so a bad entry (a typo in an id, no evidence, a file that is not there)
// fails on the PR that adds it.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..');
const FILE = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports-handled.json'), 'utf8'));
// core.js REP_ID: the shape of a report id
const REP_ID = /^[a-z0-9]{1,20}$/;

test('reports-handled.json: every entry has a report id, a date and its evidence', () => {
  assert.ok(FILE && typeof FILE === 'object' && !Array.isArray(FILE), 'an object of report ids');
  for (const [id, e] of Object.entries(FILE)) {
    assert.match(id, REP_ID, `${id}: not a report id`);
    assert.ok(e && typeof e === 'object' && !Array.isArray(e), `${id}: an object`);
    assert.match(String(e.at), /^\d{4}-\d{2}-\d{2}$/, `${id}: "at" is the day it was marked, YYYY-MM-DD`);
    const known = ['pr', 'issue', 'ref', 'at'];
    assert.deepStrictEqual(
      Object.keys(e).filter(k => !known.includes(k)),
      [],
      `${id}: only pr, issue, ref and at (docs/DATA.md)`
    );
    assert.ok(e.pr !== undefined || e.issue !== undefined || e.ref !== undefined, `${id}: its evidence (pr, issue or ref)`);
    if (e.pr !== undefined) assert.ok(Number.isInteger(e.pr) && e.pr > 0, `${id}: pr is a PR number`);
    if (e.issue !== undefined) assert.match(String(e.issue), /^REE-\d+$/, `${id}: issue is a Linear identifier`);
    if (e.ref !== undefined) {
      const file = String(e.ref).split('#')[0];
      assert.ok(file && !file.startsWith('/') && !file.includes('..'), `${id}: ref is a repository path`);
      assert.ok(fs.existsSync(path.join(ROOT, file)), `${id}: ${file} is not in the repository`);
    }
  }
});
