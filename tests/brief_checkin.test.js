'use strict';
require('./slot.js').testGuard();
// tools/brief.py --checkin is what every send_later check-in of the integrator runs (REE-244): the live signals, then the
// reviewed text of tools/checkin.md, so the check-in's prompt is one fixed line and never a list of items. The work's
// source is Linear's Next view: the brief has no Linear access, so it prints the view's link and says the count is
// unknown, never a number. Offline: no gh on PATH, a proxy that never answers, a temporary checkout and queue log
// (rule D1).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf-8');

// A checkout with INTEGRATOR.md and (unless told otherwise) tools/checkin.md, and a queue directory with a log.
function setup({checkin = true, log = '17:35 #12 open abc1234 merge=clean\n18:02 #12 trained abc1234\n'} = {}) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'checkin-')),
    root = path.join(top, 'root'),
    queue = path.join(top, 'queue');
  fs.mkdirSync(path.join(root, 'docs'), {recursive: true});
  fs.mkdirSync(path.join(root, 'tools'));
  fs.mkdirSync(queue);
  fs.copyFileSync(path.join(ROOT, 'docs/INTEGRATOR.md'), path.join(root, 'docs/INTEGRATOR.md'));
  fs.copyFileSync(path.join(ROOT, 'docs/ROADMAP.md'), path.join(root, 'docs/ROADMAP.md'));
  if (checkin) fs.copyFileSync(path.join(ROOT, 'tools/checkin.md'), path.join(root, 'tools/checkin.md'));
  if (log !== null) fs.writeFileSync(path.join(queue, 'nightq.log'), log);
  // A PATH with python3, git and pgrep only: gh is never found, wherever the machine keeps it (CI has it in /usr/bin).
  const bin = path.join(top, 'bin');
  fs.mkdirSync(bin);
  for (const t of ['python3', 'git', 'pgrep']) {
    const at = spawnSync('which', [t], {encoding: 'utf-8'}).stdout.trim();
    if (at) fs.symlinkSync(at, path.join(bin, t));
  }
  return {root, queue, bin};
}

// The way a check-in may run it: the script on stdin, the checkout in CLAUDE_PROJECT_DIR, no gh, no network.
// s.log names a fake agent-launch log (tools/agent_guard.py's format); without one the log does not exist.
const exec = (s, flag, ...a) => {
  const r = spawnSync(path.join(s.bin, 'python3'), ['-I', '-', flag, ...a], {
    input: read('tools/brief.py'),
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: s.root,
      QUEUE_DIR: s.queue,
      AGENT_LOG: s.log || path.join(s.queue, 'none.jsonl'),
      HTTPS_PROXY: 'http://127.0.0.1:9',
      https_proxy: 'http://127.0.0.1:9',
      GH_TOKEN: '',
      PATH: s.bin
    },
    cwd: '/',
    encoding: 'utf-8',
    timeout: 20000
  });
  assert.strictEqual(r.status, 0, r.stderr);
  return r.stdout;
};
const run = (s, ...a) => exec(s, '--checkin', ...a);

// A fake launch log: each entry is [HH:MM Manila today, description, extra fields]; the status is given in `mode`.
const MANILA_DAY = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const utc = hm => new Date(`${MANILA_DAY}T${hm}:00+08:00`).toISOString().replace('.000Z', '+00:00');
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = hm => {
  const d = new Date(`${MANILA_DAY}T00:00:00Z`);
  return `${WEEKDAY[d.getUTCDay()]} ${String(d.getUTCDate()).padStart(2, '0')} ${MONTH[d.getUTCMonth()]} ${hm}`;
};
// The work mode, as tools/mode.py writes it: the git-ignored .claude/work-mode of the checkout.
const setMode = (s, mode, words = 'Pierre, a date') => {
  fs.mkdirSync(path.join(s.root, '.claude'), {recursive: true});
  fs.writeFileSync(path.join(s.root, '.claude/work-mode'), `${mode}\n${words}\n`);
};
function withLog(s, entries, mode) {
  s.log = path.join(s.queue, 'launches.jsonl');
  fs.writeFileSync(
    s.log,
    entries.map(([hm, desc, more]) => JSON.stringify({t: utc(hm), model: 'sonnet', effort: 'high', desc, ok: true, ...more})).join('\n') +
      '\n'
  );
  if (mode) setMode(s, mode);
  return s;
}

test('--checkin: the time line, every open issue (not Todo alone), PRs, queue, launches, then tools/checkin.md', () => {
  const s = setup();
  const out = run(s, '--at', '22:10');
  const [head, text] = out.split('\n\n# Check-in\n\n');
  const lines = head.split('\n');
  assert.match(lines[0], /^Manila \w{3} \d\d \w{3} 22:10 · quiet: after 17:30 \(Rule 0\)/);
  const sec = read('docs/INTEGRATOR.md').split('\n## Linear\n')[1];
  const view = label =>
    sec.match(new RegExp(`\\[${label}( \\(ready to start\\))?\\]\\((https://linear\\.app/reef-id/view/[0-9a-f-]{36})\\)`))[2];
  const team = k => `https://linear.app/reef-id/team/REE/${k}`;
  assert.ok(read('docs/ROADMAP.md').includes(`[active](${team('active')})`), 'the team views come from ROADMAP');
  assert.ok(read('docs/ROADMAP.md').includes(`[backlog](${team('backlog')})`));
  assert.strictEqual(
    lines[1],
    'Linear open issues: every one, whatever its column (Backlog, Todo, In Progress, In Review), not Todo alone: step 3 of tools/checkin.md' +
      ` · views active ${team('active')} · backlog ${team('backlog')} · Now ${view('Now')} · Next ${view('Next')}` +
      ' · count unknown (the brief has no Linear access)'
  );
  assert.doesNotMatch(lines[1], /Todo count unknown|Next view/);
  assert.strictEqual(lines[2], 'PRs: not listed (gh not found)');
  // The processes are the machine's: only their form is checked here; the log is the fixture's.
  assert.match(
    lines[3],
    /^Queue: nightq\.sh (on #\d+(, #\d+)*|not running|unknown) · train\.py (on #\d+(, #\d+)*|not running|unknown) · log \d+m ago: 18:02 #12 trained abc1234$/
  );
  assert.strictEqual(lines[4], 'Agent launches today: none logged · running agents: your task list (not visible here)');
  assert.strictEqual(lines[5], 'Last agent launch: none logged · last sweep: none logged (no launch log)');
  assert.strictEqual(lines.length, 6, head);
  assert.strictEqual('# Check-in\n\n' + text.trim(), read('tools/checkin.md').trim(), 'the reviewed text, verbatim');
  // REE-318: the rendered body no longer sends agents to the closed REE-230 trial.
  assert.doesNotMatch(text, /\bREE-230\b/);
  assert.match(run(s, '--at', '09:00').split('\n')[0], / · day: working day \(Rule 0\)/);
});

// The work mode (docs/INTEGRATOR.md "Work modes"; Pierre, 2026-11-27 11:27, and 2026-12-04 20:57: a switch must not wait for
// a PR): read from the git-ignored .claude/work-mode of the checkout, on the time line; no file means pilote, and
// docs/STATUS.md no longer says the mode.
test('--checkin: the work mode from .claude/work-mode on the time line; none written means pilote', () => {
  const s = setup();
  const none = / · Mode: pilote \(no \.claude\/work-mode: pilote until Pierre says otherwise\)$/;
  assert.match(run(s).split('\n')[0], none);
  setMode(s, 'auto');
  assert.match(run(s).split('\n')[0], / · Mode: auto \(\.claude\/work-mode\)$/);
  setMode(s, 'pilote');
  assert.match(run(s).split('\n')[0], / · Mode: pilote \(\.claude\/work-mode\)$/);
  // Only a first line that is the mode counts; the second line (his words) is free text.
  fs.writeFileSync(path.join(s.root, '.claude/work-mode'), 'auto\n');
  assert.match(run(s).split('\n')[0], / · Mode: auto \(\.claude\/work-mode\)$/);
  for (const bad of ['', 'automatic\n', 'Mode: auto\n', 'maybe auto\n', '\nauto\n']) {
    fs.writeFileSync(path.join(s.root, '.claude/work-mode'), bad);
    assert.match(run(s).split('\n')[0], none, JSON.stringify(bad));
  }
  // A STATUS line is no longer read: the mode is local, switched at once.
  fs.rmSync(path.join(s.root, '.claude/work-mode'));
  fs.writeFileSync(path.join(s.root, 'docs/STATUS.md'), '# Status\n\nMode: auto (Pierre, a date)\n');
  assert.match(run(s).split('\n')[0], none);
  assert.doesNotMatch(read('docs/STATUS.md'), /^Mode:/m, 'the real STATUS no longer states the mode');
});

// REE-302 / REE-244, night of 2026-12-03/04: the check-ins skipped steps 3 and 4 and nothing printed showed it. The
// brief prints the time of the last launch and of the last sweep (an allowed launch whose description starts with
// "Sweep") from the launch log, and in mode auto warns when either is older than the check-in interval, which it reads
// from tools/checkin.md ("every 90 minutes day and night") and does not repeat as a constant.
test('--checkin: the last launch and the last sweep with their age; a sweep is found by its description', () => {
  const s = withLog(
    setup(),
    [
      ['17:00', 'Fix the draw (REE-1)'],
      ['20:00', 'Sweep of 20:00'],
      ['21:30', 'Not a Sweep, one that merely says so'],
      ['22:05', 'Sweep refused', {ok: false}]
    ],
    'auto'
  );
  const lines = run(s, '--at', '22:10').split('\n\n# Check-in\n\n')[0].split('\n');
  const last = lines.filter(l => /^Last (agent launch|sweep): /.test(l));
  assert.deepStrictEqual(last, [`Last agent launch: ${fmt('21:30')} (40m ago)`, `Last sweep: ${fmt('20:00')} (2h10m ago)`]);
  // The sweep is 130 min old, past the 90 of tools/checkin.md: one warning, right after the time line; the launch is fine.
  const warns = lines.filter(l => l.startsWith('⚠'));
  assert.strictEqual(warns.length, 1, lines.join('\n'));
  assert.match(
    warns[0],
    /^⚠ No sweep for 2h10m, more than one check-in interval \(90 min\): launch the step-4 Sonnet agent now, with a description starting "Sweep"$/
  );
  assert.strictEqual(lines.indexOf(warns[0]), 1);
});

test('--checkin: no agent launched for more than one interval warns in mode auto, with the interval read from checkin.md', () => {
  const s = withLog(
    setup(),
    [
      ['19:00', 'Sweep of 19:00'],
      ['19:05', 'Fix the draw']
    ],
    'auto'
  );
  let lines = run(s, '--at', '22:10').split('\n');
  assert.match(
    lines[1],
    /^⚠ No agent launched for 3h05m, more than one check-in interval \(90 min\): do step 3 of tools\/checkin\.md now \(every open issue, whatever its column\) and launch the ready work$/
  );
  assert.match(lines[2], /^⚠ No sweep for 3h10m, more than one check-in interval \(90 min\): /);
  // The interval is the one tools/checkin.md states: change it there and the warning follows.
  const f = path.join(s.root, 'tools/checkin.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf-8').replace('every 90 minutes day and night', 'every 200 minutes day and night'));
  lines = run(s, '--at', '22:10').split('\n');
  assert.ok(!lines.some(l => l.startsWith('⚠')), 'within 200 minutes: no warning');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf-8').replace('every 200 minutes day and night', 'every 60 minutes day and night'));
  assert.match(run(s, '--at', '22:10'), /more than one check-in interval \(60 min\)/);
  // No interval to read: no warning rather than an invented constant.
  fs.writeFileSync(f, 'Nothing here.\n');
  assert.ok(!run(s, '--at', '22:10').includes('⚠'));
  // checkin.md is the only place that names 90 minutes for this: brief.py has no such number.
  assert.doesNotMatch(read('tools/brief.py'), /\b90\b|5400/);
});

test('--checkin: no warning in pilote or without a mode, none when nothing was ever launched, a log without a sweep warns in auto', () => {
  const old = [
    ['10:00', 'Sweep of 10:00'],
    ['10:05', 'Fix the draw']
  ];
  for (const mode of ['pilote', null]) {
    const out = run(withLog(setup(), old, mode), '--at', '22:10');
    assert.ok(!out.includes('⚠'), mode);
    assert.match(out, /^Last agent launch: .* \(12h05m ago\)$/m);
  }
  // A readable log that holds launches but no sweep: in mode auto the sweep is overdue, said without a time.
  const s = withLog(setup(), [['22:00', 'Fix the draw']], 'auto');
  const out = run(s, '--at', '22:10');
  assert.match(out, /^Last sweep: none in the launch log$/m);
  assert.match(out, /^⚠ No sweep for as long as the launch log goes back, more than one check-in interval \(90 min\): /m);
  assert.ok(!/^⚠ No agent launched/m.test(out), 'a launch 10 minutes ago is fine');
  // No log at all cannot show an omission: said, no warning.
  const none = setup();
  setMode(none, 'auto');
  const o2 = run(none, '--at', '22:10');
  assert.match(o2, /^Last agent launch: none logged · last sweep: none logged \(no launch log\)$/m);
  assert.ok(!o2.includes('⚠'));
});

test('--short carries only the warnings, on its time line; the full brief carries the two lines', () => {
  const s = withLog(setup(), [['19:00', 'Fix the draw']], 'auto');
  const short = exec(s, '--short', '--at', '22:10').trim().split('\n');
  assert.ok(short.length <= 5);
  assert.match(
    short[0],
    /^Manila .* 22:10 · .* · ⚠ No agent launched for 3h10m, more than one check-in interval \(90 min\): .* · ⚠ No sweep for /
  );
  assert.ok(!short.slice(1).join('\n').includes('Last agent launch'), 'no info line in the short brief');
  const full = exec(s, '--at', '22:10').split('\n');
  assert.ok(
    full.some(l => l === `Last agent launch: ${fmt('19:00')} (3h10m ago)`),
    full.join('\n')
  );
  assert.ok(full.includes('Last sweep: none in the launch log'));
  // Not in auto: the short time line stays as it was.
  const calm = withLog(setup(), [['19:00', 'Fix the draw']], 'pilote');
  assert.ok(!exec(calm, '--short', '--at', '22:10').includes('⚠'));
});

test('--checkin never invents: no log, no checkin.md, each said in its line', () => {
  const s = setup({checkin: false, log: null});
  const out = run(s);
  assert.match(out, /^Queue: .* · no log at .*nightq\.log$/m);
  assert.match(out, /tools\/checkin\.md not found: follow docs\/INTEGRATOR\.md "Habits" and "Linear"/);
  assert.ok(!/Todo count: \d|\d+ Todo/.test(out), 'a count of Todo issues the brief cannot know');
  fs.writeFileSync(path.join(s.queue, 'nightq.log'), '');
  assert.match(run(s), /^Queue: .* · log empty$/m);
});

test('the queue processes: the scripts themselves, never a shell whose command merely names them', () => {
  const PROBE = [
    'import json, sys',
    'sys.path.insert(0, "tools")',
    'import brief',
    'lines = json.loads(sys.argv[1])',
    'print(json.dumps({n: [m.group(1).split() if m else None for m in map(rx.match, lines)] for n, rx in brief.QUEUE_PROCS}))'
  ].join('\n');
  const lines = [
    'bash tools/queue/nightq.sh 1391',
    'bash /home/u/repo/tools/queue/nightq.sh 1474 1478',
    "/bin/bash -c source x && eval 'bash tools/queue/nightq.sh 1471 > /dev/null; grep x'",
    'python3 tools/train.py --sha 7d43367af7169f8e751c4fc53762441c4b9f29fc 1478',
    'python3 tools/train.py --dry-run --sha fa1e136 1391 1400',
    'grep train.py notes.txt'
  ];
  const r = spawnSync('python3', ['-B', '-c', PROBE, JSON.stringify(lines)], {cwd: ROOT, encoding: 'utf-8'});
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout), {
    'nightq.sh': [['1391'], ['1474', '1478'], null, null, null, null],
    'train.py': [null, null, null, ['1478'], ['1391', '1400'], null]
  });
});

test('the check-in text names its source of work and the one-line prompt; INTEGRATOR "Habits" uses that line', () => {
  const t = read('tools/checkin.md');
  assert.ok(t.includes('Check-in: run `python3 tools/brief.py --checkin` and follow it'), 'the one-line prompt');
  assert.match(t, /every open issue, whatever its column/);
  // One wake every 90 minutes runs the check-in and the sweep together (Pierre, 2026-11-29 06:05, REE-244).
  assert.match(t, /every 90 minutes day and night: the check-in and the\nsweep in the same turn/);
  assert.match(t, /Sweep, at each wake,/);
  assert.match(t, /INTEGRATOR "Linear"\]\(\.\.\/docs\/INTEGRATOR\.md#linear\)/);
  assert.match(t, /nightq\.sh/);
  // REE-318: the closed REE-230 trial is no longer a destination; a new recovery failure goes to its open owning issue.
  assert.doesNotMatch(t, /\bREE-230\b/);
  assert.match(
    t,
    /7\. \*\*Recovery incidents\.\*\* If recovery exposed a new failure, record the evidence on its current open owning issue\./
  );
  assert.match(t, /send_later/);
  const habits = read('docs/INTEGRATOR.md').split('\n## Habits\n')[1].split('\n## ')[0];
  assert.ok(habits.includes('"Check-in: run `python3 tools/brief.py --checkin` and follow it"'), 'Habits names the one-line prompt');
});

// REE-121, 2026-12-04 13:00 Manila: a container change killed every queue waiter and 12 green PRs sat for 3 hours until a
// new integrator noticed. A PR's place is its queue label (tools/queue/lib.sh); the brief names the labelled PRs that no
// queue script on this machine waits for, with the one command that resumes them. A stand-in pgrep gives the processes.
test('the brief names the queued PRs with no live waiter and the command that resumes them (REE-121)', () => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'orphans-'));
  fs.writeFileSync(
    path.join(top, 'pgrep'),
    '#!/bin/bash\nprintf "%s\\n" "11 bash tools/queue/fifoq.sh 3 4" "12 /bin/bash /x/tools/queue/seqver.sh 5" "13 vim tools/queue/fifoq.sh 1" "14 python3 tools/train.py --sha abc 6"\n',
    {mode: 0o755}
  );
  const code = [
    'import json, sys',
    "sys.path.insert(0, 'tools')",
    'import brief',
    "P = lambda n, q: {'n': n, 'queued': q}",
    "prs = [P(1, 'normal'), P(2, 'version'), P(3, 'normal'), P(5, 'version'), P(7, None)]",
    'w = brief.running(brief.WAITER)',
    'print(json.dumps([w, brief.orphans_line(prs, w), brief.orphans_line(prs, None), brief.orphans_line(prs[2:], w),',
    "  brief.orphans_line([P(1, 'normal')], set()), brief.orphans_line([P(7, None)], set())]))"
  ].join('\n');
  const r = spawnSync('python3', ['-I', '-c', code], {
    cwd: ROOT,
    encoding: 'utf-8',
    env: {...process.env, PATH: top + path.delimiter + process.env.PATH},
    timeout: 10000
  });
  assert.strictEqual(r.status, 0, r.stderr);
  const [waiting, lost, unknown, none, one, unlabelled] = JSON.parse(r.stdout);
  // the waiters: a queue script itself, never a program or a train that merely names PRs
  assert.deepStrictEqual(waiting, [3, 4, 5]);
  assert.strictEqual(
    lost,
    'QUEUE: 2 queued PRs with no live waiter (#1, #2 (version)): resume them in their order with `bash tools/queue/resume.sh` ' +
      '(background, 2-hour limit; tools/queue/README.md "Restarts")'
  );
  assert.strictEqual(unknown, 'Queued PRs (labels): #1, #2 (version), #3, #5 (version) · live waiters unknown (pgrep failed)');
  assert.strictEqual(none, null, 'every queued PR has a waiter');
  assert.match(one, /^QUEUE: 1 queued PR with no live waiter \(#1\)/);
  assert.strictEqual(unlabelled, null);
  // the short brief puts it on its time line, the one line that always survives the 5-line cut; the check-in too
  const src = read('tools/brief.py');
  assert.match(src, /orphans = orphans_line\(pr_list, running\(WAITER\)\)\n\s+if orphans and short:\n\s+lines\[0\] \+= ' · ' \+ orphans/);
  assert.match(src, /ol = orphans_line\(pr_list, running\(WAITER\)\) if pr_list else None/);
  // the labels are read from the open PRs the brief already lists: no extra call
  assert.match(src, /'queued': 'version' if 'queued-version' in labels else 'normal' if 'queued' in labels else None/);
  fs.rmSync(top, {recursive: true, force: true});
});
