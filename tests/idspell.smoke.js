// Every subject's units under a throw-away spelling (docs/reviews/2026-11-23-one-id-scheme.md §3 step 1, REE-256): the
// app reads every unit through its record. tests/idspell.js serves the content files with every unit's Key moved
// (Acropora → ZqAcropora, f:Damselfishes → f:ZqDamselfishes, s091 → Zqs091), the names kept; this runs the real app
// on them in Chromium, as the admin, for each subject (corals, fish, sea slugs), and plays:
//   the quiz (every unit met, some known: choices, typed answers, duels slipped in, Find the X), the Duel tab, the
//   Custom quiz, Learn (the units page, every unit's sheet at every rank, the look-alikes and their Compare pages),
//   My progress and Home.
// Then the admin (admin.html?demo: made-up players, answers and reports over the same files), for each subject: every
// page the subject has, a spread of up to 40 node pages of the Photos › Tree (a group, a family, a genus, a species) and
// of the corals' WoRMS view, a player's Journey and Heatmap, and a few photos enlarged (the actions that change nothing).
// It fails on any miss:
//   - an id shown as a name: the throw-away mark in the page's text or in a title, label, alt text, or the choices of a
//     menu on show (a page address, small.adm-where, is no name);
//   - a lookup by an id no unit has any more (one built from a name, or written in code): a unit map (DATA.gen,
//     DATA.x.gen, each tree's TREEU.gen, the admin's registries and FISHC) asked for an old id;
//   - an old id written to the player's progress, first-meeting cards or answer log (the app's part);
//   - a page error.
// Each part first checks that its own traps catch a planted miss. The sheet is off (a local copy: app.js LOCAL; the demo
// answers the admin's calls in memory and writes only its own storage keys), so nothing leaves the machine (rule D1)
// and no curation.json is written. The tools (tools/learnsim.js) read the units through the same helpers, not played here.
// Locally: node tests/idspell.smoke.js (in the machine slot, tests/slot.js); SMOKE_ONLY=coral,fish,seaslug,admin-coral,
// admin-fish,admin-seaslug runs some.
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
          hits.push(
            `${where}[${n}] from ${new Error().stack
              .split('\n')
              .slice(2, 4)
              .map(x =>
                x
                  .trim()
                  .replace(/^at /, '')
                  .replace(/\(?https?:\/\/[^/]+\//, '(')
              )
              .join(' < ')}`
          );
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
    // The admin's own: each subject's registry (UNITA), the units of the tree subject in force (FISHC).
    Object.entries(typeof UNITA === 'object' && UNITA ? UNITA : {}).forEach(([s, R]) => R && wrap(R, 'gen', s + ' registry gen'));
    if (typeof FISHC === 'object' && FISHC) ['species', 'genera'].forEach(k => wrap(FISHC, k, 'FISHC.' + k));
  };
  // What the page shows that carries the mark: its text, and the titles, labels and alt texts a player meets.
  // Each named with the element that holds it (its tag and classes, and its parents'), the same place once.
  const leaks = () => {
    const out = [],
      seen = new Set(),
      at = e => {
        const L = [];
        for (let x = e; x && x !== document.body && L.length < 3; x = x.parentElement)
          L.push(
            x.tagName.toLowerCase() +
              (x.className && typeof x.className === 'string' ? '.' + x.className.trim().split(/\s+/).join('.') : '')
          );
        return L.join(' < ');
      },
      add = (k, e, v) => {
        const w = `${k} ${at(e)}`;
        if (!seen.has(w) && out.length < 12) {
          seen.add(w);
          out.push(`${k} in ${at(e)}: …${v.replace(/\s+/g, ' ').slice(0, 80)}…`);
        }
      };
    if (document.body.innerText.includes(mark))
      for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) {
        const n = w.currentNode,
          e = n.parentElement,
          i = n.data.indexOf(mark);
        // (an address is not a name: the admin shows the page a report was sent from as it is, .adm-where)
        if (i >= 0 && e && e.getClientRects().length && !e.closest('script, style, template, .adm-where'))
          add('text', e, n.data.slice(Math.max(0, i - 30), i + 40));
      }
    // the choices of a menu on show (Not this, a unit picker): their text, though innerText leaves a closed menu out
    document.querySelectorAll('select').forEach(s => {
      if (s.getClientRects().length) [...s.options].forEach(o => o.text.includes(mark) && add('option', s, o.text));
    });
    document.querySelectorAll('[title], [aria-label], [alt], [placeholder]').forEach(e =>
      ['title', 'aria-label', 'alt', 'placeholder'].forEach(a => {
        const v = e.getAttribute(a);
        if (v && v.includes(mark)) add(a, e, v);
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

// The admin, in its demo (admin.html?demo: made-up players, answers and reports over the content files served here;
// nothing leaves the page, nothing is written but the demo's own storage, Publish "succeeds" in memory), for one subject:
// every page the subject has, then the pages about one unit (a node of the Tree) for units of each rank, and a player's
// journey. Each page is read for the same misses as the app's.
async function playAdmin(b, base, subj, fails) {
  const ctx = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await ctx.route(
    u => !u.href.startsWith(base),
    r =>
      /\.(webp|jpe?g|png)(\?|$)|inaturalist/.test(r.request().url())
        ? r.fulfill({status: 200, contentType: 'image/png', body: PNG})
        : r.abort()
  );
  await ctx.addInitScript(PAGE, {mark: S.MARK, old: [...S.old]});
  const p = await ctx.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(`${e.message} (${(String(e.stack).split('\n')[1] || '').trim()})`));
  p.on('console', m => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errs.push(m.text());
  });
  p.on('dialog', d => d.accept());
  // A page settled: no demo call in flight and no "Loading…", three frames in a row (as tests/admin.smoke.js settle).
  const settle = async h => {
    await p.evaluate(() => (window.__calm = 0));
    await p
      .waitForFunction(
        () => {
          const busy = window.DEMO_PENDING > 0 || /^\s*Loading/.test((document.querySelector('#view .note') || {}).textContent || '');
          window.__calm = busy ? 0 : (window.__calm || 0) + 1;
          return window.__calm >= 3;
        },
        null,
        {timeout: /^#?(fish\/|seaslug\/)?analyses/.test(h) ? 60000 : 20000, polling: 'raf'}
      )
      .catch(() => fails.push(`admin ${subj} #${h}: never settled`));
  };
  const go = async h => {
    errs.length = 0;
    await p.evaluate(h => (location.hash = h), h);
    await settle(h);
    (await p.evaluate(h => idCheck('#' + h), h)).forEach(x => fails.push(`admin ${subj} ${x}`));
    errs.splice(0).forEach(e => fails.push(`admin ${subj} #${h}: page error: ${e}`));
  };
  await p.goto(base + 'admin.html?demo');
  await p.waitForFunction(() => typeof DRAFT !== 'undefined' && DRAFT && DRAFT.genera, null, {timeout: 30000});
  await settle('');
  const pages = await p.evaluate(s => {
    const S = SUBJECTS.find(x => x.id === s);
    return ADM_PAGES.filter(h => hasPage(S, h)).map(h => (shared(h) ? '' : S.hash) + h);
  }, subj);
  if (pages.length < 10) fails.push(`admin ${subj}: only ${pages.length} pages`);
  // The checks themselves: a lookup by an old id, an id shown and an id in a menu are each caught.
  await p.evaluate(() => idCheck('start'));
  const self = await p.evaluate(
    ([old, now]) => {
      GX(old);
      const e = document.createElement('div');
      e.innerHTML = `<p>${now}</p><select><option>${now}</option></select>`;
      document.body.append(e);
      const r = idCheck('self');
      e.remove();
      return r;
    },
    [...S.subjectMaps[subj]][0]
  );
  if (!(self.some(x => /lookup by an old id/.test(x)) && self.some(x => /text in/.test(x)) && self.some(x => /option in/.test(x))))
    fails.push(`admin ${subj}: the checks do not catch a miss: ${self}`);
  for (const h of pages) await go(h);
  // The pages about one unit: from the Tree's top, each page's links to nodes, a spread of up to 40 (a group, a family, a
  // genus, a species: whatever the subject has), then the corals' WoRMS view; one player's journey and heatmap.
  const pre = await p.evaluate(s => SUBJECTS.find(x => x.id === s).hash, subj);
  // Photo actions that change nothing: a photo enlarged, with its caption (three times at most, where a page has one).
  let enlarged = 0;
  const enlarge = async () => {
    for (const sel of ['[data-act="zoom"]', '[data-fu="zoom"]', '[data-fzoom]', '[data-azoom]']) {
      const b = enlarged < 3 && (await p.$('#view ' + sel));
      if (!b) continue;
      enlarged++;
      await b.click();
      await p.waitForTimeout(300);
      (await p.evaluate(() => idCheck('enlarged photo'))).forEach(x => fails.push(`admin ${subj} ${x}`));
      await p.keyboard.press('Escape');
      return;
    }
  };
  const nodes = (view, max) => async () => {
    const seen = new Set(),
      todo = [pre + view];
    while (todo.length && seen.size < max) {
      const h = todo.shift();
      if (seen.has(h)) continue;
      seen.add(h);
      await go(h);
      await enlarge();
      const L = await p.evaluate(
        v => [...new Set([...document.querySelectorAll(`#view a[href*="${v}/"]`)].map(a => a.getAttribute('href').replace(/^#/, '')))],
        view
      );
      todo.push(...L.filter(x => !seen.has(x)).filter((x, i, A) => i % Math.max(1, Math.ceil(A.length / 6)) === 0));
    }
    return seen.size;
  };
  const nKey = await nodes('photos/tree/key', 40)();
  if (nKey < 8) fails.push(`admin ${subj}: only ${nKey} node pages of the Tree`);
  if (subj === 'coral') await nodes('photos/tree/worms', 8)();
  const who = await p.evaluate(() => (USERS.users.find(u => u.name === 'Ana Demo') || USERS.users[0] || {}).id);
  await go(`${pre}players/list/journey/${encodeURIComponent('Ana Demo')}`);
  await go(`${pre}analyses/difficulty/heatmap?player=${encodeURIComponent(who)}`);
  if (!enlarged) fails.push(`admin ${subj}: no photo to enlarge on any page`);
  errs.splice(0).forEach(e => fails.push(`admin ${subj}: page error: ${e}`));
  await ctx.close();
}

(async () => {
  await slot('idspell.smoke');
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch();
  const fails = [];
  const want = k => !ONLY.length || ONLY.includes(k);
  for (const subj of SUBJ_ALL.filter(want)) {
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
      // right and wrong (more until each format has come, below), each question and its feedback checked.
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
          // Find the X where the subject has tiles (UNITS tiles: not the corals)
          const tiled = UNITS[SUBJ.id].tiles && pool().some(n => UNITS[SUBJ.id].tiles(n).length);
          // The draw is random: 60 questions are asked at least, then more, one at a time, until each format the check below
          // wants has come (a typed question needs a known unit and comes with the chance of its progress, so a run of 60
          // missed it in 1 to 4 sea slug runs of 100; train run 46860401176), at most MAXQ in all.
          const MAXQ = 600,
            met = () => fmts.taxon && fmts.choices4 && fmts.typed0 && (!tiled || Object.keys(fmts).some(k => k.startsWith('find')));
          let asked = 0;
          for (let i = 0; i < 60 || (!met() && i < MAXQ); i++, asked++) {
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
          if (tiled && !Object.keys(fmts).some(k => k.startsWith('find'))) out.push(`no Find the X question came in ${asked}`);
          if (!['choices4', 'typed0'].every(k => fmts[k])) out.push(`formats met in ${asked} questions: ${Object.keys(fmts)}`);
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
      miss('units page', await hop('units'));
      const units = await p.evaluate(() => {
        const G = SUBJ.id === 'coral' ? {...DATA.gen, ...((DATA.x || {}).gen || {})} : TREEU.gen,
          by = {};
        Object.keys(G).forEach(n => (by[rankOf(n) || '-'] = by[rankOf(n) || '-'] || []).push(n));
        const slate = UNITS[SUBJ.id].slate();
        return [...new Set([...slate, ...Object.values(by).flatMap(L => L.filter((x, i) => i % Math.ceil(L.length / 40) === 0))])];
      });
      for (const n of units) miss('sheet', await hop('sheet-' + n));
      miss('look-alikes', await hop('cmp'));
      const pairs = await p.evaluate(() =>
        (UNITS[SUBJ.id].pairs ? UNITS[SUBJ.id].pairs() : [])
          .map(x => (Array.isArray(x) ? x : [x.a, x.b]))
          .filter(x => x[0] && x[1])
          .slice(0, 30)
      );
      for (const [a, c] of pairs) miss('compare', await hop(`cmp-${a}|${c}`));

      // 3b. The corals' Coral ID Key with two genera picked for Compare: its tray names them (REE-256 step 6c: the tray showed
      // the scheme's id, found in review, as the memory cards and the anatomy lightbox before it).
      if (subj === 'coral') {
        miss('identify key', await hop('idkey|form=M'));
        await p.waitForSelector('#view button[data-cmpk]', {timeout: 15000});
        for (const k of [0, 2]) await p.evaluate(k => document.querySelectorAll('#view button[data-cmpk]')[k].click(), k);
        await p.waitForSelector('.ikcmp .next', {timeout: 5000});
        miss('identify key tray', await p.evaluate(() => idCheck('identify key tray')));
        // (the Lab tools are not played here: their tables name a genus and read its unit with labU, which takes the Key to be
        // the name, as every coral's is; a throw-away Key would fail there by design. tests/pages.smoke.js plays them.)
      }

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
  for (const subj of SUBJ_ALL.filter(s => want('admin-' + s)))
    try {
      await playAdmin(b, base, subj, fails);
    } catch (e) {
      fails.push(`admin ${subj}: ${e.message.split('\n')[0]}`);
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
