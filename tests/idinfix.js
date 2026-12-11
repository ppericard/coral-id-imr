// Made-up fixtures for the tests of the unit ids read in both forms (tests/idin.test.js, tests/live.test.js): the units of
// the three subjects spelt in the ids in use before the scheme (old), in the scheme's (new) or in a mix, and the answer-log
// rows, replies and copies built from them. No real name, nothing leaves the process (rules D1, D2).
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const C = require('../core.js');
const IN = require('../idin.js');
const ROOT = path.join(__dirname, '..'),
  text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  copy = o => JSON.parse(JSON.stringify(o));

// Each unit used below: its id in use before the scheme and the scheme's (idUp is checked against this table).
const UNITS = {
  coral: {
    Acropora: 'coral:genus:Acropora',
    Montipora: 'coral:genus:Montipora',
    Porites: 'coral:genus:Porites',
    Pocillopora: 'coral:genus:Pocillopora'
  },
  fish: {
    'f:Damselfishes': 'fish:family:Damselfishes',
    'f:Wrasses': 'fish:family:Wrasses',
    'g:Chromis': 'fish:genus:Chromis',
    's:s091': 'fish:species:s091',
    'sci:s091': 'fish:sciname:s091'
  },
  seaslug: {
    'f:Chromodorididae': 'seaslug:family:Chromodorididae',
    'g:Goniobranchus': 'seaslug:genus:Goniobranchus',
    'sci:s119434': 'seaslug:sciname:s119434',
    's:x:goniobranchus-sp5': 'seaslug:species:xgoniobranchussp5'
  }
};
const NEW = Object.assign({}, ...Object.values(UNITS)),
  OLD = Object.keys(NEW),
  SUBJ = Object.fromEntries(Object.entries(UNITS).flatMap(([s, U]) => Object.keys(U).map(u => [u, s])));
// A spelling: the id as a payload says it. 'old' and 'new' say every id one way; 'mixed' alternates between them.
function speller(form) {
  let n = 0;
  return old => (form === 'old' ? old : form === 'new' || n++ % 2 ? NEW[old] || old : old);
}
const FORMS = ['old', 'new', 'mixed'];

// ---- an answer-log row, in either layout ----

// The rows of one subject's units u (old spellings) as spelt by S: a choice question, a duel, a typed answer, "I don't
// know", a surprise card; in readAnswers' layout (the time in ms: 'ans') or the Answers tab's (the time as text: 'tab').
function rowsOf(subject, S, layout) {
  const u = Object.keys(UNITS[subject]).map(S),
    ch = u.slice(0, 4).join(' '),
    base = (i, shown, answered, mode, choices) => {
      const r = Array(layout === 'ans' ? 24 : 29).fill('');
      const at = layout === 'ans' ? 1e12 + i * 1000 : `2026-11-0${1 + (i % 9)} 10:0${i % 6}`;
      const cells =
        layout === 'ans'
          ? [
              `p${i % 3}`,
              at,
              shown,
              answered,
              shown === answered ? 1 : 0,
              mode,
              `ph-${i}`,
              0.7,
              1.2,
              0,
              choices,
              0,
              4.5,
              0,
              480,
              '',
              null,
              subject
            ]
          : [
              `Ana${i % 3}`,
              at,
              shown,
              answered,
              shown === answered ? 1 : 0,
              mode,
              `ph-${i}`,
              `id${i}`,
              0.7,
              1.2,
              0,
              choices,
              4.5,
              0,
              480,
              '',
              '',
              subject
            ];
      cells.forEach((v, k) => (r[k] = v));
      return r;
    };
  return [
    base(1, u[0], u[1], 'quiz', ch),
    base(2, u[0], u[0], 'quiz-duel|' + u[0] + '|' + u[1], ''),
    base(3, u[1], u[1], 'quiz|t', ''),
    base(4, u[2], '', 'quiz', ch),
    base(5, u[0], u[0], 'quiz|k2', u[0] + ' ' + u[1]),
    base(6, u[3] || u[0], u[0], 'wink', '')
  ];
}
const ALL = (S, layout) => Object.keys(UNITS).flatMap(s => rowsOf(s, S, layout));

// (the admin's and the tools' doors still read the old spelling: the corals' data.json as it was spelt before the scheme, tests/oldcoral.js)
const DATA = require('./oldcoral.js').oldData(),
  GEN = new Set([...Object.keys(DATA.gen), ...Object.keys((DATA.x || {}).gen || {})]);
const spellRows = (rows, form) => {
  let n = 0;
  const one = x => (GEN.has(x) ? C.idUp(x, 'coral') : x),
    g = x => (form === 'old' ? x : form === 'new' ? one(x) : n++ % 2 ? one(x) : x);
  return rows.map(r => {
    const o = r.slice();
    o[2] = g(r[2]);
    o[3] = g(r[3]);
    o[5] = String(r[5]).split('|').map(g).join('|');
    o[10] = String(r[10] || '')
      .split(' ')
      .map(g)
      .join(' ');
    return o;
  });
};

const ctxOf = extra => {
  const ctx = {
    ...IN,
    idsRead: C.idsRead,
    keysIn: C.keysIn,
    winkRow: C.winkRow,
    subjRows: C.subjRows,
    rowsUnpack: C.rowsUnpack,
    subjKey: C.subjKey,
    SYNC_URL: 'https://script.google.com/macros/s/test/exec',
    TOKEN: 'tok',
    store: {get: (k, d) => d},
    memOf: x => x || {},
    fmtsOf: s => s.fmt || {},
    ...extra
  };
  return vm.createContext(ctx);
};
const reply = r => Promise.resolve({json: () => Promise.resolve(copy(r))});

module.exports = {UNITS, NEW, OLD, SUBJ, speller, FORMS, rowsOf, ALL, DATA, GEN, spellRows, ctxOf, reply, copy, text};
