require('./slot.js').testGuard();
// The work of one answer has a budget (REE-265 step 0, docs/reviews/2026-11-24-incremental-engine-state.md; REE-274): the
// calls per answer, the storage read and written per answer, counted on a simulated player's saved state by
// tools/answercost.js, may not pass the ceilings of tools/answercost-budget.json. The budget holds every subject (fish,
// corals, sea slugs) at 50, 500 and 3,000 answers. The counts need Chromium and minutes, so none is made here (Pierre,
// 2026-11-24 14:06: «une à deux minutes x le nombre de vérifications x le nombre d'agents par jour, ça monte très très
// vite»): this file holds the pure parts only, in the agents' fast tier, and CI's "answer cost" job
// (.github/workflows/smokes.yml) makes every count and fails on one over its ceiling. By hand, for work on speed:
//   SMOKE_SLOTS=1 node tests/slot.js --name answercost -- node tools/answercost.js --budget tools/answercost-budget.json
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const A = require('../tools/answercost.js');

const ROOT = path.join(__dirname, '..'),
  BUDGET = path.join(ROOT, 'tools', 'answercost-budget.json'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// A row as the tool writes it (the numbers are made up).
const row = (state, over = {}) => ({
  state,
  size: {records: 11, play: 69, tree: 1625, conf: 4, off: 61},
  namedCalls: 1000,
  store: {getCalls: 50, getChars: 4000, setCalls: 10, setChars: 900},
  watch: {'introduced@model.js': 20, 'scoreOf@core.js': 30.5, 'scoreOf@app.js': 10, 'faOf@core.js': 3},
  ...over
});

test('states are subject:answers, fish, coral or seaslug', () => {
  assert.deepStrictEqual(A.parseStates('fish:50,coral:3000,seaslug:500,fish:500:back'), [
    {name: 'fish:50', subject: 'fish', answers: 50, back: false},
    {name: 'coral:3000', subject: 'coral', answers: 3000, back: false},
    {name: 'seaslug:500', subject: 'seaslug', answers: 500, back: false},
    {name: 'fish:500:back', subject: 'fish', answers: 500, back: true}
  ]);
  for (const bad of ['fish', 'fish:0', 'goby:50', 'sea:50', 'fish:x', 'fish:50:1', 'fish:50:', 'fish:50:back:back', 'fish:back'])
    assert.throws(() => A.parseStates(bad), /bad state/, bad);
  assert.deepStrictEqual(A.SUBJECTS, ['fish', 'coral', 'seaslug'], 'every subject the app has');
  assert.deepStrictEqual(A.HISTORIES, [50, 500, 3000], 'a short history, a medium one and a long one');
  assert.deepStrictEqual(
    A.parseStates(A.STATES).map(s => s.name),
    ['fish:50', 'fish:500', 'fish:3000', 'coral:50', 'coral:500', 'coral:3000', 'seaslug:50', 'seaslug:500', 'seaslug:3000'].flatMap(s => [
      s,
      s + ':back'
    ]),
    'the default is every subject at every history, in the middle of a session and back after a break'
  );
  assert.ok(A.BACK >= 86400 && A.BACK_MIN >= 2, 'a break of days, and at least two comeback answers counted');
});

test('the subjects are the app’s own (core.js SUBJECTS), none left out (rule S1)', () => {
  const C = require('../core.js'),
    ids = C.SUBJECTS.map(S => S.id).sort();
  assert.deepStrictEqual([...A.SUBJECTS].sort(), ids, `answercost measures ${A.SUBJECTS}; the app has ${ids}`);
});

test('counts are flattened: a function named in two files is added up', () => {
  const m = A.metrics(row('fish:50'));
  assert.strictEqual(m.namedCalls, 1000);
  assert.strictEqual(m.getChars, 4000);
  assert.strictEqual(m['fn:scoreOf'], 40.5);
  assert.strictEqual(m['fn:introduced'], 20);
});

test('a ceiling is the count times the margin, two significant digits up, never below the floor', () => {
  assert.strictEqual(A.roundUp(318432), 320000);
  assert.strictEqual(A.roundUp(8.74e6 * 1.25), 11000000);
  assert.strictEqual(A.roundUp(41), 41);
  assert.strictEqual(A.roundUp(0), 0);
  const c = A.ceilings(row('fish:50'), 1.25);
  assert.strictEqual(c.namedCalls, 1300, '1,000 x 1.25 = 1,250, up to two digits');
  assert.strictEqual(c['fn:scoreOf'], A.FLOOR, '50.6 calls: the floor');
  assert.strictEqual(c['fn:lvlNext'], A.FLOOR, 'a function the state does not call today may call a few');
  assert.ok(c.getChars >= 5000);
  const two = A.ceilings(
    [row('fish:50'), row('fish:50', {namedCalls: 2000, store: {getCalls: 1, getChars: 1, setCalls: 1, setChars: 1}})],
    1.25
  );
  assert.strictEqual(two.namedCalls, 2500, 'several runs of a state: the largest count counts');
  assert.ok(two.getChars >= 5000, 'in each count, not in one run');
});

test('over() names each count past its ceiling, and only for a state the budget has', () => {
  const budget = {states: {'fish:50': {namedCalls: 1000, getChars: 3999, 'fn:introduced': 20, 'fn:lvlNext': 100}}};
  assert.deepStrictEqual(
    A.over(row('fish:50'), budget).map(b => b.metric),
    ['getChars'],
    'at the ceiling is within it; a function that is not called is 0'
  );
  const b = A.over(row('fish:50', {namedCalls: 1001}), budget);
  assert.deepStrictEqual(
    b.map(x => [x.metric, x.value, x.ceiling]),
    [
      ['namedCalls', 1001, 1000],
      ['getChars', 4000, 3999]
    ]
  );
  assert.deepStrictEqual(A.over(row('fish:51'), budget), [], 'no ceilings for the state: nothing checked');
  assert.deepStrictEqual(A.over(row('fish:50'), null), []);
});

test('the verdict fails on one count over its ceiling and names the state and the count', () => {
  const budget = {states: {'seaslug:500': {namedCalls: 1000, getChars: 4000}, 'coral:50': {namedCalls: 1000}}};
  const ok = A.verdict([row('seaslug:500'), row('coral:50')], budget, 'b.json');
  assert.deepStrictEqual(ok.bad, []);
  assert.match(ok.lines.join('\n'), /Within budget \(b\.json\): seaslug:500, coral:50\./);
  assert.deepStrictEqual(ok.annotations, []);
  const v = A.verdict([row('seaslug:500', {namedCalls: 1234}), row('coral:50')], budget, 'b.json');
  assert.deepStrictEqual(
    v.bad.map(b => [b.state, b.metric]),
    [['seaslug:500', 'namedCalls']]
  );
  const out = v.lines.join('\n');
  assert.match(out, /OVER BUDGET seaslug:500: namedCalls 1,234 per answer, ceiling 1,000/);
  assert.match(out, /1 count over the budget of b\.json/);
  assert.doesNotMatch(out, /Within budget/);
  assert.deepStrictEqual(v.annotations, [
    '::error title=Answer cost over budget::seaslug:500: namedCalls 1,234 per answer, ceiling 1,000 (b.json)'
  ]);
  // The same counts against ceilings a fifth lower fail: the check can fail, on every state.
  const rows = [row('fish:50'), row('coral:500'), row('seaslug:3000')],
    tight = {states: Object.fromEntries(rows.map(x => [x.state, {namedCalls: Math.floor(x.namedCalls * 0.8)}]))};
  assert.deepStrictEqual(
    A.verdict(rows, tight, 't.json').bad.map(b => b.state),
    rows.map(x => x.state)
  );
  assert.match(A.verdict([row('fish:7')], budget, 'b.json').lines.join('\n'), /No ceiling for fish:7 in b\.json: not checked/);
});

test('the players are made on a pinned commit of the app, in a folder of their own', () => {
  assert.match(A.PLAYERS_AT, /^[0-9a-f]{40}$/, 'a full commit');
  assert.ok(A.cacheDir('/x').endsWith(`${A.GEN}-${A.PLAYERS_AT.slice(0, 7)}`), 'a pin never reuses the players of another');
  // learnsim serves the app from the pinned tree, and answercost hands it that tree.
  assert.match(read('tools/learnsim.js'), /path\.resolve\(process\.argv\[i \+ 1\]\) : ROOT/);
  assert.match(read('tools/answercost.js'), /\.\.\.\['--root', app\]/);
});

test('the page gets its code from the tree under test and its data from the pinned tree (REE-281)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'answercost-pick-')),
    now = path.join(dir, 'now'),
    pin = path.join(dir, 'pin');
  try {
    for (const [root, tag] of [
      [now, 'now'],
      [pin, 'pin']
    ]) {
      fs.mkdirSync(path.join(root, 'data'), {recursive: true});
      for (const f of ['app.js', 'fish-game.json', 'data/cand.json']) fs.writeFileSync(path.join(root, f), tag);
    }
    fs.writeFileSync(path.join(now, 'seaslug-new.json'), 'now'); // a data file added since the pin
    const at = u => {
      const f = A.pick(now, pin, u);
      return f && path.relative(dir, f);
    };
    assert.strictEqual(at('/app.js'), path.join('now', 'app.js'), 'code: the tree under test');
    assert.strictEqual(at('/fish-game.json'), path.join('pin', 'fish-game.json'), 'data: the pinned tree, whatever a refill did since');
    assert.strictEqual(at('/data/cand.json'), path.join('pin', 'data', 'cand.json'));
    assert.strictEqual(at('/seaslug-new.json'), path.join('now', 'seaslug-new.json'), 'a data file the pin lacks: the tree under test');
    assert.strictEqual(at('/../../etc/passwd'), null, 'never outside the tree');
    assert.strictEqual(at('/../pin/fish-game.json'), null);
    assert.strictEqual(
      path.relative(dir, A.pick(now, null, '/fish-game.json')),
      path.join('now', 'fish-game.json'),
      '--data-now: the tree’s own'
    );
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  assert.match(
    read('tools/answercost.js'),
    /serveFrom\(argv\.includes\('--data-now'\) \? null : ensureApp\(dir\)\)/,
    'the count serves the pinned data'
  );
});

test('the page’s clock is virtual: it stands still between the tool’s ticks, so the same seed counts the same (REE-281)', () => {
  const src = read('tools/answercost.js');
  assert.match(src, /performance\.now = \(\) => V\.p/);
  assert.match(src, /window\.__tick = ms =>/);
  assert.match(src, /__tick\(4000\), smokeAnswer\(pick\)/, 'a thinking time before the answer');
  assert.match(src, /__tick\(6000\), document\.getElementById\('next'\)/, 'a pause before Next');
});

test('signed in, the tip timer (the machine’s clock) has fired before the first answer, so its event draws no number inside a window (REE-265)', () => {
  const src = read('tools/answercost.js'),
    at = src.indexOf("typeof tipOutT === 'undefined' || !tipOutT");
  assert.ok(at > 0, 'the tool waits for quiz.js tipOutT to be 0 when signed in');
  assert.ok(src.indexOf('for (let i = 0; i < o.warm; i++) await oneAnswer(p, i, [])') > at, 'before the warm-up and the counted answers');
  assert.ok(src.indexOf('syncs.push({') < at, 'after the syncs, whose redraws start the timer over');
  assert.match(
    read('quiz.js'),
    /let tipOutT = 0;[\s\S]{0,400}tipOutT = setTimeout\([\s\S]{0,400}\}, TIP\.OUT\)/,
    'the app still starts it on a real timer'
  );
  assert.match(read('sync.js'), /const id = Date\.now\(\)\.toString\(36\) \+ Math\.random\(\)/, 'an event id still draws from Math.random');
});

test('a comeback state: the clock a break later, no warm-up, only the comeback’s answers counted, each taken alone', () => {
  const src = read('tools/answercost.js');
  assert.match(src, /states\[i\]\.back \? \{clock: BACK, warm: 0\} : \{\}/, 'the clock BACK after the last answer, no warm-up');
  assert.match(
    src,
    /back: typeof CB === 'object' && CB\.r > 0, \.\.\.\(window\.__tick/,
    'an answer in a comeback (rust left), read before the answer'
  );
  assert.match(
    src,
    /const keep = !\(expect && expect\.back\) \|\| \(why\.back \|\| 0\) > b;[\s\S]{0,60}await take\(keep\);/,
    'each answer taken alone, a comeback state’s kept only when it was a comeback’s, a session state’s always'
  );
  assert.match(src, /n < BACK_MIN/, 'too few comeback answers fail the run');
});

test('the heaviest answer: each answer’s calls kept, the largest budgeted as peakCalls and shown in the table', () => {
  assert.ok(A.BUDGETED.includes('peakCalls'), 'peakCalls has a ceiling');
  assert.strictEqual(A.metrics(row('fish:50', {peakCalls: 4321})).peakCalls, 4321);
  assert.strictEqual(A.metrics(row('fish:50', {each: [10, 900, 30]})).peakCalls, 900, 'from `each` when the row has no peakCalls');
  assert.strictEqual(A.metrics(row('fish:50')).peakCalls, 0, 'none counted: 0');
  assert.strictEqual(A.ceilings(row('fish:50', {peakCalls: 4000}), 1.25).peakCalls, 5000);
  assert.deepStrictEqual(
    A.over(row('fish:50', {peakCalls: 4001}), {states: {'fish:50': {peakCalls: 4000}}}).map(b => [b.metric, b.value]),
    [['peakCalls', 4001]],
    'one answer over its ceiling fails, whatever the average'
  );
  assert.match(A.table([row('fish:50', {peakCalls: 250000})]), /\| 0\.25 M \|/, 'the table shows it');
  const src = read('tools/answercost.js');
  assert.match(src, /peakCalls: each\.length \? Math\.max\(\.\.\.each\) : 0/, 'the row keeps the heaviest answer');
  assert.match(src, /each\.push\(total - t0\)/, 'each answer’s calls');
});

test('the page boots on a page that draws no question and is at rest before the numbers start from the seed (REE-281)', () => {
  const src = read('tools/answercost.js'),
    at = src.indexOf("await p.goto(base + '#about')"),
    boot = src.slice(at, src.indexOf('for (let i = 0; i < o.warm; i++)', at));
  assert.ok(at > 0, 'the page opens on About, which draws no question: a question drawn by the boot is kept and shown again by the quiz');
  assert.doesNotMatch(src, /p\.goto\(base \+ '#quiz'\)/, 'never booted on the quiz');
  // Everything the boot started is awaited (every tier set up, the planned questions' photos, the idle tasks), the page's rest
  // checked, then from the seed: the plans dropped, the numbers started over, the quiz opened, settled, before the warm-up.
  const order = [
    'window.APP_READY',
    'loadTier(5)',
    'HAVE >= 5',
    'LAB.pending === 0',
    'prefetched()',
    'await settle(p)',
    'the page was not at rest',
    '__reseed(0)',
    'dropPlans()',
    "go('quiz')",
    'await settle(p)'
  ].map((s, i, all) => (i === all.length - 1 ? boot.lastIndexOf(s) : boot.indexOf(s)));
  assert.ok(
    order.every((x, i) => x >= 0 && (i === 0 || x > order[i - 1])),
    `the steps of the restart are out of order: ${order}`
  );
  assert.match(
    boot,
    /at\.lab \|\| at\.question \|\| at\.seen/,
    'a Lab file still loading, a question on screen or in the session window at the restart fails the run'
  );
  assert.doesNotMatch(
    boot,
    /networkidle/,
    'the rest is the app’s own state (HAVE, LAB.pending), not a quiet network: waiting for it timed out once, the cause not looked into'
  );
  assert.match(src, /--throttle N/, 'a CPU throttle to reproduce a loaded machine');
  assert.match(src, /--trace/, 'a trace of where each random number is drawn');
  assert.match(src, /--repeat N/, 'a repeat check by hand');
  assert.match(src, /verdict\(every, budget/, 'with --repeat, every run is held to the budget, not only the first');
  assert.match(src, /writeBudget\([^\n]*\[\.\.\.every,/, 'with --repeat, a ceiling counts the largest of every run');
});

test('repeatable(): the runs of one seed ask the same units in the same order and count the same calls', () => {
  const store = {getCalls: 90, getChars: 83000, setCalls: 8, setChars: 56000},
    run = (asked, namedCalls, extra = {}) => ({state: 'fish:50', seed: 3, asked, namedCalls, store, ...extra}),
    ok = A.repeatable([run(['f:A', 'g:B'], 100000), run(['f:A', 'g:B'], 100000), run(['f:A', 'g:B'], 100050)]);
  assert.deepStrictEqual(ok, {ok: true, why: ''}, 'a few calls of a hundred thousand are the idle tasks’');
  const other = A.repeatable([run(['f:A', 'g:B'], 100000), run(['f:A', 'f:C'], 100000)]);
  assert.strictEqual(other.ok, false);
  assert.match(other.why, /run 2 of fish:50 seed 3 asked f:A, f:C where run 1 asked f:A, g:B/, 'the run and the sequences are named');
  const more = A.repeatable([run(['f:A'], 100000), run(['f:A'], 100000 * (1 + 2 * A.TOL))]);
  assert.strictEqual(more.ok, false);
  assert.match(more.why, /counted .* calls an answer where run 1 counted 100000/);
  const read = A.repeatable([run(['f:A'], 5), run(['f:A'], 5, {store: {...store, getChars: 83000 * 1.03}})]);
  assert.strictEqual(read.ok, true, 'the storage read moves a few percent on a throttled machine');
  const more2 = A.repeatable([run(['f:A'], 5), run(['f:A'], 5, {store: {...store, getChars: 83000 * 1.2}})]);
  assert.strictEqual(more2.ok, false);
  assert.match(more2.why, /for getChars where run 1 counted 83000/, 'the storage counts are compared too');
  const peak = A.repeatable([run(['f:A'], 100000, {peakCalls: 400000}), run(['f:A'], 100000, {peakCalls: 400000 * (1 + 2 * A.TOL)})]);
  assert.strictEqual(peak.ok, false, 'the same average, the work moved to one answer');
  assert.match(peak.why, /counted .* calls in its heaviest answer where run 1 counted 400000/);
  assert.strictEqual(A.repeatable([run(['f:A'], 5)]).ok, true, 'one run repeats itself');
  assert.strictEqual(A.repeatable([run([], 5), run([], 5)]).ok, true, 'no unit asked, twice');
});

test('the page holds the state’s history: the warm-up answers played before the read are counted in', () => {
  assert.ok(!A.historyOff(52, 50, 2), 'the default warm-up');
  assert.ok(!A.historyOff(70, 50, 20), 'a longer warm-up (--warm 20) is no reason to reject a state loaded right');
  assert.ok(!A.historyOff(3020, 3000, 2), '5% of a long history is tolerated');
  assert.ok(A.historyOff(5, 50, 2), 'a history lost');
  assert.ok(A.historyOff(70, 50, 2), 'the warm-up is not a history of 20 more');
  assert.ok(A.historyOff(NaN, 50, 2), 'no history read');
  assert.ok(A.historyOff(3400, 3000, 2));
});

test("the table is the study's, one line a state", () => {
  const t = A.table([row('fish:50', {namedCalls: 319464})]).split('\n');
  assert.strictEqual(t.length, 3);
  assert.match(t[0], /^\| State \| U \| V \| T \| R \| Calls per answer/);
  assert.match(t[2], /^\| fish:50 \| 11 \| 69 \| 1,625 \| 65 \| 0\.32 M \| 0 \| 20 \| 41 \| 50 \(4,000\) \| 900 \| - \|$/);
});

// The draw's data filled in idle time (app.js drawFillSoon) is counted apart, in a window of its own before the count
// (the row's fill), and a unit filled idle within an answer counted (fillIn) is named: its calls are that answer's.
test('the idle fill: apart from the answers, in a column of its own', () => {
  const r = row('fish:3000', {fill: {units: 347, calls: 412345, top: []}, fillIn: [0, 0, 0]});
  assert.match(A.table([r]).split('\n')[2], /\| 347 units \(0\.41 M\) \|$/, 'the units and the calls, before the count');
  assert.match(
    A.table([{...r, fillIn: [0, 3, 0]}]).split('\n')[2],
    /\| 347 units \(0\.41 M\), 3 in the answers \|$/,
    'units filled within the answers named'
  );
  assert.match(A.table([row('fish:50')]).split('\n')[2], /\| - \|$/, 'an app without it');
  assert.match(A.table([r]).split('\n')[0], /\| Filled idle \|$/);
});

test('several seeds: one row a state and seed, the seed named in the table, the ceiling the largest count', () => {
  const rows = [1, 2, 3].map(seed => ({...row('seaslug:500', {namedCalls: 1000 * seed}), seed})),
    t = A.table(rows).split('\n');
  assert.strictEqual(t.length, 5);
  assert.match(t[2], /^\| seaslug:500 \(seed 1\) \|/);
  assert.match(t[4], /^\| seaslug:500 \(seed 3\) \|/);
  assert.strictEqual(A.ceilings(rows, 1.25).namedCalls, 3800, 'seed 3: 3,000 x 1.25 = 3,750, up to two digits');
  assert.match(A.table([{...row('fish:50'), seed: 1}]), /^\| State[^\n]*\n[^\n]*\n\| fish:50 \| 11/, 'one seed: the state alone');
  assert.deepStrictEqual(
    A.verdict(rows, {states: {'seaslug:500': {namedCalls: 2500}}}, 'b').bad.map(b => [b.state, b.value]),
    [['seaslug:500', 3000]],
    'a count of any seed over the ceiling fails'
  );
});

test('--write-budget writes the ceilings of the states measured and keeps the others', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'answercost-test-')),
    f = path.join(dir, 'budget.json');
  try {
    fs.writeFileSync(f, JSON.stringify({about: 'kept', margin: 2, states: {'coral:3000': {namedCalls: 77}}}));
    A.writeBudget(f, [row('fish:50')], 1.25);
    const b = JSON.parse(fs.readFileSync(f, 'utf8'));
    assert.strictEqual(b.about, 'kept');
    assert.strictEqual(b.margin, 1.25);
    assert.deepStrictEqual(Object.keys(b.states), ['coral:3000', 'fish:50']);
    assert.strictEqual(b.states['coral:3000'].namedCalls, 77);
    assert.strictEqual(b.states['fish:50'].namedCalls, 1300);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('the budget file: every subject at every history has ceilings, each a positive number of a known count', () => {
  const b = JSON.parse(fs.readFileSync(BUDGET, 'utf8')),
    known = new Set([...A.BUDGETED, ...A.BUDGETED_FN.map(f => 'fn:' + f)]);
  assert.ok(b.margin >= 1, 'the margin is stated');
  assert.ok(b.about && /REE-265/.test(b.about) && /REE-274/.test(b.about), 'the file says what it is');
  // The tool measures the engine's subjects, so a new subject in core.js SUBJECTS is measured, not left out (rule S1;
  // tests/subjects_parity.test.js holds that the budget has every state and count for each of them).
  assert.deepStrictEqual(
    [...A.SUBJECTS].sort(),
    require('../core.js')
      .SUBJECTS.map(S => S.id)
      .sort(),
    'tools/answercost.js SUBJECTS is core.js SUBJECTS'
  );
  for (const s of A.parseStates(A.STATES)) {
    assert.ok(b.states[s.name], `${s.name} has ceilings`);
    for (const k of known) assert.ok(b.states[s.name][k] > 0, `${s.name} ${k}`);
  }
  assert.deepStrictEqual(
    Object.keys(b.states).sort(),
    A.parseStates(A.STATES)
      .map(s => s.name)
      .sort(),
    'no state the tool does not measure'
  );
  for (const [s, c] of Object.entries(b.states))
    for (const [k, v] of Object.entries(c)) {
      assert.ok(known.has(k), `${s}: ${k} is no count the tool checks`);
      assert.ok(Number.isFinite(v) && v > 0, `${s} ${k}`);
    }
});

test('the states are made one run a subject, side by side, and only the ones the cache lacks', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'answercost-test-')),
    states = A.parseStates('fish:50,coral:500,seaslug:3000');
  try {
    // Every state in the cache: nothing is made (a made state would start learnsim and Chromium).
    for (const s of states) fs.writeFileSync(A.stateFile(dir, s), '{}');
    const files = await A.ensureStates(states, dir, false, 3);
    assert.deepStrictEqual(
      files,
      states.map(s => A.stateFile(dir, s))
    );
    assert.deepStrictEqual(fs.readdirSync(dir).sort(), files.map(f => path.basename(f)).sort(), 'nothing was made, nothing left behind');
    // A state given as a file is that file.
    assert.deepStrictEqual(await A.ensureStates([{name: 'x', file: '/a/x.json'}], dir, false, 1), ['/a/x.json']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('pool runs at most par at once, keeps the order, and fails when one fails', async () => {
  let now = 0,
    peak = 0;
  const out = await A.pool([5, 1, 4, 2, 3], 2, async n => {
    peak = Math.max(peak, ++now);
    await new Promise(ok => setTimeout(ok, n));
    now--;
    return n * 10;
  });
  assert.deepStrictEqual(out, [50, 10, 40, 20, 30]);
  assert.strictEqual(peak, 2);
  await assert.rejects(
    A.pool([1, 2], 2, async n => {
      if (n === 2) throw new Error('boom');
    }),
    /boom/
  );
  assert.deepStrictEqual(await A.pool([], 3, async () => 1), []);
});

test('no unit test counts an answer: the browser counts are CI’s answer cost job, not the agents’ fast tier', () => {
  // This file holds pure parts only: no Chromium, no child process, no Playwright.
  // (The part above the reading of the workflow files: those name Playwright and Chromium as text.)
  const own = read('tests/answercost.test.js')
      .split('const section = ')[0]
      .replace(/^\s*\/\/.*$/gm, ''),
    heavy = new RegExp(['play' + 'wright', 'spa' + 'wn', 'child_' + 'process', 'exec' + 'File', 'chrom' + 'ium'].join('|'));
  assert.doesNotMatch(own, heavy);
  // Nothing else in tests/*.test.js runs the tool either (a run of the tool is the heavy command, the CI job).
  const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && f !== 'answercost.test.js');
  for (const f of files) {
    const src = fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(src, /tools[\\/'", ]+answercost\.js/, `${f} runs tools/answercost.js`);
  }
});

// CI: the job.
const section = (src, name) => {
  const at = src.indexOf(`\n  ${name}:\n`);
  assert.ok(at >= 0, `no job ${name}`);
  const rest = src.slice(at + 1),
    end = rest.slice(2).search(/\n {2}\S[^\n]*:\n/);
  return end < 0 ? rest : rest.slice(0, end + 2);
};

test('CI runs every count in one job of the smokes workflow, side by side with the smokes, against the budget', () => {
  const yml = read('.github/workflows/smokes.yml'),
    job = section(yml, 'answercost'),
    smoke = section(yml, 'smoke');
  assert.match(job, /\n {4}name: answer cost\n/);
  assert.doesNotMatch(job, /\n {4}needs:/, 'it waits for no smoke');
  assert.doesNotMatch(job, /\n {4}strategy:/, 'one job, not a matrix');
  assert.match(
    job,
    /\n {8}run: NODE_PATH="\$RUNNER_TEMP\/pw\/node_modules" node tools\/answercost\.js --budget tools\/answercost-budget\.json\n/
  );
  assert.doesNotMatch(job, /--states|--n /, 'every state of the budget, none chosen');
  // The same runner, node, Playwright and Chromium cache as the smokes.
  const same = re => assert.strictEqual((job.match(re) || [])[0], (smoke.match(re) || [])[0], String(re));
  for (const re of [
    /runs-on: [^\n]+/,
    /node-version: '\d+'/,
    /npm ci [^\n]+/,
    /cache-dependency-path: [^\n]+/,
    /key: ms-playwright-[^\n]+/,
    /npx playwright install chromium/
  ])
    same(re);
  assert.match(yml, /\n {2}push:\n {4}branches: \['train\/\*'\]\n/, 'a train runs it too, as the smokes');
  assert.doesNotMatch(read('.github/workflows/checks.yml'), /answercost/, 'not in the checks: no docs-only PR and no unit job runs it');
});
