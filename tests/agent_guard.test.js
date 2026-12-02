'use strict';
require('./slot.js').testGuard();
// tools/agent_guard.py, the agent-launch guard (docs/INTEGRATOR.md "Working with Pierre"; the rules core
// proposal's G5, with a log): a PreToolUse hook on the Agent tool refuses a launch without `model` or `effort` (a fork
// excepted), logs every launch in the git common dir, and tools/brief.py counts today's by model and effort. Also
// brief.py's line when this checkout's instructions differ from origin/main (the proposal's G13).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync, spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..'),
  TOOL = path.join(ROOT, 'tools', 'agent_guard.py'),
  SRC = fs.readFileSync(TOOL, 'utf-8');

const tmpLog = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'agents-')), 'launches.jsonl');
const check = ti => {
  const r = spawnSync('python3', [TOOL, '--check', JSON.stringify(ti)], {encoding: 'utf-8', timeout: 10000});
  assert.ok(r.status === 0 || r.status === 1, r.stderr);
  return r.status === 1 ? r.stdout : '';
};
// As the hook runs it: main's copy given with -c, the event on stdin.
const hook = (input, log) => {
  const r = spawnSync('python3', ['-I', '-c', SRC], {input, env: {...process.env, AGENT_LOG: log}, encoding: 'utf-8', timeout: 10000});
  assert.strictEqual(r.status, 0, r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout) : null;
};
const launch = (ti, extra = {}) =>
  JSON.stringify({hook_event_name: 'PreToolUse', session_id: 's1', tool_name: 'Agent', tool_input: ti, ...extra});
const readLog = f =>
  fs.existsSync(f)
    ? fs
        .readFileSync(f, 'utf-8')
        .trim()
        .split('\n')
        .map(l => JSON.parse(l))
    : [];

test('a launch needs both model and effort; the refusal names what is missing and the keys it saw', () => {
  const both = check({description: 'Fix', prompt: 'p'});
  assert.match(both, /sets no `model` nor `effort`/);
  assert.match(both, /Keys this launch carried: description, prompt\./);
  assert.match(check({description: 'Fix', prompt: 'p', model: 'sonnet'}), /sets no `effort`\./);
  assert.match(check({description: 'Fix', prompt: 'p', effort: 'high'}), /sets no `model`\./);
  assert.match(check({description: 'Fix', prompt: 'p', model: 'sonnet', effort: ''}), /sets no `effort`/);
  assert.strictEqual(check({description: 'Fix', prompt: 'p', model: 'sonnet', effort: 'medium'}), '');
  assert.strictEqual(check({description: 'Fix', prompt: 'p', model: 'opus', effort: 'high', subagent_type: 'Explore'}), '');
  // A fork runs on its parent's model and effort: both parameters are ignored there.
  assert.strictEqual(check({description: 'Fork', prompt: 'p', subagent_type: 'fork'}), '');
});

test('effort max needs a stated reason: a line starting "Effort max because:" in the description or the prompt', () => {
  const base = {description: 'Study', prompt: 'p', model: 'opus', effort: 'max'};
  const why = check(base);
  assert.match(why, /effort `max`/);
  assert.match(why, /Effort max because:/);
  assert.match(why, /description or the prompt/);
  assert.strictEqual(check({...base, prompt: 'Goal.\nEffort max because: a measured gain on #1611.\nMore.'}), '');
  assert.strictEqual(check({...base, description: 'Effort max because: gold set 2'}), '');
  assert.strictEqual(check({...base, prompt: '  Effort max because: indented is fine'}), '');
  // An empty reason, or the marker mid-line, is no reason.
  assert.match(check({...base, prompt: 'Effort max because:   '}), /Effort max because:/);
  assert.match(check({...base, prompt: 'We say Effort max because: here'}), /Effort max because:/);
  // Other levels, including xhigh, and forks are unchanged.
  assert.strictEqual(check({...base, effort: 'xhigh'}), '');
  assert.strictEqual(check({...base, effort: 'high'}), '');
  assert.strictEqual(check({description: 'Fork', prompt: 'p', subagent_type: 'fork', effort: 'max'}), '');
});

test('the hook logs a refused effort max like any launch, never the prompt', () => {
  const log = tmpLog();
  const d = hook(launch({description: 'Deep study', prompt: 'SECRET', model: 'opus', effort: 'max'}), log);
  assert.strictEqual(d.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(d.hookSpecificOutput.permissionDecisionReason, /Effort max because:/);
  assert.strictEqual(
    hook(launch({description: 'Deep study', prompt: 'x\nEffort max because: measured', model: 'opus', effort: 'max'}), log),
    null
  );
  const rows = readLog(log);
  assert.deepStrictEqual(
    rows.map(r => [r.effort, r.ok]),
    [
      ['max', false],
      ['max', true]
    ]
  );
  assert.ok(!JSON.stringify(rows).includes('SECRET'));
});

test('the hook: a deny with the reason, or nothing; every Agent launch logged, never its prompt', () => {
  const log = tmpLog();
  const d = hook(launch({description: 'Study the rules', prompt: 'SECRET PROMPT'}, {agent_id: 'agent-1', effort: {level: 'high'}}), log);
  assert.strictEqual(d.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.strictEqual(d.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(d.hookSpecificOutput.permissionDecisionReason, /docs\/INTEGRATOR\.md/);
  assert.strictEqual(hook(launch({description: 'Fix a test', prompt: 'p', model: 'sonnet', effort: 'medium'}), log), null);
  const [a, b] = readLog(log);
  assert.strictEqual(a.ok, false);
  assert.strictEqual(a.by, 'agent-1');
  assert.strictEqual(a.by_effort, 'high');
  assert.deepStrictEqual(a.keys, ['description', 'prompt']);
  assert.strictEqual(a.desc, 'Study the rules');
  assert.deepStrictEqual([b.ok, b.model, b.effort], [true, 'sonnet', 'medium']);
  assert.ok(!fs.readFileSync(log, 'utf-8').includes('SECRET PROMPT'), 'the prompt is never logged');
});

test('never blocks work by failing, and leaves other tools alone', () => {
  const log = tmpLog();
  assert.strictEqual(hook('not json', log), null);
  assert.strictEqual(hook('', log), null);
  assert.strictEqual(hook(JSON.stringify({tool_name: 'Bash', tool_input: {command: 'ls'}}), log), null);
  assert.deepStrictEqual(readLog(log), []);
  // A log that cannot be written changes nothing: the decision still comes.
  const d = hook(launch({description: 'x', prompt: 'p'}), '/nonexistent/dir/launches.jsonl');
  assert.strictEqual(d.hookSpecificOutput.permissionDecision, 'deny');
});

test('--report and the brief line: the day by model and effort, refusals counted, Manila day', () => {
  const log = tmpLog();
  const now = new Date();
  const t = new Date(now.getTime() - 60000).toISOString().replace(/\.\d+Z$/, '+00:00');
  const old = '2020-01-01T00:00:00+00:00';
  const rows = [
    {t, model: 'opus', effort: 'high', desc: 'design', ok: true},
    {t, model: 'opus', effort: 'high', desc: 'review', ok: true},
    {t, model: 'sonnet', effort: 'medium', desc: 'fix', ok: true},
    {t, type: 'fork', desc: 'fork', ok: true},
    {t, desc: 'no model', ok: false},
    {t: old, model: 'haiku', effort: 'low', ok: true}
  ];
  fs.writeFileSync(log, rows.map(r => JSON.stringify(r)).join('\n') + '\nnot json\n');
  const line = 'Agent launches today: 4 (opus/high 2, fork/- 1, sonnet/medium 1); 1 refused';
  const rep = execFileSync('python3', [TOOL, '--report'], {env: {...process.env, AGENT_LOG: log}, encoding: 'utf-8'});
  assert.ok(rep.includes(line), rep);
  assert.match(rep, /REFUSED -\/- no model/);
  const brief = execFileSync(
    'python3',
    ['-B', '-c', 'import sys; sys.path.insert(0, "tools"); import brief; print(brief.launches(None))'],
    {
      cwd: ROOT,
      env: {...process.env, AGENT_LOG: log},
      encoding: 'utf-8'
    }
  ).trim();
  assert.strictEqual(brief, line);
  const none = execFileSync('python3', ['-B', '-c', 'import sys; sys.path.insert(0, "tools"); import brief; print(brief.launches(None))'], {
    cwd: ROOT,
    env: {...process.env, AGENT_LOG: '/nonexistent/launches.jsonl'},
    encoding: 'utf-8'
  }).trim();
  assert.strictEqual(none, 'None', 'no log: no line, no error');
});

test("brief.py says when this checkout's instructions differ from origin/main, and is silent without origin/main", () => {
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 't',
    GIT_AUTHOR_EMAIL: 't@example.com',
    GIT_COMMITTER_NAME: 't',
    GIT_COMMITTER_EMAIL: 't@example.com'
  };
  const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], {env, encoding: 'utf-8'});
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-'));
  git(d, 'init', '-q', '-b', 'work');
  fs.writeFileSync(path.join(d, 'AGENTS.md'), 'one\n');
  fs.writeFileSync(path.join(d, 'app.js'), 'one\n');
  git(d, 'add', '.');
  git(d, 'commit', '-q', '-m', 'one');
  const drift = () =>
    execFileSync(
      'python3',
      [
        '-B',
        '-c',
        'import sys; sys.path.insert(0, sys.argv[1]); import brief; brief.ROOT = sys.argv[2]; print(brief.drift())',
        path.join(ROOT, 'tools'),
        d
      ],
      {
        encoding: 'utf-8'
      }
    ).trim();
  assert.strictEqual(drift(), '[]', 'no origin/main: silent');
  git(d, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  fs.writeFileSync(path.join(d, 'app.js'), 'two\n');
  assert.strictEqual(drift(), '[]', 'only the instruction files count');
  fs.writeFileSync(path.join(d, 'AGENTS.md'), 'two\n');
  assert.strictEqual(drift(), "['AGENTS.md']");
});

test(".claude/settings.json runs main's copy of the guard before every Agent launch, with the event on stdin", () => {
  const s = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude', 'settings.json'), 'utf-8'));
  const pre = (s.hooks.PreToolUse || []).find(h => h.matcher === 'Agent');
  assert.ok(pre, 'a PreToolUse hook on Agent');
  const cmd = pre.hooks[0].command;
  // Without origin/main the hook fetches it, or refuses: tests/hooks.test.js.
  assert.match(cmd, /F=tools\/agent_guard\.py; .*git show "origin\/main:\$F".*python3 -I -c "\$S"/);
});

// REE-379, rule W27: a part cut from a PR carries the Linear label "W27 cut" and is listed in tools/w27cuts.json; the
// guard refuses a launch that names it unless it declares a design note, or the design note is on main.
const CUT = {
  issue: 'REE-378',
  cut_from: [1701, 1704],
  design_note_pr: 1708,
  design_note_file: 'docs/reviews/2026-12-02-replay-and-mimicry-design.md',
  cut_on: '2026-12-02'
};
const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com'
};
const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], {env: GIT_ENV, encoding: 'utf-8'}).trim();
// A checkout whose origin/main lists `main` (a cuts list, or raw text) and holds `onMain` files; `tree` is the checkout's
// own, uncommitted copy of the list, `treeFiles` its own uncommitted files.
function checkout(t, {main, tree, onMain = {}, treeFiles = {}} = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'w27-'));
  t.after(() => fs.rmSync(d, {recursive: true, force: true}));
  const put = (f, text) => {
    fs.mkdirSync(path.dirname(path.join(d, f)), {recursive: true});
    fs.writeFileSync(path.join(d, f), typeof text === 'string' ? text : JSON.stringify(text));
  };
  git(d, 'init', '-q', '-b', 'main');
  put('README.md', 'x\n');
  if (main !== undefined) put('tools/w27cuts.json', main);
  for (const [f, text] of Object.entries(onMain)) put(f, text);
  git(d, 'add', '.');
  git(d, 'commit', '-q', '-m', 'main');
  git(d, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  if (tree !== undefined) put('tools/w27cuts.json', tree);
  for (const [f, text] of Object.entries(treeFiles)) put(f, text);
  return d;
}
const checkIn = (d, ti) => {
  const r = spawnSync('python3', [TOOL, '--check', JSON.stringify(ti)], {
    cwd: d,
    env: {...process.env, CLAUDE_PROJECT_DIR: d},
    encoding: 'utf-8',
    timeout: 10000
  });
  assert.ok(r.status === 0 || r.status === 1, r.stderr);
  return r.status === 1 ? r.stdout : '';
};
const build = (prompt, extra = {}) => ({description: 'Build', prompt, model: 'opus', effort: 'high', ...extra});
const NOTE = 'W27 design note: the real-log replay and the mimicry reach.';

test('W27: a launch naming a cut issue is refused until it declares a design note; the refusal says what to do', t => {
  const d = checkout(t, {main: {cuts: [CUT]}});
  const why = checkIn(d, build('Fix the replay tool for REE-378: offline order.'));
  assert.match(why, /agent-launch guard/);
  assert.match(why, /REE-378/);
  assert.match(why, /rule W27/);
  assert.match(why, /#1701, #1704/);
  assert.match(why, /#1708/);
  assert.match(why, /docs\/reviews\/2026-12-02-replay-and-mimicry-design\.md/);
  assert.match(why, /"W27 design note:"/);
  assert.match(why, /tools\/w27cuts\.json/);
  assert.match(why, /design note's PR is merged/);
  // The description names it too.
  assert.match(checkIn(d, build('p', {description: 'REE-378 fix'})), /REE-378/);
  // The launch's other checks come first.
  assert.match(checkIn(d, {description: 'REE-378', prompt: 'p'}), /sets no `model` nor `effort`/);
});

test('W27: a design-note launch passes: one marker line, at line start, with a subject', t => {
  const d = checkout(t, {main: {cuts: [CUT]}});
  assert.strictEqual(checkIn(d, build(`Goal.\n${NOTE}\nRead REE-378 and the PRs.`)), '');
  assert.strictEqual(checkIn(d, build('REE-378', {description: NOTE})), '');
  assert.strictEqual(checkIn(d, build(`   ${NOTE}\nREE-378`)), '');
  // An empty subject, or the marker mid-line, is no declaration.
  assert.match(checkIn(d, build('W27 design note:   \nREE-378')), /W27 design note:/);
  assert.match(checkIn(d, build('This is not a W27 design note: REE-378')), /W27 design note:/);
});

test('W27: the issue is matched as an id, in any case and in a branch name; other issues pass', t => {
  const d = checkout(t, {main: {cuts: [CUT]}});
  assert.match(checkIn(d, build('Continue claude/ree-378-pooled')), /REE-378/);
  assert.match(checkIn(d, build('(REE-378)')), /REE-378/);
  assert.strictEqual(checkIn(d, build('REE-3780 and REE-37 and REE-377 and AREE-378')), '');
  assert.strictEqual(checkIn(d, build('Fix the draw. #1701 and #1704 are open.')), '');
  assert.strictEqual(checkIn(d, build('Nothing named')), '');
});

test('W27: a launch naming two cut issues is refused for each that has no design note on main', t => {
  const two = {...CUT, issue: 'REE-390', design_note_pr: null, design_note_file: null, cut_from: [1800]};
  const d = checkout(t, {main: {cuts: [CUT, two]}});
  const why = checkIn(d, build('REE-378 and REE-390'));
  assert.match(why, /REE-378/);
  assert.match(why, /REE-390/);
  assert.match(why, /no design note yet/);
  assert.strictEqual(checkIn(d, build(`${NOTE}\nREE-378 and REE-390`)), '');
});

test('W27: once the design note is merged (its PR listed, its file on origin/main) launches pass', t => {
  const onMain = {[CUT.design_note_file]: '# Design\n'};
  assert.strictEqual(checkIn(checkout(t, {main: {cuts: [CUT]}, onMain}), build('Build REE-378 on the note.')), '');
  // The PR listed but the file not on main yet (the note still open): refused.
  assert.match(checkIn(checkout(t, {main: {cuts: [CUT]}}), build('Build REE-378.')), /REE-378/);
  // The file only in this checkout, not on origin/main: refused.
  const tree = checkout(t, {main: {cuts: [CUT]}, treeFiles: {[CUT.design_note_file]: '# Design\n'}});
  assert.match(checkIn(tree, build('Build REE-378.')), /REE-378/);
  // The file on main but no design-note PR listed: refused.
  const noPr = {...CUT, design_note_pr: null};
  assert.match(checkIn(checkout(t, {main: {cuts: [noPr]}, onMain}), build('Build REE-378.')), /REE-378/);
});

test("W27: a fork is checked like any launch (it carries a prompt); the list is origin/main's, then this checkout's", t => {
  const d = checkout(t, {main: {cuts: [CUT]}});
  assert.match(checkIn(d, {description: 'Fork', prompt: 'REE-378', subagent_type: 'fork'}), /REE-378/);
  assert.strictEqual(checkIn(d, {description: 'Fork', prompt: 'REE-377', subagent_type: 'fork'}), '');
  assert.strictEqual(checkIn(d, {description: 'Fork', prompt: `${NOTE}\nREE-378`, subagent_type: 'fork'}), '');
  // A cut the integrator has listed in its checkout bites before that PR is on main; main's entry wins for the same issue.
  const fresh = {...CUT, issue: 'REE-400', design_note_pr: null, design_note_file: null};
  const mine = checkout(t, {main: {cuts: [CUT]}, tree: {cuts: [CUT, fresh]}});
  assert.match(checkIn(mine, build('REE-400')), /REE-400/);
  const claim = checkout(t, {main: {cuts: [CUT]}, tree: {cuts: [{...CUT, design_note_file: 'README.md'}]}});
  assert.match(checkIn(claim, build('REE-378')), /docs\/reviews\/2026-12-02-replay/, "main's entry, not the checkout's");
});

test('W27: never blocks work by failing: no list, a broken list, a list of the wrong shape, no git', t => {
  for (const main of [undefined, 'not json', '[]', '{"cuts": 5}', '{"cuts": [null, 3, {"issue": 7}, {"cut_from": []}]}']) {
    assert.strictEqual(checkIn(checkout(t, {main}), build('REE-378')), '', String(main));
  }
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'w27-nogit-'));
  t.after(() => fs.rmSync(bare, {recursive: true, force: true}));
  fs.mkdirSync(path.join(bare, 'tools'));
  assert.strictEqual(checkIn(bare, build('REE-378')), '');
  // An entry with no design-note fields still refuses, naming that there is no note yet.
  const lean = {issue: 'REE-401'};
  assert.match(checkIn(checkout(t, {main: {cuts: [lean]}}), build('REE-401')), /no design note yet/);
});

test("W27: the hook denies with the reason, logs the refusal, passes a design note; main's copy given with -c", t => {
  const d = checkout(t, {main: {cuts: [CUT]}});
  const log = tmpLog();
  const run = ti => {
    const r = spawnSync('python3', ['-I', '-c', SRC], {
      input: launch(ti, {cwd: d}),
      cwd: d,
      env: {...process.env, AGENT_LOG: log, CLAUDE_PROJECT_DIR: d},
      encoding: 'utf-8',
      timeout: 10000
    });
    assert.strictEqual(r.status, 0, r.stderr);
    return r.stdout.trim() ? JSON.parse(r.stdout) : null;
  };
  const denied = run({description: 'Build REE-378', prompt: 'SECRET', model: 'sonnet', effort: 'high'});
  assert.strictEqual(denied.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(denied.hookSpecificOutput.permissionDecisionReason, /W27 design note:/);
  assert.strictEqual(run({description: 'Design note', prompt: `${NOTE}\nREE-378`, model: 'opus', effort: 'high'}), null);
  const rows = readLog(log);
  assert.deepStrictEqual(
    rows.map(r => r.ok),
    [false, true]
  );
  assert.ok(!JSON.stringify(rows).includes('SECRET'));
});

test("tools/w27cuts.json: the integrator's list of cuts; REE-378 is seeded; every entry is complete", () => {
  const file = path.join(ROOT, 'tools', 'w27cuts.json');
  const list = JSON.parse(fs.readFileSync(file, 'utf-8'));
  assert.ok(Array.isArray(list.cuts) && list.cuts.length >= 1);
  assert.strictEqual(typeof list.about, 'string', 'the file says what it is and how it is kept');
  const seen = new Set();
  for (const c of list.cuts) {
    assert.match(c.issue, /^REE-\d+$/);
    assert.ok(!seen.has(c.issue), 'one entry per issue: ' + c.issue);
    seen.add(c.issue);
    assert.ok(Array.isArray(c.cut_from) && c.cut_from.length >= 1 && c.cut_from.every(n => Number.isInteger(n)), c.issue);
    assert.match(c.cut_on, /^\d{4}-\d{2}-\d{2}$/, c.issue);
    // The design note: both fields, or neither (no note started yet).
    assert.strictEqual(c.design_note_pr == null, c.design_note_file == null, c.issue);
    if (c.design_note_file) {
      assert.ok(Number.isInteger(c.design_note_pr), c.issue);
      assert.match(c.design_note_file, /^docs\/reviews\/.+\.md$/, c.issue);
    }
  }
  const seed = list.cuts.find(c => c.issue === 'REE-378');
  assert.deepStrictEqual(seed, CUT);
});

test('W27: rule W27, the integrator handover, the tools table and the answers ledger name the guard', () => {
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf-8');
  const w27 = read('docs/rules/ship.md').split('### W27')[1].split('\n### ')[0];
  assert.match(w27, /tools\/w27cuts\.json/);
  assert.match(w27, /W27 cut/);
  assert.match(read('docs/INTEGRATOR.md'), /tools\/w27cuts\.json/);
  assert.match(read('docs/INTEGRATOR.md'), /W27 design note:/);
  assert.match(read('tools/README.md'), /w27cuts\.json/);
  assert.match(read('docs/ANSWERS.md'), /ok pour le garde-fou W27/);
});
