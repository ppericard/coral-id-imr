// The value draw served, switched on for a run (REE-492; docs/LEARNING.md "The value draw served"): the real app in
// Chromium on its own files, model.js served with SERVE 2 (the app's own source otherwise; SERVE 1, the bracket, for the
// arm beside it), the player state's served models held (tests/stm.stub.js), a new player of each subject playing the
// photo quiz from its first cards. Made-up players only: nothing reaches the sheet (rule D1; every request outside the
// local server is refused). This says what follows from the rules (rule L11: mechanics and regression, no effect
// claimed), not what players learn.
//
//   node tools/value_serve_run.js [--answers 300] [--subjects coral,fish,seaslug] [--arms 2,1] [--seed 1,2,3]
//                                 [--players plain,weak] [--out report.json]
//
// One run is one seed (the player's answers and the game's numbers). A run follows its first answers (the model's own
// player keeps the level its first answers gave it), and two runs of one seed still differ by a few points (not traced:
// the game reads the page's clock), so a figure is read over several seeds, as a range: the report names each run's
// seed when more than one is asked.
//
// The players:
// - plain: answers right with the chance the question was planned with (its record's pp, the prediction its answer is
//   scored with): the model's own player;
// - weak: the same, but one pair it cannot tell apart, the first pair it meets as a 2-choice question: every question
//   on one of the two that offers the other is a coin flip, and a miss names the other. For Pierre's requirement of
//   2026-12-11 14:52 («le duel peut servir à cibler des faiblesses, mais sans trop appuyer dessus jusqu'à ce que ça
//   fasse mal»): what the draw does with a pair the player keeps missing.
//
// Per subject, arm and player:
// - questions served and answered (no freeze: every answer planned, shown and logged, no page error);
// - the formats served (names, duel, Again, typed, Find the X, exam, cards), over the run and over its first 50 answers;
// - the chance served against the aim (pd - t on the questions the draw served) and how the draw fell back (vd fb);
// - pressing: the share of 2-choice questions whose pair was served so in the 5 and 10 questions before; the most times
//   one pair came so in 20 questions; the longest run of misses, and the longest on one pair's 2-choice questions; the
//   share of 2-choice questions among the 20 after a miss against all questions; a pair back within 5 and 10 questions
//   after its 2-choice question was missed, against after it was answered right; the right rate on 2-choice questions;
// - the offers the draw read at each question (valueDraw's own reply, read as it is made: nothing is changed), for
//   Pierre's point of 2026-12-11 18:17 («il y a clairement des photos/questions faciles-ish pour un joueur débutant»):
//   how often every offer sat under the aim, how often an offer other than a duel sat at or above the aim, or within
//   the bracket's band under it (model.js SHADOW_BAND), and the questions other than 2-choice served there;
// - the weak player: its pair's 2-choice questions (how many, per 50 answers, the most in 20, the longest run of misses
//   on them, their planned chance at the start and at the end, the questions until the pair comes back after a miss and
//   after a right answer).
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2),
  arg = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d),
  N = Number(arg('answers', 300)),
  SUBJECTS = arg('subjects', 'coral,fish,seaslug').split(','),
  ARMS = arg('arms', '2,1').split(',').map(Number),
  SEEDS = String(arg('seed', 1)).split(',').map(Number),
  PLAYERS = arg('players', 'plain').split(','),
  OUT = arg('out', '');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml'};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT)) return (res.writeHead(403), res.end());
  fs.readFile(f, (e, b) => {
    if (e) return (res.writeHead(404), res.end());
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
// 2-choice question's pair, ok, pp, pd, t the aim in force, vd: the value draw served it, fb its fallback, wk: a coin
// flip on the weak pair, o: the offers the draw read ({T its aim, p their chances, s their strata, d the draw's chance
// of a duel})}. Returns the rows, the weak pair and the bracket's band.
async function run(ctx, base, subject, stm, player, SEED) {
  const p = await ctx.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + '#' + subject + '/practice/quiz');
  await p.waitForFunction(() => window.APP_READY, null, {timeout: 60000});
  const out = await p.evaluate(
    async ({subject, stm, N, SEED, weak}) => {
      await setSubject(subject);
      PSTM = pstmOf(stm);
      stateBump('rec');
      // The draw's own reply at each question, kept by the answers count it was made for: valueDraw is called as it is.
      const caps = {},
        draw0 = valueDraw;
      window.valueDraw = function (W, ...a) {
        const D = draw0(W, ...a);
        if (W && D) {
          const L = W.offers.slice(0, W.kept);
          caps[W.at] = {
            T: a.length ? a[0] : bracketAim().Ts,
            p: L.map(o => o.p),
            s: L.map(o => o.s),
            d: L.reduce((t, o, i) => t + (o.s === 'd' || o.s === 'a' ? D.pr[i] : 0), 0)
          };
        }
        return D;
      };
      let s = SEED * 7919 + 17,
        wk = null;
      const rng = () => (s = (s * 48271) % 2147483647) / 2147483647,
        rows = [],
        t0 = performance.now();
      let worst = 0;
      for (let i = 0; i < N; i++) {
        const a = performance.now(),
          at = answersSoFar();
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
        const f = q.findx
            ? 'find'
            : q.again
              ? 'again'
              : q.auto
                ? 'duel'
                : q.typed
                  ? 'typed'
                  : q[4].exam
                    ? 'exam'
                    : q.intro
                      ? 'card'
                      : 'names',
          pr = f === 'duel' || f === 'again' ? q.pr.slice().sort().join('|') : '';
        if (weak && !wk && pr) wk = q.pr.slice().sort();
        // the weak pair: a question on one of the two that offers the other is a coin flip, a miss names the other
        const other = wk && wk.includes(q[1]) ? wk.find(x => x !== q[1]) : null,
          flip = !!other && !q.typed && !q.findx && q[2].includes(other),
          right = rng() < (flip ? 0.5 : q.sl.pp);
        smokeAnswer(right ? q[1] : flip ? other : false);
        const sl = SHOWNQ.sl || q.sl;
        rows.push({
          r: sl.r,
          f,
          pr,
          ok: right,
          pp: sl.pp,
          pd: sl.pd,
          t: typeof sl.ta === 'number' ? sl.ta : sl.t,
          vd: !!sl.vd && sl.v === 6,
          fb: sl.vd ? sl.vd.split(' ')[3] : '',
          warm: !!q.warm,
          wk: flip,
          o: caps[at] || null
        });
      }
      return {
        rows,
        ms: (performance.now() - t0) / N,
        worst,
        wk: wk ? wk.join('|') : '',
        band: SHADOW_BAND,
        model: (stateM() || {}).v || 'none'
      };
    },
    {subject, stm, N, SEED, weak: player === 'weak'}
  );
  await p.close();
  return {...out, errs};
}

const mean = L => (L.length ? L.reduce((a, x) => a + x, 0) / L.length : NaN),
  pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + '%' : '-'),
  f3 = x => (isFinite(x) ? x.toFixed(3) : '-'),
  TWO = ['duel', 'again'],
  KINDS = ['names', 'duel', 'again', 'typed', 'find', 'exam', 'card'],
  formats = L => Object.fromEntries(KINDS.map(k => [k, pc(L.filter(x => x.f === k).length, L.length)]));
// The longest run of misses in the answers L.
const missRun = L => {
  let run = 0,
    longest = 0;
  L.forEach(x => ((run = x.ok ? 0 : run + 1), (longest = Math.max(longest, run))));
  return longest;
};
// The offers the draw read over the rows L (those with its reply), against its aim: band, the bracket's band.
function offersRead(L, band) {
  const R = L.filter(x => x.o),
    best = (o, two) => Math.max(-Infinity, ...o.p.filter((p, i) => (o.s[i] === 'd' || o.s[i] === 'a') === two)),
    share = f => pc(R.filter(x => f(x.o)).length, R.length),
    gap = two => f3(mean(R.map(x => best(x.o, two) - x.o.T).filter(isFinite)));
  return {
    'questions read': R.length,
    'every offer under the aim': share(o => o.p.every(p => p < o.T)),
    'an offer other than a duel at or above the aim': share(o => best(o, false) >= o.T),
    [`an offer other than a duel within ${band} under the aim, or above it`]: share(o => best(o, false) >= o.T - band),
    'the likeliest offer other than a duel - aim, mean': gap(false),
    'the likeliest duel offer - aim, mean': gap(true),
    "the draw's chance of a duel, mean": f3(mean(R.map(x => x.o.d)))
  };
}
function read(rows, wk, band) {
  const n = rows.length,
    vd = rows.filter(x => x.vd),
    gap = vd.filter(x => typeof x.pd === 'number').map(x => x.pd - x.t),
    duels = rows.map((x, i) => [x, i]).filter(([x]) => TWO.includes(x.f)),
    within = w => duels.filter(([x, i]) => rows.slice(Math.max(0, i - w), i).some(y => y.pr && y.pr === x.pr)).length,
    // a pair's 2-choice question back within w questions, after one answered right (ok) or missed
    back = (ok, w) => {
      const L = duels.filter(([x]) => x.ok === ok);
      return pc(L.filter(([x, i]) => rows.slice(i + 1, i + 1 + w).some(y => y.pr === x.pr)).length, L.length);
    },
    most = (L, key) => {
      let m = 0;
      for (let i = 0; i < L.length; i++) {
        const c = {};
        L.slice(i, i + 20).forEach(x => x.pr && (!key || x.pr === key) && (c[x.pr] = (c[x.pr] || 0) + 1));
        m = Math.max(m, ...Object.values(c), 0);
      }
      return m;
    },
    pairs = [...new Set(duels.map(([x]) => x.pr))];
  // the 20 questions after each miss, each counted once
  const after = new Set();
  rows.forEach((x, i) => !x.ok && rows.slice(i + 1, i + 21).forEach((y, j) => after.add(i + 1 + j)));
  const afterD = [...after].filter(i => TWO.includes(rows[i].f)).length,
    fbs = {};
  vd.forEach(x => (fbs[x.fb] = (fbs[x.fb] || 0) + 1));
  const near = rows.filter(x => !TWO.includes(x.f) && x.f !== 'card' && typeof x.pd === 'number' && x.pd >= x.t - band),
    out = {
      answers: n,
      formats: formats(rows),
      'formats, the first 50 answers': formats(rows.slice(0, 50)),
      'value draw served': pc(vd.length, n),
      'pd - aim (served by the draw)': gap.length ? `${f3(mean(gap))} mean, ${f3(mean(gap.map(Math.abs)))} mean size` : '-',
      'pd - aim (all)': f3(mean(rows.filter(x => typeof x.pd === 'number').map(x => x.pd - x.t))),
      right: pc(rows.filter(x => x.ok).length, n),
      'right, the first 50 answers': pc(rows.slice(0, 50).filter(x => x.ok).length, Math.min(50, n)),
      'fallbacks (vd)': fbs,
      'duel pair again within 5 / 10 questions': `${pc(within(5), duels.length)} / ${pc(within(10), duels.length)} of ${duels.length}`,
      'most duels on one pair in 20 questions': most(rows),
      'longest run of misses': missRun(rows),
      "longest run of misses on one pair's duels": Math.max(
        0,
        ...pairs.map(k => missRun(duels.filter(([x]) => x.pr === k).map(([x]) => x)))
      ),
      'duels among the 20 after a miss / overall': `${pc(afterD, after.size)} / ${pc(duels.length, n)}`,
      'a pair back as a duel within 5 / 10, after its duel was missed': `${back(false, 5)} / ${back(false, 10)} of ${duels.filter(([x]) => !x.ok).length}`,
      'a pair back as a duel within 5 / 10, after its duel was right': `${back(true, 5)} / ${back(true, 10)} of ${duels.filter(([x]) => x.ok).length}`,
      'right on duels': pc(duels.filter(([x]) => x.ok).length, duels.length) + ` (planned ${f3(mean(duels.map(([x]) => x.pp)))})`,
      [`served other than a duel within ${band} under the aim, or above it`]: `${pc(near.length, n)}; the first 50 answers: ${pc(near.filter(x => rows.indexOf(x) < 50).length, Math.min(50, n))}`,
      'the offers the draw read': offersRead(rows, band),
      'the offers the draw read, the first 50 answers': offersRead(rows.slice(0, 50), band)
    };
  if (wk) {
    // the weak pair's 2-choice questions, from the first one on
    const W = duels.filter(([x]) => x.pr === wk),
      from = W.length ? W[0][1] : n,
      gaps = ok => {
        const L = W.map(([x, i], j) => (x.ok === ok && W[j + 1] ? W[j + 1][1] - i : null)).filter(x => x !== null);
        return L.length ? `${mean(L).toFixed(1)} (${L.length})` : '-';
      };
    out['the weak pair'] = {
      pair: wk,
      'first met at answer': from + 1,
      'its duels': `${W.length}, ${pc(W.length, n - from)} of the answers from there`,
      'its duels in each 50 answers': Array.from(
        {length: Math.ceil(n / 50)},
        (_, i) => W.filter(([, j]) => j >= i * 50 && j < i * 50 + 50).length
      ).join(' '),
      'most of its duels in 20 questions': most(rows, wk),
      'longest run of misses on its duels': missRun(W.map(([x]) => x)),
      'right on its duels': pc(W.filter(([x]) => x.ok).length, W.length),
      'planned chance of its duels, the first 5 / the last 5': `${f3(mean(W.slice(0, 5).map(([x]) => x.pp)))} / ${f3(mean(W.slice(-5).map(([x]) => x.pp)))}`,
      'questions until it comes back, after a miss / after a right answer (mean, count)': `${gaps(false)} / ${gaps(true)}`,
      'coin flips in all (its duels and the names questions offering both)': rows.filter(x => x.wk).length
    };
  }
  return out;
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
    for (const [player, SEED, serve] of PLAYERS.flatMap(pl => SEEDS.flatMap(sd => ARMS.map(a => [pl, sd, a])))) {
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
        const r = await run(ctx, base, subject, stm, player, SEED),
          key = `${subject}, SERVE ${serve}, ${player}` + (SEEDS.length > 1 ? `, seed ${SEED}` : '');
        report[key] = {
          ...(r.err ? {error: r.err} : {}),
          'page errors': r.errs.length ? r.errs.slice(0, 3) : 'none',
          'the state model served': r.model,
          'ms an answer (worst plan)': `${f3(r.ms)} (${f3(r.worst)})`,
          ...read(r.rows || [], r.wk, r.band)
        };
        console.log(key, JSON.stringify(report[key], null, 1));
      }
      await ctx.close();
      // kept as the runs go: a long run that stops still leaves what it measured
      if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1) + '\n');
    }
  } finally {
    await b.close();
    server.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
