require('./slot.js').testGuard();
// The admin's doors for unit ids (REE-503, phase A1 of docs/reviews/2026-12-11-id-scheme-plan.md). The app spells a unit
// in the scheme (`fish:family:Damselfishes`); the admin computes in the ids in use before it and curation.json holds them
// (`f:Damselfishes`). Ids cross between the two at the places this test lists, each with the door it uses:
//   in:   what the app or the sheet hands over is brought to the admin's form (idin.js doorIn, idReportRowsIn, idAnswersIn…)
//   out:  what goes into the draft or a file is brought to the form the file holds (idin.js doorOut); it translates and
//         never refuses (it is not a check at Publish)
//   none: the place holds no unit id, and the reason is written here.
// The guard reads the admin page's scripts for the places where an id can enter or leave: a call to the sheet, a read of a
// device store the app also writes, a write of curation.json. A place that is not listed fails the test, and so does a listed
// one that is gone or whose door is no longer named where it is used. Made-up players and units only (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js'),
  D = require('../idin.js'),
  {load, pages} = require('./load.js');

const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- the doors ----

test('the doors bring a unit of the scheme to the admin’s form: a unit, a pair, a key, a list, a whole record', () => {
  const fam = 'fish:family:Damselfishes',
    gen = 'coral:genus:Acropora';
  [D.doorIn, D.doorOut].forEach(door => {
    assert.strictEqual(door(fam), 'f:Damselfishes');
    assert.strictEqual(door(gen), 'Acropora');
    assert.strictEqual(door(`${fam}|fish:family:Wrasses`), 'f:Damselfishes|f:Wrasses', 'the halves of a pair');
    assert.deepStrictEqual(door({[fam]: {unit: fam, n: 2}, gen: [gen, 'Porites']}), {
      'f:Damselfishes': {unit: 'f:Damselfishes', n: 2},
      gen: ['Acropora', 'Porites']
    });
  });
});

test('the doors leave what holds no unit of the other form as it is, the very object', () => {
  const rec = {genus: 'Acropora', where: 'quiz · level 2', at: 't1', unit: 'f:Damselfishes', note: 'fish: a family'};
  assert.strictEqual(D.doorIn(rec), rec);
  assert.strictEqual(D.doorOut(rec), rec);
  assert.strictEqual(D.doorOut('quiz · level 2'), 'quiz · level 2');
  assert.strictEqual(D.doorOut(null), null);
});

test('the out door gives curation.json back as it is: no byte of the published file moves', () => {
  const cur = JSON.parse(read('curation.json'));
  assert.strictEqual(D.doorOut(cur), cur, 'the same object: no id of the other form in it');
  assert.strictEqual(JSON.stringify(D.doorOut(cur)), JSON.stringify(cur));
});

test('the doors use the shared mapper: an id the scheme cannot spell is left alone', () => {
  assert.strictEqual(D.doorOut('fish:family:'), 'fish:family:');
  assert.strictEqual(D.doorOut('sea:family:X'), 'sea:family:X', 'no such subject');
});

test('the doors take the unit’s subject with its id: today ignored (mapping down), needed when the admin moves to the scheme', () => {
  const asked = [],
    idIn = C.idIn;
  C.idIn = (id, subject) => (asked.push([id, subject]), idIn(id));
  try {
    assert.strictEqual(D.doorIn('fish:family:Damselfishes', 'fish'), 'f:Damselfishes');
    assert.strictEqual(D.doorOut({'coral:genus:Acropora': 1}, 'coral')['Acropora'], 1);
    assert.strictEqual(D.doorOut('fish:family:Damselfishes'), 'f:Damselfishes', 'a call with no subject still maps down');
  } finally {
    C.idIn = idIn;
  }
  assert.deepStrictEqual(asked, [
    ['fish:family:Damselfishes', 'fish'],
    ['coral:genus:Acropora', 'coral'],
    ['fish:family:Damselfishes', undefined]
  ]);
});

// ---- the admin page: today's failure, and the out door at its one write ----

const admin = stubs => load(['idin.js', 'autosort.js', 'admin.js'], stubs ? {stubs} : undefined);
const clean = v => JSON.parse(JSON.stringify(v)); // out of the vm's realm

test('the admin names each unit’s subject at its doors: a flag’s own, the draft part’s', () => {
  const asked = [],
    {app} = admin({idIn: (id, subject) => (asked.push([id, subject]), C.idIn(id))});
  app.DATA = {gen: {Acropora: {}}};
  app.DRAFT = {genera: {}};
  app.store.set('reefid-photo-flags', [
    {f: 'i1', s: 'fish', unit: 'fish:family:Damselfishes', at: 't'},
    {f: 'i2', s: 'seaslug', unit: 'seaslug:family:Nembrothidae', at: 't'},
    {f: 'c1', genus: 'Acropora', at: 't'}
  ]);
  app.importFlags();
  const sub = id => asked.filter(([x]) => x === id).map(([, s]) => s);
  assert.ok(sub('fish:family:Damselfishes').every(s => s === 'fish') && sub('fish:family:Damselfishes').length > 0, 'a fish flag');
  assert.ok(
    sub('seaslug:family:Nembrothidae').every(s => s === 'seaslug') && sub('seaslug:family:Nembrothidae').length > 0,
    'a sea slug flag'
  );
  asked.length = 0;
  app.DRAFT = {
    genera: {'coral:genus:Acropora': {}},
    fish: {genera: {'fish:family:Damselfishes': {}}},
    seaslug: {genera: {'seaslug:family:Nembrothidae': {}}}
  };
  app.output();
  assert.deepStrictEqual(sub('coral:genus:Acropora'), ['coral']);
  assert.deepStrictEqual(sub('fish:family:Damselfishes'), ['fish']);
  assert.deepStrictEqual(sub('seaslug:family:Nembrothidae'), ['seaslug']);
});

test('importFlags: a flag on a fish family, recorded by the app in the scheme, is kept in the old ids', () => {
  const {app} = admin();
  app.DRAFT = {genera: {}};
  app.store.set('reefid-photo-flags', [
    {f: 'i456', s: 'fish', file: 'fish-s070-cand-456', unit: 'fish:family:Damselfishes', sp: 's070', view: 'wide', at: 't5'}
  ]);
  assert.strictEqual(app.importFlags(), 1);
  const F = clean(app.DRAFT).fish.flag;
  assert.strictEqual(F.i456.unit, 'f:Damselfishes');
  assert.strictEqual(app.store.get('reefid-photo-flags', null), null, 'the browser list is emptied');
});

test('output: a draft that holds the scheme (a flag saved before the repair, a key put there by any writer) is published in the old ids', () => {
  const {app} = admin();
  app.DATA = {gen: {Acropora: {}, Porites: {}}};
  app.DRAFT = {
    genera: {'coral:genus:Acropora': {feat: {wide: ['a-1']}}, Porites: {hide: ['p-1']}},
    mont: {'coral:genus:Acropora|coral:genus:Porites': {v: 'a'}},
    flag: {x1: {unit: 'coral:genus:Porites', at: 't'}},
    fish: {
      genera: {'fish:family:Damselfishes': {cover: 'fi1'}},
      flag: {i456: {file: 'fish-s070-cand-456', unit: 'fish:family:Damselfishes', at: 't5'}}
    }
  };
  const out = clean(app.output());
  assert.deepStrictEqual(Object.keys(out.genera).sort(), ['Acropora', 'Porites'], 'a coral key in the scheme is not dropped');
  assert.deepStrictEqual(out.genera.Acropora, {feat: {wide: ['a-1']}});
  assert.deepStrictEqual(Object.keys(out.mont), ['Acropora|Porites']);
  assert.strictEqual(out.flag.x1.unit, 'Porites');
  assert.deepStrictEqual(Object.keys(out.fish.genera), ['f:Damselfishes']);
  assert.strictEqual(out.fish.flag.i456.unit, 'f:Damselfishes');
  assert.ok(!/(coral|fish|seaslug):(family|genus|species|sciname):/.test(JSON.stringify(out)), 'no id of the scheme is left in the file');
  // the draft itself is not rewritten by a download or a publish check
  assert.ok('coral:genus:Acropora' in clean(app.DRAFT).genera);
});

test('output: a draft in the old ids comes out as before (nothing moves)', () => {
  const {app} = admin();
  app.DATA = {gen: {Acropora: {}}};
  app.DRAFT = {
    genera: {Acropora: {feat: {wide: ['a-1']}}},
    fish: {genera: {'f:Damselfishes': {cover: 'fi1'}}},
    mont: {'Acropora|Porites': {v: 'a'}}
  };
  const out = clean(app.output());
  assert.deepStrictEqual(out, {
    v: 1,
    genera: {Acropora: {feat: {wide: ['a-1']}}},
    mont: {'Acropora|Porites': {v: 'a'}},
    fish: {genera: {'f:Damselfishes': {cover: 'fi1'}}}
  });
});

test('flagsSet: every write of a flag goes out through the out door', () => {
  const {app} = admin();
  app.DRAFT = {genera: {}};
  app.flagsSet(app.DRAFT, C.subjectOf('fish'), {i1: {unit: 'fish:family:Wrasses', at: 't'}});
  assert.strictEqual(clean(app.DRAFT).fish.flag.i1.unit, 'f:Wrasses');
});

// ---- the sheet's replies come in through the in door ----

test('the sheet’s replies: reports, saved copies and the player list reach the admin in its form', async () => {
  const reply = j => () => Promise.resolve({json: () => Promise.resolve(j)}),
    stubs = j => ({TOKEN: 'tok', sheetFetch: reply(j), handledLoad: () => Promise.resolve()});
  {
    const row = ['r1', 1, 'P1', 1, 'wrong', 'fish:family:Damselfishes', 'fish:family:Wrasses', '', '', 'quiz', '', 'quiz'];
    const {app} = admin(stubs({ok: true, v: 20, rows: [row]}));
    const R = await app.loadReports(true);
    assert.deepStrictEqual([R.rows[0][5], R.rows[0][6]], ['f:Damselfishes', 'f:Wrasses']);
  }
  {
    const saved = {'reefid-sync-fish-progress': JSON.stringify({'fish:family:Damselfishes': {ok: 1}})};
    const {app} = admin(stubs({ok: true, data: saved, rev: 1}));
    const j = await app.userPost({userData: 'P1'});
    assert.ok(!/fish:family:/.test(JSON.stringify(j.data)), 'a saved copy comes in the old ids');
  }
  {
    const u = {name: 'P1', id: 'a1', mix: [['fish:family:Damselfishes', 'fish:family:Wrasses', 2]]};
    const {app} = admin(stubs({ok: true, v: 20, users: [u, {name: 'P2', id: 'a2', mix: []}]}));
    const U = clean(await app.loadUsers(true));
    assert.deepStrictEqual(U.users[0].mix, [['f:Damselfishes', 'f:Wrasses', 2]]);
    assert.strictEqual(U.users[1].name, 'P2');
  }
});

// ---- the guard: every place where an id can cross ----

const SKIP_PAGE = ['core.js', 'admin-demo.js']; // core.js is the shared engine; admin-demo.js answers the sheet in memory
const files = () => pages().admin.filter(f => !SKIP_PAGE.includes(f) && fs.existsSync(path.join(ROOT, f)));
// The top-level declaration each line of a file sits in: [{name, from, to}] (the files are formatted: a declaration starts at
// column 0).
const DECL = /^(?:export\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)/;
function declarations(lines) {
  const out = [];
  lines.forEach((l, i) => {
    const m = DECL.exec(l);
    if (m) out.push({name: m[1] || m[2], from: i});
  });
  out.forEach((d, k) => (d.to = k + 1 < out.length ? out[k + 1].from : lines.length));
  return out;
}
// The places a page can let an id in or out: [{file, fn, kind, key, text}]. kind: sheet (a call of the sync script), store
// (a read of a device store the app can also write: any `reefid-` key not the admin's own), file (a write of curation.json:
// the GitHub PUT and the download).
function sites() {
  const found = [];
  files().forEach(file => {
    const lines = read(file).split('\n'),
      decl = declarations(lines),
      text = lines.join('\n');
    const at = i => decl.filter(d => d.from <= i).pop();
    const lineOf = idx => text.slice(0, idx).split('\n').length - 1;
    const add = (kind, idx, key = '') => {
      const i = lineOf(idx);
      if (/^\s*\/\//.test(lines[i])) return;
      const d = at(i);
      found.push({file, fn: d ? d.name : '(top)', kind, key, text: d ? lines.slice(d.from, d.to).join('\n') : ''});
    };
    for (const m of text.matchAll(/\bsheetFetch\(/g))
      if (!/(?:const|let|var|function)\s+sheetFetch\b/.test(lines[lineOf(m.index)])) add('sheet', m.index);
    for (const m of text.matchAll(/(?:\bstore\.get|localStorage\.getItem)\(\s*'(reefid-[^']+)'/g))
      if (!m[1].startsWith('reefid-admin-')) add('store', m.index, m[1]);
    for (const m of text.matchAll(/method: 'PUT'|new Blob\(/g)) add('file', m.index);
  });
  return found;
}

// Each place, with its door. n: how many times the page calls it there. via: names the function's own text must hold (the
// door it says it uses). held: not found by the scan, but its door must be where it says (a reply kept for later, a write
// that every other one passes through).
const CROSSINGS = [
  // the sheet's replies
  {file: 'admin.js', fn: 'loadReports', kind: 'sheet', n: 1, door: 'in', via: ['idReportRowsIn(']},
  {file: 'admin.js', fn: 'loadEvents', kind: 'sheet', n: 1, door: 'none', why: 'device events: a kind, a message, a page; no unit id'},
  {file: 'admin.js', fn: 'loadAlerts', kind: 'sheet', n: 1, door: 'none', why: 'the Alerts tab: a time and a text'},
  {
    file: 'admin.js',
    fn: 'loadPages',
    kind: 'sheet',
    n: 1,
    door: 'none',
    why: 'pages opened: page names, which addresses keep in the old spelling'
  },
  {file: 'admin.js', fn: 'loadCards', kind: 'sheet', n: 1, door: 'in', via: ['idAnswersIn(']},
  {file: 'admin.js', fn: 'loadInfra', kind: 'sheet', n: 1, door: 'none', why: 'sizes and counts of the sheet and the repository'},
  {file: 'admin.js', fn: 'loadStats', kind: 'sheet', n: 2, door: 'in', via: ['idStatsIn', 'idAnswersIn(']},
  {file: 'admin.js', fn: 'liveRead', kind: 'sheet', n: 1, door: 'in', via: ['idAnswersIn(']},
  {file: 'admin.js', fn: 'loadUsers', kind: 'sheet', n: 1, door: 'in', via: ['usersIn(']},
  {file: 'admin.js', fn: 'userPost', kind: 'sheet', n: 1, door: 'in', via: ['idSavedIn(']},
  {file: 'admin.js', fn: 'loadOwnStats', kind: 'sheet', n: 1, door: 'in', via: ['idStatsIn(']},
  {file: 'admin.js', fn: 'ownRasOf', kind: 'sheet', n: 1, door: 'in', via: ['idStatsIn(']},
  {file: 'admin-analyses.js', fn: 'anLoad', kind: 'sheet', n: 1, door: 'in', via: ['doorIn(']},
  // a reply kept as it came, brought in where it is used
  {file: 'admin.js', fn: 'sstmIn', kind: 'held', door: 'in', via: ['idStmIn(']},
  {file: 'admin-cards.js', fn: 'cardsParse', kind: 'held', door: 'in', via: ['idIn']},
  // the device stores the app also writes
  {file: 'admin.js', fn: 'importFlags', kind: 'store', key: 'reefid-photo-flags', n: 1, door: 'in', via: ['doorIn(', 'flagsSet(']},
  {file: 'admin.js', fn: 'author', kind: 'store', key: 'reefid-account', n: 1, door: 'none', why: 'the signed-in name and code'},
  {file: 'admin.js', fn: 'loadStats', kind: 'store', key: 'reefid-account', n: 1, door: 'none', why: 'the signed-in name and code'},
  {file: 'admin.js', fn: 'store', kind: 'store', key: 'reefid-sync-cvd', n: 1, door: 'none', why: 'the colour-blind setting'},
  {file: 'admin.js', fn: 'lazyAhead', kind: 'store', key: 'reefid-sync-size', n: 1, door: 'none', why: 'the photo size setting'},
  {
    file: 'admin.js',
    fn: 'draftMove',
    kind: 'store',
    key: 'reefid-curation-draft',
    n: 1,
    door: 'none',
    why: 'the admin’s own draft of an older version, written by it in the old ids'
  },
  {
    file: 'admin.js',
    fn: 'draftMove',
    kind: 'store',
    key: 'reefid-curation-base',
    n: 1,
    door: 'none',
    why: 'the admin’s own draft of an older version, written by it in the old ids'
  },
  {
    file: 'admin.js',
    fn: 'signOut',
    kind: 'store',
    key: 'reefid-curation-draft',
    n: 1,
    door: 'none',
    why: 'the admin’s own draft of an older version, only tested for presence'
  },
  {
    file: 'admin.js',
    fn: 'signOut',
    kind: 'store',
    key: 'reefid-curation-base',
    n: 1,
    door: 'none',
    why: 'the admin’s own draft of an older version, only tested for presence'
  },
  // curation.json: every write comes out of output()
  {file: 'admin.js', fn: 'save', kind: 'file', n: 1, door: 'out', via: ['output()']},
  {file: 'admin.js', fn: 'download', kind: 'file', n: 1, door: 'out', via: ['output()']},
  {file: 'admin.js', fn: 'output', kind: 'held', door: 'out', via: ['draftOut(']},
  {file: 'admin.js', fn: 'draftOut', kind: 'held', door: 'out', via: ['doorOut(']},
  // the draft: the flags are the one record the app hands the admin to write
  {file: 'admin.js', fn: 'flagsSet', kind: 'held', door: 'out', via: ['doorOut(']}
];

const label = c => `${c.file} ${c.fn} (${c.kind}${c.key ? ' ' + c.key : ''})`;

test('the guard: every place where an id can enter or leave the admin is listed with its door', () => {
  const S = sites(),
    scanned = CROSSINGS.filter(c => c.kind !== 'held');
  // a place found and not listed
  const key = c => `${c.file}|${c.fn}|${c.kind}|${c.key || ''}`;
  const count = new Map();
  S.forEach(s => count.set(key(s), (count.get(key(s)) || 0) + 1));
  const listed = new Map();
  scanned.forEach(c => listed.set(key(c), c));
  const unlisted = [...count.keys()].filter(k => !listed.has(k));
  assert.deepStrictEqual(
    unlisted,
    [],
    `a place where an id can cross has no door listed in tests/iddoors.test.js CROSSINGS (file|function|kind|key): ${unlisted.join(', ')}. ` +
      'Bring what comes in through idin.js (doorIn, or the function for its shape), what goes out through doorOut, then list it; or list it as door "none" with the reason.'
  );
  // a place listed and gone, or called a different number of times
  listed.forEach((c, k) =>
    assert.strictEqual(count.get(k) || 0, c.n, `${label(c)}: the page calls it ${count.get(k) || 0} time(s), the list says ${c.n}`)
  );
  // every door is a known one, and a "none" says why
  CROSSINGS.forEach(c => {
    assert.ok(['in', 'out', 'none'].includes(c.door), label(c));
    if (c.door === 'none') assert.ok(c.why, `${label(c)}: a place with no door says why`);
    else assert.ok(c.via && c.via.length, `${label(c)}: a door names where it is used`);
  });
});

test('the guard: each door is named where it is used', () => {
  const S = sites();
  CROSSINGS.filter(c => c.door !== 'none').forEach(c => {
    let fnText;
    if (c.kind === 'held') {
      // a function at the top of the file, or one inside a file's own wrapper (admin-cards.js): its first line to the next
      // declaration of the same indent
      const lines = read(c.file).split('\n'),
        i = lines.findIndex(l => new RegExp(`^(\\s*)(?:async\\s+)?function\\s+${c.fn}\\(|^(\\s*)(?:const|let)\\s+${c.fn}\\b`).test(l));
      assert.ok(i >= 0, `${label(c)}: no such function in ${c.file}`);
      const indent = /^\s*/.exec(lines[i])[0],
        end = lines.findIndex(
          (l, k) => k > i && l.startsWith(indent) && !l.startsWith(indent + ' ') && /^\s*(?:async |function|const |let |class )/.test(l)
        );
      fnText = lines.slice(i, end < 0 ? lines.length : end).join('\n');
    } else {
      const s = S.find(x => x.file === c.file && x.fn === c.fn && x.kind === c.kind && x.key === (c.key || ''));
      assert.ok(s, `${label(c)}: not found`);
      fnText = s.text;
    }
    c.via.forEach(v => assert.ok(fnText.includes(v), `${label(c)}: the ${c.door} door ${v} is not used there`));
  });
});

test('the guard: the doors are loaded where the admin runs, after the engine they use', () => {
  const P = pages().admin;
  assert.ok(
    P.indexOf('core.js') < P.indexOf('idin.js') && P.indexOf('idin.js') < P.indexOf('admin.js'),
    'core.js, idin.js, admin.js in that order'
  );
});
