require('./slot.js').testGuard();
// The sheet after each subject's switch to the id scheme (REE-256 steps 6a the sea slugs, 6b the fish, 6c the corals,
// docs/reviews/2026-11-23-one-id-scheme.md §4 A3 to A7, A11, B1 to B4), one suite run for each subject (REE-471 b: until then
// idswitchsheet, idswitchfishsheet and idswitchcoralsheet, the same nine tests written three times). The same script on the
// in-memory sheet (tests/gas.js), run twice on the same requests, with the subject's switch off (the subject as every subject
// is before it) and on. An app that names no subject gets the very reply it always had; an app that names the subject gets the
// reply of the script before the switch for an app that names it; what the script keeps and computes in is the scheme's spelling
// for the switched subjects, the old one for the others; and a sheet that is switched in the middle of its life (its log and
// copies from before, the caches warm) replays every player as before.
//
// Each subject's own part is its entry in SUBJECTS below (its made-up players on its real units, its saved copy, its requests),
// which a new subject adds to; the tests are the shared ones. What is only one subject's keeps its own block: the fish's old IMR
// entry (t01) and surprise cards, the corals' first path (the unprefixed rv and replay, the plain pooled statistics, the By genus
// tab) and a blank Subject. Made-up players only, nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  // (data.json is read in the corals' spelling of before the scheme, tests/oldcoral.js: the sheet reads both)
  text = f => (f === 'data.json' ? JSON.stringify(require('./oldcoral.js').oldData()) : fs.readFileSync(path.join(ROOT, f), 'utf8')),
  J = f => JSON.parse(text(f)),
  copy = o => JSON.parse(JSON.stringify(o));
const FILES = Object.fromEntries(
  ['data.json', 'fish.json', 'curation.json', 'seaslug.json', 'seaslug-game.json', 'fish-game.json', 'fish-photos.json'].map(f => [
    f,
    text(f)
  ])
);
const fetchOf = files => url => {
  const m = /\/main\/([^/]+)$/.exec(url);
  return m && m[1] in files ? {getResponseCode: () => 200, getContentText: () => files[m[1]]} : null;
};
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
const old = id => id;
// a reply as text, the account's generation (a random id the sheet makes) left out; two replies the same, byte for byte (the
// first check names the difference)
const J2 = o =>
  JSON.stringify(o)
    .replace(/"acct":"[a-f0-9]{12}"/g, '"acct":"_"')
    .replace(/"updated":"[^"]*"/g, '"updated":"_"');
const same = (a, b, msg) => {
  assert.deepStrictEqual(JSON.parse(J2(a)), JSON.parse(J2(b)), msg);
  assert.strictEqual(J2(a), J2(b), msg + ' (as text)');
};
const col = n => s => s.sheets.Answers.rows[0].indexOf(n);
// the Answers tab as the script holds it: the rows of one subject (the corals' are those with a blank Subject too)
const rowsWith = (s, ok) => s.sheets.Answers.rows.slice(1).filter(r => ok(r[17]));
const PLAYERS = [
  ['Ana', 0, 30],
  ['Ben', 3, 40],
  ['Cy', 1, 25]
];

// ---- the three subjects: made-up players on the real units, what each one's requests and replies are called ----

// The sea slugs (step 6a): their genera, the species by their scientific names.
const SS = C.subjectOf('seaslug');
const POOL_SS = C.unitPool(SS, [J('seaslug.json'), J('seaslug-game.json'), J('curation.json')]);
// six genera with photos in play: the units (old spelling) and a photo of each
const GEN_SS = Object.entries(POOL_SS)
  .filter(([u, L]) => /^g:/.test(u) && L.length >= 2)
  .slice(0, 6)
  .map(([u, L]) => ({u, f: L.map(c => c[0])}));
assert.ok(GEN_SS.length === 6, 'the sea slugs have genera with photos in play');
const SCI_SS = ['sci:s119434', 'sci:s119429'];
// A species by its scientific name replaces every sixth answer (the fish's likewise); the corals' bonus genus every thirteenth.
const sciAnswer =
  (SCI, ok = 0) =>
  (e, i) => {
    if (i % 6 !== 4) return;
    e.rk = 'species';
    e.g = SCI[i % 2];
    e.a = SCI[(i + 1) % 2];
    e.ok = ok;
    e.ch = SCI.join(' ');
    e.m = 'quiz|c';
  };

// The fish (step 6b): their families, the species by two names, the species' box (bx), the surprise cards (wink), an old IMR entry.
const FS = C.subjectOf('fish');
const POOL_FS = C.unitPool(FS, [J('fish.json'), J('fish-photos.json'), J('fish-game.json'), J('curation.json')]);
// six families with photos in play: the units (old spelling) and a photo of each
const GEN_FS = Object.entries(POOL_FS)
  .filter(([u, L]) => /^f:/.test(u) && L.length >= 2)
  .slice(0, 6)
  .map(([u, L]) => ({u, f: L.map(c => c[0])}));
assert.ok(GEN_FS.length === 6, 'the fish have families with photos in play');
const SCI_FS = ['sci:s084', 'sci:s091'],
  WINKS = ['f:WhaleSharks', 'f:Threshersharks'];

// The corals (step 6c): their units are bare names (Acropora), the first path, a blank Subject.
const D = J('data.json');
// six genera of the slate with a photo each, in the old spelling (a bare name)
const GEN_CS = ['Acropora', 'Montipora', 'Porites', 'Pocillopora', 'Stylophora', 'Goniopora'].map(u => {
  const L = Object.values(D.gen[u].views)
    .flat()
    .map(p => p.f);
  assert.ok(L.length >= 2, u + ' has photos');
  return {u, f: L};
});
const BON = 'Isopora';
assert.ok(D.x.gen[BON], 'a bonus genus of the extra genera');

const NO_CACHE_HOOKS = {beforeRead: () => {}, beforeKeys: () => {}, afterRead: () => {}, afterKeys: () => {}};

// Each entry: the switch and the unswitch (a script run in the sheet's context), the units, how its answers are queued (sj: its
// Subject and rank; rare: what replaces some answers; wrap: how a unit goes through the spelling), its saved copy and summary,
// the requests (rvs and askForm of a save, rvGet and askGet of a load, statsKey and statsForm), where its replay is in a reply
// (replayOf), its rows of the Answers tab (rows), and what its units look like in each spelling (oldKey, newKey).
const SUBJECTS = [
  {
    id: 'seaslug',
    name: 'sea slugs',
    SWITCH: "CORE_.SUBJECTS.find(S => S.id === 'seaslug').renamed = {ids: {}, scheme: true}",
    UNSWITCH: "CORE_.SUBJECTS.find(S => S.id === 'seaslug').renamed = undefined",
    GEN: GEN_SS,
    sj: () => ({s: 'seaslug', rk: 'genus'}),
    rare: sciAnswer(SCI_SS),
    wrap: S => S,
    copyOf: S => ({
      'reefid-sync-seaslug-progress': JSON.stringify({
        [S(GEN_SS[0].u)]: {ok: 3, ko: 1, conf: {[S(GEN_SS[1].u)]: 2}, off: {[S(GEN_SS[2].u)]: 1}},
        [S(SCI_SS[0])]: {ok: 1, ko: 0},
        '~level': {ok: 4, ko: 1, th: 0.3}
      }),
      'reefid-sync-seaslug-intro': JSON.stringify({[S(GEN_SS[0].u)]: [3, 1, 1000, 's', 3]}),
      'reefid-sync-seaslug-custom': JSON.stringify({g: [S(GEN_SS[0].u), S(GEN_SS[1].u)], t: 5}),
      'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0.1}})
    }),
    summaryOf: S => ({
      learned: 0,
      seen: 1,
      total: 45,
      review: [],
      genera: {Acropora: 'ok'},
      boards: {seaslug: GEN_SS.map(g => S(g.u))}
    }),
    rvs: {seaslug: 0},
    askForm: ['seaslug'],
    rvGet: {rv_seaslug: '0'},
    askGet: 'seaslug',
    statsKey: {s: 'seaslug'},
    statsForm: 'seaslug',
    replayOf: j => j.replays && j.replays.seaslug,
    rows: s => rowsWith(s, v => v === 'seaslug'),
    oldKey: k => /^[fgs]c?i?:/.test(k),
    newKey: k => /^seaslug:/.test(k),
    minRec: 3,
    schemeRe: /seaslug:(family|genus|sciname)/,
    newKey2: k => /^seaslug:(genus|sciname|family):/.test(k),
    // an app that names no subject: nothing more
    plain: () => {},
    // an app that names the subject, beside the shared checks
    named: (on, was) => {
      assert.deepStrictEqual(
        C.idCopy(on.load.data, (id, sid) => C.idDown(id), ['seaslug']),
        C.idCopy(was.load.data, (id, sid) => id, ['seaslug'])
      );
      assert.deepStrictEqual(Object.keys(JSON.parse(on.load.data['reefid-sync-seaslug-progress'])), [
        'seaslug:genus:' + GEN_SS[0].u.slice(2),
        'seaslug:sciname:s119434',
        '~level'
      ]);
      assert.ok(Object.keys(JSON.parse(on.load.data['reefid-sync-coral-progress'])).includes('Acropora'), 'the corals stay as they were');
      // the hold carries no unit; the board is the same (B3)
      assert.deepStrictEqual([on.saveAna.hold, on.saveAna.holds], [was.saveAna.hold, was.saveAna.holds]);
    },
    // what the script keeps, whichever the app sent (A3, A4)
    keeps: h => {
      const {sheet, answers, save, up} = h;
      const rows = {};
      for (const [k, S, ask] of [
        ['old', old, false],
        ['new', h.neu, true],
        ['mixed', (n => id => (n++ % 2 ? h.neu(id) : id))(0), false]
      ]) {
        const s = sheet(true);
        const A = answers('Ana', 0, 40, S).concat(
          // a coral and a fish answer, whose ids no switch moves
          [
            {id: 'cor1', t: T(100), g: 'Acropora', a: 'Montipora', ok: 0, m: 'quiz', ph: 'acropora-wide-1', ch: 'Acropora Montipora'},
            {
              id: 'fi1',
              t: T(101),
              s: 'fish',
              rk: 'family',
              g: 'f:Damselfishes',
              a: 'f:Wrasses',
              ok: 0,
              m: 'quiz|c',
              ph: 'fi100',
              ch: 'f:Damselfishes f:Wrasses'
            }
          ]
        );
        save(s, 'Ana', A, S, ask);
        rows[k] = s;
      }
      const H = n => col(n)(rows.old);
      const ref = h.rowsOf(rows.old, 'seaslug');
      assert.strictEqual(ref.length, 40);
      for (const r of ref)
        for (const n of ['Genus shown', 'Answered', 'Choices', 'Mode'])
          for (const x of String(r[H(n)])
            .split(/[ |]/)
            .filter(x => /^(f|g|sci|s):/.test(x) || /^seaslug:/.test(x)))
            assert.ok(/^seaslug:(family|genus|sciname|species):/.test(x), n + ' ' + x);
      for (const k of ['new', 'mixed']) {
        // (cell by cell, as text: each sheet has its own Date)
        for (const sj of ['seaslug', 'coral', 'fish']) {
          const want = h.rowsOf(rows.old, sj),
            got = h.rowsOf(rows[k], sj);
          assert.strictEqual(got.length, want.length, `${k}: the ${sj} rows`);
          got.forEach((r, i) =>
            r.forEach((v, c) =>
              assert.strictEqual(
                JSON.stringify(v),
                JSON.stringify(want[i][c]),
                `${k}: ${sj} row ${i} (${want[i][7]}), column ${rows.old.sheets.Answers.rows[0][c]}`
              )
            )
          );
        }
      }
      assert.deepStrictEqual(
        [h.rowsOf(rows.old, 'coral')[0][2], h.rowsOf(rows.old, 'fish')[0][2], h.rowsOf(rows.old, 'fish')[0][11]],
        ['coral:genus:Acropora', 'fish:family:Damselfishes', 'fish:family:Damselfishes fish:family:Wrasses'],
        'the corals’ ids and the fish’s are the scheme’s (their own switches, steps 6c and 6b: the same suite, their entries)'
      );
      // Offered: the units of its items in the scheme, its roles untouched
      const of = JSON.parse(ref[0][H('Offered')]);
      assert.deepStrictEqual(
        of.map(x => x[0]),
        ['t', 'c', 'c']
      );
      assert.ok(of.every(x => /^seaslug:/.test(x[1])));
      // the saved copy and the leaderboard units, likewise
      const copies = ['old', 'new', 'mixed'].map(k => JSON.parse(rows[k].sheets.RAs.rows[1][7]));
      for (const c of [1, 2])
        for (const key of Object.keys(copies[0]).filter(k => k !== '_acct'))
          assert.strictEqual(copies[c][key], copies[0][key], ['', 'new', 'mixed'][c] + ': ' + key);
      assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-seaslug-progress'])).every(k => k === '~level' || /^seaslug:/.test(k)));
      assert.ok(
        Object.keys(JSON.parse(copies[0]['reefid-sync-coral-progress'])).includes('coral:genus:Acropora'),
        'the corals’ too (step 6c)'
      );
      const tree = k => vm.runInContext('boardUnits_(CORE_.subjectOf("seaslug"))', rows[k].ctx);
      assert.deepStrictEqual(
        copy(tree('old')),
        h.GEN.map(g => up(g.u))
      );
      assert.deepStrictEqual(copy(tree('new')), copy(tree('old')));
    },
    // a sheet switched in the middle of its life: the units are cached before the switch
    warm: k => /^sgen1?5?:seaslug/.test(k),
    warmMsg: 'the units are cached before the switch',
    afterFlip: () => {},
    // no unit the log holds is unknown to the alias tables, and the other subjects replay as they did (B2, B4)
    alias: h => {
      const {sheet, answers, save, same: eq} = h;
      const x = sheet(true),
        ref = sheet(false);
      for (const s of [x, ref]) {
        save(s, 'Ana', answers('Ana', 0, 30, old), old, false);
        s.post({
          name: 'Fay',
          pin: '1234',
          data: {'reefid-sync-fish-progress': '{}'},
          summary: {},
          rv: 0,
          rvs: {fish: 0},
          answers: Array.from({length: 12}, (_, i) => ({
            id: 'fi' + i,
            t: T(200 + i),
            s: 'fish',
            rk: 'family',
            g: 'f:Damselfishes',
            a: i % 4 === 3 ? 'f:Wrasses' : 'f:Damselfishes',
            ok: i % 4 === 3 ? 0 : 1,
            m: 'quiz|c',
            ph: 'fi100',
            e: 0.7,
            th: 1,
            sc: {d: 0, r: 1},
            ch: 'f:Damselfishes f:Wrasses f:Angelfishes f:Butterflyfishes'
          }))
        });
      }
      h.noUnknown(x, v => !(C.idUp(v, 'seaslug') !== v));
      const f = s => s.get({name: 'Fay', pin: '1234', rv: '0', rv_fish: '0', light: '1'});
      eq(f(x), f(ref), 'the fish’s load: byte for byte');
      const c = s => s.get({name: 'Ana', pin: '1234', rv: '0', light: '1'});
      eq(c(x).replay, c(ref).replay, 'the corals’ replay');
    },
    // a unit’s caches are keyed apart by the form it is kept in
    cacheRe: /seaslug/,
    cacheNew: /seaslug~s/,
    cacheOthers: /fish|coral/,
    cacheOthersMsg: 'the others’ keys, in the scheme already (steps 6b and 6c), are as they were',
    cache: NO_CACHE_HOOKS
  },

  {
    id: 'fish',
    name: 'fish',
    SWITCH: "(S => { S.renamed = Object.assign({}, S.renamed, {scheme: true}); })(CORE_.SUBJECTS.find(S => S.id === 'fish'))",
    UNSWITCH:
      "(S => { const R = Object.assign({}, S.renamed); delete R.scheme; S.renamed = R; })(CORE_.SUBJECTS.find(S => S.id === 'fish'))",
    GEN: GEN_FS,
    sj: () => ({s: 'fish', rk: 'family'}),
    rare: sciAnswer(SCI_FS),
    wrap: S => S,
    copyOf: S => ({
      'reefid-sync-fish-progress': JSON.stringify({
        [S(GEN_FS[0].u)]: {ok: 3, ko: 1, conf: {[S(GEN_FS[1].u)]: 2}, off: {[S(GEN_FS[2].u)]: 1}},
        [S(SCI_FS[0])]: {ok: 1, ko: 0, bx: 1},
        '~level': {ok: 4, ko: 1, th: 0.3}
      }),
      'reefid-sync-fish-intro': JSON.stringify({[S(GEN_FS[0].u)]: [3, 1, 1000, 's', 3]}),
      'reefid-sync-fish-custom': JSON.stringify({g: [S(GEN_FS[0].u), S(GEN_FS[1].u)], t: 5}),
      'reefid-sync-fish-wink': JSON.stringify({[S(WINKS[0])]: 210, [S(WINKS[1])]: 410}),
      'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0.1}})
    }),
    summaryOf: S => ({learned: 0, seen: 1, total: 45, review: [], genera: {Acropora: 'ok'}, boards: {fish: GEN_FS.map(g => S(g.u))}}),
    rvs: {fish: 0},
    askForm: ['fish', 'seaslug'],
    rvGet: {rv_fish: '0'},
    askGet: 'fish,seaslug',
    statsKey: {s: 'fish'},
    statsForm: 'fish',
    replayOf: j => j.replays && j.replays.fish,
    rows: s => rowsWith(s, v => v === 'fish'),
    oldKey: k => /^[fgs]c?i?:/.test(k),
    newKey: k => /^fish:/.test(k),
    minRec: 3,
    schemeRe: /fish:(family|genus|sciname|species)/,
    newKey2: k => /^fish:(genus|sciname|species|family):/.test(k),
    plain: () => {},
    named: (on, was) => {
      assert.deepStrictEqual(
        C.idCopy(on.load.data, (id, sid) => C.idDown(id), ['fish']),
        C.idCopy(was.load.data, (id, sid) => id, ['fish'])
      );
      assert.deepStrictEqual(
        Object.keys(JSON.parse(on.load.data['reefid-sync-fish-progress'])).sort(),
        ['~level', 'fish:family:' + GEN_FS[0].u.slice(2), 'fish:sciname:s084'].sort()
      );
      assert.deepStrictEqual(
        JSON.parse(on.load.data['reefid-sync-fish-wink']),
        {'fish:family:WhaleSharks': 210, 'fish:family:Threshersharks': 410},
        'the surprise cards met, in the asker’s form'
      );
      assert.deepStrictEqual(
        JSON.parse(was.load.data['reefid-sync-fish-wink']),
        {'f:WhaleSharks': 210, 'f:Threshersharks': 410},
        'an app that names none: the old ids'
      );
      assert.ok(Object.keys(JSON.parse(on.load.data['reefid-sync-coral-progress'])).includes('Acropora'), 'the corals stay as they were');
      // the hold carries no unit; the board is the same (B3)
      assert.deepStrictEqual([on.saveAna.hold, on.saveAna.holds], [was.saveAna.hold, was.saveAna.holds]);
    },
    keeps: h => {
      const {sheet, answers, save, up} = h;
      const rows = {};
      for (const [k, S, ask] of [
        ['old', old, false],
        ['new', h.neu, true],
        ['mixed', (n => id => (n++ % 2 ? h.neu(id) : id))(0), false]
      ]) {
        const s = sheet(true);
        const A = answers('Ana', 0, 40, S).concat([
          // a coral answer, whose ids no switch moves
          {id: 'cor1', t: T(100), g: 'Acropora', a: 'Montipora', ok: 0, m: 'quiz', ph: 'acropora-wide-1', ch: 'Acropora Montipora'},
          // an old app’s answer on an entry of the first IMR course (t13: the Soapfishes by the species shown)
          {
            id: 'ent1',
            t: T(101),
            s: 'fish',
            rk: 'family',
            g: 't13',
            a: 't01',
            ok: 0,
            m: 'quiz|c',
            ph: 'fi100',
            sp: 'Diploprion bifasciatum',
            ch: 't13 t01 f:Anthias f:Wrasses'
          },
          // a surprise card’s answer
          {
            id: 'wk1',
            t: T(102),
            s: 'fish',
            rk: 'family',
            g: S(WINKS[0]),
            a: S(GEN_FS[0].u),
            ok: 0,
            m: 'wink',
            ph: 'fi100',
            ch: [S(WINKS[0]), S(GEN_FS[0].u)].join(' ')
          }
        ]);
        save(s, 'Ana', A, S, ask);
        rows[k] = s;
      }
      const H = n => col(n)(rows.old);
      const ref = h.rowsOf(rows.old, 'fish');
      assert.strictEqual(ref.length, 42);
      for (const r of ref)
        for (const n of ['Genus shown', 'Answered', 'Choices', 'Mode'])
          for (const x of String(r[H(n)])
            .split(/[ |]/)
            .filter(x => /^(f|g|sci|s):/.test(x) || /^fish:/.test(x) || /^t\d\d$/.test(x)))
            assert.ok(/^fish:(family|genus|sciname|species):/.test(x), n + ' ' + x);
      for (const k of ['new', 'mixed']) {
        for (const sj of ['fish', 'coral']) {
          const want = h.rowsOf(rows.old, sj),
            got = h.rowsOf(rows[k], sj);
          assert.strictEqual(got.length, want.length, `${k}: the ${sj} rows`);
          got.forEach((r, i) =>
            r.forEach((v, c) =>
              assert.strictEqual(
                JSON.stringify(v),
                JSON.stringify(want[i][c]),
                `${k}: ${sj} row ${i} (${want[i][7]}), column ${rows.old.sheets.Answers.rows[0][c]}`
              )
            )
          );
        }
      }
      const ent = ref.find(r => r[7] === 'ent1');
      assert.deepStrictEqual(
        [ent[2], ent[3], ent[11]],
        [
          'fish:family:Soapfishes',
          'fish:family:Damselfishes',
          'fish:family:Soapfishes fish:family:Damselfishes fish:family:Anthias fish:family:Wrasses'
        ],
        'an old entry is its family, in the scheme'
      );
      assert.deepStrictEqual(
        [ent[H('Taxon shown')], ent[H('Taxon answered')]],
        ['Soapfishes', 'Damselfishes'],
        'the names the entry table gives'
      );
      assert.strictEqual(h.rowsOf(rows.old, 'coral')[0][2], 'coral:genus:Acropora', 'the corals’ ids are the scheme’s too (step 6c)');
      // Offered: the units of its items in the scheme, its roles untouched
      const of = JSON.parse(ref[0][H('Offered')]);
      assert.deepStrictEqual(
        of.map(x => x[0]),
        ['t', 'c', 'c']
      );
      assert.ok(of.every(x => /^fish:/.test(x[1])));
      // the saved copy and the leaderboard units, likewise, the surprise cards among them
      const copies = ['old', 'new', 'mixed'].map(k => JSON.parse(rows[k].sheets.RAs.rows[1][7]));
      for (const c of [1, 2])
        for (const key of Object.keys(copies[0]).filter(k => k !== '_acct'))
          assert.strictEqual(copies[c][key], copies[0][key], ['', 'new', 'mixed'][c] + ': ' + key);
      assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-fish-progress'])).every(k => k === '~level' || /^fish:/.test(k)));
      assert.deepStrictEqual(Object.keys(JSON.parse(copies[0]['reefid-sync-fish-wink'])), [
        'fish:family:WhaleSharks',
        'fish:family:Threshersharks'
      ]);
      assert.ok(
        Object.keys(JSON.parse(copies[0]['reefid-sync-coral-progress'])).includes('coral:genus:Acropora'),
        'the corals’ too (step 6c)'
      );
      const tree = k => vm.runInContext('boardUnits_(CORE_.subjectOf("fish"))', rows[k].ctx);
      assert.deepStrictEqual(
        copy(tree('old')),
        h.GEN.map(g => up(g.u))
      );
      assert.deepStrictEqual(copy(tree('new')), copy(tree('old')));
    },
    warm: k => /^sgen1?5?:fish/.test(k),
    warmMsg: 'the units are cached before the switch',
    afterFlip: () => {},
    alias: h => {
      const {sheet, answers, save, same: eq} = h;
      const x = sheet(true),
        ref = sheet(false);
      for (const s of [x, ref]) save(s, 'Ana', answers('Ana', 0, 30, old), old, false);
      h.noUnknown(x, v => C.idUp(v, 'fish') === v);
      const c = s => s.get({name: 'Ana', pin: '1234', rv: '0', light: '1'});
      eq(c(x).replay, c(ref).replay, 'the corals’ replay');
    },
    cacheRe: /:fish/,
    cacheNew: /fish~s/,
    cacheOthers: /coral/,
    cacheOthersMsg: 'the corals’ keys, in the scheme already (step 6c), are as they were',
    cache: NO_CACHE_HOOKS
  },

  {
    id: 'coral',
    name: 'corals',
    SWITCH: "(S => { S.renamed = Object.assign({}, S.renamed, {scheme: true}); })(CORE_.SUBJECTS.find(S => S.id === 'coral'))",
    UNSWITCH:
      "(S => { const R = Object.assign({}, S.renamed); delete R.scheme; S.renamed = R; })(CORE_.SUBJECTS.find(S => S.id === 'coral'))",
    GEN: GEN_CS,
    // the corals' rows carry no Subject (a blank one is the corals')
    sj: i => ({...(i % 2 ? {s: 'coral'} : {}), rk: 'genus'}),
    // every mode's suffixes, and a bonus genus asked
    modeX: i => (i % 5 === 1 ? 'quiz|c|h|k3' : null),
    rare: (e, i, g, h, G) => {
      if (i % 13 !== 12) return;
      e.g = BON;
      e.a = BON;
      e.ok = 1;
      e.ch = [BON, g.u, h.u, G[(i + 2) % 6].u].join(' ');
    },
    wrap: S => id => (id === '' ? id : S(id)),
    copyOf: S => ({
      'reefid-sync-coral-progress': JSON.stringify({
        [S(GEN_CS[0].u)]: {ok: 3, ko: 1, conf: {[S(GEN_CS[1].u)]: 2}, off: {[S(GEN_CS[2].u)]: 1}},
        [S(BON)]: {ok: 1, ko: 0},
        '~level': {ok: 4, ko: 1, th: 0.3}
      }),
      'reefid-sync-coral-intro': JSON.stringify({[S(GEN_CS[0].u)]: [3, 1, 1000, 's', 3]}),
      'reefid-sync-coral-custom': JSON.stringify({g: [S(GEN_CS[0].u), S(GEN_CS[1].u)], t: 5}),
      'reefid-sync-fish-progress': JSON.stringify({'fish:family:Damselfishes': {ok: 2, ko: 0}, '~level': {ok: 2, ko: 0, th: 0.1}})
    }),
    summaryOf: S => ({
      learned: 0,
      seen: 1,
      total: 45,
      review: [S(GEN_CS[0].u)],
      genera: Object.fromEntries(GEN_CS.map((g, i) => [S(g.u), ['ok', 'weak', 'mid'][i % 3]])),
      boards: {fish: ['fish:family:Damselfishes', 'fish:family:Wrasses']}
    }),
    rvs: undefined,
    askForm: ['coral', 'fish', 'seaslug'],
    rvGet: {},
    askGet: 'coral,fish,seaslug',
    statsKey: {},
    statsForm: 'coral',
    replayOf: j => j.replay,
    rows: s => rowsWith(s, v => v === '' || v === 'coral'),
    oldKey: k => !k.includes(':'),
    newKey: k => /^coral:genus:/.test(k),
    minRec: 4,
    schemeRe: /coral:genus:/,
    newKey2: k => /^coral:genus:/.test(k),
    plain: on => assert.ok(on.saveAna.hold !== undefined && on.saveAna.holdIds, 'the hold, the corals’ own'),
    named: (on, was, off, h) => {
      const coralOf = d => Object.fromEntries(Object.entries(d).filter(([k]) => /coral/.test(k)));
      assert.deepStrictEqual(
        coralOf(C.idCopy(on.load.data, (id, sid) => C.idDown(id), ['coral'])),
        coralOf(C.idCopy(was.load.data, (id, sid) => id, ['coral'])),
        'the corals’ part of the copy, mapped back, is the old one'
      );
      assert.deepStrictEqual(
        Object.keys(JSON.parse(on.load.data['reefid-sync-coral-progress'])).sort(),
        ['~level', h.up(GEN_CS[0].u), h.up(BON)].sort()
      );
      assert.deepStrictEqual(
        Object.keys(JSON.parse(was.load.data['reefid-sync-coral-progress'])).sort(),
        ['~level', GEN_CS[0].u, BON].sort(),
        'an app that names none: the names'
      );
      assert.deepStrictEqual([on.saveAna.hold, on.saveAna.holdIds], [was.saveAna.hold, was.saveAna.holdIds], 'the hold has no unit');
      // the fish’s part of every reply, the other subjects' own, is byte for byte what it was
      assert.deepStrictEqual(JSON.parse(on.load.data['reefid-sync-fish-progress']), JSON.parse(off.load.data['reefid-sync-fish-progress']));
    },
    keeps: h => {
      const {sheet, answers, save, up} = h;
      const down = id => C.idDown(id);
      const rows = {};
      for (const [k, S, ask] of [
        ['old', old, false],
        ['new', h.neu, true],
        ['mixed', (n => id => (n++ % 2 ? h.neu(id) : id))(0), false]
      ]) {
        const s = sheet(true);
        const A = answers('Ana', 0, 40, S).concat([
          // a fish answer, whose ids no switch of the corals moves
          {
            id: 'fi1',
            t: T(100),
            s: 'fish',
            rk: 'family',
            g: 'fish:family:Wrasses',
            a: 'fish:family:Damselfishes',
            ok: 0,
            m: 'quiz',
            ph: 'fi1',
            ch: 'fish:family:Wrasses fish:family:Damselfishes'
          }
        ]);
        save(s, 'Ana', A, S, ask);
        rows[k] = s;
      }
      const H = n => col(n)(rows.old);
      const ref = h.rows(rows.old);
      assert.strictEqual(ref.length, 40);
      // the Genus shown, Answered, Choices and Mode: every genus in the scheme, no word of a mode turned into one
      const NAMES = new Set([...Object.keys(D.gen), ...Object.keys(D.x.gen)]);
      for (const r of ref) {
        for (const n of ['Genus shown', 'Answered', 'Choices', 'Mode'])
          for (const x of String(r[H(n)]).split(/[ |]/).filter(Boolean)) {
            assert.ok(!NAMES.has(x), n + ': a bare name is left: ' + x);
            if (/:/.test(x)) assert.ok(/^coral:genus:/.test(x), n + ' ' + x);
          }
        assert.ok(/^(quiz|quiz-duel)/.test(String(r[H('Mode')])), 'the game of the mode is a word: ' + r[H('Mode')]);
      }
      for (const k of ['new', 'mixed']) {
        const want = h.rows(rows.old),
          got = h.rows(rows[k]);
        assert.strictEqual(got.length, want.length, `${k}: the coral rows`);
        got.forEach((r, i) =>
          r.forEach((v, c) =>
            assert.strictEqual(
              JSON.stringify(v),
              JSON.stringify(want[i][c]),
              `${k}: coral row ${i} (${want[i][7]}), column ${rows.old.sheets.Answers.rows[0][c]}`
            )
          )
        );
        assert.strictEqual(
          JSON.stringify(rows[k].sheets.Answers.rows.slice(1).filter(r => r[17] === 'fish')[0]),
          JSON.stringify(rows.old.sheets.Answers.rows.slice(1).filter(r => r[17] === 'fish')[0]),
          'the fish’s row: as it was'
        );
      }
      // a mode that is a duel keeps its game and its suffixes, its two units in the scheme
      const duel = ref.find(r => /^quiz-duel/.test(String(r[H('Mode')])));
      assert.ok(/^quiz-duel\|coral:genus:[A-Za-z]+\|coral:genus:[A-Za-z]+$/.test(duel[H('Mode')]), duel[H('Mode')]);
      const suffixed = ref.find(r => /\|c\|h\|k3$/.test(String(r[H('Mode')])));
      assert.ok(suffixed, 'a mode with suffixes: quiz|c|h|k3, its words untouched');
      // Offered: the units of its items in the scheme, its roles untouched
      const of = JSON.parse(ref[0][H('Offered')]);
      assert.deepStrictEqual(
        of.map(x => x[0]),
        ['t', 'c', 'c']
      );
      assert.ok(of.every(x => /^coral:genus:/.test(x[1])));
      // "I don't know" is blank, never a unit
      assert.ok(
        ref.some(r => r[H('Answered')] === ''),
        'an "I don’t know" row'
      );
      // the saved copy and the summary: the copy in the scheme whoever sent it, both key names; the By genus tab keeps the names
      const copies = ['old', 'new', 'mixed'].map(k => JSON.parse(rows[k].sheets.RAs.rows[1][7]));
      for (const c of [1, 2])
        for (const key of Object.keys(copies[0]).filter(k => k !== '_acct'))
          assert.strictEqual(copies[c][key], copies[0][key], ['', 'new', 'mixed'][c] + ': ' + key);
      assert.ok(Object.keys(JSON.parse(copies[0]['reefid-sync-coral-progress'])).every(k => k === '~level' || /^coral:genus:/.test(k)));
      const bg = rows.old.sheets['By genus'].rows;
      assert.deepStrictEqual(
        bg[0].slice(2, 5),
        [...Object.keys(D.gen)].slice(0, 3),
        'the By genus tab’s columns are the genus names, as they were (until the one replay path, step 11)'
      );
      for (const k of ['new', 'mixed']) assert.deepStrictEqual(rows[k].sheets['By genus'].rows, bg, k + ': the same tab');
      // the sheet’s own scale (the units its Progress counts over) is in the scheme
      const scale = copy(vm.runInContext('scale_()', rows.old.ctx));
      assert.ok(scale.length >= 40 && scale.every(u => /^coral:genus:/.test(u)), 'the scale in the scheme');
      assert.deepStrictEqual(scale.map(down), copy(vm.runInContext('CORE_.gameOf(' + JSON.stringify(D) + ')', rows.old.ctx)));
      assert.deepStrictEqual(
        copy(vm.runInContext('sumUnits_()', rows.old.ctx)).slice(0, 3),
        Object.keys(D.gen).slice(0, 3).map(up),
        'the units read back from the tab’s header, in the scheme'
      );
    },
    warm: k => /^gen1:coral$/.test(k) || /^stats17:coral$/.test(k) || /^slate1:coral$/.test(k),
    warmMsg: 'the corals’ caches are made before the switch',
    // The switch is a new script version in life: the pooled statistics' snapshot written by the version before is no longer served
    // (statsOk_ reads the version it was written under) and the fold starts again (statsFold_ 'new version'); the test's script keeps
    // its VERSION, so the same is done by marking the log rewritten.
    afterFlip: (x, ref, h) => {
      assert.ok(
        /Number\(g\.meta\[1\]\) === VERSION/.test(vm.runInContext('statsOk_.toString()', x.ctx)),
        'a snapshot of another version is never served'
      );
      vm.runInContext('statsDirty_(true)', x.ctx);
      // (the corals' replays read the pooled statistics: the reference's cache, made over the first half, is dropped as the
      // switched sheet's key is new, so both read the statistics of the whole log)
      Object.keys(ref.cache).forEach(k => /^stats/.test(k) && delete ref.cache[k]);
      vm.runInContext('statsDirty_(true)', ref.ctx);
      // and the first request after the switch is an app's ?stats=1, which reads the game pools in their new form before any save's
      // replay (under the lock a pool not cached is not fetched, and the statistics made then are kept unchecked, chk 0)
      h.stats(x, false);
      h.stats(ref, false);
    },
    alias: h => {
      const {sheet, answers, save, same: eq} = h;
      const x = sheet(true);
      save(x, 'Ana', answers('Ana', 0, 30, old), old, false);
      h.noUnknown(x, v => C.idUp(v, 'coral') === v);
      // the fish and the sea slugs: their replays are byte for byte those of a sheet whose corals are not switched
      const ref = sheet(false);
      save(ref, 'Ana', answers('Ana', 0, 30, old), old, false);
      const f = s => s.get({name: 'Ana', pin: '1234', rv: '0', rv_fish: '0', rv_seaslug: '0', light: '1', idform: 'fish,seaslug'});
      eq(f(x).replays, f(ref).replays, 'the other subjects’ replays');
    },
    cacheRe: /coral/,
    cacheNew: /coral~s/,
    cacheOthers: /fish|seaslug/,
    cacheOthersMsg: 'the others’ keys, already in the scheme, are as they were',
    // the corals' first path also caches the pooled statistics, under a key of their own
    cache: {
      beforeRead: (x, h) => h.stats(x, false),
      beforeKeys: x =>
        assert.ok(
          Object.keys(x.cache).some(k => /^stats17:coral$/.test(k)),
          'the pooled statistics’ own cache'
        ),
      afterRead: (x, h) => h.stats(x, true),
      afterKeys: after =>
        assert.ok(
          after.some(k => /^stats17:coral~s$/.test(k)) && after.some(k => /^(sgen|scur|slate1|gen1|scale1)/.test(k)),
          'the pooled statistics and the units: ' + after.join(' ')
        )
    }
  }
];

// ---- what a subject's tests use, bound to the subject ----

function bind(sp) {
  const h = {GEN: sp.GEN, same};
  h.up = id => C.idUp(id, sp.id);
  h.neu = id => (typeof id === 'string' && id ? h.up(id) : id);
  // A sheet; on: the switch (the script as it is) or off (the subject as before it).
  h.sheet = (on, opts = {}) => {
    const s = loadCodeGs({fetch: fetchOf(FILES), ...opts});
    if (!on) vm.runInContext(sp.UNSWITCH, s.ctx);
    return s;
  };
  h.flip = (s, on) => vm.runInContext(on ? sp.SWITCH : sp.UNSWITCH, s.ctx);
  // One player's answers, from index a to b, as an app queues them in the spelling S gives each unit: a choice question, a
  // duel, a typed answer, "I don't know", then the subject's own (a species by its scientific name, a bonus genus, a mode with
  // every suffix).
  h.answers = (who, a, b, S) =>
    Array.from({length: b - a}, (_, k) => {
      const i = a + k,
        g = sp.GEN[i % sp.GEN.length],
        hh = sp.GEN[(i + 1) % sp.GEN.length],
        wrong = i % 4 === 3,
        e = {
          id: who.toLowerCase() + i,
          t: T(i),
          ...sp.sj(i),
          g: g.u,
          a: wrong ? hh.u : g.u,
          ok: wrong ? 0 : 1,
          m: i % 7 === 5 ? 'quiz-duel|' + g.u + '|' + hh.u : i % 9 === 8 ? 'quiz|t' : sp.modeX && sp.modeX(i) ? sp.modeX(i) : 'quiz|c',
          ph: g.f[i % g.f.length],
          e: 0.7,
          th: 1,
          nw: i < 6 ? 1 : 0,
          sc: {d: 0, r: 1},
          ch: [g.u, hh.u, sp.GEN[(i + 2) % 6].u, sp.GEN[(i + 3) % 6].u].join(' ')
        };
      if (i % 11 === 10) {
        e.a = '';
        e.ok = 0;
      }
      sp.rare(e, i, g, hh, sp.GEN);
      e.of = [
        ['t', e.g, g.f[0]],
        ['c', e.g, 's'],
        ['c', hh.u, 's']
      ];
      return C.idEntry(e, sp.wrap(S));
    });
  // One request: a save of player who with answers A in the spelling S, naming the subject when ask.
  h.save = (s, who, A, S, ask, extra = {}) =>
    s.post({
      name: who,
      pin: '1234',
      data: sp.copyOf(S),
      summary: sp.summaryOf(S),
      answers: A,
      rv: 0,
      ...(sp.rvs ? {rvs: sp.rvs} : {}),
      ...(ask ? {idform: sp.askForm} : {}),
      ...extra
    });
  h.load = (s, who, ask) => s.get({name: who, pin: '1234', rv: '0', ...sp.rvGet, light: '1', pt: '0', ...(ask ? {idform: sp.askGet} : {})});
  h.stats = (s, ask) => s.get({stats: '1', ...sp.statsKey, ...(ask ? {idform: sp.statsForm} : {})});
  h.board = s => s.get({board: '1', s: sp.id});
  h.replayOf = sp.replayOf;
  h.rows = sp.rows;
  h.rowsOf = (s, sj) => rowsWith(s, v => v === sj);
  // A session on a sheet: every player saves their answers (in spelling S, naming the subject when ask), one loads.
  h.session = (s, S, ask) => {
    const out = {};
    for (const [who, a, b] of PLAYERS) out['save' + who] = h.save(s, who, h.answers(who, a, b, S), S, ask);
    out.load = h.load(s, 'Ana', ask);
    out.stats = h.stats(s, ask);
    out.board = h.board(s);
    return out;
  };
  // every unit the subject's rows hold is a unit of the scheme, and the table maps nothing further
  h.noUnknown = (x, ok) => {
    const H = n => col(n)(x);
    for (const r of sp.rows(x)) {
      for (const v of [r[H('Genus shown')], r[H('Answered')], ...String(r[H('Choices')]).split(' ')].filter(Boolean)) {
        assert.ok(C.idParts(v), 'a unit of the scheme: ' + v);
        assert.ok(ok(v), 'the table maps nothing further: ' + v);
      }
    }
  };
  return h;
}

for (const sp of SUBJECTS) {
  const h = bind(sp),
    {sheet, flip, answers, save, load, stats, board, session, replayOf, up, neu} = h;
  const N = sp.name;

  test(`${N}: an app that names no subject (every app before the switch): the very replies it always had, byte for byte (A3, B2)`, () => {
    const off = session(sheet(false), old, false),
      on = session(sheet(true), old, false);
    for (const k of Object.keys(off)) same(on[k], off[k], k);
    const rp = replayOf(on.saveAna);
    assert.ok(rp && Object.keys(rp.rec).length > sp.minRec, 'the replay was made');
    assert.ok(
      Object.keys(rp.rec).every(k => k === '~level' || sp.oldKey(k)),
      'in the ids (the names) of before'
    );
    assert.ok(!sp.schemeRe.test(J2(on)), 'no id of the scheme in any reply');
    assert.ok(Object.keys(on.stats.photos).length > 0 && Object.keys(on.stats.gd).length > 0, 'the statistics were made');
    sp.plain(on);
  });

  test(`${N}: an app that names them: the reply the script gave before the switch to an app that names them (A3, A5, B1, B3)`, () => {
    const off = session(sheet(false), neu, true),
      on = session(sheet(true), neu, true);
    for (const k of Object.keys(off)) same(on[k], off[k], k);
    const rp = replayOf(on.saveAna);
    assert.ok(
      Object.keys(rp.rec).every(k => k === '~level' || sp.newKey2(k)),
      'the scheme’s ids'
    );
    // the replay, the copy and the statistics are the old ones with their keys mapped, player by player (B1, B3)
    const was = session(sheet(true), old, false);
    for (const [who] of PLAYERS) assert.deepStrictEqual(replayOf(on['save' + who]), C.idReplay(replayOf(was['save' + who]), up), who);
    assert.deepStrictEqual(on.stats, C.idStats(was.stats, up), 'the pooled statistics, the pairs with the smaller unit first');
    sp.named(on, was, off, h);
    same(on.board, was.board, 'the board');
  });

  test(`${N}: what the script keeps: the scheme’s ids for the subject, the old ones for the others, whichever the app sent (A3, A4)`, () =>
    sp.keeps(h));

  test(`${N}: a sheet switched in the middle of its life: its log and copies from before, its caches warm, every player replayed as before (A5, B1)`, () => {
    // x: switched after the first half of every player's answers; ref: never. Both see the same requests.
    const x = sheet(false),
      ref = sheet(false);
    const first = {},
      both = [x, ref];
    for (const [who, a, b] of PLAYERS) {
      const m = Math.floor((a + b) / 2);
      both.forEach(s => save(s, who, answers(who, a, m, old), old, false));
      first[who] = m;
    }
    // everything warm: the replays kept, the units cached
    both.forEach(s => (load(s, 'Ana', false), stats(s, false), board(s)));
    assert.ok(Object.keys(x.cache).some(sp.warm), sp.warmMsg + ': ' + Object.keys(x.cache).join(' '));
    flip(x, true);
    sp.afterFlip(x, ref, h);
    // after the switch: the second halves, from an app that does not know the switch and from one that does
    for (const [who, a, b] of PLAYERS) {
      const m = first[who];
      save(ref, who, answers(who, m, b, old), old, false);
      if (who === 'Ana') save(x, who, answers(who, m, b, old), old, false);
      else save(x, who, answers(who, m, b, neu), neu, true);
    }
    for (const [who] of PLAYERS) {
      const r = load(ref, who, false),
        an = load(x, who, false),
        bn = load(x, who, true);
      // an app that does not know the switch: byte for byte what the unswitched sheet says
      same(replayOf(an), replayOf(r), who + ': unnamed');
      same(an.data, r.data, who + ': its copy');
      // one that does: the same, mapped
      assert.deepStrictEqual(replayOf(bn), C.idReplay(replayOf(r), up), who + ': named');
      assert.strictEqual(replayOf(bn).n, PLAYERS.find(p => p[0] === who)[2] - PLAYERS.find(p => p[0] === who)[1]);
    }
    // (the statistics and the boards are cached for minutes: both sheets made again, as they are when the cache has run out)
    [x, ref].forEach(s => Object.keys(s.cache).forEach(k => /^(stats|board)/.test(k) && delete s.cache[k]));
    same(stats(x, false), stats(ref, false), 'the pooled statistics, unnamed');
    assert.deepStrictEqual(stats(x, true), C.idStats(stats(ref, false), up), 'the pooled statistics, named');
    same(board(x), board(ref), 'the board');
    // a log of both spellings, in one tab
    const H = n => col(n)(x),
      forms = new Set(sp.rows(x).map(r => sp.newKey(r[H('Genus shown')])));
    assert.deepStrictEqual(
      [...forms].sort(),
      [false, true],
      'the rows from before are still in the old form, and are read as the scheme’s'
    );
    // the structure stamp is the same (A7)
    assert.strictEqual(
      vm.runInContext(`subjSt_('${sp.id}')`, x.ctx),
      vm.runInContext(`subjSt_('${sp.id}')`, ref.ctx),
      'the structure stamp'
    );
  });

  test(`${N}: the load by POST names the subject too (idform in the body): the same reply as the GET (REE-371)`, () => {
    const s = sheet(true);
    save(s, 'Ana', answers('Ana', 0, 20, neu), neu, true);
    const pairs = {av: '1', rv: '0', ...sp.rvGet, light: '1', pt: '0', idform: sp.askGet};
    const g = s.get({name: 'Ana', pin: '1234', ...pairs}),
      p = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...pairs});
    same(p, g, 'the POST and the GET');
    assert.ok(
      Object.keys(replayOf(p).rec).every(k => k === '~level' || sp.newKey(k)),
      'in the scheme'
    );
    const o = s.post({ld: 1, gname: 'Ana', gpin: '1234', ...{...pairs, idform: undefined}});
    assert.ok(
      Object.keys(replayOf(o).rec).every(k => k === '~level' || sp.oldKey(k)),
      'an app that names none: the old ids'
    );
  });

  test(`${N}: an old app and a new app on one account, in turn: one stored copy, each answered in its own form, no answer counted twice or lost (A6)`, () => {
    const x = sheet(true),
      ref = sheet(false);
    let n = 0;
    const turns = [
      [old, false],
      [neu, true],
      [old, false],
      [neu, true]
    ];
    turns.forEach(([S, ask], i) => {
      save(x, 'Ana', answers('Ana', i * 8, i * 8 + 8, S), S, ask, {at: undefined});
      save(ref, 'Ana', answers('Ana', i * 8, i * 8 + 8, old), old, false);
      n += 8;
      assert.strictEqual(replayOf(load(x, 'Ana', ask)).n, n, 'turn ' + i + ': every answer once');
    });
    const o = load(x, 'Ana', false),
      nw = load(x, 'Ana', true),
      r = load(ref, 'Ana', false);
    same(replayOf(o), replayOf(r), 'the old app’s replay');
    assert.deepStrictEqual(replayOf(nw), C.idReplay(replayOf(r), up));
    same(o.data, r.data, 'the old app’s copy');
    const progress = `reefid-sync-${sp.id}-progress`;
    assert.deepStrictEqual(Object.keys(JSON.parse(nw.data[progress])).sort(), Object.keys(JSON.parse(r.data[progress])).map(up).sort());
    assert.strictEqual(sp.rows(x).length, 32);
    // an anonymous claim: the device’s answers, sent in either spelling, become the name’s
    const y = sheet(true);
    const dev = {anon: 'devanon201', rv: 0, ...(sp.rvs ? {rvs: sp.rvs} : {}), av: '190'};
    y.post({...dev, anonAnswers: answers('Dee', 0, 10, neu), idform: sp.askForm});
    y.post({...dev, anonAnswers: answers('Dee', 10, 20, old)});
    const claim = save(y, 'Dee', [], neu, true, {anon: 'devanon201'});
    assert.strictEqual(replayOf(claim).n, 20);
    assert.ok(y.sheets.Answers.rows.slice(1).every(r => r[0] === 'Dee'));
  });

  test(`${N}: a restore: a log from before the switch, answers sent again in either spelling, logged once and replayed the same (A11)`, () => {
    const x = sheet(false);
    const A = answers('Ana', 0, 30, old);
    save(x, 'Ana', A, old, false);
    const before = load(x, 'Ana', false);
    flip(x, true);
    // a device sends its kept answers again: the old ones, then the same answers in the scheme
    assert.ok(save(x, 'Ana', A, old, false).log);
    assert.ok(save(x, 'Ana', answers('Ana', 0, 30, neu), neu, true).log);
    assert.strictEqual(sp.rows(x).length, 30, 'each answer logged once');
    same(replayOf(load(x, 'Ana', false)), replayOf(before), 'the replay is the one before');
    assert.deepStrictEqual(replayOf(load(x, 'Ana', true)), C.idReplay(replayOf(before), up));
  });

  test(`${N}: no unit the log holds is unknown to the alias tables, and the other subjects replay as they did (B2, B4)`, () => sp.alias(h));

  test(`${N}: a unit’s caches are keyed apart by the form it is kept in: nothing cached before the switch is read after it`, () => {
    const x = sheet(false);
    save(x, 'Ana', answers('Ana', 0, 20, old), old, false);
    load(x, 'Ana', false);
    sp.cache.beforeRead(x, h);
    const before = Object.keys(x.cache).filter(k => sp.cacheRe.test(k));
    assert.ok(before.length && before.every(k => !sp.cacheNew.test(k)), 'before: ' + before.join(' '));
    sp.cache.beforeKeys(x);
    flip(x, true);
    load(x, 'Ana', true);
    sp.cache.afterRead(x, h);
    const after = Object.keys(x.cache).filter(k => sp.cacheNew.test(k));
    assert.ok(after.length, 'new keys: ' + before.join(' '));
    sp.cache.afterKeys(after);
    assert.ok(
      Object.keys(x.cache)
        .filter(k => /^(sgen|stree|svar|scur)/.test(k) && sp.cacheOthers.test(k))
        .every(k => /~s/.test(k)),
      sp.cacheOthersMsg
    );
  });
}
