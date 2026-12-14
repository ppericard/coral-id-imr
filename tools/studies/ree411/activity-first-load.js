// REE-411 bench: the admin's first load of Activity on an emulated phone (390 px, 1.6 Mbps shared, 150 ms, CPU x4).
// usage: node tests/slot.js --name ree411 -- node tools/studies/ree411/activity-first-load.js <checkout root> [runs] [instant|modeled]
// (env LABEL, INSTR=1 CONSOLE=1 to log status0 calls, KBIT=, CPU=, SHOT=file.png). README.md says what it measures.
// Every request of the page (site files, GitHub API, sheet) goes through one fair-share pipe: latency, then the
// gzip size of the body at the shared bandwidth. The sheet is tests/gas.js (made-up players); replies are computed
// once before the run, so the node process does no work during it. "modeled": the Apps Script times of the Timings
// tab (REE-411 comment) are added to each sheet call.
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  zlib = require('zlib');
const ROOT = path.resolve(process.argv[2]);
const RUNS = Number(process.argv[3]) || 3;
const MODELED = process.argv[4] === 'modeled';
const BW = Number(process.env.KBIT || 1600) * 1000, LAT = 150, CPU = Number(process.env.CPU || 4);
const {chromium} = require('playwright');
const slot = require('../../../tests/slot.js'); // this file's own checkout, whatever ROOT (the checkout measured) holds
const {loadCodeGs} = require(path.join(ROOT, 'tests/gas.js'));

const TOK = 'ghp_write000000000000000000';
// ---- the made-up sheet: 12,006 answers, 20 devices (16 accounts, 4 never signed in), 3 subjects
const site = url => {
  const m = /raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/(.+)$/.exec(url);
  if (!m || !fs.existsSync(path.join(ROOT, m[1]))) return null;
  const t = fs.readFileSync(path.join(ROOT, m[1]), 'utf8');
  return {getResponseCode: () => 200, getContentText: () => t};
};
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'));
const GEN = Object.keys(data.gen);
const FAM = ['Damselfishes', 'Wrasses', 'Gobies', 'Butterflyfishes', 'Angelfishes', 'Groupers', 'Parrotfishes', 'Surgeonfishes'];
const SLUG = ['Nembrothidae', 'Chromodorididae', 'Phyllidiidae', 'Plakobranchidae'];
const PHOTOS = [];
for (const g of Object.keys(data.gen)) for (const v of Object.values(data.gen[g].views || {})) for (const p of v || []) if (p && p.f) PHOTOS.push(p.f);
for (let i = 0; PHOTOS.length < 40000; i++) PHOTOS.push(GEN[i % GEN.length].toLowerCase() + '-wide-' + (100000000 + ((i * 7919 + 13) % 899999999)));
console.error('photos for the made-up log:', PHOTOS.length);
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = L => L[Math.floor(rnd() * L.length)];
const T0 = Date.UTC(2026, 10, 1);
const NOW = Date.now();
const ans = (i, span) => {
  const sub = rnd() < 0.7 ? 'coral' : rnd() < 0.7 ? 'fish' : 'seaslug';
  const t = NOW - span + Math.floor((i / 1000) * 0) + Math.floor(rnd() * span);
  const ok = rnd() < 0.7 ? 1 : 0;
  const ph = [pick(PHOTOS), pick(PHOTOS), pick(PHOTOS), pick(PHOTOS)];
  const base = {
    id: 'a' + i,
    t: new Date(t).toISOString(),
    ok,
    m: rnd() < 0.8 ? 'quiz' : rnd() < 0.5 ? 'duel' : 'quiz|t',
    e: Math.round((0.4 + rnd() * 0.5) * 1e4) / 1e4,
    tz: 480,
    rt: Math.round((5 + rnd() * 20) * 10) / 10,
    th: Math.round(rnd() * 3e4) / 1e4,
    nw: rnd() < 0.2 ? 1 : 0,
    sc: {d: Math.round(rnd() * 1000) / 1000, m: Math.round(rnd() * 1000) / 1000, n: Math.round(rnd() * 1000) / 1000, l: 1, i: Math.round(rnd() * 100) / 100}
  };
  if (sub === 'coral') {
    const g = pick(GEN),
      w = pick(GEN);
    return {...base, g, a: ok ? g : w, ph: ph.join(' '), ch: [g, pick(GEN), pick(GEN), pick(GEN)].join(' ')};
  }
  const L = sub === 'fish' ? FAM : SLUG,
    g = pick(L);
  const pre = sub === 'fish' ? 'f:' : 's:';
  return {...base, s: sub, rk: 'family', g: pre + g, a: pre + (ok ? g : pick(L)), ph: ph.join(' '), tn: g, ta: g, ch: L.slice(0, 4).map(x => pre + x).join(' ')};
};
function buildSheet() {
  const s = loadCodeGs({cacheMax: 100000, fetch: site});
  const N = 12006,
    names = Array.from({length: 16}, (_, i) => 'Pl' + String.fromCharCode(97 + i) + 'x' + i);
  const per = Array.from({length: 20}, () => []);
  for (let i = 0; i < N; i++) {
    const d = Math.floor(rnd() * rnd() * 20);
    per[d].push(ans(i, 30 * 864e5));
  }
  names.forEach((n, k) => {
    for (let o = 0; o < per[k].length; o += 400) s.post({name: n, pin: '1234', data: {}, summary: {}, answers: per[k].slice(o, o + 400), dev: 'dev' + (1000 + k)});
  });
  for (let k = 16; k < 20; k++) for (let o = 0; o < per[k].length; o += 400) s.post({anon: 'devanon' + (100 + k), anonAnswers: per[k].slice(o, o + 400), av: '1-x'});
  return s;
}
const sheet = buildSheet();
console.error('sheet built: Answers rows', sheet.sheets.Answers.getLastRow() - 1);
// short: the short first answer of the log (REE-411 e). Its time is a model, never measured: the tab read of the Timings
// (2.3 s of the 5.9 s) at 7 of its 27 columns is 0.6 s, plus about 1 s the request keeps whatever it reads (SHORT_MS= changes it).
const SHEET_MS = MODELED
  ? {answers: 5900, short: Number(process.env.SHORT_MS || 1600), stats: 3000, users: 4000, other: 1500}
  : {answers: 0, short: 0, stats: 0, users: 0, other: 0};
const kindOf = b => (b.readAnswers ? (b.short ? 'short' : 'answers') : b.readStats ? 'stats' : b.users ? 'users' : 'other');
const CACHE = new Map();
const sheetReply = (url, body) => {
  const key = url + '|' + (body || '');
  if (CACHE.has(key)) return CACHE.get(key);
  const u = new URL(url);
  let j;
  const b = body ? JSON.parse(body) : null;
  j = b ? sheet.post(b) : sheet.get(Object.fromEntries(u.searchParams));
  j = {...j, v: Number(j.v) || 0};
  const txt = JSON.stringify(j);
  const r = {txt, gz: zlib.gzipSync(txt).length, kind: b ? kindOf(b) : 'get:' + [...u.searchParams.keys()].join(',')};
  CACHE.set(key, r);
  return r;
};

// ---- the site's files
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'};
const gzCache = new Map();
const gzLen = (f, b) => (gzCache.has(f) ? gzCache.get(f) : (gzCache.set(f, zlib.gzipSync(b).length), gzCache.get(f)));
const curation = fs.readFileSync(path.join(ROOT, 'curation.json'));
// curation.json is past 1 MB: the contents API sends its sha and no text, the text comes from its blob in the raw type
// (admin.js ghFile, blobText), 0.54 MB gzipped.
const curSha = require('crypto').createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${curation.length}\0`), curation])).digest('hex');
const curMeta = JSON.stringify({sha: curSha, encoding: 'none', content: ''});

// ---- the pipe: fair share of BW among the transfers started, each after LAT ms
function makePipe() {
  const active = new Set();
  let timer = null,
    last = 0;
  const tick = () => {
    const now = performance.now(),
      dt = (now - last) / 1000;
    last = now;
    const n = active.size;
    if (!n) return (clearInterval(timer), (timer = null));
    const share = ((BW / 8) * dt) / n;
    for (const t of [...active]) {
      t.left -= share;
      if (t.left <= 0) (active.delete(t), t.done());
    }
  };
  return bytes =>
    new Promise(done => {
      setTimeout(() => {
        active.add({left: bytes, done});
        if (!timer) ((last = performance.now()), (timer = setInterval(tick, 5)));
      }, LAT);
    });
}

const server = http.createServer();
(async () => {
  const results = [];
  await slot('tools/studies/ree411/activity-first-load.js'); // one Playwright run per 2 cores on this machine (tests/slot.js, rule W24)
  const b = await chromium.launch({args: ['--no-sandbox']});
  for (let run = 0; run < RUNS; run++) {
    const pipe = makePipe();
    const log = [];
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce'});
    const t0 = {v: 0};
    await ctx.route('**/*', async route => {
      const req = route.request(),
        url = req.url();
      const t = performance.now() - t0.v;
      try {
        if (url.startsWith('https://api.github.com/')) {
          const p = new URL(url).pathname;
          let body, status = 200;
          if (/\/contents\/curation\.json/.test(p)) body = curMeta;
          else if (/\/git\/blobs\//.test(p)) body = curation;
          else if (/^\/repos\/[^/]+\/[^/]+$/.test(p)) body = JSON.stringify({permissions: {push: true}});
          else (body = JSON.stringify({message: 'Not Found'}), (status = 404));
          const gz = zlib.gzipSync(body).length;
          await pipe(gz);
          log.push({k: 'github ' + p.split('/').slice(3).join('/').slice(0, 30), t, end: performance.now() - t0.v, gz});
          return route.fulfill({status, contentType: 'application/json', body});
        }
        const u = new URL(url);
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
          const f = path.join(ROOT, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
          if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({status: 404, body: ''});
          let buf = fs.readFileSync(f);
          const ext = path.extname(f);
          if (process.env.INSTR && u.pathname === '/admin.js') {
            let s = buf.toString('utf8');
            const rep = (a, b) => {
              if (!s.includes(a)) console.error('INSTR: not found', a);
              s = s.replace(a, b);
            };
            const L = x => `console.log('${x} at', Math.round(performance.now()));`;
            rep('function status0() {', 'function status0() {' + L('status0'));
            rep('function status() {', 'function status() {' + L('status') );
            rep('  const s = JSON.stringify(DRAFT);\n  if (s !== MEMO_OF) {', "  const s = JSON.stringify(DRAFT);\n  if (s !== MEMO_OF) { console.log('memo reset at', Math.round(performance.now()), 'was', MEMO_OF === null ? 'null' : 'other', s.length);");
            rep('function render() {', 'function render() {' + L('render ' + "' + cur + '"));
            rep('const memoReset = () => {', "const memoReset = () => { console.log('memoReset at', Math.round(performance.now()), (new Error().stack.split('\\n')[2] || '').trim().slice(0, 90));");
            rep('function statsPlayers() {', 'function statsPlayers() {' + L('statsPlayers'));
            buf = Buffer.from(s);
          }
          const gz = /\.(html|js|css|json|svg|webmanifest)$/.test(ext) ? gzLen(f, buf) : buf.length;
          if (/\.(webp|jpg|png)$/.test(ext) && /^\/img\//.test(u.pathname)) return route.fulfill({status: 200, contentType: TYPES[ext], body: buf});
          await pipe(gz);
          log.push({k: u.pathname.slice(1), t, end: performance.now() - t0.v, gz});
          return route.fulfill({status: 200, contentType: TYPES[ext] || 'application/octet-stream', body: buf});
        }
        log.push({k: 'ESCAPED ' + url.slice(0, 80), t});
        return route.fulfill({status: 404, body: ''});
      } catch (e) {
        try { await route.abort(); } catch (x) {}
      }
    });
    await ctx.exposeFunction('__sheet', async (url, body) => {
      const t = performance.now() - t0.v;
      const r = sheetReply(url, body);
      const ms = SHEET_MS[r.kind] ?? SHEET_MS.other;
      if (ms) await new Promise(x => setTimeout(x, ms));
      await pipe(r.gz);
      log.push({k: 'sheet ' + r.kind, t, end: performance.now() - t0.v, gz: r.gz, raw: r.txt.length});
      if (run === 0) console.log('   raw', r.kind, r.txt.length);
      return r.txt;
    });
    await ctx.addInitScript(
      ({tok, instr}) => {
        try { sessionStorage.setItem('reefid-admin-session', tok); } catch (e) {}
        window.SHEET_STUB = async (url, o) => new Response(await window.__sheet(String(url), (o && o.body) || ''), {status: 200, headers: {'Content-Type': 'application/json'}});
        window.__paint = {};
        const mark = (k, ok) => {
          if (!window.__paint[k] && ok) window.__paint[k] = performance.now();
        };
        new MutationObserver(() => {
          const v = document.getElementById('view');
          if (!v) return;
          mark('recent', !!v.querySelector('[data-recent]'));
          mark('loading', /Loading/.test(v.textContent));
          mark('anything', v.children.length > 0);
        }).observe(document, {childList: true, subtree: true, characterData: true});
        window.__lt = [];
        try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([e.startTime, e.duration]))).observe({entryTypes: ['longtask']}); } catch (e) {}
      },
      {tok: TOK, instr: !!process.env.INSTR}
    );
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    page.on('console', m => process.env.CONSOLE && console.error('console:', m.text().slice(0, 200)));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: CPU});
    t0.v = performance.now();
    await page.goto('http://localhost:1/admin.html#players/activity', {waitUntil: 'commit'});
    await page.waitForFunction(() => window.__paint && window.__paint.recent, null, {timeout: 120000, polling: 50}).catch(() => {});
    if (process.env.INSTR) await page.waitForTimeout(25000);
    const out = await page.evaluate(() => ({paint: window.__paint, lt: window.__lt, nav: performance.timing.navigationStart, now: performance.now()}));
    // time zero = the navigation: paint is performance.now() of the page
    const lt = out.lt.filter(([s]) => out.paint.recent && s < out.paint.recent).reduce((a, [, d]) => a + d, 0);
    const cur = log.find(x => /git\/blobs/.test(x.k));
    const res = {run, afterCuration: cur && out.paint.recent && Math.round(out.paint.recent - cur.end), recent: out.paint.recent && Math.round(out.paint.recent), loading: out.paint.loading && Math.round(out.paint.loading), longTasksBeforePaint: Math.round(lt), errs};
    results.push(res);
    console.log(JSON.stringify(res));
    if (run === 0 || process.env.LOGALL) {
      const bytes = log.reduce((a, x) => a + (x.gz || 0), 0);
      console.log('transferred (gz) ' + (bytes / 1e6).toFixed(2) + ' MB; requests:');
      log
        .filter(x => x.gz > 30000 || /sheet|ESCAPED|github/.test(x.k))
        .forEach(x => console.log('  ', x.k.padEnd(34), String(Math.round(x.t)).padStart(6), '->', String(x.end ? Math.round(x.end) : '').padStart(6), x.gz ? (x.gz / 1000).toFixed(0) + ' kB' : ''));
    }
    if (process.env.SHOT) await page.screenshot({path: process.env.SHOT});
    await ctx.close();
  }
  const rs = results.map(r => r.recent).filter(Boolean).sort((a, b) => a - b);
  console.log(`${process.env.LABEL || ''} ${MODELED ? 'modeled' : 'instant'} sheet: Activity first paint, ms, runs: ${rs.join(' ')}  median ${rs[Math.floor(rs.length / 2)]}`);
  await b.close();
  process.exit(0);
})();
