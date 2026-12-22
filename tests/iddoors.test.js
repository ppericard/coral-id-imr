require('./slot.js').testGuard();
// The admin's doors for unit ids (REE-503, phase A1 of docs/reviews/2026-12-11-id-scheme-plan.md). The app spells a unit
// in the scheme (`fish:family:Damselfishes`); the admin computes in the ids in use before it and curation.json holds them
// (`f:Damselfishes`). Ids cross between the two at the places this test lists, each with the door it uses:
//   in:   what the app or the sheet hands over is brought to the admin's form (idin.js doorIn, idReportRowsIn, idAnswersIn…)
//   out:  what goes into the draft or a file is brought to the form the file holds (idin.js doorOut); it translates and
//         never refuses (it is not a check at Publish)
//   none: the place holds no unit id, and the reason is written here.
// The one source read: the guard scans the admin page's scripts for the places where an id can enter or leave (a call to the
// sheet, a read of a content file or of a device store the app also writes, a write of curation.json), because finding a NEW place needs the
// source. A place that is not listed fails the test, and so does a listed one that is gone. That each listed door WORKS is
// behaviour: every crossing with a door is driven through the shared loader with ids of the three subjects in both forms,
// and the records or the published payload are asserted. A crossing a unit test cannot drive says which and why. Made-up
// players and units only (rules D1, D2).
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

test('doorIn can read units, pairs, lists and maps into the scheme', () => {
  assert.strictEqual(D.doorIn('Acropora', 'coral', C.idUp), 'coral:genus:Acropora');
  assert.deepStrictEqual(D.doorIn({unit: 'Acropora', genus: 'Acropora'}, 'coral', C.idUp), {
    unit: 'coral:genus:Acropora',
    genus: 'Acropora'
  });
  assert.deepStrictEqual(D.doorIn([['Acropora', 'Porites', 2]], 'coral', C.idUp), [['coral:genus:Acropora', 'coral:genus:Porites', 2]]);
  assert.deepStrictEqual(D.doorIn({pairs: {'Acropora|Porites': 2}}, 'coral', C.idUp), {
    pairs: {'coral:genus:Acropora|coral:genus:Porites': 2}
  });
  for (const s of ['fish', 'seaslug']) {
    assert.deepStrictEqual(D.doorIn({unit: 'g:Example'}, s, C.idUp), {unit: s + ':genus:Example'});
  }
});

test('the Cards reader maps a card and both halves of a comparison with the subject in Detail', () => {
  const {cardsParse} = require('../admin-cards.js'),
    card = (s, k, u) => ['c1', 1e12, 'dev1', k, u, '', '', JSON.stringify({s})];
  for (const [s, a, b, x, y] of [
    ['coral', 'Acropora', 'Porites', 'coral:genus:Acropora', 'coral:genus:Porites'],
    ['fish', 'f:Damselfishes', 'g:Chromis', 'fish:family:Damselfishes', 'fish:genus:Chromis'],
    ['seaslug', 'f:Chromodorididae', 'g:Goniobranchus', 'seaslug:family:Chromodorididae', 'seaslug:genus:Goniobranchus']
  ]) {
    const [one, cmp] = cardsParse([card(s, 'card', a), card(s, 'cmp', b + '|' + a)], C.idUp);
    assert.deepStrictEqual([one.u, cmp.a, cmp.b], [x, x, y]);
  }
});

test('the out door gives curation.json back as it is: no byte of the published file moves', () => {
  const cur = JSON.parse(read('curation.json')),
    {app} = admin();
  app.SAVED = cur;
  assert.strictEqual(JSON.stringify(app.draftOut(cur)), JSON.stringify(cur));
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
  // (a door may ask for one id more than once: the subjects it asks with are what is checked)
  assert.deepStrictEqual(
    asked.filter((x, i) => asked.findIndex(y => y[0] === x[0] && y[1] === x[1]) === i),
    [
      ['fish:family:Damselfishes', 'fish'],
      ['coral:genus:Acropora', 'coral'],
      ['fish:family:Damselfishes', undefined]
    ]
  );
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
  const sub = id => [...new Set(asked.filter(([x]) => x === id).map(([, s]) => s))];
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

test('output follows each published part independently, including a part with only a flag', () => {
  const {app} = admin();
  app.DATA = {gen: {Acropora: {}, Porites: {}}};
  app.SAVED = {
    genera: {'coral:genus:Acropora': {}},
    fish: {genera: {'f:Wrasses': {}}},
    seaslug: {flag: {x: {unit: 'seaslug:genus:Goniobranchus'}}}
  };
  app.DRAFT = {
    genera: {'coral:genus:Acropora': {hide: ['a']}, Acropora: {out: {p: 'Porites', q: 'cmp'}}, Porites: {}},
    flag: {p: {genus: 'Acropora', unit: 'Acropora'}},
    mont: {'Acropora|Porites': {v: 'wide'}},
    content: {
      nodes: {
        Acropora: {'lsrc/Porites': {v: 'Old', src: 'A'}},
        'coral:genus:Acropora': {'lsrc/coral:genus:Porites': {v: 'Acropora', by: 'P1'}}
      }
    },
    fish: {genera: {'fish:family:Wrasses': {cover: 'f1'}}},
    seaslug: {genera: {'g:Goniobranchus': {cover: 's1'}}}
  };
  app.flagsSet(app.DRAFT, C.subjectOf('seaslug'), {x: {unit: 'g:Goniobranchus', sp: 's119434'}});
  const before = clean(app.DRAFT),
    out = clean(app.output());
  assert.deepStrictEqual(out.genera, {
    'coral:genus:Acropora': {hide: ['a'], out: {p: 'coral:genus:Porites', q: 'cmp'}},
    'coral:genus:Porites': {}
  });
  assert.deepStrictEqual(out.flag.p, {genus: 'Acropora', unit: 'coral:genus:Acropora'});
  assert.deepStrictEqual(out.mont, {'coral:genus:Acropora|coral:genus:Porites': {v: 'wide'}});
  assert.deepStrictEqual(out.content.nodes, {'coral:genus:Acropora': {'lsrc/coral:genus:Porites': {v: 'Acropora', src: 'A', by: 'P1'}}});
  assert.deepStrictEqual(out.fish.genera, {'f:Wrasses': {cover: 'f1'}});
  assert.deepStrictEqual(out.seaslug.genera, {'seaslug:genus:Goniobranchus': {cover: 's1'}});
  assert.deepStrictEqual(out.seaslug.flag.x, {unit: 'seaslug:genus:Goniobranchus', sp: 'seaslug:sciname:s119434'});
  assert.deepStrictEqual(before.seaslug.flag.x, out.seaslug.flag.x);
  assert.deepStrictEqual(clean(app.DRAFT), before);
  assert.deepStrictEqual(clean(app.output(out)), out);
});

test('the same draft can be published in either form without losing species choices or changing photo ids', () => {
  const {app} = admin();
  app.DATA = {gen: {Acropora: {}}};
  const draft = (unit, species) => ({
    v: 1,
    genera: {Acropora: {}},
    fish: {
      add: {'fish-s091-cand-1': species},
      out: {p2: species},
      cn: {[species]: ['Blue']},
      flag: {p: {unit, sp: species}},
      genera: {[unit]: {feat: {[species]: ['p1']}}},
      names: {Blue: {[unit]: 'on'}}
    }
  });
  const old = draft('f:Damselfishes', 's091'),
    full = draft('fish:family:Damselfishes', 'fish:species:s091');
  app.SAVED = full;
  assert.deepStrictEqual(clean(app.output(old)), full);
  app.SAVED = old;
  assert.deepStrictEqual(clean(app.output(full)), old);
});

test('output: a draft that holds one unit in both forms keeps every choice of both entries (rule A1)', () => {
  const {app} = admin();
  app.DATA = {gen: {Acropora: {}}};
  // an older entry in the scheme, then the same genus in the old form with newer choices: the later key is the newer
  app.DRAFT = {
    genera: {
      'coral:genus:Acropora': {feat: {wide: ['a-old']}, hide: ['h-1'], out: {p1: 'Porites'}},
      Acropora: {feat: {wide: ['a-new'], macro: ['m-1']}, add: {x1: 'wide'}}
    },
    fish: {
      genera: {
        'fish:family:Damselfishes': {cover: 'fi-old', look: {a: 1}},
        'f:Damselfishes': {cover: 'fi-new', look: {b: 2}}
      }
    }
  };
  const out = clean(app.output());
  assert.deepStrictEqual(out.genera.Acropora, {
    feat: {wide: ['a-new'], macro: ['m-1']},
    hide: ['h-1'],
    out: {p1: 'Porites'},
    add: {x1: 'wide'}
  });
  assert.deepStrictEqual(out.fish.genera, {'f:Damselfishes': {cover: 'fi-new', look: {a: 1, b: 2}}}, 'a subject’s own part too');
  // the other order: the old form first, the scheme's entry later wins a disagreement
  app.DRAFT = {genera: {Acropora: {feat: {wide: ['a-old']}, hide: ['h-1']}, 'coral:genus:Acropora': {feat: {wide: ['a-new']}}}};
  assert.deepStrictEqual(clean(app.output()).genera.Acropora, {feat: {wide: ['a-new']}, hide: ['h-1']});
});

test('the doors merge two keys that reach one unit: objects by key, a value that disagrees by the later one', () => {
  const merged = D.doorOut({'coral:genus:Acropora': {a: {x: 1}, b: [1]}, Acropora: {a: {y: 2}, b: [2]}});
  assert.deepStrictEqual(merged, {Acropora: {a: {x: 1, y: 2}, b: [2]}});
  const rec = {u: {k: 1}};
  assert.strictEqual(D.doorOut(rec), rec, 'no collision: the very object');
});

test('flagsSet: every write of a flag goes out through the out door', () => {
  const {app} = admin();
  app.DRAFT = {genera: {}};
  app.flagsSet(app.DRAFT, C.subjectOf('fish'), {i1: {unit: 'fish:family:Wrasses', at: 't'}});
  assert.strictEqual(clean(app.DRAFT).fish.flag.i1.unit, 'f:Wrasses');
});

// ---- every crossing with a door, driven with ids of the three subjects in both forms ----

// [what the app or the sheet sends, what the admin must hold]: the scheme and the old form of each subject's unit, and a unit
// already in the old form (a sheet that logged it before the switch).
const UNITS = [
  ['coral:genus:Acropora', 'Acropora'],
  ['fish:family:Damselfishes', 'f:Damselfishes'],
  ['seaslug:family:Nembrothidae', 'f:Nembrothidae'],
  ['f:Wrasses', 'f:Wrasses'],
  ['Porites', 'Porites']
];
const SCHEME = /\b(?:coral|fish|seaslug):(?:family|genus|species|sciname):/;
const json = v => JSON.parse(JSON.stringify(v));
// A sheet that answers each request with the reply its key names: a key of the POST body (readAnswers) or a part of the GET
// address (?stats=1). A fresh copy each time, as a network reply is.
const sheet = replies => (url, o) => {
  const body = o && o.body ? JSON.parse(o.body) : {},
    k = Object.keys(replies).find(x => x in body || String(url).includes(x));
  return Promise.resolve({json: () => Promise.resolve(k ? json(replies[k]) : {})});
};
const page = (replies, more = {}) => admin({TOKEN: 'tok', sheetFetch: sheet(replies), handledLoad: () => Promise.resolve(), ...more});
// An answer-log row as readAnswers serves it: [player, time ms, shown, answered, right, mode, photos, expected, ability,
// new photos, choices, flag].
const ansRow = (i, [shown], [other] = UNITS[1]) => [
  'aid1',
  1700000000000 + i * 1000,
  shown,
  other,
  0,
  'quiz',
  `ph${i}`,
  0.5,
  0.5,
  '',
  `${shown} ${other}`,
  0
];
const ansRows = () => UNITS.map((u, i) => ansRow(i, u));
const shownOf = rows => rows.map(r => r[2]);
const OLD = UNITS.map(u => u[1]);

const drives = {
  async loadReports() {
    const rows = UNITS.map(([from], i) => ['r' + i, 1, 'P1', 1, 'wrong', from, from, '', '', 'quiz', '', 'quiz']);
    const {app} = page({readReports: {ok: true, v: 20, rows}});
    const R = clean(await app.loadReports(true));
    assert.deepStrictEqual(
      R.rows.map(r => r[5]),
      OLD
    );
    assert.deepStrictEqual(
      R.rows.map(r => r[6]),
      OLD
    );
  },
  async loadCards() {
    const {app} = page({readEvents: {ok: true, rows: []}, readAnswers: {ok: true, rows: ansRows(), excluded: []}});
    const R = clean(await app.loadCards(true));
    assert.deepStrictEqual(shownOf(R.ans), OLD);
    assert.ok(!SCHEME.test(JSON.stringify(R.ans)), 'the choices too');
  },
  async loadStats() {
    const gd = {'fish:family:Damselfishes': [0.2, 9], 'f:Wrasses': [0.3, 4], Acropora: [0.1, 3]},
      photos = {p1: [0.1, 1, 1, 2, 'fish:family:Damselfishes'], p2: [0.2, 1, 1, 2, 'seaslug:family:Nembrothidae']};
    const players = {aid1: [1, 2, 3, {'fish:family:Damselfishes': 0.5, Acropora: 0.4}]};
    const {app} = page({
      readStats: {ok: true, v: 999, photos, gd, ras: {}, conf: {}},
      '?stm=1': {ok: true, v: 999, stm: {}},
      readAnswers: {ok: true, rows: ansRows(), players}
    });
    await app.loadStats();
    assert.deepStrictEqual(Object.keys(clean(app.GD)).sort(), ['Acropora', 'f:Damselfishes', 'f:Wrasses']);
    assert.deepStrictEqual([clean(app.STATS).p1[4], clean(app.STATS).p2[4]], ['f:Damselfishes', 'f:Nembrothidae']);
    assert.deepStrictEqual(shownOf(clean(app.ANS).all), OLD);
    assert.deepStrictEqual(Object.keys(clean(app.ANS).players.aid1[3]).sort(), ['Acropora', 'f:Damselfishes']);
  },
  async sstmIn() {
    const nodes = {'fish:family:Damselfishes': {n: 1}, 'f:Wrasses': {n: 2}};
    const {app} = admin();
    app.SSTM = {fish: {b: [{id: 'unit', nodes}]}};
    assert.deepStrictEqual(Object.keys(clean(app.sstmIn()).fish.b[0].nodes).sort(), ['f:Damselfishes', 'f:Wrasses']);
  },
  async liveRead() {
    const rows = ansRows(),
      last = {aid1: Math.max(...rows.map(r => r[1]))};
    const {app} = page({readLive: {ok: true, rows, last}, users: {ok: true, users: []}}, {liveWanted: () => true});
    app.ANS = {ok: true, rows: [], all: [], roster: 0};
    await app.liveRead();
    assert.deepStrictEqual(shownOf(clean(app.ANS).all), OLD);
  },
  async loadUsers() {
    const mix = UNITS.map(([from], i) => [from, UNITS[(i + 1) % UNITS.length][0], i + 1]);
    const {app} = page({
      users: {
        ok: true,
        v: 20,
        users: [
          {name: 'P1', id: 'a1', mix},
          {name: 'P2', id: 'a2', mix: []}
        ]
      }
    });
    const U = clean(await app.loadUsers(true));
    assert.deepStrictEqual(
      U.users[0].mix.map(m => m[0]),
      OLD
    );
    assert.ok(!SCHEME.test(JSON.stringify(U.users[0].mix)));
    assert.strictEqual(U.users[1].name, 'P2');
  },
  async userPost() {
    const prog = {'fish:family:Damselfishes': {ok: 1}, 'f:Wrasses': {ok: 2}};
    const {app} = page({userData: {ok: true, rev: 1, data: {'reefid-sync-fish-progress': JSON.stringify(prog)}}});
    const j = clean(await app.userPost({userData: 'P1'}));
    const got = JSON.parse(Object.values(j.data).find(v => /Wrasses/.test(v)));
    assert.deepStrictEqual(Object.keys(got).sort(), ['f:Damselfishes', 'f:Wrasses']);
  },
  async loadOwnStats() {
    const {app} = page({
      '?stats=1': {
        ok: true,
        s: 'fish',
        v: 999,
        photos: {fa: [0.1, 1, 1, 2, 'fish:family:Damselfishes']},
        gd: {'fish:family:Damselfishes': [0.2, 9]}
      }
    });
    await app.loadOwnStats(C.subjectOf('fish'));
    const O = clean(app.OWNST).fish;
    assert.strictEqual(O.photos.fa[4], 'f:Damselfishes');
    assert.deepStrictEqual(Object.keys(O.gd), ['f:Damselfishes']);
  },
  async ownRasOf() {
    const {app} = page({
      readStats: {ok: true, s: 'fish', v: 999, ras: {aid1: [3, 10]}, photos: {fa: [0.1, 1, 1, 2, 'fish:family:Damselfishes']}}
    });
    app.ownRasOf(C.subjectOf('fish'));
    await app.SHEET_READS['ownras:fish'];
    assert.strictEqual(clean(app.OWNRAS).fish.photos.fa[4], 'f:Damselfishes');
  },
  async anLoad() {
    for (const id of ['coral', 'fish']) {
      const rep = {M: [1000], pairs: {'coral:genus:Acropora|Porites': 2, 'fish:family:Damselfishes|f:Wrasses': 3}};
      // admin-analyses.js is a lazy part the loader runs before admin.js (page order), so it runs alone with the few
      // admin.js names its first lines and anLoad use
      const {app} = load(['idin.js', 'analysis.js', 'admin-analyses.js'], {
        stubs: {
          store: {get: (k, d) => d, set: () => true},
          ASUBJ: C.subjectOf('coral'),
          HELP: {},
          SYNC_URL: 'https://sync.example/exec',
          TOKEN: 'tok',
          sheetFetch: sheet({analysesGet: {ok: true, subject: id, report: JSON.stringify(rep), counts: {}, stored: 1}})
        }
      });
      const R = clean(await app.anLoad(C.subjectOf(id)));
      assert.strictEqual(R.st, 'ok');
      assert.deepStrictEqual(Object.keys(R.rep.pairs).sort(), ['Acropora|Porites', 'f:Damselfishes|f:Wrasses']);
    }
  },
  async cardsParse() {
    const {cardsParse} = require('../admin-cards.js');
    const card = (i, unit) => ['c' + i, 1700000000000 + i, 'dev1', 'card', unit, '', '', JSON.stringify({s: 'fish', st: 1}), '', ''];
    const cmp = ['c9', 1700000009000, 'dev1', 'cmp', 'fish:family:Wrasses|f:Damselfishes', '', '', JSON.stringify({s: 'fish'}), '', ''];
    const out = cardsParse([...UNITS.map(([from], i) => card(i, from)), cmp]);
    assert.deepStrictEqual(
      out.filter(x => x.k === 'card').map(x => x.u),
      OLD
    );
    const pair = out.find(x => x.k === 'cmp');
    assert.deepStrictEqual([pair.a, pair.b], ['f:Damselfishes', 'f:Wrasses']);
  },
  async importFlags() {
    const {app} = admin();
    app.DRAFT = {genera: {}};
    app.store.set('reefid-photo-flags', [
      {f: 'c1', s: 'coral', genus: 'Acropora', unit: 'coral:genus:Acropora', at: 't'},
      {f: 'i1', s: 'fish', file: 'fi1', unit: 'fish:family:Damselfishes', at: 't'},
      {f: 'i2', s: 'fish', file: 'fi2', unit: 'f:Wrasses', at: 't'},
      {f: 'g1', s: 'seaslug', file: 'sg1', unit: 'seaslug:family:Nembrothidae', at: 't'}
    ]);
    assert.strictEqual(app.importFlags(), 4);
    const D = clean(app.DRAFT);
    assert.deepStrictEqual(
      [D.flag.c1.unit, D.fish.flag.i1.unit, D.fish.flag.i2.unit, D.seaslug.flag.g1.unit],
      ['Acropora', 'f:Damselfishes', 'f:Wrasses', 'f:Nembrothidae']
    );
  },
  async flagsSet() {
    const {app} = admin();
    app.DRAFT = {genera: {}};
    ['coral', 'fish', 'seaslug'].forEach((id, i) =>
      app.flagsSet(app.DRAFT, C.subjectOf(id), {['x' + i]: {unit: UNITS[i][0], at: 't'}, ['y' + i]: {unit: UNITS[3][0], at: 't'}})
    );
    const D = clean(app.DRAFT);
    assert.deepStrictEqual(
      [D.flag.x0.unit, D.fish.flag.x1.unit, D.seaslug.flag.x2.unit, D.flag.y0.unit],
      ['Acropora', 'f:Damselfishes', 'f:Nembrothidae', 'f:Wrasses']
    );
  },
  // the body of curation.json for every subject's part, the draft holding both forms
  async output() {
    const {app} = admin();
    app.DATA = {gen: {Acropora: {}, Porites: {}}};
    app.DRAFT = {
      genera: {'coral:genus:Acropora': {feat: {wide: ['a-1']}}, Porites: {hide: ['p-1']}},
      mont: {'coral:genus:Acropora|Porites': {v: 'a'}},
      fish: {genera: {'fish:family:Damselfishes': {cover: 'fi1'}, 'f:Wrasses': {cover: 'fi2'}}},
      seaslug: {genera: {'seaslug:family:Nembrothidae': {cover: 'sg1'}}}
    };
    const out = clean(app.output());
    assert.deepStrictEqual(Object.keys(out.genera).sort(), ['Acropora', 'Porites']);
    assert.deepStrictEqual(Object.keys(out.mont), ['Acropora|Porites']);
    assert.deepStrictEqual(Object.keys(out.fish.genera).sort(), ['f:Damselfishes', 'f:Wrasses']);
    assert.deepStrictEqual(Object.keys(out.seaslug.genera), ['f:Nembrothidae']);
    assert.ok(!SCHEME.test(JSON.stringify(out)), 'no id of the scheme is left in the file');
  },
  // Download: the file's bytes, as the browser would save them
  async download() {
    const blobs = [];
    class Blob {
      constructor(parts) {
        blobs.push(parts.join(''));
      }
    }
    const {app} = admin({Blob, URL: {createObjectURL: () => 'blob:x'}});
    app.DATA = {gen: {Acropora: {}}};
    app.DRAFT = {genera: {'coral:genus:Acropora': {feat: {wide: ['a-1']}}}, fish: {genera: {'fish:family:Damselfishes': {cover: 'fi1'}}}};
    app.download();
    assert.strictEqual(blobs.length, 1);
    const out = JSON.parse(blobs[0]);
    assert.deepStrictEqual(Object.keys(out.genera), ['Acropora']);
    assert.deepStrictEqual(Object.keys(out.fish.genera), ['f:Damselfishes']);
  }
};

// The files can move independently. The species record key stays a key until the admin itself moves to the scheme.
function contentFiles(scheme) {
  const id = (s, u) => (scheme ? C.idUp(u, s) : u),
    a = id('coral', 'Acropora'),
    b = id('coral', 'Porites'),
    item = {subject: 'coral', unit: a, f: 'gone', sp: 'Acropora', now: 'Changed', act: 'exclude', img: 'img/gone.webp'},
    files = {
      'data.json': {
        gen: {[a]: {n: 1, look: [b], views: {wide: [{f: 'live', t: 'Acropora', ct: 'Acropora'}]}}},
        x: {gen: {[b]: {x: true, views: {}}}},
        cand: {[a]: [{f: 'first'}]}
      },
      [C.COURSE_FILE]: {course: {[a]: [{f: 'lecture'}]}, cmp: [{g: [a, b], imr: true, f: 'pair'}]},
      'data/coral-tree.json': {views: {key: {nodes: [{id: a, name: 'Acropora', rank: 'genus', genus: a}]}}},
      'data/cand.json': {cand: {[a]: [{f: 'first'}, {f: 'waiting'}]}},
      'picks.json': {feat: {[a]: {wide: ['live']}}},
      'data/dups.json': {dup: [{genus: a, keep: 'live', f: ['waiting']}]},
      'data/excluded.json': {photos: {old: {g: a}}},
      'data/photo-checks.json?v=1': {
        v: 1,
        sets: [{id: 'set', name: 'Check', at: '2026-01-01', groups: [{id: 'grp', title: 'Group', items: [item]}]}]
      },
      'data/suggest.json': {
        by: {[a]: {cand: {n: 1}}},
        photo: {live: {from: a, genus: 'exclude'}},
        cand: {waiting: {v: 'wide', g: b}},
        add: {[a]: {waiting: 'wide'}}
      },
      'curation.json': {genera: {}}
    };
  for (const S of C.SUBJECTS.filter(s => s.admin.files)) {
    const W = S.admin.files,
      f = id(S.id, 'f:Family'),
      g = id(S.id, 'g:Genus');
    files[W.f] = {
      families: [{id: f, name: 'Family', circle: 1, species: ['s001'], genera: [g]}],
      genera: [{id: g, family: f, name: 'Genus', species: ['s001']}],
      species: [{id: 's001', family: f, genus: g, name: 'Genus test', cn: [['Blue fish']], circle: 1}]
    };
    files[`data/${S.id}-tree.json`] = {
      views: {
        key: {
          nodes: [
            {id: f, rank: 'family', name: 'Family', unit: true},
            {id: g, rank: 'genus', name: 'Genus', up: f},
            {id: 's001', sid: 's001', rank: 'species', name: 'Genus test', up: g}
          ]
        }
      }
    };
    if (W.ph) files[W.ph] = {photos: {[f]: [{f: 'ref', sp: 's001'}]}};
    files[W.gm] = {
      photos: {
        [f]: [
          {f: S.id + '-game', sp: 's001', e: 2, jt: 'o0g0sm1j', ph: 'juvenile'},
          {f: 'genus', gl: true, sp: g}
        ]
      }
    };
    files[W.cand] = {cand: {[g]: [{f: 'extra', gl: true}], s001: [{f: 'one'}]}};
    (files['data/suggest.json'].by[g] ||= {})[S.id] = {at: '2026-01-01'};
  }
  return files;
}

async function contentPage(files) {
  const {app} = load(
    [
      'idin.js',
      'autosort.js',
      'presence.js',
      'checks.js',
      'reports.js',
      'taxtree.js',
      'admin-coraltree.js',
      'admin-nodephotos.js',
      'admin-content.js',
      'admin.js',
      'admin-fish.js',
      'admin-light.js',
      'admin-covers.js',
      'admin-checks.js'
    ],
    {
      stubs: {
        fetch: async u => ({ok: true, json: async () => clean(files[u] || {})}),
        CSS: {escape: String},
        Math: Object.assign(Object.create(Math), {random: () => 0.42}), // identical candidate order
        landing: () => 'photos/tree/key',
        draftOpen() {},
        readHash() {},
        status() {},
        candKeys() {},
        render() {},
        treeMount() {}
      }
    }
  );
  const query = app.document.querySelector;
  app.document.querySelector = s => (s === '.adm-more' ? null : query(s));
  await app.start();
  const out = {
    data: app.DATA,
    photos: app.PHOTOS,
    picks: app.PICKS,
    duplicates: app.DUPS,
    excluded: app.GONE,
    suggestions: app.SUG,
    inbox: app.sugHtml(p => p.f),
    checks: await app.chkLoad()
  };
  // The lazy script runs on the page's already loaded helpers.
  const {app: analyses} = load(['analysis.js', 'admin-analyses.js'], {
    stubs: {store: app.store, ASUBJ: app.ASUBJ, HELP: {}, optionalContent: app.optionalContent}
  });
  for (const S of C.SUBJECTS) {
    app.ASUBJ = S;
    const view = (out[S.id] = {section: await app.treeSecLoad(S)});
    if (S.admin.files) {
      app.treeIn(S);
      const R = await app.unitRead(S),
        F = await app.fishLoad(true, S);
      Object.assign(view, {registry: R, candidates: F, game: await analyses.anGame(S), mods: await analyses.anMods(S)});
      assert.deepStrictEqual(clean(analyses.ANALYSIS.photoMetaFish(view.game)), {[S.id + '-game']: [2, 'juvenile', 'o', '0']});
      assert.strictEqual(view.mods['s:s001'].g, 'g:Genus');
    }
    app.renderTree(S, S.flat ? 'Acropora' : 'f:Family');
    assert.match(app.$v.innerHTML, /adm-treep/);
    view.tree = app.$v.innerHTML;
    app.$v.querySelector = s => (s === '.adm-sw' ? app.document : null);
    app.renderCand(S);
    assert.match(app.$v.innerHTML, /adm-sw/);
    view.swiper = app.$v.innerHTML;
  }
  return clean(out);
}

async function driveContent() {
  const old = contentFiles(false),
    full = contentFiles(true),
    expected = await contentPage(old);
  assert.deepStrictEqual(
    expected.data.cand.Acropora.map(p => p.f),
    ['first', 'waiting']
  );
  assert.strictEqual(expected.photos.lecture.genus, 'Acropora');
  assert.strictEqual(expected.checks.sets[0].groups[0].items[0].unit, 'Acropora');
  assert.ok(expected.inbox.includes('live'), 'a real suggestion is rendered');
  assert.deepStrictEqual(await contentPage(full), expected);
  // A new main file with a still-old course, candidates and game files.
  for (const S of C.SUBJECTS) {
    const f = S.admin.files ? S.admin.files.f : 'data.json';
    old[f] = full[f];
  }
  assert.deepStrictEqual(await contentPage(old), expected);
}

// ---- the guard: every place where an id can cross ----

const SKIP_PAGE = ['core.js']; // the shared engine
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
// the GitHub PUT and the download), read (public content reads and the raw fetches that could bypass them).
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
    for (const m of text.matchAll(/\b(fetch|readContent|optionalContent|real)\(\s*(?:'([^']+\.json(?:\?[^']*)?)')?/g)) {
      if (/function\s+$/.test(text.slice(Math.max(0, m.index - 16), m.index))) continue;
      add('read', m.index, m[2] || m[1]);
    }
    if (file === 'admin-demo.js') return; // only the content reads of the in-memory sheet
    if (file === 'admin.js') for (const m of text.matchAll(/\bside\(\s*'([^']+)'/g)) add('read', m.index, m[1]);
    for (const m of text.matchAll(/\bsheetFetch\(/g))
      if (!/(?:const|let|var|function)\s+sheetFetch\b/.test(lines[lineOf(m.index)])) add('sheet', m.index);
    for (const m of text.matchAll(/(?:\bstore\.get|localStorage\.getItem)\(\s*'(reefid-[^']+)'/g))
      if (!m[1].startsWith('reefid-admin-')) add('store', m.index, m[1]);
    for (const m of text.matchAll(/method: 'PUT'|new Blob\(/g)) add('file', m.index);
  });
  return found;
}

// Each place, with its door. n: how many times the page calls it there. drive: runs the crossing with ids of both forms
// and asserts what the admin holds or publishes. held: not found by the scan (a reply kept for later, a write that every
// other one passes through).
const content = (file, fn, key, n = 1) => ({file, fn, kind: 'read', key, n, door: 'in', drive: driveContent});
const other = (file, fn, why, key = 'fetch', n = 1) => ({file, fn, kind: 'read', key, n, door: 'none', why});
const CROSSINGS = [
  // The main file with its course layer, side files, tree sections, registries, photos and recomputed analyses.
  content('admin.js', 'start', 'data.json'),
  content('admin.js', 'start', 'fetch', 2), // course and side file loaders
  ...['picks.json', 'data/dups.json', 'data/cand.json', 'data/excluded.json'].map(f => content('admin.js', 'start', f)),
  content('admin.js', 'sugOwn', 'data/suggest.json'),
  content('admin-checks.js', 'chkLoad', 'data/photo-checks.json?v=1'),
  content('admin.js', 'optionalContent', 'readContent'),
  content('admin.js', 'TSEC', 'optionalContent'),
  content('admin.js', 'unitRead', 'readContent'),
  content('admin.js', 'fishLoad', 'optionalContent', 3),
  content('admin-analyses.js', 'anGame', 'optionalContent'),
  content('admin-analyses.js', 'anMods', 'optionalContent'),
  {
    file: 'admin-demo.js',
    fn: '(top)',
    kind: 'read',
    key: 'readContent',
    n: 6,
    door: 'in',
    cannot: 'The demo builds its answers and pools inside its private fetch wrapper. The admin smoke drives it in Chromium.'
  },
  other('admin-demo.js', '(top)', 'demo API replies, quality and metrics, and pass-through requests', 'real', 4),
  other('admin-demo.js', '(top)', 'published curation bytes', 'curation.json'),
  other('admin.js', 'start', 'questions for review, keyed by point and photo', 'data/points.json?v=1'),
  other('admin.js', 'start', 'per-photo quality', 'quality.json'),
  other('admin.js', 'start', 'growth forms and photo keys', 'forms.json', 4),
  other('admin.js', 'start', 'per-photo measurements', 'data/metrics.json'),
  other('admin.js', 'start', 'taxon names', 'data/presence.json'),
  other('admin.js', 'start', 'taxon names', 'data/names.json'),
  other('admin.js', 'handledLoad', 'report numbers', 'reports-handled.json'),
  other('admin.js', 'loadSaved', 'published curation in the spelling kept on disk'),
  other('admin.js', 'gh', 'GitHub API transport'),
  other('admin.js', 'ghText', 'GitHub blob transport'),
  other('admin.js', 'author', 'GitHub author'),
  other('admin.js', 'sheetFetch', 'sheet transport, handled at each call below'),
  other('admin-reviews.js', 'rvLoad', 'reviews use species record keys'),
  // the sheet's replies
  {file: 'admin.js', fn: 'loadReports', kind: 'sheet', n: 1, door: 'in', drive: drives.loadReports},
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
  {file: 'admin.js', fn: 'loadCards', kind: 'sheet', n: 1, door: 'in', drive: drives.loadCards},
  {file: 'admin.js', fn: 'loadInfra', kind: 'sheet', n: 1, door: 'none', why: 'sizes and counts of the sheet and the repository'},
  {file: 'admin.js', fn: 'loadStats', kind: 'sheet', n: 2, door: 'in', drive: drives.loadStats},
  {file: 'admin.js', fn: 'liveRead', kind: 'sheet', n: 1, door: 'in', drive: drives.liveRead},
  {file: 'admin.js', fn: 'loadUsers', kind: 'sheet', n: 1, door: 'in', drive: drives.loadUsers},
  {file: 'admin.js', fn: 'userPost', kind: 'sheet', n: 1, door: 'in', drive: drives.userPost},
  {file: 'admin.js', fn: 'loadOwnStats', kind: 'sheet', n: 1, door: 'in', drive: drives.loadOwnStats},
  {file: 'admin.js', fn: 'ownRasOf', kind: 'sheet', n: 1, door: 'in', drive: drives.ownRasOf},
  {file: 'admin-analyses.js', fn: 'anLoad', kind: 'sheet', n: 1, door: 'in', drive: drives.anLoad},
  // a reply kept as it came, brought in where it is used
  {file: 'admin.js', fn: 'sstmIn', kind: 'held', door: 'in', drive: drives.sstmIn},
  {file: 'admin-cards.js', fn: 'cardsParse', kind: 'held', door: 'in', drive: drives.cardsParse},
  // the device stores the app also writes
  {file: 'admin.js', fn: 'importFlags', kind: 'store', key: 'reefid-photo-flags', n: 1, door: 'in', drive: drives.importFlags},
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
  {
    file: 'admin.js',
    fn: 'save',
    kind: 'file',
    n: 1,
    door: 'out',
    cannot:
      'Publish asks in the page (pubAsk), reads the file and the author from GitHub and writes through it: its payload is output(), driven above and through download; tests/admin.smoke.js runs Publish in a browser'
  },
  {file: 'admin.js', fn: 'download', kind: 'file', n: 1, door: 'out', drive: drives.download},
  {file: 'admin.js', fn: 'output', kind: 'held', door: 'out', drive: drives.output},
  {file: 'admin.js', fn: 'draftOut', kind: 'held', door: 'out', drive: drives.output},
  // the draft: the flags are the one record the app hands the admin to write
  {file: 'admin.js', fn: 'flagsSet', kind: 'held', door: 'out', drive: drives.flagsSet}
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
    else assert.ok(c.drive || c.cannot, `${label(c)}: a door is driven, or says why it cannot be`);
  });
});

test('the guard: each door works, driven with the ids of the three subjects in both forms', async () => {
  const ran = new Set();
  for (const c of CROSSINGS.filter(x => x.door !== 'none')) {
    if (c.cannot || ran.has(c.drive)) continue;
    ran.add(c.drive);
    assert.strictEqual(typeof c.drive, 'function', `${label(c)}: a door is driven, or says why it cannot be`);
    try {
      await c.drive();
    } catch (e) {
      e.message = `${label(c)}: ${e.message}`;
      throw e;
    }
  }
});

test('the guard: a crossing a unit test cannot drive says why', () => {
  CROSSINGS.filter(c => c.cannot).forEach(c => assert.ok(c.cannot.length > 20, label(c)));
});
