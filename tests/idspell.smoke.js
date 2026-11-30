// Every subject's units under a throw-away spelling (docs/reviews/2026-11-23-one-id-scheme.md §3 step 1, REE-256): the
// app reads every unit through its record. tests/idspell.js serves the content files with every unit's Key moved
// (Acropora → ZqAcropora, f:Damselfishes → f:ZqDamselfishes, s091 → Zqs091), the names kept; this runs the real app
// on them in Chromium, as the admin, for each subject (corals, fish, sea slugs), and plays:
//   the quiz (every unit met, some known: choices, typed answers, duels slipped in, Find the X), the Duel tab, the
//   Custom quiz, Learn (the units page, every unit's sheet at every rank, the look-alikes and their Compare pages),
//   My progress and Home.
// It fails on any miss:
//   - an id shown as a name: the throw-away mark in the page's text or in a title, label or alt text;
//   - a lookup by an id no unit has any more (one built from a name, or written in code): a unit map (DATA.gen,
//     DATA.x.gen, each tree's TREEU.gen) asked for an old id;
//   - an old id written to the player's progress, first-meeting cards or answer log;
//   - a page error.
// The sheet is off (a local copy: app.js LOCAL), so nothing leaves the machine (rule D1). The admin's views and the
// tools are the second part of the step.
// Locally: node tests/idspell.smoke.js (in the machine slot, tests/slot.js); SMOKE_ONLY=coral,fish,seaslug runs some.
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const {chromium} = require('./calm.js');
const slot = require('./slot.js');
const qa = require('./answer.js');
const ROOT = path.join(__dirname, '..');
const S = require('./idspell.js')(ROOT);
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
  if (!f.startsWith(ROOT)) return (res.writeHead(403), res.end());
  // the players' copy of the curation: absent, so the app reads curation.json, served under the throw-away spelling
  if (u === '/curation-play.json') return (res.writeHead(404), res.end());
  if (S.files[u] !== undefined) {
    res.writeHead(200, {'Content-Type': TYPES[path.extname(u)]});
    return res.end(S.files[u]);
  }
  fs.readFile(f, (e, b) => {
    if (e) return (res.writeHead(404), res.end());
    res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'});
    res.end(b);
  });
});
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

// In the page: the checks, read after each screen.
const PAGE = ({mark, old}) => {
  if (window.idCheck) return;
  const OLD = new Set(old),
    hits = [],
    W = new WeakSet();
  // A unit map that reports a lookup by an old id (its own lookups are never by one: every id moved).
  const wrap = (o, k, where) => {
    const m = o && o[k];
    if (!m || W.has(m)) return;
    const p = new Proxy(m, {
      get(t, n, r) {
        if (typeof n === 'string' && OLD.has(n) && !(n in t))
          hits.push(`${where}[${n}] from ${(new Error().stack.split('\n')[2] || '').trim().replace(/^at /, '')}`);
        return Reflect.get(t, n, r);
      }
    });
    W.add(p);
    o[k] = p;
  };
  // Every unit map in force, wrapped again after a rebuild (a new curation, the tree of another subject).
  window.idTrap = () => {
    if (typeof DATA === 'object' && DATA) {
      wrap(DATA, 'gen', 'DATA.gen');
      if (DATA.x) wrap(DATA.x, 'gen', 'DATA.x.gen');
    }
    if (typeof TREEU === 'object' && TREEU) wrap(TREEU, 'gen', 'TREEU.gen');
    Object.entries(typeof TREE_OF === 'object' ? TREE_OF : {}).forEach(([s, T]) => T && T.TREEU && wrap(T.TREEU, 'gen', s + ' TREEU.gen'));
  };
  // What the page shows that carries the mark: its text, and the titles, labels and alt texts a player meets.
  const leaks = () => {
    const out = [],
      t = document.body.innerText;
    for (let i = t.indexOf(mark); i >= 0 && out.length < 3; i = t.indexOf(mark, i + 1))
      out.push('text: …' + t.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, ' ') + '…');
    document.querySelectorAll('[title], [aria-label], [alt], [placeholder]').forEach(e =>
      ['title', 'aria-label', 'alt', 'placeholder'].forEach(a => {
        const v = e.getAttribute(a);
        if (v && v.includes(mark) && out.length < 6) out.push(`${a}: ${v.slice(0, 80)}`);
      })
    );
    return out;
  };
  // The misses since the last call, each named with where it was met.
  window.idCheck = where => {
    idTrap();
    const out = [...leaks().map(x => `${where}: an id shown as a name (${x})`), ...hits.map(x => `${where}: lookup by an old id ${x}`)];
    hits.length = 0;
    return out;
  };
  // Old ids kept in the player's stores: the progress and first-meeting cards of every subject, the answer log.
  window.idStores = () => {
    const out = [];
    Object.keys(localStorage)
      .filter(k => /^reefid-sync-[a-z]+-(progress|intro|custom)$/.test(k))
      .forEach(k => {
        let v = null;
        try {
          v = JSON.parse(localStorage.getItem(k));
        } catch (e) {}
        const keys = Array.isArray(v) ? v : Object.keys(v || {});
        const bad = keys.filter(x => OLD.has(x));
        if (bad.length) out.push(`${k}: old ids ${bad.slice(0, 5)}`);
      });
    const log = typeof store === 'object' && typeof LOG0 !== 'undefined' ? store.get(LOG0, []) : [];
    const bad = log.filter(
      x =>
        OLD.has(x.g) ||
        OLD.has(x.a) ||
        String(x.m || '')
          .split('|')
          .some(y => OLD.has(y))
    );
    if (bad.length) out.push(`answer log: old ids in ${bad.length} answers (${bad.slice(0, 3).map(x => `${x.g}/${x.a}/${x.m}`)})`);
    return out;
  };
};

const SUBJ_ALL = ['coral', 'fish', 'seaslug'];
const ONLY = (process.env.SMOKE_ONLY || '').split(',').filter(Boolean);

(async () => {
  await slot('idspell.smoke');
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch();
  const fails = [];
  for (const subj of SUBJ_ALL.filter(s => !ONLY.length || ONLY.includes(s))) {
    const ctx = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
    await ctx.route(
      u => !u.href.startsWith(base),
      r =>
        /\.(webp|jpe?g|png)(\?|$)|inaturalist/.test(r.request().url())
          ? r.fulfill({status: 200, contentType: 'image/png', body: PNG})
          : r.abort()
    );
    await ctx.addInitScript(qa.PAGE);
    await ctx.addInitScript(PAGE, {mark: S.MARK, old: [...S.old]});
    await ctx.addInitScript(s => {
      try {
        if (sessionStorage.getItem('idspell')) return;
        sessionStorage.setItem('idspell', '1');
        localStorage.setItem('reefid-tour', '"done"');
        localStorage.setItem('reefid-admin-vault', 'smoke');
        localStorage.setItem('reefid-sync-subject', JSON.stringify(s));
        ['coral', 'fish', 'seaslug'].forEach(x => localStorage.setItem(`reefid-sync-${x}-start`, '{"c":"new","t":1}'));
      } catch (e) {}
    }, subj);
    const p = await ctx.newPage(),
      errs = [];
    p.on('pageerror', e => errs.push(`${e.message} (${(String(e.stack).split('\n')[1] || '').trim()})`));
    const miss = (where, L) => L.forEach(x => fails.push(`${subj} ${where}: ${x}`));
    const hop = async k => {
      await p.evaluate(k => (location.hash = '#' + (routeOut(k, SUBJ) || '')), k);
      await p.waitForTimeout(120);
      await p.waitForFunction(() => document.querySelector('#view') && document.querySelector('#view').textContent.trim(), null, {
        timeout: 10000
      });
      return p.evaluate(k => idCheck(k), k);
    };
    try {
      const pre = subj === 'coral' ? '' : subj + '/';
      await p.goto(base + '#' + pre + 'practice/quiz');
      await p.waitForFunction(s => window.APP_READY && SUBJ.id === s && (s === 'coral' || (typeof TREEU === 'object' && TREEU)), subj, {
        timeout: 30000
      });
      await qa.ready(p);
      miss('first question', await p.evaluate(() => idCheck('quiz')));
      // The checks themselves: a lookup by an old id and a shown id are each caught.
      const self = await p.evaluate(
        ([old, now]) => {
          GX(old);
          const s = document.createElement('p');
          s.textContent = now;
          document.body.append(s);
          const r = idCheck('self');
          s.remove();
          return r;
        },
        [...S.subjectMaps[subj]][0]
      );
      if (!(self.some(x => /lookup by an old id/.test(x)) && self.some(x => /shown as a name/.test(x))))
        fails.push(`${subj}: the checks do not catch a miss: ${self}`);

      // 1. The quiz: every unit in play met, half of them known (typed answers, duels and Find the X come), 60 answers
      // right and wrong, each question and its feedback checked.
      miss(
        'quiz',
        await p.evaluate(() => {
          const out = [],
            closeCards = () => document.querySelectorAll('.unlock').forEach(d => (d.ulClose ? d.ulClose() : d.remove()));
          pool().forEach((n, i) => {
            introAdd([n], false);
            if (i % 2) Object.assign(st(n), {ok: 20, ko: 3, streak: 4, h: '1111011111', th: 1.5, pg: 0.75});
            stateBump();
          });
          closeCards();
          dropPlans();
          const fmts = {};
          for (let i = 0; i < 60; i++) {
            FIND.P = i % 4 === 0 ? 1 : 0.05;
            NEXTQ = null;
            twoAt = -Infinity;
            quizPhoto();
            closeCards();
            out.push(...idCheck('question ' + i));
            try {
              const a = smokeAnswer(i % 3 !== 0);
              fmts[(SHOWNQ && SHOWNQ.findx ? 'find ' : '') + a.fmt + a.n] = 1;
            } catch (e) {
              out.push(`question ${i}: ${e.message.slice(0, 300)}`);
            }
            out.push(...idCheck('feedback ' + i));
            // the photo's species under the verdict (app.js photoTaxon: a photo's taxon within the unit asked, by name)
            if (document.querySelector('#view .fbsp')) fmts.taxon = 1;
          }
          if (!fmts.taxon) out.push("no answer's feedback named the photo's species");
          delete fmts.taxon;
          // Find the X where the subject has tiles (UNITS tiles: not the corals)
          const tiled = UNITS[SUBJ.id].tiles && pool().some(n => UNITS[SUBJ.id].tiles(n).length);
          if (tiled && !Object.keys(fmts).some(k => k.startsWith('find'))) out.push('no Find the X question came');
          if (!['choices4', 'typed0'].every(k => fmts[k])) out.push(`formats met: ${Object.keys(fmts)}`);
          return out;
        })
      );

      // 2. The Duel tab and the Custom quiz.
      miss('duels', await hop('quiz-duel'));
      let duels = 0;
      for (let i = 0; i < 8; i++, duels++) {
        for (let k = 0; k < 10 && !(await qa.ready(p, {timeout: 1500, optional: true})); k++)
          await p.evaluate(() => {
            const c = document.querySelector('.unlock [data-b="1"]');
            (c || document.getElementById('next') || document.querySelector('#view button.next:not(.sec)') || {click() {}}).click();
          });
        if (!(await qa.ready(p, {timeout: 3000, optional: true}))) break;
        await p.evaluate(i => smokeAnswer(i % 2 === 0), i);
        miss('duel ' + i, await p.evaluate(i => idCheck('duel ' + i), i));
      }
      if (duels < 3) fails.push(`${subj}: only ${duels} duels answered`);
      miss('custom quiz', await hop('quiz-custom'));

      // 3. Learn: the units page, every unit's sheet (the slate's, and at every rank up to 40 others), the look-alikes and
      // the Compare page of each declared pair (up to 30).
      miss('units page', await hop('genera'));
      const units = await p.evaluate(() => {
        const G = SUBJ.id === 'coral' ? {...DATA.gen, ...((DATA.x || {}).gen || {})} : TREEU.gen,
          by = {};
        Object.keys(G).forEach(n => (by[rankOf(n) || '-'] = by[rankOf(n) || '-'] || []).push(n));
        const slate = UNITS[SUBJ.id].slate();
        return [...new Set([...slate, ...Object.values(by).flatMap(L => L.filter((x, i) => i % Math.ceil(L.length / 40) === 0))])];
      });
      for (const n of units) miss('sheet', await hop('g-' + n));
      miss('look-alikes', await hop('cmp'));
      const pairs = await p.evaluate(() =>
        (UNITS[SUBJ.id].pairs ? UNITS[SUBJ.id].pairs() : [])
          .map(x => (Array.isArray(x) ? x : [x.a, x.b]))
          .filter(x => x[0] && x[1])
          .slice(0, 30)
      );
      for (const [a, c] of pairs) miss('compare', await hop(`cmp-${a}|${c}`));

      // 4. My progress, and Home.
      miss('my progress', await hop('progress'));
      await p.evaluate(() => (location.hash = '#' + (SUBJ.hash || '')));
      await p.waitForTimeout(300);
      miss('home', await p.evaluate(() => idCheck('home')));
      miss('stores', await p.evaluate(() => idStores()));
      miss(
        'units',
        [`${units.length} sheets, ${pairs.length} pairs`].filter(() => !units.length)
      );
    } catch (e) {
      fails.push(`${subj}: ${e.message.split('\n')[0]}`);
    }
    errs.forEach(e => fails.push(`${subj}: page error: ${e}`));
    await ctx.close();
  }
  await b.close();
  server.close();
  if (fails.length) {
    console.error([...new Set(fails)].join('\n'));
    process.exit(1);
  }
  console.log('id spelling smoke: OK');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
