'use strict';
require('./slot.js').testGuard();
// Rule A1's one exception (Pierre, 2026-11-29 06:43, REE-347): an agent's PR may change report statuses in curation.json and
// nothing else. tools/curation_guard.py (run by Checks on a pull request) refuses the rest; tools/report_status.py sets
// the statuses and touches nothing else. Both run on throwaway files and git repositories, never on the real curation.json.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync, execFileSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  GUARD = path.join(ROOT, 'tools', 'curation_guard.py'),
  TOOL = path.join(ROOT, 'tools', 'report_status.py');
// The admin writes the file with JSON.stringify(output(), null, 2) and a newline (admin.js): the fixtures use the same call.
const fmt = o => JSON.stringify(o, null, 2) + '\n';
const BASE = {
  v: 1,
  genera: {Acropora: {cover: 'imr-p15_i4'}},
  quality: {'a-1': 3},
  seen: {'cand:a-2': 1, 'rep:mw24niwt279y': 1},
  auto: {'2026-11-28': {'a-3': 'x'}},
  fish: {add: {'f-1': 'Pomacentridae'}},
  reps: {mw5oze0ikpnw: 'drop', waitone: 'wait'}
};
const clone = o => JSON.parse(JSON.stringify(o));
const edit = fn => {
  const c = clone(BASE);
  fn(c);
  return c;
};

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'repstatus-'));
const rm = d => fs.rmSync(d, {recursive: true, force: true});
const git = (d, ...a) =>
  execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], {
    encoding: 'utf8'
  }).trim();

// A repository whose base commit holds `before` and whose head commit holds `after` (an object, a string, or null for no file).
function guard(before, after) {
  const d = tmp();
  try {
    git(d, 'init', '-q');
    const put = v => {
      const f = path.join(d, 'curation.json');
      if (v === null) fs.rmSync(f, {force: true});
      else fs.writeFileSync(f, typeof v === 'string' ? v : fmt(v));
      git(d, 'add', '-A');
      git(d, 'commit', '-q', '--allow-empty', '-m', 'c');
      return git(d, 'rev-parse', 'HEAD');
    };
    const b = put(before),
      h = put(after);
    const r = spawnSync('python3', [GUARD, '--base', b, '--head', h], {cwd: d, encoding: 'utf8'});
    return {code: r.status, out: r.stdout + r.stderr};
  } finally {
    rm(d);
  }
}
const accepted = (name, after, before = BASE) =>
  test('guard accepts: ' + name, () => {
    const r = guard(before, after);
    assert.strictEqual(r.code, 0, r.out);
  });
const refused = (name, after, re, before = BASE) =>
  test('guard refuses: ' + name, () => {
    const r = guard(before, after);
    assert.strictEqual(r.code, 1, 'exit code; ' + r.out);
    assert.match(r.out, re);
  });

// A change that is not a report status.
accepted('no change', BASE);
refused(
  'a genus cover changed',
  edit(c => (c.genera.Acropora.cover = 'other')),
  /other than report statuses[^\n]*\/genera\/Acropora\/cover/
);
refused(
  'a quality added',
  edit(c => (c.quality['a-9'] = 1)),
  /\/quality\/a-9 \(added\)/
);
refused(
  'a seen key that is not a report (a photo rejection)',
  edit(c => (c.seen['cand:a-9'] = 1)),
  /\/seen\/cand:a-9 \(added\)/
);
refused(
  'a non-report seen key whose value changed',
  edit(c => (c.seen['cand:a-2'] = 0)),
  /\/seen\/cand:a-2/
);
refused(
  'a non-report seen key removed',
  edit(c => delete c.seen['cand:a-2']),
  /other than report statuses[^\n]*\/seen/
);
refused(
  'a fish entry changed',
  edit(c => (c.fish.add['f-1'] = 'Labridae')),
  /\/fish\/add\/f-1/
);
refused(
  'a whole key dropped (the auto log)',
  edit(c => delete c.auto),
  /\/auto \(removed\)/
);
refused(
  'a report status together with a photo change',
  edit(c => {
    c.reps.newone = 'wait';
    c.quality['a-1'] = 5;
  }),
  /\/quality\/a-1/
);
refused('the file added by the PR', BASE, /adds the file/, null);
refused('the file deleted', null, /deletes the file/);
refused('a file that does not parse', '{"v": 1,', /does not parse/);

// A report status, as the admin writes it.
accepted(
  'a report set to Done (open to Done)',
  edit(c => (c.seen['rep:openone'] = 1))
);
accepted(
  'a report set to Stand-by',
  edit(c => (c.reps.openone = 'wait'))
);
accepted(
  'a report set to Dismissed',
  edit(c => (c.reps.openone = 'drop'))
);
accepted(
  'Stand-by to Done (its reps entry goes, its seen mark comes)',
  edit(c => {
    delete c.reps.waitone;
    c.seen['rep:waitone'] = 1;
  })
);
accepted(
  'Stand-by to Dismissed',
  edit(c => (c.reps.waitone = 'drop'))
);
test('guard accepts: the first reports marked (no seen, no reps before)', () => {
  const r = guard({v: 1, genera: {}}, {v: 1, genera: {}, seen: {'rep:abc123': 1}, reps: {xyz: 'wait'}});
  assert.strictEqual(r.code, 0, r.out);
});
accepted('keys in another order (the parsed files are equal)', Object.fromEntries(Object.entries(BASE).reverse()));

// The removal of a report mark (decided: refused: it reopens the report or takes the player's thanks back).
refused(
  'the Done mark removed (a reopening)',
  edit(c => delete c.seen['rep:mw24niwt279y']),
  /report mw24niwt279y: the change reopens it/
);
refused(
  'a Stand-by entry removed (a reopening)',
  edit(c => delete c.reps.waitone),
  /report waitone: the change reopens it/
);
refused(
  'a Dismissed entry removed (a reopening)',
  edit(c => delete c.reps.mw5oze0ikpnw),
  /report mw5oze0ikpnw: the change reopens it/
);
refused(
  'a Done report put on Stand-by',
  edit(c => {
    delete c.seen['rep:mw24niwt279y'];
    c.reps.mw24niwt279y = 'wait';
  }),
  /report mw24niwt279y: the change takes it from done to wait/
);
refused(
  'a Dismissed report set to Done',
  edit(c => {
    delete c.reps.mw5oze0ikpnw;
    c.seen['rep:mw5oze0ikpnw'] = 1;
  }),
  /report mw5oze0ikpnw: the change takes it from drop to done/
);
refused(
  'a Dismissed report put on Stand-by',
  edit(c => (c.reps.mw5oze0ikpnw = 'wait')),
  /from drop to wait/
);

// An entry the admin could not have written.
refused(
  'a report id with a capital',
  edit(c => (c.reps.AbC = 'wait')),
  /report id 'AbC' is not a report id/
);
refused(
  'a report id with a space or a colon',
  edit(c => (c.seen['rep:a b'] = 1)),
  /report id 'a b' is not a report id/
);
refused(
  'a report id of 21 characters',
  edit(c => (c.reps['a'.repeat(21)] = 'drop')),
  /is not a report id/
);
refused(
  'a reps value that is not wait or drop',
  edit(c => (c.reps.openone = 'open')),
  /`reps` value must be "wait" or "drop"/
);
refused(
  'a Done mark that is not 1',
  edit(c => (c.seen['rep:openone'] = 2)),
  /Done mark must be 1/
);
refused(
  'a Done mark that is true',
  edit(c => (c.seen['rep:openone'] = true)),
  /Done mark must be 1/
);
refused(
  'a report both Done and in reps',
  edit(c => {
    c.seen['rep:openone'] = 1;
    c.reps.openone = 'wait';
  }),
  /both Done and in `reps`/
);
refused(
  'seen that is not a map',
  edit(c => (c.seen = [1])),
  /must be maps/
);

test('Checks runs the guard with the base and the merge as head, and no `if:` reads the event (the train can reuse the job)', () => {
  const checks = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'checks.yml'), 'utf8');
  const cmd = 'python3 tools/curation_guard.py --base HEAD^1 --head HEAD --if-pull-request';
  const at = checks.indexOf(cmd);
  assert.ok(at > 0, 'checks.yml runs ' + cmd);
  const step = checks.slice(checks.lastIndexOf('- name:', at), at);
  assert.doesNotMatch(step, /\bif:|github\.event/, 'tools/train_reuse.py refuses a job whose text reads its event');
});

test('--if-pull-request: checked on a pull request run, skipped on any other event', () => {
  const run = event => {
    const d = tmp();
    try {
      git(d, 'init', '-q');
      for (const v of [BASE, edit(c => (c.genera.Acropora.cover = 'other'))]) {
        fs.writeFileSync(path.join(d, 'curation.json'), fmt(v));
        git(d, 'add', '-A');
        git(d, 'commit', '-q', '-m', 'c');
      }
      const env = {...process.env, GITHUB_EVENT_NAME: event};
      if (event === undefined) delete env.GITHUB_EVENT_NAME;
      return spawnSync('python3', [GUARD, '--base', 'HEAD^1', '--head', 'HEAD', '--if-pull-request'], {cwd: d, encoding: 'utf8', env});
    } finally {
      rm(d);
    }
  };
  assert.strictEqual(run('pull_request').status, 1, 'a non-report change fails on a pull request run');
  for (const e of ['push', 'workflow_run', 'workflow_dispatch', undefined]) assert.strictEqual(run(e).status, 0, String(e));
});

// The tool.
function tool(text, status, ids, file = 'curation.json') {
  const d = tmp();
  try {
    const f = path.join(d, file);
    fs.writeFileSync(f, text);
    const r = spawnSync('python3', [TOOL, status, ...ids, '--file', f], {encoding: 'utf8'});
    return {code: r.status, out: r.stdout + r.stderr, text: fs.readFileSync(f, 'utf8')};
  } finally {
    rm(d);
  }
}
// The lines that differ, a trailing comma aside (a new last entry moves the comma to the one before it).
const lines = t => t.split('\n').map(l => l.replace(/,$/, ''));
const changedLines = (a, b) => {
  const A = new Set(lines(a)),
    B = new Set(lines(b));
  return {gone: lines(a).filter(l => !B.has(l)), added: lines(b).filter(l => !A.has(l))};
};

test('tool: Done sets seen "rep:<id>", sorted, and the file differs by those lines only', () => {
  const before = fmt(BASE),
    r = tool(before, 'done', ['zz9', 'aa1']);
  assert.strictEqual(r.code, 0, r.out);
  const want = clone(BASE);
  want.seen = {'cand:a-2': 1, 'rep:aa1': 1, 'rep:mw24niwt279y': 1, 'rep:zz9': 1};
  assert.strictEqual(r.text, fmt(want));
  assert.deepStrictEqual(changedLines(before, r.text), {gone: [], added: ['    "rep:aa1": 1', '    "rep:zz9": 1']});
});

test('tool: Stand-by and Dismiss write reps, sorted', () => {
  let r = tool(fmt(BASE), 'wait', ['bb2']);
  assert.strictEqual(r.code, 0, r.out);
  assert.deepStrictEqual(JSON.parse(r.text).reps, {bb2: 'wait', mw5oze0ikpnw: 'drop', waitone: 'wait'});
  assert.deepStrictEqual(Object.keys(JSON.parse(r.text).reps), ['bb2', 'mw5oze0ikpnw', 'waitone']);
  r = tool(fmt(BASE), 'drop', ['bb2', 'waitone']);
  assert.strictEqual(r.code, 0, r.out);
  assert.deepStrictEqual(JSON.parse(r.text).reps, {bb2: 'drop', mw5oze0ikpnw: 'drop', waitone: 'drop'});
});

test('tool: Stand-by to Done moves the entry from reps to seen, as repStatusSet does', () => {
  const r = tool(fmt(BASE), 'done', ['waitone']);
  assert.strictEqual(r.code, 0, r.out);
  const got = JSON.parse(r.text);
  assert.strictEqual(got.seen['rep:waitone'], 1);
  assert.deepStrictEqual(got.reps, {mw5oze0ikpnw: 'drop'});
});

test('tool: a map that empties is left out, and seen and reps are placed where the admin writes them', () => {
  const small = {v: 1, genera: {A: {}}, auto: {'2026-11-28': {x: 'y'}}, content: {k: 1}};
  let r = tool(fmt(small), 'done', ['aa1']);
  assert.deepStrictEqual(Object.keys(JSON.parse(r.text)), ['v', 'genera', 'seen', 'auto', 'content']);
  r = tool(fmt(small), 'wait', ['aa1']);
  assert.deepStrictEqual(Object.keys(JSON.parse(r.text)), ['v', 'genera', 'auto', 'content', 'reps']);
  const only = {v: 1, genera: {}, reps: {aa1: 'wait'}};
  r = tool(fmt(only), 'done', ['aa1']);
  assert.strictEqual(r.text, fmt({v: 1, genera: {}, seen: {'rep:aa1': 1}}));
});

test('tool: the result passes the guard against the file it started from', () => {
  const d = tmp();
  try {
    git(d, 'init', '-q');
    const f = path.join(d, 'curation.json');
    fs.writeFileSync(f, fmt(BASE));
    git(d, 'add', '-A');
    git(d, 'commit', '-q', '-m', 'a');
    const a = git(d, 'rev-parse', 'HEAD');
    for (const [s, ids] of [
      ['done', ['n1', 'n2', 'waitone']],
      ['wait', ['n3']],
      ['drop', ['n4', 'waitone']]
    ]) {
      execFileSync('python3', [TOOL, s, ...ids, '--file', f]);
      git(d, 'commit', '-q', '-am', s);
      const r = spawnSync('python3', [GUARD, '--base', a, '--head', 'HEAD'], {cwd: d, encoding: 'utf8'});
      assert.strictEqual(r.status, 0, s + ': ' + r.stdout + r.stderr);
      git(d, 'reset', '-q', '--hard', a);
    }
  } finally {
    rm(d);
  }
});

for (const bad of ['', 'AbC', 'rep:abc', 'a b', 'a'.repeat(21), 'a-b', 'é', '../x', 'mw24niwt279y,x']) {
  test('tool refuses the id ' + JSON.stringify(bad) + ' and writes nothing', () => {
    const before = fmt(BASE),
      r = tool(before, 'done', ['aa1', bad]);
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, /not a report id/);
    assert.strictEqual(r.text, before);
  });
}

test('tool refuses to reopen or to move a Done or Dismissed report, and writes nothing', () => {
  const before = fmt(BASE);
  for (const [s, id, re] of [
    ['wait', 'mw24niwt279y', /is done/],
    ['drop', 'mw24niwt279y', /is done/],
    ['done', 'mw5oze0ikpnw', /is drop/],
    ['wait', 'mw5oze0ikpnw', /is drop/]
  ]) {
    const r = tool(before, s, [id]);
    assert.strictEqual(r.code, 1, r.out);
    assert.match(r.out, re);
    assert.strictEqual(r.text, before);
  }
});

test('tool: the same status again is no change; a file not in the admin format is refused', () => {
  let r = tool(fmt(BASE), 'done', ['mw24niwt279y']);
  assert.strictEqual(r.code, 0, r.out);
  assert.match(r.out, /No change/);
  assert.strictEqual(r.text, fmt(BASE));
  const four = JSON.stringify(BASE, null, 4) + '\n';
  r = tool(four, 'done', ['aa1']);
  assert.strictEqual(r.code, 1, r.out);
  assert.match(r.out, /not in the admin's format/);
  assert.strictEqual(r.text, four);
  r = tool(fmt(BASE).trimEnd(), 'done', ['aa1']);
  assert.strictEqual(r.code, 1, 'no final newline');
});

test('tool: the id pattern is core.js REP_ID, and a non-ASCII value is kept as the admin writes it', () => {
  const core = fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8'),
    js = core.match(/const REP_ID = \/(\^\[a-z0-9\]\{1,20\}\$)\//);
  assert.ok(js, 'core.js REP_ID');
  assert.ok(fs.readFileSync(TOOL, 'utf8').includes('re.compile(r"' + js[1] + '")'), 'tools/report_status.py REP_ID differs from core.js');
  const withName = edit(c => (c.fish.add['f-é'] = 'Pomacentridae ✓'));
  const r = tool(fmt(withName), 'done', ['aa1']);
  assert.strictEqual(r.code, 0, r.out);
  assert.ok(r.text.includes('"f-é": "Pomacentridae ✓"'));
});
