require('./slot.js').testGuard();
// The stored ids rewritten once into the scheme (REE-256; Code.gs between its unitids-rewrite markers; docs/spec/sync.md "The
// stored ids rewritten once"; the first design note's tests A8 and A11, docs/reviews/2026-11-23-one-id-scheme.md §4). The
// script on the in-memory sheet (tests/gas.js), on a sheet in the middle of its life: made-up players whose answers, saved
// copies, reports, cards and page summaries were stored before the three switches, then more stored after them. Made-up
// players only, nothing leaves this process (rules D1, D2).
//
// What it holds: the rewrite is held (nothing calls it, and a run is refused without its key, its backup and the gate);
// a dry run writes nothing and counts what the run then writes; the run leaves no unit in an old spelling and changes no
// other cell; every reply of the script (loads with their replays, boards, pooled statistics) is the same before and after,
// and stays the same once the readers of two spellings are turned off; a second run changes nothing; a run cut short is
// finished by the next; the journal gives back every cell it lists; a report takes its subject from its page, its photos or
// the registry, and a row no source explains is left whole and counted.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs} = require('./gas.js');
const {invert, dump, cellsDiffer} = require('../tools/studies/ree256/rewrite.js');

const ROOT = path.join(__dirname, '..'),
  J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
// GitHub main, served from this checkout: the content files and the registry.
const FILES = {};
const fetchMain = url => {
  const m = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/([A-Za-z0-9._/-]+)$/.exec(url);
  if (!m) return null;
  if (!(m[1] in FILES)) FILES[m[1]] = fs.existsSync(path.join(ROOT, m[1])) ? fs.readFileSync(path.join(ROOT, m[1]), 'utf8') : null;
  const t = FILES[m[1]];
  return {getResponseCode: () => (t === null ? 404 : 200), getContentText: () => t || ''};
};
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
// A unit in the spelling of before the scheme, and in the scheme's.
const old = id => (C.idParts(id) ? C.idDown(id) : id),
  neu = (id, sid) => (typeof id === 'string' && id ? C.idUp(id, sid) : id);
const SIDS = ['coral', 'fish', 'seaslug'],
  RANK = {coral: 'genus', fish: 'family', seaslug: 'genus'};
// Four units of each subject with photos in its game pool, in the spelling of before the scheme, and their photos.
const UNITS = Object.fromEntries(
  SIDS.map(sid => {
    const S = C.subjectOf(sid),
      L = Object.entries(C.unitPool(S, S.pool.files.map(J)))
        .filter(([u, cols]) => (C.idParts(C.idUp(old(u), sid)) || {}).rank === RANK[sid] && cols.length >= 2)
        .slice(0, 4)
        .map(([u, cols]) => ({u: old(u), f: cols.map(c => c[0])}));
    assert.strictEqual(L.length, 4, sid + ' has units with photos');
    return [sid, L];
  })
);
const U = (sid, i) => UNITS[sid][i].u;
// Answers a to b of a player in a subject as an app queues them, each unit spelt by S(id, subject): a choice question,
// every fourth one missed, a duel now and then, an "I don't know" now and then, with what the question offered.
const answers = (sid, who, a, b, S) =>
  Array.from({length: b - a}, (_, k) => {
    const i = a + k,
      g = UNITS[sid][i % 4],
      h = UNITS[sid][(i + 1) % 4],
      skip = i % 11 === 10,
      wrong = i % 4 === 3;
    return C.idEntry(
      {
        id: (who + sid).toLowerCase() + i,
        t: T(i),
        ...(sid === 'coral' ? {} : {s: sid, rk: RANK[sid]}),
        g: g.u,
        a: skip ? '' : wrong ? h.u : g.u,
        ok: skip || wrong ? 0 : 1,
        m: i % 7 === 5 ? 'quiz-duel|' + g.u + '|' + h.u : 'quiz|c',
        ph: g.f[i % g.f.length],
        e: 0.7,
        th: 1,
        nw: i < 4 ? 1 : 0,
        sc: {d: 0, r: 1},
        ch: UNITS[sid].map(x => x.u).join(' '),
        of: [
          ['t', g.u, g.f[0]],
          ['c', g.u, 's'],
          ['c', h.u, 's']
        ]
      },
      id => S(id, sid)
    );
  });
// A saved copy: each subject's progress with the maps inside its records, first-meeting cards and custom quiz, the
// fish's surprise cards met.
const copyOf = S =>
  Object.fromEntries(
    SIDS.flatMap(sid => {
      const u = i => S(U(sid, i), sid),
        k = n => C.subjKey(sid, n);
      return [
        [
          k('progress'),
          JSON.stringify({
            [u(0)]: {ok: 3, ko: 1, conf: {[u(1)]: 2}, off: {[u(2)]: 1}},
            [u(1)]: {ok: 1, ko: 0},
            '~level': {ok: 4, ko: 1, th: 0.3}
          })
        ],
        [k('intro'), JSON.stringify({[u(0)]: [3, 1, 1000, 's', 3]})],
        [k('custom'), JSON.stringify({g: [u(0), u(1)], t: 5})]
      ].concat(sid === 'fish' ? [[k('wink'), JSON.stringify({[u(2)]: 210})]] : []);
    })
  );
const summaryOf = S => ({
  learned: 1,
  seen: 2,
  total: 45,
  review: [S(U('coral', 1), 'coral'), S(U('coral', 2), 'coral')],
  genera: Object.fromEntries(UNITS.coral.map((x, i) => [S(x.u, 'coral'), i ? 'mid' : 'ok'])),
  boards: {seaslug: UNITS.seaslug.map(x => S(x.u, 'seaslug'))}
});
const FORM = SIDS.join(','),
  AV = '900-test'; // an app that says its version, as every app of today does
const save = (s, who, A, S, named) => {
  const j = s.post({name: who, pin: '1234', av: AV, data: copyOf(S), summary: summaryOf(S), answers: A, ...(named ? {idform: SIDS} : {})});
  assert.ok(j.ok, 'saved: ' + JSON.stringify(j));
};
// The script as it was before the three switches (every subject kept in the ids of before the scheme), and as it is.
const OFF =
    'CORE_.__renamed = CORE_.SUBJECTS.map(S => S.renamed); CORE_.SUBJECTS.forEach(S => { const R = Object.assign({}, S.renamed); delete R.scheme;' +
    ' S.renamed = R.ids && Object.keys(R.ids).length ? R : undefined; })',
  ON = 'CORE_.SUBJECTS.forEach((S, i) => { S.renamed = CORE_.__renamed[i]; })';
// The version that writes every new row in the scheme (the gate's, built in its own PR), modelled by what its writers
// share: the Reports, Cards and By genus writers keep an id as it comes, and a page summary keeps a unit as its key.
const GATE = 'CORE_.idIn = id => id; CORE_.PAGES.GENUS = /^(?:[A-Z][a-z]{2,30}|[a-z]+:[a-z]+:[A-Za-z0-9]+)$/';
const BACKUP = 'reef-id-sheet-2026-12-13.xlsx';
const run = (s, code) => vm.runInContext(code, s.ctx);
const logLine = (s, text) => run(s, `sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), ${JSON.stringify(text)}])`);
// The run's key: the backup the Deploy log says was saved, named with the script's version.
const arm = (s, name = BACKUP) => {
  logLine(s, `pCloud backup: saved ${name} (1.2 MB) (upload link; old backups are not pruned)`);
  s.props.UNITIDS_GO = run(s, 'VERSION') + ' ' + name;
};
const REPORTS = [
  // a coral report from a page of before the corals' prefix: its subject by its page, the address given its prefix
  {
    id: 'r1',
    why: 'wrong',
    g: U('coral', 0),
    a: U('coral', 1),
    fix: U('coral', 2),
    m: `quiz-duel|${U('coral', 0)}|${U('coral', 1)}`,
    ph: UNITS.coral[0].f[0],
    w: 'practice/quiz'
  },
  // a fish report: its subject by its page's prefix
  {id: 'r2', why: 'wrong', g: U('fish', 0), a: U('fish', 1), m: 'quiz', ph: UNITS.fish[0].f[0], w: 'fish/practice/quiz'},
  // a sea slug report sent from a page of no subject: its subject by its photo
  {id: 'r3', why: 'photo', g: U('seaslug', 0), m: 'photo', ph: UNITS.seaslug[0].f[0], w: 'home'},
  // a fish report with no page of a subject and no photo: its subject by the registry
  {id: 'r4', why: 'info', g: U('fish', 2), m: 'sheet', w: 'about'},
  // a unit nothing explains: left whole
  {id: 'r5', why: 'wrong', g: 'Nosuchgenus', a: U('coral', 0), m: 'quiz', w: 'home'},
  // a page's feedback, no unit: only its address moves
  {id: 'r6', why: 'idea', note: 'more photos', m: 'page', w: 'learn/genera'},
  // a text typed as the right genus that names no unit stays a text; a Mode cut short keeps its cut word
  {id: 'r7', why: 'wrong', g: U('coral', 0), fix: 'Maybe so', m: `quiz-duel|${U('coral', 0)}|Pocillop`, w: 'coral/practice/quiz'},
  // a coral unit reported from a fish page: the page's subject does not explain it, the registry does
  {id: 'r8', why: 'wrong', g: U('coral', 3), m: 'quiz', w: 'fish/practice/quiz'}
].map((r, i) => ({t: T(300 + i), ...r}));
const EVENTS = [
  // (pg: the page the event was sent from; a coral page of before the corals' prefix has none)
  {id: 'e1', k: 'card', msg: U('coral', 0), s: 'coral', st: 1, pg: 'practice/quiz'},
  {id: 'e2', k: 'cmp', msg: U('fish', 0) + '|' + U('fish', 1), s: 'fish', pg: 'fish/learn/look-alikes'},
  {id: 'e3', k: 'card', msg: U('seaslug', 0), s: 'seaslug', pg: 'seaslug/practice/quiz'},
  // a pair whose order differs in the two spellings (s: before sci:, sciname before species): the journal cannot give it back
  {id: 'e4', k: 'cmp', msg: 's:s084|sci:s091', s: 'fish', pg: 'fish/learn/look-alikes'},
  // a subject the script does not know: left
  {id: 'e5', k: 'card', msg: U('coral', 1), s: 'zz', pg: 'home'},
  {
    id: 'e6',
    k: 'pages',
    r: {'learn.sheet': [2, 30], 'practice.quiz': [1, 60]},
    g: {[U('coral', 0)]: [2, 30, 'quiz', 1], [U('coral', 1)]: [1, 5, 'learn', 0]},
    vi: 'v1',
    pg: 'learn/genus/' + U('coral', 0)
  },
  // the Events tab holds no unit, only the page
  {id: 'e7', k: 'pulse', r: 'ok', m: 'quiz', n: 5, rr: 60, lv: 0, met: 3, pg: 'practice/quiz'},
  {id: 'e8', k: 'err', msg: 'x is not defined', src: 'app.js:1', pg: 'about'},
  {id: 'e9', k: 'load', pop: 'MNL', pg: 'progress'},
  {id: 'e10', k: 'photo', f: 'p1', pg: 'fish/practice/quiz'}
].map((e, i) => ({t: T(400 + i), ...e}));

// A sheet in the middle of its life. Before the switches: Ana (corals and fish) and Ben (corals and sea slugs) save, a
// device answers without an account, reports and events are sent; the oldest coral rows are from before the Subject and
// Rank columns. After them: Ben comes back on a new app, Cy starts.
function life(opts = {}) {
  const s = loadCodeGs({fetch: fetchMain, ...opts});
  s.props.ANON_SALT = 'idrewrite-test'; // the same anonymous ids on every sheet of this file
  run(s, OFF);
  save(s, 'Ana', [...answers('coral', 'Ana', 0, 24, old), ...answers('fish', 'Ana', 0, 16, old)], old);
  save(s, 'Ben', [...answers('coral', 'Ben', 0, 20, old), ...answers('seaslug', 'Ben', 0, 16, old)], old);
  assert.ok(s.post({anon: 'dev0000001', av: AV, anonAnswers: answers('coral', 'dev', 0, 6, old)}).ok);
  assert.ok(s.post({reports: REPORTS, rname: 'Ana', rpin: '1234'}).ok);
  assert.ok(s.post({dev: 'dev0000001', eanon: 'dev0000001', events: EVENTS}).ok);
  s.sheets.Answers.rows.slice(1, 9).forEach(r => (r[17] = r[18] = ''));
  run(s, ON);
  save(s, 'Ben', [...answers('coral', 'Ben', 20, 30, neu), ...answers('seaslug', 'Ben', 16, 24, neu)], neu, true);
  save(s, 'Cy', answers('fish', 'Cy', 0, 12, neu), neu, true);
  run(s, GATE);
  return s;
}
// Every reply that reads the stored records, made afresh from the tabs: nothing cached and no replay kept from an
// earlier read. An app that names every subject asks (the only apps the gate lets through).
function replies(s) {
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  Object.keys(s.sheets)
    .filter(t => /^Replayed/.test(t))
    .forEach(t => s.sheets[t].rows.splice(1));
  const out = {
    loads: ['Ana', 'Ben', 'Cy'].map(who =>
      s.get({name: who, pin: '1234', rv: '0', rv_fish: '0', rv_seaslug: '0', pt: '0', idform: FORM, av: AV})
    ),
    boards: SIDS.map(sid => s.get({board: '1', s: sid, av: AV})),
    stats: [{}, {s: 'fish'}, {s: 'seaslug'}].map(q => s.get({stats: '1', idform: FORM, av: AV, ...q})),
    units: run(s, 'JSON.stringify([sumUnits_(), boardUnits_(CORE_.subjectOf("seaslug"))])')
  };
  out.loads.forEach(j => assert.ok(j.ok && j.replay && j.replays, 'a load with its replays'));
  return JSON.parse(JSON.stringify(out));
}
// The tabs but the Deploy log (the run's own lines) and the Replayed caches (a read makes them), and the script's properties.
const state = s => {
  const d = dump(s);
  Object.keys(d)
    .filter(t => t === 'Deploy log' || /^Replayed/.test(t))
    .forEach(t => delete d[t]);
  return JSON.parse(JSON.stringify({tabs: d, props: s.props}));
};
// Two sheets built apart compare but for what each makes at random or reads from the clock: an account's generation,
// the salt of a stored code, the time of a save.
const norm = o =>
  JSON.parse(
    JSON.stringify(o)
      .replace(/(_acct[\\"]+:[\\"]+)[a-f0-9]{12}/g, '$1_')
      .replace(/k1\$\d+\$[0-9a-f]{32}\$[0-9a-f]{64}/g, 'k1')
      .replace(/"20\d\d-\d\d-\d\dT[\d:.]+Z"/g, t => (t.startsWith('"2026-11-03') ? t : '"_"'))
  );
const head = (s, tab) => s.sheets[tab].rows[0];
const lines = text =>
  Object.fromEntries(
    text
      .split(/\n|; /)
      .map(p => p.replace(/^ids rewrite \([^)]*\): /, ''))
      .map(p => [p.split(': ')[0], p.split(': ').slice(1).join(': ')])
  );
// Every unit an Answers row names: the unit shown, the one answered, the choices, a duel's two, the units offered.
const rowUnits = r => {
  const m = String(r[5]).split('|');
  return [
    String(r[2]),
    String(r[3]),
    ...String(r[11]).split(' '),
    ...(/duel/.test(m[0]) ? m.slice(1) : []),
    ...(r[28] ? JSON.parse(r[28]).map(it => it[1]) : [])
  ].filter(Boolean);
};

test('held: nothing in the script calls the rewrite, and a run is refused without the gate, the key and the backup', () => {
  // (the contract is that no code path reaches it, so the script's own text is what is read)
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'Code.gs'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.deepStrictEqual(
    src.match(/\bunitIdsRewrite\b/g),
    ['unitIdsRewrite', 'unitIdsRewrite'],
    'its definition and the hint in its own message, no call'
  );
  assert.strictEqual(src.match(/\bunitIdsCheck\b/g).length, 1, 'the dry run: its definition, no call');
  assert.strictEqual(src.match(/\bunitIdsRun_\(/g).length, 3, 'the two entry points and the definition');
  assert.ok(
    !/unitIds/.test(src.slice(src.indexOf('const ONCE_ = {'), src.indexOf('function once_('))),
    'not one of the one-shots the trigger runs'
  );

  const s = life();
  const refused = (why, msg) => {
    const was = state(s),
      out = run(s, 'unitIdsRewrite()');
    assert.match(out, /refused, nothing written: /, msg);
    assert.match(out, why, msg);
    assert.deepStrictEqual(state(s), was, msg + ': nothing written');
  };
  refused(/UNITIDS_GO is not set/, 'no key');
  s.props.UNITIDS_GO = '1 ' + BACKUP;
  refused(/UNITIDS_GO must read/, 'a key for another version');
  s.props.UNITIDS_GO = run(s, 'VERSION') + ' ' + BACKUP;
  refused(/holds no "pCloud backup: saved reef-id-sheet-2026-12-13\.xlsx" line/, 'a backup the Deploy log does not know');
  run(s, `sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(Date.now() - 7 * 36e5), 'pCloud backup: saved ${BACKUP} (1.2 MB)'])`);
  refused(/saved more than 6 h ago/, 'a backup too old');
  // the gate: a script whose writers still store the ids of before the scheme
  const g = loadCodeGs({fetch: fetchMain}),
    before = state(g);
  arm(g);
  const armed = state(g);
  assert.match(
    run(g, 'unitIdsRewrite()'),
    /refused, nothing written: the script still writes the Cards tab in the ids of before the scheme/
  );
  assert.deepStrictEqual(state(g), armed);
  assert.notDeepStrictEqual(armed, before);
  // a subject the script does not keep in the scheme: not even a dry run
  arm(s);
  run(s, "CORE_.SUBJECTS.find(S => S.id === 'fish').renamed = {ids: {}}");
  assert.match(run(s, 'unitIdsRewrite()'), /refused, nothing read or written: the script does not keep fish in the scheme/);
  assert.match(run(s, 'unitIdsCheck()'), /refused, nothing read or written/);
});

test('the dry run writes nothing and counts what the run writes; the run leaves no old spelling, changes no other cell and no reply', () => {
  const s = life(),
    A = s.sheets.Answers,
    was = state(s),
    asked = replies(s),
    rows0 = A.rows.map(r => r.slice());
  assert.deepStrictEqual(state(s), was, 'reading changes nothing stored');
  const oldRows = rows0.slice(1).filter(r => rowUnits(r).some(x => !C.idParts(x))).length;
  assert.strictEqual(oldRows, 24 + 16 + 20 + 16 + 6, 'the rows stored before the switches are in the ids of before the scheme');

  // ---- the dry run ----
  const dry = run(s, 'unitIdsCheck()');
  assert.deepStrictEqual(state(s), was, 'the dry run writes nothing');
  assert.match(dry, /dry run, v\d+\): nothing written/);
  assert.match(dry, /a run would be refused now: the script property UNITIDS_GO is not set/);
  const D = lines(dry);
  assert.match(D.Answers, new RegExp(`^\\d+ cells to rewrite in ${oldRows} rows$`));
  assert.ok(
    s.sheets['Deploy log'].rows.some(r => /ids rewrite \(dry run/.test(r[1])),
    'its lines are in the Deploy log'
  );

  // ---- the run ----
  arm(s);
  const out = run(s, 'unitIdsRewrite()'),
    R = lines(out);
  assert.match(out, /complete: a second pass finds nothing left to rewrite/);
  assert.ok(!('UNITIDS_GO' in s.props), 'the key is used up');
  for (const t of Object.keys(D).filter(k => /cells? to rewrite/.test(D[k])))
    assert.strictEqual(R[t], D[t].replace('to rewrite', 'rewritten'), t + ': the run writes what the dry run counted');
  assert.match(
    run(s, 'PropertiesService.getScriptProperties().getProperty(STATS.DIRTY)') || '',
    /\d/,
    'the pooled statistics are folded again'
  );

  // Answers: every unit in the scheme, nothing else moved
  const H = n => head(s, 'Answers').indexOf(n),
    ID = ['Genus shown', 'Answered', 'Mode', 'Choices', 'Offered'].map(H),
    FILL = ['Subject', 'Rank', 'Taxon shown', 'Taxon answered'].map(H);
  A.rows.slice(1).forEach((r, i) => {
    const r0 = rows0[i + 1];
    rowUnits(r).forEach(x => assert.ok(C.idParts(x), `row ${i + 2}: ${x} is an id of the scheme`));
    r.forEach((v, c) => {
      if (!ID.includes(c) && !FILL.includes(c))
        assert.strictEqual(JSON.stringify(v), JSON.stringify(r0[c]), `row ${i + 2}, ${head(s, 'Answers')[c]}: untouched`);
    });
    // each id is the one its old id maps to, with the row's subject
    const sj = String(r0[17] || 'coral');
    assert.deepStrictEqual(
      rowUnits(r),
      rowUnits(r0).map(x => C.idUp(x, sj)),
      `row ${i + 2}: one to one`
    );
    assert.strictEqual(r[17], sj, 'the Subject says its subject');
    assert.strictEqual(r[18], r0[18] || 'genus', 'a blank Rank is the corals’');
    if (sj === 'coral' && rowUnits(r0).some(x => !C.idParts(x))) {
      assert.strictEqual(r[H('Taxon shown')], r0[2], 'the genus name its unit cell held');
      assert.strictEqual(r[H('Taxon answered')], r0[3]);
    } else assert.deepStrictEqual([r[H('Taxon shown')], r[H('Taxon answered')]], [r0[H('Taxon shown')], r0[H('Taxon answered')]]);
  });
  assert.strictEqual(
    A.rows.slice(1, 9).filter(r => r[17] === 'coral' && r[18] === 'genus').length,
    8,
    'the oldest rows got their Subject and Rank'
  );
  assert.ok(!A.rows.some(r => r.some(v => v && v.formula)), 'no cell became a formula');

  // the saved copies, as a save stores them
  const want = JSON.parse(JSON.stringify(copyOf(neu)));
  for (const tab of ['RAs', 'Progress data']) {
    s.sheets[tab].rows.slice(1).forEach(r => {
      const d = JSON.parse(tab === 'RAs' ? r[7] : r.slice(2).join(''));
      Object.keys(want).forEach(k => assert.deepStrictEqual(JSON.parse(d[k]), JSON.parse(want[k]), `${tab}, ${r[0]}: ${k}`));
    });
    assert.deepStrictEqual(
      s.sheets[tab].rows.map(r => [r[0], tab === 'RAs' ? r[6] : r[1]]),
      was.tabs[tab].map(r => [r[0], tab === 'RAs' ? r[6] : r[1]]),
      tab + ': the names, the codes and the revisions are as they were'
    );
  }
  assert.ok(
    s.sheets.RAs.rows.slice(1).every(r => r[5] === [1, 2].map(i => neu(U('coral', i), 'coral')).join(', ')),
    'Review first'
  );
  assert.ok(
    head(s, 'By genus')
      .slice(2)
      .every(x => (C.idParts(x) || {}).subject === 'coral'),
    'the By genus header'
  );
  assert.deepStrictEqual(
    JSON.parse(s.props.BOARD_UNITS_seaslug),
    UNITS.seaslug.map(x => neu(x.u, 'seaslug')),
    'the sea slugs’ board units'
  );

  // ---- no reply moved; a second run changes nothing; the readers of two spellings are no longer needed ----
  assert.deepStrictEqual(replies(s), asked, 'every load, replay, board and statistic as before');
  const done = state(s);
  arm(s);
  const again = run(s, 'unitIdsRewrite()');
  assert.match(again, /complete/);
  for (const [t, v] of Object.entries(lines(again)))
    if (/rewritten/.test(v)) assert.match(v, /^0 cells rewritten in 0 rows/, t + ': nothing the second time');
  delete s.props.STATS_DIRTY;
  const done2 = state(s);
  delete done.props.STATS_DIRTY;
  assert.deepStrictEqual(done2, done, 'a second run changes nothing, the journal included');
  const READERS_OFF = 'CORE_.idRowKept = r => r; CORE_.renameUnits = (S, o) => o;';
  run(s, READERS_OFF);
  assert.deepStrictEqual(replies(s), asked, 'the same replies from a script that reads one spelling');
  // (the control: on a sheet not rewritten, the same script answers something else, so the comparison above can fail)
  const c = life(),
    was0 = replies(c);
  run(c, READERS_OFF);
  assert.notDeepStrictEqual(norm(replies(c)), norm(was0), 'without the rewrite, the readers of two spellings are needed');

  // ---- the journal gives back every cell it lists ----
  const now = dump(s),
    journal = now['Ids rewritten'],
    back = invert(now, journal),
    TABS = ['Answers', 'Reports', 'Events', 'Cards', 'Pages', 'RAs', 'Progress data', 'By genus'],
    lost = cellsDiffer(back, was.tabs, TABS);
  // (what the journal lists as given back by the backup only: the pair whose order differs in the two spellings)
  const e4 = s.sheets.Cards.rows.findIndex(r => r[9] === 'e4') + 1;
  assert.deepStrictEqual(lost, [['Cards', e4, 4]]);
  assert.deepStrictEqual(
    journal.filter(r => r[2] === 'backup').map(r => [r[3], r[4], r[8]]),
    [['Cards', 'Message', String(e4)]]
  );
  assert.ok(
    journal.slice(1).every(r => !/\b(Ana|Ben|Cy)\b|dev0000001|anon/.test(JSON.stringify(r))),
    'the journal names no player and no device'
  );
  assert.ok(
    journal.filter(r => r[2] === 'id').every(r => C.idParts(r[6]) && C.idDown(r[6]) === r[5]),
    'each pair: an old id and its id of the scheme'
  );
});

test('a report takes its subject from its page, its photos, then the registry; a row no source explains is left whole and counted', () => {
  const s = life(),
    was = s.sheets.Reports.rows.map(r => r.slice());
  arm(s);
  const out = lines(run(s, 'unitIdsRewrite()'));
  const by = Object.fromEntries(s.sheets.Reports.rows.slice(1).map(r => [r[11], r])),
    cells = id => [4, 5, 6, 8, 10].map(c => by[id][c]),
    up = (sid, i) => neu(U(sid, i), sid);
  assert.deepStrictEqual(cells('r1'), [
    up('coral', 0),
    up('coral', 1),
    up('coral', 2),
    `quiz-duel|${up('coral', 0)}|${up('coral', 1)}`,
    'coral/practice/quiz'
  ]);
  assert.deepStrictEqual(cells('r2'), [up('fish', 0), up('fish', 1), '', 'quiz', 'fish/practice/quiz']);
  assert.deepStrictEqual(cells('r3'), [up('seaslug', 0), '', '', 'photo', 'home'], 'by its photo');
  assert.deepStrictEqual(cells('r4'), [up('fish', 2), '', '', 'sheet', 'about'], 'by the registry');
  assert.deepStrictEqual(cells('r5'), ['Nosuchgenus', U('coral', 0), '', 'quiz', 'home'], 'left whole: one of its units names nothing');
  assert.deepStrictEqual(cells('r6'), ['', '', '', 'page', 'coral/learn/genera'], 'only the address');
  assert.deepStrictEqual(
    cells('r7'),
    [up('coral', 0), '', 'Maybe so', `quiz-duel|${up('coral', 0)}|Pocillop`, 'coral/practice/quiz'],
    'a text that names no unit is never made an id'
  );
  assert.deepStrictEqual(
    cells('r8'),
    [up('coral', 3), '', '', 'quiz', 'fish/practice/quiz'],
    'the registry, when the page’s subject does not explain the unit'
  );
  assert.match(out.Reports, /^13 cells rewritten in 7 rows, 1 left as it is$/);
  // nothing else of a report moved: its time, reporter, reason, note, photos, id
  s.sheets.Reports.rows.forEach((r, i) =>
    [0, 1, 2, 3, 7, 9, 11, 12].forEach(c => assert.strictEqual(JSON.stringify(r[c]), JSON.stringify(was[i][c])))
  );

  // the cards and the page summaries
  const cards = Object.fromEntries(s.sheets.Cards.rows.slice(1).map(r => [r[9], r[3]]));
  assert.deepStrictEqual(cards, {
    e1: up('coral', 0),
    e2: [up('fish', 0), up('fish', 1)].sort().join('|'),
    e3: up('seaslug', 0),
    e4: 'fish:sciname:s091|fish:species:s084',
    e5: U('coral', 1)
  });
  assert.match(out.Cards, /^5 cells rewritten in 4 rows, 1 of them given back by the backup only, 1 left as it is$/);
  const pg = JSON.parse(s.sheets.Pages.rows[1][6]);
  assert.deepStrictEqual(pg.g, {[up('coral', 0)]: [2, 30, 'quiz', 1], [up('coral', 1)]: [1, 5, 'learn', 0]});
  assert.deepStrictEqual(pg.r, {'learn.sheet': [2, 30], 'practice.quiz': [1, 60]}, 'the page names are not units');
  // the page each event was sent from: a coral page of before the corals' prefix gets it, in every tab; nothing else moves
  const pages = tab => Object.fromEntries(s.sheets[tab].rows.slice(1).map(r => [r[9], r[5]]));
  assert.deepStrictEqual(pages('Cards'), {
    e1: 'coral/practice/quiz',
    e2: 'fish/learn/look-alikes',
    e3: 'seaslug/practice/quiz',
    e4: 'fish/learn/look-alikes',
    e5: 'home'
  });
  assert.deepStrictEqual(
    pages('Pages'),
    {e6: 'coral/learn/genus/' + U('coral', 0)},
    'an address keeps its words: only the prefix is added'
  );
  assert.deepStrictEqual(pages('Events'), {e7: 'coral/practice/quiz', e8: 'about', e9: 'coral/progress', e10: 'fish/practice/quiz'});
  assert.match(out.Events, /^2 cells rewritten in 2 rows$/);
  assert.match(out.Pages, /^2 cells rewritten in 1 row$/);

  // the registry cannot be read: the Reports tab is left whole and the run says so; the other tabs are done
  const t = life({fetch: url => (/units\.json$/.test(url) ? {getResponseCode: () => 503, getContentText: () => ''} : fetchMain(url))}),
    rep = dump(t).Reports;
  arm(t);
  const fail = run(t, 'unitIdsRewrite()');
  assert.match(fail, /Reports: failed \(the registry data\/units\.json could not be read\)/);
  assert.match(fail, /not finished \(a tab failed\): run unitIdsRewrite again/);
  assert.deepStrictEqual(dump(t).Reports, rep);
  assert.ok('UNITIDS_GO' in t.props, 'the key stays for the next run');
  assert.ok(t.sheets.Answers.rows.slice(1).every(r => rowUnits(r).every(x => C.idParts(x))));
});

test('the genus sheets of a page summary are left as they are while the script itself keeps genus names there', () => {
  const s = life();
  run(s, 'CORE_.PAGES.GENUS = /^[A-Z][a-z]{2,30}$/');
  const was = dump(s).Pages;
  arm(s);
  const out = run(s, 'unitIdsRewrite()');
  assert.match(
    out,
    /Pages: 1 cell rewritten in 1 row \(the genus sheets left as they are: the script keeps genus names in a page summary\)/
  );
  assert.match(out, /complete/);
  const now = dump(s).Pages;
  assert.strictEqual(now[1][6], was[1][6], 'the summary');
  assert.strictEqual(now[1][5], 'coral/' + was[1][5], 'its page still gets its prefix');
});

test('a run cut short, or met by a busy lock, is finished by the next; the end is the same as in one go', () => {
  const whole = life();
  arm(whole);
  run(whole, 'unitIdsRewrite()');
  const want = state(whole).tabs;
  delete want['Ids rewritten'];

  // one slice of five rows a run
  const s = life();
  run(s, 'UNITIDS.MS = 0; UNITIDS.SLICE = 5; UNITIDS.DATA = 1');
  arm(s);
  const first = run(s, 'unitIdsRewrite()');
  assert.match(first, /Answers: \d+ cells rewritten in 5 rows/);
  assert.match(first, /not finished \(out of time\): run unitIdsRewrite again/);
  assert.ok('UNITIDS_GO' in s.props, 'the key stays while the run is not finished');
  let n = 1,
    out = first;
  for (; n < 200 && !/complete/.test(out); n++) out = run(s, 'unitIdsRewrite()');
  assert.match(out, /complete/);
  assert.ok(n > 20, 'many runs: ' + n);
  const got = state(s).tabs,
    journal = got['Ids rewritten'];
  delete got['Ids rewritten'];
  assert.deepStrictEqual(norm(got), norm(want), 'the same sheet as in one go');
  // and its journal, made slice by slice, gives the same cells back
  const start = norm(state(life()).tabs),
    TABS = ['Answers', 'Reports', 'Events', 'Pages', 'RAs', 'Progress data', 'By genus'];
  assert.deepStrictEqual(cellsDiffer(norm(invert({...got, 'Ids rewritten': journal}, journal)), start, TABS), []);

  // the script lock held by a player's save: nothing written, the next run does it
  const b = life(),
    was = state(b);
  arm(b);
  const armed = state(b);
  b.lock.busy = true;
  assert.match(run(b, 'unitIdsRewrite()'), /not finished \(the script lock was busy\)/);
  assert.deepStrictEqual(state(b), armed);
  assert.notDeepStrictEqual(armed, was);
  b.lock.busy = false;
  assert.match(run(b, 'unitIdsRewrite()'), /complete/);
  assert.strictEqual(b.lock.held || 0, 0, 'the lock is let go');
});

test('a saved copy where two spellings of a unit met, or with an old fish entry, is rewritten and listed for the backup; the board units follow', () => {
  const s = life(),
    FS = C.subjectOf('fish'),
    entry = Object.keys(FS.renamed.ids)[0],
    fam = C.unitIn(FS, entry),
    a = U('coral', 0),
    A = neu(a, 'coral');
  assert.ok(C.idParts(fam) && fam !== entry, 'an old IMR entry of the fish, renamed to its family');
  // Ana's copy as an old app left it, then half moved: one coral genus under both spellings, a fish entry of before the families
  const pd = s.sheets['Progress data'].rows[1],
    d = JSON.parse(pd.slice(2).join(''));
  d['reefid-sync-coral-progress'] = JSON.stringify({[a]: {ok: 1, ko: 0}, [A]: {ok: 5, ko: 2}, '~level': {ok: 6, ko: 2, th: 0.1}});
  d['reefid-sync-fish-progress'] = JSON.stringify({[entry]: {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0}});
  pd.splice(2, pd.length - 2, JSON.stringify(d));
  s.sheets.RAs.rows[1][7] = JSON.stringify(d);
  // the board's units as apps sent them before the switches: the sea slugs' list, the fish's tree
  s.props.BOARD_UNITS_seaslug = JSON.stringify(UNITS.seaslug.map(x => x.u));
  const tree = {f: [[U('fish', 0), 1, 1]], s: [[1, 'g:Chromis', 's:s084', null, 1]]};
  run(s, `boardTreePut_(CORE_.subjectOf('fish'), boardTreeOk_(${JSON.stringify(tree)}))`);
  const dry = lines(run(s, 'unitIdsCheck()'));
  assert.match(dry['Progress data'], /^1 cell to rewrite in 1 row, 1 of them given back by the backup only$/);
  assert.match(dry['Board units'], /^2 cells to rewrite in 2 rows$/);
  arm(s);
  assert.match(run(s, 'unitIdsRewrite()'), /complete/);
  for (const json of [s.sheets['Progress data'].rows[1].slice(2).join(''), s.sheets.RAs.rows[1][7]]) {
    const c = JSON.parse(json);
    assert.deepStrictEqual(
      JSON.parse(c['reefid-sync-coral-progress']),
      {[A]: {ok: 5, ko: 2}, '~level': {ok: 6, ko: 2, th: 0.1}},
      'the record with more answers stays'
    );
    assert.deepStrictEqual(
      JSON.parse(c['reefid-sync-fish-progress']),
      {[fam]: {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0}},
      'the entry is its family'
    );
  }
  assert.deepStrictEqual(
    s.sheets['Ids rewritten'].rows.filter(r => r[2] === 'backup').map(r => [r[3], r[4], r[8]]),
    [
      ['Cards', 'Message', '5'],
      ['RAs', 'Data', '2'],
      ['Progress data', 'Data', '2']
    ]
  );
  assert.deepStrictEqual(
    JSON.parse(s.props.BOARD_UNITS_seaslug),
    UNITS.seaslug.map(x => neu(x.u, 'seaslug'))
  );
  assert.deepStrictEqual(JSON.parse(run(s, "JSON.stringify(boardTreeGet_(CORE_.subjectOf('fish')))")), {
    f: [[neu(U('fish', 0), 'fish'), 1, 1]],
    s: [[1, 'fish:genus:Chromis', 'fish:species:s084', null, 1]]
  });
  assert.deepStrictEqual(
    s.sheets['Ids rewritten'].rows.filter(r => r[2] === 'prop').map(r => r[4]),
    ['BOARD_UNITS_fish', 'BOARD_UNITS_seaslug']
  );
});

test('the Replayed caches: a row still in an old spelling is dropped, a row in the scheme stays', () => {
  const s = life();
  run(
    s,
    `(sh => { sh.appendRow(['Zed', 1, 3, '0', new Date(), JSON.stringify({Acropora: {ok: 2, ko: 1}, '~level': {ok: 2, ko: 1, th: 0}})]);` +
      ` sh.appendRow(['Yan', 1, 3, '0', new Date(), JSON.stringify({'coral:genus:Acropora': {ok: 2, ko: 1}})]);` +
      ` sh.appendRow(['Xia', 1, 3, '0', new Date(), JSON.stringify({'coral:genus:Porites': {ok: 1, ko: 0, conf: {Acropora: 1}}})]); })(sheet_('Replayed', RPL.HEAD))`
  );
  assert.match(lines(run(s, 'unitIdsCheck()')).Replayed, /^2 cells to rewrite in 2 rows$/);
  assert.strictEqual(s.sheets.Replayed.rows.length, 4, 'a dry run drops nothing');
  arm(s);
  assert.match(run(s, 'unitIdsRewrite()'), /complete/);
  assert.deepStrictEqual(
    s.sheets.Replayed.rows.map(r => r[0]),
    ['Name', 'Yan']
  );
});
