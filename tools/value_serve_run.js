// The value draw served, switched on for a run (REE-492; docs/LEARNING.md "The value draw served"): the real app in
// Chromium on its own files, model.js served with SERVE 2 (the app's own source otherwise; SERVE 1, the bracket, for the
// arm beside it), the player state's served models held (tests/stm.stub.js), a new player of each subject playing the
// photo quiz from its first cards. The simulated player answers right with the chance the question was planned with (its
// record's pp, the prediction its answer is scored with): the model's own player, so this says what follows from the
// rules (rule L11: mechanics and regression, no effect claimed), not what players learn. Made-up players only: nothing
// reaches the sheet (rule D1; every request outside the local server is refused).
//
//   node tools/value_serve_run.js [--answers 300] [--subjects coral,fish,seaslug] [--arms 2,1] [--seed 1]
//
// Per subject and arm: questions served and answered (no freeze: every answer planned, shown and logged, no page
// error), the formats served (names, duel, Again, typed, Find the X, exam, cards), the chance served against the aim
// (pd - t on the questions the draw served), how the draw fell back (vd fb), and, for Pierre's requirement of
// 2026-12-11 14:52 («le duel peut servir à cibler des faiblesses, mais sans trop appuyer dessus jusqu'à ce que ça fasse
// mal»): the share of duels whose pair was served as a duel in the 5 and 10 questions before, the most times one pair came
// as a duel in 20 questions, the longest run of misses, the share of duels among the 20 questions after a miss against
// all questions, and the right rate on duels.
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2),
  arg = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d),
  N = Number(arg('answers', 300)),
  SUBJECTS = arg('subjects', 'coral,fish,seaslug').split(','),
  ARMS = arg('arms', '2,1').split(',').map(Number),
  SEED = Number(arg('seed', 1));
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml'};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT)) return res.writeHead(403), res.end();
  fs.readFile(f, (e, b) => {
    if (e) return res.writeHead(404), res.end();
    res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'});
    res.end(b);
  });
});
const MODEL = fs.readFileSync(path.join(ROOT, 'model.js'), 'utf8');
const served = serve => {
  const s = MODEL.replace(/^const SERVE = \d;$/m, `const SERVE = ${serve};`);
  if (!new RegExp(`^const SERVE = ${serve};$`, 'm').test(s)) throw new Error('model.js: no "const SERVE = N;" line to switch');
  return s;
};

// One subject's run in the page: a new player, N answers of the photo quiz. Each answer: {r route, f format, pr the
// duel's pair, ok, pp, pd, t the aim in force, vd: the value draw served it, fb its fallback}.
async function run(ctx, base, subject, stm) {
  const p = await ctx.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + '#' + subject + '/practice/quiz');
  await p.waitForFunction(() => window.APP_READY, null, {timeout: 60000});
  const out = await p.evaluate(
    async ({subject, stm, N, SEED}) => {
      await setSubject(subject);
      PSTM = pstmOf(stm);
      stateBump('rec');
      let s = SEED * 7919 + 17;
      const rng = () => (s = (s * 48271) % 2147483647) / 2147483647,
        rows = [],
        t0 = performance.now();
      let worst = 0;
      for (let i = 0; i < N; i++) {
        const a = performance.now();
        quizPhoto();
        worst = Math.max(worst, performance.now() - a);
        document.querySelectorAll('.unlock').forEach(x => x.remove());
        // a fish surprise (quiz.js winkShow) in its place: answered, not counted, the next question asked
        if (document.querySelector('#view [data-w]')) {
          smokeAnswer();
          i--;
          continue;
        }
        const q = SHOWNQ;
        if (!q || !q.sl) return {err: `answer ${i}: no question or no record`, rows};
        const right = rng() < q.sl.pp,
          f = q.findx ? 'find' : q.again ? 'again' : q.auto ? 'duel' : q.typed ? 'typed' : q[4].exam ? 'exam' : q.intro ? 'card' : 'names';
        smokeAnswer(right ? q[1] : false);
        const sl = SHOWNQ.sl || q.sl;
        rows.push({
          r: sl.r,
          f,
          pr: q.auto || (q.again ? q.pr.slice().sort().join('|') : ''),
          ok: right,
          pp: sl.pp,
          pd: sl.pd,
          t: typeof sl.ta === 'number' ? sl.ta : sl.t,
          vd: !!sl.vd && sl.v === 6,
          fb: sl.vd ? sl.vd.split(' ')[3] : '',
          warm: !!q.warm
        });
      }
      return {rows, ms: (performance.now() - t0) / N, worst};
    },
    {subject, stm, N, SEED}
  );
  await p.close();
  return {...out, errs};
}

const mean = L => (L.length ? L.reduce((a, x) => a + x, 0) / L.length : NaN),
  pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + '%' : '-'),
  f3 = x => (isFinite(x) ? x.toFixed(3) : '-');
function read(rows) {
  const n = rows.length,
    by = k => rows.filter(x => x.f === k).length,
    vd = rows.filter(x => x.vd),
    gap = vd.filter(x => typeof x.pd === 'number').map(x => x.pd - x.t),
    duels = rows.map((x, i) => [x, i]).filter(([x]) => x.f === 'duel' || x.f === 'again'),
    within = w => duels.filter(([x, i]) => rows.slice(Math.max(0, i - w), i).some(y => y.pr && y.pr === x.pr)).length;
  let run = 0,
    longest = 0,
    most = 0;
  rows.forEach(x => ((run = x.ok ? 0 : run + 1), (longest = Math.max(longest, run))));
  for (let i = 0; i < n; i++) {
    const c = {};
    rows.slice(i, i + 20).forEach(x => x.pr && (c[x.pr] = (c[x.pr] || 0) + 1));
    most = Math.max(most, ...Object.values(c), 0);
  }
  // the 20 questions after each miss, each counted once
  const after = new Set();
  rows.forEach((x, i) => !x.ok && rows.slice(i + 1, i + 21).forEach((y, j) => after.add(i + 1 + j)));
  const afterD = [...after].filter(i => ['duel', 'again'].includes(rows[i].f)).length,
    fbs = {};
  vd.forEach(x => (fbs[x.fb] = (fbs[x.fb] || 0) + 1));
  return {
    answers: n,
    formats: Object.fromEntries(['names', 'duel', 'again', 'typed', 'find', 'exam', 'card'].map(k => [k, pc(by(k), n)])),
    'value draw served': pc(vd.length, n),
    'pd - aim (served by the draw)': gap.length ? `${f3(mean(gap))} mean, ${f3(mean(gap.map(Math.abs)))} mean size` : '-',
    'pd - aim (all)': f3(mean(rows.filter(x => typeof x.pd === 'number').map(x => x.pd - x.t))),
    right: pc(rows.filter(x => x.ok).length, n),
    'fallbacks (vd)': fbs,
    'duel pair again within 5 / 10 questions': `${pc(within(5), duels.length)} / ${pc(within(10), duels.length)} of ${duels.length}`,
    'most duels on one pair in 20 questions': most,
    'longest run of misses': longest,
    'duels among the 20 after a miss / overall': `${pc(afterD, after.size)} / ${pc(duels.length, n)}`,
    'right on duels': pc(duels.filter(([x]) => x.ok).length, duels.length) + ` (planned ${f3(mean(duels.map(([x]) => x.pp)))})`
  };
}

(async () => {
  await require('../tests/slot.js')('value_serve_run');
  const {chromium} = require('../tests/calm.js'),
    qa = require('../tests/answer.js'),
    stm = {v: require('../core.js').STATE_TIME_SHEET, m: require('../tests/stm.stub.js').STM};
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`,
    b = await chromium.launch(),
    report = {};
  try {
    for (const serve of ARMS) {
      const ctx = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
      await ctx.addInitScript(qa.PAGE);
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await ctx.route(
        u => new URL(u.href).pathname === '/model.js',
        r => r.fulfill({status: 200, contentType: 'text/javascript', body: served(serve)})
      );
      await ctx.addInitScript(seed => {
        try {
          localStorage.setItem('reefid-tour', '"done"');
          for (const s of ['coral', 'fish', 'seaslug']) localStorage.setItem(`reefid-sync-${s}-start`, '{"c":"new","t":1}');
          localStorage.setItem('reefid-anon-id', JSON.stringify('valueserve' + seed));
        } catch (e) {}
        let s = 4242 + seed;
        Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
      }, SEED);
      for (const subject of SUBJECTS) {
        const r = await run(ctx, base, subject, stm),
          key = `${subject}, SERVE ${serve}`;
        report[key] = {
          ...(r.err ? {error: r.err} : {}),
          'page errors': r.errs.length ? r.errs.slice(0, 3) : 'none',
          'ms an answer (worst plan)': `${f3(r.ms)} (${f3(r.worst)})`,
          ...read(r.rows || [])
        };
        console.log(key, JSON.stringify(report[key], null, 1));
      }
      await ctx.close();
    }
  } finally {
    await b.close();
    server.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
