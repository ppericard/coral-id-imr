'use strict';
require('./slot.js').testGuard();
// tools/stop_guard.py, the Stop hook that keeps the integrator's turn open in mode auto while no agent was launched, or
// no sweep ran, within one check-in interval (REE-244, REE-302). It reads the mode, the launch log and the interval
// through tools/brief.py. Offline: a temporary checkout, a fake launch log in tools/agent_guard.py's format, no gh
// (rule D1). The real hook command is run in tests/hooks.test.js.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf-8'),
  SID = 'integrator-session';

// A checkout with tools/checkin.md and, when given, a .claude/work-mode file (what tools/mode.py writes); the launch log
// beside it.
function setup(t, {mode = 'auto', checkin = true} = {}) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'stopguard-')),
    root = path.join(top, 'root');
  t.after(() => fs.rmSync(top, {recursive: true, force: true}));
  fs.mkdirSync(path.join(root, 'docs'), {recursive: true});
  fs.mkdirSync(path.join(root, 'tools'));
  if (checkin) fs.copyFileSync(path.join(ROOT, 'tools/checkin.md'), path.join(root, 'tools/checkin.md'));
  if (mode) {
    fs.mkdirSync(path.join(root, '.claude'));
    fs.writeFileSync(path.join(root, '.claude/work-mode'), `${mode}\nPierre, a date\n`);
  }
  return {top, root, log: path.join(top, 'launches.jsonl')};
}

// Launches [minutes ago, description, extra fields], by the integrator's main thread unless the fields say otherwise.
function withLog(s, entries) {
  fs.writeFileSync(
    s.log,
    entries
      .map(([ago, desc, more]) =>
        JSON.stringify({
          t: new Date(Date.now() - ago * 60e3).toISOString().replace(/\.\d+Z$/, '+00:00'),
          sid: SID,
          model: 'sonnet',
          effort: 'high',
          desc,
          ok: true,
          ...more
        })
      )
      .join('\n') + '\n'
  );
  return s;
}

const stopEv = (more = {}) =>
  JSON.stringify({session_id: SID, hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: 'Done.', ...more});

// The guard run as a file, as `python3 tools/stop_guard.py` (it loads the brief.py beside it); null when it lets the
// stop through, else the block's reason.
function run(s, ev = stopEv()) {
  const r = spawnSync('python3', [path.join(ROOT, 'tools/stop_guard.py')], {
    input: ev,
    env: {...process.env, CLAUDE_PROJECT_DIR: s.root, AGENT_LOG: s.log, PATH: '/usr/bin:/bin'},
    cwd: s.top,
    encoding: 'utf-8',
    timeout: 20000
  });
  assert.strictEqual(r.status, 0, r.stderr);
  if (!r.stdout.trim()) return null;
  const out = JSON.parse(r.stdout);
  assert.strictEqual(out.decision, 'block');
  return out.reason;
}

test('mode auto: no launch and no sweep within one interval holds the stop, with steps 3 and 4 named', t => {
  const s = withLog(setup(t), [[200, 'Fix the draw (REE-1)']]);
  const why = run(s);
  assert.match(why, /^Held by the stop guard \(tools\/stop_guard\.py\), mode auto/);
  assert.match(why, /⚠ No agent launched for 3h20m, more than one check-in interval \(90 min\)/);
  assert.match(why, /⚠ No sweep for as long as the launch log goes back/);
  assert.match(why, /steps 3 and 4 of tools\/checkin\.md/);
  assert.match(why, /every open issue, whatever its column/);
  assert.match(why, /about 4 agents at work/);
  assert.match(why, /description starting "Sweep"/);
  assert.match(why, /"No launch possible:"/);
});

test('a recent sweep is a recent launch: the stop passes; a recent launch without a sweep names the sweep alone', t => {
  assert.strictEqual(
    run(
      withLog(setup(t), [
        [200, 'Fix the draw'],
        [10, 'Sweep of the open issues']
      ])
    ),
    null
  );
  const why = run(
    withLog(setup(t), [
      [120, 'Sweep of 05:00'],
      [10, 'Fix the draw']
    ])
  );
  assert.match(why, /⚠ No sweep for 2h00m/);
  assert.doesNotMatch(why, /No agent launched/);
  // A refused sweep is no sweep.
  assert.match(
    run(
      withLog(setup(t), [
        [120, 'Sweep of 05:00'],
        [10, 'Fix the draw'],
        [5, 'Sweep', {ok: false}]
      ])
    ),
    /No sweep for 2h00m/
  );
});

test('the interval is the one tools/checkin.md states; none stated holds nothing (no constant of its own)', t => {
  const s = withLog(setup(t), [
    [120, 'Sweep of 05:00'],
    [100, 'Fix the draw']
  ]);
  assert.match(run(s), /\(90 min\)/);
  const f = path.join(s.root, 'tools/checkin.md');
  fs.writeFileSync(f, read('tools/checkin.md').replace('every 90 minutes day and night', 'every 150 minutes day and night'));
  assert.strictEqual(run(s), null, 'within 150 minutes');
  fs.writeFileSync(f, 'Nothing here.\n');
  assert.strictEqual(run(s), null);
  assert.strictEqual(run(withLog(setup(t, {checkin: false}), [[300, 'Fix the draw']])), null, 'no checkin.md');
  assert.doesNotMatch(read('tools/stop_guard.py'), /\b90\b|5400/);
});

test('pilote, no work-mode file, or a STATUS mode line (retired): never held', t => {
  const old = [[600, 'Fix the draw']];
  assert.strictEqual(run(withLog(setup(t, {mode: 'pilote'}), old)), null);
  assert.strictEqual(run(withLog(setup(t, {mode: null}), old)), null);
  const s = withLog(setup(t), old);
  fs.writeFileSync(path.join(s.root, '.claude/work-mode'), 'No mode here.\n');
  assert.strictEqual(run(s), null);
  // The retired STATUS line holds nothing, and no file at all is pilote.
  const gone = withLog(setup(t, {mode: null}), old);
  fs.writeFileSync(path.join(gone.root, 'docs/STATUS.md'), '# Status\n\nMode: auto (Pierre, a date)\n');
  assert.strictEqual(run(gone), null);
  // A switch is read at the next stop: auto holds, then pilote lets it through, no commit between.
  const sw = withLog(setup(t, {mode: 'auto'}), old);
  assert.ok(run(sw));
  fs.writeFileSync(path.join(sw.root, '.claude/work-mode'), 'pilote\n');
  assert.strictEqual(run(sw), null);
  assert.ok(run(withLog(setup(t, {mode: 'auto'}), old)), 'the same log holds the stop in mode auto');
});

test('the main session that launches agents only: a subagent, another session, no launch log are never held', t => {
  const s = withLog(setup(t), [[300, 'Fix the draw']]);
  assert.strictEqual(run(s, stopEv({hook_event_name: 'SubagentStop', agent_id: 'a1'})), null);
  assert.strictEqual(run(s, stopEv({agent_id: 'a1'})), null, 'a Stop carrying an agent id is not the main agent');
  assert.strictEqual(run(s, stopEv({session_id: 'another-session'})), null, 'a session that never launched an agent');
  assert.strictEqual(run(s, stopEv({session_id: undefined})), null);
  // Launches made only by this session's subagents do not make it the integrator.
  assert.strictEqual(run(withLog(setup(t), [[300, 'Fix the draw', {by: 'agent-1'}]])), null);
  // A refused launch from the main thread does.
  assert.ok(run(withLog(setup(t), [[300, 'Fix the draw', {ok: false}]])));
  // No log to read: a missing tool lets the stop through; a readable log that is stale never does.
  const none = setup(t);
  assert.strictEqual(run(none), null);
  fs.writeFileSync(none.log, 'not json\n');
  assert.strictEqual(run(none), null, 'a log with no launch of this session');
});

test('stop_hook_active: held again until a launch clears it, or the last message says why none is possible', t => {
  const s = withLog(setup(t), [[200, 'Fix the draw']]);
  const again = stopEv({stop_hook_active: true, last_assistant_message: 'Nothing ready, I will wait.'});
  assert.ok(run(s, again), 'held again: nothing was launched since the block');
  // A launch of work since the block: what remains is the sweep alone.
  withLog(s, [
    [200, 'Fix the draw'],
    [1, 'REE-2 build']
  ]);
  const why = run(s, again);
  assert.match(why, /No sweep/);
  assert.doesNotMatch(why, /No agent launched/);
  // Then the sweep: the stop passes.
  withLog(s, [
    [200, 'Fix the draw'],
    [1, 'REE-2 build'],
    [0, 'Sweep of the open issues']
  ]);
  assert.strictEqual(run(s, again), null);
  // The way out when no launch is possible: one line with the reason, read only after a block in this turn.
  withLog(s, [[200, 'Fix the draw']]);
  const said = 'Checked.\nNo launch possible: the Agent tool refuses every launch (guard error), reported on REE-244.\n';
  assert.strictEqual(run(s, stopEv({stop_hook_active: true, last_assistant_message: said})), null);
  assert.ok(run(s, stopEv({stop_hook_active: false, last_assistant_message: said})), 'not before a block');
  assert.ok(run(s, stopEv({stop_hook_active: true, last_assistant_message: 'No launch possible:'})), 'a reason is required');
  assert.ok(run(s, stopEv({stop_hook_active: true, last_assistant_message: 'I wrote "No launch possible: x" earlier'})));
});

test('a broken event, or no brief.py to read the signals with, lets the stop through', t => {
  const s = withLog(setup(t), [[300, 'Fix the draw']]);
  assert.strictEqual(run(s, 'not json'), null);
  assert.strictEqual(run(s, '[]'), null);
  // The guard alone, with no brief.py beside it: a missing tool.
  const lone = path.join(s.top, 'lone');
  fs.mkdirSync(lone);
  fs.copyFileSync(path.join(ROOT, 'tools/stop_guard.py'), path.join(lone, 'stop_guard.py'));
  const r = spawnSync('python3', [path.join(lone, 'stop_guard.py')], {
    input: stopEv(),
    env: {...process.env, CLAUDE_PROJECT_DIR: s.root, AGENT_LOG: s.log, PATH: '/usr/bin:/bin'},
    encoding: 'utf-8'
  });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual(r.stdout, '');
});
