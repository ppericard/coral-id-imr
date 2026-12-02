const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  zlib = require('zlib');
const {chromium} = require('./calm.js'); // playwright; contexts in reduced motion by default
const slot = require('./slot.js');
const qa = require('./answer.js'); // waits for and answers the question on screen, whatever its format
const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};
let SWV = 0;
// Test 13: the deploy's build number this server stamps into index.html (<meta name="build">, tools/stamp_versions.py;
// a local copy has none), 0 for none.
let BUILD = 0;
// Every request for admin.html that reached this server, with the time it came and the time it was answered: printed
// with the pending list if the admin page of test 9 never reaches DOMContentLoaded (did the worker's fetch get here?).
const ADMIN_HITS = [];
// Files this server holds without an answer while HOLD matches their path (test 9: data/cand.json never answers), answered
// with nothing when the test ends. The server holds them, not a Playwright route: see test 9.
let HOLD = null;
const HELD = [];
// Test 14 (REE-340): while CACHE is set every file but the page itself is served as a CDN serves it: a one-hour HTTP cache
// (a second visit, a second fetch of a photo: real cache hits, transferSize 0) and an ETag (what the app fetches with a
// revalidation, data.json and the curation, is answered 304: headers only, no sample of the line).
let CACHE = false;
const cached = (u, body) =>
  CACHE && u !== '/' && u !== '/index.html'
    ? {'Cache-Control': 'max-age=3600', ETag: `"${require('crypto').createHash('md5').update(body).digest('hex')}"`}
    : {};
// Test 6b (REE-339): the files this server answers 503 while FAIL matches their path (the fish datasets), and every
// request it cuts off while OFFLINE is set (the line is down: the page and the service worker both see it).
let FAIL = null,
  OFFLINE = false;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (OFFLINE) return void req.socket.destroy();
  if (FAIL && FAIL.test(u)) {
    res.writeHead(503);
    return void res.end();
  }
  if (HOLD && HOLD.test(u)) return void HELD.push(res);
  if (u === '/admin.html') {
    const hit = {url: req.url, at: Date.now(), done: 0};
    ADMIN_HITS.push(hit);
    res.on('finish', () => (hit.done = Date.now()));
  }
  if (!f.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end();
  }
  fs.readFile(f, (e, b) => {
    if (e) {
      res.writeHead(404);
      return res.end();
    }
    const type = TYPES[path.extname(f)] || 'application/octet-stream',
      body =
        u === '/sw.js' && SWV
          ? Buffer.from(b + `\n// deploy ${SWV}\n`) // test 9: a new deploy changes sw.js
          : /^\/(index\.html)?$/.test(u) && BUILD
            ? Buffer.from(String(b).replace('<meta charset="utf-8">\n', `<meta charset="utf-8">\n<meta name="build" content="${BUILD}">\n`))
            : b;
    // Text files gzipped when the browser accepts it, as the real host serves them (GitHub Pages): on the throttled
    // lines below, the start-up time is what a player waits, not what an uncompressed data.json would cost.
    const head = cached(u, body);
    if (head.ETag && req.headers['if-none-match'] === head.ETag) {
      res.writeHead(304, head);
      return res.end();
    }
    if (/^(text\/|application\/(json|manifest)|image\/svg)/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      res.writeHead(200, {'Content-Type': type, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', ...head});
      return res.end(zlib.gzipSync(body));
    }
    res.writeHead(200, {'Content-Type': type, ...head});
    res.end(body);
  });
});

// Poor connections (the app stays fluid on the connections common in the Philippines). Checks:
// 1. Start-up with a kept curation never waits for curation.json (here it never answers).
// 2. The next quiz question is chosen and its photos fetched during the feedback; Next shows that very question.
// 3. A game photo whose full size keeps failing falls back to its 480 px version; when both fail, the question offers
//    another one.
// 4. The leaderboard shows the copy kept on the device at once while the sync script is slow.
// 5. Leaving a page drops its photos still loading.
// 6. The service worker installs even when each app file fails once (retried at install).
// 6b. A first install of a coral player succeeds and takes over although every fish dataset answers 503: the coral
//    shell is all in the cache and a coral question prepared online is shown offline with its photos; fish says it is
//    not available until its data arrives, then loads, is kept, and opens offline on the next visit (REE-339).
// 6c. A first install while the fish datasets answer: the three are in the cache for a device that never opened fish, and its
//    first switch to fish, offline, works.
// 9. A new version reloads the page by itself at the next page change; a local copy sends nothing to the sheet.
// 8. Start-up recovers when its scripts, stylesheet and data.json fail once (loader retries, getR).
// 7. Photo sizes follow the box, the screen density and the Photo quality setting (Auto, Saver, Full); thumbnails 240 px.
//    Auto is Saver on a line the app measures as slow, and Saver never moves a shown photo to a bigger file.
// 10. Load order (index.html tiers): Home shows before My progress and the Tools files are asked for, the quiz files come
//    before My progress, which comes before the Tools; a link straight to #quiz, #coral/progress or #lab on a first visit works.
// 11. A local copy asks the sheet nothing, reads included, on any host name (a browser driven by a program anywhere).
// 13. A page no service worker controls (none in the browser, or blocked) gets a new version from the deployed page's
//    build number, at the next page change, never in the middle of a question.
// 12. Photos are read from R2 (core.js PHOTO_BASE), the ones with an online original from R2 only (no copy in img/ since
//    step 2 of Photos out of the repo, the admin's crop previews too); R2 out of reach, they come from their online
//    original or the site at once (page and service worker), and the worker keeps them offline under either address;
//    R2 switched off (PHOTO_BASE ''), from their online original or the site.
// 14. Auto photo quality follows the line (REE-340): fast then slow in one visit, a slow launch from the HTTP cache (a cache
//    hit is no sample), slow then fast, over local mirror photos; the explicit Full and Saver choices stay as chosen.
// Speed numbers are measured by tools/perf.js, not here. Locally: node tests/net.smoke.js
(async () => {
  await slot('net.smoke');
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const fails = [];
  // The first-encounter card (quiz.js introShow) would cover the quiz in the checks that are not about it: every slate
  // genus (Millepora too, app.js BENTHIC) starts as met on a card, except in a context opened with {intro: true}; the
  // bonus genera offer that then comes (every slate genus met) is answered "Not now" (Q.bon false).
  const INTROS = JSON.stringify(Object.fromEntries([...Object.keys(require('../data.json').gen), 'Millepora'].map(n => [n, [0, 1]])));
  const introsOn = br => {
    const ctxNew = br.newContext.bind(br);
    br.newContext = async ({intro, ...o} = {}) => {
      const c = await ctxNew(o);
      if (!intro)
        await c.addInitScript(s => {
          try {
            localStorage.getItem('reefid-sync-coral-intro') || localStorage.setItem('reefid-sync-coral-intro', s);
            localStorage.getItem('reefid-sync-coral-quiz') || localStorage.setItem('reefid-sync-coral-quiz', '{"bon":false}');
          } catch (e) {}
        }, INTROS);
      return c;
    };
    return br;
  };
  const b = introsOn(await chromium.launch());
  // iNaturalist and R2 answering from the local files (tests/photostub.js; every outside host is cut off, no test reaches
  // them). Once R2 fails, a photo with an online original is read from it (core.js photoAway), as a
  // photo still remote (r: 1) always is: each address asked is counted in INAT. A photo that lives on R2 only (Photos
  // out of the repo, step 2: no file in the checkout) is answered with a stand-in at the same size.
  const INAT = [],
    STUB = require('./photostub.js')(ROOT);
  const anyS = () => fs.readdirSync(path.join(ROOT, 'img')).find(f => f.endsWith('-s.webp'));
  // The lecture photos traced to their original (R2 only, no img/ file) fall back to Corals of the World's file: stood in
  // for here too, else a question that draws one shows no photo and the check fails by the draw.
  const inatLocal = async ctx => {
    await STUB.inat(ctx, INAT);
    await STUB.cotw(ctx);
  };
  const R2 = require('../core.js').PHOTO_BASE;
  const fromR2 = ctx => STUB.r2(ctx);
  const ctxOf = async (opts = {}) => {
    const ctx = await b.newContext({viewport: {width: 390, height: 800}, deviceScaleFactor: opts.dpr || 1, serviceWorkers: 'block'});
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('reefid-tour', '1');
        localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
      } catch (e) {}
    });
    await ctx.route(
      u => !u.href.startsWith(base),
      async r => {
        if (/script\.google/.test(r.request().url()) && opts.slowScript) return; // never answers
        return r.abort();
      }
    );
    if (opts.inat !== false) await inatLocal(ctx);
    if (opts.hangCuration) await ctx.route(base + 'curation-play.json', () => {}); // never answers (the app's copy: tools/curplay.py)
    if (opts.failFull) {
      await ctx.route(/\/img\/[^/]+(?<!-s)\.webp/, r => r.abort('connectionreset'));
      // An iNaturalist photo (r: 1, app.js img()): its bigger file ('large') fails too and its 480 px one
      // ('medium') answers, here with a local 480 px file (every other host is cut off).
      const small = fs.readFileSync(
        path.join(
          ROOT,
          'img',
          fs.readdirSync(path.join(ROOT, 'img')).find(f => f.endsWith('-s.webp'))
        )
      );
      await ctx.route(/inaturalist-open-data\.s3\.amazonaws\.com\/photos\/\d+\/(large|medium)\./, r =>
        /\/large\./.test(r.request().url()) ? r.abort('connectionreset') : r.fulfill({contentType: 'image/webp', body: small})
      );
    }
    if (opts.failAll) await ctx.route(/\/img\/.*\.webp/, r => r.abort('connectionreset'));
    const p = await ctx.newPage(),
      errs = [];
    p.on('pageerror', e => errs.push(e.message));
    return {ctx, p, errs};
  };
  const ready = p =>
    p.waitForFunction(() => window.APP_READY && !/Loading/.test(document.getElementById('view').innerText), null, {timeout: 20000});

  // 1 + 2: kept curation, then plan and preload.
  {
    const {ctx, p, errs} = await ctxOf();
    await p.goto(base + '#coral/practice/quiz');
    await ready(p);
    await p.close();
    await ctx.route(base + 'curation-play.json', () => {});
    const p2 = await ctx.newPage();
    p2.on('pageerror', e => errs.push(e.message));
    const t = Date.now();
    await p2.goto(base + '#coral/practice/quiz');
    await ready(p2).catch(() => fails.push('Start-up waited for curation.json although a copy was kept'));
    if (Date.now() - t > 10000) fails.push(`Start-up with a kept curation took ${Date.now() - t} ms`);
    for (let i = 0; i < 3; i++) {
      await qa.ready(p2);
      await p2.evaluate(() => smokeAnswer(false));
      await p2
        .waitForFunction(() => typeof NEXTQ !== 'undefined' && NEXTQ && NEXTQ.args, null, {timeout: 5000})
        .catch(() => fails.push('No next question planned during the feedback'));
      // The same photos (by name: data-f, quiz.js), each in one of its files. The size is chosen when it shows (the box,
      // the line measured, Saver): an iNaturalist photo (not downloaded: r: 1) is its 'medium' file for 480 px and
      // 'large' otherwise, names resized() leaves alone, so resized(…, '') cannot be compared. The host is chosen when it
      // shows too: R2 is cut off here, and about a second after the first R2 failures (core.js photoRetry: one more try
      // PHOTO_RETRY ms later; app.js R2_OUT photos) the page reads its photos from their online original or the site (app.js AWAY). Planned
      // while R2 was still on and shown after, the same file comes from elsewhere than the R2 address read with the plan.
      // Each file is taken under both: without the R2 base (core.js photoLocal) and where it goes once R2
      // failed (core.js photoAway); check 12 is about which host.
      const want = await p2.evaluate(() =>
        NEXTQ && NEXTQ.args
          ? NEXTQ.args[4].shown.map(x => ({
              f: x.f,
              files: [img(x, 's'), img(x, 'm'), img(x, '')].flatMap(u => [photoLocal(u), photoAway(u, photoLook)])
            }))
          : []
      );
      await p2.evaluate(() => document.querySelectorAll('.unlock .next, .achpop').forEach(x => x.click && x.click()));
      await p2.click('#next');
      const got = await p2.evaluate(() =>
        [...document.querySelectorAll('#view .qstage img')].map(i => ({
          f: i.dataset.f,
          u: photoLocal(i.getAttribute('src').replace(/#.*$/, ''))
        }))
      );
      if (!want.length || got.length !== want.length || want.some((w, k) => got[k].f !== w.f || !w.files.includes(got[k].u)))
        fails.push(`Next did not show the planned question (${want.map(w => w.f)} vs ${got.map(g => `${g.f} ${g.u}`)})`);
    }
    // A curation rebuild (Pierre published while the tab was open) drops the planned question: it could show a photo
    // the new curation excludes or moves.
    if (!(await p2.evaluate(() => (planNext('quiz'), build(), NEXTQ === null))))
      fails.push('A planned question survived a curation rebuild');
    if (errs.length) fails.push('Plan: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 3a. The bigger file failing: falls back to the 480 px version.
  {
    const {ctx, p, errs} = await ctxOf({failFull: true, dpr: 2}); // 2x: the 960 px file, not the 480 px one
    await p.goto(base + '#coral/practice/quiz');
    await ready(p);
    // A lecture photo kept only on R2 falls back to its online original (a Corals of the World file, stubbed): the
    // failure injection never touches it, so it has no smaller version to fall back to; it only has to load. So does a
    // turned one (data.json ro), shown as its original cut and turned in a canvas (app.js turnSet: a blob: picture).
    await p
      .waitForFunction(
        () =>
          [...document.querySelectorAll('#view .qstage img')].every(
            i =>
              (i.dataset.low ||
                /^https:\/\/www\.coralsoftheworld\.org\//.test(i.currentSrc) ||
                (/^blob:/.test(i.currentSrc) && (r => r && !r.r && [90, 180, 270].includes(+r.ro))(photoLook(i.dataset.f)))) &&
              i.complete &&
              i.naturalWidth > 0
          ),
        null,
        {timeout: 15000}
      )
      .catch(() => fails.push('A failing full-size game photo did not fall back to its small version'));
    if (errs.length) fails.push('Fallback: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 3b. Everything failing (R2, the online originals, the site): another question is offered, nothing counted, no answer
  // taken, and each photo frame shows the "photo missing" tile (app.js noPhoto).
  {
    const {ctx, p, errs} = await ctxOf({failAll: true, inat: false});
    await p.goto(base + '#coral/practice/quiz');
    await ready(p);
    const n0 = await p.evaluate(() => answersSoFar());
    await p.waitForSelector('#qfail button', {timeout: 15000}).catch(() => fails.push('No "Another question" when the photos cannot load'));
    if (await p.$('#qfail button')) {
      // With none of its photos shown, the question takes no answer (one given to the blank
      // frame would count); its note is on the question's one screen, its frame a plain tile (no broken-image icon).
      // Every photo of the question settled first (each one gives up after its retries and its 480 px file): a second
      // photo can still be trying when the note comes.
      await p
        .waitForFunction(() => [...document.querySelectorAll('#view .qstage img')].every(i => i.classList.contains('fail')), null, {
          timeout: 20000
        })
        .catch(() => {});
      const st = await p.evaluate(() => {
        const n = document.getElementById('qfail').getBoundingClientRect(),
          at = document.elementFromPoint(n.left + 4, n.top + n.height / 2);
        return {
          // answer.js: every control counted
          open: [...document.querySelectorAll('#view [data-c], #view [data-w], #view .tyform input')].filter(b => !b.disabled).length,
          seen: !!at && !!at.closest('#qfail'),
          icon: [...document.querySelectorAll('#view .qstage img')].filter(i => getComputedStyle(i).visibility !== 'hidden').length,
          figs: [...document.querySelectorAll('#view .qstage .qph')].map(f => Math.round(f.getBoundingClientRect().height)),
          // The "photo missing" tile over every frame whose photo gave up: drawn (an SVG at least 40 px wide), on screen.
          tiles: [...document.querySelectorAll('#view .qstage .qph')].map(f => {
            const t = f.querySelector('.nophoto svg'),
              r = t && t.getBoundingClientRect();
            return !!r && r.width >= 40 && getComputedStyle(f.querySelector('.nophoto')).visibility === 'visible';
          })
        };
      });
      if (st.open) fails.push(`A question with no photo shown still took answers (${st.open} open)`);
      if (!st.seen) fails.push('The note "A photo did not load" is not in view');
      if (st.icon) fails.push(`A question photo that did not load shows a broken-image frame (${st.icon})`);
      if (!st.tiles.length || !st.tiles.every(Boolean))
        fails.push(`A question photo that did not load shows no "photo missing" tile (${st.tiles})`);
      if (!st.figs.length || st.figs.some(h => h < 150)) fails.push(`The question stage collapsed: ${st.figs}`);
      // answer.js: a closed answer tried
      const b1 = await p.$('#view [data-c]');
      if (b1) await b1.click({force: true}).catch(() => {});
      // answer.js: a closed answer tried
      await p.keyboard.press('1');
      if ((await p.evaluate(() => answersSoFar())) !== n0) fails.push('An answer to a question with no photo shown counted');
      // A photo of the question that comes later opens the answers again: the hint if the question has one, else one
      // added as the hint is (the hint, added after the answers closed, must not leave them closed).
      await ctx.unroute(/\/img\/.*\.webp/);
      await inatLocal(ctx);
      if (await p.$('#hintb')) await p.click('#hintb');
      else
        await p.evaluate(src => {
          const st = document.querySelector('#view .qstage');
          st.insertAdjacentHTML('beforeend', `<figure class="qph"><img src="${src}" alt=""></figure>`);
        }, 'img/' + anyS());
      if (!(await qa.ready(p, {timeout: 10000, optional: true})))
        fails.push('A photo of the question that came later did not open its answers');
      await p.click('#qfail button', {timeout: 5000}).catch(() => fails.push('"Another question" could not be clicked'));
      if ((await p.evaluate(() => answersSoFar())) !== n0) fails.push('Skipping a photo that did not load counted an answer');
      if (!(await qa.ready(p, {timeout: 10000, optional: true}))) fails.push('"Another question" did not show a question');
    }
    if (errs.length) fails.push('Skip: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 4. Leaderboard from the kept copy while the script is slow.
  {
    const {ctx, p, errs} = await ctxOf({slowScript: true});
    await p.addInitScript(() =>
      localStorage.setItem('reefid-board-cache', JSON.stringify({rows: [['Kept Player', 40, 1.2]], t: Date.now() - 600000}))
    );
    await p.goto(base + '#leaderboard');
    await ready(p);
    await p
      .waitForFunction(() => /Kept Player/.test(document.getElementById('view').innerText), null, {timeout: 3000})
      .catch(() => fails.push('The leaderboard did not show the kept copy at once'));
    if (errs.length) fails.push('Board: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 5. Leaving a page drops its photos still loading, so they do not take the line from the next page.
  {
    const {ctx, p, errs} = await ctxOf();
    await ctx.route(/\/img\/.*\.webp/, () => {}); // never answer
    let dropped = 0;
    p.on('requestfailed', r => /\/img\//.test(r.url()) && dropped++);
    // The photos of the next quiz questions, fetched as images from start-up on, hold the page's load event: here they
    // never come.
    await p.goto(base, {waitUntil: 'domcontentloaded'});
    await ready(p);
    const n = await p.evaluate(() => [...document.querySelectorAll('#view img')].filter(i => !i.complete).length);
    await p.evaluate(() => (location.hash = 'tools'));
    await p.waitForTimeout(500);
    if (!n || !dropped) fails.push(`Leaving Home did not drop its photos still loading (${n} loading, ${dropped} dropped)`);
    if (errs.length) fails.push('Drop: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 7. Photo sizes: the file fits the box at the screen's density (up to 2x); Saver (asked, or Auto on a slow connection)
  // one size down, the enlarged view at 960 px then 1600 on a click; Full always 1600 px.
  {
    // An iNaturalist photo (not downloaded: r: 1) has two files (app.js img()): 'medium' (500 px) for the 480 px size,
    // 'large' (1024 px) for both 960 and 1600 px ('m+': passes for either), never read as 1600 px.
    const tier = u =>
        /-s\.webp|\/photos\/\d+\/medium\./.test(u) ? 's' : /-m\.webp/.test(u) ? 'm' : /\/photos\/\d+\/large\./.test(u) ? 'm+' : 'full',
      big = x => x === 'full' || x === 'm+',
      mid = x => x === 'm' || x === 'm+';
    const run = async (vp, dpr, init, check) => {
      const ctx = await b.newContext({viewport: vp, deviceScaleFactor: dpr, serviceWorkers: 'block'});
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      // R2 answering (from the local files): the files' sizes are checked here, not where they come from (check 12).
      await fromR2(ctx);
      await ctx.addInitScript(init);
      const p = await ctx.newPage(),
        errs = [];
      p.on('pageerror', e => errs.push(e.message));
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      await p.waitForTimeout(300);
      const T = await p.evaluate(() => [...document.querySelectorAll('#view .qstage img')].map(i => i.getAttribute('src')));
      await check(p, T.map(tier));
      if (errs.length) fails.push('Sizes: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    };
    const tour = () => (localStorage.setItem('reefid-tour', '1'), localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}'));
    // Phone, 2x: one photo ~390 px wide -> 960 px file.
    await run({width: 390, height: 800}, 2, tour, async (p, t) => {
      if (!t.length || t.some(x => x === 's')) fails.push(`Phone 2x quiz photos too small: ${t}`);
      if (t.some(x => x === 'full') && t.length === 1) fails.push(`Phone 2x single quiz photo took 1600 px: ${t}`);
      // Home band thumbnails (~60 px on a phone): the 240 px files (Pierre: no big files for how they are shown).
      // A 480 px file the quiz already fetched (its next questions' photos) may be shown instead: the browser picks a
      // srcset file it already has, at no cost.
      // The quiz's preloads first: a file they bring in later would be taken for one Home asked for.
      await p.evaluate(() => Promise.race([prefetched(), new Promise(ok => setTimeout(ok, 15000))]));
      const t0 = await p.evaluate(() => ((location.hash = ''), performance.now()));
      await p.waitForTimeout(1500);
      const h = await p.evaluate(
        t0 =>
          [...document.querySelectorAll('.hdtiles img')]
            .map(i => i.currentSrc)
            .filter(Boolean) // lazy: those in view
            .filter(u => !performance.getEntriesByName(u).some(e => e.startTime < t0)),
        t0
      );
      if (h.some(u => !/-t\.webp/.test(u)))
        fails.push(`Home thumbnails on a 2x phone not 240 px: ${h.filter(u => !/-t\.webp/.test(u)).slice(0, 2)}`);
    });
    // Saver: smaller files, enlarged view 960 then 1600 px. (Auto on a browser-reported 2g/3g line only counts until the
    // app has measured the line itself, which a local server does at once; the measured case is checked below.)
    await run(
      {width: 390, height: 800},
      2,
      () => {
        localStorage.setItem('reefid-tour', '1');
        localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
        localStorage.setItem('reefid-photo-q', '"saver"');
      },
      async (p, t) => {
        if (t.some(big)) fails.push(`Saver still loaded 1600 px quiz photos: ${t}`);
        await p.click('#view .qstage .zoom');
        const lb1 = await p.getAttribute('#lightbox .lb-in img', 'src');
        if (!mid(tier(lb1))) fails.push(`Saver enlarged view did not start at 960 px: ${lb1}`);
        await p.click('#lightbox .lb-in img');
        const lb2 = await p.getAttribute('#lightbox .lb-in img', 'src');
        if (!big(tier(lb2))) fails.push(`Saver enlarged view did not load 1600 px on a click: ${lb2}`);
      }
    );
    // Auto on a line measured slow (Resource Timing, ~320 kbit/s here, under LINK.SLOW = 500 kbit/s; Chrome reports no slow connection): Saver, and the
    // shown photo is not moved to a bigger file after layout.
    {
      const ctx = await b.newContext({viewport: {width: 390, height: 800}, deviceScaleFactor: 2, serviceWorkers: 'block'});
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await ctx.addInitScript(
        () => (localStorage.setItem('reefid-tour', '1'), localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}'))
      );
      const p = await ctx.newPage(),
        cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {offline: false, downloadThroughput: 4e4, uploadThroughput: 4e4, latency: 50});
      // Not the load event (Playwright's 30 s default): on this line the page loads its first two tiers (the scripts, the
      // stylesheets and fonts, data.json, forms.json...: about 830 KB) before it fires, about 30 s, so the check would
      // fail on bytes, not on what it checks. What it needs is the quiz and its photo, timed here on their own.
      const t0 = Date.now();
      await p.goto(base + '#coral/practice/quiz', {waitUntil: 'commit'});
      const shown = await p
        .waitForFunction(() => window.APP_READY && document.querySelector('#view .qstage img'), null, {timeout: 90000})
        .then(() => true)
        .catch(() => false);
      if (!shown) fails.push(`a ~320 kbit/s line: no quiz photo ${Math.round((Date.now() - t0) / 1000)} s after opening #quiz`);
      await p.waitForTimeout(1500);
      const t = await p.evaluate(() => [...document.querySelectorAll('#view .qstage img')].map(i => i.getAttribute('src')));
      const kb = await p.evaluate(() => Math.round(linkMeasure() / 1000));
      // A photo shown from its online original (R2 is cut off here) has no size tier: only the site's and R2's files count.
      if (!(kb > 0 && kb < 500) || t.some(u => /\bimg\//.test(u) && tier(u) !== 's'))
        fails.push(`Auto on a line measured at ${kb} kbit/s did not take the 480 px files: ${t}`);
      await ctx.close();
    }
    // Full: 1600 px even on a small screen.
    await run(
      {width: 390, height: 800},
      1,
      () => {
        localStorage.setItem('reefid-tour', '1');
        localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
        localStorage.setItem('reefid-photo-q', JSON.stringify('full'));
      },
      async (p, t) => {
        if (!t.length || t.some(x => !big(x))) fails.push(`Full quality did not load 1600 px: ${t}`);
      }
    );
    // Big dense screen: a box bigger than guessed gets the 1600 px file.
    await run({width: 1440, height: 900}, 2, tour, async (p, t) => {
      if (t.length === 1 && !big(t[0])) fails.push(`Big 2x screen single quiz photo not 1600 px: ${t}`);
    });
  }
  // 8. Start-up on an unstable line: core.js, app.js, home.js, app.css and data.json fail once each, the app still starts
  // (index.html loader and stylesheet retries, getR), on Home.
  {
    const {ctx, p, errs} = await ctxOf();
    const seen = new Set();
    await ctx.route(/\/(core\.js|app\.js|home\.js|app\.css|data\.json)\?v=/, r => {
      const u = r.request().url().replace(/\?.*/, '');
      if (seen.has(u)) return r.fallback();
      seen.add(u);
      return r.abort('connectionreset');
    });
    await p.goto(base);
    await p
      .waitForFunction(() => window.APP_READY, null, {timeout: 20000})
      .catch(() => fails.push('Start-up did not recover from its files failing once'));
    if (!(await p.$('.hdoors'))) fails.push('Start-up after failed files did not open Home');
    if (!(await p.evaluate(() => getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)')))
      fails.push('app.css not applied after failing once');
    await ctx.close();
  }
  // 8c. A Lab prototype that never answers does not hold the start-up.
  {
    const {ctx, p} = await ctxOf();
    await ctx.route(/\/proto\/zoom\.js/, () => {}); // never answers
    await p.goto(base, {waitUntil: 'commit'}); // the load event waits for it
    await p
      .waitForFunction(() => window.APP_READY && document.querySelector('.hdoors'), null, {timeout: 15000})
      .catch(() => fails.push('A hanging Lab prototype held the start-up'));
    await ctx.close();
  }
  // 8b. A line where every 5th request fails (tools/perf.js "unstable" profile): the app still starts. Reloading the
  // page on a failed file (first try) never got through: each reload failed again.
  {
    const {ctx, p} = await ctxOf();
    let n = 0;
    await ctx.route(
      u => u.href.startsWith(base) && !/\.html$|\/$/.test(new URL(u.href).pathname),
      r => (++n % 5 === 0 ? r.abort('connectionreset') : r.fallback())
    );
    await p.goto(base);
    await p
      .waitForFunction(() => window.APP_READY, null, {timeout: 30000})
      .catch(() => fails.push('Start-up failed on a line where every 5th request fails'));
    await ctx.close();
  }
  // 9. A new version (players never reload by hand): once it has taken over in the background, the
  // page reloads itself at the next page change.
  // Each new version is published only while the page is quiet (no request for 500 ms). Chromium swaps a busy old
  // worker for a waiting one that called skipWaiting() by stopping the old one the moment it is idle; a request that
  // comes while it stops starts the old version again, and that copy is not asked to stop early: the swap then waits
  // until it has been idle 30 s, and with DevTools attached (Playwright) until the 5 min "lame duck" timer
  // (content/browser/service_worker: TriggerIdleTerminationAsap, OnStoppedInternal, kMaxLameDuckTime). Published while
  // the tab below still loads its last tier (photos held ~1 s by the worker's R2 retry), the old worker is busy when
  // the new one installs and the next file asked for restarts it: no takeover within 30 s. A player meets the same
  // delay, not a lost version (docs/ARCHITECTURE.md).
  const track = pg => {
    const s = {n: 0, at: Date.now()},
      end = () => ((s.n = Math.max(0, s.n - 1)), (s.at = Date.now()));
    pg.on('request', () => (s.n++, (s.at = Date.now())));
    pg.on('requestfinished', end);
    pg.on('requestfailed', end);
    return async () => {
      for (const t = Date.now(); (s.n || Date.now() - s.at < 500) && Date.now() - t < 20000;) await pg.waitForTimeout(100);
    };
  };
  // Waits for the new version to take over (the page's UPDATED), for as long as Chromium can keep it waiting: a page request
  // a few hundred ms after the quiet (a photo the page asks late) restarts the old worker, and the swap then waits for its
  // idle timer, 30 s, or the 5 min "lame duck" timer with DevTools attached (see above). 30 s was shorter than the timer
  // that follows the late request by a few hundred ms (REE-208: a worker left installed and waiting at 30 s). A worker
  // that is still waiting after the 5 min plus a margin is a real fault. Returns the milliseconds it took, or 0.
  const TAKEOVER_MS = 330000;
  const tookOver = async pg => {
    const t = Date.now();
    if (!(await pg.waitForFunction(() => UPDATED, null, {timeout: TAKEOVER_MS}).catch(() => null))) return 0;
    const ms = Math.max(1, Date.now() - t);
    if (ms > 30000) console.log(`A new version took over after ${Math.round(ms / 1000)} s (the old worker was started again: see above).`);
    return ms;
  };
  {
    // No Playwright route in this test: every request of a context with a route, the worker's included, passes through
    // Playwright's interception, which can hold the worker's own fetch of admin.html. Here nothing is intercepted: other
    // hosts do not resolve in this browser (nothing reaches the real sheet), and data/cand.json is held by the server (HOLD).
    // A leftover deploy can hang the page too: see SWV = 1 below.
    const b9 = introsOn(await chromium.launch({args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']}));
    const ctx = await b9.newContext({viewport: {width: 390, height: 800}});
    await ctx.addInitScript(
      () => (localStorage.setItem('reefid-tour', '1'), localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}'))
    );
    const p = await ctx.newPage(),
      pQuiet = track(p);
    await p.goto(base);
    await ready(p);
    await p.evaluate(() => navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready)); // https only in the app
    await p.reload();
    await ready(p);
    if (!(await p.evaluate(() => !!navigator.serviceWorker.controller))) fails.push('Update test: the page is not controlled');
    // A local copy never sends anonymous answers or reports to the real sheet, even with the service worker in (its
    // requests do not pass by a page's fetch): tools/perf.js runs had reached it. Once every tier is in (index.html: the sheet's
    // reads, leaderboard and sync, come with tier 4), so only what this check sends is counted.
    await p.waitForFunction(() => typeof HAVE !== 'undefined' && HAVE >= 5, null, {timeout: 20000});
    const sent = await p.evaluate(async () => {
      const f = window.fetch,
        hits = [];
      // Writes count here (POST), and a sign-in (GET with a name: it opens an account); check 11 counts the reads too.
      window.fetch = (u, o) =>
        /script\.google/.test(String((u && u.url) || u)) &&
        (String((o && o.method) || 'GET').toUpperCase() === 'POST' || /[?&]name=/.test(String(u)))
          ? (hits.push(String(u)), Promise.reject(new Error('x')))
          : f(u, o);
      localStorage.setItem('reefid-anonq', JSON.stringify([{id: 'a1', t: Date.now(), g: 'Acropora', a: 'Porites', ok: 0}]));
      localStorage.setItem('reefid-reports', JSON.stringify([{k: 'photo', m: 'test'}]));
      sendAnon();
      sendReports();
      await new Promise(ok => setTimeout(ok, 300));
      window.fetch = f;
      return hits;
    });
    if (sent.length) fails.push('A local copy sent answers or reports to the sheet: ' + sent[0].slice(0, 60));
    await p.evaluate(() => (window.__old = 1));
    await pQuiet();
    SWV = 1;
    await p.evaluate(() => swCheck());
    if (!(await tookOver(p))) fails.push('A new version did not take over in the background');
    if (!(await p.evaluate(() => window.__old))) fails.push('The page reloaded in the middle of a page');
    await p.evaluate(() => (location.hash = 'coral/learn/genera'));
    await p
      .waitForFunction(() => !window.__old && window.APP_READY && location.hash === '#coral/learn/genera', null, {timeout: 20000})
      .catch(() => fails.push('The page did not reload onto the new version at the next page change'));
    // A tab opened before any version was installed, then left open, still gets the next version.
    const r = await b9.newContext({viewport: {width: 390, height: 800}});
    await r.addInitScript(
      () => (localStorage.setItem('reefid-tour', '1'), localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}'))
    );
    const f = await r.newPage(),
      fQuiet = track(f);
    await f.goto(base);
    await ready(f);
    await f.evaluate(() =>
      navigator.serviceWorker
        .register('sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(
          () =>
            new Promise(ok =>
              navigator.serviceWorker.controller ? ok() : navigator.serviceWorker.addEventListener('controllerchange', ok)
            )
        )
    );
    if (await f.evaluate(() => UPDATED)) fails.push('The first install was taken for an update');
    // Left open: every tier in, and quiet (see above).
    await f.waitForFunction(() => typeof HAVE !== 'undefined' && HAVE >= 5, null, {timeout: 20000});
    await fQuiet();
    SWV = 9;
    await f.evaluate(() => swCheck());
    if (!(await tookOver(f))) fails.push('A tab first opened before any install missed the next version');
    await r.close();
    // The admin page does the same (its demo mode: no token, nothing sent).
    // Deploy 9 was for the second context, whose storage is its own: this one still runs deploy 1, which the server serves
    // again before the admin opens here. Left at 9, opening the admin would install deploy 9 in this context, and deploy
    // 2 would still wait for that worker when the last admin page opened: its navigation could then go to the old worker
    // in the instant Chromium stops it for the swap, and never reach DOMContentLoaded (docs/ARCHITECTURE.md "Service
    // worker").
    SWV = 1;
    const q = await ctx.newPage(),
      qQuiet = track(q);
    await q.goto(base + 'admin.html?demo');
    // Loaded first (DRAFT is set after the last of its files), its first page's photos in, and quiet (see above; Playwright's
    // 'networkidle' is reached once per load, then never waited for again). Published while start() still fetches data/cand.json, the
    // new worker can stay waiting past the 30 s below (likely the same restart of the old worker); a version that takes over while the admin loads is checked next.
    await q.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera && navigator.serviceWorker.controller, null, {
      timeout: 20000
    });
    // A font is asked for the first time its text is drawn, which can come after a quiet half-second (a run logged the
    // admin's Barlow Condensed 700 asked 86 ms after it): every font face of the page is loaded before the quiet, so none
    // is asked while the old worker is stopped for the swap.
    await q.evaluate(() => Promise.all([...document.fonts].map(f => f.load().catch(() => {}))));
    await qQuiet();
    // Printed if the new version does not take over: each request of the context (the worker's too) from here, and the
    // registration's state at the end, so the next failure names what kept the old worker busy (Linear REE-208).
    const T0 = Date.now(),
      seen = [],
      log = r => seen.push(`${Date.now() - T0}ms ${r.url().replace(base, '')}${r.serviceWorker && r.serviceWorker() ? ' (worker)' : ''}`);
    ctx.on('request', log);
    await q.evaluate(() => (window.__old = 1));
    SWV = 2;
    await q.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    if (!(await tookOver(q))) {
      const reg = await q
        .evaluate(() =>
          navigator.serviceWorker
            .getRegistration()
            .then(r => ['active', 'waiting', 'installing'].map(k => `${k} ${(r && r[k] && r[k].state) || '-'}`).join(', '))
        )
        .catch(e => e.message);
      fails.push(
        `Admin: a new version did not take over in the background (${reg}; ${seen.length} requests, the first 12: ${seen
          .slice(0, 12)
          .join(' | ')}; the last 3: ${seen.slice(-3).join(' | ')})`
      );
    }
    ctx.off('request', log);
    await q.evaluate(() => (location.hash = 'coral/photos/candidates'));
    await q
      .waitForFunction(() => !window.__old && location.hash === '#coral/photos/candidates', null, {timeout: 20000})
      .catch(() => fails.push('Admin: the page did not reload onto the new version at the next page change'));
    // A version that takes over while the admin is still loading is seen too: the new worker waits for the old one's
    // fetches still in flight, then takes over once the old one is idle (or later, see above), maybe before start() goes
    // on, so what is checked is that admin.js listens while start() still waits for its files (here data/cand.json never
    // answers), not only from the end of start().
    // The reloaded page's own files are in first (its quiet): only the new page's data/cand.json is the one that never answers.
    await qQuiet();
    // The last page may open while a version still waits (waitForFunction takes a returned Promise as truthy, so a check
    // that there is none cannot wait for it). sw.js leaves such a page to the network, and has a swap held by Chromium
    // asked again to end (tests/swcache.test.js).
    HOLD = /cand\.json$/;
    // Printed if the new page never reaches DOMContentLoaded: every request of the context still pending (the worker's
    // included), and each worker version's state as Chromium reports it (running/stopping/stopped, installed/activated).
    const pend = new Map();
    ctx.on('request', r => pend.set(r, `${r.url().replace(base, '')}${r.serviceWorker && r.serviceWorker() ? ' (worker)' : ''}`));
    ctx.on('requestfinished', r => pend.delete(r));
    ctx.on('requestfailed', r => pend.delete(r));
    const q2At = Date.now(),
      vers = [],
      cdp = await ctx.newCDPSession(q);
    cdp.on('ServiceWorker.workerVersionUpdated', e =>
      e.versions.forEach(v => vers.push(`+${Date.now() - q2At} ms v${v.versionId} ${v.runningStatus}/${v.status}`))
    );
    await cdp.send('ServiceWorker.enable');
    const q2 = await ctx.newPage();
    await q2.addInitScript(() => {
      const add = ServiceWorkerContainer.prototype.addEventListener;
      ServiceWorkerContainer.prototype.addEventListener = function (t, ...a) {
        if (t === 'controllerchange') window.__ccOn = 1;
        return add.call(this, t, ...a);
      };
    });
    await q2.goto(base + 'admin.html?demo', {waitUntil: 'domcontentloaded'}).catch(e => {
      // Printed apart: Node prints the error's stack, made before any addition to its message.
      console.error(
        `Admin page never reached DOMContentLoaded. Requests pending: ${[...pend.values()].join(', ') || 'none'}. Workers: ${ctx
          .serviceWorkers()
          .map(w => w.url().replace(base, ''))
          .join(', ')}. admin.html requests the server got since q2 opened: ${
          ADMIN_HITS.filter(h => h.at >= q2At)
            .map(h => `${h.url} at +${h.at - q2At} ms, ${h.done ? `answered at +${h.done - q2At} ms` : 'never answered'}`)
            .join('; ') || 'none'
        }. Worker versions: ${[...new Set(vers)].join('; ') || 'none'}. Failed before: ${fails.join(' | ') || 'nothing'}.`
      );
      throw e;
    });
    await q2.waitForFunction(() => typeof UPDATED !== 'undefined', null, {timeout: 20000});
    if (!(await q2.evaluate(() => window.__ccOn && !(typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera))))
      fails.push('Admin: not listening for a new version while it loads');
    HOLD = null;
    HELD.splice(0).forEach(x => x.destroy());
    await b9.close();
  }
  // 13. A new version without a service worker (ROADMAP "New versions for pages no service worker controls"; a chat
  // app's built-in browser, some private windows): service workers blocked, the page reads the deployed build number
  // (app.js buildCheck) and takes a newer one as a takeover, reloaded at the next page change, not while a question
  // waits for its answer.
  {
    BUILD = 40;
    const {ctx, p, errs} = await ctxOf();
    await p.goto(base + '#coral/practice/quiz');
    await ready(p);
    await p
      .waitForFunction(() => QOPEN, null, {timeout: 20000})
      .catch(() => fails.push('No service worker: no question waiting for its answer'));
    if (await p.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)))
      fails.push('No service worker: the page is controlled by one');
    await p.evaluate(() => (window.__old = 1));
    await p.evaluate(() => swCheck());
    await p.waitForTimeout(500);
    if (await p.evaluate(() => UPDATED)) fails.push('No service worker: the same build was taken for a new version');
    BUILD = 41;
    await p.evaluate(() => swCheck());
    await p
      .waitForFunction(() => UPDATED, null, {timeout: 10000})
      .catch(() => fails.push('No service worker: a newer deployed build was not seen'));
    // Back into view with the question still open: no reload now.
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await p.waitForTimeout(500);
    if (!(await p.evaluate(() => window.__old))) fails.push('No service worker: the page reloaded in the middle of a question');
    await p.evaluate(() => (location.hash = 'coral/learn/genera'));
    await p
      .waitForFunction(
        () =>
          !window.__old &&
          window.APP_READY &&
          location.hash === '#coral/learn/genera' &&
          document.querySelector('meta[name="build"]').content === '41',
        null,
        {timeout: 20000}
      )
      .catch(() => fails.push('No service worker: the page did not reload onto the new build at the next page change'));
    if (errs.length) fails.push('No service worker: ' + errs.slice(0, 3).join(' | '));
    BUILD = 0;
    await ctx.close();
  }
  // 10. Load order. Home first: nothing of My progress, the Learn pages or the Tools asked for before it shows; then the
  // quiz's files with My progress, then the Learn pages, then the Tools with the Lab's stylesheet, one tier after the other.
  {
    const {ctx, p, errs} = await ctxOf();
    // When Home was drawn and when each file was asked for, on the page's own clock.
    await ctx.addInitScript(() =>
      new MutationObserver((m, o) => {
        if (document.querySelector('#view .hdoors')) ((window.__home = performance.now()), o.disconnect());
      }).observe(document, {childList: true, subtree: true})
    );
    await p.goto(base);
    await p
      .waitForFunction(() => typeof HAVE !== 'undefined' && HAVE >= 5, null, {timeout: 20000})
      .catch(() => fails.push('The last tier never came'));
    // A file shows in Resource Timing once it is in: lab.js asks for the Lab files as it runs, so they may still be on
    // their way (with the photos falling back from R2 to the site here, they share the site's connections longer).
    await p
      .waitForFunction(
        () => {
          const got = performance.getEntriesByType('resource').map(e => new URL(e.name).pathname);
          return ['/progress.js', '/learn.js', '/flag.js', '/proto/lab.js', '/proto/lab.css', '/proto/idkey.js'].every(f =>
            got.includes(f)
          );
        },
        null,
        {timeout: 20000}
      )
      .catch(() => {});
    const [home, at] = await p.evaluate(() => [
      window.__home,
      Object.fromEntries(performance.getEntriesByType('resource').map(e => [new URL(e.name).pathname.slice(1), e.startTime]))
    ]);
    const early = ['progress.js', 'learn.js', 'flag.js', 'proto/lab.js', 'proto/lab.css', 'proto/idkey.js'].filter(f => !(at[f] > home));
    if (!(home > 0) || early.length) fails.push(`Asked for before Home showed (${home} ms): ${early.join(', ')}`);
    const order = ['quiz.js', 'progress.js', 'learn.js', 'proto/lab.js'].map(f => at[f]);
    if (!order.every((x, i) => x >= 0 && (!i || x >= order[i - 1])))
      fails.push(`Tiers out of order (quiz, My progress, Learn, Tools): ${order.join(', ')} ms`);
    if (!(at['proto/lab.css'] >= at['learn.js']))
      fails.push(`The Lab's stylesheet asked for before the Learn pages' tier: ${at['proto/lab.css']} ms`);
    if (errs.length) fails.push('Load order: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // Links straight to a page on a first visit: the page waits for its tier, then opens.
  for (const [h, sel] of [
    ['quiz', qa.SEL],
    ['progress', '#view .pring'],
    ['genera', '#view .card'],
    ['cmp', '#view .lkmain'],
    ['lab', '#view .lab a']
  ]) {
    const {ctx, p, errs} = await ctxOf();
    await p.goto(base + '#' + require('../core.js').routeOut(h));
    await p
      .waitForFunction(s => document.querySelector(s) && !/Loading/.test(document.getElementById('view').innerText), sel, {timeout: 20000})
      .catch(() => fails.push(`A first visit straight to #${h} did not open it`));
    // The Tools are drawn once the Lab's stylesheet is in (app.js tierCss): their hub is already its grid.
    if (h === 'lab') {
      const hub = await p.evaluate(() => {
        const e = document.querySelector('#view .labhub');
        return e && getComputedStyle(e).display;
      });
      if (hub !== 'grid') fails.push(`#lab first: drawn before the Lab's stylesheet (hub display ${hub})`);
    }
    if (errs.length) fails.push(`#${h} first: ` + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // The quiz's tier without learn.js (index.html: it comes with tier 3, after the quiz's next photos): with learn.js held,
  // a wrong answer shows its mix-up montage (model.js photoPair), a duel and My progress work, nothing throws; the
  // Genera page shows the loading bar until learn.js comes, then opens.
  {
    const {ctx, p, errs} = await ctxOf();
    let free;
    const held = new Promise(ok => (free = ok));
    await ctx.route(/\/learn\.js\?v=/, async r => (await held, r.fallback()));
    const go = h => p.evaluate(x => (location.hash = routeOut(x)), h);
    // 'commit': the load event waits for a script the tier loader has already inserted, so while learn.js is held it
    // does not come (CI, 2026-11-18: goto timed out at 30 s); the quiz is waited for below, not the load event.
    await p.goto(base + '#' + require('../core.js').routeOut('quiz'), {waitUntil: 'commit'});
    if (!(await qa.ready(p, {timeout: 20000, optional: true}))) fails.push('learn.js held: no quiz question');
    else {
      // The montage puts the photo shown beside one of the genus answered in the same view (quiz.js answer: V[tp.view]),
      // so a wrong genus with no photo in that view (Lobactis has no 'medium' photo) shows none: 5 runs in 60 on any
      // head had it (2026-11-19, the first question's one photo at a random view). The wrong answer given is one that has
      // a photo in a view shown; none among the choices (rare): any wrong one, with no montage expected.
      const wrong = await p.evaluate(() => {
        const t = (typeof qNow === 'function' && qNow() && qNow().g) || SHOWNQ[1],
          views = ((SHOWNQ && SHOWNQ[4] && SHOWNQ[4].shown) || []).map(x => x.view),
          has = n => views.some(v => ((GX(n).views || {})[v] || []).some(x => gamePhotoOk(n, x)));
        // answer.js: the choices read, to pick the wrong one; smokeAnswer gives it
        const cs = [...document.querySelectorAll('#view .q:not(.done) [data-c]')].map(b => b.dataset.c);
        return cs.find(n => n !== t && GX(n) && has(n)) || null;
      });
      const r = await p.evaluate(w => smokeAnswer(w === null ? false : w), wrong);
      const vs = await p.evaluate(() => !!document.querySelector('#view .qstage.qvs .qko img'));
      if (wrong && !vs) fails.push(`learn.js held: no mix-up montage after a wrong answer (${JSON.stringify(r)})`);
    }
    await go('quiz-duel');
    if (!(await qa.ready(p, {timeout: 20000, optional: true}))) fails.push('learn.js held: no duel question');
    else await p.evaluate(() => smokeAnswer());
    await go('progress');
    await p.waitForSelector('#view .pring', {timeout: 20000}).catch(() => fails.push('learn.js held: My progress did not open'));
    const late = await p.evaluate(() => typeof viewList);
    if (late !== 'undefined') fails.push(`learn.js held: it ran all the same (${late})`);
    await go('genera');
    await p
      .waitForSelector('#view .boot', {timeout: 5000})
      .catch(() => fails.push('learn.js held: the Genera page did not show the loading bar while it waits'));
    free();
    await p
      .waitForFunction(() => document.querySelector('#view .card') && !document.querySelector('#view .boot'), null, {timeout: 20000})
      .catch(() => fails.push('learn.js held: the Genera page did not open once it came'));
    if (errs.length) fails.push('learn.js held: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // A script of a later tier that never comes (ROADMAP R192; index.html loader): learn.js fails (aborted) 4 times, the
  // loader goes on without nothing: the page offers Try again, the tier waits (Learn's set-up has not run); once the
  // line is back, Try again brings learn.js and the Genera page opens.
  {
    const {ctx, p, errs} = await ctxOf();
    let up = false,
      seen = 0;
    await ctx.route(/\/learn\.js\?v=/, r => (up ? r.fallback() : (seen++, r.abort())));
    await p.goto(base + '#' + require('../core.js').routeOut('genera'), {waitUntil: 'commit'});
    const shown = await p
      .waitForSelector('#tierwarn:not([hidden]) button', {timeout: 30000})
      .then(() => p.evaluate(() => ({late: typeof viewList, text: document.getElementById('tierwarn').textContent})))
      .catch(() => null);
    if (!shown) fails.push('learn.js failed: no Try again offered');
    else {
      if (seen < 4) fails.push(`learn.js failed: Try again offered after ${seen} tries, not 4`);
      if (shown.late !== 'undefined') fails.push(`learn.js failed: it ran all the same (${shown.late})`);
      up = true;
      await p.click('#tierwarn button');
      await p
        .waitForFunction(() => document.querySelector('#view .card') && !document.querySelector('#view .boot'), null, {timeout: 20000})
        .catch(() => fails.push('learn.js failed: the Genera page did not open after Try again'));
      if (!(await p.evaluate(() => document.getElementById('tierwarn').hidden)))
        fails.push('learn.js failed: the offer stays after it came');
    }
    await ctx.close();
  }
  // Home's doors before the data (ROADMAP "Load order, further steps" (a); app.js beforeData): with data.json held, the
  // doors come, their band empty and no tour offered in ?; a tap on Practice shows the loading bar, Back brings the doors
  // again; once data.json is in, Home is drawn again with its band, the scroll and the open help kept.
  {
    const {ctx, p, errs} = await ctxOf();
    let free;
    const held = new Promise(ok => (free = ok));
    await ctx.route(/\/data\.json\?v=/, async r => (await held, r.fallback()));
    await p.goto(base, {waitUntil: 'commit'});
    const early = await p
      .waitForFunction(() => document.querySelector('#view .hdoors'), null, {timeout: 20000})
      .then(() =>
        p.evaluate(() => ({data: !!DATA, tiles: document.querySelectorAll('#view .hdtiles img').length, routed: 'ROUTED' in window}))
      )
      .catch(() => null);
    if (!early) fails.push('Doors first: Home did not come while data.json was held');
    else if (early.data || early.tiles || early.routed) fails.push(`Doors first: not drawn before the data (${JSON.stringify(early)})`);
    if (early) {
      await p.click('#help');
      if (await p.$('#helpbox [data-tour]')) fails.push('Doors first: the tour offered in ? before the data');
      await p.click('#help');
      await p.evaluate(() => (location.hash = routeOut('quiz')));
      await p
        .waitForFunction(() => document.querySelector('#view .boot #bootp') && !document.querySelector('#view .hdoors'), null, {
          timeout: 5000
        })
        .catch(() => fails.push('Doors first: Practice tapped before the data did not show the loading bar'));
      await p.goBack();
      await p
        .waitForFunction(() => document.querySelector('#view .hdoors'), null, {timeout: 5000})
        .catch(() => fails.push('Doors first: Back before the data did not bring the doors again'));
      await p.evaluate(() => scrollTo(0, 120));
      await p.click('#help');
      const y = await p.evaluate(() => scrollY);
      free();
      await p
        .waitForFunction(() => window.ROUTED === '' && document.querySelectorAll('#view .hdtiles img').length > 0, null, {timeout: 20000})
        .catch(() => fails.push('Doors first: the band never filled once data.json came'));
      const after = await p.evaluate(() => ({
        y: scrollY,
        help: !document.getElementById('helpbox').hidden,
        tour: !!document.querySelector('#helpbox [data-tour]')
      }));
      if (after.y !== y || !after.help || !after.tour)
        fails.push(`Doors first: Home drawn again lost the player's place (${JSON.stringify({y, ...after})})`);
    }
    free();
    if (errs.length) fails.push('Doors first: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 6. Service worker install on an unstable line: every app file fails once, the install still completes.
  {
    const ctx = await b.newContext({viewport: {width: 390, height: 800}});
    const seen = new Set();
    await ctx.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await ctx.route(
      u => u.href.startsWith(base) && !/\.html$|\/$/.test(new URL(u.href).pathname) && !/sw\.js/.test(u.href),
      r => {
        const u = r.request().url();
        if (seen.has(u) || r.request().resourceType() === 'image') return r.fallback();
        seen.add(u);
        return r.abort('connectionreset');
      }
    );
    // A bare page: the app's pages would add their own requests, privacy.html's CSP forbids workers.
    await ctx.route(base + 'sw-test.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>t</title>'}));
    const p = await ctx.newPage();
    await p.goto(base + 'sw-test.html');
    const ok = await p.evaluate(() =>
      Promise.race([
        navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready.then(() => true)),
        new Promise(ok => setTimeout(() => ok(false), 30000))
      ]).catch(() => false)
    );
    if (!ok) fails.push('The service worker did not install when each file failed once');
    await ctx.close();
  }
  // 6b. A first install of a coral player while every fish dataset answers 503 (REE-339; Y7L's empty-cache fixture: fish-game.json
  // failed and the install never activated). The install takes over; every file the corals need is in the shell cache
  // ("ready offline" means the course is there); a question prepared online is shown offline with its photos; fish says it
  // is not available while its data cannot come, loads when it can, is kept, and opens offline on the next visit.
  {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'),
      shell = sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];', sw.indexOf('const SHELL'))),
      coral = [...shell.matchAll(/'([\w./?=-]+)'/g)].map(m => m[1]).filter(u => (u === './' || u.includes('.')) && !/^fish/.test(u)),
      outside = u => !u.href.startsWith(base),
      cut = r => r.abort(),
      at = '6b, every fish dataset failing: ';
    FAIL = /\/fish[\w-]*\.json$/;
    const ctx = await b.newContext({viewport: {width: 390, height: 800}});
    await ctx.route(outside, cut);
    await inatLocal(ctx);
    await fromR2(ctx);
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('reefid-tour', '1');
        localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
      } catch (e) {}
    });
    const p = await ctx.newPage(),
      errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + '#coral/practice/quiz');
    await ready(p);
    const ok = await p.evaluate(() =>
      Promise.race([
        navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready.then(() => true)),
        new Promise(ok => setTimeout(() => ok(false), 60000))
      ]).catch(() => false)
    );
    if (!ok || !(await p.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 30000}).catch(() => null)))
      fails.push(at + 'the service worker did not install and take the page over');
    else {
      await p.reload();
      await ready(p);
      const missing = await p.evaluate(async us => {
        const m = [];
        for (const u of us) if (!(await caches.match(u))) m.push(u);
        return m;
      }, coral);
      if (missing.length) fails.push(`${at}the shell cache lacks ${missing.length} coral file(s): ${missing.slice(0, 4)}`);
      // A coral question prepared online (planned during the feedback, its photos asked for): its specimen photo is in the
      // worker's photo cache, not only its text. A question whose photo is an iNaturalist original is not kept by the worker
      // (a cross-origin photo): the next one is tried.
      let want = [];
      for (let i = 0; i < 8 && !want.length; i++) {
        await qa.ready(p);
        await p.evaluate(() => smokeAnswer(false));
        await p.waitForFunction(() => typeof NEXTQ !== 'undefined' && NEXTQ && NEXTQ.args, null, {timeout: 10000}).catch(() => {});
        want = await p.evaluate(() =>
          NEXTQ && NEXTQ.args ? NEXTQ.args[4].shown.filter(x => /\/img\//.test(img(x, 's'))).map(x => x.f) : []
        );
        if (!want.length) {
          await p.evaluate(() => document.querySelectorAll('.unlock .next, .achpop').forEach(x => x.click && x.click()));
          await p.click('#next');
        }
      }
      let prepared = false;
      for (let i = 0; i < 40 && want.length && !prepared; i++) {
        prepared = await p.evaluate(async fs => {
          const k = (await (await caches.open('imr-photos-v1')).keys()).map(r => r.url);
          return fs.every(f => k.some(u => u.includes('/img/' + f + '-')));
        }, want);
        if (!prepared) await p.waitForTimeout(500);
      }
      if (!prepared) fails.push(`${at}the specimen photo of the question prepared online is not in the worker's cache (${want})`);
      // Offline, the next visit starts from the worker's copy: the corals' Home draws.
      OFFLINE = true;
      await p.reload();
      await ready(p).catch(() => fails.push(at + 'offline, the next visit did not start'));
      // Fish, offline: said not available, the corals stay on screen.
      await p.evaluate(() => (location.hash = 'home'));
      await p.waitForSelector('[data-subj="fish"]', {state: 'attached'});
      await p.locator('[data-subj="fish"]:visible').first().click();
      const told = await p
        .waitForSelector('.apptoast', {timeout: 30000})
        .then(() => p.evaluate(() => document.querySelector('.apptoast').textContent))
        .catch(() => null);
      if (!told || !/Fish is not available/.test(told))
        fails.push(`${at}switching to fish said nothing of its data not being there (${told})`);
      if ((await p.evaluate(() => SUBJ.id)) !== 'coral') fails.push(at + 'the subject changed to fish without its data');
      // The line is back: fish loads, is kept by the worker.
      OFFLINE = false;
      FAIL = null;
      await p.locator('[data-subj="fish"]:visible').first().click();
      if (!(await p.waitForFunction(() => SUBJ.id === 'fish', null, {timeout: 30000}).catch(() => null)))
        fails.push(at + 'fish did not open once its data could come');
      const kept = await p.evaluate(async () => {
        const k = [];
        for (const u of ['fish.json?v=6', 'fish-photos.json?v=6', 'fish-game.json?v=1']) k.push(!!(await caches.match(u)));
        return k;
      });
      if (!kept.every(Boolean)) fails.push(`${at}the worker did not keep the fish datasets the page fetched (${kept})`);
      // A second visit, offline: fish opens from the worker's copies.
      OFFLINE = true;
      await p.reload();
      await ready(p).catch(() => fails.push(at + 'offline, the next visit did not start'));
      if ((await p.evaluate(() => SUBJ.id).catch(() => '')) !== 'fish')
        fails.push(at + 'offline, the next visit did not open on fish from the copies kept');
    }
    OFFLINE = false;
    FAIL = null;
    if (errs.length) fails.push(at + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 6c. The same first install with the fish datasets answering (REE-339): a device that never opened fish holds the three after
  // the install (an RA who installs on wifi can open fish offline later), and its first switch to fish, offline, works.
  {
    const at = '6c, a coral player who installs on wifi: ';
    FAIL = null;
    OFFLINE = false;
    const ctx = await b.newContext({viewport: {width: 390, height: 800}});
    await ctx.route(
      u => !u.href.startsWith(base),
      r => r.abort()
    );
    await inatLocal(ctx);
    await fromR2(ctx);
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('reefid-tour', '1');
        localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
      } catch (e) {}
    });
    const p = await ctx.newPage(),
      errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + '#home');
    await ready(p);
    const ok = await p.evaluate(() =>
      Promise.race([
        navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready.then(() => true)),
        new Promise(ok => setTimeout(() => ok(false), 60000))
      ]).catch(() => false)
    );
    if (!ok || !(await p.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 30000}).catch(() => null)))
      fails.push(at + 'the service worker did not install and take the page over');
    else {
      const kept = await p.evaluate(async () => {
        const k = [];
        for (const u of ['fish.json?v=6', 'fish-photos.json?v=6', 'fish-game.json?v=1']) k.push(!!(await caches.match(u)));
        return k;
      });
      if (!kept.every(Boolean)) fails.push(`${at}the install did not keep the three fish datasets (${kept})`);
      OFFLINE = true;
      await p.reload();
      await ready(p).catch(() => fails.push(at + 'offline, the next visit did not start'));
      await p.waitForSelector('[data-subj="fish"]', {state: 'attached'});
      await p.locator('[data-subj="fish"]:visible').first().click();
      if (!(await p.waitForFunction(() => SUBJ.id === 'fish', null, {timeout: 30000}).catch(() => null)))
        fails.push(at + 'offline, the first switch to fish did not work');
      if (await p.evaluate(() => [...document.querySelectorAll('.apptoast')].some(t => /not available/.test(t.textContent))))
        fails.push(at + 'fish said it was not available although its data was kept');
    }
    OFFLINE = false;
    if (errs.length) fails.push(at + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 12. Photos from R2 (core.js PHOTO_BASE; ROADMAP "Photos out of the repo"). The app asks R2 for its photos; R2 out of
  // reach (cut off here, like every outside host: no test needs R2), a photo with an online original comes from it at a
  // light size (iNaturalist's medium or large, never the original; answered here from the local files), one with none
  // (IMR lecture photos) from the site's img/, at once, and so do the next ones (the photos with an online original
  // are not in img/). Under the service worker, the worker asks R2 in CORS mode, keeps the photo offline under
  // either address and leaves the fallback to the page (it no longer serves the site's copy by itself).
  {
    const shown = p =>
      p
        .waitForFunction(
          () => {
            const I = [...document.querySelectorAll('#view .qstage img')];
            return I.length && I.every(i => i.complete && i.naturalWidth > 0) && I.map(i => i.getAttribute('src'));
          },
          null,
          {timeout: 15000}
        )
        .then(h => h.jsonValue())
        .catch(() => null);
    // Where each photo of the question on screen should come from once R2 failed, by its name (data-f): its online
    // original at a light size when it has one, else the site. The photos that are not so. A turned photo (Pierre's
    // rotation baked into its R2 file, ro; app.js turnRec) shown from its online original is that original cut and
    // turned in a canvas: a blob: picture (app.js turnSet), checked to be so in b.
    const misplaced = (p, sel = '#view .qstage img') =>
      p.evaluate(
        sel =>
          [...document.querySelectorAll(sel)]
            .map(i => [i.dataset.f, i.getAttribute('src') || '', photoLook(i.dataset.f)])
            .filter(([f, u, r]) =>
              // An online original is iNaturalist's file or, for an IMR lecture photo traced to its original, Corals of the World's.
              r && r.src
                ? !/inaturalist-open-data\.s3\.amazonaws\.com\/photos\/\d+\/(medium|large)\.|^https:\/\/www\.coralsoftheworld\.org\/media\/images\//.test(
                    u
                  ) && !(!r.r && [90, 180, 270].includes(+r.ro) && u.startsWith('blob:'))
                : !u.startsWith('img/')
            )
            .map(([f, u]) => `${f} ${u}`),
        sel
      );
    // a. R2 answering: the game photos are R2's.
    {
      const {ctx, p, errs} = await ctxOf();
      await fromR2(ctx);
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      const s = ((await shown(p)) || []).filter(u => !/inaturalist/.test(u)); // a candidate just added (r: 1) is iNaturalist's
      if (!s.length || !s.every(u => u.startsWith(R2 + 'img/'))) fails.push(`R2: the game photos are not read from R2 (${s})`);
      if (errs.length) fails.push('R2: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // a2. R2 answering but one file missing (a 404 for the first game photo the page asks R2 for, a quiz preload or a
    // shown photo; REE-200), no service worker: that photo falls back on its own and the page keeps R2 (app.js
    // r2Failed: R2 is given up only after R2_OUT photos failed in a row), so the next question's photos are R2's.
    {
      const {ctx, p, errs} = await ctxOf();
      await fromR2(ctx);
      let gone = null,
        asked404 = 0;
      // Registered after the stub, so asked first (Playwright: the last route matching wins).
      await ctx.route(
        u => u.href.startsWith(R2 + 'img/'),
        r => {
          const f = (/\/img\/([^/?]+?)(?:-[tsm])?\.webp/.exec(r.request().url()) || [])[1];
          if (f && !gone) gone = f;
          if (f && f === gone) return (asked404++, r.fulfill({status: 404}));
          return r.fallback();
        }
      );
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      await shown(p);
      await p.waitForTimeout(2500); // past its retry (core.js PHOTO_RETRY) and its fallback
      const st = await p.evaluate(() => ({R2, AWAY, sw: swOn()}));
      if (!gone || !asked404) fails.push('R2, one file missing: no photo was asked from R2');
      else if (st.sw || !st.R2 || st.AWAY)
        fails.push(`R2, one file missing (${gone}, asked ${asked404} times): R2 given up for the page (${JSON.stringify(st)})`);
      await qa.install(p);
      if (!(await p.$(qa.SEL))) fails.push('R2, one file missing: the question took no answer');
      else {
        await p.evaluate(() => smokeAnswer(false));
        await p.evaluate(() => document.querySelectorAll('.unlock .next, .achpop').forEach(x => x.click && x.click()));
        await p.click('#next', {timeout: 10000}).catch(() => fails.push('R2, one file missing: no Next after the answer'));
        const s2 = ((await shown(p)) || []).filter(
          u => !/inaturalist/.test(u) && (/\/img\/([^/?]+?)(?:-[tsm])?\.webp/.exec(u) || [])[1] !== gone
        );
        if (!s2.length || !s2.every(u => u.startsWith(R2 + 'img/')))
          fails.push(`R2, one file missing (${gone}): the next question's photos are not read from R2 (${s2})`);
      }
      if (errs.length) fails.push('R2, one file missing: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // b. R2 cut off: R2 was asked, the photos show from their online original or the site's img/, no "Another
    // question", and the next question asks R2 nothing more. A cropped photo shown from its original gets its crop drawn
    // (object-view-box, core.js photoCropOf), on an element that fell back and on one made afterwards; an IMR lecture
    // photo, which has no online original, comes from img/.
    {
      const {ctx, p, errs} = await ctxOf();
      let asked = 0;
      p.on('request', r => r.url().startsWith(R2) && asked++);
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      const s = (await shown(p)) || [];
      if (!asked) fails.push('R2 cut off: R2 was never asked for a photo');
      const off = await misplaced(p);
      if (!s.length || off.length || (await p.$('#qfail')))
        fails.push(`R2 cut off: the game photos did not fall back to their online original or the site (${off.length ? off : s})`);
      if (s.some(u => /\/original\./.test(u))) fails.push(`R2 cut off: an online original was asked at full size (${s})`);
      // One cropped photo with an online original and one IMR lecture photo, each asked from R2 (as an element built
      // before R2 failed) and built afterwards (loc: AWAY), in a game frame.
      const cr = await p.evaluate(async () => {
        const idx = photoIdx(),
          c = [...idx.f.values()].find(x => x.cr && !x.r),
          // One with no original online: its file is the site's img/ (the traced ones live on R2 only).
          imr = Object.values(DATA.course)
            .flat()
            .find(x => !x.src),
          box = document.createElement('figure');
        box.className = 'qph';
        box.innerHTML = [c, imr]
          .map(x => `<img src="${PHOTO_BASE}img/${x.f}-s.webp${ver(x)}" alt=""><img src="${loc(x, 's')}" alt="">`)
          .join('');
        document.getElementById('view').append(box);
        const I = [...box.querySelectorAll('img')];
        await Promise.all(
          I.map(i => new Promise(ok => (i.complete && i.naturalWidth ? ok() : i.addEventListener('load', ok)))).map(w =>
            Promise.race([w, new Promise(ok => setTimeout(ok, 5000))])
          )
        );
        const out = I.map(i => ({src: i.getAttribute('src'), vb: i.style.getPropertyValue('object-view-box'), ok: i.naturalWidth > 0}));
        box.remove();
        // As the browser writes it back (inset(7.5% 1.5% 7.5% 1.5%) reads inset(7.5% 1.5%)).
        const n = document.createElement('i');
        n.style.setProperty('object-view-box', photoCropOf(photoOnline(c.src, 's'), idx));
        return {want: n.style.getPropertyValue('object-view-box'), out};
      });
      const [c1, c2, i1, i2] = cr.out;
      if (![c1, c2].every(x => x.ok && /\/medium\./.test(x.src) && x.vb === cr.want && cr.want))
        fails.push(`R2 cut off: a cropped photo from its online original lacks its crop (${JSON.stringify([cr.want, c1, c2])})`);
      if (![i1, i2].every(x => x.ok && x.src.startsWith('img/') && !x.vb))
        fails.push(`R2 cut off: an IMR lecture photo did not come from the site's img/ (${JSON.stringify([i1, i2])})`);
      // A turned photo (Pierre's rotation baked into its file, ro: 90) shown from its online original:
      // cut and turned in a canvas (app.js turnSet), on an element that fell back and on one made afterwards, its
      // figure's backdrop and its 480 px step too; never the original the wrong way up.
      const tu = await p.evaluate(async () => {
        const c = [...photoIdx().f.values()].find(x => x.cr && !x.r && /inaturalist/.test(x.src || ''));
        c.ro = 90;
        const box = document.createElement('figure'),
          u = photoOnline(c.src, 's');
        box.className = 'qph';
        box.setAttribute('style', `--qbg:url('${u}')`);
        box.innerHTML = `<img src="${PHOTO_BASE}img/${c.f}-s.webp${ver(c)}" alt=""><img src="${loc(c, 's')}" data-lo="${u}" alt="">`;
        document.getElementById('view').append(box);
        const I = [...box.querySelectorAll('img')],
          o = new Image();
        o.src = u;
        const ready = i =>
          new Promise(ok => (i.complete && i.naturalWidth && /^blob:/.test(i.src) ? ok() : i.addEventListener('load', ok)));
        for (let k = 0; k < 50 && !I.every(i => /^blob:/.test(i.getAttribute('src') || '')); k++)
          await new Promise(ok => setTimeout(ok, 100));
        await Promise.race([Promise.all([...I, o].map(ready)), new Promise(ok => setTimeout(ok, 5000))]);
        const out = {
          want: [Math.round((c.cr[3] - c.cr[1]) * o.naturalHeight), Math.round((c.cr[2] - c.cr[0]) * o.naturalWidth)],
          im: I.map(i => ({
            src: (i.getAttribute('src') || '').slice(0, 5),
            size: [i.naturalWidth, i.naturalHeight],
            vb: i.style.getPropertyValue('object-view-box')
          })),
          lo: (I[1].dataset.lo || '').slice(0, 5),
          bg: box.style.getPropertyValue('--qbg').slice(0, 10)
        };
        box.remove();
        delete c.ro;
        return out;
      });
      if (
        !tu.im.every(x => x.src === 'blob:' && Math.abs(x.size[0] - tu.want[0]) <= 1 && Math.abs(x.size[1] - tu.want[1]) <= 1 && !x.vb) ||
        tu.lo !== 'blob:' ||
        !/^url\(['"]?blob:/.test(tu.bg)
      )
        fails.push(`R2 cut off: a turned photo from its online original is not cut and turned (${JSON.stringify(tu)})`);
      // The data's own turned photo (data.json ro, imr-p12_i8 today), as a question shows it once R2 failed (its online
      // original, loc: AWAY; R2 not asked): a blob: picture, which the host check takes as its online original (a draw
      // that showed it failed the next-question check below: #1442's smoke (net), 2026-11-21).
      const tf = await p.evaluate(async () => {
        const c = [...photoIdx().f.values()].find(x => x.src && !x.r && [90, 180, 270].includes(+x.ro));
        if (!c) return null;
        const box = document.createElement('div');
        box.id = 'turnprobe';
        box.innerHTML = `<figure class="qph"><img data-f="${c.f}" src="${loc(c, 's')}" alt=""></figure>`;
        document.getElementById('view').append(box);
        const i = box.querySelector('img');
        for (let k = 0; k < 50 && !(/^blob:/.test(i.getAttribute('src') || '') && i.complete && i.naturalWidth); k++)
          await new Promise(ok => setTimeout(ok, 100));
        return c.f;
      });
      if (tf) {
        const off = await misplaced(p, '#turnprobe img'),
          u = await p.evaluate(() => document.querySelector('#turnprobe img').getAttribute('src') || '');
        if (!/^blob:/.test(u) || off.length)
          fails.push(`R2 cut off: the data's turned photo is not taken as from its online original (${tf} ${u} ${off})`);
      }
      await p.evaluate(() => document.querySelectorAll('#turnprobe').forEach(x => x.remove()));
      const n = asked;
      // A question none of whose photos showed takes no answer (its answers are closed): said as a failure of this
      // check, never a click that waits 30 s and stops every check after it.
      await qa.install(p);
      if (!(await p.$(qa.SEL)))
        fails.push('R2 cut off: the question took no answer (none of its photos showed, so its answers were closed)');
      else {
        await p.evaluate(() => smokeAnswer(false));
        await p.evaluate(() => document.querySelectorAll('.unlock .next, .achpop').forEach(x => x.click && x.click()));
        await p.click('#next', {timeout: 10000}).catch(() => fails.push('R2 cut off: no Next after the answer'));
        const s2 = (await shown(p)) || [],
          off2 = await misplaced(p);
        if (!s2.length || off2.length || asked !== n)
          fails.push(`R2 cut off: the next question asked R2 again (${asked - n} requests) or did not show (${off2.length ? off2 : s2})`);
      }
      // R2 given up by quiz preloads (app.js r2Failed: R2_OUT photos in a row), no element having failed yet: the crops
      // are drawn from then on too, not only after an element's fallback.
      const pre = await p.evaluate(async () => {
        ((R2 = true), (AWAY = false), R2RUN.clear());
        if (CROPW) CROPW.disconnect();
        CROPW = null;
        const U = Array.from({length: R2_OUT}, (_, k) => `${PHOTO_BASE}img/no-such-photo${k}-s.webp`),
          x = {urls: U, held: [], r2try: new Set(U)};
        ONQ = x;
        PF.push(x);
        pump();
        for (let k = 0; k < 50 && !AWAY; k++) await new Promise(ok => setTimeout(ok, 100));
        return {away: AWAY, watch: !!CROPW};
      });
      if (!pre.away || !pre.watch) fails.push(`R2 cut off: a failure from a preload did not start the crop watch (${JSON.stringify(pre)})`);
      if (errs.length) fails.push('R2 cut off: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // e. The admin, R2 cut off: a downloaded, cropped photo shown from its online original keeps its published crop
    // on its genus page.
    {
      const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')),
        C = JSON.parse(fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8')),
        [g, ph] = Object.entries(D.cand || {})
          .flatMap(([g, L]) => L.map(x => [g, x]))
          .find(([g, x]) => x.cr && !x.r && ((C.genera || {})[g] || {}).add && C.genera[g].add[x.f] && !(C.exclude || {})[x.f]);
      const ctx = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await inatLocal(ctx);
      const p = await ctx.newPage(),
        errs = [];
      p.on('pageerror', e => errs.push(e.message));
      await p.goto(base + 'admin.html?demo#coral/photos/tree/key/' + encodeURIComponent(g));
      const sel = `figure[data-f="${ph.f}"] img`;
      await p.waitForSelector(sel, {timeout: 20000}).catch(() => {});
      await p.evaluate(s => document.querySelector(s) && document.querySelector(s).scrollIntoView(), sel);
      const st = await p
        .waitForFunction(
          s => {
            const i = document.querySelector(s);
            return (
              i &&
              /\/photos\//.test(i.getAttribute('src')) &&
              i.complete && {src: i.getAttribute('src'), vb: i.style.getPropertyValue('object-view-box')}
            );
          },
          sel,
          {timeout: 15000}
        )
        .then(h => h.jsonValue())
        .catch(() => null);
      if (!st || !st.vb)
        fails.push(`Admin, R2 cut off: a cropped photo from its online original lacks its crop (${g} ${ph.f} ${JSON.stringify(st)})`);
      if (errs.length) fails.push('Admin, R2 cut off: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // f. The admin under the service worker, R2 cut off: each photo falls back on its own and the tab keeps asking R2,
    // where the worker keeps its offline copies (one failure never sends every later photo online, past them).
    {
      const ctx = await b.newContext({viewport: {width: 1280, height: 900}});
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await inatLocal(ctx);
      const p = await ctx.newPage(),
        errs = [];
      p.on('pageerror', e => errs.push(e.message));
      await p.goto(base + 'admin.html?demo#coral/inbox/todo/all');
      await p.evaluate(() =>
        Promise.race([
          navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready),
          new Promise(ok => setTimeout(ok, 30000))
        ]).catch(() => {})
      );
      if (!(await p.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 30000}).catch(() => null)))
        fails.push('Admin, R2 cut off, service worker: it never took the page over');
      else {
        await p.goto(base + 'admin.html?demo#coral/photos/tree/key/Acropora');
        await p.reload(); // a hash change alone keeps the page from before the worker
        // A photo of the genus page shown from its online original: R2 failed for it.
        const ok = await p
          .waitForFunction(
            () => [...document.querySelectorAll('figure[data-f] img')].some(i => /\/photos\//.test(i.getAttribute('src')) && i.complete),
            null,
            {
              timeout: 20000
            }
          )
          .then(() => true)
          .catch(() => false);
        if (!ok) fails.push('Admin, R2 cut off, service worker: no photo fell back to its online original');
        if (!(await p.evaluate(() => R2 && !AWAY)))
          fails.push('Admin, R2 cut off, service worker: the tab gave R2 up (its offline copies are there)');
      }
      if (errs.length) fails.push('Admin, R2 cut off, service worker: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // b2. R2 failing once per file (a passing error): each photo is asked from R2 a second time and
    // shows from R2; the page keeps reading R2 (core.js photoRetry, quiz.js preloads).
    {
      const {ctx, p, errs} = await ctxOf();
      const once = new Set();
      await ctx.route(
        u => u.href.startsWith(R2),
        r => {
          const url = r.request().url();
          if (!once.has(url)) return (once.add(url), r.abort());
          const f = STUB.file(decodeURIComponent(new URL(url).pathname).replace(/^\/img\//, '')); // a stand-in for an R2-only photo
          return f
            ? r.fulfill({status: 200, contentType: 'image/webp', headers: {'Access-Control-Allow-Origin': '*'}, body: fs.readFileSync(f)})
            : r.fulfill({status: 404});
        }
      );
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      const s = ((await shown(p)) || []).filter(u => !/inaturalist/.test(u));
      if (!s.length || !s.every(u => u.startsWith(R2 + 'img/')) || (await p.$('#qfail')))
        fails.push(`R2 failing once: the photos did not come from R2 on the second try (${s})`);
      if (!(await p.evaluate(() => R2))) fails.push('R2 failing once: the page gave R2 up after one passing error');
      if (errs.length) fails.push('R2 failing once: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // d. The app under its service worker, R2 cut off: each photo of the question falls back on its own, to its online
    // original or img/, and the page keeps asking R2 (the worker serves its offline copies under R2's address and fails
    // at once while R2 is out), so a photo kept offline is never missed for an online one.
    {
      const ctx = await b.newContext({viewport: {width: 390, height: 800}});
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await inatLocal(ctx);
      await ctx.addInitScript(() => {
        try {
          localStorage.setItem('reefid-tour', '1');
          localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
        } catch (e) {}
      });
      const p = await ctx.newPage(),
        errs = [];
      p.on('pageerror', e => errs.push(e.message));
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      // The app registers its worker on https only (app.js, tier 5): registered here as in check 9; it takes the page over
      // (clients.claim), and the reload is then all its own.
      await p.evaluate(() =>
        Promise.race([
          navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready),
          new Promise(ok => setTimeout(ok, 30000))
        ]).catch(() => {})
      );
      if (!(await p.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 30000}).catch(() => null)))
        fails.push('R2 cut off, service worker: it never took the page over');
      else {
        await p.reload();
        await ready(p);
        const s = (await shown(p)) || [],
          off = await misplaced(p);
        if (!s.length || off.length || (await p.$('#qfail')))
          fails.push(
            `R2 cut off, service worker: the game photos did not fall back to their online original or the site (${off.length ? off : s})`
          );
        if (!(await p.evaluate(() => swOn() && R2 && !AWAY)))
          fails.push('R2 cut off, service worker: the page gave R2 up (its offline copies are there)');
      }
      if (errs.length) fails.push('R2 cut off, service worker: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // g. The photos that live on R2 only (Photos out of the repo, step 2: no copy in img/): with R2 answering, one shows
    // from R2 in the app and the site is asked nothing for it; in the admin, a downloaded, cropped one shows from R2
    // with its crop baked in (no crop drawn), and once Pierre's draft crop differs, from its original (iNaturalist
    // medium for a tile, large enlarged) with the draft crop drawn (admin.js crSrc), never from img/.
    {
      const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8')),
        C = JSON.parse(fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8')),
        [g, ph] = Object.entries(D.cand || {})
          .flatMap(([g, L]) => L.map(x => [g, x]))
          .find(([g, x]) => x.cr && !x.r && x.src && ((C.genera || {})[g] || {}).add && C.genera[g].add[x.f] && !(C.exclude || {})[x.f]);
      for (const admin of [false, true]) {
        const ctx = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
        await ctx.route(
          u => !u.href.startsWith(base),
          r => r.abort()
        );
        await inatLocal(ctx);
        await fromR2(ctx);
        let site = 0;
        ctx.on('request', r => r.url().startsWith(base + 'img/' + ph.f) && site++);
        const p = await ctx.newPage(),
          errs = [];
        p.on('pageerror', e => errs.push(e.message));
        const at = admin ? 'Admin' : 'App';
        if (!admin) {
          await p.goto(base + '#home');
          await ready(p);
          const st = await p.evaluate(async f => {
            const x = photoLook(f),
              i = document.createElement('img');
            i.src = loc(x, 's');
            document.getElementById('view').append(i);
            await new Promise(ok => ((i.onload = i.onerror = ok), setTimeout(ok, 5000)));
            return {src: i.getAttribute('src'), ok: i.naturalWidth > 0};
          }, ph.f);
          if (!st.ok || !st.src.startsWith(R2 + 'img/' + ph.f + '-s.webp'))
            fails.push(`${at}, R2 answering: a photo that lives on R2 only did not show from R2 (${JSON.stringify(st)})`);
        } else {
          await p.goto(base + 'admin.html?demo#coral/photos/tree/key/' + encodeURIComponent(g));
          const sel = `figure[data-f="${ph.f}"] img`;
          await p.waitForSelector(sel, {timeout: 20000}).catch(() => {});
          await p.evaluate(s => document.querySelector(s) && document.querySelector(s).scrollIntoView(), sel);
          const look = () =>
            p
              .waitForFunction(
                s => {
                  const i = document.querySelector(s);
                  return (
                    i && i.complete && i.naturalWidth > 0 && {src: i.getAttribute('src'), vb: i.style.getPropertyValue('object-view-box')}
                  );
                },
                sel,
                {timeout: 15000}
              )
              .then(h => h.jsonValue())
              .catch(() => null);
          const st = await look();
          if (!st || !st.src.startsWith(R2 + 'img/' + ph.f) || st.vb)
            fails.push(
              `${at}, R2 answering: a downloaded, cropped photo did not show from R2 with its crop baked in (${g} ${ph.f} ${JSON.stringify(st)})`
            );
          await p.evaluate(f => ((DRAFT.crop = {...(DRAFT.crop || {}), [f]: [0.1, 0.1, 0.9, 0.9]}), render()), ph.f);
          await p.evaluate(s => document.querySelector(s) && document.querySelector(s).scrollIntoView(), sel);
          const st2 = await look();
          if (!st2 || !/\/photos\/\d+\/(medium|large)\./.test(st2.src) || !/inset\(10%/.test(st2.vb))
            fails.push(`${at}, R2 answering: a new draft crop was not previewed on the original (${g} ${ph.f} ${JSON.stringify(st2)})`);
        }
        if (site) fails.push(`${at}, R2 answering: the site's img/ was asked for a photo that lives on R2 only (${site})`);
        if (errs.length) fails.push(`${at}, R2 answering: ` + errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
    }
    // h. R2 switched off (core.js PHOTO_BASE ''): the photos with an online original come from it (the site has no copy
    // since step 2), the others from img/, and R2 is asked nothing.
    {
      const {ctx, p, errs} = await ctxOf();
      const core = fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8').replace(/const PHOTO_BASE = '[^']*'/, "const PHOTO_BASE = ''");
      await ctx.route(/\/core\.js(\?|$)/, r => r.fulfill({contentType: 'text/javascript', body: core}));
      let asked = 0;
      p.on('request', r => r.url().startsWith(R2) && asked++);
      await p.goto(base + '#coral/practice/quiz');
      await ready(p);
      const s = (await shown(p)) || [],
        off = await misplaced(p);
      if (!s.length || off.length || (await p.$('#qfail')))
        fails.push(`R2 switched off: the game photos did not come from their online original or the site (${off.length ? off : s})`);
      if (asked) fails.push(`R2 switched off: R2 was asked ${asked} time(s)`);
      if (errs.length) fails.push('R2 switched off: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // c. Under the service worker (a bare page, as in 6).
    {
      const f = fs.readdirSync(path.join(ROOT, 'img')).find(x => x.endsWith('-s.webp')),
        g = f.replace(/-s\.webp$/, '-t.webp');
      const ctx = await b.newContext({viewport: {width: 390, height: 800}});
      await ctx.route(
        u => !u.href.startsWith(base),
        r => r.abort()
      );
      await ctx.route(base + 'sw-test.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>t</title>'}));
      const p = await ctx.newPage();
      await p.goto(base + 'sw-test.html');
      await p.evaluate(() =>
        Promise.race([
          navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready),
          new Promise(ok => setTimeout(ok, 30000))
        ]).catch(() => {})
      );
      await p
        .waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 20000})
        .catch(() => fails.push('Service worker: did not take the page over'));
      const load = u =>
        p.evaluate(
          u =>
            new Promise(ok => {
              const i = new Image();
              i.onload = () => ok(i.naturalWidth > 0);
              i.onerror = () => ok(false);
              i.src = u;
            }),
          u
        );
      // The type of the reply kept for u in the photo cache, once it is there. The worker keeps a photo after handing it
      // to the page (sw.js photo, keep: the cache write is not awaited, the page does not wait for it), so read at once
      // after the load it is often not there yet (missing at the image's load event in most loads, or "not kept as a
      // CORS reply (undefined)" on a busy machine). Up to 5 s. (Polled in the page:
      // Playwright's waitForFunction takes a returned Promise as a truthy value at once.)
      const kept = u =>
        p.evaluate(async u => {
          for (let k = 0; k < 100; k++) {
            const r = await caches.match(u, {ignoreVary: true});
            if (r) return r.type;
            await new Promise(ok => setTimeout(ok, 50));
          }
        }, u);
      // R2 answering: asked in CORS mode (an opaque reply is never kept), and kept.
      await fromR2(ctx);
      if (!(await load(R2 + 'img/' + g))) fails.push('Service worker: an R2 photo did not load from R2');
      const t = await kept(R2 + 'img/' + g);
      if (t !== 'cors') fails.push(`Service worker: the R2 photo was not kept as a CORS reply (${t})`);
      // R2 cut off: the worker does not serve the site's copy (the page picks the next source: the online original, or
      // img/ for a photo with none), asks the site nothing for it, and keeps nothing.
      let r2hits = 0,
        site = 0;
      await ctx.route(
        u => u.href.startsWith(R2),
        r => (r2hits++, r.abort())
      );
      ctx.on('request', r => r.url().startsWith(base + 'img/') && site++); // the worker's requests too
      if (await load(R2 + 'img/' + f)) fails.push('Service worker: R2 cut off, the worker still served a photo (the site’s copy)');
      if (site) fails.push(`Service worker: R2 cut off, the worker asked the site for the photo (${site})`);
      if (r2hits < 2) fails.push(`Service worker: R2 was asked ${r2hits} time(s), not twice (a passing error gets a second try)`);
      if (await kept(R2 + 'img/' + f)) fails.push('Service worker: a photo R2 did not give was kept');
      // R2 failed twice: for a while the worker fails at once (sw.js R2_PAUSE), no request held on R2.
      const n2 = r2hits,
        t2 = Date.now();
      if ((await load(R2 + 'img/' + f.replace(/-s\.webp$/, '.webp'))) || r2hits !== n2 || Date.now() - t2 > 600)
        fails.push(`Service worker: after R2 failed, the next photo asked R2 again (${r2hits - n2}) or did not fail at once`);
      // A photo kept under its R2 address is still served while R2 is cut off.
      if (!(await load(R2 + 'img/' + g))) fails.push('Service worker: R2 cut off, a photo kept under its R2 address was not served');
      // Offline: a photo kept under the site's address is served for its R2 address.
      const h = f.replace(/-s\.webp$/, '-m.webp');
      await load(base + 'img/' + h);
      await ctx.route(
        u => u.href.startsWith(R2) || u.href.startsWith(base + 'img/'),
        r => r.abort()
      );
      if (!(await load(R2 + 'img/' + h))) fails.push('Service worker: offline, a photo kept from the site was not served for R2');
      await ctx.close();
    }
  }
  // 11. A local copy never reaches the sheet, reads included, whatever host it opens the app on (app.js LOCAL: any copy
  // but the deployed site, a browser driven by a program even there; rule D1: a test on a made-up host name must not
  // reach the sheet; REE-341: review copies read the photo statistics). Every fetch and beacon the page makes is
  // recorded from before its first script, and every request that leaves this server is recorded and refused; the sync
  // script's hosts are mapped to this computer too, so a request that escaped both could not reach Google. Through
  // start-up, the statistics' refresh on a return to the tab, a subject switch, offline and back online, the leaderboard
  // and the achievements, the senders of anonymous answers, reports and events, and a signed-in save and load.
  {
    const bw = await chromium.launch({
      args: ['--host-resolver-rules=MAP coral.test 127.0.0.1, MAP script.google.com 127.0.0.1, MAP script.googleusercontent.com 127.0.0.1']
    });
    const ctx = await bw.newContext({serviceWorkers: 'block'}),
      home = `http://coral.test:${server.address().port}/`,
      SHEET = /script\.google|googleusercontent/,
      out = [];
    await ctx.route(
      u => !u.href.startsWith(home),
      r => (SHEET.test(r.request().url()) && out.push(`${r.request().method()} ${r.request().url()}`), r.abort())
    );
    await ctx.addInitScript(() => {
      localStorage.setItem('reefid-tour', '1');
      localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
      const f = window.fetch,
        b = navigator.sendBeacon && navigator.sendBeacon.bind(navigator),
        sheet = u => /script\.google|googleusercontent/.test(String((u && u.url) || u));
      window.SHEET_TRIES = [];
      window.fetch = (u, o) => (sheet(u) && SHEET_TRIES.push(`${(o && o.method) || 'GET'} ${String((u && u.url) || u)}`), f(u, o));
      if (b) navigator.sendBeacon = (u, d) => (sheet(u) && SHEET_TRIES.push(`BEACON ${u}`), b(u, d));
    });
    const p = await ctx.newPage();
    await p.goto(home + '#home');
    await p.waitForFunction(
      () => window.APP_READY && typeof sendAnon === 'function' && typeof sendEvents === 'function' && typeof syncPush === 'function',
      null,
      {
        timeout: 60000
      }
    );
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(ok => setTimeout(ok, ms)),
        steps = [];
      const step = async (name, fn) => {
        const n = SHEET_TRIES.length;
        await Promise.resolve()
          .then(fn)
          .catch(() => {});
        await wait(300);
        if (SHEET_TRIES.length > n) steps.push(name);
      };
      await step('start-up', () => wait(1000));
      // Back to the tab after 10 minutes away: the photo statistics' refresh (sync.js loadStats).
      await step('return to the tab', () => ((statsAt = 0), document.dispatchEvent(new Event('visibilitychange'))));
      await step('statistics', () => loadStats());
      // Every subject with statistics of its own (core.js SUBJECTS stats), as a switch to it asks them, and a switch.
      await step('a subject’s own statistics', () => SUBJECTS.filter(S => S.stats).forEach(S => loadOwnStats(S)));
      await step('subject switch', () => setSubject(SUBJECTS.find(S => S !== SUBJ).id));
      await step('leaderboard', () => (go('board'), loadBoard()));
      await step('achievements', () => (go('ach'), loadAchs()));
      await step('anonymous answers, reports, events', () => {
        localStorage.setItem('reefid-anonq', JSON.stringify([{id: 'w1', t: Date.now(), g: 'Acropora', a: 'Porites', ok: 0}]));
        localStorage.setItem('reefid-reports', JSON.stringify([{k: 'photo', m: 'test'}]));
        sendAnon();
        sendReports();
        sendEvents();
      });
      // Signed in (an account saved on this device): neither its save nor its load reaches the sheet.
      await step('signed-in save and load', async () => {
        SYNC = {name: 'Local test', pin: '1234', dirty: true, log: [{id: 'w2', t: Date.now(), g: 'Acropora', a: 'Acropora', ok: 1}]};
        await Promise.resolve(syncPush()).catch(() => {});
        await Promise.resolve(syncGet()).catch(() => {});
        SYNC = null;
      });
      await step('leaving the page', () => window.dispatchEvent(new Event('pagehide')));
      return {local: LOCAL, steps};
    });
    // Offline, then back online: the senders that wait for the line (sync.js 'online').
    await ctx.setOffline(true);
    await p.evaluate(() => window.dispatchEvent(new Event('offline')));
    await ctx.setOffline(false);
    const online = await p.evaluate(async () => {
      const n = SHEET_TRIES.length;
      window.dispatchEvent(new Event('online'));
      await new Promise(ok => setTimeout(ok, 500));
      return SHEET_TRIES.length > n;
    });
    if (online) r.steps.push('back online');
    const tries = await p.evaluate(() => SHEET_TRIES);
    if (!r.local) fails.push('A browser driven by a program on a made-up host name does not count as a local copy');
    if (r.steps.length || tries.length)
      fails.push(`A local copy asked the sheet (${r.steps.join(', ')}): ${tries.slice(0, 3).join(' | ').slice(0, 300)}`);
    if (out.length) fails.push(`A local copy's request to the sheet left the page: ${out.slice(0, 3).join(' | ').slice(0, 300)}`);
    await bw.close();
  }
  // 14. Auto photo quality follows the line (REE-340), on local mirror photos (img/, the site's own copies) and a real HTTP
  // cache, in a browser that reaches nothing but this server (the host resolver, not a route: a route would switch the
  // cache off). One device (one context, one storage), the same photos in each run: fast then slow in one visit; the
  // next visit from the cache on the slow line (the saved estimate kept, photos already held are zero-byte hits, no
  // sample); then the line is fast again; the explicit Full and Saver choices throughout. The estimate, not the first
  // question's pick, is what is checked: the first photos of a visit are chosen before any new sample (they cost a
  // slow line the wait the issue described). Then, in the same real page, the cases a real line cannot be made to give on
  // demand (a 304, a header-only reply, a photo origin that hides its timing, an hour passing): the app's own functions
  // on a made-up Resource Timing and clock; and the saved estimate read at launch, alive, expired, or an old bare number.
  {
    const bl = introsOn(await chromium.launch({args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']}));
    const tiny = fs
      .readdirSync(path.join(ROOT, 'img'))
      .filter(f => /-s\.webp$/.test(f))
      .sort()
      .map(f => [`img/${f}`, fs.statSync(path.join(ROOT, 'img', f)).size]);
    // Two sets of mirror photos nothing else asks for here (the quiz takes 960 px files on this screen): about 120 KB
    // each, for the slow line and for the fast one.
    const take = () => {
      const S = [];
      for (let kb = 0; kb < 120000 && tiny.length;) {
        const [u, n] = tiny.shift();
        S.push(u);
        kb += n;
      }
      return S;
    };
    const SLOW_SET = take(),
      FAST_SET = take();
    const LINE = {slow: 10750, fast: -1}; // bytes/s: 86 kbit/s (REE-324's emulated field line), and none
    CACHE = true;
    const ctx = await bl.newContext({viewport: {width: 390, height: 800}, deviceScaleFactor: 2, serviceWorkers: 'block'});
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('reefid-tour', '1');
        localStorage.setItem('reefid-sync-coral-start', '{"c":"new","t":1}');
      } catch (e) {}
    });
    const line = async (p, bps) => {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      const set = k =>
        cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          downloadThroughput: LINE[k],
          uploadThroughput: LINE[k],
          latency: k === 'slow' ? 50 : 0
        });
      await set(bps);
      return set;
    };
    // Fetches the files (the page's own requests, on the line it is on now), then reads the app's estimate once its
    // 2 s throttle (linkMeasure) has passed.
    const load = async (p, urls) => {
      await p.evaluate(U => Promise.all(U.map(u => fetch(u).then(r => r.arrayBuffer()))), urls);
      await p.waitForTimeout(2100);
      return p.evaluate(() => ({bps: linkMeasure(), saver: saver(), fit: fit(390), pq: PQ}));
    };
    const ONE = (s, m) => `${m}: ${JSON.stringify(s)}`;
    // Visit 1: a fast line. The page's own files (scripts, data: ~800 KB) are the sample.
    const p1 = await ctx.newPage(),
      errs = [];
    p1.on('pageerror', e => errs.push(e.message));
    await p1.goto(base + '#coral/practice/quiz');
    await ready(p1);
    await p1.waitForTimeout(2100);
    const v1 = await p1.evaluate(() => ({bps: linkMeasure(), saver: saver(), fit: fit(390)}));
    if (!(v1.bps > 5e5) || v1.saver || v1.fit === 's') fails.push(ONE(v1, 'Fast first visit did not keep the big files'));
    // The line drops to 86 kbit/s in this visit: 120 KB of specimens cross it. The page's average since its start (~1 MB over
    // a few seconds, then 120 KB over ~11 s) would still read fast; the newest transfers read slow.
    await line(p1, 'slow');
    const v2 = await load(p1, SLOW_SET);
    if (!(v2.bps > 0 && v2.bps < 5e5) || !v2.saver || v2.fit !== 's')
      fails.push(ONE(v2, 'Fast then slow in one visit: Auto did not follow the line'));
    await p1.close();
    // Visit 2: the slow line from the start, the page's files from the cache (zero-byte). The saved slow estimate stands.
    const p2 = await ctx.newPage();
    p2.on('pageerror', e => errs.push(e.message));
    const set2 = await line(p2, 'slow');
    await p2.goto(base + '#coral/practice/quiz', {waitUntil: 'commit'});
    await p2.waitForFunction(() => window.APP_READY && document.querySelector('#view .qstage img'), null, {timeout: 120000});
    const first = await p2.evaluate(() => ({
      saver: saver(),
      imgs: [...document.querySelectorAll('#view .qstage img')].map(i => i.getAttribute('src'))
    }));
    if (!first.saver) fails.push(ONE(first, 'Slow launch from the cache lost the saved slow estimate'));
    // Photos already held come from the cache: zero bytes, instant. They are not a fast line.
    const held = await load(p2, SLOW_SET);
    const zero = await p2.evaluate(
      U =>
        U.map(u =>
          performance
            .getEntriesByType('resource')
            .filter(e => e.name.endsWith(u))
            .map(e => e.transferSize)
        ),
      SLOW_SET
    );
    if (!zero.every(a => a.length > 0 && a.every(n => n === 0)))
      fails.push(
        `The fixture's second fetch of the photos was not a cache hit (transferSize ${JSON.stringify(zero)}): the HTTP cache is off`
      );
    if (!held.saver || !(held.bps > 0 && held.bps < 5e5)) fails.push(ONE(held, 'Cache hits were taken for a fast line'));
    // Explicit choices ignore the line, the estimate staying what it is.
    const choose = async q => {
      await p2.evaluate(q => (PQ = q), q);
      return p2.evaluate(() => ({fit: fit(390), saver: saver()}));
    };
    const full = await choose('full'),
      sav = await choose('saver');
    if (full.fit !== '') fails.push(ONE(full, 'Full on a slow line did not keep the 1600 px files'));
    if (sav.fit !== 's') fails.push(ONE(sav, 'Saver on a slow line did not take the 480 px files'));
    await choose('auto');
    // Visit 2 goes on a fast line (the player is back on Wi-Fi): new photos cross it at once.
    await set2('fast');
    const v3 = await load(p2, FAST_SET);
    if (!(v3.bps > 5e5) || v3.saver || v3.fit === 's') fails.push(ONE(v3, 'Slow then fast: Auto kept the slow estimate'));
    const sav2 = await choose('saver'),
      full2 = await choose('full');
    if (sav2.fit !== 's') fails.push(ONE(sav2, 'Saver on a fast line did not take the 480 px files'));
    if (full2.fit !== '') fails.push(ONE(full2, 'Full on a fast line did not take the 1600 px files'));
    // The saved estimate at launch (each a new page on the device's storage, the page's own files from the cache so no
    // sample of its own): alive and slow, alive and fast, expired, and the bare number older apps saved.
    const reopen = async val => {
      await p2.evaluate(v => localStorage.setItem('reefid-link', v), JSON.stringify(val));
      const p = await ctx.newPage();
      await p.goto(base + '#coral/progress');
      await ready(p);
      const r = await p.evaluate(() => ({
        bps: linkMeasure(),
        saver: saver(),
        // what crossed the line at this launch (a sample of its own would replace the saved estimate)
        net: performance
          .getEntriesByType('resource')
          .filter(e => e.transferSize > 0)
          .map(e => `${e.name.split('/').pop().slice(0, 30)}:${e.transferSize}`)
          .slice(0, 6)
      }));
      await p.close();
      return r;
    };
    const AGO = ms => Date.now() - ms;
    const slowAlive = await reopen({b: 90000, t: AGO(60000)}),
      fastAlive = await reopen({b: 9e6, t: AGO(60000)}),
      stale = await reopen({b: 90000, t: AGO(2 * 36e5)}),
      oldFast = await reopen({b: 9e6, t: AGO(2 * 36e5)}),
      bare = await reopen(90000);
    if (slowAlive.bps !== 90000 || !slowAlive.saver) fails.push(ONE(slowAlive, 'A slow estimate a minute old was not kept at launch'));
    if (fastAlive.bps !== 9e6 || fastAlive.saver) fails.push(ONE(fastAlive, 'A fast estimate a minute old was not kept at launch'));
    for (const [k, s] of Object.entries({stale, oldFast, bare}))
      if (s.bps !== 0 || s.saver) fails.push(ONE(s, `An expired (or undated) estimate (${k}) still decided at launch`));
    // Made-up Resource Timing and clock, on the app's own linkMeasure and saver (nothing sent, nothing downloaded).
    const syn = await p2.evaluate(() => {
      const O = performance.timeOrigin,
        now0 = Date.now,
        out = {};
      let E = [],
        T = 0;
      performance.getEntriesByType = t => (t === 'resource' ? E : Object.getPrototypeOf(performance).getEntriesByType.call(performance, t));
      Date.now = () => O + T;
      const reset = () => (
        (E = []),
        (T = 0),
        (linkBps = 0),
        (linkT = 0),
        (linkAt = 0),
        (PQ = 'auto'),
        localStorage.removeItem('reefid-link')
      );
      // A transfer of kb KB begun `from` ms after navigation, arriving at kbps kbit/s.
      const x = (from, kb, kbps, o = {}) =>
        E.push({
          responseStart: from,
          responseEnd: from + (kb * 8000) / kbps,
          encodedBodySize: kb * 1000,
          transferSize: kb * 1000 + 300,
          ...o
        });
      const at = ms => ((T = ms), saver());
      try {
        // no sample: 40 cache hits (zero-byte), 20 304s, 20 header-only replies, 20 from a photo origin that hides its timing
        reset();
        for (let i = 0; i < 40; i++) x(100 + i * 5, 50, 1e9, {transferSize: 0});
        for (let i = 0; i < 20; i++) x(1000 + i * 50, 50, 1e9, {transferSize: 300});
        for (let i = 0; i < 20; i++) x(2500 + i * 50, 0, 1e9, {transferSize: 400, encodedBodySize: 0});
        for (let i = 0; i < 20; i++) E.push({responseStart: 0, responseEnd: 900 + i, encodedBodySize: 0, transferSize: 0});
        out.noSample = [at(30000), linkBps, localStorage.getItem('reefid-link')];
        // fast, then slow in one visit: 2 MB in 2 s, then two 30 KB photos at 86 kbit/s
        reset();
        x(0, 2000, 8000);
        out.fast = [at(2500), linkBps];
        x(3000, 30, 86);
        x(6000, 30, 86);
        out.fastThenSlow = [at(10000), linkBps];
        // slow, then fast: 60 KB at 86 kbit/s, then four 40 KB photos at 8 Mbit/s; cache hits after them change nothing
        reset();
        x(0, 60, 86);
        out.slow = [at(8000), linkBps];
        for (let i = 0; i < 4; i++) x(9000 + i * 400, 40, 8000);
        out.slowThenFast = [at(12000), linkBps];
        reset();
        x(0, 60, 86);
        at(8000);
        for (let i = 0; i < 40; i++) x(9000 + i * 5, 50, 1e9, {transferSize: 0});
        for (let i = 0; i < 20; i++) x(9300 + i * 20, 50, 1e9, {transferSize: 300});
        out.slowThenCached = [at(12000), linkBps];
        // an hour passing: the estimate goes (in the page too), the transfers older than that are no sample
        reset();
        x(0, 60, 86);
        at(8000);
        out.hourBefore = [at(36e5 - 1000), linkBps];
        out.hourAfter = [at(36e5 + 20000), linkBps];
        reset();
        x(0, 800, 8000);
        out.oldTransfers = [at(2 * 36e5), linkMeasure()];
        // under LINK.MIN (40 KB) nothing is concluded
        reset();
        x(0, 30, 86);
        out.underMin = [at(4000), linkBps];
        // the browser's data saver still decides; Full and Saver chosen ignore the estimate
        reset();
        x(0, 60, 86);
        at(8000);
        PQ = 'full';
        out.fullSlow = [saver(), fit(390)];
        PQ = 'saver';
        out.saverSlow = [saver(), fit(390)];
        reset();
        x(0, 800, 8000);
        at(2000);
        PQ = 'saver';
        out.saverFast = [saver(), fit(390)];
        PQ = 'full';
        out.fullFast = [saver(), fit(390)];
      } finally {
        delete performance.getEntriesByType;
        Date.now = now0;
        PQ = 'auto';
        linkBps = 0;
        linkT = 0;
        linkAt = 0;
        localStorage.removeItem('reefid-link');
      }
      return out;
    });
    const S = JSON.stringify,
      bad = (k, ok, why) => ok || fails.push(`Line estimate, made-up timing: ${why} (${k}: ${S(syn[k])})`);
    bad(
      'noSample',
      syn.noSample[0] === false && syn.noSample[1] === 0 && syn.noSample[2] === null,
      'a cache hit, 304, header-only or hidden reply was taken for a sample'
    );
    bad('fast', syn.fast[0] === false && syn.fast[1] > 5e6, 'a fast line did not read fast');
    bad('fastThenSlow', syn.fastThenSlow[0] === true && syn.fastThenSlow[1] < 5e5, 'fast then slow in one visit kept the fast estimate');
    bad('slow', syn.slow[0] === true && syn.slow[1] < 2e5, 'a slow line did not read slow');
    bad('slowThenFast', syn.slowThenFast[0] === false, 'slow then fast in one visit kept the slow estimate');
    bad('slowThenCached', syn.slowThenCached[0] === true && syn.slowThenCached[1] === syn.slow[1], 'cache hits changed a slow estimate');
    bad('hourBefore', syn.hourBefore[0] === true, 'the estimate went before its hour');
    bad('hourAfter', syn.hourAfter[0] === false && syn.hourAfter[1] === 0, 'an estimate an hour old still decided');
    bad('oldTransfers', syn.oldTransfers[1] === 0, 'transfers of two hours ago made an estimate');
    bad('underMin', syn.underMin[1] === 0, 'under 40 KB made an estimate');
    bad('fullSlow', syn.fullSlow[0] === false && syn.fullSlow[1] === '', 'Full on a slow estimate did not keep 1600 px');
    bad('saverSlow', syn.saverSlow[0] === true && syn.saverSlow[1] === 's', 'Saver on a slow estimate did not take 480 px');
    bad('saverFast', syn.saverFast[0] === true && syn.saverFast[1] === 's', 'Saver on a fast estimate did not take 480 px');
    bad('fullFast', syn.fullFast[0] === false && syn.fullFast[1] === '', 'Full on a fast estimate did not keep 1600 px');
    if (errs.length) fails.push('Line estimate: ' + errs.slice(0, 3).join(' | '));
    CACHE = false;
    await bl.close();
  }
  await b.close();
  server.close();
  if (fails.length) {
    console.error(`Poor connection: ${fails.length} problem(s)\n` + fails.join('\n'));
    process.exit(1);
  }
  console.log(
    'Poor connection OK: start-up without curation.json, planned and preloaded questions, photo fallback and skip, kept leaderboard, photos dropped on leaving a page, service worker install with retries, photo sizes, start-up retries, new versions without a manual reload (without a service worker too), load order and links straight to a page, photos from R2 with the online original or the site as the fallback, the "photo missing" tile, Auto photo quality following the line.'
  );
})().catch(e => {
  console.error(e);
  process.exit(1);
});
