'use strict';
require('./slot.js').testGuard();
// The deny rules of .claude/settings.json (REE-345; Pierre, 2026-12-03 08:36-08:37 Manila: «ok»). Exactly two things, so
// a later edit cannot drop them and nothing GitHub's rulesets already cover is repeated there (force-push and deletion
// of main and release): (1) a plain `git push` to main or release, in every form a Bash rule can match, never a push of
// a claude/, codex/, train/ or ccr- branch; (2) every write tool of the Google Sheets connector, by its exact name, the
// read tools left allowed (AGENTS.md "Always ask first": the sync sheet is read-only for agents).
// The merge train pushes from its own process (tools/train.py: `git push` through subprocess), never as a Bash tool call,
// so no Bash rule reaches it: checked on the source below.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  PERMS = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude', 'settings.json'), 'utf-8')).permissions,
  DENY = PERMS.deny;

const SHEETS = 'mcp__Google_Sheets__',
  WRITES = [
    'append_values',
    'batch_clear_values',
    'copy_sheet_to_another_spreadsheet',
    'insert_dimension',
    'update_formulas',
    'update_spreadsheet',
    'update_values'
  ],
  READS = ['get_values', 'get_spreadsheet'];

// Claude Code's Bash rule matching (docs: "Configure permissions", Wildcard patterns, Compound commands): `*` is any text
// including spaces, a rule without `*` is an exact match, a trailing ` *` that is the only wildcard also matches the bare
// command; a compound command is split at && || ; | and a deny rule applies when any part matches.
const bashRule = rule => {
  const m = /^Bash\((.*)\)$/.exec(rule);
  return m ? m[1] : null;
};
const matches = (pattern, command) => {
  const re = p =>
    new RegExp(
      '^' +
        p
          .split('*')
          .map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
          .join('.*') +
        '$'
    );
  if (re(pattern).test(command)) return true;
  return pattern.endsWith(' *') && pattern.split('*').length === 2 && command === pattern.slice(0, -2);
};
const denied = command =>
  command
    .split(/&&|\|\||;|\|/)
    .map(c => c.trim())
    .some(c => DENY.some(r => bashRule(r) !== null && matches(bashRule(r), c)));

const PUSH_TO = ['main', 'release'],
  // Every way a push names its destination: the branch alone, `<src>:<branch>`, with refs/heads/, with options before or
  // after, after `cd <path> && `.
  forms = b => [
    `git push origin ${b}`,
    `git push -q origin ${b}`,
    `git push -q -u origin ${b}`,
    `git push -u origin ${b}`,
    `git push origin ${b} -q`,
    `git push origin ${b} --dry-run`,
    `git push --dry-run origin ${b}`,
    `git push origin HEAD:${b}`,
    `git push -q -u origin HEAD:${b}`,
    `git push origin HEAD:refs/heads/${b}`,
    `git push -q -u origin HEAD:refs/heads/${b}`,
    `git push origin HEAD:refs/heads/${b} -q`,
    `git push origin ${b}:${b}`,
    `git push origin ${b}:refs/heads/${b}`,
    `git push origin refs/heads/${b}`,
    `git push origin refs/heads/${b}:refs/heads/${b}`,
    `git push origin claude/ree-345-x:${b}`,
    `git push origin 0123abc:${b}`,
    `git push origin 0123abc:refs/heads/${b}`,
    `git push origin +HEAD:${b}`,
    `cd /tmp/wt && git push -q -u origin ${b}`,
    `git status && git push origin HEAD:refs/heads/${b}`
  ];

test('a plain git push to main or release is denied in every form a Bash rule can match', () => {
  for (const b of PUSH_TO) for (const c of forms(b)) assert.ok(denied(c), 'denied: ' + c);
});

test('a push of a claude/, codex/, train/ or ccr- branch is not denied, in the forms the Bash guard allows and others', () => {
  const branches = [
    'claude/ree-345-deny-rules',
    'claude/fix-main',
    'claude/release-notes',
    'codex/ree-1-x',
    'codex/main-page',
    'train/20261203-083700',
    'train/20261203-083700-2',
    'ccr-abc123',
    'ccr-main',
    'ccr-release'
  ];
  for (const b of branches)
    for (const c of [
      `git push origin ${b}`,
      `git push -q origin ${b}`,
      `git push -q -u origin ${b}`,
      `git push origin HEAD:refs/heads/${b}`,
      `git push -q -u origin HEAD:refs/heads/${b}`,
      `git push origin ${b}:refs/heads/${b}`,
      `git push -q -u origin ${b}:refs/heads/${b}`,
      `git push origin HEAD:${b}`,
      `cd /tmp/wt && git push -q -u origin ${b}`
    ])
      assert.ok(!denied(c), 'allowed: ' + c);
  assert.ok(!denied('git push -q -u origin claude/x && git fetch origin main'), 'a fetch of main after a push of a branch');
  assert.ok(!denied('git fetch origin main'));
  assert.ok(!denied('git merge origin/main'));
  assert.ok(!denied('git log origin/main..HEAD'));
});

test('the Bash deny rules are the push rules for main and release and nothing else', () => {
  const bash = DENY.filter(r => bashRule(r) !== null);
  assert.ok(bash.length > 0);
  for (const r of bash) assert.match(bashRule(r), /^git push \*(?::| )(?:refs\/heads\/)?(?:main|release)(?: \*)?$/, r);
  // GitHub's rulesets on main and release already block force-push and deletion (REE-345, Pierre's question of 08:36): no rule repeats them.
  for (const r of bash) assert.ok(!/force|--delete|-d |\+/.test(r), 'no force-push or deletion rule: ' + r);
});

test('every write tool of the Google Sheets connector is denied by its exact name; the read tools stay allowed', () => {
  for (const w of WRITES) assert.ok(DENY.includes(SHEETS + w), SHEETS + w + ' is denied');
  for (const r of READS) {
    const tool = SHEETS + r;
    assert.ok(!DENY.includes(tool), tool + ' is not denied');
    // No server-wide rule or glob that would catch a read tool.
    for (const d of DENY.filter(d => !d.startsWith('Bash(')))
      assert.ok(
        !(d === 'mcp__Google_Sheets' || (d.includes('*') && new RegExp('^' + d.replace(/\*/g, '.*') + '$').test(tool))),
        tool + ' caught by ' + d
      );
  }
  // The MCP deny entries are exactly the seven writes, by exact name: a new write tool of the connector is a deliberate edit of this list.
  assert.deepStrictEqual(DENY.filter(d => !d.startsWith('Bash(')).sort(), WRITES.map(w => SHEETS + w).sort());
});

test('a deny rule is never also an allow rule', () => {
  for (const d of DENY) assert.ok(!PERMS.allow.includes(d), d);
});

test('the merge train pushes from its own process, not through a Bash tool call', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'train.py'), 'utf-8');
  const pushes = src.split('\n').filter(l => /git\('push'/.test(l));
  assert.ok(pushes.length >= 2, 'tools/train.py pushes through its git() helper');
  assert.ok(/subprocess\.run\(/.test(src.slice(src.indexOf('def git('), src.indexOf('def git(') + 600)), 'git() runs subprocess');
});
