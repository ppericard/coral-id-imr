require('./slot.js').testGuard();
// The admin and the tools read a unit id in both forms (REE-256 step 5, docs/reviews/2026-11-23-one-id-scheme.md §3 row 5,
// §4 "their tests on mixed fixtures"): every answer-log row, saved copy, statistics reply, report and stored analyses report
// they take in, spelt in the ids in use before the scheme (old), in the scheme's (new) or in a mix, gives the same result;
// and data in the old form, which is all there is today, comes through as the very same object. The functions are idin.js's
// (one place, core.js idIn, names the form kept); the admin's own reads of them are in tests/live.test.js. Made-up players
// only, nothing leaves this process (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  vm = require('vm');
const C = require('../core.js');
const IN = require('../idin.js');
const A = require('../analysis.js');
const AE = require('../tools/abilityeval.js');
const CS = require('../tools/calibset.js');
const {UNITS, NEW, SUBJ, speller, FORMS, ALL, DATA, spellRows, copy, text} = require('./idinfix.js');

test('the table of spellings is the scheme’s, and idIn is the form kept (the ids in use before the scheme)', () => {
  for (const [old, neu] of Object.entries(NEW)) {
    assert.strictEqual(C.idUp(old, SUBJ[old]), neu, old);
    assert.strictEqual(C.idIn(neu), old, neu);
    assert.strictEqual(C.idIn(old), old);
  }
});

test('idRowsIn: a row in the old form, the new form or a mix comes out as the old one, whichever the layout', () => {
  for (const layout of ['ans', 'tab']) {
    const old = ALL(speller('old'), layout);
    for (const form of FORMS) {
      const rows = ALL(speller(form), layout),
        before = copy(rows),
        out = IN.idRowsIn(rows);
      assert.deepStrictEqual(out, old, `${layout} ${form}`);
      assert.deepStrictEqual(rows, before, 'what it was given is not changed');
      assert.deepStrictEqual(IN.idRowsIn(out), old, 'idempotent');
      assert.deepStrictEqual(IN.idRowsIn(rows, C.idUp), ALL(speller('new'), layout), `${layout} ${form} into the scheme`);
    }
  }
});

test('idRowIn reads a blank subject, a short row and the units in the tab’s Offered cell', () => {
  const r = ALL(speller('old'), 'tab').find(r => r[C.LOG_SUBJ] === 'seaslug');
  r[28] = JSON.stringify([
    ['c', 'g:Goniobranchus', 0.5],
    ['r', 'g:Goniobranchus']
  ]);
  const mapped = IN.idRowIn(r, C.idUp);
  assert.deepStrictEqual(JSON.parse(mapped[28]), [
    ['c', 'seaslug:genus:Goniobranchus', 0.5],
    ['r', 'g:Goniobranchus']
  ]);
  assert.strictEqual(IN.idRowIn(mapped, C.idUp), mapped);
  const short = Array(18).fill(null);
  short[1] = 1e12;
  short[5] = 'quiz-duel|Acropora|Porites';
  const out = IN.idRowIn(short, C.idUp);
  assert.strictEqual(out[5], 'quiz-duel|coral:genus:Acropora|coral:genus:Porites');
  assert.deepStrictEqual(out.slice(2, 5), short.slice(2, 5));
});

test('idRowsIn: today’s rows (the old form) come back as the very same objects; what is not a unit never moves', () => {
  for (const layout of ['ans', 'tab']) {
    const old = ALL(speller('old'), layout);
    assert.strictEqual(IN.idRowsIn(old), old, 'the list itself');
    old.forEach(r => assert.strictEqual(IN.idRowIn(r), r));
    // the one row that moves is a copy, the others in the list keep their identity
    const mix = old.slice();
    mix[3] = ALL(speller('new'), layout)[3];
    const out = IN.idRowsIn(mix);
    assert.notStrictEqual(out, mix);
    out.forEach((r, i) => i === 3 || assert.strictEqual(r, mix[i]));
    assert.deepStrictEqual(out[3], old[3]);
  }
  // a time, a name, the photos, a typed text, the subject, the player id: untouched whatever they hold
  const r = [
    'a:b:c',
    1e12,
    'coral:genus:Acropora',
    'Acropora',
    1,
    'quiz',
    'coral:genus:Acropora',
    0.5,
    1,
    0,
    '',
    0,
    3,
    0,
    480,
    'coral:genus:Acropora',
    null,
    'coral'
  ];
  const o = IN.idRowIn(r);
  assert.deepStrictEqual([o[0], o[6], o[15], o[17]], [r[0], r[6], r[15], r[17]]);
  assert.deepStrictEqual([o[2], o[3]], ['Acropora', 'Acropora']);
  for (const x of [null, undefined, 5, 'x', {}]) assert.strictEqual(IN.idRowIn(x), x);
  assert.deepStrictEqual(IN.idRowsIn(null), null);
});

test('idRowsIn: ids that are not the scheme’s stay as they are (an unknown subject or rank, an id with a hyphen, a half-spelt one)', () => {
  const row = u => [`p1`, 1e12, u, u, 0, 'quiz-duel|' + u + '|' + u, '', 0.5, 1, 0, u + ' ' + u];
  for (const x of ['unit:genus:Acropora', 'coral:order:Acropora', 'fish:family:A-b', 'coral:genus', 'Coral:genus:Acropora', 'x:y'])
    assert.strictEqual(IN.idRowIn(row(x)).join('|'), row(x).join('|'), x);
});

// ---- a reply of the sheet ----

test('idAnswersIn: the rows of a readAnswers or readLive reply and the genera of its players, in either form', () => {
  const reply = form => {
    const S = speller(form);
    return {
      ok: true,
      v: 250,
      rows: ALL(S, 'ans'),
      players: {p0: [3, 9, 66, {[S('Acropora')]: 0.4, [S('Porites')]: -0.1}], p1: [0, 0, 66, {}]},
      last: {p0: 5},
      roster: 0
    };
  };
  const old = reply('old');
  assert.strictEqual(IN.idAnswersIn(old), old, 'today’s reply is the very same object');
  assert.deepStrictEqual(IN.idAnswersIn(old, C.idUp), reply('new'));
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(IN.idAnswersIn(reply(form)), old, form);
  assert.deepStrictEqual(IN.idAnswersIn({ok: true, rows: []}), {ok: true, rows: []});
  for (const x of [null, undefined, 3, 'x', [1]]) assert.strictEqual(IN.idAnswersIn(x), x);
  assert.deepStrictEqual(IN.idAnswersIn({error: 'token'}), {error: 'token'});
});

test('the request selects the players’ units and statistics, each row and served model has its own subject', () => {
  const rows = ALL(speller('old'), 'ans');
  for (const [subject, units] of Object.entries(UNITS)) {
    const [a, b] = Object.keys(units),
      reply = (u, rows) => ({players: {p1: [0, 1, 2, {[u]: 0.3}]}, rows}),
      stats = (u, v) => ({photos: {p: [1, 2, 3, 4, u]}, gd: {[v]: [4, 2]}, conf: {[[u, v].sort().join('|')]: [1, 0]}}),
      models = u => ({[subject]: {b: [{id: 'unit', nodes: {[u]: {n: 1}}}]}});
    assert.deepStrictEqual(IN.idAnswersIn(reply(a, rows), C.idUp, subject), reply(units[a], ALL(speller('new'), 'ans')));
    assert.deepStrictEqual(IN.idStatsIn(stats(a, b), C.idUp, subject), stats(units[a], units[b]));
    assert.deepStrictEqual(IN.idStmIn(models(a), C.idUp), models(units[a]));
  }
});

test('idStatsIn: the pooled statistics (a photo’s unit, the offsets, the mix-up pairs), in either form', () => {
  const reply = form => {
    const S = speller(form),
      pair = (a, b) => [S(a), S(b)].join('|');
    return {
      ok: true,
      v: 250,
      photos: {'fish-s091-cand-1': [0.2, 3, 2, 4, S('f:Damselfishes')], 'fish-s091-cand-2': [0.1, 1, 1, 1]},
      gd: {[S('f:Damselfishes')]: [0.3, 9], [S('g:Chromis')]: [-0.2, 4]},
      conf: {[pair('f:Damselfishes', 'f:Wrasses')]: [4, 1]},
      mem: {a: 1}
    };
  };
  const old = reply('old'),
    sameOrder = x => ({...x, conf: Object.fromEntries(Object.entries(x.conf).map(([k, v]) => [k.split('|').sort().join('|'), v]))});
  assert.strictEqual(IN.idStatsIn(old), old);
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(sameOrder(IN.idStatsIn(reply(form))), sameOrder(old), form);
  for (const x of [null, undefined, {ok: false}]) assert.deepStrictEqual(IN.idStatsIn(x), x);
});

test('idReportRowsIn: the unit expected, answered and suggested of a report and its game’s mode, in either form', () => {
  const rep = form => {
    const S = speller(form);
    return [
      [
        'r1',
        1e12,
        'Ana',
        1,
        'wrong',
        S('f:Damselfishes'),
        S('f:Wrasses'),
        S('g:Chromis'),
        'free text f:Wrasses here',
        'quiz-duel|' + S('f:Damselfishes') + '|' + S('f:Wrasses'),
        'ph',
        'g-Chromis'
      ],
      ['r2', 1e12, 'Ben', 0, 'multi', S('Acropora'), '', 'try Acropora or Porites', '', 'quiz', '', ''],
      ['r3', 1e12, 'Ben', 0, 'bug', '', '', '', 'coral:genus:Acropora is a note', 'page', '', '']
    ];
  };
  const old = rep('old');
  assert.strictEqual(IN.idReportRowsIn(old), old);
  for (const form of ['new', 'mixed']) {
    const out = IN.idReportRowsIn(rep(form));
    // the notes and the free text stay as written (only a whole id moves)
    assert.deepStrictEqual(
      out.map(r => r.slice(0, 8).concat(r[9])),
      old.map(r => r.slice(0, 8).concat(r[9])),
      form
    );
    assert.strictEqual(out[0][8], old[0][8]);
    assert.strictEqual(out[2][8], 'coral:genus:Acropora is a note');
  }
  assert.strictEqual(IN.idReportRowsIn(null), null);
});

test('reports use the page, photos or registry, preserve free text and list rows with no identifiable subject', () => {
  const registry = JSON.parse(text('data/units.json')),
    row = (g, a, fix, photos, where) => ['r1', 1e12, 'P1', 1, 'wrong', g, a, fix, 'Acropora', 'quiz-duel|' + g + '|' + a, photos, where],
    rows = [
      row('g:Goniobranchus', 'f:Chromodorididae', 'TryAgain', '', '#seaslug/practice/quiz'),
      row('f:Damselfishes', 'f:Wrasses', 'g:Chromis', 'ph1 ph2', ''),
      row('Acropora', 'Porites', 'Maybe', '', 'home'),
      row('g:Unknown', '', 'Porites', '', ''),
      row('Acropora', '', 'Porites', '', 'coral/practice/quiz')
    ],
    before = copy(rows),
    unplaced = [],
    options = {registry, photoSubj: p => (p === 'ph2' ? 'fish' : ''), unplaced},
    out = IN.idReportRowsIn(rows, C.idUp, options);
  assert.deepStrictEqual(
    out[0],
    row('seaslug:genus:Goniobranchus', 'seaslug:family:Chromodorididae', 'TryAgain', '', '#seaslug/practice/quiz')
  );
  assert.deepStrictEqual(out[1], row('fish:family:Damselfishes', 'fish:family:Wrasses', 'fish:genus:Chromis', 'ph1 ph2', ''));
  assert.deepStrictEqual(out[2], row('coral:genus:Acropora', 'coral:genus:Porites', 'Maybe', '', 'home'));
  assert.strictEqual(out[3], rows[3]);
  assert.deepStrictEqual(unplaced, [3]);
  assert.strictEqual(out[4][7], 'coral:genus:Porites');
  assert.deepStrictEqual(rows, before);
  assert.strictEqual(IN.idReportRowsIn([rows[4]], C.idUp)[0][7], 'Porites', 'no registry to verify the suggestion');
});

test('idSavedIn: each subject’s progress (with its maps), cards and custom list in a player’s saved copy, in either form', () => {
  const copyOf = form => {
    const S = speller(form),
      d = {'reefid-sync-ach': '{}'};
    for (const sub of Object.keys(UNITS)) {
      const u = Object.keys(UNITS[sub]).map(S);
      d[C.subjKey(sub, 'progress')] = JSON.stringify({
        [u[0]]: {ok: 3, ko: 1, conf: {[u[1]]: 2}, off: {[u[1]]: 1, [u[0]]: 3}},
        [u[1]]: {ok: 1, ko: 0},
        '~level': {ok: 0, ko: 0, th: 0.4}
      });
      d[C.subjKey(sub, 'intro')] = JSON.stringify({[u[0]]: {seen: 1}, [u[2]]: {seen: 1}});
      d[C.subjKey(sub, 'custom')] = JSON.stringify({g: [u[0], u[1]], on: true});
    }
    return d;
  };
  const old = copyOf('old');
  assert.strictEqual(IN.idSavedIn(old), old, 'today’s copy is the very same object');
  assert.deepStrictEqual(IN.idSavedIn(old, C.idUp), copyOf('new'));
  for (const form of ['new', 'mixed']) assert.deepStrictEqual(IN.idSavedIn(copyOf(form)), old, form);
  // one unit under both forms (an old and a new app saved in turn): the record with more answers, the maps added
  const both = {[C.subjKey('fish', 'progress')]: JSON.stringify({'f:Wrasses': {ok: 1, ko: 0}, 'fish:family:Wrasses': {ok: 4, ko: 1}})};
  assert.deepStrictEqual(JSON.parse(IN.idSavedIn(both)[C.subjKey('fish', 'progress')]), {'f:Wrasses': {ok: 4, ko: 1}});
  assert.deepStrictEqual(IN.idSavedIn(null), null);
});

// ---- the evaluation tools ----

test('tools/abilityeval.js normalise: the same answers whichever form the log holds, in both layouts (and the other subjects left out)', () => {
  for (const layout of ['ans', 'tab']) {
    const old = AE.normalise(ALL(speller('old'), layout));
    assert.ok(old.length >= 4, 'the corals’ rows are read');
    assert.ok(
      old.every(r => !/^(f|g|s|sci):/.test(r.t)),
      'only the corals’'
    );
    for (const form of ['new', 'mixed']) assert.deepStrictEqual(AE.normalise(ALL(speller(form), layout)), old, `${layout} ${form}`);
  }
  const tab = ALL(speller('new'), 'tab');
  tab.unshift(['Name', 'Time']); // the export's header row
  assert.deepStrictEqual(AE.normalise(tab), AE.normalise(ALL(speller('old'), 'tab')));
});

// A log of made-up players the analyses fit (analysis.js demoLog, one fixed day), its units spelt by S: only the genera,
// in the unit columns (the shown, the answered, a duel's mode, the choices).
test('tools/analyses.js: the report stored is the same whichever form the log holds its units in', async () => {
  const {sheetRun} = require('../tools/analyses.js');
  const rows = A.demoLog(DATA, Date.UTC(2026, 10, 1), {days: 300, players: A.DEMO_PLAYERS.slice(0, 3).map(p => [p[0], p[1], 450, p[3]])});
  const run = async form => {
    const L = spellRows(rows, form);
    let stored = null;
    const io = {
      post: async b => {
        if (b.analysesGet) return b.head ? {ok: true, answers: L.length, stored: null} : {ok: true, answers: L.length, stored: null};
        if (b.readAnswers) return {ok: true, rows: L};
        if (b.analysesPut) return ((stored = b.report), {ok: true, stored: {}});
        return {ok: false, error: 'input'};
      },
      log: () => {}
    };
    assert.strictEqual(await sheetRun(io, 'tok', {B: 0}), 'stored', form);
    // without when it was made and how long each analysis took
    return JSON.stringify(JSON.parse(stored), (k, v) => (k === 'made' || k === 'ms' ? undefined : v));
  };
  const old = await run('old');
  assert.ok(JSON.parse(old).R[1000]);
  assert.ok(
    spellRows(rows, 'new').some(r => /^coral:genus:/.test(r[2])),
    'the new form is in the log it reads'
  );
  assert.strictEqual(await run('new'), old, 'every unit in the new form');
  assert.strictEqual(await run('mixed'), old, 'a mix');
  assert.strictEqual(await run('old'), old, 'the control: the same log twice');
});

test('tools/calibset.js: the set file is read as the same set whichever form its genera are written in', () => {
  const old = {
      v: 1,
      built: '2026-11-18',
      about: 'the coral set (tools/calibset.js; a: b)',
      rule: CS.RULE,
      coral: {Acropora: ['a-1'], Porites: ['p-1', 'p-2']}
    },
    neu = {...old, coral: {'coral:genus:Acropora': ['a-1'], 'coral:genus:Porites': ['p-1', 'p-2']}},
    mix = {...old, coral: {Acropora: ['a-1'], 'coral:genus:Porites': ['p-1', 'p-2']}};
  assert.strictEqual(CS.docIn(old), old, 'the file as it is today: the very same object');
  assert.deepStrictEqual(CS.docIn(neu), old);
  assert.deepStrictEqual(CS.docIn(mix), old);
  assert.strictEqual(CS.render(CS.docIn(neu)), CS.render(old), 'written back in the form kept');
});

test('admin.html loads idin.js after core.js and before admin.js; the file runs in a page that has only core.js', () => {
  const html = text('admin.html'),
    at = f => html.indexOf(`src="${f}.js?v=`);
  assert.ok(at('core') > 0 && at('core') < at('idin') && at('idin') < at('admin'), 'core.js, idin.js, admin.js in that order');
  const ctx = vm.createContext({});
  vm.runInContext(text('core.js'), ctx);
  vm.runInContext(text('idin.js'), ctx);
  for (const f of ['idRowIn', 'idRowsIn', 'idAnswersIn', 'idStatsIn', 'idReportRowsIn', 'idSavedIn', 'doorIn', 'doorOut'])
    assert.strictEqual(typeof ctx[f], 'function', f);
  assert.deepStrictEqual(
    copy(
      vm.runInContext(
        'idRowsIn([["p",1,"coral:genus:Acropora","coral:genus:Porites",0,"quiz","",0,0,0,"coral:genus:Acropora coral:genus:Porites"]])',
        ctx
      )
    ),
    [['p', 1, 'Acropora', 'Porites', 0, 'quiz', '', 0, 0, 0, 'Acropora Porites']]
  );
});

test('every unit id the repo’s own made-up log holds is read as it is (the old form comes through unchanged)', () => {
  const rows = A.demoLog(DATA, Date.UTC(2026, 10, 1), {days: 30, players: A.DEMO_PLAYERS.slice(0, 2).map(p => [p[0], p[1], 120, p[3]])});
  assert.ok(rows.length > 100);
  assert.strictEqual(IN.idRowsIn(rows), rows);
  assert.deepStrictEqual(IN.idRowsIn(spellRows(rows, 'new')), rows);
  assert.deepStrictEqual(IN.idRowsIn(spellRows(rows, 'mixed')), rows);
});
