// Fish quiz test (the taxon model, core.js SUBJECTS): runs the real app in Chromium on the fish subject and checks:
// - the draw: the fish slate is every family of every circle; every choice a fish family; one photo, from one
//   observation; winks never asked as questions; no circle setting row or offer card;
// - the circles on the path: circle 2 may open once every circle-1 family has been asked, circle 3 once the progress on
//   circle 1 reaches its gate (core.js SUBJECTS gate c3), never before (the opening draws circle 1 first), and only once
//   the player says yes (its card at the gate, Not now keeps it closed, My progress opens it); every circle in the progress;
//   "I'm at IMR": the IMR-tagged families open first;
// - winks: a surprise card for a circle-1 player too, its absurd choices and feedback lines from fish.json, never
//   counted (progress, answers, log unchanged); late: none in the first answers
//   (quiz.js WINK.AT: 200), once due shown once, then not again for the player (reefid-sync-fish-wink, travels);
// - typed answers: the entry's names (IMR name, family, sub-entries) read as the entry;
// - progress per subject kept apart: fish answers in reefid-sync-fish-progress only, the corals' untouched; switching
//   back to corals brings the coral slate and progress back;
// - the fish beta is the admin's only: a player who is not the admin sees no subject switch (Home,
//   header, ⚙, Tools) and stays on the corals even with Fish saved, its fish progress kept; the admin switches on Home
//   (the Corals | Fish row) and in the header (the subject chip), one state. Every context below but that one holds an
//   admin token.
// - load order: a fish record under the former moving average, opened by a link straight to a quiz page with data.json
//   late (and fish.json in between), rebuilt once the data is in, with no page error, Fish kept, as on a plain load;
// - a cold first launch (no fish-game.json cached): Home drawn from fish-photos.json's first photos, nothing asked of
//   iNaturalist or FishBase (coldHome);
// - the ultimate exam: offered on My progress at 99%, played on the Quiz page (|u), paused and resumed, failed at its 8th
//   miss, passed at its 150th answer (ultimateExam);
// iNaturalist photos are not fetched (every other host is aborted): the logic only. Needs Playwright, like
// draw.smoke.js. Locally: node tests/fish.smoke.js
// A page key's address (core.js routeOut), for the corals.
const C = require('../core.js'),
  FISHN = C.FISH_ACH.length,
  addr = k => C.routeOut(k) ?? k;
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const slot = require('./slot.js');
const qa = require('./answer.js'); // waits for and answers the question on screen, whatever its format
const ROOT = path.join(__dirname, '..');
// A Find the X tile's photo read back as its own unit's tile, a reserved one taken back included (fxTileOwn in the page).
const FXTILE = path.join(__dirname, 'fxtile.js');
// The game species of Chromis in fish.json: the genus page shows a tile each, a Chromis sheet the others (the count moves
// with the data).
const CHROMIS = JSON.parse(fs.readFileSync(path.join(ROOT, 'fish.json'), 'utf8')).species.filter(
  s => s.circle && s.genus === 'g:Chromis'
).length;
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};
// This smoke runs on the corals and the fish alone: the sea slugs, in their beta group, are the admin's too, and a third
// subject turns the admin's one-click switch into the chip's menu (checked here on a made-up third subject); they have
// their own smoke, tests/seaslug.smoke.js. core.js is served without their SUBJECTS entry (the last one).
const twoSubjects = t => {
  const i = t.indexOf("      id: 'seaslug',"),
    a = t.lastIndexOf('\n    },\n    {', i),
    z = t.indexOf('\n    }\n  ];', i);
  return i < 0 || a < 0 || z < 0 ? t : t.slice(0, a) + t.slice(z);
};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT)) return (res.writeHead(403), res.end());
  fs.readFile(f, (e, b) => {
    if (e) return (res.writeHead(404), res.end());
    res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'});
    if (u === '/core.js') b = Buffer.from(twoSubjects(String(b)));
    res.end(b);
  });
});

// The end of a run: the failures, or OK (with the parts left out, for a partial run).
async function done(b, fails, run) {
  await b.close();
  server.close();
  if (fails.length) {
    console.error([...new Set(fails)].join('\n'));
    process.exit(1);
  }
  console.log('fish smoke: OK' + slot.partial(PARTS, run));
}
// Start-up's one-time cards out of the way (progress.js window.CARDS_SAID: every card due on screen or decided): each
// card on screen but the ones kept (a selector) is closed by its first button, until start-up has nothing more to show.
// A card that was due before or after a sync (the recalculation notes: never held, rule D6) then never covers a click.
const said = q =>
  q
    .waitForFunction(() => window.CARDS_SAID, null, {timeout: 25000})
    .then(
      () => '',
      () => 'start-up never settled its cards'
    );
async function settle(q, keep = '') {
  const sel = `.unlock${keep ? `:not(${keep})` : ''}`;
  for (let i = 0; i < 8; i++) {
    const no = await said(q);
    if (no) return no;
    if (!(await q.$(sel))) return '';
    // the basics offer's primary opens Coral basics: a card in the way is skipped by its own button
    await q.click((await q.$('.unlock.basicsq [data-skip]')) ? '.unlock.basicsq [data-skip]' : `${sel} [data-b="1"]`);
  }
  return 'start-up cards kept coming';
}
// (12) A cold first launch on fish (no service worker, so no fish-game.json cached: app.js fishCached false): Home is drawn
// from fish-photos.json's first photos while fish-game.json is held back, and nothing is asked of iNaturalist or FishBase
// (the band never comes from iNaturalist, even after a change to fish-game.json). R2 is answered by a stub image, so no fallback to an original (core.js photoAway) can
// hide behind a failed R2; every other host is refused and recorded.
async function coldHome(b, base, errs) {
  const fails = [],
    away = [],
    c = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'}),
    R2 = /const PHOTO_BASE = '([^']*)'/.exec(fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8'))[1], // the bucket's address
    PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64'),
    held = [];
  c.on('request', r => /inaturalist|fishbase/.test(new URL(r.url()).hostname) && away.push(r.url()));
  await c.route(
    u => !u.href.startsWith(base),
    r => (r.request().url().startsWith(R2) ? r.fulfill({status: 200, contentType: 'image/png', body: PNG}) : r.abort())
  );
  await c.route(
    u => u.href.startsWith(base) && u.pathname === '/fish-game.json',
    r => void held.push(r)
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-cold')) {
        sessionStorage.setItem('fish-cold', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`cold Home: ${e.message}`));
  await q.goto(base + '#home');
  const drawn = await q
    // Not APP_READY: start-up is not over while fish-game.json is held (tier 2); Home is drawn before.
    .waitForFunction(() => typeof TREERAW === 'object' && TREERAW && document.querySelectorAll('#view .hdtiles img').length, null, {
      timeout: 30000
    })
    .then(
      () => true,
      () => false
    );
  if (!drawn) fails.push('cold Home: no fish photo on the band before fish-game.json');
  await q.waitForTimeout(1500); // the lazy images in view load
  const r = await q.evaluate(() => ({
    partial: !!(TREERAW && !Object.keys(TREERAW.gm.photos).length),
    srcs: [...document.querySelectorAll('img')].flatMap(i => [i.getAttribute('src') || '', i.getAttribute('srcset') || ''])
  }));
  if (!r.partial) fails.push('cold Home: fish-game.json was not held back');
  const bad = r.srcs.filter(s => /inaturalist|fishbase/.test(s));
  if (bad.length) fails.push(`cold Home: ${bad.length} photo address(es) on iNaturalist or FishBase, e.g. ${bad[0].slice(0, 120)}`);
  if (away.length) fails.push(`cold Home: ${away.length} request(s) to iNaturalist or FishBase, e.g. ${away[0].slice(0, 120)}`);
  held.forEach(x => x.abort().catch(() => {}));
  await c.close();
  return fails;
}
// (11) Find the X (quiz.js FIND, planFind): one name, four photos, slipped into the fish quiz.
// Every circle-1 family met but three, FIND.P set to 1 for the run so it comes at once: never on a family not met, nor with
// one; four square tiles (fish-game.json xc), the families' buttons, no name buttons; the right tile and the wrong one
// marked once answered; logged quiz|f with the unit's own photo, the four units as choices, the unit of the photo
// tapped and that photo (pa); scored as a 4-choice answer (its expectation over 1 in 4). With FIND.P back at 0 none comes.
// The ultimate exam (REE-27 step 4; model.js ultState, quiz.js quizUltimate, progress.js ultCard): every unit of the score
// tree learned, the % before its cap 100 and shown 99; My progress offers it; Start brings its questions on the Quiz page,
// each logged |u, its bar counting them; Pause (another page) stops it, its answers kept, and Resume brings the question
// left back; the 8th miss ends it, a newer ux marked failed, and it waits; the 150th answer with 7 misses or fewer passes
// it (um), the % 100; Back to the Quiz plays the quiz as before.
async function ultimateExam(b, base, errs) {
  const c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  await c.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-ult')) {
        sessionStorage.setItem('fish-ult', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"know","t":1}');
      }
    } catch (e) {}
    let s = 777;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  await c.addInitScript(qa.PAGE);
  const q = await c.newPage(),
    fails = [];
  q.on('pageerror', e => errs.push(`ultimate exam: ${e.message}`));
  await q.goto(base + '#fish/progress');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU && document.querySelector('#view .pboard'), null, {
    timeout: 30000
  });
  const step = async (fn, arg) => {
    const r = await q.evaluate(fn, arg);
    (r || []).forEach(m => fails.push(m));
  };
  // Every unit of the tree met and learned.
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      T = UNITS.fish.tree(),
      L = [...new Set([...T.f.map(e => e[0]), ...T.s.flatMap(([, g, sp, nm]) => [g, sp, ...(nm || [])])].filter(Boolean))];
    ok(ultState() === 'closed', `nothing learned: ${ultState()}`);
    ok(!document.querySelector('[data-ult]'), 'no card before');
    bonusSet(true, 'sci');
    introAdd(L, false);
    L.forEach(n => Object.assign(st(n), {ok: 5, ko: 0, h: '11111', mx: Date.now()}));
    stateBump();
    ok(ultState() === 'closed', 'no level record yet (no answer): closed');
    P[LEVEL] = {ok: 8000, ko: 400, th: 2};
    stateBump();
    save();
    quizBoard();
    const h = headScore();
    ok(h.pre >= ULT.cap && h.pct === ULT.cap, `the % before the cap ${h.pre}, shown ${h.pct}`);
    // My progress's three bars, in the fish's words (progress.js scoreBars: SUBJECTS many and names)
    const bars = [...document.querySelectorAll('#view .pbadge .pbars small')].map(x => x.textContent).join(',');
    ok(bars === 'Families,Common names,Scientific names', `the bars: ${bars}`);
    ok(ultState() === 'open', `open: ${ultState()}`);
    const card = document.querySelector('.pult');
    ok(card && card.offsetParent && /150 hard questions/.test(card.textContent), 'the card on My progress (phone)');
    ok(card.previousElementSibling && card.previousElementSibling.classList.contains('pbadge'), 'right under the player card');
    // fpct100 "Fish god" (REE-30): not at 99%, the exam not passed, whatever else every unit learned earns.
    achCheck(true);
    const A = store.get(ACHK, {}) || {};
    ok(A.fpct70 && !A.fpct100, `at 99%: fpct70 ${!!A.fpct70}, fpct100 ${!!A.fpct100}`);
    ok(achSnap(A).ult === false, `the snapshot: the exam not passed (${achSnap(A).ult})`);
    return out;
  });
  // The achievements page: fpct100 hidden, its hint in its place (and as the hover text).
  await q.evaluate(() => (location.hash = hr('ach')));
  await q.waitForFunction(() => document.querySelector('#view .achl .achc.hid'), null, {timeout: 15000});
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      H = [...document.querySelectorAll('#view .achc.hid')],
      t = document.querySelector('#view .achl').textContent;
    ok(H.length === 1 && /Hidden achievement/.test(H[0].textContent) && /❔/.test(H[0].textContent), `one hidden: ${H.length}`);
    ok(H[0].title && H[0].title === achFind('fpct100').hint && H[0].textContent.includes(H[0].title), 'its hint, shown and as hover text');
    ok(!/Fish god/.test(t) && !t.includes(achFind('fpct100').desc), 'its name and words kept hidden');
    location.hash = hr('progress');
    return out;
  });
  await q.waitForFunction(() => document.querySelector('.pult [data-ult]'), null, {timeout: 15000});
  await q.click('.pult [data-ult]');
  await q.waitForFunction(() => location.hash === '#fish/practice/quiz' && document.querySelector('#view .q .ultbar'), null, {
    timeout: 15000
  });
  // The first question: logged |u, counted.
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      log0 = store.get(LOG0, []).length,
      bar = document.querySelector('.ultbar').textContent;
    ok(/Question 1\/150/.test(bar) && /0\/7 misses/.test(bar), `the bar: ${bar}`);
    ok(!SHOWNQ, 'no photo-quiz question on screen');
    const a = smokeAnswer(),
      log = store.get(LOG0, []);
    ok(log.length === log0 + 1 && /\|u(\||$)/.test(log[log.length - 1].m), `logged |u: ${(log[log.length - 1] || {}).m}`);
    ok(P[LEVEL].ux.k === 1 && P[LEVEL].ux.ok === 1, `counted: ${JSON.stringify(P[LEVEL].ux)}`);
    ok(/1\/150 answered/.test(document.querySelector('.ultbar').textContent), 'the bar after');
    ok(a.t && UNITS.fish.inGame(a.t), a.t);
    return out;
  });
  // Next: the second question; Pause leaves it on screen unanswered, Resume brings it back.
  await q.click('#next');
  await q.waitForFunction(() => /Question 2\/150/.test((document.querySelector('.ultbar') || {}).textContent || ''), null, {
    timeout: 15000
  });
  const t2 = await q.evaluate(() => qNow().g);
  await q.click('.ultbar a');
  await q.waitForFunction(() => location.hash === '#fish/progress' && document.querySelector('.pult [data-ult]'), null, {timeout: 15000});
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      card = document.querySelector('.pult').textContent;
    ok(!ultRun(), 'paused');
    ok(/1 of 150 answered, 0 of 7 misses/.test(card) && /Resume/.test(card), `the card: ${card}`);
    return out;
  });
  await q.click('.pult [data-ult]');
  await q.waitForFunction(() => /Question 2\/150/.test((document.querySelector('.ultbar') || {}).textContent || ''), null, {
    timeout: 15000
  });
  if ((await q.evaluate(() => qNow().g)) !== t2) fails.push('the question left unanswered comes back');
  // 8 misses: the exam stops, a newer ux marked failed, and it waits.
  for (let i = 0; i < 8; i++) {
    if (i) {
      await q.click('#next');
      await q.waitForFunction(
        n => new RegExp(`Question ${n}/150`).test((document.querySelector('.ultbar') || {}).textContent || ''),
        i + 2,
        {
          timeout: 15000
        }
      );
    }
    await q.evaluate(() => smokeAnswer(false));
  }
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      x = P[LEVEL].ux;
    ok(x.e === 'f' && x.k === 9 && x.ok === 1, `failed: ${JSON.stringify(x)}`);
    ok(ultState() === 'wait', ultState());
    ok(document.getElementById('next').textContent === 'See the result', 'Next says the result');
    return out;
  });
  await q.click('#next');
  await q.waitForFunction(() => document.querySelector('#view .ultend'), null, {timeout: 15000});
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      t = document.querySelector('.ultend').textContent;
    ok(/8 misses/.test(t) && /after 100 more answers/.test(t), `the end: ${t}`);
    ok(!ultRun(), 'over');
    ok(!(store.get(ACHK, {}) || {}).fpct100, 'a failed exam earns no fpct100');
    return out;
  });
  // A pass: an exam at its 150th question, answered right.
  await step(() => {
    P[LEVEL].ok += 100;
    // The misses above took a few marks (these made-up records keep none through a miss): learned again.
    const T = UNITS.fish.tree();
    [...T.f.map(e => e[0]), ...T.s.flatMap(([, g, sp, nm]) => [g, sp, ...(nm || [])])]
      .filter(Boolean)
      .forEach(n => (st(n).mx = Date.now()));
    const now = Date.now();
    P[LEVEL].ux = {t0: now, k: 149, ok: 143, ts: now, at: tally()};
    stateBump();
    save();
    location.hash = hr('progress');
    return [];
  });
  await q.waitForFunction(
    () => /149 of 150 answered, 6 of 7 misses/.test((document.querySelector('.pult') || {}).textContent || ''),
    null,
    {
      timeout: 15000
    }
  );
  await q.click('.pult [data-ult]');
  await q.waitForFunction(() => /Question 150\/150/.test((document.querySelector('.ultbar') || {}).textContent || ''), null, {
    timeout: 15000
  });
  // fpct100 comes with the answer that passes the exam (quiz.js recordAnswer: ultAnswer, then achAfter's check), not one
  // before: the 149th answer was in, it was not earned.
  await step(() => (!(store.get(ACHK, {}) || {}).fpct100 ? [] : ['fpct100 before the pass']));
  await q.evaluate(() => smokeAnswer());
  await step(() => {
    const A = store.get(ACHK, {}) || {};
    return A.fpct100 > 0 && P[LEVEL].um > 0 ? [] : [`fpct100 at the pass: ${A.fpct100} (um ${P[LEVEL].um})`];
  });
  await q.click('#next');
  await q.waitForFunction(() => document.querySelector('#view .ultend.ok'), null, {timeout: 15000});
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m);
    ok(P[LEVEL].um > 0 && P[LEVEL].ux.e === 'p', `passed: ${JSON.stringify(P[LEVEL].ux)} ${P[LEVEL].um}`);
    ok(headPct() === 100 && /100%/.test(document.querySelector('.ultend').textContent), `the % ${headPct()}`);
    document.getElementById('ultquiz').click();
    ok(document.querySelector('#view .q') && !document.querySelector('.ultbar'), 'Back to the Quiz: the quiz as before');
    return out;
  });
  // Earned, the achievements page names it: its title, its icon and words, no hidden card left.
  await q.evaluate(() => (location.hash = hr('ach')));
  await q.waitForFunction(() => document.querySelector('#view .achl .achc.on'), null, {timeout: 15000});
  await step(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      a = achFind('fpct100'),
      c = [...document.querySelectorAll('#view .achc.on')].find(e => e.textContent.includes(a.title));
    ok(c && c.textContent.includes(a.desc) && c.textContent.includes(a.icon), 'Fish god shown, earned');
    ok(!document.querySelector('#view .achc.hid'), 'no hidden card left');
    return out;
  });
  await c.close();
  return fails.map(m => `ultimate exam: ${m}`);
}
async function findTheX(b, base, errs) {
  const c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  await c.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await c.addInitScript({path: FXTILE});
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-fx')) {
        sessionStorage.setItem('fish-fx', '1');
        // A fixed anonymous id, so the same reserve every run (app.js resId): this one's draw takes a reserved tile back.
        localStorage.setItem('reefid-anon-id', '"fx00000001"');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
    let s = 4242;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`find the X: ${e.message}`));
  await q.goto(base + '#fish/practice/quiz');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU && document.querySelector('#view .q'), null, {
    timeout: 30000
  });
  await qa.install(q);
  const r = await q.evaluate(async () => {
    const fails = [],
      ok = (x, m) => x || fails.push(m),
      closeCards = () => document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const tiled = TREEU.c1.filter(n => UNITS.fish.tiles(n).length),
      unmet = tiled.slice(-3);
    ok(tiled.length >= 8, `families with a tile: ${tiled.length}`);
    ok(!UNITS.coral.tiles('Acropora').length, 'no tiles for the corals');
    TREEU.c1
      .filter(n => !unmet.includes(n))
      .forEach(n => {
        introAdd([n], false);
        Object.assign(st(n), {ok: 4, ko: 0, h: '1111', th: 1});
        stateBump();
      });
    closeCards();
    FIND.P = 1;
    let seen = 0,
      wrong = null;
    for (let i = 0; i < 80 && seen < 12; i++) {
      // the families not met before this question (the path opens some as the other questions go)
      const notMet = slateGenera().filter(n => !introReady(n));
      NEXTQ = null;
      quizPhoto();
      closeCards();
      const Q = SHOWNQ;
      if (!Q || !Q.findx) {
        smokeAnswer();
        continue;
      }
      seen++;
      const [, t, ch, prompt, set] = Q,
        // answer.js: a read of a Find the X's tiles (the question checked here is that format; smokeAnswer answers it)
        tiles = [...document.querySelectorAll('#view .qstage.qfx .fxt [data-c]')];
      // a family's singular ("Find the Puffer"), a label with no singular worded around it (core.js unitSay)
      ok(prompt === (unameMany(t) ? `Find one of the ${unameT(t)}` : `Find the ${unameSay(t).text}`), `the prompt: ${prompt}`);
      ok(ch.length === 4 && new Set(ch).size === 4 && ch.includes(t), `four units: ${ch}`);
      ok(
        ch.every(n => introReady(n) && !notMet.includes(n) && !rankOf(n)),
        `only families met: ${ch}`
      );
      ok(tiles.map(x => x.dataset.c).join() === ch.join(), 'the tiles are the choices, in their order');
      ok(!document.querySelector('#view .ans'), 'no name buttons'); // answer.js: the format has none
      // a reserved tile too, once the draw takes it back (model.js takeBack; tests/fxtile.js)
      ok(
        set.find.every(x => fxTileOwn(GX(x.n), x.p, heldOf)),
        'each photo a tile of its own unit'
      );
      ok(
        [...document.querySelectorAll('#view .fxt img')].every(im => /-x\.webp\?x=/.test(im.getAttribute('src'))),
        'the tile files'
      );
      // Its clock waits for the four tiles (none has come here: the photos' host is out of reach).
      ok(QCLOCK.t0 === null, 'the clock waits for the four tiles');
      // A wrong tap the first time, right after.
      const pick = wrong ? t : ch.find(n => n !== t),
        before = (SYNC ? SYNC.log : store.get(LOG0, [])).length;
      smokeAnswer(pick);
      const log = SYNC ? SYNC.log : store.get(LOG0, []),
        a = log[log.length - 1];
      ok(log.length === before + 1 || !SYNC_URL, 'one answer logged');
      if (a) {
        ok(a.m === 'quiz|f', `mode ${a.m}`);
        ok(a.g === t && a.a === pick && a.ok === (pick === t ? 1 : 0), 'unit shown, unit of the photo tapped');
        ok(a.ph === set.shown[0].f && a.ph === set.find.find(x => x.n === t).p.f, `its photo: ${a.ph}`);
        ok(a.ch === ch.join(' '), `the four units: ${a.ch}`);
        // the photo tapped (the queue keeps it, and sends it)
        ok(a.pa === set.find.find(x => x.n === pick).p.f, `the photo tapped: ${a.pa}`);
        ok(a.e > 0.25 && a.e < 1, `expected ${a.e} over 1 in 4`);
        // timed from its gate (smokeAnswer counted the four tiles in, then tapped): a few tenths at most
        ok(typeof a.rt === 'number' && a.rt < 5, `its seconds from the four tiles: ${a.rt}`);
      }
      // answer.js: the tiles marked once answered (a read, after smokeAnswer)
      const ok1 = document.querySelector('#view .fxt.fok [data-c]'),
        // answer.js: the same read, the tile tapped
        ko1 = document.querySelector('#view .fxt.fko [data-c]');
      ok(ok1 && ok1.dataset.c === t, 'the right tile marked');
      ok(pick === t ? !ko1 : ko1 && ko1.dataset.c === pick, 'the tile tapped marked');
      ok(document.querySelectorAll('#view .fxt figcaption').length === 4, 'every tile named once answered');
      if (!wrong) wrong = pick;
    }
    ok(seen >= 3, `Find the X questions: ${seen}`);
    // Its photos are its choices: no answer is taken while a tile is still loading; a distractor tile
    // that never loads (its retries and its 480 px step spent) keeps the answers closed, with the usual way out, nothing
    // scored or logged; another tile coming in later does not open them again.
    let fx = null;
    for (let i = 0; i < 80 && !fx; i++) {
      NEXTQ = null;
      quizPhoto();
      closeCards();
      if (SHOWNQ && SHOWNQ.findx) fx = SHOWNQ;
      else smokeAnswer();
    }
    ok(fx, 'a Find the X for the failed tile');
    if (fx) {
      const ims = [...document.querySelectorAll('#view .fxt img')],
        // a distractor's tile
        bad = ims[fx[2].findIndex(n => n !== fx[1])],
        good = ims.filter(im => im !== bad),
        logN = () => (SYNC ? SYNC.log : store.get(LOG0, [])).length,
        n0 = logN(),
        // answer.js: a tap on the right tile, as a player's (whether it is taken is what this checks)
        tapRight = () => document.querySelector(`#view .fxt [data-c="${CSS.escape(fx[1])}"]`).click(),
        // the other three in (a file of the site: the photos' host is out of reach in the smokes), so the stage has photos
        come = im =>
          new Promise(
            res => (
              im.addEventListener('load', res, {once: true}),
              im.setAttribute('src', 'icon-192.png?' + ims.indexOf(im) + '-' + Date.now())
            )
          );
      await Promise.all(good.map(come));
      ok(QCLOCK.t0 === null, 'three tiles in, one loading: the clock still waits');
      tapRight();
      ok(logN() === n0 && !document.querySelector('#view .q.done'), 'no answer taken while a tile is still loading');
      // as at the end of its way: R2 asked again (r2try), its 480 px step spent (low, no data-lo left), retried twice
      Object.assign(bad.dataset, {retry: '2', low: '1', r2try: '1'});
      bad.removeAttribute('data-lo');
      bad.setAttribute('src', 'data:image/gif;base64,');
      bad.dispatchEvent(new Event('error'));
      // answer.js: the answers' state after a tile failed (none can be answered: nothing to smokeAnswer)
      const shut = () => [...document.querySelectorAll('#view .fxt [data-c]')].every(b => b.disabled);
      ok(shut() && document.querySelector('#view .q.qnone') && document.getElementById('qfail'), 'a missing tile closes the answers');
      await come(good[0]);
      ok(shut(), 'another tile loading does not open them again');
      tapRight();
      ok(logN() === n0 && !document.querySelector('#view .q.done'), 'nothing scored or logged on a set with a tile missing');
    }
    // Back to 0: none.
    FIND.P = 0;
    let none = 0;
    for (let i = 0; i < 30; i++) {
      NEXTQ = null;
      quizPhoto();
      closeCards();
      if (SHOWNQ && SHOWNQ.findx) none++;
      smokeAnswer();
    }
    ok(!none, `${none} Find the X with FIND.P 0`);
    return fails;
  });
  await c.close();
  return r.map(m => `find the X: ${m}`);
}
// (11b) Find the X on the species (REE-63): the species by their common names and by their scientific names, both levels on
// (no gate left), every family at Advanced so their species are in play, met. FIND.P is 1 for the run:
// a species asked (rank species) comes with three species of its own kind of name, each its own unit with a tile, never a
// family, a genus or the other kind of name; logged quiz|f at the rank species (a scientific name's with no |sc or |so);
// the question is kept when the player leaves and comes back (the pending question: its four tiles are back, unanswered).
async function findTheXSpecies(b, base, errs) {
  const c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  await c.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await c.addInitScript({path: FXTILE});
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-fxs')) {
        sessionStorage.setItem('fish-fxs', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
    let s = 777;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`find the X species: ${e.message}`));
  await q.goto(base + '#fish/practice/quiz');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU && document.querySelector('#view .q'), null, {
    timeout: 30000
  });
  await qa.install(q);
  const r = await q.evaluate(async () => {
    const fails = [],
      ok = (x, m) => x || fails.push(m),
      closeCards = () => document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    Q.sci = true;
    stateBump();
    // every family at Advanced and met: their genera and species come into play, as the scientific names and the
    // species levels open (a unit's bar set through the former moving average, as the other parts of this smoke do)
    [...TREEU.c1, ...TREEU.c2, ...TREEU.c3].forEach(n => {
      introAdd([n], false);
      const s = st(n);
      Object.assign(s, {ok: 4, ko: 0, streak: 4, h: '1111', th: 1});
      delete s.dp;
      delete s.ds;
      s.pg = 0.9;
      stateBump();
    });
    closeCards();
    dropPlans();
    // the species in play: met (a card is not the question here)
    const meet = () => {
      const L = pool().filter(n => rankOf(n) === 'species');
      introAdd(L, false);
      L.forEach(n => Object.assign(st(n), {ok: 4, ko: 0, streak: 4, h: '1111', th: 1}));
      stateBump();
      closeCards();
      return L;
    };
    // the genera too, so the scientific species hang from met units
    pool()
      .filter(n => rankOf(n) === 'genus')
      .forEach(n => (introAdd([n], false), Object.assign(st(n), {ok: 4, ko: 0, streak: 4, h: '1111', th: 1}), (st(n).pg = 0.9)));
    stateBump();
    let L = meet();
    L = [...L, ...meet()];
    const by = k => L.filter(n => kindOf(n) === k && UNITS.fish.tiles(n).length),
      cn = by('cn'),
      sc = by('sci');
    ok(cn.length >= 4, `species by common name in play with a tile: ${cn.length}`);
    ok(sc.length >= 4, `species by scientific name in play with a tile: ${sc.length}`);
    FIND.P = 1;
    const seen = {cn: 0, sci: 0},
      notMet = pool().filter(n => !introReady(n));
    let kept = false;
    // planFind asked on species of each kind, shown as the quiz shows a question (quiz.js quizPhoto: the planners' own
    // draw through planPhoto is covered by tests/findx.test.js; a species pool is too heavy to draw hundreds of questions)
    for (const k of ['cn', 'sci']) {
      for (const t of by(k).slice(0, 6)) {
        const Q0 = planFind('quiz', t, pool(), 0, null);
        if (!Q0) {
          ok(false, `no Find the X on ${t}`);
          continue;
        }
        SHOWNQ = Q0;
        AUTOD = false;
        FINDX = true;
        PENDSCI = null;
        question(...Q0);
        pendShow('quiz', Q0, null);
        const [, , ch, prompt, set] = Q0,
          // answer.js: a read of a Find the X's tiles (the question checked here is that format; smokeAnswer answers it)
          tiles = [...document.querySelectorAll('#view .qstage.qfx .fxt [data-c]')];
        seen[k]++;
        ok(Q0.findx && rankOf(t) === 'species' && kindOf(t) === k, `a species Find the X: ${t}`);
        ok(prompt === `Find the ${uname(t)}`, `the prompt: ${prompt}`);
        ok(ch.length === 4 && new Set(ch).size === 4 && ch.includes(t), `four units: ${ch}`);
        ok(
          ch.every(n => rankOf(n) === 'species' && kindOf(n) === k && introReady(n) && !notMet.includes(n) && pool().includes(n)),
          `four species of one kind of name, met, in play: ${ch}`
        );
        ok(tiles.map(x => x.dataset.c).join() === ch.join(), 'the tiles are the choices, in their order');
        // answer.js: the format has no name buttons (a read)
        ok(!document.querySelector('#view .ans'), 'no name buttons');
        // a reserved tile too, once the draw takes it back (model.js takeBack; tests/fxtile.js)
        ok(
          set.find.every(x => fxTileOwn(GX(x.n), x.p, heldOf)),
          'each photo a tile of its own species'
        );
        ok(
          [...document.querySelectorAll('#view .fxt img')].every(im => /-x\.webp\?x=/.test(im.getAttribute('src'))),
          'the tile files'
        );
        ok(!document.querySelector('#view .csn'), 'no scientific name under a tile before the answer');
        // The pending question (quiz.js PEND, #1375): a species Find the X on screen is kept as units and photo files, and
        // built again from the data (pendBuild): the same species, four units and four tiles, still askable (pendOk: all four
        // in play).
        if (!kept) {
          kept = true;
          const rec = pendAll(pendKey()).quiz,
            q2 = rec && pendBuild('quiz', rec);
          ok(
            q2 &&
              q2.findx &&
              q2[1] === t &&
              q2[2].join() === ch.join() &&
              q2[4].find.map(x => x.p.f).join() === set.find.map(x => x.p.f).join(),
            `kept: the same species Find the X built again from its record: ${rec && JSON.stringify(rec).slice(0, 120)}`
          );
          ok(q2 && pendOk('quiz', q2), 'kept: still askable');
        }
        const pick = seen[k] % 2 ? ch.find(n => n !== t) : t,
          before = (SYNC ? SYNC.log : store.get(LOG0, [])).length;
        smokeAnswer(pick);
        const log = SYNC ? SYNC.log : store.get(LOG0, []),
          a = log[log.length - 1];
        ok(log.length === before + 1 || !SYNC_URL, 'one answer logged');
        if (a) {
          ok(a.m === 'quiz|f', `mode ${a.m}, a species Find the X has no |sc or |so`);
          ok(a.rk === 'species', `rank ${a.rk}`);
          ok(a.g === t && a.a === pick && a.ok === (pick === t ? 1 : 0), 'unit shown, unit of the photo tapped');
          ok(a.ch === ch.join(' '), `the four units: ${a.ch}`);
          ok(a.pa === set.find.find(x => x.n === pick).p.f, `the photo tapped: ${a.pa}`);
          ok(a.e > 0.25 && a.e < 1, `expected ${a.e} over 1 in 4`);
        }
        ok(document.querySelectorAll('#view .fxt figcaption').length === 4, 'every tile named once answered');
      }
    }
    ok(seen.cn >= 3, `Find the X on species by common name: ${seen.cn}`);
    ok(seen.sci >= 3, `Find the X on species by scientific name: ${seen.sci}`);
    // The mimicry pair (REE-45, Q416 c): the class's photos carry no tile on the data today (no box on a juvenile Acanthurus
    // pyroferus), so they are given one here, in the page only. "Find the Angelfishes" then has the Surgeonfishes' juvenile
    // as its decoy tile, one of its three others, whatever the draw; the question's own photo is the species resembled.
    {
      const E = ((GX('fish:family:Surgeonfishes') || {}).mim || [])[0];
      ok(!!E, 'a mimicry entry on the Surgeonfishes');
      if (E) {
        GX('fish:family:Surgeonfishes').views.wide.forEach(p => mimIn([E], p) === E && (p.xc = [0, 0, 1, 1]));
        ok(UNITS.fish.tiles('fish:family:Angelfishes').length > 0, 'the Angelfishes have a tile');
        for (let i = 0; i < 12; i++) {
          const Q0 = planFind('quiz', 'fish:family:Angelfishes', pool(), 0, null);
          if (!Q0) {
            ok(false, 'no Find the X on the Angelfishes');
            break;
          }
          const dec = Q0[4].find.filter(x => x.n !== 'fish:family:Angelfishes' && mimUnit(x.n, x.p) === 'fish:family:Angelfishes');
          ok(
            dec.length === 1 && dec[0].n === 'fish:family:Surgeonfishes' && Q0[2].length === 4,
            `the class's decoy tile: ${Q0[2]} ${dec.map(x => x.n)}`
          );
        }
      }
    }
    // The ordinary draw with FIND.P back at 0: none (the family and species draws alike).
    FIND.P = 0;
    let none = 0;
    for (let i = 0; i < 6; i++) {
      NEXTQ = null;
      quizPhoto();
      closeCards();
      if (SHOWNQ && SHOWNQ.findx) none++;
      smokeAnswer();
    }
    ok(!none, `${none} Find the X with FIND.P 0`);
    return fails;
  });
  await c.close();
  return r.map(m => `find the X species: ${m}`);
}
// (13) Same or different? (proto/samediff.js, the Lab) on the fish: the units of the declared look-alike pairs of three pairs
// unlocked, every other family locked. 24 rounds: a photo only of an unlocked family; a Different shows the two families of a
// declared pair (UNITS fish pairs), a Same two observations of one family (rule P4); both kinds come; the answers change no
// progress, log or answer count (untimed, no effect on progress); one screen before and after the answer at 390 and 1280 px.
async function sameDifferent(b, base, errs) {
  const c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  await c.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-sd')) {
        sessionStorage.setItem('fish-sd', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
    let s = 777;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`same or different: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  const open = await q.evaluate(() => {
    document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const P0 = UNITS[SUBJ.id].pairs().filter(([a, c]) => pool().includes(a) && pool().includes(c)),
      met = [...new Set(P0.slice(0, 3).flat())];
    introAdd(met, true);
    location.hash = hr('lab-samediff');
    return {pairs: P0.length, met};
  });
  if (open.pairs < 3) return [`same or different: ${open.pairs} declared fish pairs in play`];
  await q.waitForSelector('#view .sdq [data-sd]', {timeout: 30000}).catch(() => {});
  const fit = () =>
    q.evaluate(() => {
      const tab = document.querySelector('.sections'),
        tabTop = tab && getComputedStyle(tab).position === 'fixed' ? tab.getBoundingClientRect().top : innerHeight;
      return [...document.querySelectorAll('#view .sdq .qph, #view .sdq [data-sd], #view #after, #view #next')]
        .map(e => [e.id || e.className, e.getBoundingClientRect()])
        .filter(([, r]) => r.top < -1 || r.bottom > tabTop + 1)
        .map(([n, r]) => `${n} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${Math.round(tabTop)}`)
        .concat(document.documentElement.scrollHeight > innerHeight + 1 ? ['the page scrolls'] : []);
    });
  const fails = [];
  const r = await q.evaluate(() => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      rec = () =>
        JSON.stringify([P, SYNC ? SYNC.log || null : null, store.get(LOG0, []), store.get(ANONQ, []), introMap(), answersSoFar()]),
      before = rec(),
      pairs = UNITS[SUBJ.id].pairs(),
      met = unlocked(),
      // The family a photo file belongs to, and the photo's record, among the photos the game's draw reads (model.js
      // drawPhotos, as proto/lab.js labShots: the unit's game photos and this player's reserved ones its take-back serves,
      // docs/spec/reserve.md; the views alone miss those), the unlocked families first, then every unit of the game.
      find = f => {
        for (const n of new Set([...met, ...Object.keys(TREEU.gen)])) {
          const d = GX(n) && drawPhotos(n),
            p = d && [...Object.values(d.pics), ...Object.values(d.held)].flat().find(x => x.f === f);
          if (p) return {n, p};
        }
        return null;
      },
      kinds = new Set();
    for (let i = 0; i < 24; i++) {
      const L = [...document.querySelectorAll('#view .sdq .qph img')].map(im => find(im.dataset.f));
      if (L.length !== 2 || L.some(x => !x)) {
        ok(false, `round ${i + 1}: photos ${L.length}, ${L.map(x => x && x.n)}`);
        break;
      }
      const [a, c] = L,
        same = a.n === c.n;
      ok(
        L.every(x => met.includes(x.n)),
        `round ${i + 1}: a family not unlocked: ${a.n} ${c.n}`
      );
      if (same) ok(a.p.o !== c.p.o || !a.p.o, `round ${i + 1}: one observation twice (${a.p.o})`);
      else
        ok(
          [...pairs, ...dataLooks(met), ...mimPairs(met)].some(([x, y]) => (x === a.n && y === c.n) || (x === c.n && y === a.n)),
          `round ${i + 1}: ${a.n} and ${c.n} are no look-alike pair (the quiz's duel draw: declared, the data's, the mimicry class's)`
        );
      kinds.add(same ? 'same' : 'diff');
      document.querySelector(`#view .sdq [data-sd="${i % 3 ? 'same' : 'diff'}"]`).click();
      const h3 = document.querySelector('#view #after h3');
      ok(h3 && h3.classList.contains('ok') === ((i % 3 ? 'same' : 'diff') === (same ? 'same' : 'diff')), `round ${i + 1}: the verdict`);
      document.getElementById('next').click();
    }
    ok(kinds.size === 2, `kinds seen: ${[...kinds]}`);
    ok(rec() === before, 'playing it changed the record, log or answer count');
    ok(unlocked().length === met.length && met.every(n => introduced(n)), 'playing it opened a unit');
    return out;
  });
  fails.push(...r);
  // One screen at 390 and 1280 px, before and after the answer.
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    const f0 = await fit();
    await q.click('#view .sdq [data-sd="same"]');
    await q.waitForSelector('#view .sdq.done #next', {timeout: 5000}).catch(() => {});
    const f1 = await fit();
    if (f0.length || f1.length) fails.push(`${w}px: not one screen, before ${JSON.stringify(f0)}, answered ${JSON.stringify(f1)}`);
    await q.click('#view #next');
    await q.waitForSelector('#view .sdq:not(.done) [data-sd]', {timeout: 8000}).catch(() => {});
  }
  await c.close();
  return fails.map(m => `same or different: ${m}`);
}
// (14) Odd one out (proto/oddone.js, the Lab) on the fish: the families of three declared look-alike pairs unlocked, and one
// family with no look-alike among them, every other family locked; the photos stubbed (its tiles are its choices). 40 rounds:
// four photos of three observations of one family and one of another, all unlocked and all different observations (rule P4);
// the odd one always a look-alike of the family shown three times (the quiz's duel draw, quiz.js duelPick), the family with no
// look-alike never drawn; several pairs and every place come; the tile of the odd one is the one ticked and the verdict true to the tile tapped; the answers
// change no progress, log or answer count and open no family (untimed, no effect on progress); one screen before the answer, after
// it and with More open at 390 and 1280 px.
async function oddOne(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-oo')) {
        sessionStorage.setItem('fish-oo', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
    let s = 4242;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`odd one out: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  const open = await q.evaluate(() => {
    document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const all = UNITS[SUBJ.id].pairs(),
      obs = n => new Set(((GX(n) || {views: {}}).views.wide || []).map(p => p.o || p.f)).size,
      P0 = all.filter(([a, c]) => pool().includes(a) && pool().includes(c) && obs(a) >= 3 && obs(c) >= 3),
      met = [...new Set(P0.slice(0, 3).flat())],
      alone = pool().find(
        n => !met.includes(n) && obs(n) >= 3 && !all.some(([a, c]) => (a === n && met.includes(c)) || (c === n && met.includes(a)))
      );
    if (P0.length < 3 || !alone) return {pairs: P0.length, alone};
    introAdd([...met, alone], true);
    location.hash = hr('lab-oddone');
    return {pairs: P0.length, met, alone};
  });
  if (open.pairs < 3 || !open.alone) return [`odd one out: ${open.pairs} declared fish pairs in play, a family with none: ${open.alone}`];
  // answer.js: the Tools game's tiles, not a quiz question's choices
  const TILE = '#view .ooq .fxt [data-c]';
  await q.waitForSelector(`${TILE}:not([disabled])`, {timeout: 30000}).catch(() => {});
  const fit = () =>
    q.evaluate(() => {
      const tab = document.querySelector('.sections'),
        tabTop = tab && getComputedStyle(tab).position === 'fixed' ? tab.getBoundingClientRect().top : innerHeight,
        aft = document.getElementById('after'),
        sheet = aft && getComputedStyle(aft).position === 'fixed' ? aft.getBoundingClientRect().top : tabTop;
      return [...document.querySelectorAll('#view .ooq .fxt, #view #after, #view #next')]
        .map(e => [e.id || e.className, e.getBoundingClientRect()])
        .filter(
          ([n, r]) =>
            r.top < -1 || r.bottom > tabTop + 1 || (/fxt/.test(n) && document.querySelector('#view .ooq.done') && r.bottom > sheet + 1)
        )
        .map(([n, r]) => `${n} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${Math.round(Math.min(tabTop, sheet))}`)
        .concat(document.documentElement.scrollHeight > innerHeight + 1 ? ['the page scrolls'] : []);
    });
  const fails = [];
  const r = await q.evaluate(async sel => {
    const out = [],
      ok = (x, m) => x || out.push(m),
      until = async f => {
        for (let i = 0; i < 400 && !f(); i++) await new Promise(res => setTimeout(res, 25));
        return f();
      },
      rec = () =>
        JSON.stringify([P, SYNC ? SYNC.log || null : null, store.get(LOG0, []), store.get(ANONQ, []), introMap(), answersSoFar()]),
      before = rec(),
      pairs = UNITS[SUBJ.id].pairs(),
      met = unlocked(),
      allPairs = [...pairs, ...dataLooks(met), ...mimPairs(met)],
      alone = met.find(n => !allPairs.some(([a, c]) => (a === n && met.includes(c)) || (c === n && met.includes(a)))),
      // The family a photo file belongs to, and the photo's record, among the photos the game's draw reads (model.js
      // drawPhotos, as proto/lab.js labShots: the unit's game photos and this player's reserved ones its take-back serves,
      // docs/spec/reserve.md; the views alone miss those), the unlocked families first, then every unit of the game.
      find = f => {
        for (const n of new Set([...met, ...Object.keys(TREEU.gen)])) {
          const d = GX(n) && drawPhotos(n),
            p = d && [...Object.values(d.pics), ...Object.values(d.held)].flat().find(x => x.f === f);
          if (p) return {n, p};
        }
        return null;
      },
      kinds = new Set(),
      places = new Set();
    for (let i = 0; i < 40; i++) {
      if (
        !(await until(
          () => [...document.querySelectorAll(sel)].length === 4 && [...document.querySelectorAll(sel)].every(b => !b.disabled)
        ))
      ) {
        ok(false, `round ${i + 1}: four tiles never opened`);
        break;
      }
      const L = [...document.querySelectorAll('#view .ooq .fxt img')].map(im => find(im.dataset.f));
      if (L.length !== 4 || L.some(x => !x)) {
        ok(false, `round ${i + 1}: photos ${L.length}, ${L.map(x => x && x.n)}`);
        break;
      }
      const by = {};
      L.forEach((x, k) => (by[x.n] = (by[x.n] || []).concat(k)));
      const units = Object.keys(by),
        maj = units.find(n => by[n].length === 3),
        odd = units.find(n => by[n].length === 1);
      ok(units.length === 2 && maj && odd, `round ${i + 1}: not three and one: ${JSON.stringify(by)}`);
      if (!maj || !odd) break;
      ok(
        L.every(x => met.includes(x.n)),
        `round ${i + 1}: a family not unlocked: ${units}`
      );
      ok(new Set(L.map(x => x.p.o || x.p.f)).size === 4, `round ${i + 1}: one observation twice`);
      // the pair is the quiz's duel draw (quiz.js duelPick): a declared look-alike, or one of the data's or the mimicry class's
      const looks = met.filter(o => allPairs.some(([a, c]) => (a === maj && c === o) || (c === maj && a === o)));
      ok(looks.includes(odd), `round ${i + 1}: ${odd} is no look-alike of ${maj}, among ${looks}`);
      ok(odd !== alone && maj !== alone, `round ${i + 1}: ${alone}, a family with no look-alike, was drawn`);
      kinds.add(`${maj}>${odd}`);
      places.add(by[odd][0]);
      const tap = i % 4;
      document.querySelector(`${sel}[data-c="${tap}"]`).click();
      const tiles = [...document.querySelectorAll('#view .ooq .fxt')],
        h3 = document.querySelector('#view #after h3');
      ok(tiles.findIndex(f => f.classList.contains('fok')) === by[odd][0], `round ${i + 1}: the tile ticked is not the odd one`);
      ok(h3 && h3.classList.contains('ok') === (tap === by[odd][0]), `round ${i + 1}: the verdict`);
      ok(
        tiles.every(f => f.querySelector('figcaption')),
        `round ${i + 1}: a tile not named once answered`
      );
      document.getElementById('next').click();
    }
    ok(kinds.size >= 3, `look-alike pairs seen (either way round): ${[...kinds]}`);
    ok(places.size === 4, `places of the odd one: ${[...places]}`);
    ok(rec() === before, 'playing it changed the record, log or answer count');
    ok(unlocked().length === met.length && met.every(n => introduced(n)), 'playing it opened a unit');
    return out;
  }, TILE);
  fails.push(...r);
  // One screen at 390 and 1280 px, before the answer, answered and with More open.
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await q.waitForSelector(`${TILE}:not([disabled])`, {timeout: 8000}).catch(() => {});
    const f0 = await fit();
    await q.click(`${TILE}[data-c="1"]`);
    await q.waitForSelector('#view .ooq.done #next', {timeout: 5000}).catch(() => {});
    const f1 = await fit();
    await q.click('#view #fbmbtn');
    // (on a desktop the side column scrolls under a long More, Next pinned in view: only the page may never scroll)
    const f2 = (await fit()).filter(x => !/^after /.test(x));
    if (f0.length || f1.length || f2.length)
      fails.push(`${w}px: not one screen, before ${JSON.stringify(f0)}, answered ${JSON.stringify(f1)}, with More ${JSON.stringify(f2)}`);
    await q.click('#view #next');
    await q.waitForSelector('#view .ooq:not(.done) [data-c]', {timeout: 8000}).catch(() => {}); // answer.js: the Tools game
  }
  await c.close();
  return fails.map(m => `odd one out: ${m}`);
}
// (15) Matrix (proto/matrixgame.js, the Lab) on the fish: twelve families unlocked, the photos stubbed (its tiles are its choices);
// tests/matrixgame.check.js plays the rounds at 390 and 1280 px (four photos of four unlocked families, five names, a wrong pair
// kept nowhere, a retry free, the end sheet, one screen in every state, no progress, log or answer count changes).
async function matrixGame(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}),
    fails = [];
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-mx')) {
        sessionStorage.setItem('fish-mx', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`matrix: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  const n = await q.evaluate(() => {
    document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const L = pool()
      .filter(n => gamePics(n, 'wide').length)
      .slice(0, 12);
    introAdd(L, true);
    return L.length;
  });
  if (n < 6) return [`matrix: ${n} fish families with a photo`];
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await require('./matrixgame.check.js')(q, w, fails, 'fish', 8);
  }
  await c.close();
  return fails.map(m => `matrix: ${m}`);
}
// (21) Life stages matched (proto/lifestages.js, the Lab) on the fish: the six families holding the most species whose phases the cited
// list documents (fish-phases.json) unlocked, the photos stubbed (its tiles are its choices); tests/lifestages.check.js plays the
// rounds at 390 and 1280 px (the stage shown outlined and no button, three choices of three species, the stages the list documents,
// a wrong tap crossed and the right one ticked, the source said, one screen in every state, no progress, log or answer count
// changes).
async function lifeStages(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}),
    fails = [];
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-ls')) {
        sessionStorage.setItem('fish-ls', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`life stages: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  await q.evaluate(() => document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove())));
  const list = await q.evaluate(async () => {
    const ph = (await UNITS[SUBJ.id].phases()).species,
      ok = (P, s) => !!P && (s === 'juvenile' ? !!P.juv : !!(P.sex || P.ip_tp)),
      by = pool()
        .filter(n => !rankOf(n))
        .map(n => {
          const sp = {};
          gamePics(n, 'wide').forEach(p => p.sp && p.ph && ok(ph[p.sp], p.ph) && ((sp[p.sp] = sp[p.sp] || new Set()).add(p.ph), 0));
          return [n, Object.values(sp).filter(s => s.size >= 2).length];
        })
        .sort((a, b) => b[1] - a[1]);
    return {species: Object.keys(ph).length, by: by.slice(0, 6)};
  });
  if (list.species < 50) return [`life stages: ${list.species} species in fish-phases.json`];
  if (list.by.filter(([, k]) => k).length < 3) return [`life stages: ${JSON.stringify(list.by)} families with documented stages`];
  await q.evaluate(
    L => introAdd(L, true),
    list.by.map(([n]) => n)
  );
  await q.evaluate(() => (location.hash = hr('lab'))); // the game is drawn afresh by the check, with the families now unlocked
  await q.waitForTimeout(300);
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await require('./lifestages.check.js')(q, w, fails, 'fish', 8);
  }
  await c.close();
  return fails.map(m => `life stages: ${m}`);
}

// (20) Down the tree (proto/downtree.js, the Lab) on the fish: twelve families, their scientific genera and species unlocked
// (the sheet's version at the species level, Scientific names on), the photos stubbed; tests/downtree.check.js plays the rounds
// at 390 and 1280 px (one photo, the steps from the family down, each unlocked and under the one above, names of one rank, a
// right step ticked, a wrong one crossed with the walk going on, the end sheet with the partial credit, one screen in every state,
// no progress, log or answer count changes); and that a player with the families alone has nothing to walk down yet.
async function downTree(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}),
    fails = [];
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-dt')) {
        sessionStorage.setItem('fish-dt', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`down the tree: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  // The families alone: no finer unit is unlocked, so the Tools page lists the game (the subject has a tree) but it has nothing to
  // ask, and says so.
  const fams = await q.evaluate(() => {
    document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const L = pool()
      .filter(n => !rankOf(n) && gamePics(n, 'wide').length)
      .slice(0, 12);
    introAdd(L, true);
    return L.length;
  });
  if (fams < 6) return [`down the tree: ${fams} fish families with a photo`];
  await q.evaluate(() => (location.hash = hr('lab-downtree')));
  await q
    .waitForFunction(
      () =>
        /./.test((document.querySelector('#view .note') || {}).textContent || '') &&
        !/^\s*Loading/.test(document.querySelector('#view .note').textContent),
      null,
      {
        timeout: 15000
      }
    )
    .catch(() => {});
  const none = await q.evaluate(() => ({
    note: (document.querySelector('#view .note') || {}).textContent || '',
    names: document.querySelectorAll('#view .dtq .dtans [data-n]').length
  }));
  if (none.names || !/Meet a few in the quiz first/.test(none.note)) fails.push(`families alone: ${JSON.stringify(none)}`);
  // Their genera and species too (the species level is on: no gate left).
  const n = await q.evaluate(() => {
    Q.sci = true;
    stateBump();
    const F = pool().filter(n => !rankOf(n) && isOpenFam(n)),
      G = sciNow().filter(g => F.includes(GX(g).parent) && photoAny(g)),
      S = sciSpAll().filter(u => G.includes(GX(u).parent) && photoAny(u));
    introAdd([...G, ...S], true);
    return [F.length, G.length, S.length];
    function isOpenFam(n) {
      return unlocked([n]).length === 1;
    }
  });
  if (n[1] < 6 || n[2] < 6) return [...fails, `${n} families, genera, species unlocked`].map(m => `down the tree: ${m}`);
  await q.evaluate(() => (location.hash = hr('lab'))); // the game is drawn afresh by the check, with the units now unlocked
  await q.waitForTimeout(300);
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await require('./downtree.check.js')(q, w, fails, 'fish', 8);
  }
  // Switched to the corals without a reload (TREEU stays loaded): the game is not offered, not on the Tools page and not by its address.
  await q.evaluate(() => setSubject('coral'));
  await q.waitForFunction(() => SUBJ.id === 'coral', null, {timeout: 15000}).catch(() => {});
  await q.evaluate(() => (location.hash = hr('lab')));
  await q.waitForTimeout(500);
  await q.evaluate(() => (location.hash = hr('lab-downtree')));
  await q.waitForTimeout(500);
  const coral = await q.evaluate(() => ({
    subject: SUBJ.id,
    on: LAB.list.find(x => x.id === 'downtree').on(),
    page: !!document.querySelector('#view .dtq')
  }));
  if (coral.subject !== 'coral' || coral.on || coral.page) fails.push(`switched to the corals: ${JSON.stringify(coral)}`);
  await c.close();
  return fails.map(m => `down the tree: ${m}`);
}
// (16) Type the family, Blur reveal and the Look-alike web (proto/type.js, reveal.js, web.js, the Lab) on the fish: twelve
// families unlocked, the photos stubbed; tests/labgames.check.js plays them at 390 and 1280 px (the unit word, the photo of an
// unlocked family, no id shown as a name, the typed answers and the retype, four choices of one rank, the web's nodes and
// lines from the declared pairs, one screen, no progress, log or answer count changes).
async function labGames(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}),
    fails = [];
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-lg')) {
        sessionStorage.setItem('fish-lg', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`lab games: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  const n = await q.evaluate(() => {
    document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const L = pool()
      .filter(n => gamePics(n, 'wide').length)
      .slice(0, 12);
    introAdd(L, true);
    return L.length;
  });
  if (n < 6) return [`lab games: ${n} fish families with a photo`];
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await require('./labgames.check.js')(q, w, fails, 'fish', 6);
  }
  await c.close();
  return fails.map(m => `lab games: ${m}`);
}
// (17) The custom quiz (quiz.js viewCustom, Q437): twelve families unlocked, the pages read and played by
// tests/customquiz.check.js at 390 and 1280 px (the tab, every family in one ID group, the search, the picks saved under
// reefid-sync-fish-custom, the quiz on them).
async function customQuiz(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    fails = [];
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    const c = await b.newContext({viewport: {width: w, height: h}, serviceWorkers: 'block'});
    await c.route(
      u => !u.href.startsWith(base),
      r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
    );
    await c.addInitScript(qa.PAGE);
    await c.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-cq')) {
          sessionStorage.setItem('fish-cq', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
        }
      } catch (e) {}
    });
    const q = await c.newPage();
    q.on('pageerror', e => errs.push(`custom quiz: ${e.message}`));
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
    const n = await q.evaluate(() => {
      document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
      const L = pool()
        .filter(n => gamePics(n, 'wide').length)
        .slice(0, 12);
      introAdd(L, true);
      return L.length;
    });
    if (n < 6) fails.push(`custom quiz: ${n} fish families with a photo`);
    else await require('./customquiz.check.js')(q, base, fails, 'fish', w);
    await c.close();
  }
  return fails;
}
// (18) The Look-alikes deck and Compare on the fish (learn.js viewLookalikes, viewCompare; Q437): the IMR presentation's declared
// family pairs, each with its source, one photo a side, one screen; tests/lookalikes.check.js, at 390 and 1280 px.
async function lookAlikes(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}),
    fails = [];
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-la')) {
        sessionStorage.setItem('fish-la', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`look-alikes: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await require('./lookalikes.check.js')(q, w, fails, 'fish');
  }
  await c.close();
  return fails.map(m => `look-alikes: ${m}`);
}
// (19) Memory (proto/pairs.js, Practice › Memory) on the fish: ten families with two observations unlocked, the photos stubbed;
// tests/memory.check.js plays the games at 390 and 1280 px (each family twice on the board as two photos of two observations,
// nothing named before the pair, a wrong pair turned back, the end, one screen, no progress, log or answer count changes).
async function memoryGame(b, base, errs) {
  const PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}),
    fails = [];
  await c.route(
    u => !u.href.startsWith(base),
    r => (/\.(webp|jpe?g|png)(\?|$)/.test(r.request().url()) ? r.fulfill({status: 200, contentType: 'image/png', body: PX}) : r.abort())
  );
  await c.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('fish-mem')) {
        sessionStorage.setItem('fish-mem', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"imr","t":1}');
      }
    } catch (e) {}
    let s = 777;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`memory: ${e.message}`));
  await q.goto(base + '#home');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  const n = await q.evaluate(() => {
    document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    const L = pool()
      .filter(n => new Set(gamePics(n, 'wide').map(p => p.o || p.f)).size >= 2)
      .slice(0, 10);
    introAdd(L, true);
    return L.length;
  });
  if (n < 6) return [`memory: ${n} fish families with two observations`];
  for (const [w, h] of [
    [390, 844],
    [1280, 800]
  ]) {
    await q.setViewportSize({width: w, height: h});
    await q.waitForTimeout(300);
    await require('./memory.check.js')(q, w, fails, 'fish', 3);
  }
  await c.close();
  return fails.map(m => `memory: ${m}`);
}
// (9) The brand-new players (SMOKE_PART=fresh). Returns their failures and adds their page errors to errs.
async function freshPlayers(b, base, errs) {
  // (9) A brand-new fish player: the
  // first cards are the starter core (fish.json start), the first 15 questions ask only those entries, and until an
  // entry reaches Open Water its photos are only the very easy ones (judged ease 4-5, judging/FISH.md), never a
  // juvenile but an early-class one (its draw ramp: core.js VAR_AT, below);
  // past Open Water the others come in (a sex / colour phase is no family-level difficulty). Five seeds, each a player
  // of its own (its context, its storage, its seeded Math.random, its renderer process), so they play side by side: on
  // CI, where the runner is this smoke's alone, all five at once; on a shared machine two at a time, the two cores of
  // the smoke's slot (tests/slot.js). The failures are reported in the seeds' order.
  const seeds = [11, 222, 3333, 44444, 555555],
    width = Math.min(seeds.length, process.env.CI ? seeds.length : 2),
    out = seeds.map(() => []);
  let next = 0;
  await Promise.all(
    Array.from({length: width}, async () => {
      for (let i; (i = next++) < seeds.length;) await freshSeed(b, base, errs, seeds[i], out[i]);
    })
  );
  return out.flat();
}
// One brand-new fish player of freshPlayers, on Math.random seeded with seed: its failures pushed to fresh, its page
// errors to errs.
async function freshSeed(b, base, errs, seed, fresh) {
  const c6 = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
  await c6.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await c6.addInitScript(sd => {
    try {
      if (!sessionStorage.getItem('fish-new')) {
        sessionStorage.setItem('fish-new', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
      }
    } catch (e) {}
    let s = sd;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  }, seed);
  const q = await c6.newPage();
  q.on('pageerror', e => errs.push(`new player ${seed}: ${e.message}`));
  await q.goto(base + '#fish/practice/quiz');
  await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU && document.querySelector('#view .q'), null, {
    timeout: 30000
  });
  await qa.install(q);
  const r = await q.evaluate(N => {
    const fails = [],
      ok = (c, m) => c || fails.push(m);
    // Read the cards as a player does (Next, Next... Start): each card is met as it shows (quiz.js introShow).
    const readCards = () => {
      for (let k = 0; k < 10 && document.querySelector('.unlock [data-b="1"]'); k++) document.querySelector('.unlock [data-b="1"]').click();
      document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    };
    const starters = slateGenera().filter(n => GX(n).first),
      ph = (t, f) => GX(t).views.wide.find(y => y.f === f) || {};
    ok(
      starters.slice().sort().join() ===
        ['Angelfishes', 'Butterflyfishes', 'Damselfishes', 'Surgeonfishes'].map(k => 'fish:family:' + k).join(),
      `the starter core from fish.json: ${starters}`
    );
    // The card: Pierre's ★ Cover while in play (app.js treeCurate: his pick), else the default (app.js seenCover): a photo of its species most seen around the instance's centre (observers,
    // then observations), the first of that species' adult photos by reference level (core.js refFirst), never a juvenile.
    const seenK = p => treeSeen(p.sp)[0] * 1e6 + treeSeen(p.sp)[1],
      // among the species with a reference-level adult photo (else with an adult photo), the most seen; his ★ cover of it
      // when he picked one, else its reference photo; never a watermarked photo while the unit has an adult one without
      // (app.js wmP), his ★ cover of the species included
      mostSeen = (L, c) => {
        const A0 = L.filter(p => !juvP(p)),
          A1 = A0.filter(p => !wmP(p)),
          A = A1.length ? A1 : A0,
          R = A.filter(refLevel);
        if (!A.length) return !!c;
        if (!c || juvP(c) || (A1.length && wmP(c)) || seenK(c) !== Math.max(...(R.length ? R : A).map(seenK))) return false;
        const pk = treeSpPick(c.sp);
        if (pk && A.some(p => p.f === pk.f)) return c.f === pk.f;
        return R.length ? refLevel(c) : refFirst(c) === Math.min(...A.filter(p => p.sp === c.sp).map(refFirst));
      };
    ok(
      starters.every(n => {
        const L = GX(n).views.wide,
          c = ph(n, GX(n).cover);
        if (GX(n).coverP) return c.f === GX(n).coverP.f && cover(GX(n)).f === c.f;
        return mostSeen(L, c);
      }),
      "each card shows Pierre's cover, else its most seen species' photo (Q339 (b))"
    );
    // Chromis: with no pick of his, its card shows its species seen by the most distinct
    // observers around the centre, not the first of the easy order.
    const cg = GX('fish:genus:Chromis');
    ok(
      !cg || cg.coverP || mostSeen(cg.views.wide, ph('fish:genus:Chromis', cg.cover)),
      `Chromis: the card shows its most seen species (${cg && (TREEU.sps[ph('fish:genus:Chromis', cg.cover).sp] || {}).name})`
    );
    // No wall: before Open Water a photo under ease 4 may come, but rarely (model.js RARE:
    // about 1 in 10 at most, whatever the pool; the bound below leaves room for 15 photos' noise).
    let gated = 0,
      under = 0;
    for (let i = 0; i < N; i++) {
      readCards();
      if (!document.querySelector('#view .q')) quizPhoto();
      const qq = SHOWNQ,
        t = qq[1];
      ok(starters.includes(t), `question ${i + 1}: ${t} is not in the starter core`);
      (qq[4].shown || []).forEach(s => {
        const p = ph(t, s.f);
        if (genScore(t) >= LV_AT[0]) return;
        gated++;
        under += (p.e || 3) < 4 ? 1 : 0;
      });
      smokeAnswer();
      route();
    }
    ok(gated >= N / 2, `only ${gated} photos checked before Open Water`);
    ok(under <= gated / 3, `${under} of ${gated} photos under ease 4 before Open Water: the easy ones should dominate`);
    const cards = Object.keys(introMap()).filter(n => introMap()[n][3] === 's');
    ok(
      cards.sort().join() === ['Angelfishes', 'Butterflyfishes', 'Damselfishes', 'Surgeonfishes'].map(k => 'fish:family:' + k).join(),
      `the first cards: ${cards}`
    );
    // The draw itself, on every circle-1 entry before and after Open Water.
    TREEU.c1.forEach(n => {
      const L = GX(n).views.wide,
        es = L.map(p => p.e || 3).sort((a, b) => b - a),
        cut = Math.min(4, es[Math.min(3, es.length) - 1]), // as easyFirst: its 3 easiest when it has fewer (the Soapfishes have 2)
        s0 = JSON.parse(JSON.stringify(st(n))),
        pgAt = x => {
          delete st(n).dp;
          delete st(n).ds;
          st(n).pg = x;
          stateBump();
        };
      pgAt(0);
      // Before Open Water: the harder photos drawn less often than their share of the entry's photos (the prior and the
      // aim favour the easy ones; no wall).
      let hard = 0,
        tot = 0;
      for (let k = 0; k < 120; k++) photoSet(n).shown.forEach(x => ((tot += 1), (hard += (ph(n, x.f).e || 3) < cut ? 1 : 0)));
      const share = L.filter(p => (p.e || 3) < cut).length / L.length;
      ok(!share || hard / tot < share, `${n}: photos under ease ${cut} drawn ${hard}/${tot}, their share ${share.toFixed(2)}`);
      // After Open Water: the entry as a player reaches it, its bar at 60% with the answers and the ability that take
      // it there (12 answers, 10 right, ability 0.5: the low end), not the bar alone, since the draw leans on the
      // answers and the ability (SUBJECTS calib early fades with the answers, the narrower targeting follows the
      // ability): the harder photos come in.
      pgAt(0.6);
      Object.assign(st(n), {ok: 10, ko: 2, th: 0.5});
      stateBump();
      let low = 0;
      for (let k = 0; k < 400; k++) photoSet(n).shown.forEach(x => (low += (ph(n, x.f).e || 3) < cut ? 1 : 0));
      ok(low > 0 || es[es.length - 1] >= cut, `${n}: the harder photos never come after Open Water`);
      P[n] = s0;
      faDrop(P);
      stateBump();
    });
    // Juveniles and colour phases on their unit's mastery (docs/LEARNING.md "Juveniles and colour phases on their unit's mastery"): at an entry's start (its bar at 0) no variant photo but its
    // early-class juveniles (model.js varKind, core.js VAR_AT), which do come; past Advanced they all come (no wall),
    // checked on the entries with 20 easy phase photos or more.
    let easyJ = 0;
    TREEU.c1.forEach(n => {
      const L = GX(n).views.wide,
        s0 = JSON.parse(JSON.stringify(st(n)));
      if (!L.some(p => phaseOf(p))) return;
      P[n] = {ok: 0, ko: 0, th: 0, pg: 0};
      faDrop(P);
      stateBump();
      let early = 0;
      for (let k = 0; k < 60; k++)
        photoSet(n).shown.forEach(x => {
          const v = varKind(n, x);
          early += v && v !== 'jE' ? 1 : 0;
          easyJ += v === 'jE' ? 1 : 0;
        });
      ok(!early, `${n}: ${early} variant photos other than early-class juveniles drawn in its first answers`);
      if (L.filter(p => phaseOf(p) && (p.e || 0) >= 4).length >= 20) {
        P[n] = {ok: 25, ko: 2, th: 1.5, pg: 0.85};
        faDrop(P);
        stateBump();
        let late = 0;
        for (let k = 0; k < 300; k++) photoSet(n).shown.forEach(x => (late += phaseOf(x) ? 1 : 0));
        ok(late > 0, `${n}: no phase photo past Advanced (a wall)`);
      }
      P[n] = s0;
      faDrop(P);
      stateBump();
    });
    ok(easyJ > 0, 'the early-class juveniles come from an entry’s first questions');
    // Their card (quiz.js phaseCardFor, phaseShow): a juvenile of a species whose young are sourced as different
    // (fish.json species jd.d) beside an adult of its species, then marked shown for this kind only; a juvenile of a
    // species with no such source brings none.
    const cardOf = (n, p) => phaseCardFor([{n, p}], () => false),
      nJ = TREEU.c1.find(n => GX(n).views.wide.some(p => (cardOf(n, p) || {}).k === 'juvenile')),
      pJ = nJ && GX(nJ).views.wide.find(p => (cardOf(nJ, p) || {}).k === 'juvenile'),
      nN = TREEU.c1.find(n => GX(n).views.wide.some(p => phaseOf(p) === 'juvenile' && !((TREEU.sps[p.sp] || {}).jd || {}).d)),
      pN = nN && GX(nN).views.wide.find(p => phaseOf(p) === 'juvenile' && !((TREEU.sps[p.sp] || {}).jd || {}).d);
    ok(!!pJ, 'a juvenile sourced as different, with an adult of its species in play');
    ok(!!pN && cardOf(nN, pN) === null, `a juvenile not sourced as different brings no card (${pN && pN.f})`);
    if (pJ) {
      ok(!phaseSeen('juvenile'), 'the juvenile card not shown yet');
      const d = phaseShow(cardOf(nJ, pJ), nJ, false);
      ok(d.querySelectorAll('.phvis figure').length === 2, 'the card shows two photos side by side');
      ok(d.querySelectorAll('.credit a').length === 2, 'each photo credited, with its observation (rule P5)');
      ok(!d.querySelector('.phlines'), 'no words of its own: no phase lines');
      ok(/^Juvenile and /.test(d.querySelector('h3').textContent), `its title: ${d.querySelector('h3').textContent}`);
      const caps = [...d.querySelectorAll('.phvis figcaption')].map(x => x.textContent);
      ok(caps[0] === 'Juvenile' && caps[1] && caps[1] !== 'Juvenile', `labelled by phase: ${caps}`);
      // Each photo enlarges in the one viewer, over the card; Escape closes the viewer, not the card (rule P8).
      d.querySelector('.phvis .zoom').click();
      ok(!lb.hidden && lb.classList.contains('above'), 'a tap on the card’s photo opens the viewer over the card');
      ok(getComputedStyle(lb).zIndex > getComputedStyle(d).zIndex, 'the viewer is above the card');
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      ok(lb.hidden && !lb.classList.contains('above') && d.isConnected, 'Escape closes the viewer and leaves the card');
      d.close(1);
      ok(phaseSeen('juvenile') && !phaseSeen('phase'), 'marked shown for juveniles only');
      ok(phaseCardFor([{n: nJ, p: pJ}], phaseSeen) === null, 'a second juvenile brings no card');
    }
    // The mimicry card (quiz.js mimShow): the surgeonfish's juvenile (M1) beside the angelfish it resembles, with the
    // pair's marks; never a juvenile photo of it taken outside the region (fish.json species region); then marked shown
    // for that pair only.
    const nM = TREEU.c1.find(n => (GX(n).mim || []).some(m => m.pair.id === 'M1')),
      pM = nM && GX(nM).views.wide.find(p => (mimOf(nM, p) || {}).sp && p.loc === 'world');
    ok(!!pM, 'a juvenile of the mimicry class from outside the region in play (M1)');
    if (pM) {
      const c = mimCardOf([{n: nM, p: pM}], mimSeen);
      ok(!!c && !mimSeen('M1'), 'its card due');
      const two = c && mimPics(c.m, c.p, c.n);
      ok(!!two && two[0].loc !== 'world' && two[0].sp === pM.sp, 'the card shows a juvenile of the species from the region');
      const d = c && mimShow(c, false);
      if (d) {
        ok(d.querySelectorAll('.phvis figure').length === 2, 'the two species side by side');
        ok(d.querySelectorAll('.mimmarks li').length === c.m.pair.marks.length, 'its marks');
        ok(!/mimic/i.test(d.querySelector('h3').textContent), 'it says resembles');
        d.close(1);
        ok(mimSeen('M1') && !mimSeen('M2'), 'marked shown for its pair only');
        ok(mimCardOf([{n: nM, p: pM}], mimSeen) === null, 'not again');
      }
      // The pair drilled (model.js mimUnit, mimPairs, mimKeep; quiz.js duelPick): the juvenile sets the angelfishes as
      // its trap; once the surgeonfishes pass Open Water (the angelfishes met on the first cards, the card shown), the
      // pair duels, each side on the pair's species, as its Again does.
      const m1 = GX(nM).mim.find(m => m.pair.id === 'M1'),
        s0 = JSON.parse(JSON.stringify(st(nM))),
        adult = GX(nM).views.wide.find(p => p.sp === m1.sp && !phaseOf(p)),
        duels = () => mimPairs([nM, m1.fb], m => mimSeen(m.pair.id));
      ok(mimUnit(nM, pM) === m1.fb, `the juvenile's trap: ${mimUnit(nM, pM)}`);
      ok(!adult || mimUnit(nM, adult) === null, 'an adult of the species sets none');
      P[nM] = {ok: 0, ko: 0, th: 0, pg: 0.3};
      faDrop(P);
      stateBump();
      ok(!duels().length, 'no duel before Open Water: its juveniles held back');
      P[nM] = {ok: 12, ko: 2, th: 1, pg: 0.7};
      faDrop(P);
      stateBump();
      const pr = duels().find(p => p.mim === 'M1');
      ok(!!pr, 'the pair duels from Open Water once its card was shown');
      if (pr) {
        const draw = n => {
          const k = mimKeep('M1', pr, n);
          return Array.from({length: 20}, () => photoSet(n, null, 0, 2, 'qduel', k).shown[0]);
        };
        const a = draw(nM).filter(p => !p || mimOf(nM, p) !== m1),
          b = draw(m1.fb).filter(p => !p || p.sp !== m1.pair.b);
        ok(!a.length, 'the surgeonfishes’ side: its juveniles that resemble');
        ok(!b.length, 'the angelfishes’ side: the species resembled');
      }
      // The pair's marks after a mix-up between the two (model.js mimMix; quiz.js fbLine, mimMarks), through the real
      // answer: the juvenile taken for the angelfishes gives the sheet's one line from the pair's marks, with their
      // sources; taken for another family, the line it always had. The records touched are put back.
      const oth = TREEU.c1.filter(n => n !== nM && n !== m1.fb && GX(n).views.wide.length).slice(0, 2),
        ch = [nM, m1.fb, ...oth],
        keep = Object.fromEntries(ch.map(n => [n, P[n] && JSON.parse(JSON.stringify(P[n]))])),
        line = c => {
          dropPlans();
          SHOWNQ = null;
          question('quiz', nM, ch, '', {shown: [pM]});
          // its photo counted in (answer.js smokeTiles: quiz.js qGate opens the choices once it is)
          if (window.smokeTiles) smokeTiles();
          // answer.js: a chosen wrong answer (the unit of the species resembled, or another), never any answer
          const bt = document.querySelector(`#view [data-c="${CSS.escape(c)}"]`);
          if (bt) bt.click();
          const l = document.querySelector('#after .fbline');
          return {line: l ? l.textContent : '', lines: document.querySelectorAll('#after .fbs > .fbline').length};
        },
        mk = m1.pair.marks.map(k => k.t),
        mix = line(m1.fb),
        other = oth.length ? line(oth[0]) : null;
      ok(mix.lines === 1 && mk.some(t => mix.line.includes(t)), `a mix-up of the pair: its marks make the one line (${mix.line})`);
      ok(/Australian Museum|FishBase|IMR/.test(mix.line), `with their sources (${mix.line})`);
      ok(!other || !mk.some(t => other.line.includes(t)), `another family: no mark of the pair (${other && other.line})`);
      Object.entries(keep).forEach(([n, x]) => (x ? (P[n] = x) : delete P[n]));
      faDrop(P);
      stateBump();
      P[nM] = s0;
      faDrop(P);
      stateBump();
    }
    return {fails, gated};
  }, 15);
  fresh.push(...r.fails.map(m => `new player ${seed}: ${m}`));
  // The card through the game's own path, once (quiz.js phaseArm): an answer whose photo has a sex or colour phase
  // (core.js phaseKind) arms the break; Next shows the card over the question answered; Got it marks it shown and goes on
  // to the next question. Every unit opened first, so the next question brings no unit's card (which the break waits for).
  if (seed === 11) {
    const a = await q.evaluate(() => {
      document.querySelectorAll('.unlock, .achpop').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
      if (typeof achQ !== 'undefined') achQ.length = 0;
      if (typeof achBusy !== 'undefined') achBusy = false;
      introAll('progress');
      dropPlans();
      NEXTQ = null;
      route();
      const n = TREEU.c1.find(n => GX(n).views.wide.some(p => phaseKind(p) === 'phase')),
        p = n && GX(n).views.wide.find(x => phaseKind(x) === 'phase');
      if (!p || !document.querySelector('#view .q')) return {why: `no question or no phase photo (${n})`};
      smokeAnswer();
      const nb = document.getElementById('next');
      nb.onclick = route; // the break left free (a prompt or a tip this answer armed)
      return {armed: phaseArm(nb, 'quiz', [{n, p}], false), seen: phaseSeen('phase')};
    });
    if (!a.armed || a.seen) fresh.push(`new player ${seed}: the phase card not armed (${JSON.stringify(a)})`);
    else {
      // An achievement toast the answer brought would hold the card back (overlayBusy): gone, as a player waits it out.
      await q.evaluate(() => {
        document.querySelectorAll('.achpop').forEach(d => d.remove());
        if (typeof achQ !== 'undefined') achQ.length = 0;
        if (typeof achBusy !== 'undefined') achBusy = false;
      });
      await q.click('#next');
      const shown = await q.waitForSelector('.unlock.phasecard', {timeout: 5000}).catch(() => null);
      if (!shown)
        fresh.push(
          `new player ${seed}: Next showed no phase card (${await q.evaluate(() => [...document.querySelectorAll('.unlock, .achpop, #tour')].map(d => d.className).join() || 'nothing over the page')})`
        );
      else {
        await q.click('.unlock.phasecard [data-b]');
        const on = await q
          .waitForFunction(() => !document.querySelector('.unlock.phasecard') && document.querySelector('#view .q:not(.done)'), null, {
            timeout: 5000
          })
          .then(() => true)
          .catch(() => false);
        if (!on) fresh.push(`new player ${seed}: Got it did not go on to the next question`);
        if (!(await q.evaluate(() => phaseSeen('phase')))) fresh.push(`new player ${seed}: the phase card not marked shown`);
      }
    }
  }
  await c6.close();
}

// (10b) The names step (app.js UNITS namesStep, quiz.js namesAskShow; Pierre, 2026-11-04, moved 2026-12-11): it has no trigger of
// its own: when the Scientific names offer card falls due (a family at Advanced: the set's due), quiz.js bonusOfferShow shows
// the names card in its place, one card, to every player, an IMR one included (Pierre, 2026-12-11 09:43); it asks which names to
// add, a tick each, and turns nothing off (Pierre, 2026-12-11 10:48): Done and Escape write what is ticked and answer the
// offer. The family at Advanced is stood in for by the set's due and units (the card flow is what is checked). Cases:
// [first-launch answer, the Scientific names tick, how it closes, the rows after: [Common names on, Scientific names on]].
async function namesCard(b, base, errs) {
  const fails = [];
  const cases = [
    ['new', false, 'done', [true, false]],
    ['new', true, 'done', [true, true]],
    ['new', true, 'esc', [true, true]],
    ['new', false, 'esc', [true, false]],
    ['imr', false, 'done', [true, true]],
    ['imr', true, 'done', [true, true]]
  ];
  for (const [pick, sciTick, how, want] of cases) {
    const names = `${sciTick ? 'sci' : 'none'}/${how}`;
    const tag = `names step ${pick}/${names}`;
    const c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
    await c.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c.addInitScript(
      ([pick]) => {
        try {
          if (!sessionStorage.getItem('fish-names')) {
            sessionStorage.setItem('fish-names', '1');
            localStorage.setItem('reefid-tour', '"done"');
            localStorage.setItem('reefid-admin-vault', 'smoke');
            localStorage.setItem('reefid-sync-subject', '"fish"');
            localStorage.setItem('reefid-sheet-v', '300');
            localStorage.setItem(
              'reefid-sync-fish-start',
              JSON.stringify({c: pick, t: 1, at: 0, via: 'member', h: [[pick, 0, 1, 'member']]})
            );
          }
        } catch (e) {}
      },
      [pick]
    );
    const q = await c.newPage();
    q.on('pageerror', e => errs.push(`${tag}: ${e.message}`));
    await q.goto(base + '#fish/practice/quiz');
    await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
    await qa.ready(q);
    // The offer falls due: a family at Advanced, the genera it would bring.
    await q.evaluate(() => {
      document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
      const S = SETS().find(x => x.k === 'sci');
      S.due = () => true;
      S.units = () => ['g:Abudefduf'];
      bonusOfferShow(bonusOfferDue());
    });
    const card = await q.evaluate(() => {
      const d = document.querySelector('.unlock.namesq');
      return d
        ? {
            title: (d.querySelector('h3') || {}).textContent || '',
            // one tick a row; the row already on (Common names) ticked and fixed, the other free and not ticked
            ticks: [...d.querySelectorAll('[data-names]')].map(
              x => `${x.dataset.names}:${x.type}:${x.checked ? 'on' : 'off'}:${x.disabled ? 'fixed' : 'free'}`
            ),
            done: !!d.querySelector('[data-namesdone]'),
            startq: d.classList.contains('startq'),
            offer: !!document.querySelector('.unlock [data-bonus]'),
            cards: document.querySelectorAll('.unlock').length,
            text: d.textContent
          }
        : null;
    });
    if (
      !card ||
      card.title !== 'Which names do you want to add?' ||
      card.ticks.join() !== 'sp:checkbox:on:fixed,sci:checkbox:off:free' ||
      !card.done ||
      card.startq ||
      card.offer ||
      card.cards !== 1 ||
      /Latin/.test(card.text)
    )
      fails.push(`${tag}: the card ${JSON.stringify(card)}`);
    if (card) {
      if (sciTick) await q.check('.unlock.namesq [data-names="sci"]');
      if (how === 'esc') await q.keyboard.press('Escape');
      else await q.click('.unlock.namesq [data-namesdone]');
      await q
        .waitForFunction(() => !document.querySelector('.unlock.namesq'), null, {timeout: 5000})
        .catch(() => fails.push(`${tag}: the card stays`));
    }
    const st = await q.evaluate(() => ({
      rows: learnRows().map(r => rowOn(r)),
      sci: Q.sci,
      off: ['sp', 'sci'].filter(k => Q[k + 'O']),
      due: !!bonusOfferDue(),
      asked: namesAsk()
    }));
    // nothing is turned off, whatever is ticked; the offer is answered ("Not now" when Scientific names are not ticked)
    if (JSON.stringify(st.rows) !== JSON.stringify(want) || st.due || st.asked || st.off.length || st.sci !== sciTick)
      fails.push(`${tag}: after ${JSON.stringify(st)}`);
    await c.close();
  }
  return fails;
}

// (10c) The basics offer is answered by its buttons, never by being shown (quiz.js basicsOfferShow, BASICS_OFFERED): a card
// closed unanswered, as the welcome tour's Back closes the one it hid (app.js route), is offered again when the quiz comes
// back; once skipped, it is not shown again that visit.
async function basicsOfferBack(b, base, errs) {
  const fails = [];
  const c = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  await c.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  await c.addInitScript(() => {
    window.keepBasicsOffer = true; // this check is about the offer
    try {
      if (!sessionStorage.getItem('fish-basics-back')) {
        sessionStorage.setItem('fish-basics-back', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-admin-vault', 'smoke');
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem(
          'reefid-sync-fish-start',
          JSON.stringify({c: 'new', t: 1, at: 0, via: 'member', h: [['new', 0, 1, 'member']]})
        );
      }
    } catch (e) {}
  });
  const q = await c.newPage();
  q.on('pageerror', e => errs.push(`basics offer back: ${e.message}`));
  await q.goto(base + '#fish/practice/quiz');
  await q.waitForFunction(() => window.APP_READY && document.querySelector('.unlock.basicsq'), null, {timeout: 30000});
  // closed the way navigation closes a card (route), without an answer
  await q.evaluate(() => document.querySelector('.unlock.basicsq').ulClose());
  const gone = await q.evaluate(() => !document.querySelector('.unlock.basicsq'));
  await q.evaluate(() => quizPhoto('quiz'));
  const again = await q.evaluate(() => document.querySelectorAll('.unlock.basicsq').length);
  if (!gone || again !== 1) fails.push(`basics offer closed unanswered: ${JSON.stringify({gone, again})}`);
  // not due again while its card is on screen: no second card
  const dueUp = await q.evaluate(() => basicsOfferDue());
  if (dueUp) fails.push('basics offer due while its card is on screen');
  await q.click('.unlock.basicsq [data-skip]');
  await q
    .waitForFunction(() => document.querySelector('#view .q, .unlock.intro'), null, {timeout: 15000})
    .catch(() => fails.push('basics offer: skip does not go on'));
  await q.evaluate(() => (document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove())), quizPhoto('quiz')));
  const after = await q.evaluate(() => document.querySelectorAll('.unlock.basicsq').length);
  if (after) fails.push('basics offer: shown again after the skip');
  await c.close();
  return fails;
}

// These checks build on one page's answers and progress. Keep the whole sequence in one part.
async function quizAndProgress(b, base, errs) {
  const ctx = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
  await ctx.route(
    u => !u.href.startsWith(base),
    r => r.abort()
  );
  const CORAL = {Acropora: {ok: 3, ko: 1, h: '1101', th: 0.2}};
  await ctx.addInitScript(coral => {
    try {
      if (!sessionStorage.getItem('fish-smoke')) {
        sessionStorage.setItem('fish-smoke', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
        localStorage.setItem('reefid-sync-subject', '"fish"');
        localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
        localStorage.setItem('reefid-sync-coral-progress', JSON.stringify(coral));
      }
    } catch (e) {}
    let s = 777;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  }, CORAL);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(base + '#fish/practice/quiz');
  await p.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
  await qa.install(p);
  const out = await p.evaluate(() => {
    const fails = [],
      ok = (c, m) => c || fails.push(m);
    const closeCards = () => document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
    ok(SUBJ.id === 'fish', 'subject fish at start-up');
    // The answers below read the bars from the false-alarm counters (core.js faOf), each read checked against the scan.
    ok(FA_CHECK.on === true, 'FA_CHECK on in the page (tests/facheck.js)');
    // And every storage read kept parsed (sync.js keptGet, keptBy, keptPush) checked against a fresh store.get.
    ok(KEPT_CHECK.on === true, 'KEPT_CHECK on in the page (tests/facheck.js)');
    // And every view of the state version read again (app.js stateView: the units in play) computed again and compared.
    ok(VIEW_CHECK.on === true, 'VIEW_CHECK on in the page (tests/facheck.js)');
    ok(
      TREEU.c1.length === 28 &&
        TREEU.c2.length > 0 &&
        TREEU.c3.length > 10 &&
        slateGenera().join() === [...TREEU.c1, ...TREEU.c2, ...TREEU.c3].join(),
      'the fish slate = every family of circles 1, 2 and 3'
    );
    ok(slateCore().join() === TREEU.c1.join(), 'Open all opens circle 1 (the IMR course)');
    ok(
      !SETS().some(S => S.k === 'c2' || S.k === 'c3') && !document.querySelector('[data-optin="c2"], [data-optin="c3"]'),
      'no circle setting'
    );
    // No wall: on a fresh entry a photo under ease 4 can be drawn, rarely; the prior and the aim favour the easy ones (no
    // easyFirst gate).
    {
      const hardP = p => (p.e || 3) < 4,
        n = pool().find(x => GX(x).views.wide.some(hardP) && GX(x).views.wide.some(p => !hardP(p))),
        W = GX(n).views.wide,
        N = 400;
      let hard = 0;
      for (let i = 0; i < N; i++) hard += hardP(photoSet(n).shown[0]) ? 1 : 0;
      ok(hard > 0, `${n}: a harder photo can be drawn early`);
      ok(hard / N < W.filter(hardP).length / W.length, `${n}: harder photos drawn less often than their share (${hard}/${N})`);
    }
    // The draw, many times: target and choices from the pool, one photo of one observation, never a wink.
    const L = pool();
    for (let i = 0; i < 300; i++) {
      const t = L[i % L.length],
        set = photoSet(t),
        ch = distractors(t, L, i % 4);
      ok(set.shown.length === 1, `${t}: one photo per question`);
      ok(
        set.shown.every(x => GX(t).views.wide.some(y => y.f === x.f)),
        `${t}: its own photos`
      );
      ok(ch.length === 3 && ch.every(n => L.includes(n) && n !== t), `${t}: 3 choices from the fish slate`);
    }
    ok(!TREEU.winks.some(n => pool().includes(n)), 'winks never in the draw');
    // Sheet-only photos (fish-photos.json sheet, core.js treeGen: a species with no game photo may
    // keep one for its sheet, never in the quiz or any game): in TREEU.sheet by species, in no unit's game
    // photos (entries, scientific genera, winks), never drawn.
    const SH = new Set(
      Object.values(TREEU.sheet || {})
        .flat()
        .map(x => x.f)
    );
    ok(
      ['s105'].every(id => (TREEU.sheet[id] || []).every(x => x.use === 'ref') && TREEU.sheet[id].length),
      'sheet: the covers'
    );
    const units = Object.keys(TREEU.gen);
    ok(!units.some(n => GX(n).views.wide.some(x => SH.has(x.f) || x.use === 'ref')), 'sheet: no sheet-only photo among game photos');
    units
      .filter(n => GX(n).views.wide.length)
      .forEach(n => {
        for (let i = 0; i < 3; i++) ok(!photoSet(n).shown.some(x => SH.has(x.f)), `${n}: a sheet-only photo drawn`);
      });
    // Play the real quiz screen: 30 answers, right or wrong, cards closed; no wink so early (none before WINK.AT[0]
    // answers).
    ok(answersSoFar() + 30 < WINK.AT[0], 'the smoke starts far below the first surprise');
    const coralBefore = localStorage.getItem('reefid-sync-coral-progress');
    for (let i = 0, asked = 0; asked < 30 && i < 60; i++) {
      closeCards();
      if (!document.querySelector('#view .q')) quizPhoto();
      const q = SHOWNQ;
      if (document.querySelector('#view .q.wink')) {
        ok(false, `a wink at ${answersSoFar()} answers`);
        smokeAnswer();
        route();
        continue;
      }
      ok(q && TREEU.c1.includes(q[1]), 'question on a circle-1 family (circles 2 and 3 wait)');
      // answer.js: the choices read
      const ans = [...document.querySelectorAll('#view [data-c]')];
      ok(
        ans.every(b => GX(b.dataset.c) && GX(b.dataset.c).name),
        'every choice is a fish entry'
      );
      smokeAnswer(i % 3 !== 0);
      asked++;
      route();
    }
    const fish = JSON.parse(localStorage.getItem('reefid-sync-fish-progress') || '{}');
    ok(
      Object.keys(fish)
        .filter(n => n !== '~level')
        .every(n => GX(n) && GX(n).name),
      'fish progress holds fish entries only'
    );
    ok(answersSoFar() >= 30, 'answers counted in the fish progress');
    ok(localStorage.getItem('reefid-sync-coral-progress') === coralBefore, 'coral progress untouched by fish answers');
    // Fish answers are logged from the first answer: queued for the sheet (signed out:
    // LOG0 and the anonymous queue; a local copy sends nothing, rule D1) with their subject, the rank asked, the names
    // at that rank and the species shown; never the corals' anonymous base (ANONB: the corals' replay only).
    const L0 = JSON.parse(localStorage.getItem('reefid-log0') || '[]');
    ok(
      L0.length >= 30 && L0.every(a => a.s === 'fish' && ['family', 'genus'].includes(a.rk) && a.tn === GX(a.g).name),
      'fish answers logged with their subject, rank and name: ' + JSON.stringify(L0.slice(0, 2))
    );
    // (each by its id, LOG0 holding the answer itself: sync.js anonLog, REE-453)
    ok(
      JSON.stringify(JSON.parse(localStorage.getItem('reefid-anon-queue') || '[]')) === JSON.stringify(L0.map(a => a.id)),
      'fish answers queued for the anonymous send, by id'
    );
    // Each with its attempt id (core.js answerId) and the content version of the fish units in force (app.js contentVer).
    ok(
      L0.every(a => /^[a-z][a-z0-9]{15}$/.test(a.id) && /^c[a-z0-9]{1,15}$/.test(a.cv || '')),
      'fish answers logged with their attempt id and content version: ' + JSON.stringify(L0.slice(-2).map(a => [a.id, a.cv]))
    );
    ok(L0.filter(a => a.sp).length >= L0.length / 2, 'the species shown logged: ' + JSON.stringify(L0.map(a => a.sp).slice(0, 5)));
    ok(!localStorage.getItem('reefid-anon-base'), 'no coral anonymous base from fish answers');
    // Typed names.
    const tm = x => typeMatch(x) && typeMatch(x).g;
    ok(
      tm('Damselfishes') === 'fish:family:Damselfishes' &&
        tm('Damselfish') === 'fish:family:Damselfishes' &&
        tm('Chromis') === 'fish:family:Damselfishes' &&
        tm('Pomacentridae') === 'fish:family:Damselfishes',
      'typed: names of the Damselfishes'
    );
    ok(
      tm('unicornfish') === 'fish:family:Surgeonfishes' && tm('Moorish idol') === 'fish:family:MoorishIdol',
      'typed: parts and two-word names'
    );
    ok(!tm('Acropora'), 'typed: a genus is no fish entry');
    // A genus question's text that names no genus (quiz.js typeKind, typeKindMsg): a family name
    // or a common name is told so, on the game's own names, and the nudge never holds a scientific genus name.
    ok(
      typeKind('Damselfishes', 'genus') === 'family' && typeKind('Pomacentridae', 'genus') === 'family',
      'typed: a family name on a genus question'
    );
    ok(
      typeKind('Anemonefish', 'genus') === 'common' && typeKind('Clownfish', 'genus') === 'common',
      'typed: a common name on a genus question'
    );
    ok(!typeKind('xyzfish', 'genus') && !typeKind('Anemonefish', ''), 'typed: nothing else, and nothing on a family question');
    {
      const sci = new Set(TREEU.sci.flatMap(n => GX(n).names).map(x => x.toLowerCase())),
        bad = [];
      let n = 0;
      typeNames()
        .filter(o => rankOf(o.g) !== 'genus')
        .forEach(o => {
          const t = o.old || GX(o.g).name,
            k = typeKind(t, 'genus');
          if (!k) return;
          n++;
          const rest = typeKindMsg(t, k, 'genus').replace(`“${t}”`, '');
          if (
            rest
              .toLowerCase()
              .split(/[^a-z]+/)
              .some(w => sci.has(w))
          )
            bad.push(rest);
        });
      ok(n > 50 && !bad.length, `typed: ${n} nudges, none with a scientific genus name: ${bad.slice(0, 3)}`);
    }
    // Winks for a circle-1 player: made due at this count (the first threshold moved here, the counts left as they are),
    // shown, answered, never counted.
    const P0 = JSON.stringify(P),
      W0 = WINK.AT.slice();
    WINK.AT[0] = answersSoFar();
    closeCards();
    pendDrop('quiz'); // the question left unanswered above is not kept: a wink is decided before a new question is drawn
    quizPhoto();
    const wk = document.querySelector('#view .q.wink');
    ok(!!wk, 'a wink comes for a circle-1 player');
    if (wk) {
      const n = UNITS[SUBJ.id].winks()[0], // the first surprise: the first wink
        w = GX(n).wink,
        labels = [...wk.querySelectorAll('[data-w]')].map(b => b.textContent.slice(1));
      ok(w.choices.every(([, l]) => labels.includes(l)) && labels.includes(GX(n).name), 'wink: its name and the absurd choices');
      // Its photo: one of the wink's chosen photos, by its iNaturalist photo id (treePid i<id>).
      const src = wk.querySelector('.qph img').getAttribute('src');
      ok(
        (w.photos || []).some(f => src.includes(treePid(f).slice(1))),
        `wink: one of its chosen photos (${src})`
      );
      const q0 = JSON.parse(localStorage.getItem('reefid-log0') || '[]').length;
      // Through the smokes' answerer (tests/answer.js), which finds the unit a surprise shows.
      const sa = smokeAnswer(w.choices[0][0]);
      ok(sa.fmt === 'wink' && sa.t === n && sa.n === 4, 'wink: smokeAnswer reads it: ' + JSON.stringify(sa));
      ok(document.querySelector('#after').textContent.includes(w.wrong), 'wink: the wrong line');
      ok(JSON.stringify(P) === P0, 'wink: not counted');
      // Its answer logged like any other, once, marked by its mode (core.js WINK_MODE): queued for
      // the sheet (signed out: LOG0 and the anonymous queue) with what was shown and answered; never scored.
      const L1 = JSON.parse(localStorage.getItem('reefid-log0') || '[]'),
        wa = L1[L1.length - 1] || {};
      ok(L1.length === q0 + 1 && wa.m === 'wink' && wa.g === n && wa.ok === 0, 'wink: its answer logged once: ' + JSON.stringify(wa));
      ok(
        wa.s === 'fish' &&
          wa.a === unitIn(SUBJ, w.choices[0][0]) &&
          wa.ph &&
          wa.ch.split(' ').length === 4 &&
          !('e' in wa) &&
          !('sc' in wa),
        'wink: what was shown and answered, nothing scored'
      );
      ok(JSON.parse(localStorage.getItem('reefid-anon-queue') || '[]').includes(wa.id), 'wink: queued for the anonymous send');
      wk.querySelector(`[data-w="${n}"]`).click();
      ok(JSON.parse(localStorage.getItem('reefid-log0') || '[]').length === q0 + 1, 'wink: one answer, a second tap logs nothing');
      ok(n in JSON.parse(localStorage.getItem('reefid-sync-fish-wink') || '{}'), 'wink: kept as shown for the player');
      route();
      closeCards();
      quizPhoto();
      ok(!document.querySelector('#view .q.wink'), 'wink: not again in its window');
    }
    WINK.AT.splice(0, 2, ...W0);
    // A wink with Pierre's ★ Cover in play shows it on its card (the Thresher sharks).
    const wc = UNITS[SUBJ.id].winks().filter(n => GX(n).coverP);
    ok(
      wc.every(n => winkPhoto(GX(n)) === GX(n).coverP),
      `wink: his cover on the card (${wc})`
    );
    // The circles on the path: no offer card; circle 2 may open once every circle-1
    // family has been asked, circle 3 once the progress on circle 1 reaches its gate (treeC3); until then the opening never draws
    // them (mayOpen, openPick); every circle counts in the progress.
    const canOpen = () => slateGenera().filter(n => !introduced(n) && mayOpen(n)),
      picks = () => [...Array(40)].map(() => canOpen().length && openPick(canOpen())).filter(Boolean);
    ok(!bonusOfferDue(), 'no circle offer card');
    // A unit's bar set through the former moving average (s.pg), whatever rule its record is under: a unit answered above
    // took the domain-score bar (core.js DOM), which s.pg alone would not move.
    const pgAt = (n, x) => {
      const s = st(n);
      delete s.dp;
      delete s.ds;
      s.pg = x;
      stateBump(); // a record written here: the views made again (app.js stateBump), as the app's writers do
    };
    ok(
      TREEU.c1.some(n => !asked(n)),
      'some circle-1 families not asked yet'
    );
    ok(!TREEU.c2.some(mayOpen) && !TREEU.c3.some(mayOpen), 'circles 2 and 3 wait while a circle-1 family is not asked');
    ok(
      picks().every(n => TREEU.c1.includes(n)),
      'the opening draws circle 1 only'
    );
    TREEU.c1.forEach(n => (st(n).ok = st(n).ok || 1));
    stateBump();
    ok(TREEU.c2.every(mayOpen) && !TREEU.c3.some(mayOpen), 'circle 2 opens once every circle-1 family is asked, circle 3 still waits');
    // The global score, which the sheet ranks by (below the gate floor core.js SHEET_FLOOR), also before any reply.
    ok(headScore() && headPct() === headScore().pct, 'the global score');
    ok(!treeC3(), 'circle 1 under its circle-3 gate');
    const p2 = picks();
    ok(p2.length && p2.every(n => TREEU.c2.includes(n)), 'the opening draws circle 2 next');
    ok(!openOfferDue(), 'no circle-3 card under its gate');
    // Every family in play met and none may open now (quiz.js allMetDue, app.js fishNextOf): a card at the break at Next says so and what comes next, once per
    // reason; never while a family may still open or another card says what is next. Outside a visit's floor and the
    // prompt spacing (restored below).
    const cb0 = {...CB},
      pa0 = store.get(PROMPT.KEY, null),
      am = [],
      amAsk = L => (L.forEach(n => asked(n) || (am.push([n, P[n] && {...P[n]}]), (st(n).ok = 1))), stateBump()),
      amKey = k => subjDev(SUBJ.id, ALLMET.KEY + k);
    CB.r = 0;
    CB.f = 0;
    store.set(PROMPT.KEY, null);
    ok(!allMetDue(), 'all met: not while circle 2 may open');
    amAsk(TREEU.c2);
    const r3 = allMetDue();
    ok(
      r3 && r3.k === 'c3' && r3.lines.length === 2 && /beyond the IMR course.*about Open Water on average/.test(r3.lines[1]),
      'all met: circle 3 not reached says what it takes ' + JSON.stringify(r3)
    );
    {
      // Through the game itself (quiz.js answer): an answer, then Next brings the card; Got it goes on to the next
      // question. The answer's record put back after.
      const Pj = JSON.stringify(P),
        cb = () => ((CB.r = 0), (CB.f = 0));
      // The photo the draw serves here is the draw's choice: a juvenile, sex or colour phase, or a mimic would bring its
      // own card first at this break (quiz.js mimArm, phaseArm: the first card armed wins), as the app means. Those
      // cards are marked shown for this check (every phase kind, every mimicry pair of the units in play), then put back.
      const phK = ['juvenile', 'phase'].map(k => subjDev(SUBJ.id, PHASEC.KEY + k)),
        mimK = subjDev(SUBJ.id, MIMC.KEY),
        cards0 = [...phK, mimK].map(k => [k, store.get(k, null)]),
        pairs = {};
      slateGenera().forEach(n =>
        ((GX(n).views || {}).wide || []).forEach(p => {
          const m = mimOf(n, p);
          if (m) pairs[m.pair.id] = Date.now();
        })
      );
      phK.forEach(k => store.set(k, Date.now()));
      store.set(mimK, {...(store.get(mimK, null) || {}), ...pairs});
      closeCards();
      quizPhoto();
      closeCards();
      cb();
      // The achievements the walk above earned, given silently, their toasts gone: they would hold the card back.
      achCheck(true);
      document.querySelectorAll('.achpop').forEach(x => x.remove());
      achQ.length = 0;
      achBusy = false;
      const {t, fmt} = smokeAnswer();
      cb();
      const nx = document.getElementById('next');
      ok(
        nx && nx.onclick !== route,
        'all met: the answer arms Next ' +
          JSON.stringify([
            t,
            fmt,
            promptOk(),
            !!allMetDue(),
            [...document.querySelectorAll('#tour, .unlock, .achpop')].map(x => x.className + ':' + x.textContent.slice(0, 60)),
            typeof achBusy !== 'undefined' && achBusy,
            store.get(PROMPT.KEY, null),
            answersSoFar()
          ])
      );
      if (nx) nx.click();
      const d = document.querySelectorAll('.unlock.allmet');
      ok(
        d.length === 1 && document.querySelectorAll('.unlock').length === 1,
        'all met: Next brings the card, alone ' +
          JSON.stringify([t, [...document.querySelectorAll('.unlock')].map(x => x.className + ': ' + x.textContent.slice(0, 60))])
      );
      if (d[0]) {
        const g = d[0].querySelector('[data-b]');
        g.disabled = false;
        g.click();
      }
      ok(
        !document.querySelector('.unlock') && document.querySelector('#view .q:not(.done)') && localStorage.getItem(amKey('c3')),
        'all met: Got it goes on to the next question, marked seen'
      );
      localStorage.removeItem(amKey('c3'));
      cards0.forEach(([k, v]) => store.set(k, v));
      Object.keys(P).forEach(n => delete P[n]);
      faDrop(P);
      stateBump();
      Object.assign(P, JSON.parse(Pj));
      faDrop(P);
      stateBump();
      store.set(PROMPT.KEY, null);
      cb();
    }
    {
      closeCards();
      const nb = document.createElement('button');
      nb.onclick = route;
      ok(allMetArm(nb, 'quiz', false) && nb.onclick !== route, 'all met: the card takes the break at Next');
      ok(!allMetArm(nb, 'quiz-duel', false), 'all met: the photo quiz only');
      nb.onclick();
      const d = document.querySelectorAll('.unlock');
      ok(
        d.length === 1 &&
          d[0].classList.contains('allmet') &&
          /seen them all, for now/.test(d[0].textContent) &&
          d[0].textContent.includes(r3.lines[1]) &&
          d[0].querySelectorAll('[data-b]').length === 1,
        'all met: one card, its title, the next line, one button'
      );
      ok(!localStorage.getItem(amKey('c3')), 'all met: not marked before it is closed');
      if (d[0]) d[0].ulClose(); // left unseen (route): it comes back
      ok(allMetDue() && allMetDue().k === 'c3', 'all met: left unseen, it comes back');
      allMetShow(r3).querySelector('[data-b]').click(); // disabled for its first moments: no click
      ok(document.querySelector('.unlock.allmet'), 'all met: a reflex tap does not close it');
      closeCards();
      allMetShow(r3);
      document.querySelector('.unlock.allmet').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      ok(!document.querySelector('.unlock.allmet') && localStorage.getItem(amKey('c3')), 'all met: closed, marked seen');
      ok(!allMetDue() && !allMetArm(nb, 'quiz', false), 'all met: once per reason');
      closeCards();
    }
    TREEU.c1.forEach(n => pgAt(n, 0.7));
    // Circle 3 an option: at its gate (treeC3) a card asks instead of opening; "Not now" keeps it closed
    // and the card comes back once, OPEN_AGAIN answers later, then never; My progress opens it any time; open, its
    // families open one at a time. It counts in the % either way (below).
    // The threshold reads the global score's circle-1 Entries component (core.js treeScore by[1].entries: the path
    // follows the scores), from the one computation the headline comes from.
    ok(headScore().by[1].entries >= SUBJ.gate.c3.entries && treeC3(), 'the gate: the circle-1 Entries component');
    ok(treeC3() && !TREEU.c3.some(mayOpen), 'circle 3 waits for the choice at its gate');
    ok(openOfferDue() && openOfferDue().k === 'beyond' && !Q.beyond, 'the circle-3 card is due at its gate');
    ok(!allMetDue(), 'all met: never while the circle-3 card is due');
    // A player whose circle 3 already opened by itself (before the choice existed) keeps it, and gets no card.
    const im = introMap(),
      c3a = TREEU.c3[0];
    im[c3a] = [answersSoFar(), 0, Date.now(), 'c'];
    stateBump('rec'); // the intro map written here by hand: the units met (model.js introduced) are a view of it
    ok(TREEU.c3.every(mayOpen) && !openOfferDue(), 'circle 3 already open: kept on, no card');
    delete im[c3a];
    stateBump('rec');
    closeCards();
    openOfferShow();
    const c3card = document.querySelector('.unlock.intro');
    ok(
      c3card &&
        /beyond the IMR course/.test(c3card.textContent) &&
        c3card.querySelector('.ulbtns .next:first-child[data-notnow]') &&
        /Open them/.test((c3card.querySelector('[data-opens]') || {}).textContent || ''),
      'the circle-3 card: Not now on top, Open them under it'
    );
    if (c3card) c3card.querySelector('[data-notnow]').click();
    closeCards();
    ok(Q.beyond === false && Q.beyondN === 1 && !TREEU.c3.some(mayOpen), 'Not now keeps circle 3 closed');
    ok(Q.beyondA === tally(), 'Not now marked on the answer clock (model.js tally)');
    // The Scientific names offer due (a family at Advanced): it says what is next, the card waits for it. Answered, still
    // no card right after a first "Not now" on circle 3: its offer comes back.
    const sq = Q.sci;
    // The Common names row off (no gate hides the species level now): the species of a family at Advanced would be units
    // still to meet, and this scenario is about the families and the circles.
    const spq = [Q.sp, Q.spO];
    Q.sp = false;
    Q.spO = true;
    stateBump();
    ok(!bonusOfferDue() || !allMetDue(), 'all met: never while the Scientific names offer is due');
    Q.sci = false; // the offer answered
    ok(!allMetDue(), 'all met: no card after a first Not now on circle 3 ' + JSON.stringify(allMetDue()));
    ok(!picks().some(n => TREEU.c3.includes(n)), 'the opening never draws circle 3 after Not now');
    ok(!openOfferDue(), 'not asked again at once');
    Q.beyondA = tally() - OPEN_AGAIN;
    stateBump();
    ok(openOfferDue() && openOfferDue().k === 'beyond', 'asked once more OPEN_AGAIN answers later');
    openNo('beyond');
    Q.beyondA = tally() - 10 * OPEN_AGAIN;
    stateBump();
    ok(Q.beyondN === 2 && !openOfferDue(), 'then never');
    {
      // Its offer will not come back: the card points to My progress.
      const rb = allMetDue();
      ok(
        rb &&
          rb.k === 'beyond' &&
          rb.lines.length === 2 &&
          /The \d+ families beyond the IMR course wait for you: open them in My progress, any time/.test(rb.lines[1]),
        'all met: circle 3 declined for good points to My progress ' + JSON.stringify(rb)
      );
    }
    sq === undefined ? delete Q.sci : (Q.sci = sq);
    stateBump();
    // My progress: the button opens it, as "Open them".
    quizBoard();
    const ob = document.querySelector('#view [data-opens="beyond"]');
    ok(
      ob && new RegExp(`\\(${TREEU.c3.filter(n => !introduced(n)).length} families\\)`).test(ob.textContent),
      'My progress: Open the families beyond IMR (N families)'
    );
    if (ob) ob.click();
    ok(Q.beyond === true && TREEU.c3.every(mayOpen), 'My progress opens circle 3');
    ok(!document.querySelector('#view [data-opens]'), 'the button goes once open');
    ok(
      picks().some(n => TREEU.c3.includes(n)),
      'the opening draws circle 3 then'
    );
    ok(!openOfferDue() && (!bonusOfferDue() || bonusOfferDue().k === 'sci'), 'no circle card once open');
    ok(!allMetDue(), 'all met: not while circle 3 may open');
    amAsk(TREEU.c3);
    {
      const sq = Q.sci,
        sci = SETS().find(S => S.k === 'sci');
      Q.sci = false; // the Scientific names offer answered "Not now"
      const ra = allMetDue();
      ok(
        ra &&
          ra.k === 'all' &&
          ra.lines.includes((sci.due() ? fishNextOf({sciDue: true}) : fishNextOf({})).lines[1]) &&
          !ra.lines.some(l => /beyond/.test(l)),
        'all met: every family met, the next step ' + JSON.stringify(ra)
      );
      sq === undefined ? delete Q.sci : (Q.sci = sq);
      stateBump();
    }
    spq[0] === undefined ? delete Q.sp : (Q.sp = spq[0]);
    spq[1] === undefined ? delete Q.spO : (Q.spO = spq[1]);
    stateBump();
    // Back as it was: the answers, the floor, the prompt spacing, the cards seen.
    am.forEach(([n, s]) => (s ? (P[n] = s) : delete P[n]));
    faDrop(P);
    stateBump();
    Object.assign(CB, cb0);
    store.set(PROMPT.KEY, pa0);
    ['c3', 'beyond', 'all'].forEach(k => localStorage.removeItem(amKey(k)));
    route();
    // Every circle in the progress: a circle-3 family learned moves the %, over all the families.
    const c3n = TREEU.c3[0],
      pct = progPct(),
      hp = headScore().raw;
    pgAt(c3n, 0.9);
    ok(progPct() > pct && progPct() === progPct(slateGenera()), 'circle 3 counts in the families mean');
    ok(headScore().raw > hp && headScore().by[3].entries > 0, 'circle 3 counts in the global score');
    delete P[c3n];
    faDrop(P);
    stateBump();
    // "I'm at IMR" (the fish welcome answer imr): the IMR-tagged families first within circle 1: the
    // Soapfishes (taught by IMR with the Groupers, no IMR name of their own) wait for them.
    const sk = startKey('fish'),
      s0 = localStorage.getItem(sk),
      soap = TREEU.c1.filter(n => !GX(n).imrName),
      pool1 = [...soap, ...TREEU.c1.filter(n => GX(n).imrName && !GX(n).first).slice(0, 3)];
    ok(soap.length === 1, 'one circle-1 family without an IMR name: ' + soap);
    store.set(sk, {c: 'imr', t: Date.now(), at: 0, via: 'card', h: []});
    ok(
      [...Array(40)].every(() => GX(openPick(pool1)).imrName),
      "I'm at IMR: the IMR-tagged families first"
    );
    // No level-change card for anyone any more: a record of the former question that holds a verdict shows nothing.
    store.set(sk, {c: 'imr', t: Date.now(), at: 0, via: 'card', h: [], w: [], v: 'hi'});
    ok(
      startOf() && startOf().v === 'hi' && typeof startDue === 'undefined' && !document.querySelector('.unlock.startfb'),
      'fish: no level-change card'
    );
    // put back as the app writes (app.js storeWrote told)
    if (s0 === null) store.drop(sk);
    else store.raw(sk, s0);
    // The scientific genera (app.js treeGenera, docs/FISH_PATH.md "Levels", branch B): one unit per genus of the
    // species of each family in play, in every circle, never two families; offered once a family is
    // at Advanced, a family's genera in play only from its Advanced; their questions and typed answers among genera only,
    // a family's among families; never a duel pair. Every circle's (no gate left).
    const sci = SETS().find(S => S.k === 'sci'),
      G = TREEU.sci,
      slate = [...TREEU.c1, ...TREEU.c2, ...TREEU.c3];
    // The Common names row off until the species level below (no gate hides it now): a family at Advanced would bring its
    // species by common name into the pool, and these checks are about the genera.
    Q.sp = false;
    Q.spO = true;
    stateBump();
    ok(G.length > 200 && G.every(n => GX(n).rank === 'genus' && slate.includes(GX(n).parent)), 'sci: genera of the families in play');
    ok(
      [1, 2, 3].every(c => G.some(n => GX(n).circle === c && GX(GX(n).parent).circle === c)),
      'sci: every circle, its family’s'
    );
    ok(
      G.every(n => GX(n).species.every(id => GX(GX(n).parent).views && TREEU.gen[GX(n).parent])) &&
        new Set(G.map(n => GX(n).name)).size === G.length,
      'sci: a genus in one family only'
    );
    ok(sci.all().length === G.length && !!setOf('fish:genus:Aeoliscus'), 'sci: every circle’s genera, no gate left');
    ok((typeMatch('Aeoliscus', 'genus') || {}).g === 'fish:genus:Aeoliscus', 'sci: typed');
    ok(
      G.every(n => isBonus(n) && setOf(n) === sci),
      'sci: every genus in its set, opened or not'
    );
    TREEU.c1.forEach(n => pgAt(n, 0.2));
    ok(!sci.units().length, 'sci: no genus in play before a family is at Advanced');
    // The boundary: at Open Water nothing, at Advanced the family's
    // genera and the offer.
    pgAt('fish:family:Butterflyfishes', 0.6);
    ok(
      genScore('fish:family:Butterflyfishes') >= LV_AT[0] && genScore('fish:family:Butterflyfishes') < LV_AT[1],
      'sci: the family at Open Water'
    );
    ok(!sci.units().length && !(bonusOfferDue() && bonusOfferDue().k === 'sci'), 'sci: nothing at Open Water');
    ok(!pool().some(n => GX(n).rank), 'sci: no genus in play for a player not at IMR');
    // "I'm at IMR": the IMR genera of a family at Open Water come without the offer, Heniochus here; never another genus
    // of the family, whose photos stay the family's question.
    {
      const sk = startKey('fish'),
        s0 = localStorage.getItem(sk);
      store.set(sk, {c: 'imr', t: Date.now(), at: 0, via: 'card', h: []});
      const gp = pool().filter(n => GX(n).rank);
      ok(gp.length === 1 && gp[0] === 'fish:genus:Heniochus' && Q.sci === undefined, "sci: I'm at IMR, Heniochus without the offer: " + gp);
      ok(!bonusOfferDue(), 'sci: no offer for it');
      // The What I learn card: "I'm at IMR" means both, so its Scientific names row is on with no switch tapped; off there,
      // the IMR course's genera stay (a declared exception: the course teaches them), the species by their scientific names
      // that hang from them stop with the row.
      const sr = learnRows().find(r => r.k === 'sci');
      ok(sr && rowState(sr) === 'part', "sci: I'm at IMR, the card's Scientific names row: the IMR genera alone");
      // After a "Not now", a tap on the card's On turns every family's genera on (the offer never comes back).
      Q.sci = false;
      stateBump();
      quizBoard();
      const on = document.querySelector('#view #wil [data-wil="sci"][data-on="1"]');
      ok(on && on.getAttribute('aria-pressed') === 'false', "sci: I'm at IMR after Not now, On not pressed");
      if (on) on.click();
      ok(Q.sci === true && !Q.sciH && rowState(sr) === 'on', "sci: I'm at IMR, On from the card: the set on, no sciH");
      ['', 'T', 'V', 'H', 'O'].forEach(x => delete Q['sci' + x]);
      stateBump();
      route();
      learnSet('sci', false);
      ok(
        !rowOn(sr) && pool().includes('fish:genus:Heniochus') && !sciUp().has('fish:genus:Heniochus'),
        "sci: I'm at IMR, off on the card: Heniochus still met at Open Water, no species by scientific name from it"
      );
      ok(
        pool()
          .filter(n => GX(n).rank)
          .join() === 'fish:genus:Heniochus',
        "sci: I'm at IMR, off on the card: the course's genera only, no other genus"
      );
      learnSet('sci', true);
      ok(
        rowOn(sr) && pool().includes('fish:genus:Heniochus') && sciUp().has('fish:genus:Heniochus'),
        "sci: I'm at IMR, back on: Heniochus's species back"
      );
      ['', 'T', 'V', 'H', 'O'].forEach(x => delete Q['sci' + x]);
      stateBump();
      // EventMeasure is named to an IMR player only: the others read what the names are.
      ok(/EventMeasure/.test(sci.body), 'sci: the offer names EventMeasure for an IMR player');
      pgAt('fish:family:Surgeonfishes', 0.6);
      ok(
        pool().includes('fish:genus:Naso') && !pool().some(n => /^fish:genus:(Acanthurus|Ctenochaetus|Zebrasoma)$/.test(n)),
        'sci: Naso only of the surgeonfishes'
      );
      ok(
        distractors('fish:family:Surgeonfishes', pool(), 3).every(n => !GX(n).rank),
        'sci: a family question still among families'
      );
      pgAt('fish:family:Surgeonfishes', 0.2);
      // put back as the app writes (app.js storeWrote told)
      if (s0 === null) store.drop(sk);
      else store.raw(sk, s0);
    }
    pgAt('fish:family:Butterflyfishes', 0.72);
    ok(genScore('fish:family:Butterflyfishes') >= LV_AT[1], 'sci: the family at Advanced');
    ok(
      sci.units().length && sci.units().every(n => GX(n).parent === 'fish:family:Butterflyfishes'),
      'sci: the genera of the family at Advanced only'
    );
    ok(bonusOfferDue() && bonusOfferDue().k === 'sci', 'sci: offered once a family is at Advanced');
    ok(
      !/EventMeasure/.test(sci.body) && /Latin names scientists/.test(sci.body),
      'sci: the offer for a player not at IMR says what the names are, without EventMeasure'
    );
    const pc = progPct();
    bonusSet(true, 'sci');
    ok(
      pool().some(n => GX(n).rank) && pool().every(n => !GX(n).rank || GX(n).parent === 'fish:family:Butterflyfishes'),
      'sci: on, the genera in play'
    );
    ok(progPct() === pc, 'sci: never counted in the families mean');
    // Families met first: on, a genus card waits while a family in play is not met (model.js openPick, app.js setLater);
    // on by hand before it was due (Q.sciH), it does not.
    {
      const gx = pool().find(n => GX(n).rank && !sci.auto().includes(n));
      ok(
        gx && setLater(gx) && [...Array(40)].every(() => openPick(['fish:family:Spadefishes', gx]) === 'fish:family:Spadefishes'),
        'sci: no genus card while a family is not met: ' + gx
      );
      Q.sciH = true;
      stateBump();
      ok(!setLater(gx), 'sci: on by hand early, nothing waits');
      delete Q.sciH;
      stateBump();
    }
    // The global score (core.js treeScore) counts a genus: half its bar as its species' scientific credit.
    const hs = headScore(),
      gb = G.find(n => GX(n).parent === 'fish:family:Butterflyfishes'),
      gs0 = P[gb];
    pgAt(gb, 0.9);
    ok(headScore().raw > hs.raw && headScore().genera > 0 && headScore().S > 0, 'sci: a genus moves the global score');
    if (gs0) P[gb] = gs0;
    else delete P[gb];
    faDrop(P);
    stateBump();
    ok(headPct() === headScore().pct, 'the headline % is the global score');
    const g0 = pool().find(n => GX(n).rank),
      e0 = 'fish:family:Butterflyfishes';
    ok(
      distractors(g0, pool(), 3).every(n => GX(n).rank === 'genus'),
      'sci: a genus question offers genera only'
    );
    ok(
      distractors(e0, pool(), 3).every(n => !GX(n).rank),
      'sci: an entry question offers entries only'
    );
    ok(!UNITS.fish.pairs().some(pr => pr.some(n => GX(n).rank)), 'sci: no duel pair of genera');
    ok(
      typeMatch('Chromis').g === 'fish:family:Damselfishes' && typeMatch('Chromis', 'genus').g === 'fish:genus:Chromis',
      'sci: typed Chromis by rank'
    );
    // A genus's WoRMS-accepted name is accepted when typed (Pseudanthias tuka is now Mirolabrichthys).
    ok(
      typeMatch('Mirolabrichthys', 'genus') && typeMatch('Mirolabrichthys', 'genus').g === 'fish:genus:Pseudanthias',
      'sci: typed accepted genus'
    );
    // A common name (IMR's Anemonefish) never answers a genus question (docs/FISH_PATH.md).
    ok((typeMatch('Anemonefish', 'genus') || {}).g !== 'fish:genus:Amphiprion', 'sci: IMR common name not a genus answer');
    // A family with a single genus at Advanced still gets 3 wrong genus names (any genus may be a wrong choice, as in the
    // quiz); a genus card's photo is its easiest, most reference-like one, whoever took it (no source tier, rule P1), and
    // a never-seen photo of Pierre's gets no draw bonus.
    pgAt('fish:family:Butterflyfishes', 0.2);
    pgAt('fish:family:Spadefishes', 0.72);
    const pl = pool().filter(n => GX(n).rank);
    ok(pl.length === 1 && GX(pl[0]).parent === 'fish:family:Spadefishes', 'sci: the Spadefishes alone, one genus in play: ' + pl);
    ok(distractors(pl[0], pool(), 0).length === 3, 'sci: still 3 wrong genus names');
    ok(
      G.every(n => {
        const w = GX(n).views.wide;
        // with no pick of his, a photo of its species most seen around the instance's centre (app.js seenCover), then that
        // species' first reference-level photo when it has any (core.js refFirst), else its easiest; an open licence
        // breaking ties among equals (core.js easyCover), so the cover may be another of the order's equal leaders; never
        // a juvenile while it has another photo (app.js juvP)
        if (!w.length || GX(n).coverP) return true;
        // nor a watermarked photo while it has an adult one without (app.js wmP)
        const A0 = w.filter(p => !juvP(p)),
          A1 = A0.filter(p => !wmP(p)),
          A = A1.length ? A1 : A0,
          c = w.find(p => p.f === GX(n).cover);
        if (!A.length) return !!c;
        if (A1.length && wmP(c)) return false;
        // (among the species with a reference photo; his ★ cover of that species when he has one)
        const k = p => treeSeen(p.sp)[0] * 1e6 + treeSeen(p.sp)[1],
          R = A.filter(refLevel),
          S = R.length ? R : A,
          pk = c && treeSpPick(c.sp),
          W = S.filter(p => c && p.sp === c.sp),
          top = W.filter(p => refFirst(p) === refFirst(W[0]));
        return (
          !!c &&
          c.f === seenCover(w, treeSeen, undefined, treeSpPick).f &&
          k(c) === Math.max(...S.map(k)) &&
          (pk && A.some(p => p.f === pk.f)
            ? c.f === pk.f
            : refFirst(c) === refFirst(W[0]) && top.every(p => photoDiff(n, p) >= photoDiff(n, c)))
        );
      }),
      "sci: a genus card's photo is its most seen species' (with a reference photo) his ★ pick or easiest"
    );
    ok(typeof isCore === 'undefined' && !SUBJECTS.some(s => 'tiers' in s), "no subject's photo gets a draw bonus for its source (rule P1)");
    // The back card: once, to a player who turned them on before the change (no sciV); "Close them
    // for now" turns them off, and either answer is never asked again.
    ok(!bonusBackDue(), 'sci: no back card for a choice made now');
    delete Q.sciV;
    stateBump();
    ok(bonusBackDue() && bonusBackDue().k === 'sci', 'sci: the back card for a choice made before');
    closeCards();
    // Over a question on a genus about to close: the question is replaced once they are closed.
    const gq = pool().find(n => GX(n).rank && photoSet(n).shown.length);
    if (gq) {
      dropPlans();
      SHOWNQ = null;
      question('quiz', gq, distractors(gq, pool(), 3), '', photoSet(gq));
      SHOWNQ = ['quiz', gq];
    }
    bonusBackShow();
    const bk = document.querySelector('.unlock [data-sciback]');
    ok(bk && /Close them for now/.test(bk.textContent), 'sci: the back card, Close them for now');
    if (bk) bk.click();
    closeCards();
    ok(Q.sci === false && Q.sciV === 1 && !bonusBackDue(), 'sci: closed, never asked again');
    // route() leaves the question unanswered (QOPEN false), then draws the next among the units in play
    ok(!gq || (!pool().includes(gq) && (!QOPEN || (SHOWNQ && SHOWNQ[1] !== gq))), 'sci: the genus question on screen replaced once closed');
    ok(!pool().some(n => GX(n).rank), 'sci: Off, out of the draw: ' + pool().filter(n => GX(n).rank));
    // Never locked by the offer: the What I learn card on My progress turns them on while off (Q400 D, Q404 A), never by
    // hand early (Q401 A: no sciH); ⚙ has no row for them.
    quizBoard();
    const wr = () => document.querySelector('#view #wil [data-wil="sci"][data-on="1"]');
    ok(
      wr() && wr().getAttribute('aria-pressed') === 'false' && !document.querySelector('[data-optin="sci"]'),
      'sci: the What I learn card shows Scientific names off, and no ⚙ row'
    );
    if (wr()) wr().click();
    ok(Q.sci === true && !Q.sciO && !Q.sciH && wr() && wr().getAttribute('aria-pressed') === 'true', 'sci: on from the card, no sciH');
    ok(document.getElementById('wil') && document.getElementById('wil').open, 'sci: the card stays open as the board redraws');
    learnSet('sci', false);
    ok(Q.sci === false && Q.sciO === true && !pool().some(n => GX(n).rank), 'sci: off from the card, out of the draw');
    delete Q.sciO;
    stateBump();
    bonusSet(false, 'sci');
    delete Q.sp;
    delete Q.spO;
    stateBump();
    route();
    // The species level, step 1 (docs/reviews/2026-11-14-species-step1.md):
    // no gate left; a family at Advanced (the Spadefishes, above) brings its species one at a
    // time, the first in its order, labelled by the player's first common name, the scientific name under each choice.
    {
      const spS = SETS().find(S => S.k === 'sp'),
        own = TREEU.spl.filter(n => GX(n).parent === 'fish:family:Spadefishes' && photoAny(n));
      ok(UNITS.fish.tree() === TREEU.treeSci, 'species: the tree with the species units');
      const L = spS.auto(),
        t = own[0];
      ok(
        t && L.join() === own.slice(0, 4).join() && pool().includes(t),
        'species: the family at Advanced brings its first four species while the level opens its group: ' + L
      );
      // A level opens in a group (rule L4; model.js openFresh, openGroup): none met yet, the four ready to open together;
      // the path's group is them, shown as first cards with the level's note and no Open all; taken back after.
      {
        const fresh = openFresh(
            pool().filter(n => !introduced(n) && mayOpen(n)),
            pool()
          ),
          G = openGroup(t, fresh, pool());
        ok(lvlNeed(kindRank(t), pool()) === 4 && G.length === 4 && G.every(n => L.includes(n)), 'species: a group of four: ' + G);
        introShow(G, true);
        const card = document.querySelector('.unlock.intro');
        ok(
          !!card && /The next questions are about these 4\./.test(card.textContent) && !card.querySelector('[data-all]'),
          'species: the group shows as first cards, its note, no Open all'
        );
        closeCards();
        const m = introMap();
        G.forEach(n => delete m[n]);
        store.set(INTRO.KEY, m);
        ok(!G.some(introduced), 'species: the group taken back for the checks below');
      }
      // The What I learn card's Common names row (Q404 A): on with no switch tapped;
      // off, the species stop being asked (their bars kept, Q402 A); on again, back.
      const cr = () => learnRows().find(r => r.k === 'sp');
      ok(cr() && rowOn(cr()), 'species: the card shows Common names, on');
      learnSet('sp', false);
      ok(!rowOn(cr()) && !pool().some(n => rankOf(n) === 'species'), 'species: Common names off on the card, none asked');
      learnSet('sp', true);
      ok(rowOn(cr()) && pool().includes(t), 'species: Common names back on, its species back');
      ['', 'T', 'O'].forEach(x => delete Q['sp' + x]);
      stateBump();
      const ch = distractors(t, pool(), 3);
      ok(ch.length === 3 && ch.every(n => rankOf(n) === 'species'), 'species: its wrong choices are species: ' + ch);
      ok(new Set([t, ...ch].map(choiceKey)).size === 4, 'species: four labels');
      // its first-meeting card: the milestone line on the first species met (introCard records nothing)
      const c = introCard(t);
      ok(/first species name/.test(c.body) && c.title === esc(GX(t).name), 'species: its card names it and marks the milestone');
      // the question on screen
      dropPlans();
      SHOWNQ = null;
      question('quiz', t, [t, ...ch], 'Which species?', photoSet(t));
      // answer.js: reads the rendered buttons' labels, answers nothing
      const bs = [...document.querySelectorAll('#view .ans button')];
      ok(
        bs.length === 4 && bs.every(b => b.classList.contains('plain') && b.querySelector('.csn small')),
        'species: four choices, each with its scientific name under it'
      );
      ok(
        bs.some(b => b.dataset.c === t && b.querySelector('.csn small').textContent === GX(t).sci),
        'species: the right one with its own'
      );
      // typed: every listed name is its unit's (a shared one too); a family question reads it as the family
      ok(
        GX(t).also.every(x => {
          const m = typeMatch(x, kindRank(t)); // its class: a species by its common name (app.js kindRank)
          return m && (m.g === t || (m.shared || []).includes(t));
        }),
        'species: every listed name typed is right'
      );
      ok(!typeMatch(GX(t).name) || typeMatch(GX(t).name).g !== t, 'species: a family question never reads it as a species');
      // its sheet: the species' own (core.js treeSheets go)
      ok(treeSheets(TREEF).go(t) === 's:' + GX(t).sci, 'species: its unit opens its species sheet');
      dropPlans();
      route();
    }
    // The species by their scientific names (the species step 2 plan, #1273): no gate left; a
    // scientific genus in play at Advanced brings its first species through pool(), its card marks the milestone, its
    // wrong choices are scientific names, a choice answered logs |sc or |so at the rank species, its genus alone typed is a
    // smaller fault (Q394: the scoring record's z), its unit opens its species' sheet.
    {
      // the scientific names on and the Spadefishes at Advanced: their genera in play
      const q0 = Q.sci;
      Q.sci = true;
      stateBump();
      pgAt('fish:family:Spadefishes', 0.9);
      const S2 = SETS().find(S => S.k === 'ssp'),
        g = pool().find(n => rankOf(n) === 'genus' && TREEU.ssl.some(u => GX(u).parent === n && photoAny(u))),
        logged = () => (SYNC ? SYNC.log : store.get(LOG0, [])).slice(-1)[0] || {};
      ok(!!g, 'sci species: a scientific genus in play');
      if (g) {
        pgAt(g, 0.9);
        const L = S2.auto(),
          t = L[0];
        ok(
          UNITS.fish.tree() === TREEU.treeSci && L.length >= 1 && L.length <= 4 && L.every(n => GX(n).parent === g) && pool().includes(t),
          'sci species: its genus at Advanced brings its first species, four while the level opens its group: ' + L
        );
        ok(/unlocked scientific names/.test(introCard(t).body), 'sci species: its card marks the milestone');
        const ch = distractors(t, pool(), 3);
        ok(ch.length === 3 && ch.every(n => kindOf(n) === 'sci'), 'sci species: its wrong choices are scientific names: ' + ch);
        dropPlans();
        SHOWNQ = null;
        question('quiz', t, [t, ...ch], 'Which species?', photoSet(t));
        if (window.smokeTiles) smokeTiles(); // its photo counted in (quiz.js qGate)
        const b = document.querySelector(`#view .ans button[data-c="${t}"]`); // answer.js: the question drawn just above, its right choice
        if (b) b.click();
        const a1 = logged();
        ok(
          a1.g === t && a1.rk === 'species' && /\|s[co](\||$)/.test(a1.m || ''),
          'sci species: a choice answered: ' + JSON.stringify({g: a1.g, rk: a1.rk, m: a1.m})
        );
        dropPlans();
        SHOWNQ = null;
        question('quiz', t, [], 'Which species? Type it', {...photoSet(t), typed: true});
        if (window.smokeTiles) smokeTiles(); // its photo counted in (quiz.js qGate)
        const f = document.querySelector('#view .tyform'); // answer.js: the typed question drawn just above, a set text
        if (f) {
          f.querySelector('input').value = GX(g).name;
          f.requestSubmit();
        }
        const a2 = logged();
        ok(
          a2.g === t && !a2.ok && a2.ty === GX(g).name && (a2.sc || {}).z === 'g',
          'sci species: its genus alone typed, a smaller fault: ' + JSON.stringify({g: a2.g, ok: a2.ok, ty: a2.ty, z: (a2.sc || {}).z})
        );
        ok(treeSheets(TREEF).go(t) === 's:' + GX(t).name, 'sci species: its unit opens its species sheet');
      }
      Q.sci = q0;
      stateBump();
      dropPlans();
      route();
    }
    // Report a problem after a fish answer: the fish names, in the fish words (never the teaching ids, "t01", nor genera
    // and corals).
    closeCards();
    quizPhoto();
    smokeAnswer(false);
    const rb = document.querySelector('#view [data-rep]');
    ok(rb, 'report: a Report button after the answer');
    if (rb) {
      rb.click();
      const dl = document.querySelector('#repdlg');
      const opts = [...dl.querySelectorAll('#repgen option')].map(o => o.value);
      ok(
        opts.length >= 27 && opts.includes('Damselfishes') && opts.includes('Frogfishes'),
        'report: the fish names offered ' + opts.slice(0, 3)
      );
      ok(!opts.some(o => /^t\d+$/.test(o)), 'report: no teaching id offered ' + opts.filter(o => /^t\d+$/.test(o)).slice(0, 3));
      const txt = dl.textContent;
      ok(/Right family, if you know/.test(txt) && /Several fish species/.test(txt), 'report: the fish words');
      ok(!/genus|coral/i.test(txt), 'report: no coral words: ' + txt.replace(/\s+/g, ' ').slice(0, 160));
      ok(!/\bt\d\d\b/.test(dl.querySelector('input[name="fix"]').placeholder), 'report: no teaching id as the example');
      dl.close();
    }
    return fails;
  });
  // Back to corals: the coral slate and its progress.
  const back = await p.evaluate(async () => {
    await setSubject('coral');
    // (the corals' progress is keyed by their units, coral:genus:Acropora since REE-256 step 6c; the seed above moved at start)
    const ac = unitIn(
      SUBJECTS.find(S => S.flat),
      'Acropora'
    );
    return {subj: SUBJ.id, slate: slateGenera().length, ac: (P[ac] || {}).ok, fish: localStorage.getItem('reefid-sync-subject')};
  });
  if (back.subj !== 'coral' || back.slate < 39 || back.ac !== 3 || back.fish !== '"coral"')
    out.push('switch back to corals: ' + JSON.stringify(back));
  await ctx.close();
  return out;
}

async function uiAndAccess(b, base, errs) {
  // The screens the admin sees in the fish beta, at 390 and 1280 px (light theme): the subject switch in its two places,
  // one state (docs/DESIGN.md "Subject switch"): a Corals | Fish row at the top of Home and a switch
  // next to the logo in the header, on every page but Home, the chip and its menu with three subjects; the header keeps its size and Home
  // still fits one screen; no Tools tile and no emoji on the links to Tools any more (the chip is the way back). Then a
  // fish question (4 upright names); the enlarged photo before the answer credits its author by name only (blindCredit:
  // no taxon, no link); after the answer the full credit with its iNaturalist link; My progress; a wink once; back to the
  // corals through the header chip; nothing wider than the screen on any of them.
  // The photos are answered by a stand-in (every outside host: R2, iNaturalist, Corals of the World), as in the flag
  // check (mainScenarios). With them cut off, every question's photo failed for good about 5 s after it was drawn
  // (app.js: two retries, then its 480 px file), and the question closed its answers (qnone, "Another question"), as
  // the app means for a question with no photo; a wait for its answers that came later timed out (REE-238).
  const stand = fs.readFileSync(require('./photostub.js')(ROOT).stand['-s']);
  const ui = [];
  for (const width of [390, 1280]) {
    const c2 = await b.newContext({viewport: {width, height: width < 600 ? 844 : 800}, serviceWorkers: 'block'});
    await c2.route(
      u => !u.href.startsWith(base),
      r => (r.request().resourceType() === 'image' ? r.fulfill({contentType: 'image/webp', body: stand}) : r.abort())
    );
    await c2.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-ui')) {
          sessionStorage.setItem('fish-ui', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
        }
      } catch (e) {}
    });
    const q = await c2.newPage();
    q.on('pageerror', e => errs.push(`${width}px: ${e.message}`));
    const wide = async what => {
      const w = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (w > 0) ui.push(`${width}px ${what}: ${w}px wider than the screen`);
    };
    // The two switches and the header: which subject each one shows, the header switch's place (next to the logo, inside
    // the header's one line, clear of the controls), the header's height with and without it (rule U3), Home's height.
    // Two subjects: the header holds a one-click switch, a button a subject, not the chip's menu. On
    // Home the header's switch steps aside (it would double Home's row), keeping its room: shown says
    // whether it can be seen and reached (a click at its middle lands on it); at, where the header's items are.
    const look = () =>
      q.evaluate(() => {
        const row = document.querySelector('#view .hsubj'),
          chip = document.querySelector('#subjc .subjsw'),
          hdr = document.querySelector('header'),
          box = e => e && e.getBoundingClientRect(),
          home = box(document.querySelector('.brand .home')),
          cb = box(chip),
          tools = [...document.querySelectorAll('.hdr-tools > :not([hidden]):not(.setpop)')].filter(e => e.offsetParent).map(box),
          h1 = hdr.offsetHeight,
          wrap = document.getElementById('subjc');
        if (wrap) wrap.hidden = true;
        const h0 = hdr.offsetHeight;
        if (wrap) wrap.hidden = false;
        return {
          subj: SUBJ.id,
          row: row
            ? [...row.querySelectorAll('[data-subj]')]
                .map(x => x.dataset.subj + (x.getAttribute('aria-pressed') === 'true' ? '*' : ''))
                .join()
            : '',
          rowFull: row
            ? Math.abs(row.getBoundingClientRect().width - document.querySelector('#view .hdoors').getBoundingClientRect().width) < 2
            : false,
          rowFirst: row ? row.getBoundingClientRect().bottom <= document.querySelector('#view .hdoors').getBoundingClientRect().top : false,
          chip:
            chip && chip.offsetParent && !document.getElementById('subjb')
              ? [...chip.querySelectorAll('[data-subj]')]
                  .map(x => x.dataset.subj + (x.getAttribute('aria-pressed') === 'true' ? '*' : ''))
                  .join()
              : '',
          // Each side a button of its own, its name its label (phones: the icon only, the name visually hidden).
          named: !!chip && [...chip.querySelectorAll('button[data-subj]')].every(x => x.textContent.trim()),
          nextToLogo: !!(cb && home && cb.left >= home.right - 1 && cb.left - home.right < 24),
          clear: !!cb && tools.every(t => cb.right <= t.left || cb.left >= t.right),
          inLine: !!cb && cb.top >= hdr.getBoundingClientRect().top && cb.bottom <= hdr.getBoundingClientRect().top + h0,
          hdr: [h0, h1],
          shown:
            !!cb &&
            getComputedStyle(chip).visibility === 'visible' &&
            chip.contains(document.elementFromPoint((cb.left + cb.right) / 2, (cb.top + cb.bottom) / 2)),
          at: JSON.stringify([home, ...tools].map(r => [r.left, r.top, r.width, r.height].map(Math.round))),
          fits: document.documentElement.scrollHeight <= innerHeight + 1
        };
      });
    // Home, corals on: the row (Corals pressed), the header switch hidden there (its state still followed), Home one
    // screen, the header's size unchanged.
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    const h0 = await look();
    if (h0.subj !== 'coral' || !/coral\*/.test(h0.row) || !/fish(?!\*)/.test(h0.row) || !h0.rowFull || !h0.rowFirst)
      ui.push(`${width}px Home, Corals on: no Corals | Fish row at the top ${JSON.stringify(h0)}`);
    if (h0.chip !== 'coral*,fish' || h0.shown || h0.hdr[0] !== h0.hdr[1])
      ui.push(`${width}px header switch on Home, Corals on (hidden, its room kept): ${JSON.stringify(h0)}`);
    if (!h0.fits) ui.push(`${width}px Home with the subject row: more than one screen ${JSON.stringify(h0)}`);
    // Learn: the header switch shows there, in its place (next to the logo, one line, clear of the controls), and the
    // header and its items do not move between Home and Learn.
    await q.evaluate(() => (location.hash = '#coral/learn/genera'));
    await q.waitForFunction(() => window.ROUTED === 'units' && document.querySelector('#view .gdiv'), null, {timeout: 15000});
    const l0 = await look();
    if (l0.chip !== 'coral*,fish' || !l0.shown || !l0.named || !l0.nextToLogo || !l0.clear || !l0.inLine || l0.hdr[0] !== l0.hdr[1])
      ui.push(`${width}px header switch on Learn, Corals on: ${JSON.stringify(l0)}`);
    if (l0.hdr[1] !== h0.hdr[1] || l0.at !== h0.at)
      ui.push(`${width}px the header moves between Home and Learn: Home ${JSON.stringify(h0.at)} ${h0.hdr}, Learn ${l0.at} ${l0.hdr}`);
    await q.evaluate(() => document.querySelector('.brand .home').click()); // Home without a reload
    await q.waitForFunction(() => (window.ROUTED || 'home') === 'home' && document.querySelector('#view .home-page'), null, {
      timeout: 15000
    });
    await wide('Home');
    // Fish chosen on Home: saved, everything follows (the row, the chip, the Learn door's photos are fish).
    if (!(await q.$('#view .hsubj [data-subj="fish"]'))) {
      await c2.close();
      continue;
    }
    await q.click('#view .hsubj [data-subj="fish"]');
    await q.waitForFunction(
      () => SUBJ.id === 'fish' && typeof TREEU === 'object' && TREEU && document.querySelector('#view .hsubj'),
      null,
      {
        timeout: 30000
      }
    );
    const h1 = await look();
    const saved = await q.evaluate(() => localStorage.getItem('reefid-sync-subject'));
    if (saved !== '"fish"' || !/fish\*/.test(h1.row) || h1.chip !== 'coral,fish*' || h1.shown || h1.hdr[0] !== h1.hdr[1] || !h1.fits)
      ui.push(`${width}px Fish chosen on Home: ${JSON.stringify({...h1, saved})}`);
    // From the keyboard on Home: Tab never stops on the hidden header switch; Enter on the row's Corals switches, and the
    // focus stays on Home's row, on the side chosen, once Home is drawn again.
    await q.focus('.brand .home');
    await q.keyboard.press('Tab');
    const t1 = await q.evaluate(() => ({inHdr: !!document.activeElement.closest('#subjc'), tag: document.activeElement.tagName}));
    await q.focus('#view .hsubj [data-subj="coral"]');
    await q.keyboard.press('Enter');
    await q.waitForFunction(() => SUBJ.id === 'coral' && document.querySelector('#view .hsubj'), null, {timeout: 30000}).catch(() => {});
    await q.waitForTimeout(100);
    const k1 = await q.evaluate(() => ({
      row: !!document.activeElement.closest('#view .hsubj'),
      subj: document.activeElement.dataset.subj,
      pressed: document.activeElement.getAttribute('aria-pressed')
    }));
    if (t1.inHdr || !k1.row || k1.subj !== 'coral' || k1.pressed !== 'true')
      ui.push(`${width}px Home's row from the keyboard: Tab from the logo ${JSON.stringify(t1)}, after Enter ${JSON.stringify(k1)}`);
    await q.click('#view .hsubj [data-subj="fish"]');
    await q.waitForFunction(() => SUBJ.id === 'fish' && document.querySelector('#view .hsubj'), null, {timeout: 30000});
    // The Play door's landscape tiles: a family's ★ Cover where it suits the tile (whole fish, 4:3 to 16:9), else the
    // mosaic's own pick. The band rotates (ROADMAP "Fish
    // Home mosaic: rotate the photos", home.js landPool): each tile one of its family's photos that suit it, the cover or
    // a reference photo (refLevel), never a remote one, at most 6, or the pick above when it has none; the same all day,
    // another on some later day.
    // By photo, not by address (as the family sheet's hero below): a page that loses R2 (app.js photoFail, r2Out) reads a
    // photo shown under its R2 address under its online original (core.js photoAway), so either may show.
    const ht = await q.evaluate(() => {
      const srcOf = p => (/src="([^"]*)"/.exec(thumb(p, '1px')) || [])[1],
        shows = (u, p) =>
          !!u &&
          !!p &&
          (u === srcOf(p) || (photoFileOf(u) || {}).f === p.f || (!!p.src && ['t', 's', 'm', ''].some(z => u === photoOnline(p.src, z)))),
        // never a photo with a watermark (its judged flag w: home.js homeOk)
        clean = p => !!p && !/w/.test(String(p.jt || '').slice(7)),
        suits = p => clean(p) && p.ar >= 1.3 && p.ar <= 1.8 && String(p.jt || '').charAt(1) === '1' && !juvP(p),
        // on R2: not a photo still remote (r: 1), which comes from iNaturalist
        suitsR2 = p => suits(p) && !(p.r && p.src),
        want = n => {
          const g = GX(n),
            L = g.views.wide;
          return suits(g.coverP) ? g.coverP : L.slice(0, 10).find(suitsR2) || L.slice(0, 10).find(suits) || adultFirst(L.filter(clean));
        },
        // the photos a tile may draw: the cover that suits it, then the reference photos that do, on R2, at most 6
        pool = n => {
          const g = GX(n),
            P = [...(suitsR2(g.coverP) ? [g.coverP] : []), ...g.views.wide.filter(p => p !== g.coverP && suitsR2(p) && refLevel(p))].slice(
              0,
              6
            );
          return P.length ? P : [want(n)];
        },
        N = slateGenera().filter(n => GX(n).views.wide.some(clean)),
        W = N.map(want),
        tiles = () => [...document.querySelectorAll('#view .hdoor.play .hdtiles img')].map(i => i.getAttribute('src')),
        PO = new Map(N.map(n => [n, pool(n)])),
        famsOf = u => N.filter(n => PO.get(n).some(p => shows(u, p))),
        seen = new Map(),
        // a photo of one family only (a genus unit's photos are its family's too) tells which family drew it
        draw = () =>
          tiles().forEach(u => {
            const F = famsOf(u);
            // by photo, not by address: one photo may show under its R2 address, then its online original (above)
            if (F.length === 1) seen.set(F[0], new Set([...(seen.get(F[0]) || []), PO.get(F[0]).find(p => shows(u, p))]));
          });
      const T = tiles(),
        bad = T.filter(u => !famsOf(u).length);
      // The day's pick (home.js dayPick): over 20 drawings of one day, each family shows one photo; with the clock moved a
      // day at a time, some family shows another.
      draw();
      for (let i = 0; i < 20; i++) (viewHome(), draw());
      const sameDay = ![...seen.values()].some(S => S.size > 1),
        now = Date.now;
      try {
        for (let k = 1; k <= 20 && ![...seen.values()].some(S => S.size > 1); k++)
          ((Date.now = () => now() + k * 864e5), viewHome(), draw());
      } finally {
        Date.now = now;
      }
      viewHome();
      return {n: T.length, bad, sameDay, rotates: [...seen.values()].some(S => S.size > 1)};
    });
    if (!ht.n || ht.bad.length || !ht.sameDay || !ht.rotates)
      ui.push(`${width}px Home, Fish on: the tiles are not the photos that fit, change within a day or never rotate ${JSON.stringify(ht)}`);
    await wide('Home, Fish on');
    // Tools: no subject tile and no emoji on the links to Tools any more; the header switch is there, on every page but
    // Home, in its place, the header as on Home.
    await q.evaluate(() => (location.hash = '#tools'));
    await q.waitForFunction(() => document.querySelector('#view .labhub'), null, {timeout: 15000});
    const tl = await q.evaluate(() => ({
      tile: !!document.querySelector('#view .labsubj, #view [data-subj]'),
      badge: [...document.querySelectorAll('.labgo, .sections a[data-tab="lab"]')].some(a => a.dataset.badge)
    }));
    const t0 = await look();
    if (
      tl.tile ||
      tl.badge ||
      t0.chip !== 'coral,fish*' ||
      !t0.shown ||
      !t0.nextToLogo ||
      !t0.inLine ||
      t0.at !== h1.at ||
      t0.hdr[1] !== h1.hdr[1]
    )
      ui.push(`${width}px Tools with Fish on: ${JSON.stringify({...tl, ...t0, home: [h1.at, h1.hdr]})}`);
    // The families page (learn.js viewList): the groups of the identification key in force (fish.json key,
    // rule S3), in the key's order, only those that hold a family of the slate (every circle),
    // each under its number and title as the key prints them, every family under its own group; the key credited in full
    // under the list.
    await q.evaluate(() => (location.hash = '#fish/learn/families'));
    await q.waitForFunction(() => document.querySelector('#view .gdiv'), null, {timeout: 15000});
    const fam = await q.evaluate(() => {
      const K = TREEU.key || {},
        G = TREEU.groups,
        heads = [...document.querySelectorAll('#view .gblk')].map(b => ({
          n: +b.querySelector('.gn').textContent,
          t: b.querySelector('.gt').textContent,
          ids: [...b.querySelectorAll('.tipg .tipph b')].map(x => x.textContent)
        })),
        c1 = heads.filter(h => G.some(g => g.n === h.n)),
        want = G.filter(g => slateGenera().some(n => GX(n).group === g.n)).map(g => g.n),
        cite = (document.querySelector('#view .keycite') || {}).textContent || '';
      return {
        order: c1.map(h => h.n).join() === want.join(),
        titles: c1.every(h => (G.find(g => g.n === h.n) || {}).title === h.t),
        placed: c1.every(h => h.ids.every(nm => slateGenera().some(n => unameT(n) === nm && GX(n).group === h.n))),
        got: c1.map(h => h.n).join(),
        want: want.join(),
        cite: !!K.cite && cite.includes(K.cite)
      };
    });
    if (!fam.order || !fam.titles || !fam.placed || !fam.cite) ui.push(`${width}px families page: ${JSON.stringify(fam)}`);
    // Each family's photo there is Pierre's ★ Cover (curation.json fish genera, app.js treeCurate) while it is in play,
    // else the card photo (cover(): the easiest, ties on the licence).
    // By photo, not by address (R2 off on a page: the Home check above).
    const fcv = await q.evaluate(() => {
      const srcOf = a => (/src="([^"]*)"/.exec(a) || [])[1],
        shows = (u, p) =>
          !!u &&
          !!p &&
          (u === srcOf(thumb(p, '130px')) ||
            (photoFileOf(u) || {}).f === p.f ||
            (!!p.src && ['t', 's', 'm', ''].some(z => u === photoOnline(p.src, z)))),
        cards = [...document.querySelectorAll('#view .tipg')].map(a => ({
          n: slateGenera().find(n => unameT(n) === (a.querySelector('.tipph b') || {}).textContent),
          src: (a.querySelector('.tipph img') || {getAttribute: () => ''}).getAttribute('src')
        })),
        cur = Object.keys(((CUR || {}).fish || {}).genera || {}).filter(n => TREEU.gen[n] && TREEU.gen[n].coverP);
      return {
        cur: cur.length,
        shown: cards.filter(c => c.n && TREEU.gen[c.n].coverP).length,
        bad: cards
          .filter(c => c.n && TREEU.gen[c.n].views.wide.length)
          .filter(c => !shows(c.src, cover(TREEU.gen[c.n])))
          .map(c => c.n)
      };
    });
    if (!fcv.shown || fcv.bad.length)
      ui.push(`${width}px families page: the cards' photos are not the curated covers ${JSON.stringify(fcv)}`);
    await wide('the families page');
    // Each family is one card that opens its sheet (idtips.js listCard; Pierre, 2026-11-20): one link, its name, no "Open
    // the sheet" line, no zoom button; a glossary term in it opens its definition, not the sheet.
    const lc = await q.evaluate(() => {
      const c = [...document.querySelectorAll('#view .lcard')];
      return {
        n: c.length,
        one: c.every(x => x.querySelectorAll('a.tipsheet').length === 1 && !x.querySelector('a a, .zoom, [data-z]')),
        open: /Open the sheet/.test(document.getElementById('view').textContent),
        href: c[0] && c[0].querySelector('a.tipsheet').getAttribute('href')
      };
    });
    if (!lc.n || !lc.one || lc.open) ui.push(`${width}px families page: the cards are not one link each ${JSON.stringify(lc)}`);
    if (await q.$('#view .lcard [data-gt]')) {
      const h0 = await q.evaluate(() => location.hash);
      await q.click('#view .lcard [data-gt]');
      const gl = await q.evaluate(() => ({hash: location.hash, pop: !document.querySelector('.gpop').hidden}));
      if (gl.hash !== h0 || !gl.pop) ui.push(`${width}px families page: a glossary term on a card ${JSON.stringify(gl)}`);
      await q.keyboard.press('Escape');
    }
    // The family sheets (learn.js viewTreeSheet; the fish-sheets study, option B): a family's photo on the families page
    // opens its sheet (no longer the photo viewer: the sheet's photos enlarge, with their credits), under the book's
    // English name with its scientific name below; an old entry id links to its family; the only genus of a family opens
    // the family sheet; the species filter is on by default and one tap shows them all.
    await q.$eval('#view .lcard .tipph img', e => e.scrollIntoView({block: 'center'}));
    const ph = await (await q.$('#view .lcard .tipph img')).boundingBox();
    await q.mouse.click(ph.x + ph.width / 2, ph.y + ph.height / 2);
    await q.waitForFunction(() => document.querySelector('#view .fsheet'), null, {timeout: 15000});
    if ((await q.evaluate(() => location.hash)) !== lc.href) ui.push(`${width}px families page: the photo did not open its card's sheet`);
    if (await q.evaluate(() => !document.getElementById('lightbox').hidden))
      ui.push(`${width}px families page: the photo opened the viewer`);
    const sh = await q.evaluate(() => ({
      hash: location.hash,
      title: (document.querySelector('#view .fn-t') || {}).textContent,
      sci: (document.querySelector('#view .fn-s') || {}).textContent || '',
      tips: !!document.querySelector('#view .tipbox .idtips li'),
      rows: document.querySelectorAll('#view .frow').length,
      bar: (document.querySelector('#modes .ctx-t') || {}).textContent || '',
      old: hr('sheet-t02'),
      wide: document.documentElement.scrollWidth <= innerWidth
    }));
    if (!/^#fish\/learn\/family\/\w+$/.test(sh.hash) || !sh.title || !sh.sci || !sh.tips || !sh.rows || !sh.bar.includes(sh.title))
      ui.push(`${width}px family sheet: ${JSON.stringify(sh)}`);
    if (sh.old !== '#fish/learn/family/Butterflyfishes' || !sh.wide) ui.push(`${width}px family sheet links: ${JSON.stringify(sh)}`);
    // Its hero photo is the photo its list card showed (learn.js listPhoto: the curated cover while in play, app.js
    // treeCurate, else the card's own photo), first in the viewer with its credits (Pierre, 2026-11-20).
    const hc = await q.evaluate(() => {
      const p = listPhoto('fish:family:' + decodeURIComponent(location.hash.split('/').pop())),
        h = document.querySelector('#view .hero-ph img');
      // By photo, not by address: a photo's address moves from R2 to its iNaturalist original when R2 fails on a page
      // (core.js photoUrl fallback), so the same cover can show under either.
      const id = String((p && p.f) || ''),
        got = h ? h.getAttribute('src') : '',
        alt = id.replace(/^fi(\d+)$/, 'photos/$1/');
      return !p ? null : {want: img(p, 's'), got, same: !!id && (got.includes(id) || (alt !== id && got.includes(alt)))};
    });
    if (hc && hc.want !== hc.got && !hc.same) ui.push(`${width}px family sheet: the hero is not its list photo ${JSON.stringify(hc)}`);
    // The family ID marks and behaviour lines (tools/fish_sheets.json), with their sources and a report link.
    const mk = await q.evaluate(() => {
      const m = document.querySelector('#view .fmarks');
      return {
        n: m ? m.querySelectorAll('li').length : 0,
        src: !!(m && m.querySelector('.msrc a[href*="fishbase"]')),
        rep: !!(m && m.querySelector('.msrc [data-rep]'))
      };
    });
    if (!mk.n || !mk.src || !mk.rep) ui.push(`${width}px family marks: ${JSON.stringify(mk)}`);
    // The family size range counts total lengths only (never a Stingray's disc width).
    const rg = await q.evaluate(() => {
      const f = ftree().fam['fish:family:Stingrays'],
        L = famSpecies(f).filter(s => s.size);
      return {mixed: L.some(s => s.size.lt), line: famSizes(f), tl: L.filter(s => !s.size.lt).map(s => s.size.len)};
    });
    if (rg.mixed && rg.tl.length < 2 && /reach/.test(rg.line))
      ui.push(`${width}px family size range mixes measures: ${JSON.stringify(rg)}`);
    await wide('a family sheet');
    // A family IMR gives no cue for (Frogfishes, circle 3): its own ID marks on its sheet, and in the first-meeting card,
    // the feedback and the families page under a label naming their sources, never IMR's (app.js treeGenera qt, tl).
    await q.evaluate(() => (location.hash = '#fish/learn/family/Frogfishes'));
    await q.waitForFunction(() => document.querySelector('#view .fsheet .fmarks'), null, {timeout: 15000}).catch(() => {});
    const nm = await q.evaluate(() => {
      const m = document.querySelector('#view .fmarks'),
        g = GX('fish:family:Frogfishes'),
        card = introCard('fish:family:Frogfishes').body,
        fb = fbBody('fish:family:Frogfishes', 'fish:family:Frogfishes', true, false, false, [], '', null);
      return {
        h: ((m && m.querySelector('h3')) || {}).textContent || '',
        n: m ? m.querySelectorAll('ul.crit')[0].querySelectorAll('li').length : 0,
        imr: !!document.querySelector('#view .tipbox .idtips'),
        tl: g.tl,
        card: card.includes(g.tl) && g.qt.every(x => card.includes(x.split(' ')[0])),
        fb: fb.includes(g.tl) && fb.includes('idtips')
      };
    });
    if (nm.h !== 'Family ID marks' || nm.n < 1 || nm.imr || !/^ID marks \(FishBase/.test(nm.tl || '') || !nm.card || !nm.fb)
      ui.push(`${width}px family with no IMR cue: ${JSON.stringify(nm)}`);
    // The first-meeting card of a scientific genus: its common name right after its name, before the family line
    // (app.js unitCname), not only in the IMR section; a unit labelled by its common name adds none.
    const cn = await q.evaluate(() => ({
      gen: introCard('fish:genus:Heniochus').body,
      fam: introCard('fish:family:Frogfishes').body
    }));
    if (!/^<p class="ulcn">Bannerfishes<\/p><p class="ulfam">/.test(cn.gen) || cn.fam.includes('ulcn'))
      ui.push(`${width}px opening card's common name: ${JSON.stringify(cn)}`);
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Platax'));
    await q
      .waitForFunction(
        () => location.hash === '#fish/learn/family/Spadefishes' && document.querySelector('#view .fsheet [data-mine]'),
        null,
        {
          timeout: 15000
        }
      )
      .catch(() => {});
    const sp = await q
      .evaluate(() => {
        const a = document.querySelectorAll('#view .ftiles:not(.juv) .ftile').length;
        document.querySelector('#view .seg [data-mine="0"]').click();
        return {hash: location.hash, mine: a, all: document.querySelectorAll('#view .ftiles:not(.juv) .ftile').length};
      })
      .catch(e => ({err: e.message}));
    if (sp.hash !== '#fish/learn/family/Spadefishes' || sp.all !== 5 || sp.mine !== 0)
      ui.push(`${width}px Spadefishes sheet: ${JSON.stringify(sp)}`);
    // The filter starts on again on the next sheet opened; every circle's families are in the
    // sheets' previous / next, both families of an entry renamed into two included (Seahorses, Waspfishes).
    await q.evaluate(() => (location.hash = '#fish/learn/family/Rabbitfishes'));
    await q
      .waitForFunction(() => location.hash.endsWith('/Rabbitfishes') && document.querySelector('#view .fsheet [data-mine]'), null, {
        timeout: 15000
      })
      .catch(() => {});
    const re = await q.evaluate(() => {
      // Every circle is on the path: circles 2 and 3's families are in the sheets' previous / next, no opt-in.
      const on = (document.querySelector('#view .seg [data-mine="1"]') || {}).getAttribute?.('aria-pressed'),
        L = treeShown();
      // The species of a family an entry was split into count with that entry (t46, the Seahorses).
      const units = Object.entries(SUBJ.renamed.split || {})
        .flatMap(([t, m]) => Object.values(m).map(f => [t, unitIn(SUBJ, f)])) // (the entry table's families, in the scheme)
        .every(([t, f]) => famUnit(f) === (GX(f) ? f : t));
      return {
        on,
        seahorses: L.includes('fish:family:Seahorses'),
        wasp: L.includes('fish:family:Waspfishes'),
        pipe: L.includes('fish:family:Pipefishes'),
        off: true,
        units
      };
    });
    if (re.on !== 'true' || !re.seahorses || !re.wasp || !re.pipe || !re.off || !re.units)
      ui.push(`${width}px sheet filter and circles: ${JSON.stringify(re)}`);
    // A genus row opens its short genus page (option B): its species, the filter, its IMR cues, its sibling genera.
    await q.evaluate(() => (location.hash = '#fish/learn/family/Damselfishes'));
    await q.waitForFunction(() => document.querySelector('#view .fsheet a.frow'), null, {timeout: 15000});
    await q.click('#view .fsheet a.frow[href$="/genus/Chromis"]');
    await q
      .waitForFunction(() => location.hash === '#fish/learn/genus/Chromis' && document.querySelector('#view .fsheet .fn-t i'), null, {
        timeout: 15000
      })
      .catch(() => {});
    const gp = await q
      .evaluate(() => {
        document.querySelector('#view .seg [data-mine="0"]').click();
        return {
          hash: location.hash,
          name: (document.querySelector('#view .fn-t') || {}).textContent,
          tips: document.querySelectorAll('#view .tipbox .idtips li').length,
          tiles: document.querySelectorAll('#view .ftiles .ftile').length,
          sib: document.querySelectorAll('#view .hubsec a.lt').length,
          bar: (document.querySelector('#modes .ctx-t') || {}).textContent || ''
        };
      })
      .catch(e => ({err: e.message}));
    if (gp.name !== 'Chromis' || gp.tips !== 2 || gp.tiles !== CHROMIS || gp.sib < 2 || !/genus/.test(gp.bar))
      ui.push(`${width}px genus page: ${JSON.stringify(gp)}`);
    await wide('a genus page');
    // "Don't confuse with" lists sourced pairs only (learn.js treeGenusSibs): every card is linked to its genus and carries
    // its source line, none is a sibling that has only our own marks ("ID marks: …"), nothing hides behind "More". A genus
    // whose siblings have no IMR cues and that has no look-alike (Parupeneus, Goatfishes) shows no section.
    const dc = await q.evaluate(() => {
      const cards = [...document.querySelectorAll('#view .hubsec a.lt')];
      return {
        h: (document.querySelector('#view .hubsec h3') || {}).textContent,
        n: cards.length,
        linked: cards.every(a => /^#fish\/learn\/genus\//.test(a.getAttribute('href'))),
        src: cards.filter(
          a => ((a.querySelector('.lsrc') || {}).textContent || '').length > 5 && !/^ID marks/.test(a.querySelector('.lsrc').textContent)
        ).length,
        more: !!document.querySelector('#view .hubsec details.more')
      };
    });
    if (dc.h !== "Don't confuse with" || !dc.linked || dc.src !== dc.n || dc.more)
      ui.push(`${width}px genus page's Don't confuse with: ${JSON.stringify(dc)}`);
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Parupeneus'));
    await q.waitForFunction(
      () => location.hash === '#fish/learn/genus/Parupeneus' && document.querySelector('#view .fsheet .fn-t i'),
      null,
      {
        timeout: 15000
      }
    );
    const dn = await q.evaluate(() => ({
      sec: document.querySelectorAll('#view .hubsec').length,
      name: (document.querySelector('#view .fn-t') || {}).textContent
    }));
    if (dn.sec || dn.name !== 'Parupeneus') ui.push(`${width}px a genus with no look-alike: ${JSON.stringify(dn)}`);
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Chromis'));
    await q.waitForFunction(
      () => location.hash === '#fish/learn/genus/Chromis' && document.querySelector('#view .seg [data-mine="0"]'),
      null,
      {
        timeout: 15000
      }
    );
    await q.evaluate(() => document.querySelector('#view .seg [data-mine="0"]').click());
    // A species tile opens its species sheet (scientific name first, its common name, badges, photos, the other species of
    // its genus); a genus with one species opens that species' sheet (option B).
    await q.click('#view .ftiles a.ftile');
    await q
      .waitForFunction(() => location.hash.startsWith('#fish/learn/species/') && document.querySelector('#view .fbadges'), null, {
        timeout: 15000
      })
      .catch(() => {});
    const ss = await q.evaluate(() => ({
      hash: location.hash,
      name: (document.querySelector('#view .fn-t') || {}).textContent || '',
      badges: document.querySelectorAll('#view .fbadges .chip').length,
      fam: !!document.querySelector('#view .fbadges a[href="#fish/learn/family/Damselfishes"]'),
      photo: !!document.querySelector('#view .fphotos img, #view .fphotos .nofish'),
      sib: document.querySelectorAll('#view .ftiles a.ftile').length,
      bar: (document.querySelector('#modes .ctx-t') || {}).textContent || ''
    }));
    if (
      !/^Chromis /.test(ss.name) ||
      decodeURIComponent(ss.hash) !== '#fish/learn/species/' + ss.name ||
      ss.badges < 3 ||
      !ss.fam ||
      !ss.photo ||
      ss.sib !== CHROMIS - 1 ||
      !ss.bar.includes(ss.name)
    )
      ui.push(`${width}px species sheet: ${JSON.stringify(ss)}`);
    await wide('a species sheet');
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Zanclus'));
    await q.waitForFunction(() => location.hash === '#fish/learn/species/Zanclus%20cornutus', null, {timeout: 15000}).catch(() => {});
    const zh = await q.evaluate(() => location.hash);
    if (zh !== '#fish/learn/species/Zanclus%20cornutus') ui.push(`${width}px a one-species genus: ${zh}`);
    // The name roots (learn.js treeRoot, fish.json root from The ETYFish Project): a one-species genus's line on
    // its species' sheet, the one sheet the genus opens; a genus page's below, on Amphiprion's.
    const nameRoot = () =>
      q.evaluate(() => {
        const L = [...document.querySelectorAll('#view .fsheet .nameroot')];
        return L.map(r => ({
          t: r.textContent,
          box: !!r.closest('.tipbox'),
          vis: r.offsetHeight > 0,
          links: [...r.querySelectorAll('a')].map(a => a.href)
        }));
      });
    const rootOk = (L, re) =>
      L.length === 1 &&
      re.test(L[0].t) &&
      !L[0].box &&
      L[0].vis &&
      L[0].links.length &&
      L[0].links.every(u => /^https:\/\/etyfish\.org\//.test(u));
    await q.waitForFunction(() => document.querySelector('#view .fbadges'), null, {timeout: 15000}).catch(() => {});
    const zr = await nameRoot();
    if (!rootOk(zr, /^Name roots: Zancl·us: “sickle” \(zanklon\)\. The ETYFish Project \(Zanclus\)$/))
      ui.push(`${width}px Zanclus name roots: ${JSON.stringify(zr)}`);
    // A genus common name (fish.json genera common): under the genus page's scientific name, on its family sheet's row and
    // on its species' genus chip.
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Amphiprion'));
    await q
      .waitForFunction(() => /Amphiprion/.test((document.querySelector('#view .fsheet .fn-t') || {}).textContent || ''), null, {
        timeout: 15000
      })
      .catch(() => {});
    const gc = await q.evaluate(() => ({
      sub: (document.querySelector('#view .fsheet .fn-s') || {}).textContent || '',
      src: (document.querySelector('#view .fsheet .sheetmore .refs') || {}).textContent || ''
    }));
    const ar = await nameRoot();
    if (!rootOk(ar, /^Name roots: Amphi·prion: “around” \(amphi-\) \+ “saw” \(prion\)\./))
      ui.push(`${width}px Amphiprion name roots: ${JSON.stringify(ar)}`);
    // The roots reach circle 3 (Gymnothorax, a Morays genus page).
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Gymnothorax'));
    await q
      .waitForFunction(() => /Gymnothorax/.test((document.querySelector('#view .fsheet .fn-t') || {}).textContent || ''), null, {
        timeout: 15000
      })
      .catch(() => {});
    const mr = await nameRoot();
    if (!rootOk(mr, /^Name roots: Gymno·thorax: “bare or naked” \(gymnós\) \+ “breast or chest” \(thṓrax\)\./))
      ui.push(`${width}px Gymnothorax name roots: ${JSON.stringify(mr)}`);
    // A root that echoes another family's IMR cue shows with its warning (fish.json root.warn), on Pomacentrus's page.
    await q.evaluate(() => (location.hash = '#fish/learn/genus/Pomacentrus'));
    await q
      .waitForFunction(() => /Pomacentrus/.test((document.querySelector('#view .fsheet .fn-t') || {}).textContent || ''), null, {
        timeout: 15000
      })
      .catch(() => {});
    const wr = await nameRoot();
    if (
      !rootOk(
        wr,
        /^Name roots: Poma·centrus: .*\. Careful: the name echoes the ID tip of Angelfishes \(“Spine on the gill cover \(opercular spine\)”\), not one of its own\..* The ETYFish Project \(Pomacentrus\)$/
      )
    )
      ui.push(`${width}px Pomacentrus name roots warning: ${JSON.stringify(wr)}`);
    await q.evaluate(() => (location.hash = '#fish/learn/family/Damselfishes'));
    await q
      .waitForFunction(() => document.querySelector('#view .fsheet a.frow[href$="/genus/Amphiprion"]'), null, {timeout: 15000})
      .catch(() => {});
    gc.row = await q.evaluate(() => (document.querySelector('#view .fsheet a.frow[href$="/genus/Amphiprion"]') || {}).textContent || '');
    await q.evaluate(() => (location.hash = '#fish/learn/species/Amphiprion%20clarkii'));
    await q.waitForFunction(() => document.querySelector('#view .fbadges'), null, {timeout: 15000}).catch(() => {});
    gc.chip = await q.evaluate(() => (document.querySelector('#view .fbadges a[href$="/genus/Amphiprion"]') || {}).textContent || '');
    if (
      gc.sub !== 'Anemonefishes' ||
      !/IMR fish presentation/.test(gc.src) ||
      !/Anemonefishes/.test(gc.row) ||
      !/Anemonefishes/.test(gc.chip)
    )
      ui.push(`${width}px genus common name: ${JSON.stringify(gc)}`);
    // Its juvenile line (fish.json jv: tools/fish_juveniles.json), under the photos, its sources numbered and linked.
    const jl = await q.evaluate(() => {
      const p = document.querySelector('#view .fsheet .fjuv'),
        ph = document.querySelector('#view .fsheet .fphotos');
      return {
        text: p ? p.textContent : '',
        src: p ? [...p.querySelectorAll('a.srcn')].filter(a => /^https:\/\//.test(a.href)).length : 0,
        after: !!(p && ph && ph.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING)
      };
    });
    if (!/^Juvenile: Orange-yellow with vertical white bands/.test(jl.text) || jl.src < 1 || !jl.after)
      ui.push(`${width}px the species sheet's juvenile line: ${JSON.stringify(jl)}`);
    await q.evaluate(() => (location.hash = '#fish/practice/quiz'));
    await q.waitForFunction(() => document.querySelector('#view .q'), null, {timeout: 15000});
    // The first-meeting cards over the first question: closed one by one with their own button.
    for (let i = 0; i < 8 && (await q.$('.unlock')); i++) await q.click('.unlock .next:not(.sec)');
    const qs = await q.evaluate(() => {
      // answer.js: a new fish player's first question: choices
      const B = [...document.querySelectorAll('#view .ans [data-c]')];
      return {n: B.length, plain: B.every(x => x.classList.contains('plain')), fish: B.every(x => GX(x.dataset.c) && GX(x.dataset.c).name)};
    });
    if (qs.n !== 4 || !qs.plain || !qs.fish) ui.push(`${width}px question: ${JSON.stringify(qs)}`);
    // A question drawn outside a route (as after the welcome question and the first cards) is sized with the intro
    // already behind ? (measured under it, before its observer ran, the first question would get the minimum height, a
    // small letterboxed photo): the stage takes the window below the header, measured at once.
    const fit1 = await q.evaluate(() => {
      // A photo-to-name question from here on (its stage, its enlarged photo): no Find the X (quiz.js FIND; (11) checks it).
      FIND.P = 0;
      quizPhoto();
      const Q = $v.querySelector('.q'),
        want = innerHeight - Q.getBoundingClientRect().top - window.scrollY - 16 - tabH();
      return {
        qh: parseFloat(Q.style.getPropertyValue('--qh')),
        want: Math.max(260, want),
        lede: $v.querySelectorAll(':scope > .lede').length
      };
    });
    if (Math.abs(fit1.qh - fit1.want) > 2 || fit1.lede) ui.push(`${width}px a question's stage: ${JSON.stringify(fit1)}`);
    for (let i = 0; i < 8 && (await q.$('.unlock')); i++) await q.click('.unlock .next:not(.sec)');
    await wide('a fish question');
    await q.click('#view .qph .zoom');
    const blind = await q.evaluate(() => {
      const c = document.querySelector('#lightbox .lb-cap');
      return {t: c ? c.textContent : '', links: c ? c.querySelectorAll('a').length : -1, sp: SHOWNQ ? GX(SHOWNQ[1]).name : ''};
    });
    if (!/©\s*\S/.test(blind.t) || blind.links || (blind.sp && blind.t.includes(blind.sp)))
      ui.push(`${width}px enlarged photo before the answer: ${JSON.stringify(blind)}`);
    await q.click('#lightbox [data-x]');
    // The photo's species under the verdict (app.js taxonLine): never before the answer (no line, its
    // scientific name nowhere on the page), then one line after it, right or wrong, with Next still on screen.
    const spq = await q.evaluate(() => {
      const t = SHOWNQ[1],
        f = ((SHOWNQ[4] || {}).shown || [])[0],
        // a reserved photo too (model.js examSet: an exam question on one; core.js heldOf)
        p = [...GX(t).views.wide, ...heldOf(GX(t))].find(x => f && x.f === f.f) || {},
        s = TREEU.sps[p.sp] || {};
      return {
        sci: s.name || '',
        common: cnFirst(s, imrNow()), // the player's first name (the IMR name at IMR, the main name otherwise)
        now: s.now && s.now !== s.name ? s.now : '',
        line: !!document.querySelector('.fbsp')
      };
    });
    const spBefore = await q.evaluate(sci => document.body.textContent.includes(sci), spq.sci);
    if (!spq.sci || spq.line || spBefore)
      ui.push(`${width}px the photo's species before the answer: ${JSON.stringify({...spq, spBefore})}`);
    await qa.ready(q);
    await q.evaluate(() => smokeAnswer(false));
    const spa = await q.evaluate(() => {
      const l = document.querySelector('#after .fb h3 + .fbsp'),
        nb = document.getElementById('next').getBoundingClientRect();
      return {
        text: l ? l.textContent.replace(/\s+/g, ' ').trim() : '',
        nextIn: nb.bottom <= innerHeight && nb.top >= 0,
        n: document.querySelectorAll('.fbsp').length
      };
    });
    const spWant = `This photo: ${spq.common ? spq.common + ' · ' : ''}${spq.sci}${spq.now ? ` (now ${spq.now} in WoRMS)` : ''}`;
    if (spa.text !== spWant || spa.n !== 1 || !spa.nextIn)
      ui.push(`${width}px the photo's species after the answer: ${JSON.stringify({spa, spWant})}`);
    const after = await q.evaluate(() => {
      const fb = document.querySelector('#after .fb'),
        // the photo's page: its iNaturalist observation, or its FishBase photo page (a FishBase reference photo)
        cr = fb && fb.querySelector('.credit a[href*="inaturalist.org"], .credit a[href*="fishbase."]');
      return {fb: !!fb, credit: !!cr, h3: fb ? fb.querySelector('h3').textContent : ''};
    });
    if (!after.fb || !after.credit) ui.push(`${width}px answer: no full credit with its link ${JSON.stringify(after)}`);
    // A name in common use typed (Clownfish): right, the verdict's one line names the usual name gently, as
    // the spelling step's line (.tystep); a plain name keeps the plain line.
    const oft = await q.evaluate(() => {
      const line = t => {
        const m = typeMatch(t),
          d = document.createElement('div');
        d.innerHTML = fbBody(m.g, m.g, true, false, false, [], typeRead(m, t, null), typeStep(m, t, null));
        const h = d.querySelector('h3');
        return [h.textContent.replace(/\s+/g, ' ').trim(), h.classList.contains('tystep'), !!d.querySelector('.tyread')];
      };
      return {clown: line('clown'), clownfish: line('Clownfish'), damsel: line('damsel')};
    });
    if (
      !/^✓ Yes, Anemonefish \(often called clownfish\): it's a Damselfish/.test(oft.clown[0]) ||
      !oft.clown[1] ||
      oft.clown[2] ||
      oft.clownfish[0] !== oft.clown[0] ||
      !/^✓ Yes, it's a Damselfish/.test(oft.damsel[0]) ||
      oft.damsel[1]
    )
      ui.push(`${width}px a name in common use typed: ${JSON.stringify(oft)}`);
    // A name several families share typed: right on each of them and said so; on another
    // family a wrong answer with no unit given (no "Your answer would show" block), every family it names said.
    const shared = await q.evaluate(() => {
      // sp: the photo's species (a name of part of the family counts only on a photo it designates)
      const at = (t, g, sp = []) => {
        const m = typeMatch(t),
          c = typeUnit(m, g, sp),
          d = document.createElement('div');
        d.innerHTML = fbBody(g, c, c === g, false, false, [], typeRead(m, t, null, g, sp), typeStep(m, t, null, g));
        return [
          c,
          d.querySelector('h3').textContent.replace(/\s+/g, ' ').trim(),
          (d.querySelector('.tyread') || {}).textContent || '',
          !!d.querySelector('.fbmore .vs') // the "Your answer would show" block (behind More; the sheet's own line is .fbline)
        ];
      };
      return {
        sol: at('Holocentridae', 'fish:family:Soldierfishes'),
        wr: at('Holocentridae', 'fish:family:Wrasses'),
        shr: at('razorfish', 'fish:family:Shrimpfishes'),
        ini: at('razorfish', 'fish:family:Wrasses'),
        pipe: at('razorfish', 'fish:family:Pipefishes'),
        sp: at('Peacock razorfish', 'fish:family:Wrasses'),
        // a cleaner wrasse typed "razorfish": a mistake, said so
        cl: at('razorfish', 'fish:family:Wrasses', [Object.keys(TREEU.spn).find(i => TREEU.spn[i] === 'Labroides dimidiatus')])
      };
    });
    if (
      shared.sol[0] !== 'fish:family:Soldierfishes' ||
      !/^✓ Yes, it's a Soldierfish/.test(shared.sol[1]) ||
      shared.sol[2] !== '“Holocentridae” is also used for the Squirrelfishes.' ||
      shared.wr[0] !== '' ||
      !/^✗ No, it's a Wrasse/.test(shared.wr[1]) ||
      shared.wr[2] !== '“Holocentridae” names the Soldierfishes and the Squirrelfishes.' ||
      shared.wr[3] ||
      // the name index: razorfish, the Shrimpfishes' and some wrasses'; a species' name, its family's
      shared.shr[2] !== '“razorfish” is a name of the Shrimpfishes. It is also used for some Wrasses.' ||
      shared.ini[0] !== 'fish:family:Wrasses' ||
      shared.ini[2] !== '“razorfish” is a name of some Wrasses. It is also used for the Shrimpfishes.' ||
      shared.pipe[0] !== '' ||
      shared.pipe[2] !== '“razorfish” names the Shrimpfishes and some Wrasses.' ||
      !/^✓ Yes, it's a Wrasse/.test(shared.sp[1]) ||
      shared.sp[2] !== '“Peacock razorfish” is one of the Wrasses.' ||
      shared.cl[0] !== '' ||
      !/^✗ No, it's a Wrasse/.test(shared.cl[1]) ||
      shared.cl[2] !== '“razorfish” is a name of some Wrasses, not this one. It is also used for the Shrimpfishes.'
    )
      ui.push(`${width}px a shared name typed: ${JSON.stringify(shared)}`);
    await wide('the answer');
    await q.evaluate(() => (location.hash = '#fish/progress'));
    await q.waitForFunction(() => document.querySelector('#view .pgame'), null, {timeout: 15000});
    await wide('My progress');
    // The bar's note names the subject's unit (SUBJECTS one), never "genus" on fish.
    const pnote = await q.evaluate(() => (document.querySelector('#view .plvlnote') || {}).textContent || '');
    if (!pnote.includes('each family is')) ui.push(`${width}px My progress note: ${JSON.stringify(pnote)}`);
    // "Mystery" tiles for every fish player (progress.js mysteryOf): each family never met is a "?"
    // with no link, cover or name; each family met keeps its tile.
    const my = await q.evaluate(() => {
      // the families' grid: the families only (a scientific genus of the fish never shows in it)
      const L = slateGenera(),
        met = L.filter(n => asked(n) || n in introMap()),
        M = [...document.querySelectorAll('#view .pwall:not(.psect) .myst')];
      return {
        n: L.length,
        met: met.length,
        myst: M.length,
        bad: M.filter(a => a.hasAttribute('href') || a.querySelector('img') || L.some(n => (a.title + a.textContent).includes(GX(n).name)))
          .length,
        shown: document.querySelectorAll('#view .pwall:not(.psect) .pw[href]:not(.myst)').length
      };
    });
    if (!my.met || !my.myst || my.met + my.myst !== my.n || my.shown !== my.met || my.bad)
      ui.push(`${width}px My progress mystery tiles: ${JSON.stringify(my)}`);
    // The families' grid holds family units only, whatever the scientific tree does (never "?"
    // tiles named "a family you have not met yet" for scientific genera in play, a player at IMR with scientific names
    // off). The IMR genera come in with their family at Open Water; the badge counts the
    // families, so the grid and its count agree; a "?" says its own rank; the scientific tree's units show in its own
    // section only, the ones not met only once it is on. The record and the settings are put back after.
    const gridfix = await q.evaluate(() => {
      const sk = startKey('fish'),
        s0 = localStorage.getItem(sk),
        q0 = Q.sci,
        p0 = JSON.stringify(P),
        out = {};
      const grid = () => [...document.querySelectorAll('#view .pwall:not(.psect) > a')],
        sect = () => [...document.querySelectorAll('#view .psect > a')],
        say = tag => {
          const m = /(\d+)\/(\d+) families unlocked/.exec((document.querySelector('.pbunl') || {}).textContent || ''),
            sc = document.querySelector('#view .psect');
          out[tag] = {
            tiles: grid().length,
            fam: slateGenera().length,
            badge: m ? +m[2] : null,
            gridMyst: grid().filter(a => a.classList.contains('myst') && a.title !== 'A family you have not met yet').length,
            gridOther: grid().filter(a => a.classList.contains('bonus') || /Scientific genus/.test(a.textContent + a.title)).length,
            sect: sect().length,
            sectMyst: sect().filter(a => a.classList.contains('myst')).length,
            sectBadMyst: sect().filter(a => a.classList.contains('myst') && a.title !== 'A genus you have not met yet').length,
            head: sc && sc.previousElementSibling ? sc.previousElementSibling.textContent : ''
          };
        };
      store.set(sk, {c: 'imr', t: Date.now(), at: 0, via: 'card', h: []});
      [...TREEU.c1, ...TREEU.c2, ...TREEU.c3].forEach(n => {
        const x = st(n);
        delete x.dp;
        delete x.ds;
        x.pg = n === 'fish:family:Butterflyfishes' ? 0.85 : 0.6; // Open Water; the Butterflyfishes at Advanced
      });
      Q.sci = false;
      stateBump();
      out.inPlay = bonusList().filter(n => GX(n).rank === 'genus').length; // the IMR genera, in play while the set is off
      quizBoard();
      say('off');
      const g = bonusList().find(n => GX(n).rank === 'genus');
      st(g).ok = 1; // one met: its progress shows, in the section
      stateBump();
      quizBoard();
      say('offMet');
      Q.sci = true;
      stateBump();
      out.units = SETS()
        .find(S => S.k === 'sci')
        .units().length; // the Butterflyfishes' genera, at Advanced
      quizBoard();
      say('on');
      if (q0 === undefined) delete Q.sci;
      else Q.sci = q0;
      stateBump();
      // put back as the app writes (app.js storeWrote told)
      if (s0 === null) store.drop(sk);
      else store.raw(sk, s0);
      Object.keys(P).forEach(k => delete P[k]);
      faDrop(P);
      stateBump();
      Object.assign(P, JSON.parse(p0));
      faDrop(P);
      stateBump();
      quizBoard();
      return out;
    });
    {
      const {off, offMet, on} = gridfix,
        fine = x => x.tiles === x.fam && x.badge === x.fam && !x.gridMyst && !x.gridOther;
      if (
        !(gridfix.inPlay > 0 && gridfix.units > 0) ||
        !fine(off) ||
        off.sect ||
        !fine(offMet) ||
        offMet.sect !== 1 ||
        offMet.sectMyst ||
        offMet.head !== 'Scientific names' ||
        !fine(on) ||
        on.sect < 2 ||
        !on.sectMyst ||
        on.sectBadMyst
      )
        ui.push(`${width}px My progress, the families grid and the scientific tree: ${JSON.stringify(gridfix)}`);
    }
    // The leaderboard's toast is never said on a subject without one: it stays due. Every subject has a leaderboard, so
    // this one is made one without for the check. The
    // sync stubbed in memory only (sent14 set: no call to the sheet, rule D1).
    const bt = await q.evaluate(() => {
      const s0 = SYNC,
        b0 = SUBJ.board;
      store.set('reefid-board-sent14', 1);
      store.set('reefid-board-told', 0);
      SYNC = {name: 'Test', code: 'x'};
      SUBJ.board = false;
      noticesGo(); // as after the visit's first sync (sync.js noticeLater): this made-up account never syncs
      boardNotice();
      const r = {toast: !!document.querySelector('.apptoast'), told: store.get('reefid-board-told', 0)};
      SYNC = s0;
      SUBJ.board = b0;
      return r;
    });
    if (bt.toast || bt.told) ui.push(`${width}px leaderboard toast on Fish: ${JSON.stringify(bt)}`);
    // The fish leaderboard (one per subject): #leaderboard on Fish asks the sheet for the fish board (&s=fish, below the
    // gate floor core.js SHEET_FLOOR), kept apart from the corals' copy.
    // The sheet's reply is a fixture (app.js sheetFetch answered by SHEET_STUB in memory; nothing leaves this computer,
    // rule D1).
    const fb = await q.evaluate(async () => {
      const s0 = window.SHEET_STUB,
        asked = [];
      window.SHEET_STUB = u => {
        asked.push(String(u).replace(/^.*\?/, ''));
        const rows = /s=fish/.test(u)
          ? [
              ['Fish P', 63, 0.8],
              ['Other P', 20, null]
            ]
          : [['Coral P', 90, 1.1]];
        return Promise.resolve(new Response(JSON.stringify({ok: true, rows, v: SHEET_FLOOR})));
      };
      const shown = () => new Promise(ok => setTimeout(() => ok((document.getElementById('board') || {}).textContent || ''), 150));
      try {
        localStorage.removeItem('reefid-fish-board-cache');
        go('board');
        const live0 = boardLive(SUBJ);
        boardAt.fish = 0;
        viewBoard();
        const fresh = await shown();
        // ⚙ Leaderboard On / Off drops every subject's board in memory, so the next visit asks again.
        document.querySelector('#boardset button[data-board="1"]').click();
        const dropped = !Object.keys(boardP).length;
        return {
          live0,
          dropped,
          asked,
          fresh,
          kept: localStorage.getItem('reefid-fish-board-cache'),
          coral: localStorage.getItem('reefid-board-cache')
        };
      } finally {
        window.SHEET_STUB = s0;
      }
    });
    if (
      !fb.live0 ||
      !fb.dropped ||
      !fb.asked.length ||
      !fb.asked.every(a => a === 'board=1&s=fish') ||
      /Coral P/.test(fb.fresh) ||
      !/Fish P/.test(fb.fresh) ||
      !/63%/.test(fb.fresh) ||
      !/Fish P/.test(fb.kept || '') ||
      /Fish P/.test(fb.coral || '')
    )
      ui.push(`${width}px fish leaderboard: ${JSON.stringify(fb)}`);
    await wide('the fish leaderboard');
    // The fish achievements (core.js FISH_ACH): on Fish the page and its count are the fish's own list,
    // a fish answer keeps none of the corals' feats (the run, achFeats), and the corals keep theirs.
    const fa = await q.evaluate(async () => {
      const A0 = store.get(ACHK, null);
      store.set(ACHK, {_v: ACH_V, _run: 7, _best: 7});
      achAfter(true, [{f: 'x', view: 'wide'}], 'quiz');
      const A = store.get(ACHK, {}),
        fishIds = ACH_L().map(a => a.id);
      // One unseen of each subject: the fish page shows and clears only the fish one.
      store.set(ACHNEW, ['met10', 'fmet5']);
      const dotOn = achNew();
      go('ach');
      await new Promise(ok => setTimeout(ok, 200));
      const title = (document.querySelector('#view .btitle') || {}).textContent || '',
        unseen = store.get(ACHNEW, []);
      store.set(ACHNEW, []);
      const coralIds = inSubject(SUBJECTS.find(x => !x.achs().some(a => fishIds.includes(a.id))).id, () => ACH_L().map(a => a.id));
      store.set(ACHK, A0);
      return {run: A._run, best: A._best, fishIds, title, mixed: coralIds.filter(id => fishIds.includes(id)), dotOn, unseen};
    });
    if (
      fa.run !== 7 ||
      fa.dotOn !== 1 ||
      JSON.stringify(fa.unseen) !== '["met10"]' ||
      fa.best !== 7 ||
      fa.fishIds.length !== FISHN ||
      !fa.fishIds.every(id => id[0] === 'f') ||
      !new RegExp(`/${FISHN} earned`).test(fa.title) ||
      fa.mixed.length
    )
      ui.push(`${width}px fish achievements: ${JSON.stringify(fa)}`);
    await wide('the fish achievements');
    // A wink, made due at this count (the first threshold moved here, none shown yet).
    const wk = await q.evaluate(() => {
      location.hash = '#fish/practice/quiz';
      return new Promise(ok =>
        setTimeout(() => {
          document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
          WINK.AT[0] = answersSoFar();
          delete WINKS[SUBJ.id];
          localStorage.removeItem('reefid-sync-fish-wink');
          pendDrop('quiz'); // the question on screen is not kept: a wink is decided before a new question is drawn
          quizPhoto();
          ok({wink: !!document.querySelector('#view .q.wink'), seen: Object.keys(WINKS[SUBJ.id] || {}).length});
        }, 300)
      );
    });
    if (!wk.wink || wk.seen !== 1) ui.push(`${width}px wink: ${JSON.stringify(wk)}`);
    await wide('a wink');
    // Back to the corals through the header switch: one click, no menu.
    await q.evaluate(() => (location.hash = '#fish/practice/quiz'));
    await q.waitForFunction(() => document.querySelector('#view .q'), null, {timeout: 15000});
    for (let i = 0; i < 8 && (await q.$('.unlock')); i++) await q.click('.unlock .next:not(.sec)');
    await q.click('#subjc [data-subj="coral"]');
    await q.waitForFunction(() => SUBJ.id === 'coral', null, {timeout: 15000});
    const bk = await q.evaluate(() => ({
      slate: slateGenera().length,
      saved: localStorage.getItem('reefid-sync-subject'),
      sw: [...document.querySelectorAll('#subjc [data-subj]')]
        .map(x => x.dataset.subj + (x.getAttribute('aria-pressed') === 'true' ? '*' : ''))
        .join(),
      menu: !!document.getElementById('subjb') || !!document.getElementById('subjmenu')
    }));
    if (bk.slate < 39 || bk.saved !== '"coral"' || bk.sw !== 'coral*,fish' || bk.menu)
      ui.push(`${width}px back to Corals through the header switch: ${JSON.stringify(bk)}`);
    // The leaderboard's toast: on the corals it shows; switching to Fish takes it away and it is due again.
    const bt2 = await q.evaluate(async () => {
      const s0 = SYNC;
      SYNC = {name: 'Test', code: 'x'};
      noticesGo(); // as after the visit's first sync (sync.js noticeLater): this made-up account never syncs
      boardNotice();
      SYNC = s0;
      const shown = !!document.querySelector('.apptoast');
      await setSubject('fish');
      const r = {shown, after: !!document.querySelector('.apptoast'), told: store.get('reefid-board-told', 0)};
      await setSubject('coral');
      return r;
    });
    if (!bt2.shown || bt2.after || bt2.told) ui.push(`${width}px leaderboard toast and a subject switch: ${JSON.stringify(bt2)}`);
    // REE-210: the leaderboard notice never sits over a question's answers or Next (at 390 px it covered two of four
    // answers for 15 s). It waits while a question is on screen, answered or not; it shows on the first page without one,
    // its ✕ at least 44 px; a question that opens while it shows takes it away at once, not told (an observer of the
    // test's own, registered after the app's, sees the toast gone in the very change that draws the question). Light and
    // dark, the question unanswered and answered (Next on screen). The sync is stubbed in memory only after the answer
    // (rule D1: no call to the sheet).
    for (const theme of ['light', 'dark']) {
      await q.evaluate(() => (location.hash = '#coral/practice/quiz'));
      // A card due is out of the way first: the start question (answered by its first choice), then any other.
      await q.waitForFunction(() => document.querySelector('.unlock.startq, #view .q'), null, {timeout: 15000});
      if (await q.$('.unlock.startq [data-start]')) await q.click('.unlock.startq [data-start="new"]');
      const st = await settle(q);
      if (st) ui.push(`${width}px leaderboard notice and a question: ${st}`);
      await qa.ready(q);
      const bq = await q.evaluate(async theme => {
        document.documentElement.dataset.theme = theme;
        const s0 = SYNC,
          wait = ms => new Promise(r => setTimeout(r, ms)),
          toast = () => [...document.querySelectorAll('.apptoast')],
          r = {};
        store.set('reefid-board-sent14', 1);
        store.set('reefid-board-told', 0);
        SYNC = {name: 'Test', code: 'x'};
        boardNotice(); // a question unanswered
        await wait(300);
        r.open = toast().length || store.get('reefid-board-told', 0);
        SYNC = s0;
        boardStop();
        smokeAnswer(); // the feedback state, Next on screen
        SYNC = {name: 'Test', code: 'x'};
        boardNotice();
        await wait(300);
        r.feedback = toast().length || store.get('reefid-board-told', 0);
        location.hash = '#about';
        for (let i = 0; i < 20 && !toast().length; i++) await wait(100);
        const t = toast()[0],
          b = t && t.querySelector('button').getBoundingClientRect();
        r.shown = toast().length; // exactly one
        r.close = b ? [Math.round(b.width), Math.round(b.height)] : null;
        r.fits = t ? t.getBoundingClientRect().right <= innerWidth + 1 && t.getBoundingClientRect().left >= -1 : false;
        let over = 0;
        new MutationObserver(() => document.querySelector('#view .q') && toast().length && over++).observe($v, {
          childList: true,
          subtree: true
        });
        location.hash = '#coral/practice/quiz'; // a question opens under it: taken away, not told, never painted over it
        for (let i = 0; i < 40 && !document.querySelector('#view .q'); i++) await wait(100);
        r.over = over;
        r.pulled = !toast().length && !store.get('reefid-board-told', 0);
        SYNC = s0;
        boardStop();
        toast().forEach(x => x.remove());
        return r;
      }, theme);
      if (
        bq.open ||
        bq.feedback ||
        bq.shown !== 1 ||
        !bq.close ||
        bq.close[0] < 44 ||
        bq.close[1] < 44 ||
        !bq.fits ||
        bq.over ||
        !bq.pulled
      )
        ui.push(`${width}px ${theme} leaderboard notice and a question on screen: ${JSON.stringify(bq)}`);
    }
    await q.evaluate(() => delete document.documentElement.dataset.theme);
    await q.evaluate(() => (location.hash = '#about'));
    await q.waitForFunction(() => document.querySelector('#view .about p'), null, {timeout: 15000});
    // From the keyboard: Tab reaches each side, Enter switches, and the focus stays on the side chosen once the header is
    // redrawn (showSubj).
    await q.focus('#subjc [data-subj="coral"]');
    await q.keyboard.press('Tab');
    const tab1 = await q.evaluate(() => document.activeElement.closest('#subjc') && document.activeElement.dataset.subj);
    await q.keyboard.press('Enter');
    await q.waitForFunction(() => SUBJ.id === 'fish', null, {timeout: 15000}).catch(() => {});
    await q.waitForTimeout(100);
    const kb = await q.evaluate(() => ({
      focus: document.activeElement.closest('#subjc') ? document.activeElement.dataset.subj : document.activeElement.tagName,
      pressed: document.activeElement.getAttribute('aria-pressed')
    }));
    if (tab1 !== 'fish' || kb.focus !== 'fish' || kb.pressed !== 'true')
      ui.push(`${width}px header switch from the keyboard: Tab ${tab1}, after Enter ${JSON.stringify(kb)}`);
    // Home reached with the focus on the header switch (Back, a key): the focus goes to Home's row, never left on the
    // hidden switch.
    await q.evaluate(() => document.querySelector('.brand .home').click()); // Home without a reload
    await q.waitForFunction(() => (window.ROUTED || 'home') === 'home' && document.querySelector('#view .hsubj'), null, {timeout: 15000});
    const kh = await q.evaluate(() => ({
      row: !!document.activeElement.closest('#view .hsubj'),
      subj: document.activeElement.dataset.subj,
      hidden: getComputedStyle(document.getElementById('subjc')).visibility
    }));
    if (!kh.row || kh.subj !== 'fish' || kh.hidden !== 'hidden')
      ui.push(`${width}px Home reached from the header switch, the focus: ${JSON.stringify(kh)}`);
    await q.evaluate(() => (location.hash = '#about'));
    await q.waitForFunction(() => document.querySelector('#view .about p'), null, {timeout: 15000});
    await q.click('#subjc [data-subj="coral"]');
    await q.waitForFunction(() => SUBJ.id === 'coral' && document.querySelector('#view .about p'), null, {timeout: 15000});
    // A third subject (made up here, for the header only: app.js subjCtl): the header falls back to the chip and its menu,
    // which holds every subject; a choice closes it, as do Escape and a tap elsewhere, choosing nothing. Back to two
    // subjects, the switch again.
    await q.evaluate(() => {
      SUBJECTS.push({...SUBJECTS[0], id: 'smoke3', name: 'Third', beta: null});
      UNITS.smoke3 = UNITS[SUBJECTS[0].id]; // what the pages read of each subject (About's lines)
      showSubj();
    });
    const three = await q.evaluate(() => ({
      sw: !!document.querySelector('#subjc .subjsw'),
      chip: (document.getElementById('subjb') || {}).offsetParent ? document.getElementById('subjb').getAttribute('aria-label') : '',
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (three.sw || !/Corals/.test(three.chip) || three.over > 0)
      ui.push(`${width}px three subjects, the header chip: ${JSON.stringify(three)}`);
    // On Home the chip steps aside too: its menu, left open, closes; the focus goes to Home's row; back on another page the
    // chip is there again.
    await q.click('#subjb');
    await q.evaluate(() => document.querySelector('.brand .home').click()); // Home without a reload
    await q.waitForFunction(() => (window.ROUTED || 'home') === 'home' && document.querySelector('#view .hsubj'), null, {timeout: 15000});
    const th = await q.evaluate(() => {
      const b = document.getElementById('subjb'),
        r = b.getBoundingClientRect();
      return {
        hidden: getComputedStyle(b).visibility,
        hit: b.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)),
        menu: document.getElementById('subjmenu').hidden,
        expanded: b.getAttribute('aria-expanded'),
        row: !!document.activeElement.closest('#view .hsubj')
      };
    });
    if (th.hidden !== 'hidden' || th.hit || !th.menu || th.expanded !== 'false' || !th.row)
      ui.push(`${width}px three subjects on Home, the header chip: ${JSON.stringify(th)}`);
    await q.evaluate(() => (location.hash = '#about'));
    await q.waitForFunction(() => window.ROUTED === 'about' && document.querySelector('#view .about p'), null, {timeout: 15000});
    if ((await q.evaluate(() => getComputedStyle(document.getElementById('subjb')).visibility)) !== 'visible')
      ui.push(`${width}px three subjects, back on About: the header chip hidden`);
    await q.click('#subjb');
    const menu = await q.evaluate(() => {
      const m = document.getElementById('subjmenu');
      return {
        open: !!m && !m.hidden && !!m.offsetParent,
        expanded: document.getElementById('subjb').getAttribute('aria-expanded'),
        items: m
          ? [...m.querySelectorAll('[data-subj]')].map(x => x.dataset.subj + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join()
          : '',
        inside: !!m && m.getBoundingClientRect().right <= innerWidth && m.getBoundingClientRect().left >= 0
      };
    });
    if (!menu.open || menu.expanded !== 'true' || menu.items !== 'coral*,fish,smoke3' || !menu.inside)
      ui.push(`${width}px three subjects, the chip's menu: ${JSON.stringify(menu)}`);
    await wide('the chip menu open');
    await q.keyboard.press('Escape');
    const esc1 = await q.evaluate(() => ({closed: document.getElementById('subjmenu').hidden, focus: document.activeElement.id}));
    await q.click('#subjb');
    await q.click('#view .about p');
    const out1 = await q.evaluate(() => ({closed: document.getElementById('subjmenu').hidden, subj: SUBJ.id}));
    if (!esc1.closed || esc1.focus !== 'subjb' || !out1.closed || out1.subj !== 'coral')
      ui.push(`${width}px chip menu: Escape ${JSON.stringify(esc1)}, a tap elsewhere ${JSON.stringify(out1)}`);
    await q.click('#subjb');
    await q.click('#subjmenu [data-subj="fish"]');
    await q.waitForFunction(() => SUBJ.id === 'fish', null, {timeout: 15000});
    const pick = await q.evaluate(() => ({
      chip: document.getElementById('subjb').getAttribute('aria-label'),
      closed: document.getElementById('subjmenu').hidden,
      expanded: document.getElementById('subjb').getAttribute('aria-expanded')
    }));
    if (!/Fish/.test(pick.chip) || !pick.closed || pick.expanded !== 'false')
      ui.push(`${width}px Fish chosen in the chip's menu: ${JSON.stringify(pick)}`);
    const two = await q.evaluate(async () => {
      SUBJECTS.pop();
      delete UNITS.smoke3;
      await setSubject('coral');
      return {sw: !!document.querySelector('#subjc .subjsw'), chip: !!document.getElementById('subjb')};
    });
    if (!two.sw || two.chip) ui.push(`${width}px back to two subjects: ${JSON.stringify(two)}`);
    await c2.close();
  }
  // Identify per subject: Identify shows the current subject's tool
  // only. Fish on: the Identify tab (#idkey) opens the Fish ID Key, "coming soon", never the Coral ID Key; Home's
  // Identify door names the fish and leads there; the corals chosen on that page bring the Coral ID Key, and the Fish ID
  // Key's address with the corals on opens the Coral ID Key. A link into the Coral ID Key with its clues (#idkey|...)
  // brings the corals on screen, as a genus sheet's does. 390 and 1280 px, nothing wider than the screen.
  for (const width of [390, 1280]) {
    const c5 = await b.newContext({viewport: {width, height: width < 600 ? 844 : 800}, serviceWorkers: 'block'});
    await c5.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c5.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-id')) {
          sessionStorage.setItem('fish-id', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-subject', '"fish"');
        }
      } catch (e) {}
    });
    const q = await c5.newPage();
    q.on('pageerror', e => errs.push(`${width}px Identify: ${e.message}`));
    const wide = async what => {
      const w = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (w > 0) ui.push(`${width}px ${what}: ${w}px wider than the screen`);
    };
    const page = () =>
      q.evaluate(() => ({
        subj: SUBJ.id,
        hash: location.hash,
        soon: !!document.querySelector('#view .keysoon'),
        text: (document.querySelector('#view') || {}).textContent.replace(/\s+/g, ' '),
        coralKey: !!document.querySelector('#view #labroot'),
        tab: (document.querySelector('nav [data-tab="identify"][aria-current="page"]') || {}).textContent || ''
      }));
    await q.goto(base + '#home');
    await q.waitForFunction(
      () => window.APP_READY && typeof TREEU === 'object' && TREEU && document.querySelector('#view .home-page'),
      null,
      {
        timeout: 30000
      }
    );
    // The Identify tile among the support tiles under the Play door (REE-488 step 2).
    const door = await q.evaluate(() => {
      const d = [...document.querySelectorAll('#view .hsup .hs')].find(a => /Identify/.test(a.textContent));
      return {
        title: d ? d.querySelector('b').textContent : '',
        links: d ? d.getAttribute('href') : '',
        coral: d ? /coral|ReefCloud/i.test(d.textContent) : true,
        // REE-211: the tag shows on the tile while the subject's key is not built, visible at every width.
        soon: !!d && !!d.offsetParent && /Fish ID Key · soon/.test(d.querySelector('small').textContent),
        play: (document.querySelector('#view .hdplay') || {}).textContent || ''
      };
    });
    if (door.title !== 'Identify' || door.links !== '#fish/identify/key' || door.coral || !door.soon || door.play !== 'Play the quiz')
      ui.push(`${width}px Home's Identify tile, Fish on: ${JSON.stringify(door)}`);
    await wide('Home, Fish on');
    await q.evaluate(() => (location.hash = '#fish/identify/key'));
    await q.waitForFunction(() => window.ROUTED === 'fishkey', null, {timeout: 15000}).catch(() => {});
    const f = await page();
    if (
      f.subj !== 'fish' ||
      f.hash !== '#fish/identify/key' ||
      !f.soon ||
      !/Fish ID Key/.test(f.text) ||
      !/coming soon/i.test(f.text) ||
      f.coralKey ||
      !f.tab
    )
      ui.push(`${width}px Identify, Fish on: ${JSON.stringify({...f, text: f.text.slice(0, 160)})}`);
    // The header's Identify tab links to the Fish ID Key's own address, its prefix included: copied
    // and opened on a device with the corals on, it opens the fish page.
    const idh = await q.evaluate(() => [...document.querySelectorAll('a[data-tab="identify"]')].map(a => a.getAttribute('href')).join());
    if (!idh || idh.split(',').some(x => x !== '#fish/identify/key')) ui.push(`${width}px the header's Identify link, Fish on: ${idh}`);
    await wide('the Fish ID Key');
    // The corals chosen on that page: the Coral ID Key.
    await q.evaluate(() => setSubject('coral'));
    // The route is drawn (ROUTED) before the Coral ID Key's own script is in: a Tools page shows "Loading…" until then
    // (proto/lab.js). Wait for the key's text, not only the route (on a loaded machine the check read "Loading…").
    await q
      .waitForFunction(
        () =>
          SUBJ.id === 'coral' &&
          window.ROUTED === 'idkey' &&
          /Coral ID Key|growth form/i.test((document.querySelector('#view') || {}).textContent || ''),
        null,
        {timeout: 30000}
      )
      .catch(() => {});
    const c = await page();
    if (c.hash !== '#coral/identify/key' || c.soon || !/Coral ID Key|growth form/i.test(c.text))
      ui.push(`${width}px corals chosen on the Fish ID Key: ${JSON.stringify({...c, text: c.text.slice(0, 160)})}`);
    // The Fish ID Key's address with the corals on: the address says its subject, so Fish comes on screen (a fish page
    // can be linked).
    await q.evaluate(() => (location.hash = '#fish/identify/key'));
    await q.waitForFunction(() => SUBJ.id === 'fish' && window.ROUTED === 'fishkey', null, {timeout: 15000}).catch(() => {});
    const c2b = await page();
    if (c2b.subj !== 'fish' || c2b.hash !== '#fish/identify/key' || !c2b.soon)
      ui.push(`${width}px #fish/identify/key with the corals on: ${JSON.stringify({...c2b, text: ''})}`);
    // Back to fish; then a link into the Coral ID Key with its clues brings the corals.
    await q.evaluate(() => setSubject('fish'));
    await q.waitForFunction(() => SUBJ.id === 'fish' && window.ROUTED === 'fishkey', null, {timeout: 15000}).catch(() => {});
    const f2 = await page();
    if (f2.hash !== '#fish/identify/key' || !f2.soon)
      ui.push(`${width}px Fish chosen on the Coral ID Key: ${JSON.stringify({...f2, text: ''})}`);
    await q.evaluate(() => (location.hash = '#coral/identify/key?form=B'));
    await q.waitForFunction(() => SUBJ.id === 'coral', null, {timeout: 15000}).catch(() => {});
    await q.waitForTimeout(400);
    const d = await page();
    if (d.subj !== 'coral' || !d.hash.startsWith('#coral/identify/key?form=B') || d.soon)
      ui.push(`${width}px a Coral ID Key link with Fish on: ${JSON.stringify({...d, text: ''})}`);
    // REE-211: the corals' Identify tile has no "soon" tag (their key is built).
    await q.evaluate(() => (location.hash = '#home'));
    await q.waitForSelector('#view .hsup', {timeout: 15000}).catch(() => {});
    const ct = await q.evaluate(() => {
      const d = [...document.querySelectorAll('#view .hsup .hs')].find(a => /Identify/.test(a.textContent));
      return {door: !!d, tag: !!d && /soon/i.test(d.textContent)};
    });
    if (!ct.door || ct.tag) ui.push(`${width}px Home's Identify tile, Coral on, has a "soon" tag: ${JSON.stringify(ct)}`);
    // A fish page linked straight (the subject prefix in the app's addresses): a new tab on a fish
    // address opens that page with Fish on screen.
    for (const [h, key] of [
      ['fish/practice/quiz', 'quiz'],
      ['fish/learn/' + C.SUBJECTS.find(x => x.id === 'fish').many, 'units']
    ]) {
      const q5 = await c5.newPage();
      await q5.goto(base + '#' + h);
      await q5.waitForFunction(k => window.ROUTED === k && SUBJ.id === 'fish', key, {timeout: 20000}).catch(() => {});
      const at = await q5.evaluate(() => ({subj: SUBJ.id, key: window.ROUTED, hash: location.hash}));
      if (at.subj !== 'fish' || at.key !== key || at.hash !== '#' + h) ui.push(`${width}px fish deep link #${h}: ${JSON.stringify(at)}`);
      await q5.close();
    }
    await c5.close();
  }
  // The admin's header with the subject switch fits one line on the narrowest phones, signed out (the Sign in pill shown)
  // and signed in: no sideways scroll at 320 and 360 px (the logotype steps aside there, app.css).
  for (const width of [320, 360]) {
    const c4 = await b.newContext({viewport: {width, height: 640}, serviceWorkers: 'block'});
    await c4.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c4.addInitScript(() => {
      try {
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-admin-vault', 'smoke');
      } catch (e) {}
    });
    const q = await c4.newPage();
    q.on('pageerror', e => errs.push(`${width}px narrow header: ${e.message}`));
    // Home: the header's control steps aside (Home's row is there), nothing wider than the screen.
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    const nh = await q.evaluate(() => ({
      hidden: getComputedStyle(document.getElementById('subjc')).visibility,
      row: !!document.querySelector('#view .hsubj [data-subj="fish"]'),
      over: document.documentElement.scrollWidth - innerWidth
    }));
    if (nh.hidden !== 'hidden' || !nh.row || nh.over > 0) ui.push(`${width}px admin header on Home: ${JSON.stringify(nh)}`);
    // Another page (Learn): the header's control.
    await q.evaluate(() => (location.hash = '#coral/learn/genera'));
    await q.waitForFunction(() => window.ROUTED === 'units' && document.querySelector('#view .gdiv'), null, {timeout: 15000});
    // Signed out, the two sides do not fit beside the Sign in pill: one chip with the subject on screen, one click to the
    // other ([data-flip]); signed in, the two sides.
    for (const signed of [false, true]) {
      const m = await q.evaluate(s => {
        document.getElementById('signb').hidden = s;
        const h = document.querySelector('header'),
          sw = document.querySelector('#subjc .subjsw'),
          fl = document.querySelector('#subjc [data-flip]'),
          c = [sw, fl].find(e => e && e.offsetParent),
          r = c && c.getBoundingClientRect();
        return {
          shown: c ? (c === sw ? 'switch' : 'flip:' + c.dataset.flip + ':' + c.getAttribute('aria-label')) : '',
          inLine: !!r && r.bottom <= h.getBoundingClientRect().top + h.offsetHeight,
          over: document.documentElement.scrollWidth - innerWidth
        };
      }, signed);
      if (m.shown !== (signed ? 'switch' : 'flip:fish:Subject: Corals. Switch to Fish') || !m.inLine || m.over > 0)
        ui.push(`${width}px admin header ${signed ? 'signed in' : 'signed out'}: ${JSON.stringify(m)}`);
    }
    await q.evaluate(() => (document.getElementById('signb').hidden = false));
    await q.click('#subjc [data-flip]');
    await q.waitForFunction(() => SUBJ.id === 'fish', null, {timeout: 15000}).catch(() => {});
    const fl = await q.evaluate(() => ({subj: SUBJ.id, flip: document.querySelector('#subjc [data-flip]').getAttribute('aria-label')}));
    if (fl.subj !== 'fish' || fl.flip !== 'Subject: Fish. Switch to Corals')
      ui.push(`${width}px one click on the narrow chip: ${JSON.stringify(fl)}`);
    await c4.close();
  }
  // Fish opening to a group (served so here, above): a player who is not the admin (no admin token; or the admin token in
  // ⚙ View: User), with Fish saved on this device
  // (chosen when the switch was on Home) and fish progress: the corals on screen, fish.json not even loaded, no subject
  // switch on Home, in the header, in ⚙ or in Tools, no fish emoji on the link to Tools; a switch or a link asking for
  // Fish keeps the corals; the saved choice and the fish progress stay as they were. 390 and 1280 px.
  for (const [width, user] of [
    [390, 'player'],
    [1280, 'player'],
    [1280, 'admin in View: User']
  ]) {
    const c6 = await b.newContext({viewport: {width, height: width < 600 ? 844 : 800}, serviceWorkers: 'block'});
    await c6.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    // Fish opens to all: closed to a player outside its group, checked on fish served with
    // open: 'group'.
    await c6.route(
      u => u.href.startsWith(base) && u.pathname === '/core.js',
      async r => {
        const res = await r.fetch(),
          t = await res.text();
        if (!t.includes("open: 'all'")) ui.push("core.js: no open: 'all' to set back to 'group'");
        await r.fulfill({response: res, body: t.replace("open: 'all'", "open: 'group'")});
      }
    );
    await c6.addInitScript(asUser => {
      try {
        if (!sessionStorage.getItem('fish-ra')) {
          sessionStorage.setItem('fish-ra', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
          localStorage.setItem('reefid-sync-fish-progress', JSON.stringify({t01: {ok: 4, ko: 1}}));
          if (asUser) {
            localStorage.setItem('reefid-admin-vault', 'smoke');
            localStorage.setItem('reefid-admin-view', 'user');
          }
        }
      } catch (e) {}
    }, user !== 'player');
    const q = await c6.newPage();
    q.on('pageerror', e => errs.push(`${width}px ${user}: ${e.message}`));
    const wide = async what => {
      const w = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (w > 0) ui.push(`${width}px ${user} ${what}: ${w}px wider than the screen`);
    };
    const look = () =>
      q.evaluate(() => ({
        subj: SUBJ.id,
        fish: !!TREEU,
        sw: document.querySelectorAll('[data-subj], .hsubj, #subjb, #subjset, .labsubj').length,
        // Every word on screen and in ⚙ (hidden but in the page) but the fish opt-in rows, hidden while the corals are on.
        words: /\bfish|beta\b|fishy/i.test(
          [...document.querySelectorAll('header, #view')]
            .map(e => {
              const c = e.cloneNode(true);
              c.querySelectorAll('[data-for]:not([data-for="coral"])').forEach(r => r.remove());
              return c.textContent;
            })
            .join(' ')
        ),
        badge: [...document.querySelectorAll('.labgo, .sections a[data-tab="lab"]')].some(a => a.dataset.badge)
      }));
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    const h = await look();
    if (h.subj !== 'coral' || h.fish || h.sw || h.words || h.badge) ui.push(`${width}px ${user}, Home: ${JSON.stringify(h)}`);
    await wide('Home');
    await q.evaluate(() => (location.hash = '#tools'));
    await q.waitForFunction(() => document.querySelector('#view .labhub'), null, {timeout: 30000});
    const t = await look();
    if (t.subj !== 'coral' || t.sw || t.words || t.badge) ui.push(`${width}px ${user}, Tools: ${JSON.stringify(t)}`);
    await wide('Tools');
    // Asked for anyway: a switch (an old page's button, the console), then the Learn and Practice pages.
    await q.evaluate(() => setSubject('fish'));
    for (const hash of ['units', 'quiz']) {
      await q.evaluate(x => (location.hash = '#' + x), addr(hash));
      await q.waitForTimeout(600);
      const g = await q.evaluate(() => ({
        subj: SUBJ.id,
        fish: !!TREEU,
        // the slate is the corals' units (coral:genus:Key since REE-256 step 6c; their records used to be the ones with no name of their own)
        units: slateGenera().every(n => /^coral:genus:/.test(n))
      }));
      if (g.subj !== 'coral' || g.fish || !g.units) ui.push(`${width}px ${user}, #${hash} after asking for Fish: ${JSON.stringify(g)}`);
    }
    const kept = await q.evaluate(() => ({
      saved: localStorage.getItem('reefid-sync-subject'),
      fp: JSON.parse(localStorage.getItem('reefid-sync-fish-progress') || '{}')['fish:family:Damselfishes'] // t01 stored before the switch, moved at load
    }));
    if (kept.saved !== '"fish"' || !kept.fp || kept.fp.ok !== 4)
      ui.push(`${width}px ${user}: saved Fish or fish progress lost ${JSON.stringify(kept)}`);
    await c6.close();
  }
  // (6b) Fish opens to a group (a group Pierre picks in the admin, not one site-wide switch),
  // on the real app with a sheet stub (nothing sent): a player who is not the admin signs in, the sheet's reply says they
  // are in the fish group: the Tools tile appears (without the admin's line) and Fish switches on. A load reply with
  // another group list closes it again: the app reloads on the corals, the saved choice kept. An older script (no groups
  // in its replies) leaves it closed; another account on the device is in no group.
  const grp = [];
  for (const old of [false, true]) {
    const c8 = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
    await c8.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    // Fish opens to all: the group, kept for a subject that opens to a group, on fish served
    // with open: 'group'.
    await c8.route(
      u => u.href.startsWith(base) && u.pathname === '/core.js',
      async r => {
        const res = await r.fetch(),
          t = await res.text();
        if (!t.includes("open: 'all'")) grp.push("core.js: no open: 'all' to set back to 'group'");
        await r.fulfill({response: res, body: t.replace("open: 'all'", "open: 'group'")});
      }
    );
    await c8.addInitScript(old => {
      try {
        if (!sessionStorage.getItem('fish-grp')) {
          sessionStorage.setItem('fish-grp', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
          localStorage.setItem('fish-groups', JSON.stringify(['fish']));
        }
      } catch (e) {}
      window.SHEET_STUB = (url, o) => {
        const g = JSON.parse(localStorage.getItem('fish-groups') || '[]'),
          reply =
            o && o.method === 'POST'
              ? {ok: true, log: true, rev: 2}
              : {ok: true, found: true, data: {'reefid-sync-coral-progress': '{}'}, rev: 1, hold: 0, holdIds: []};
        return Promise.resolve({json: () => Promise.resolve({...reply, ...(old ? {v: 45} : {v: 48, groups: g})})});
      };
    }, old);
    const q = await c8.newPage();
    q.on('pageerror', e => errs.push(`group${old ? ' (v45)' : ''}: ${e.message}`));
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    const t0 = await q.evaluate(() => !!document.querySelector('#view .hsubj'));
    if (t0) grp.push(`signed out: a subject row ${old ? '(v45)' : ''}`);
    await Promise.all([q.waitForNavigation(), q.evaluate(() => syncGet({name: 'Ana', pin: '1234'}).then(j => signIn('Ana', '1234', j)))]);
    await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    const t1 = await q.evaluate(() => {
      const t = document.querySelector('#view .hsubj');
      return {tile: !!t, admin: !!t && /Admin/.test(t.textContent), open: subjOpen(subjectOf('fish'))};
    });
    if (old) {
      if (t1.tile || t1.open) grp.push(`an older script (no groups): fish opened ${JSON.stringify(t1)}`);
      await c8.close();
      continue;
    }
    if (!t1.tile || t1.admin || !t1.open) grp.push(`in the fish group: the Home subject row ${JSON.stringify(t1)}`);
    // On Home, a change of the group redraws the subject row at once, both ways.
    for (const [g, want] of [
      [[], false],
      [['fish'], true]
    ]) {
      await q.evaluate(g => localStorage.setItem('fish-groups', JSON.stringify(g)), g);
      await q.evaluate(() => syncPull());
      const has = await q
        .waitForFunction(w => !!document.querySelector('#view .hsubj') === w, want, {timeout: 10000})
        .then(() => true)
        .catch(() => false);
      if (!has) grp.push(`on Home, group ${JSON.stringify(g)}: the subject row did not follow`);
    }
    await q.click('#view .hsubj [data-subj="fish"]');
    await q.waitForFunction(() => SUBJ.id === 'fish' && typeof TREEU === 'object' && TREEU, null, {timeout: 30000}).catch(() => {});
    if ((await q.evaluate(() => SUBJ.id)) !== 'fish') grp.push('in the fish group: Fish did not switch on');
    // Another account on this device: in no group.
    const other = await q.evaluate(() => {
      const a = store.get('reefid-account', null);
      store.set('reefid-account', {...a, name: 'Ben'});
      const o = subjOpen(subjectOf('fish'));
      store.set('reefid-account', a);
      return o;
    });
    if (other) grp.push("another account: in the first one's group");
    // Taken out of the group: the next load's reply closes Fish, the app reloads on the corals. One evaluate that awaits
    // nothing: the reload is waitForNavigation's to wait for (an evaluate still awaiting syncPull when the page goes loses
    // its context), and the switch to Fish above left a save planned 3 s on (syncSoon), which, landing between a group
    // change and a pull sent apart, would start the reload on its own under the next evaluate.
    await Promise.all([
      q.waitForNavigation({timeout: 15000}).catch(() => {}),
      q.evaluate(() => {
        localStorage.setItem('fish-groups', '[]');
        void syncPull();
      })
    ]);
    await q.waitForFunction(() => window.APP_READY, null, {timeout: 30000});
    const t2 = await q.evaluate(() => ({
      subj: SUBJ.id,
      saved: localStorage.getItem('reefid-sync-subject'),
      g: localStorage.getItem('reefid-groups')
    }));
    if (t2.subj !== 'coral' || t2.saved !== '"fish"') grp.push(`taken out of the group: ${JSON.stringify(t2)}`);
    await c8.close();
  }
  // (6c) Fish open to all (core.js SUBJECTS open: 'all'; core.js as it is): a player who is not the admin, signed out, sees the Corals | Fish row on Home (the beta tag kept),
  // switches to Fish, answers fish questions; a reload keeps Fish; signing in (the sheet's replies put them in no group)
  // keeps Fish open and the fish progress made signed out; Corals switches back.
  const all = [];
  {
    const c9 = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
    await c9.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c9.route(
      u => u.href.startsWith(base) && u.pathname === '/core.js',
      async r => {
        const res = await r.fetch(),
          t = await res.text();
        // Fish opens to all as it is, served unchanged.
        if (!t.includes("open: 'all'")) all.push('core.js: fish does not open to all');
        await r.fulfill({response: res, body: t});
      }
    );
    await c9.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-all')) {
          sessionStorage.setItem('fish-all', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
        }
      } catch (e) {}
      window.SHEET_STUB = (url, o) =>
        Promise.resolve({
          json: () =>
            Promise.resolve(
              o && o.method === 'POST'
                ? {ok: true, log: true, rev: 2, v: 48, groups: []}
                : {ok: true, found: true, data: {'reefid-sync-coral-progress': '{}'}, rev: 1, hold: 0, holdIds: [], v: 48, groups: []}
            )
        });
    });
    const q = await c9.newPage();
    q.on('pageerror', e => errs.push(`open to all: ${e.message}`));
    const ready = () => q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    await q.goto(base + '#home');
    await ready();
    const h0 = await q.evaluate(() => {
      const f = document.querySelector('#view .hsubj [data-subj="fish"]');
      return {admin: IS_ADMIN, open: subjOpen(subjectOf('fish')), btn: !!f, tag: !!(f && f.querySelector('.beta'))};
    });
    // fish out of beta: no beta tag on its button
    if (h0.admin || !h0.open || !h0.btn || h0.tag) all.push(`signed out, Home: ${JSON.stringify(h0)}`);
    await q.click('#view .hsubj [data-subj="fish"]');
    await q.waitForFunction(() => SUBJ.id === 'fish' && typeof TREEU === 'object' && TREEU, null, {timeout: 30000}).catch(() => {});
    await q.evaluate(() => go('quiz'));
    await q.waitForFunction(() => SUBJ.id === 'fish' && document.querySelector('#view .q'), null, {timeout: 15000}).catch(() => {});
    // Three fish answers (tests/answer.js: the right choice, or its name typed); cards closed on the way.
    await qa.install(q);
    const n = await q.evaluate(async SEL => {
      const until = async f => {
        for (let k = 0; k < 300 && !f(); k++) await new Promise(ok => setTimeout(ok, 10));
        return f();
      };
      for (let i = 0; i < 12 && answersSoFar() < 3; i++) {
        document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
        if (!document.querySelector('#view .q:not(.done)')) quizPhoto();
        // a Find the X's tiles counted in first (tests/answer.js smokeTiles: the photos' host is out of reach here)
        if (!(await until(() => (window.smokeTiles && smokeTiles(), document.querySelector(SEL))))) break;
        smokeAnswer();
        await until(() => document.querySelector('#view .q.done') && document.getElementById('next'));
        document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
        route();
      }
      return answersSoFar();
    }, qa.SEL);
    const fishP = () => q.evaluate(() => Object.keys(store.get(subjKey('fish', 'progress'), {}) || {}).sort());
    const p0 = await fishP();
    if (n < 3 || !p0.length) all.push(`signed out, the fish quiz: ${n} answers, fish progress ${JSON.stringify(p0)}`);
    await q.reload();
    await q.waitForFunction(() => window.APP_READY, null, {timeout: 30000});
    if ((await q.evaluate(() => SUBJ.id)) !== 'fish') all.push('signed out, reload: Fish not kept');
    await q.evaluate(() => go('home'));
    await ready();
    await Promise.all([q.waitForNavigation(), q.evaluate(() => syncGet({name: 'Ana', pin: '1234'}).then(j => signIn('Ana', '1234', j)))]);
    await ready();
    const s1 = await q.evaluate(() => ({
      subj: SUBJ.id,
      open: subjOpen(subjectOf('fish')),
      row: !!document.querySelector('#view .hsubj [data-subj="fish"]')
    }));
    const p1 = await fishP();
    if (s1.subj !== 'fish' || !s1.open || !s1.row) all.push(`signed in, in no group: ${JSON.stringify(s1)}`);
    if (!p0.every(k => p1.includes(k))) all.push(`signed in: the fish progress made signed out lost ${JSON.stringify([p0, p1])}`);
    await q.click('#view .hsubj [data-subj="coral"]');
    await q.waitForFunction(() => SUBJ.id === 'coral', null, {timeout: 15000}).catch(() => {});
    if ((await q.evaluate(() => SUBJ.id)) !== 'coral') all.push('Corals did not switch back');
    await c9.close();
  }
  return [...ui, ...grp, ...all];
}

async function mainScenarios(b, base, errs) {
  // Sync with two subjects, on the real app with a sheet stub (rule D1: window.SHEET_STUB, nothing sent):
  // (1) the sheet's opening hold is the corals': a pull with Fish on screen leaves the fish hold alone;
  // (2) signing in on a device that never played fish: the account's fish progress is the merge baseline, so the next
  //     sync does not add it again (10/2 stayed 10/2, was 20/4);
  // (3) a wink takes no planned question and leaves the Again / duel spacing alone;
  // (4) a genus sheet or a comparison opened with Fish chosen (Identify, the Coral ID Key) brings the corals on screen.
  const rv = [];
  {
    const c3 = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
    await c3.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c3.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-rv')) {
          sessionStorage.setItem('fish-rv', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
          localStorage.setItem('reefid-sync-fish-wink', '{"fish:family:Threshersharks":700}'); // the thresher, met here before signing in
        }
      } catch (e) {}
      // The sheet: the account (coral and fish progress), a hold of 5 on every load; saves recorded.
      const data = {
        'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 3, ko: 1}}),
        'reefid-sync-fish-progress': JSON.stringify({t01: {ok: 10, ko: 2}}),
        'reefid-sync-fish-wink': JSON.stringify({'fish:family:WhaleSharks': 300}) // the whale shark, shown on another device of the account
      };
      window.SAVES = [];
      window.SHEET_STUB = (url, o) => {
        const reply =
          o && o.method === 'POST'
            ? (SAVES.push(JSON.parse(o.body)), {ok: true, log: true, rev: 2})
            : {ok: true, found: true, data, rev: 1, hold: 5, holdIds: []};
        return Promise.resolve({json: () => Promise.resolve({...reply, v: 29})});
      };
    });
    const q = await c3.newPage();
    q.on('pageerror', e => errs.push(`sheet stub: ${e.message}`));
    const ready = () => q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
    await q.goto(base + '#home');
    await ready();
    // Sign in (the account found), as bindSync does after "Is it you?": the page reloads.
    await Promise.all([q.waitForNavigation(), q.evaluate(() => syncGet({name: 'Ana', pin: '1234'}).then(j => signIn('Ana', '1234', j)))]);
    await ready();
    await q.evaluate(() => syncPush());
    const r = await q.evaluate(() => ({
      subj: SUBJ.id,
      saved: JSON.parse(SAVES[SAVES.length - 1].data['reefid-sync-fish-progress'] || '{}')['fish:family:Damselfishes'],
      here: P['fish:family:Damselfishes'],
      fishHold: localStorage.getItem('reefid-fish-hold'),
      coralHold: localStorage.getItem('reefid-hold'),
      // The surprise shown on the other device and the one met here before signing in: both kept here
      // and in the save, so neither comes again for this player.
      wink: localStorage.getItem('reefid-sync-fish-wink'),
      winkSaved: SAVES[SAVES.length - 1].data['reefid-sync-fish-wink'],
      next: (() => {
        const W0 = WINK.AT.slice();
        WINK.AT.splice(0, 2, 0, 0);
        const L0 = P['~level'];
        P['~level'] = {...(L0 || {}), ok: 1000};
        stateBump();
        const w = winkDue();
        WINK.AT.splice(0, 2, ...W0);
        if (L0) P['~level'] = L0;
        else delete P['~level'];
        stateBump();
        return w && w.n;
      })()
    }));
    const both = w => JSON.stringify(JSON.parse(w || '{}')) === '{"fish:family:WhaleSharks":300,"fish:family:Threshersharks":700}';
    if (!both(r.wink) || !both(r.winkSaved) || r.next !== null)
      rv.push(`sign-in: a surprise met on another device or before signing in could come again ${JSON.stringify(r)}`);
    if (r.subj !== 'fish' || !r.saved || r.saved.ok !== 10 || r.saved.ko !== 2 || r.here.ok !== 10)
      rv.push(`sign-in on a device that never played fish: fish progress ${JSON.stringify(r)} (want 10/2)`);
    if (Number(r.fishHold || 0) !== 0 || Number(r.coralHold) !== 5)
      rv.push(`the sheet's hold went to the wrong subject: ${JSON.stringify(r)}`);
    // (3) A wink with questions planned and a mix-up queued: neither is taken.
    await q.evaluate(() => (location.hash = '#fish/practice/quiz'));
    await q.waitForSelector('#view .q');
    const w = await q.evaluate(
      () =>
        new Promise(ok => {
          document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
          topUp();
          setTimeout(() => {
            const L = pool().filter(n => introReady(n)),
              planned = NEXTQ;
            rematch = L.length > 1 ? [{pair: [L[0], L[1]], at: -10}] : [];
            twoAt = -Infinity;
            const rm = JSON.stringify(rematch);
            WINK.AT[0] = answersSoFar();
            delete WINKS[SUBJ.id];
            localStorage.removeItem('reefid-sync-fish-wink');
            quizPhoto();
            ok({
              wink: !!document.querySelector('#view .q.wink'),
              planned: !!planned,
              kept: NEXTQ === planned,
              rm: JSON.stringify(rematch) === rm
            });
          }, 500);
        })
    );
    if (!w.wink || !w.kept || !w.rm) rv.push(`a wink took a planned question or the spacing: ${JSON.stringify(w)}`);
    // (4) A coral genus sheet and a comparison with Fish chosen.
    for (const h of ['sheet-Acropora', 'cmp-Acropora|Montipora']) {
      await q.evaluate(() => setSubject('fish'));
      await q.evaluate(x => (location.hash = '#' + x), addr(h));
      await q.waitForTimeout(800);
      const g = await q.evaluate(() => ({
        subj: SUBJ.id,
        hash: location.hash,
        view: !!document.querySelector('#view h2, #view .gsheet, #view .cmp, #view [data-g]')
      }));
      if (g.subj !== 'coral' || g.hash !== '#' + addr(h)) rv.push(`#${h} with Fish chosen: ${JSON.stringify(g)}`);
    }
    // (5) Fish chosen by the player on a coral genus sheet: the fish page of the section, not straight back to corals.
    await q.evaluate(() => setSubject('fish'));
    await q.waitForTimeout(800);
    const ex = await q.evaluate(() => ({subj: SUBJ.id, hash: location.hash}));
    if (
      ex.subj !== 'fish' ||
      ex.hash !==
        '#' +
          C.routeOut(
            'units',
            C.SUBJECTS.find(s => s.id === 'fish')
          )
    )
      rv.push(`Fish chosen on a coral genus sheet: ${JSON.stringify(ex)}`);
    await c3.close();
  }
  // (6b) From the script that serves each subject's own opening hold (sync.js holdOf; Code.gs holdsInto_), each subject
  // takes its own from holds: the fish's here, the corals' under their key, the fish's in force on screen (model.js
  // HOLDS).
  {
    const c6 = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
    await c6.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c6.addInitScript(() => {
      const F = {t01: {ok: 10, ko: 2}};
      try {
        if (!sessionStorage.getItem('fish-holds')) {
          sessionStorage.setItem('fish-holds', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
          localStorage.setItem('reefid-sync-fish-progress', JSON.stringify(F));
          localStorage.setItem('reefid-account', JSON.stringify({name: 'Ana', pin: '1234', log: [], base: {}, fbase: F, srv: 1}));
        }
      } catch (e) {}
      const data = {
        'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 3, ko: 1}}),
        'reefid-sync-fish-progress': JSON.stringify(F)
      };
      const H = {hold: 5, holdIds: [], holds: {coral: {h: 5, ids: []}, fish: {h: 2, ids: []}}};
      // SHEET_FLOOR: core.js's, read when the app asks (after it has loaded).
      window.SHEET_STUB = (url, o) => {
        const reply = o && o.method === 'POST' ? {ok: true, log: true, rev: 3, ...H} : {ok: true, found: true, data, rev: 2, ...H};
        return Promise.resolve({json: () => Promise.resolve({...reply, v: SHEET_FLOOR})});
      };
    });
    const q = await c6.newPage();
    q.on('pageerror', e => errs.push(`holds: ${e.message}`));
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
    await q.evaluate(() => syncPush());
    const h = await q.evaluate(() => ({
      subj: SUBJ.id,
      on: HOLDS,
      fish: Number(localStorage.getItem('reefid-fish-hold')),
      coral: Number(localStorage.getItem('reefid-hold'))
    }));
    if (h.subj !== 'fish' || h.on !== 2 || h.fish !== 2 || h.coral !== 5)
      rv.push(`each subject's own hold from the sheet's holds: ${JSON.stringify(h)} (want fish 2 on screen and stored, corals 5)`);
    await c6.close();
  }
  // (7) A saved copy without fish keys (saved by an app from before fish) is not an empty fish record: the fish
  // progress synced before stays here and goes with the next save (never erased).
  {
    const c5 = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
    await c5.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c5.addInitScript(() => {
      const F = {t01: {ok: 10, ko: 2}};
      try {
        if (!sessionStorage.getItem('fish-old')) {
          sessionStorage.setItem('fish-old', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
          localStorage.setItem('reefid-sync-fish-progress', JSON.stringify(F));
          localStorage.setItem('reefid-account', JSON.stringify({name: 'Ana', pin: '1234', log: [], base: {}, fbase: F, srv: 1}));
        }
      } catch (e) {}
      window.SAVES = [];
      // Another device on an app from before fish saved the account since (revision 2): no fish key in the copy.
      const data = {'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 3, ko: 1}})};
      window.SHEET_STUB = (url, o) => {
        const reply =
          o && o.method === 'POST'
            ? (SAVES.push(JSON.parse(o.body)), {ok: true, log: true, rev: 3})
            : {ok: true, found: true, data, rev: 2};
        return Promise.resolve({json: () => Promise.resolve({...reply, v: 29})});
      };
    });
    const q = await c5.newPage();
    q.on('pageerror', e => errs.push(`old copy: ${e.message}`));
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && typeof TREEU === 'object' && TREEU, null, {timeout: 30000});
    await q.evaluate(() => syncPush());
    const o = await q.evaluate(() => ({
      here: (P['fish:family:Damselfishes'] || {}).ok,
      sent: SAVES.length
        ? (JSON.parse(SAVES[SAVES.length - 1].data['reefid-sync-fish-progress'] || '{}')['fish:family:Damselfishes'] || {}).ok
        : null
    }));
    if (o.here !== 10 || o.sent !== 10) rv.push(`a saved copy without fish keys erased the fish progress: ${JSON.stringify(o)}`);
    // (8) Tools › Type the family with Fish chosen: a fish family the player has met, in the fish's own words (Q437; the
    // form says Family; never a fish teaching id, "It was t01").
    await q.evaluate(() => (location.hash = '#tools/type'));
    await q.waitForSelector('#view .tyform', {timeout: 15000}); // answer.js: the Tools game, not a quiz question
    // The update notes due to this returning player come once the sync is over, over any page, and a page change closes
    // them unseen for 300 ms (progress.js recalcNotice): out of the way first, or one covers the click (a race CI won).
    const st = await settle(q);
    if (st) rv.push(`Type the family with Fish chosen: ${st}`);
    await q.click('#view .tyform [data-idk]'); // answer.js: the Tools game, not a quiz question
    const ty = await q.evaluate(() => ({
      subj: SUBJ.id,
      res: (document.querySelector('#tyres') || {}).textContent || '',
      // answer.js: the Tools game, not a quiz question
      label: document.querySelector('#view .tyform label').textContent
    }));
    if (ty.subj !== 'fish' || !/It was [A-Z][a-z]+/.test(ty.res) || /\bt\d\d\b/.test(ty.res) || ty.label !== 'Family')
      rv.push(`Type the family with Fish chosen: ${JSON.stringify(ty)}`);
    await c5.close();
  }
  // (6) fish.json cannot come at start-up: the app opens on the corals, nothing empty is kept, and
  // the next try loads the fish.
  {
    const c4 = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
    let fail = true;
    await c4.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c4.route(
      u => /\/fish\.json/.test(u.href),
      r => (fail ? r.fulfill({status: 404, body: ''}) : r.fallback())
    );
    await c4.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-fail')) {
          sessionStorage.setItem('fish-fail', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}'); // the fish welcome question answered
        }
      } catch (e) {}
    });
    const q = await c4.newPage();
    await q.goto(base + '#fish/practice/quiz');
    await q.waitForFunction(() => window.APP_READY, null, {timeout: 30000});
    // The start-up link to a fish page is tried again once the corals are on screen (app.js route: setSubject), which
    // holds the fish's load (TREEP) while fish.json is asked again; read once that try failed and the corals' page came,
    // so a load still on its way is not taken for one kept. A failed load kept would stay: the wait ends, the check fails.
    await q.waitForFunction(() => /^#coral\//.test(location.hash) && !TREEP, null, {timeout: 15000}).catch(() => {});
    const a = await q.evaluate(() => ({subj: SUBJ.id, fish: !!TREEU, cached: !!TREEP}));
    // A link to a fish page while fish.json still fails: the corals' page, never stuck on Loading.
    await q.evaluate(() => (location.hash = '#fish/practice/quiz'));
    await q
      .waitForFunction(() => location.hash === '#coral/practice/quiz' && window.ROUTED === 'quiz', null, {timeout: 15000})
      .catch(() => {});
    const dl = await q.evaluate(() => ({
      hash: location.hash,
      subj: SUBJ.id,
      routed: window.ROUTED,
      loading: /Loading/.test(document.getElementById('view').innerText)
    }));
    if (dl.hash !== '#coral/practice/quiz' || dl.subj !== 'coral' || dl.routed !== 'quiz' || dl.loading)
      rv.push(`a fish link while fish.json fails: ${JSON.stringify(dl)}`);
    fail = false;
    const b2 = await q.evaluate(() =>
      setSubject('fish').then(
        () => ({subj: SUBJ.id, n: slateGenera().length, all: TREEU.c1.length + TREEU.c2.length + TREEU.c3.length}),
        e => ({err: String(e && e.message)})
      )
    );
    if (a.subj !== 'coral' || a.fish || a.cached || b2.subj !== 'fish' || b2.n !== b2.all || b2.n < 40)
      rv.push(`fish.json failing at start-up: ${JSON.stringify(a)} then ${JSON.stringify(b2)}`);
    await c4.close();
  }
  // (11) Find the X: findTheX, above.
  const fx = [...(await findTheX(b, base, errs)), ...(await findTheXSpecies(b, base, errs))];
  // (22) The ultimate exam: ultimateExam, above.
  const ue = await ultimateExam(b, base, errs);
  // (13) Same or different?: sameDifferent, above.
  const sd = await sameDifferent(b, base, errs);
  // (14) Odd one out: oddOne, above.
  const oo = await oddOne(b, base, errs);
  // (15) Matrix: matrixGame, above.
  const mx = await matrixGame(b, base, errs);
  // (20) Down the tree: downTree, above.
  const dt = await downTree(b, base, errs);
  // (21) Life stages matched: lifeStages, above.
  const ls = await lifeStages(b, base, errs);
  // (16) Type the family, Blur reveal and the Look-alike web: labGames, above.
  const lg = await labGames(b, base, errs);
  // (17) The custom quiz: customQuiz, above.
  const cqz = await customQuiz(b, base, errs);
  // (18) The Look-alikes deck and Compare: lookAlikes, above.
  const la = await lookAlikes(b, base, errs);
  // (12) A cold first launch: coldHome, above.
  const cold = await coldHome(b, base, errs);
  // (10b) The names step on the welcome card: namesCard, above.
  const names = await namesCard(b, base, errs);
  // (10c) The basics offer closed unanswered comes back: basicsOfferBack, above.
  const basicsBack = await basicsOfferBack(b, base, errs);
  // (10) The fish welcome question (docs/FISH_PATH.md, core.js SUBJECTS start): a fish player who has
  // not answered it is asked on a card before the first fish question, in the fish words, the three answers forced; the
  // answer goes in the fish record only (reefid-sync-fish-start), the coral answer stays the corals'; "I'm new" offers no
  // basics module (no Fish basics yet): the quiz comes at once. Each answer sets the fish starting values (startV).
  const welcome = [];
  for (const pick of ['new', 'imr']) {
    const c7 = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
    await c7.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await c7.addInitScript(() => {
      window.keepBasicsOffer = true; // this check is about the offer
      try {
        if (!sessionStorage.getItem('fish-welcome')) {
          sessionStorage.setItem('fish-welcome', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke'); // the fish beta is the admin's only
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-coral-start', JSON.stringify({c: 'know', t: 1, at: 0, via: 'tour'}));
        }
      } catch (e) {}
    });
    const q = await c7.newPage();
    q.on('pageerror', e => errs.push(`welcome ${pick}: ${e.message}`));
    await q.goto(base + '#fish/practice/quiz');
    await q.waitForFunction(() => window.APP_READY && document.querySelector('.unlock.startq'), null, {timeout: 30000});
    const card = await q.evaluate(() => {
      const d = document.querySelector('.unlock.startq');
      return {
        subj: SUBJ.id,
        title: (d.querySelector('h2, h3, .ultitle') || {}).textContent || '',
        opts: [...d.querySelectorAll('[data-start]')].map(b => [b.dataset.start, b.querySelector('b').textContent]),
        q: !!document.querySelector('#view .q')
      };
    });
    const want = [
      ['imr', 'Yes'],
      ['new', 'No']
    ];
    if (
      card.subj !== 'fish' ||
      card.title !== 'Are you in IMR’s Research Assistant programme?' ||
      JSON.stringify(card.opts) !== JSON.stringify(want) ||
      card.q
    )
      welcome.push(`welcome card: ${JSON.stringify(card)}`);
    await q.click(`.unlock.startq [data-start="${pick}"]`);
    // Fish basics is offered to every new player, before the first cards, then the quiz; no names step at the welcome.
    await q
      .waitForFunction(() => document.querySelector('#view .q, .unlock.basicsq, .unlock.namesq'), null, {timeout: 15000})
      .catch(() => {});
    const after = await q.evaluate(() => ({
      fish: JSON.parse(localStorage.getItem('reefid-sync-fish-start') || 'null'),
      coral: JSON.parse(localStorage.getItem('reefid-sync-coral-start') || 'null'),
      p: startV().p,
      basics: !!document.querySelector('.unlock.basicsq'),
      names: !!document.querySelector('.unlock.namesq'),
      card: !!document.querySelector('.unlock.startq:not(.basicsq)'), // the question's card (the basics offer is one too)
      q: !!document.querySelector('#view .q')
    }));
    const v = await q.evaluate(c => startVars(c), pick);
    if (!after.fish || after.fish.c !== pick || after.fish.via !== 'member')
      welcome.push(`${pick}: the fish record ${JSON.stringify(after.fish)}`);
    if (!after.coral || after.coral.c !== 'know') welcome.push(`${pick}: the coral answer changed ${JSON.stringify(after.coral)}`);
    if (after.p !== v.p) welcome.push(`${pick}: the fish starting values ${JSON.stringify([after.p, v])}`);
    if (!after.basics || after.names || after.card || after.q) welcome.push(`${pick}: after the answer ${JSON.stringify(after)}`);
    // The offer is Fish basics, in the fish's words, its skip button exact, and it goes on to the first question.
    const offer = await q.evaluate(() => (document.querySelector('.unlock.basicsq') || {}).textContent || '');
    if (!/Start with Fish basics\?/.test(offer) || /coral/i.test(offer) || !offer.includes('Nah, I know it all already 😎'))
      welcome.push(`${pick}: the basics offer ${JSON.stringify(offer)}`);
    await q.click('.unlock.basicsq [data-skip]');
    await q
      .waitForFunction(() => document.querySelector('#view .q, .unlock.intro'), null, {timeout: 15000})
      .catch(() => welcome.push(`${pick}: skipping the offer does not go on`));
    await c7.close();
  }
  // (11) The fish beta invitation (progress.js subjHello, app.js UNITS hello.group: a card the player closes,
  // shown once, at a calm moment; while fish opens to a group, an invitation to test the fish beta, for the players of
  // that group only): a player who is not the admin, in the fish group (sheet stub,
  // nothing sent), settled on the corals, gets it once on Home, nothing else on screen; Later marks it seen, and it never
  // comes back; Try fish switches to Fish and opens its quiz. Never for a player outside the group, nor one who has played
  // fish already (marked seen, no card), nor a new player (not marked: it waits until they are settled). Fish open to all
  // (core.js as it is): the same invitation to a settled player, once, its own seen mark (hello.all).
  const hello = [];
  for (const who of ['later', 'try', 'closed', 'met', 'new', 'all']) {
    const c9 = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
    await c9.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    // Fish opens to all: 'all' serves core.js as it is; the group cases serve it with fish back to 'group'.
    await c9.route(
      u => u.href.startsWith(base) && u.pathname === '/core.js',
      async r => {
        const res = await r.fetch(),
          t = await res.text();
        if (!t.includes("open: 'all'")) hello.push('core.js: fish does not open to all');
        await r.fulfill({response: res, body: who === 'all' ? t : t.replace("open: 'all'", "open: 'group'")});
      }
    );
    await c9.addInitScript(who => {
      try {
        if (!sessionStorage.getItem('fish-hello')) {
          sessionStorage.setItem('fish-hello', '1');
          const s = (k, v) => localStorage.setItem(k, JSON.stringify(v));
          s('reefid-tour', 'done');
          s('reefid-board-told', 1);
          s('reefid-account', {name: 'Ana', pin: '1234'});
          s('reefid-groups', {n: 'Ana', g: who === 'closed' ? [] : ['fish']});
          s('reefid-sync-coral-start', {c: 'imr', t: 1});
          if (who !== 'new') s('reefid-sync-coral-progress', {'~level': {ok: 30, ko: 10}, Acropora: {ok: 5, ko: 1, h: '110111'}});
          if (who === 'met') s('reefid-sync-fish-start', {c: 'new', t: 1});
        }
      } catch (e) {}
      window.SHEET_STUB = (url, o) => {
        const g = (JSON.parse(localStorage.getItem('reefid-groups') || 'null') || {g: []}).g,
          reply =
            o && o.method === 'POST' ? {ok: true, log: true, rev: 2} : {ok: true, found: true, data: {}, rev: 1, hold: 0, holdIds: []};
        return Promise.resolve({json: () => Promise.resolve({...reply, v: 48, groups: g})});
      };
    }, who);
    const q = await c9.newPage();
    q.on('pageerror', e => errs.push(`hello ${who}: ${e.message}`));
    await q.goto(base + '#home');
    await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
    // The announcement cards a returning player may have due at start-up (recalculations: never held, rule D6) come
    // first; the invitation waits for a calm Home, here the next one. Not a fixed wait: start-up says when its cards are
    // settled (progress.js window.CARDS_SAID, which waits for subjHello's calm moment too), the other cards are closed,
    // and once Home is drawn again the invitation is decided: on screen, or not shown.
    let st = await said(q);
    if (!st && (await q.$('.unlock:not(.hello)'))) {
      st = await settle(q, '.hello');
      await q.evaluate(() => route());
      st = st || (await said(q));
    }
    if (st) hello.push(`${who}: ${st}`);
    const shown = await q.evaluate(() => !!document.querySelector('.unlock.hello'));
    const seen = () => q.evaluate(k => localStorage.getItem(k), who === 'all' ? 'reefid-fish-hello-all' : 'reefid-fish-hello-group');
    if (who === 'closed' || who === 'met' || who === 'new') {
      if (shown) hello.push(`${who}: the card showed`);
      const s = await seen();
      if (who === 'met' ? !s : s) hello.push(`${who}: seen mark ${s}`);
      await c9.close();
      continue;
    }
    // Fish out of beta: open to all, no fish invitation (another subject's may come).
    if (who === 'all') {
      const t = await q.evaluate(() => (document.querySelector('.unlock.hello h3') || {}).textContent || '');
      if (t === 'Test the fish beta') hello.push('all: the fish invitation showed, fish out of beta');
      await c9.close();
      continue;
    }
    if (!shown) {
      hello.push(`${who}: no card on Home`);
      await c9.close();
      continue;
    }
    const card = await q.evaluate(() => {
      const d = document.querySelector('.unlock.hello');
      return {
        n: document.querySelectorAll('.unlock').length,
        title: d.querySelector('h3').textContent,
        btns: [...d.querySelectorAll('[data-b]')].map(b => b.textContent),
        med: d.querySelector('.ulmed').textContent
      };
    });
    if (card.n !== 1 || card.title !== 'Test the fish beta' || JSON.stringify(card.btns) !== '["Try fish","Later"]' || card.med !== '🐟')
      hello.push(`${who}: the card ${JSON.stringify(card)}`);
    await q.click(`.unlock.hello [data-b="${who === 'try' ? 1 : 2}"]`);
    if (!(await seen())) hello.push(`${who}: not marked seen`);
    if (who === 'try') {
      const on = await q
        .waitForFunction(() => SUBJ.id === 'fish' && location.hash === hr('quiz'), null, {timeout: 15000})
        .then(() => true)
        .catch(() => false);
      if (!on) hello.push(`try: ${JSON.stringify(await q.evaluate(() => [SUBJ.id, location.hash]))}`);
    } else {
      // Never again: back to Home, a reload.
      await q.reload();
      await q.waitForFunction(() => window.APP_READY && document.querySelector('#view .home-page'), null, {timeout: 30000});
      const st = await said(q);
      if (st) hello.push(`${who}: after a reload, ${st}`);
      if (await q.evaluate(() => !!document.querySelector('.unlock.hello'))) hello.push(`${who}: shown again`);
    }
    await c9.close();
  }
  // The admin's ⚑ "Bad photo" flag on a fish quiz photo, as on a coral one (flag.js, one brick for every subject): a
  // phone (no hover: the flag goes by itself on the question's photo), the photos
  // answered by a stand-in (every outside host: iNaturalist, FishBase, R2). A tap records the fish photo by its photo id
  // (core.js treePid), its subject, its unit and where it was seen.
  const flag = [];
  {
    const stand = fs.readFileSync(require('./photostub.js')(ROOT).stand['-s']);
    const cf = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, serviceWorkers: 'block'});
    await cf.route(
      u => !u.href.startsWith(base),
      r => (r.request().resourceType() === 'image' ? r.fulfill({contentType: 'image/webp', body: stand}) : r.abort())
    );
    await cf.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('fish-flag')) {
          sessionStorage.setItem('fish-flag', '1');
          localStorage.setItem('reefid-tour', '"done"');
          localStorage.setItem('reefid-admin-vault', 'smoke');
          localStorage.setItem('reefid-sync-subject', '"fish"');
          localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}');
        }
      } catch (e) {}
    });
    const q = await cf.newPage();
    q.on('pageerror', e => errs.push(`flag: ${e.message}`));
    await q.goto(base + '#fish/practice/quiz');
    await q.waitForFunction(() => window.APP_READY && SUBJ.id === 'fish' && document.querySelector('#view .qph img'), null, {
      timeout: 30000
    });
    for (let i = 0; i < 8 && (await q.$('.unlock')); i++) await q.click('.unlock .next:not(.sec)');
    const shown = await q
      .waitForFunction(
        () => {
          const f = document.querySelector('.pflag'),
            im = document.querySelector('#view .qph img');
          if (!f || f.hidden || !im) return false;
          const a = f.getBoundingClientRect(),
            r = im.getBoundingClientRect();
          return a.top >= r.top && a.bottom <= r.bottom && a.right <= r.right + 1 && a.left >= r.left;
        },
        null,
        {timeout: 15000}
      )
      .then(() => true)
      .catch(() => false);
    if (!shown) flag.push('no ⚑ on the fish quiz photo');
    else {
      await q.tap('.pflag');
      const rec = await q.evaluate(() => {
        const im = document.querySelector('#view .qph img'),
          L = JSON.parse(localStorage.getItem('reefid-photo-flags') || '[]'),
          x = L[L.length - 1] || {};
        return {
          n: L.length,
          x,
          id: treePid(im.dataset.f),
          file: im.dataset.f,
          holds: !!(x.unit && GX(x.unit) && GX(x.unit).views.wide.some(p => p.f === im.dataset.f))
        };
      });
      if (
        rec.n !== 1 ||
        rec.x.s !== 'fish' ||
        rec.x.f !== rec.id ||
        rec.x.file !== rec.file ||
        !rec.holds ||
        !/quiz · level/.test(rec.x.where)
      )
        flag.push('the fish flag recorded: ' + JSON.stringify(rec));
    }
    await cf.close();
  }
  // A fish record still under the former moving average (s.pg), on a link straight to a tier-2 page with data.json late:
  // the quiz tier then runs before the data is in (app.js need at start-up), and model.js domRecalcAll read GX before
  // DATA existed ("reading 'gen'"); with fish.json in between, fishLoad's own call threw too and the app fell
  // back to the corals. The rebuild waits for the data (app.js start-up) and gives the same bar as a plain load.
  const early = [];
  {
    const OLD = {'fish:family:Damselfishes': {ok: 6, ko: 2, h: '11011101', streak: 3, pg: 0.4}};
    const run = async (hash, hold) => {
      const c = await b.newContext({viewport: {width: 390, height: 800}, serviceWorkers: 'block'});
      await c.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await c.addInitScript(old => {
        try {
          if (!sessionStorage.getItem('fish-early')) {
            sessionStorage.setItem('fish-early', '1');
            localStorage.setItem('reefid-tour', '"done"');
            localStorage.setItem('reefid-admin-vault', 'smoke');
            localStorage.setItem('reefid-sync-subject', '"fish"');
            localStorage.setItem('reefid-sync-fish-start', '{"c":"new","t":1}');
            localStorage.setItem('reefid-sync-fish-progress', JSON.stringify(old));
          }
        } catch (e) {}
      }, OLD);
      const q = await c.newPage(),
        pe = [];
      q.on('pageerror', e => pe.push(e.message));
      // Held until the page shows model.js has run (and, for fish.json first, until the fish data is in: TREERAW; the units
      // themselves wait for the first build, which needs data.json): the order of a slow line, without a fixed wait. A wait
      // that fails is a failure, never a file released early.
      const after = (what, arg) =>
        q
          .waitForFunction(what, arg, {timeout: 30000, polling: 50})
          .catch(e => early.push(`${hash}: a held file released early (${String(e.message).split('\n')[0]})`));
      if (hold.fish)
        await c.route(/\/fish\.json/, async r => {
          await after(() => typeof domRecalcAll === 'function');
          await r.continue();
        });
      if (hold.data)
        await c.route(/\/data\.json/, async r => {
          await after(fish => typeof domRecalcAll === 'function' && (!fish || !!TREERAW), !!hold.fish);
          await r.continue();
        });
      await q.goto(base + hash);
      const ready = await q
        .waitForFunction(() => window.APP_READY, null, {timeout: 30000})
        .then(() => true)
        .catch(() => false);
      const r = await q.evaluate(() => ({
        subj: SUBJ.id,
        rec: (JSON.parse(localStorage.getItem('reefid-sync-fish-progress') || '{}') || {})['fish:family:Damselfishes'] || {}
      }));
      await c.close();
      return {ready, pe, subj: r.subj, pg: r.rec.pg, ds: r.rec.ds};
    };
    const ref = await run('', {});
    if (!ref.ready || ref.pe.length || ref.subj !== 'fish' || typeof ref.ds !== 'number' || ref.pg !== undefined)
      early.push('the old fish record on a plain load: ' + JSON.stringify(ref));
    for (const [hash, hold] of [
      ['#fish/practice/quiz', {data: 1}],
      ['#fish/progress', {data: 1}],
      ['#fish/practice/quiz', {data: 1, fish: 1}]
    ]) {
      const x = await run(hash, hold);
      if (!x.ready || x.pe.length || x.subj !== 'fish' || x.pg !== undefined || x.ds !== ref.ds)
        early.push(
          `the old fish record, ${hash} with ${Object.keys(hold).join(' and ')} late: ${JSON.stringify(x)}, a plain load ${ref.ds}`
        );
    }
  }
  return [
    ...rv,
    ...fx,
    ...ue,
    ...sd,
    ...oo,
    ...mx,
    ...dt,
    ...ls,
    ...lg,
    ...cqz,
    ...la,
    ...cold,
    ...welcome,
    ...names,
    ...basicsBack,
    ...hello,
    ...flag,
    ...early
  ];
}

const SCENARIOS = {quiz: quizAndProgress, access: uiAndAccess, main: mainScenarios, fresh: freshPlayers, memory: memoryGame};
const PARTS = Object.keys(SCENARIOS);

function fishParts() {
  return slot.parts(PARTS, {main: ['main'], fresh: ['fresh', 'quiz', 'access', 'memory']});
}

async function runFishScenarios(run, execute) {
  for (const name of run) await execute(name, SCENARIOS[name]);
}

async function smoke() {
  const run = fishParts();
  const {chromium} = require('./calm.js'); // Playwright; contexts in reduced motion by default
  await slot('fish.smoke');
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch();
  const fails = [],
    errs = [];
  await runFishScenarios(run, async (name, scenario) => {
    const start = performance.now();
    try {
      fails.push(...(await scenario(b, base, errs)));
    } catch (err) {
      fails.push(`${name}: ${err.stack || err}`);
    }
    console.log(`fish.smoke part ${name}: ${((performance.now() - start) / 1000).toFixed(1)} s`);
  });
  if (errs.length) fails.push('page errors: ' + errs.join(' | '));
  await done(b, fails, run);
}

module.exports = {fishParts, runFishScenarios};
if (require.main === module)
  smoke().catch(e => {
    console.error(e);
    process.exit(1);
  });
