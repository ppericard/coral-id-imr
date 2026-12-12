require('./slot.js').testGuard();
// The sheet reads both forms of a unit id (REE-256 step 4, docs/reviews/2026-11-23-one-id-scheme.md §2.2 and §4 A2 to A4):
// every payload it receives, spelt in the ids in use before the scheme (old), in the scheme's (new) or in a mix, is stored
// as the same rows and leaves the same state; an app that names no subject in idform gets the replies it always had; an
// app that names one gets them in the new form, and idDown of them is the old reply; the content files it reads from main
// are read in either form. Code.gs on the in-memory sheet (tests/gas.js): made-up players only, nothing leaves this
// process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const {loadCodeGs} = require('./gas.js');

const ROOT = path.join(__dirname, '..'),
  text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  J = f => JSON.parse(text(f)),
  copy = o => JSON.parse(JSON.stringify(o));
const FILES = Object.fromEntries(
  ['data.json', 'fish.json', 'curation.json', 'seaslug.json', 'seaslug-game.json', 'fish-game.json', 'fish-photos.json'].map(f => [
    f,
    text(f)
  ])
);
// The site's files as GitHub main serves them here (the game files fall through to tests/gas.js's own).
const fetchOf =
  (files, hits = []) =>
  url => {
    const m = /\/main\/([^/]+)$/.exec(url);
    return m && m[1] in files ? (hits.push(m[1]), {getResponseCode: () => 200, getContentText: () => files[m[1]]}) : null;
  };

// Each unit used below: its id in use before the scheme, and the scheme's (idUp is checked against this table).
const NEW = {
  Acropora: 'coral:genus:Acropora',
  Montipora: 'coral:genus:Montipora',
  Porites: 'coral:genus:Porites',
  Pocillopora: 'coral:genus:Pocillopora',
  'f:Damselfishes': 'fish:family:Damselfishes',
  'f:Butterflyfishes': 'fish:family:Butterflyfishes',
  'f:Angelfishes': 'fish:family:Angelfishes',
  'f:Wrasses': 'fish:family:Wrasses',
  'g:Chromis': 'fish:genus:Chromis',
  's:s091': 'fish:species:s091',
  'sci:s091': 'fish:sciname:s091',
  'f:Chromodorididae': 'seaslug:family:Chromodorididae',
  'g:Goniobranchus': 'seaslug:genus:Goniobranchus',
  'sci:s119434': 'seaslug:sciname:s119434',
  'sci:xgoniobranchussp5': 'seaslug:sciname:xgoniobranchussp5',
  's:x:goniobranchus-sp5': 'seaslug:species:xgoniobranchussp5'
};
const SUBJ = id =>
  /^(f|g|s|sci):/.test(id) ? (/Chromodorididae|Goniobranchus|119434|goniobranchus/.test(id) ? 'seaslug' : 'fish') : 'coral';
// A spelling: the id as the payload says it. 'old' and 'new' say every id one way; 'mixed' alternates between them.
function speller(form) {
  let n = 0;
  return old => (form === 'old' ? old : form === 'new' || n++ % 2 ? NEW[old] : old);
}
const FORMS = ['old', 'new', 'mixed'];

test('the table of spellings is the scheme’s: idUp of each old id, idDown of each new one', () => {
  for (const [old, neu] of Object.entries(NEW)) {
    assert.strictEqual(C.idUp(old, SUBJ(old)), neu, old);
    assert.strictEqual(C.idDown(neu), old, neu);
    assert.strictEqual(C.idIn(neu), old);
    assert.strictEqual(C.idIn(old), old, 'an old id is the form kept: it passes');
    assert.strictEqual(C.idAs(old, SUBJ(old)), neu);
  }
  // not ids: passed as they are
  for (const x of ['~level', '', 'quiz', 'quiz-duel', 'c', 'a1b2', 'unit:genus:Acropora', 'coral:order:Acropora', 'fish:family:A-b'])
    assert.strictEqual(C.idIn(x), x, x);
  assert.deepStrictEqual([C.idIn(5), C.idIn(null), C.idIn(undefined), C.idAs(5, 'fish')], [5, null, undefined, 5]);
});

test('idform: the subjects a request names, once each, those SUBJECTS knows', () => {
  assert.deepStrictEqual(C.idForm(['fish', 'coral', 'fish']), ['coral', 'fish']);
  assert.deepStrictEqual(C.idForm('seaslug,fish,nope,'), ['fish', 'seaslug']);
  for (const x of [undefined, null, '', 5, {}, 'all', ['nope'], [{}]]) assert.deepStrictEqual(C.idForm(x), [], String(x));
});

// ---- the receive side ----

// The sheet's state as text: every tab's cells (a time or a formula by its kind), the script properties. The account's
// generation (_acct), the random salt and key of a stored code (Code.gs codeWrap_) and the Events tab's own rows (an old
// app's line, made with the clock) are left out.
const isDate = v => Object.prototype.toString.call(v) === '[object Date]';
const stateOf = s =>
  JSON.parse(
    JSON.stringify({
      sheets: Object.fromEntries(
        Object.entries(s.sheets)
          .filter(([n]) => n !== 'Events')
          .map(([n, sh]) => [n, sh.rows.map(r => (r || []).map(v => (isDate(v) ? 'date' : v && v.formula ? {formula: v.formula} : v)))])
      ),
      props: {...s.props, ANON_SALT: undefined}
    })
      .replace(/_acct\\":\\"[a-f0-9]{12}/g, '_acct')
      .replace(/k1\$(\d+)\$[0-9a-f]{32}\$[0-9a-f]{64}/g, 'k1$$$1')
  );
// The same state, tab by tab (so a difference names the tab).
function sameState(a, b, msg) {
  const x = stateOf(a),
    y = stateOf(b);
  assert.deepStrictEqual(Object.keys(x.sheets), Object.keys(y.sheets), msg + ': the tabs');
  for (const t of Object.keys(x.sheets)) assert.deepStrictEqual(x.sheets[t], y.sheets[t], msg + ': ' + t);
  assert.deepStrictEqual(x.props, y.props, msg + ': properties');
}
const colOf = (s, tab, name) => s.sheets[tab].rows[0].indexOf(name);
const T = i => new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString();
const ofOf = S => [
  ['t', S('Acropora'), 'acropora-wide-1'],
  ['c', S('Acropora'), 's'],
  ['c', S('Montipora'), 's'],
  ['r', 'genus', 'names']
];
// Answers of the three subjects: a choice question with what it offered, a duel, a typed answer, "I don't know", fish
// families, genera and species at both kinds of name, and the sea slugs' (the informal species too).
const answers = S => [
  {
    id: 'c1',
    t: T(1),
    g: S('Acropora'),
    a: S('Montipora'),
    ok: 0,
    m: 'quiz',
    ph: 'acropora-wide-1',
    e: 0.8,
    th: 1,
    of: ofOf(S),
    ch: [S('Acropora'), S('Montipora'), S('Porites'), S('Pocillopora')].join(' ')
  },
  {
    id: 'c2',
    t: T(2),
    g: S('Acropora'),
    a: S('Acropora'),
    ok: 1,
    m: 'quiz-duel|' + S('Acropora') + '|' + S('Montipora'),
    ph: 'acropora-wide-2',
    e: 0.5,
    th: 1
  },
  {id: 'c3', t: T(3), g: S('Porites'), a: S('Porites'), ok: 1, m: 'quiz|t', ph: 'porites-wide-1', ch: '', ty: 'porites'},
  {
    id: 'c4',
    t: T(4),
    g: S('Pocillopora'),
    a: '',
    ok: 0,
    m: 'quiz',
    ph: 'pocillopora-wide-1',
    ch: [S('Pocillopora'), S('Porites')].join(' ')
  },
  {
    id: 'f1',
    t: T(5),
    s: 'fish',
    rk: 'family',
    g: S('f:Damselfishes'),
    a: S('f:Butterflyfishes'),
    ok: 0,
    m: 'quiz|c',
    ph: 'fi100',
    e: 0.8,
    th: 1,
    sc: {d: 0, r: 1},
    ch: [S('f:Damselfishes'), S('f:Butterflyfishes'), S('f:Angelfishes'), S('f:Wrasses')].join(' ')
  },
  {
    id: 'f2',
    t: T(6),
    s: 'fish',
    rk: 'genus',
    g: S('g:Chromis'),
    a: S('g:Chromis'),
    ok: 1,
    m: 'quiz-duel|' + S('g:Chromis') + '|' + S('f:Wrasses'),
    ph: 'fi101'
  },
  {
    id: 'f3',
    t: T(7),
    s: 'fish',
    rk: 'species',
    g: S('s:s091'),
    a: S('sci:s091'),
    ok: 0,
    m: 'quiz|c',
    ph: 'fi102',
    ch: [S('s:s091'), S('sci:s091')].join(' '),
    of: [
      ['a', S('sci:s091'), 'sc'],
      ['d', S('s:s091'), 'fi102'],
      ['r', 'species:sci', 'names']
    ]
  },
  {
    id: 's1',
    t: T(8),
    s: 'seaslug',
    rk: 'family',
    g: S('f:Chromodorididae'),
    a: S('g:Goniobranchus'),
    ok: 0,
    m: 'quiz|c',
    ph: 'ss1',
    ch: [S('f:Chromodorididae'), S('g:Goniobranchus'), S('sci:s119434')].join(' ')
  },
  {
    id: 's2',
    t: T(9),
    s: 'seaslug',
    rk: 'species',
    g: S('s:x:goniobranchus-sp5'),
    a: S('sci:xgoniobranchussp5'),
    ok: 0,
    m: 'quiz|c',
    ph: 'ss2',
    ch: [S('sci:xgoniobranchussp5'), S('sci:s119434')].join(' ')
  }
];
// A player who plays the fish families well (16 answers, 14 right, the two misses naming one neighbour): trusted, so the
// statistics rate the photo and keep the pair and the family's offset.
const crowd = S =>
  Array.from({length: 16}, (_, i) => ({
    id: 'w' + i,
    t: T(20 + i),
    s: 'fish',
    rk: 'family',
    g: S('f:Damselfishes'),
    a: i % 8 === 7 ? S('f:Butterflyfishes') : S('f:Damselfishes'),
    ok: i % 8 === 7 ? 0 : 1,
    m: 'quiz|c',
    ph: 'fi100',
    e: 0.8,
    th: 1,
    sc: {d: 0, r: 1},
    ch: [S('f:Damselfishes'), S('f:Butterflyfishes'), S('f:Angelfishes'), S('f:Wrasses')].join(' ')
  }));
// A player's saved copy: the progress of each subject with its mix-up and offer maps, the fish's cards and custom list.
const copyOf = S => ({
  'reefid-sync-coral-progress': JSON.stringify({
    [S('Acropora')]: {ok: 3, ko: 1, h: '1101', conf: {[S('Montipora')]: 2}},
    [S('Montipora')]: {ok: 1, ko: 2, off: {[S('Acropora')]: 3}},
    '~level': {ok: 4, ko: 2, th: 0.4}
  }),
  'reefid-sync-fish-progress': JSON.stringify({
    [S('f:Damselfishes')]: {ok: 2, ko: 0, conf: {[S('f:Butterflyfishes')]: 1}, off: {[S('f:Wrasses')]: 2}, fc: {[S('f:Angelfishes')]: 1}},
    [S('sci:s091')]: {ok: 1, ko: 1},
    '~level': {ok: 3, ko: 1, th: 0.1}
  }),
  'reefid-sync-fish-intro': JSON.stringify({[S('f:Damselfishes')]: [3, 1, 1000, 's', 3], [S('g:Chromis')]: [4, 0, 1100, 'c', 4]}),
  'reefid-sync-fish-custom': JSON.stringify({g: [S('f:Damselfishes'), S('f:Wrasses')], t: 5}),
  'reefid-sync-seaslug-progress': JSON.stringify({[S('f:Chromodorididae')]: {ok: 1, ko: 0}}),
  'reefid-sync-board': '1'
});
const treeOf = S => ({
  f: [
    [S('f:Damselfishes'), 3, 1],
    [S('f:Wrasses'), 2, 2]
  ],
  s: [
    [3, S('g:Chromis'), '', [S('s:s091')], 1],
    [2, S('g:Chromis'), S('f:Damselfishes'), null, 2]
  ]
});
const summaryOf = S => ({
  learned: 1,
  seen: 2,
  total: 45,
  review: [S('Acropora'), S('Montipora')],
  genera: {[S('Acropora')]: 'ok', [S('Montipora')]: 'weak'},
  boards: {fish: treeOf(S), seaslug: [S('f:Chromodorididae'), S('g:Goniobranchus')]}
});

test('answers: each spelling is logged as the same rows, in the form the sheet keeps', () => {
  const run = form => {
    const s = loadCodeGs({fetch: fetchOf(FILES)});
    assert.strictEqual(
      s.post({name: 'Ana', pin: '1234', data: copyOf(speller(form)), summary: {}, answers: answers(speller(form))}).log,
      true
    );
    return s;
  };
  const [old, neu, mixed] = FORMS.map(run);
  sameState(neu, old, 'new');
  sameState(mixed, old, 'mixed');
  const A = old.sheets.Answers,
    H = n => colOf(old, 'Answers', n);
  assert.strictEqual(A.rows.length, 10);
  // the scheme's spelling is what the log holds, whichever the app sent (the corals' too, from step 6c:
  // tests/idswitchsheet.test.js)
  const row = id => A.rows.find(r => r[H('Id')] === id),
    get = (id, n) => row(id)[H(n)];
  assert.strictEqual(get('c1', 'Choices'), 'coral:genus:Acropora coral:genus:Montipora coral:genus:Porites coral:genus:Pocillopora');
  assert.strictEqual(
    get('c1', 'Offered'),
    JSON.stringify([
      ['t', 'coral:genus:Acropora', 'acropora-wide-1'],
      ['c', 'coral:genus:Acropora', 's'],
      ['c', 'coral:genus:Montipora', 's'],
      ['r', 'genus', 'names']
    ])
  );
  assert.strictEqual(get('c2', 'Mode'), 'quiz-duel|coral:genus:Acropora|coral:genus:Montipora');
  assert.strictEqual(get('c3', 'Mode'), 'quiz|t', 'a mode’s word is no unit');
  assert.strictEqual(get('c4', 'Answered'), '');
  // the fish and the sea slugs are kept in the scheme's spelling (their switches: tests/idswitchsheet.test.js)
  assert.deepStrictEqual([get('f1', 'Genus shown'), get('f1', 'Answered')], ['fish:family:Damselfishes', 'fish:family:Butterflyfishes']);
  assert.strictEqual(get('f2', 'Mode'), 'quiz-duel|fish:genus:Chromis|fish:family:Wrasses');
  assert.deepStrictEqual(
    [get('f3', 'Genus shown'), get('f3', 'Answered'), get('f3', 'Choices')],
    ['fish:species:s091', 'fish:sciname:s091', 'fish:species:s091 fish:sciname:s091']
  );
  assert.strictEqual(
    get('f3', 'Offered'),
    JSON.stringify([
      ['a', 'fish:sciname:s091', 'sc'],
      ['d', 'fish:species:s091', 'fi102'],
      ['r', 'species:sci', 'names']
    ])
  );
  assert.deepStrictEqual(
    [get('s1', 'Genus shown'), get('s2', 'Genus shown'), get('s2', 'Answered')],
    ['seaslug:family:Chromodorididae', 'seaslug:species:xgoniobranchussp5', 'seaslug:sciname:xgoniobranchussp5']
  );
  assert.strictEqual(get('s1', 'Choices'), 'seaslug:family:Chromodorididae seaslug:genus:Goniobranchus seaslug:sciname:s119434');
  assert.ok(!/[ |"]Acropora[ |"]/.test(JSON.stringify(A.rows.map(r => r.slice(2, 12)))), 'no bare name is stored for the corals');
});

test('a save: the saved copy, the summary and the leaderboard units are stored as the same, whichever the spelling', () => {
  const run = form => {
    const s = loadCodeGs({fetch: fetchOf(FILES)});
    const r = s.post({name: 'Ana', pin: '1234', data: copyOf(speller(form)), summary: summaryOf(speller(form)), answers: []});
    assert.strictEqual(r.ok, true);
    return s;
  };
  const [old, neu, mixed] = FORMS.map(run);
  sameState(neu, old, 'new');
  sameState(mixed, old, 'mixed');
  // (an app that names the subjects it holds in the scheme is answered in the form kept)
  const saved = old.get({name: 'Ana', pin: '1234', idform: 'fish,seaslug'}).data;
  assert.deepStrictEqual(Object.keys(JSON.parse(saved['reefid-sync-coral-progress'])), ['Acropora', 'Montipora', '~level']);
  // (the fish are kept in the scheme: step 6b)
  assert.deepStrictEqual(Object.keys(JSON.parse(saved['reefid-sync-fish-progress'])), [
    'fish:family:Damselfishes',
    'fish:sciname:s091',
    '~level'
  ]);
  assert.deepStrictEqual(JSON.parse(saved['reefid-sync-fish-progress'])['fish:family:Damselfishes'].conf, {
    'fish:family:Butterflyfishes': 1
  });
  assert.deepStrictEqual(JSON.parse(saved['reefid-sync-fish-custom']).g, ['fish:family:Damselfishes', 'fish:family:Wrasses']);
  const bg = old.sheets['By genus'];
  assert.deepStrictEqual(bg.rows[0].slice(0, 2), ['Name', 'Learned']);
  assert.ok(
    bg.rows[1].some(v => v === 'OK' || v === 'ok' || (typeof v === 'string' && v.length > 0 && v !== 'Ana')),
    'the genera of the summary filled'
  );
  assert.strictEqual(
    old.sheets.RAs.rows[1][5],
    'coral:genus:Acropora, coral:genus:Montipora',
    'the review list, in the form kept (the corals’, from step 6c)'
  );
  assert.deepStrictEqual(JSON.parse(old.props.BOARD_UNITS_seaslug), ['seaslug:family:Chromodorididae', 'seaslug:genus:Goniobranchus']);
  assert.strictEqual(old.ctx.boardUnits_({id: 'fish'}).f[0][0], 'fish:family:Damselfishes');
  // a copy that holds a unit under both forms keeps the record with more answers, and adds its count maps
  const both = loadCodeGs();
  both.post({
    name: 'Bea',
    pin: '1234',
    data: {
      'reefid-sync-fish-progress': JSON.stringify({
        'f:Wrasses': {ok: 1, ko: 0, conf: {'f:Damselfishes': 1}},
        'fish:family:Wrasses': {ok: 5, ko: 1, conf: {'fish:family:Damselfishes': 2, 'f:Damselfishes': 1}}
      })
    },
    summary: {}
  });
  assert.deepStrictEqual(JSON.parse(both.get({name: 'Bea', pin: '1234', idform: 'fish'}).data['reefid-sync-fish-progress']), {
    'fish:family:Wrasses': {ok: 5, ko: 1, conf: {'fish:family:Damselfishes': 3}}
  });
});

test('a light save in the new form: the delta applies to the copy as the app holds it, and the sheet keeps the old form', () => {
  // six records, one of them changed: the delta is a patch of that record (dataDelta) when it is shorter than the text
  const FAM = ['f:Damselfishes', 'f:Wrasses', 'f:Angelfishes', 'f:Butterflyfishes', 'g:Chromis', 'sci:s091'];
  const X = S => ({
    'reefid-sync-fish-progress': JSON.stringify(Object.fromEntries(FAM.map(id => [S(id), {ok: 3, ko: 1, h: '1101'}]))),
    'reefid-sync-board': '1'
  });
  const X2 = S => ({
    ...X(S),
    'reefid-sync-fish-progress': JSON.stringify({
      ...JSON.parse(X(S)['reefid-sync-fish-progress']),
      [S('f:Damselfishes')]: {ok: 4, ko: 1, h: '11011'}
    })
  });
  assert.deepStrictEqual(Object.keys(C.dataDelta(X(speller('new')), X2(speller('new')))['reefid-sync-fish-progress']), ['p']);
  const light = (s, S, form, extra) =>
    s.post({lt: {light: 1, name: 'Ana', pin: '1234', summary: {}, answers: [], ...(form ? {idform: form} : {}), ...extra}});
  const run = form => {
    const S = speller(form),
      ask = form === 'new' ? ['fish'] : undefined,
      s = loadCodeGs();
    const r1 = light(s, S, ask, {data: X(S)});
    assert.deepStrictEqual([r1.ok, r1.rev, r1.sum], [true, 1, C.dataSum(X(S))], form + ' (its checksum is of the copy it holds)');
    const r2 = light(s, S, ask, {dz: C.dataDelta(X(S), X2(S)), sum: C.dataSum(X2(S)), at: 1});
    assert.deepStrictEqual([r2.ok, r2.rev, r2.sum], [true, 2, C.dataSum(X2(S))], form);
    return {s, r2};
  };
  const old = run('old'),
    neu = run('new');
  sameState(neu.s, old.s, 'new');
  assert.deepStrictEqual(Object.keys(JSON.parse(neu.s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-fish-progress'])), FAM);
  // an app that names no subject holds the old form: a delta of the new one does not fit its copy, and is refused as any that does not
  const S = speller('new'),
    s = loadCodeGs();
  light(s, S, ['fish'], {data: X(S)});
  const r = light(s, S, undefined, {dz: C.dataDelta(X(S), X2(S)), sum: C.dataSum(X2(S)), at: 1});
  assert.deepStrictEqual([r.ok, r.error], [false, 'delta']);
});

// The Reports tab keeps a report's units as sent, in the scheme, and never respells one (REE-256 S2): a cell in the old
// spelling is written blank and set aside in Events. The report contract's one home (tests/idgate.test.js holds the gate's
// refusals).
test('reports: the units a report names are kept as sent in the scheme; one in the old spelling is set aside, never respelt', () => {
  const run = form => {
    const S = speller(form),
      s = loadCodeGs();
    s.post({name: 'Ana', pin: '1234', data: {}, summary: {}});
    const rep = (id, extra) => ({id, t: '2026-11-01T00:00:00Z', why: 'wrong', note: 'n', ph: 'fi100', ...extra});
    const B = [
      rep('p1', {g: S('Acropora'), a: S('Montipora'), fix: 'Porites', m: 'quiz'}),
      rep('p2', {
        g: S('f:Damselfishes'),
        a: S('f:Wrasses'),
        fix: 'Chromis',
        m: 'quiz-duel|' + S('f:Damselfishes') + '|' + S('f:Wrasses')
      }),
      rep('p3', {g: S('g:Chromis'), a: S('s:s091'), fix: 'a free note', m: 'quiz'}),
      // a species' sheet, as today's app sends it: the species' Key alone (learn.js sheetRep), until REE-256 A2
      rep('p4', {why: 'info', g: 's091', fix: '', m: 'sheet'})
    ];
    const r = s.post({rname: 'Ana', rpin: '1234', reports: B});
    assert.strictEqual(r.rep, true, form + ': the batch is confirmed');
    const R = s.sheets.Reports,
      H = n => R.rows[0].indexOf(n),
      aside = () => (s.sheets.Events ? s.sheets.Events.rows.slice(1) : []).filter(x => x[2] === 'aside').map(x => [x[9], x[3]]),
      out = {
        rows: R.rows.slice(1).map(x => [x[H('Expected')], x[H('Answered')], x[H('Suggested genus')], x[H('Mode')]]),
        aside: aside(),
        r
      };
    // The same batch again (a lost reply): nothing written twice, nothing set aside twice.
    assert.strictEqual(s.post({rname: 'Ana', rpin: '1234', reports: B}).rep, true);
    assert.strictEqual(R.rows.length - 1, 4, form + ': sent again, written once');
    assert.deepStrictEqual(aside(), out.aside, form + ': sent again, set aside once');
    return out;
  };
  const [old, neu, mixed] = FORMS.map(run);
  assert.deepStrictEqual(neu.rows, [
    ['coral:genus:Acropora', 'coral:genus:Montipora', 'Porites', 'quiz'],
    ['fish:family:Damselfishes', 'fish:family:Wrasses', 'Chromis', 'quiz-duel|fish:family:Damselfishes|fish:family:Wrasses'],
    ['fish:genus:Chromis', 'fish:species:s091', 'a free note', 'quiz'],
    ['s091', '', '', 'sheet']
  ]);
  assert.deepStrictEqual(neu.aside, []);
  assert.deepStrictEqual(old.rows, [
    ['', '', 'Porites', 'quiz'],
    ['', '', 'Chromis', ''],
    ['', '', 'a free note', 'quiz'],
    ['s091', '', '', 'sheet']
  ]);
  assert.deepStrictEqual(
    old.aside,
    [
      ['p1', 'report Expected: Acropora'],
      ['p1', 'report Answered: Montipora'],
      ['p2', 'report Expected: f:Damselfishes'],
      ['p2', 'report Answered: f:Wrasses'],
      ['p2', 'report Mode: quiz-duel|f:Damselfishes|f:Wrasses'],
      ['p3', 'report Expected: g:Chromis'],
      ['p3', 'report Answered: s:s091']
    ],
    'every old cell set aside, by its report, none lost'
  );
  assert.deepStrictEqual(old.r.aside, 7);
  mixed.rows.flat().forEach(c => assert.ok(!c || !/^[fgs]:|^sci:/.test(c), c + ': no old spelling written'));
});

test('answers of a device not signed in: the same rows and the same reply, whichever the spelling', () => {
  const run = form => {
    const S = speller(form),
      s = loadCodeGs({fetch: fetchOf(FILES)});
    const r = s.post({anon: 'devanon101', anonAnswers: answers(S), rv: 0, rvs: {fish: 0}, av: '190'});
    return {s, r};
  };
  const [old, neu, mixed] = FORMS.map(run);
  sameState(neu.s, old.s, 'new');
  sameState(mixed.s, old.s, 'mixed');
  assert.deepStrictEqual(neu.r, old.r, 'an app that names no subject: the reply it always had');
  assert.deepStrictEqual(mixed.r, old.r);
  assert.ok(old.r.replay && old.r.replays.fish, 'both replays made');
  assert.ok(Object.keys(old.r.replays.fish.rec).every(k => !/^fish:/.test(k)));
});

test('the live game: a question’s choice ids are kept in the scheme as sent; one in the old form is the gate’s (update)', () => {
  const s = loadCodeGs(),
    q = S => ({
      ph: [{f: 'fi100', u: 'img/fi100-m.webp', v: 'wide'}],
      ch: [
        [S('f:Damselfishes'), 'A'],
        [S('f:Butterflyfishes'), 'B'],
        [S('f:Angelfishes'), 'C'],
        [S('f:Wrasses'), 'D']
      ],
      k: 1
    }),
    lvQ = o => copy(vm.runInContext('lvQ_(' + JSON.stringify(o) + ')', s.ctx)),
    lvOld = o => copy(vm.runInContext('lvOld_(' + JSON.stringify(o) + ')', s.ctx));
  const base = lvQ(q(speller('new')));
  assert.deepStrictEqual(
    base.ch.map(c => c[0]),
    ['fish:family:Damselfishes', 'fish:family:Butterflyfishes', 'fish:family:Angelfishes', 'fish:family:Wrasses']
  );
  assert.deepStrictEqual(
    base.ch.map(c => c[1]),
    ['A', 'B', 'C', 'D'],
    'the labels are untouched'
  );
  assert.strictEqual(lvOld(q(speller('new'))), false);
  // The old form, whole or in part: never respelt; the trainer's action is refused with update (lvAct_).
  ['old', 'mixed'].forEach(f => {
    assert.strictEqual(lvOld(q(speller(f))), true, f);
    assert.strictEqual(lvQ(q(speller(f))), null, f);
  });
  const view = {
    ok: true,
    ph: 'rev',
    s: 'fish',
    q: {ph: base.ph, ch: base.ch},
    past: [{qi: 0, t: base.ch[0][0], c: base.ch[3][0], ch: base.ch.map(c => c[0]), fs: ['fi100']}],
    hist: [{qi: 0, t: 'A', ids: base.ch.map(c => c[0]), fs: ['fi100']}]
  };
  const as = form => copy(vm.runInContext('liveAs_(' + JSON.stringify(view) + ', ' + JSON.stringify(form) + ')', s.ctx));
  assert.deepStrictEqual(as([]), view, 'no subject named: the reply as it is');
  assert.deepStrictEqual(as(['fish']), view, 'the subject named: already in the scheme, as it is');
});

// ---- the replies ----

// One player's whole session on a fresh sheet: a save with the three subjects' answers (the replays asked), a light save of
// the same copy (its holds and checksum), a load (replays asked again, now read back), and the pooled statistics of two
// subjects. ask: the subjects the requests name (idform), or none.
function session(form, ask) {
  const S = speller(form),
    s = loadCodeGs({fetch: fetchOf(FILES)}),
    more = ask ? {idform: ask} : {},
    q = ask ? {idform: ask.join(',')} : {},
    out = {};
  out.save = s.post({
    name: 'Ana',
    pin: '1234',
    data: copyOf(S),
    summary: summaryOf(S),
    answers: answers(S),
    rv: 0,
    rvs: {fish: 0, seaslug: 0},
    ...more
  });
  // a second player who answers well, so the statistics rate photos, pairs and offsets (core.js trustOf)
  s.post({name: 'Bea', pin: '1234', data: {}, summary: {}, answers: crowd(S), ...more});
  out.light = s.post({
    lt: {light: 1, name: 'Ana', pin: '1234', data: copyOf(S), summary: summaryOf(S), answers: [], at: out.save.rev, ...more}
  });
  out.load = s.get({name: 'Ana', pin: '1234', rv: '0', rv_fish: '0', rv_seaslug: '0', ...q});
  out.lightLoad = s.get({name: 'Ana', pin: '1234', light: '1', ...q});
  out.statsFish = s.get({stats: '1', s: 'fish', ...q});
  out.statsCoral = s.get({stats: '1', ...q});
  return {s, out};
}
// A reply without what changes from one run to the next (the account's generation, its time).
const plain = r => {
  const o = copy(r);
  delete o.acct;
  delete o.updated;
  return o;
};
const downs = r => {
  const o = plain(r);
  if (o.data) o.data = C.idCopy(o.data, C.idIn);
  if (o.replay) o.replay = C.idReplay(o.replay, C.idIn);
  if (o.replays) for (const k of Object.keys(o.replays)) o.replays[k] = C.idReplay(o.replays[k], C.idIn);
  if (o.photos) return C.idStats(o, C.idIn);
  return o;
};
const sumOf = T => C.dataSum({t: JSON.stringify({f: T.f, s: T.s})});

test('replies, an app that names no subject: byte for byte the reply it always had, whichever spelling it sent', () => {
  const old = session('old'),
    neu = session('new'),
    mixed = session('mixed');
  for (const k of Object.keys(old.out)) {
    assert.strictEqual(JSON.stringify(plain(neu.out[k])), JSON.stringify(plain(old.out[k])), k + ' (new)');
    assert.strictEqual(JSON.stringify(plain(mixed.out[k])), JSON.stringify(plain(old.out[k])), k + ' (mixed)');
  }
  sameState(neu.s, old.s, 'new');
  sameState(mixed.s, old.s, 'mixed');
  // what the replies hold is the old form, and is there at all
  const o = old.out;
  assert.deepStrictEqual(Object.keys(JSON.parse(o.load.data['reefid-sync-fish-progress'])), ['f:Damselfishes', 'sci:s091', '~level']);
  assert.ok(o.save.replay && o.save.replays.fish && o.save.replays.seaslug, 'the three replays');
  assert.ok(Object.keys(o.save.replay.rec).includes('Acropora') && Object.keys(o.save.replays.fish.rec).includes('f:Damselfishes'));
  assert.ok(o.lightLoad.holds && o.light.holds && typeof o.save.hold === 'number');
  assert.strictEqual(o.light.sum, C.dataSum(copyOf(speller('old'))));
  assert.ok(
    Object.keys(o.statsFish.photos).length > 0 && Object.keys(o.statsFish.conf).length > 0 && Object.keys(o.statsFish.gd).length > 0,
    'statistics to compare'
  );
  // (the sea slugs have a score too: their checksum, '' while no app sent them a tree)
  assert.deepStrictEqual(o.save.bt, {fish: sumOf(treeOf(speller('old'))), seaslug: ''});
  assert.ok(!/(coral|fish|seaslug):(family|genus|species|sciname):/.test(JSON.stringify(o)), 'no id of the new form in any reply');
});

test('replies, an app that names the subjects: the new form, and idDown of it is the old reply', () => {
  const ask = ['coral', 'fish', 'seaslug'],
    old = session('old'),
    neu = session('new', ask),
    mixed = session('mixed', ask);
  sameState(neu.s, old.s, 'new');
  sameState(mixed.s, old.s, 'mixed');
  for (const k of ['save', 'load', 'lightLoad', 'light', 'statsFish', 'statsCoral']) {
    for (const x of [neu, mixed]) {
      const got = x.out[k],
        want = plain(old.out[k]);
      // the checksums are of what each holds: the copy and the tree in the form of the asker
      delete want.sum;
      delete want.bt;
      assert.strictEqual(
        JSON.stringify(downs(got)).replace(/,?"(sum|bt)":("[^"]*"|\{[^}]*\})/g, ''),
        JSON.stringify(want).replace(/,?"(sum|bt)":("[^"]*"|\{[^}]*\})/g, ''),
        k
      );
    }
  }
  const n = neu.out;
  // each reply is in the new form where it carries units
  assert.deepStrictEqual(Object.keys(JSON.parse(n.load.data['reefid-sync-fish-progress'])), [
    'fish:family:Damselfishes',
    'fish:sciname:s091',
    '~level'
  ]);
  assert.deepStrictEqual(Object.keys(JSON.parse(n.load.data['reefid-sync-coral-progress'])), [
    'coral:genus:Acropora',
    'coral:genus:Montipora',
    '~level'
  ]);
  assert.ok(Object.keys(n.save.replay.rec).includes('coral:genus:Acropora'));
  assert.ok(Object.keys(n.save.replays.fish.rec).includes('fish:family:Damselfishes'));
  assert.ok(Object.keys(n.save.replays.seaslug.rec).every(k => k === '~level' || /^seaslug:/.test(k)));
  assert.ok(Object.keys(n.save.replays.fish.rec).every(k => k === '~level' || /^fish:/.test(k)));
  const inner = n.save.replays.fish.rec['fish:family:Damselfishes'];
  assert.ok(
    Object.keys({...inner.conf, ...inner.off}).length > 0 && Object.keys({...inner.conf, ...inner.off}).every(k => /^fish:/.test(k)),
    'the maps inside a record too'
  );
  assert.ok(
    Object.keys(n.statsFish.gd).every(k => /^fish:/.test(k)) &&
      Object.values(n.statsFish.photos).every(p => p[4] === undefined || /^fish:/.test(p[4]))
  );
  for (const k of Object.keys(n.statsFish.conf)) {
    const [a, b] = k.split('|');
    assert.ok(/^fish:/.test(a) && /^fish:/.test(b) && a < b, 'a pair, its smaller unit first: ' + k);
  }
  // the checksums: the copy and the leaderboard tree as the app holds them
  assert.strictEqual(n.light.sum, C.dataSum(copyOf(speller('new'))));
  assert.deepStrictEqual(n.save.bt, {fish: sumOf(treeOf(speller('new'))), seaslug: ''});
  assert.notStrictEqual(n.save.bt.fish, old.out.save.bt.fish);
  // the hold carries no unit
  assert.deepStrictEqual([n.save.hold, n.save.holdIds, n.light.holds], [old.out.save.hold, old.out.save.holdIds, old.out.light.holds]);
  // a subject not named keeps the old form
  const some = session('new', ['fish']);
  assert.deepStrictEqual(Object.keys(JSON.parse(some.out.load.data['reefid-sync-coral-progress'])), ['Acropora', 'Montipora', '~level']);
  assert.deepStrictEqual(Object.keys(JSON.parse(some.out.load.data['reefid-sync-fish-progress'])), [
    'fish:family:Damselfishes',
    'fish:sciname:s091',
    '~level'
  ]);
  assert.ok(
    Object.keys(some.out.save.replay.rec).includes('Acropora') &&
      Object.keys(some.out.save.replays.fish.rec).includes('fish:family:Damselfishes')
  );
  assert.ok(Object.keys(some.out.statsCoral.gd).every(k => !/^coral:/.test(k)));
  // the answers of a device not signed in: the same
  const anon = loadCodeGs({fetch: fetchOf(FILES)}).post({
    anon: 'devanon102',
    anonAnswers: answers(speller('new')),
    rv: 0,
    rvs: {fish: 0},
    idform: ask,
    av: '190'
  });
  assert.ok(
    Object.keys(anon.replays.fish.rec).includes('fish:family:Damselfishes') && Object.keys(anon.replay.rec).includes('coral:genus:Acropora')
  );
  assert.deepStrictEqual(
    downs(anon),
    plain(
      loadCodeGs({fetch: fetchOf(FILES)}).post({anon: 'devanon102', anonAnswers: answers(speller('old')), rv: 0, rvs: {fish: 0}, av: '190'})
    )
  );
});

test('the leaderboard tree the sheet makes for the fish: past the old stored size cap in the scheme, it is stored and its checksum is the app’s', () => {
  // The fish's whole tree is 33,553 characters in the ids in use before the scheme and 53,368 in the scheme's, over the
  // 50,000 the sheet accepted until the fish were kept in the scheme (BOARD_TREE_MAX_ is 100,000 since step 6b): it is
  // checked in the form kept (the scheme's), and the checksum an app compares is of its own text.
  const S = C.subjectOf('fish'),
    old = S.replayed.tree(C.contentApply(S, J('fish.json'), {content: {}})),
    neu = C.idBoard(old, id => C.idUp(id, 'fish')),
    size = T => JSON.stringify({f: T.f, s: T.s}).length;
  assert.ok(size(old) < 50000 && size(neu) > 50000 && size(neu) < 100000, size(old) + ' and ' + size(neu) + ' characters');
  const run = (T, ask) => {
    const s = loadCodeGs(),
      save = () =>
        s.post({name: 'Ana', pin: '1234', data: {}, summary: {board: 1, boards: {fish: T}}, answers: [], ...(ask ? {idform: ask} : {})});
    const r = save();
    return {s, r, again: save()};
  };
  const o = run(old),
    n = run(neu, ['fish']);
  assert.strictEqual(o.r.bt.fish, sumOf(old));
  assert.strictEqual(n.r.bt.fish, sumOf(neu), 'the checksum of the tree as the app sent it');
  assert.strictEqual(n.again.bt.fish, n.r.bt.fish);
  sameState(n.s, o.s, 'the tree is kept in the form kept');
  assert.deepStrictEqual(copy(n.s.ctx.boardUnits_({id: 'fish'})), copy(neu), 'the scheme’s, from either app');
  assert.strictEqual(o.r.bt.fish, sumOf(old), 'an app that names no subject is told the checksum of its own spelling');
  // an app that names no subject and sends the new form is told the checksum of what the sheet holds, as before
  assert.strictEqual(run(neu).r.bt.fish, sumOf(old));
});

test('an old app and a new app on one account: each is answered in its own form, from one stored copy', () => {
  const s = loadCodeGs({fetch: fetchOf(FILES)});
  const O = speller('old'),
    N = speller('new');
  s.post({name: 'Ana', pin: '1234', data: copyOf(O), summary: {}, answers: answers(O).slice(0, 5)});
  const forOld = s.get({name: 'Ana', pin: '1234', rv_fish: '0'}),
    forNew = s.get({name: 'Ana', pin: '1234', rv_fish: '0', idform: 'fish'});
  assert.ok(Object.keys(forOld.replays.fish.rec).every(k => !/^fish:/.test(k)));
  assert.ok(Object.keys(forNew.replays.fish.rec).every(k => k === '~level' || /^fish:/.test(k)));
  // the new app saves its copy, with the answers it played since: the old one then reads them in its form
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {...copyOf(N), 'reefid-sync-fish-progress': JSON.stringify({[N('f:Damselfishes')]: {ok: 9, ko: 0}})},
    summary: {},
    answers: answers(N).slice(5),
    idform: ['fish'],
    at: forNew.rev
  });
  const later = s.get({name: 'Ana', pin: '1234'});
  assert.deepStrictEqual(Object.keys(JSON.parse(later.data['reefid-sync-fish-progress'])), ['f:Damselfishes']);
  assert.strictEqual(s.sheets.Answers.rows.length, 10, 'every answer of both apps logged once');
  const back = s.get({name: 'Ana', pin: '1234', idform: 'fish'});
  assert.deepStrictEqual(Object.keys(JSON.parse(back.data['reefid-sync-fish-progress'])), ['fish:family:Damselfishes']);
  assert.strictEqual(back.rev, later.rev);
});

// ---- the content files ----

// A content file spelt in the new form: every id in it, by f (a tree subject's ids are told by their prefixes).
const spelt = (file, subject) => C.idsRead(J(file), id => (typeof id === 'string' ? C.idUp(id, subject) : id));
function sheetReads(files) {
  const hits = [],
    s = loadCodeGs({fetch: fetchOf(files, hits)}),
    run = x => copy(vm.runInContext(x, s.ctx));
  return {
    s,
    gen: run('dataJson_()'),
    fish: run("subjRpl_('fish')"),
    seaslug: run("subjGen_('seaslug')"),
    pools: run('pools_()'),
    cur: run("subjCur_('fish')")
  };
}

// The fish's game files keyed by family (as the plan's last step writes them) instead of by the entry ids t01…: each photo
// under the family its species' entry gives (core.js renamedId).
const byFamily = file => {
  const F = J(file),
    S = C.subjectOf('fish'),
    photos = {};
  Object.entries(F.photos).forEach(([k, L]) =>
    L.forEach(p => (photos[C.renamedId(S, k, p.t)] = photos[C.renamedId(S, k, p.t)] || []).push(p))
  );
  return {...F, photos};
};
// Every string of a file (and every key) by f: the coral file names its genera bare, with no colon for idsRead to stop at.
const mapAll = (v, f) =>
  typeof v === 'string'
    ? f(v)
    : Array.isArray(v)
      ? v.map(x => mapAll(x, f))
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [f(k), mapAll(x, f)]))
        : v;
const upAs = subject => id => (typeof id === 'string' && /^(f|g|s|sci):/.test(id) ? C.idUp(id, subject) : id);

test('the content files, read in either form, give the sheet the same units, pools and structure', () => {
  const fishNew = JSON.stringify(C.idsRead(J('fish.json'), upAs('fish'))),
    seaNew = JSON.stringify(C.idsRead(J('seaslug.json'), upAs('seaslug'))),
    seaGameNew = JSON.stringify(C.idsRead(J('seaslug-game.json'), upAs('seaslug'))),
    curNew = JSON.stringify(C.idsRead(J('curation.json'), upAs('fish'))),
    names = new Set([...Object.keys(J('data.json').gen), ...Object.keys(J('data.json').x.gen)]),
    dataNew = JSON.stringify(mapAll(J('data.json'), id => (names.has(id) ? C.idUp(id, 'coral') : id))),
    famOld = {
      'fish-game.json': JSON.stringify(byFamily('fish-game.json')),
      'fish-photos.json': JSON.stringify(byFamily('fish-photos.json'))
    },
    famNew = Object.fromEntries(Object.entries(famOld).map(([f, t]) => [f, JSON.stringify(C.idsRead(JSON.parse(t), upAs('fish')))]));
  assert.ok(
    /"fish:family:Damselfishes"/.test(fishNew) && /"seaslug:family:Chromodorididae"/.test(seaNew) && /"seaslug:family:/.test(seaGameNew),
    'new form'
  );
  assert.ok(/"coral:genus:Acropora"/.test(dataNew) && /"fish:family:/.test(famNew['fish-game.json']) && /fish:/.test(curNew), 'new form');
  const old = sheetReads(FILES),
    neu = sheetReads({
      'data.json': dataNew,
      'fish.json': fishNew,
      'curation.json': curNew,
      'seaslug.json': seaNew,
      'seaslug-game.json': seaGameNew,
      ...famNew
    }),
    mixed = sheetReads({...FILES, 'fish.json': fishNew, 'seaslug-game.json': seaGameNew, 'fish-game.json': famOld['fish-game.json']}),
    fam = sheetReads({...FILES, ...famOld});
  assert.ok(
    Object.keys(old.fish.gen).length > 50 && Object.keys(old.seaslug).length > 20 && Object.keys(old.gen.gen).length > 40,
    'units read'
  );
  assert.ok(Object.keys(old.pools.fish).length > 20 && Object.keys(old.pools.seaslug).length > 10 && old.pools.coral, 'pools read');
  for (const k of ['gen', 'fish', 'seaslug', 'cur']) {
    assert.deepStrictEqual(neu[k], old[k], k + ' (new)');
    assert.deepStrictEqual(mixed[k], old[k], k + ' (mixed)');
  }
  assert.deepStrictEqual(neu.pools.coral, old.pools.coral);
  assert.deepStrictEqual(neu.pools.seaslug, old.pools.seaslug, 'the sea slugs pools');
  assert.deepStrictEqual(neu.pools.fish, fam.pools.fish, 'the fish pools, keyed by family, in the new spelling as in the old');
  assert.deepStrictEqual(mixed.pools.fish, fam.pools.fish);
  // what the sheet makes of them: the same replays and the same statistics
  const made = files => {
    const s = loadCodeGs({fetch: fetchOf(files)}),
      r = s.post({
        name: 'Ana',
        pin: '1234',
        data: copyOf(speller('old')),
        summary: {},
        answers: answers(speller('old')),
        rv: 0,
        rvs: {fish: 0, seaslug: 0}
      });
    return {replay: r.replay, replays: r.replays, stats: s.get({stats: '1', s: 'fish'})};
  };
  assert.deepStrictEqual(
    made({
      'data.json': dataNew,
      'fish.json': fishNew,
      'curation.json': curNew,
      'seaslug.json': seaNew,
      'seaslug-game.json': seaGameNew,
      ...famNew
    }),
    made({...FILES, ...famOld})
  );
});

test('what the sheet reads today is read as it is: no content file changes when read', () => {
  for (const f of ['data.json', 'fish.json', 'seaslug.json', 'fish-game.json', 'fish-photos.json', 'seaslug-game.json', 'curation.json']) {
    const d = J(f);
    assert.strictEqual(C.idsRead(d), d, f + ' comes back as the very object');
  }
});

test('the converters hand back what they were given when no id moves, and never change their input', () => {
  const S = speller('old'),
    NS = speller('new');
  const entry = answers(S)[0],
    sum = summaryOf(S),
    data = copyOf(S),
    tree = treeOf(S),
    report = {g: 'Acropora', a: 'Montipora', fix: 'free text', m: 'quiz-duel|Acropora|Montipora'};
  assert.strictEqual(C.idEntry(entry, C.idIn), entry);
  assert.strictEqual(C.idSummary(sum, C.idIn), sum);
  assert.strictEqual(C.idCopy(data, C.idIn), data);
  assert.strictEqual(C.idBoard(tree, C.idIn), tree);
  assert.strictEqual(C.idReport(report, C.idIn), report);
  assert.strictEqual(C.idCopy(data, C.idAs, []), data, 'no subject named');
  const frozen = copy({e: answers(NS)[0], s: summaryOf(NS), d: copyOf(NS), t: treeOf(NS)}),
    before = JSON.stringify(frozen);
  C.idEntry(frozen.e, C.idIn);
  C.idSummary(frozen.s, C.idIn);
  C.idCopy(frozen.d, C.idIn);
  C.idBoard(frozen.t, C.idIn);
  assert.strictEqual(JSON.stringify(frozen), before, 'a copy is made, the original is left');
  assert.deepStrictEqual(C.idEntry(frozen.e, C.idIn), answers(S)[0]);
  assert.deepStrictEqual(C.idSummary(frozen.s, C.idIn), sum);
  assert.deepStrictEqual(C.idBoard(frozen.t, C.idIn), tree);
  // a key named like an object's own member is data
  const p = JSON.parse('{"__proto__": {"ok": 1, "ko": 0}, "fish:family:Wrasses": {"ok": 2, "ko": 0}}');
  const q = C.idCopy({'reefid-sync-fish-progress': JSON.stringify(p)}, C.idIn);
  assert.deepStrictEqual(Object.keys(JSON.parse(q['reefid-sync-fish-progress'])), ['__proto__', 'f:Wrasses']);
  assert.strictEqual(Object.getPrototypeOf({...JSON.parse(q['reefid-sync-fish-progress'])}), Object.prototype);
});
