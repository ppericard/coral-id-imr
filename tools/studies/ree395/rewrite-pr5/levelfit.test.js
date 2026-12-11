require('../../../../tests/slot.js').testGuard();
// REE-395 rewrite, PR 5: the offline fit's tools (tools/studies/ree395/rewrite-pr5/): the loader (prep.js), the committed
// parameters' check (levelfit.py --check, standard library only) and, with numpy and scipy (tools/requirements.txt,
// installed by checks.yml; skipped without them), the estimator and its acceptance test on simulated answers
// (test_check.py). Made-up answers, devices and names only (rules D1, D2). Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..', '..'),
  DIR = __dirname,
  PY = process.env.Q316_PYTHON || 'python3';
const Pr = require(path.join(DIR, 'prep.js')),
  C = require(path.join(ROOT, 'core.js'));
const sci = spawnSync(PY, ['-c', 'import numpy, scipy'], {encoding: 'utf8'}).status === 0;
const py = (args, opt = {}) => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 240000, ...opt});
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rw5-'));
const SRC = fs.readFileSync(path.join(DIR, 'levelfit.py'), 'utf8'),
  README = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8'),
  NOTE = fs.readFileSync(path.join(ROOT, 'docs', 'reviews', '2026-12-07-engine-rewrite-pr5-fit.md'), 'utf8');

test('prep.js: the lineage of a genus is every rank under the root; an unknown genus has none', () => {
  const L = {
    root: 1,
    nodes: {1: {name: 'Root', rank: 'Phylum'}, 2: {name: 'Fam', rank: 'Family', up: 1}, 3: {name: 'Gen', rank: 'Genus', up: 2}},
    gen: {Gen: {id: 3}, Lost: {id: null}}
  };
  assert.deepStrictEqual(Pr.lineageOf(L, 'Gen'), {Genus: 'l:3', Family: 'l:2'});
  assert.deepStrictEqual(Object.keys(Pr.lineageOf(L, 'Gen')), ['Genus', 'Family'], 'from the genus up');
  assert.deepStrictEqual(Pr.lineageOf(L, 'Lost'), {});
  assert.deepStrictEqual(Pr.lineageOf(L, 'Nowhere'), {});
});

test('prep.js: devices become D1, D2..., rows without one are left out, and the stock is every game genus', () => {
  const data = {
    gen: {
      Aaa: {
        views: {
          wide: [
            {f: 'a1', t: 'Aaa bbb', ct: 'Aaa bbb'},
            {f: 'a2', t: 'Aaa'},
            // a species not confirmed (no ct; docs/decisions/2026-12-09-taxon-counts-when-confirmed.md): its unit alone
            {f: 'a3', t: 'Aaa ddd'}
          ]
        }
      }
    },
    x: {
      gen: {
        Mmm: {views: {wide: [{f: 'm1', t: 'Mmm ccc var. d', ct: 'Mmm ccc var. d'}]}},
        Off: {views: {wide: [{f: 'o1', t: 'Off eee', ct: 'Off eee'}]}}
      }
    }
  };
  const files = {
    'data.json': data,
    'tools/taxonomy.json': {
      lineage: {
        coral: {
          root: 1,
          nodes: {1: {name: 'R', rank: 'Phylum'}, 2: {name: 'F', rank: 'Family', up: 1}, 3: {name: 'Aaa', rank: 'Genus', up: 2}},
          gen: {Aaa: {id: 3}}
        }
      }
    }
  };
  const S = {
    C: {...C, gameOf: () => ['Aaa', 'Mmm'], unitIn: (s, id) => id, subjectOf: s => ({id: s})},
    A: {
      photoMeta: () => ({a1: ['wide', 2, null, 'inat'], a2: ['macro', 2, null, 'inat'], m1: ['wide', 3, null, 'imr']}),
      photoMetaFish: () => ({})
    },
    rd: f => files[f] || {}
  };
  assert.deepStrictEqual(
    Pr.coralTaxa(S.C, data),
    {a1: 'Aaa bbb', a2: '', a3: '', m1: 'Mmm ccc var. d'},
    'a bonus genus of x.gen, not one outside the game; a taxon only when its species is confirmed (core.js stateTaxon)'
  );
  const B = {cg: new Map(), l: new Map(), rv: new Map(), y: new Map()};
  const put = (r, shown, right, mode, photos, choices, dev) => {
    B.cg.set(r, [shown, shown, right, mode, photos]);
    B.l.set(r, [choices]);
    B.rv.set(r, ['coral', 'genus', '', '', '']);
    B.y.set(r, dev ? [dev] : []);
  };
  put(2, 'Aaa', '1', 'quiz', 'a1', 'Aaa Mmm Xxx Yyy', '');
  put(3, 'Aaa', '1', 'quiz', 'a1 a2', 'Aaa Mmm Xxx Yyy', 'raw-device-one');
  put(4, 'Mmm', '0', 'quiz|k2', 'm1', 'Aaa Mmm Xxx Yyy', 'raw-device-two');
  put(5, 'Aaa', '1', 'wink', 'a2', '', 'raw-device-one');
  put(6, 'Aaa', '0', 'quiz|t', 'a2', '', 'raw-device-one');
  put(7, 'Aaa', '1', 'quiz', 'a3', 'Aaa Mmm Xxx Yyy', 'raw-device-two');
  // a Find the X: one name, four tiles; the game logs the asked unit's tile alone, which describes the question
  put(8, 'Aaa', '1', 'quiz|f', 'a2', 'Mmm Aaa Xxx Yyy', 'raw-device-one');
  // a Find the X that logs two photos: which is the asked unit's tile is not known, so no photo-side key
  put(9, 'Aaa', '0', 'quiz|f', 'm1 a1', 'Aaa Mmm Xxx Yyy', 'raw-device-two');
  const X = Pr.rowsOf(B, S);
  assert.ok(!JSON.stringify(X).includes('raw-device'), 'no raw device id leaves the loader');
  assert.deepStrictEqual(X.left, {nodev: 1, format: 1, subject: 0, nolineage: 1, notaxon: 1});
  assert.deepStrictEqual(X.find, {answers: 2, notile: 1});
  assert.deepStrictEqual(
    X.rows.map(r => [r.p, r.u, r.fmt, r.g, r.y, r.sp, r.np, r.nu]),
    [
      ['D1', 'Aaa', 'k4', 0.25, 1, 'Aaa bbb', 0, 0],
      // four names shown, two plausible: the guess rate is the logged one, 1 / 2 (core.js guessOf), not 1 / 4
      ['D2', 'Mmm', 'k2', 0.5, 0, 'Mmm ccc', 0, 0],
      ['D1', 'Aaa', 'typed', 0, 0, '', 2, 2], // the wink counts as an earlier answer, and is not a row
      ['D2', 'Aaa', 'k4', 0.25, 1, '', 1, 0], // its photo's species is not confirmed: no species, its record still found
      // a Find the X is a row of its own format, with the logged guess rate (four tiles: 1 / 4)
      ['D1', 'Aaa', 'find', 0.25, 1, '', 3, 3],
      ['D2', 'Aaa', 'find', 0.25, 0, '', 2, 1]
    ]
  );
  assert.deepStrictEqual(
    X.rows.map(r => r.ph),
    [['a1', 'a2'], ['m1'], ['a2'], ['a3'], ['a2'], []],
    'the photos that describe each question'
  );
  assert.deepStrictEqual(X.rows[4].tags, {view: 'macro', quality: '2', source: 'inat', photos: 'one'}, "the tile's tags");
  assert.deepStrictEqual(X.rows[5].tags, {view: 'unknown', quality: 'unknown', source: 'unknown', photos: 'one'});
  assert.deepStrictEqual(Pr.keyPhotos('quiz|f|c', ['t1']), ['t1']);
  assert.deepStrictEqual(Pr.keyPhotos('quiz|f', ['t1', 't2']), []);
  assert.deepStrictEqual(Pr.keyPhotos('quiz|k2', ['p1', 'p2']), ['p1', 'p2']);
  assert.ok(!Pr.LEFT_OUT.includes('find'), 'a Find the X is a row of the fit');
  assert.deepStrictEqual(X.rows[0].lin, {Genus: 'l:3', Family: 'l:2'});
  assert.deepStrictEqual(X.rows[0].tags, {view: 'mixed', quality: '2', source: 'inat', photos: 'several'});
  assert.deepStrictEqual(X.rows[1].lin, {}, 'a genus the lineage does not hold has no node above it');
  assert.deepStrictEqual(X.nodes, {'l:3': {name: 'Aaa', rank: 'Genus'}, 'l:2': {name: 'F', rank: 'Family'}});
});

test('prep.js reads the canonical extract: a player’s devices are one, a row before the Device column counts, the counts add up (REE-481, REE-482)', () => {
  const S = {
    C: {...C, gameOf: () => ['Aaa'], unitIn: (s, id) => id, subjectOf: s => ({id: s})},
    A: {photoMeta: () => ({}), photoMetaFish: () => ({})},
    rd: f => (f === 'tools/taxonomy.json' ? {lineage: {coral: {root: 1, nodes: {1: {name: 'R', rank: 'Phylum'}}, gen: {}}}} : f === 'data.json' ? {gen: {}} : {})
  };
  // made-up replies of the plan's column groups, turned into the extract by tools/sheetdata/extract.js
  const SD = require(path.join(ROOT, 'tools', 'sheetdata', 'extract.js'));
  const R = {a: new Map(), bo: new Map(), rw: new Map(), y: new Map()};
  const put = (r, mode, dev, name) => {
    R.bo.set(r, ['', 'Aaa', 'Aaa', '1', mode, 'a1', '', '', '', '', 'Aaa Bbb Ccc Ddd']);
    R.rw.set(r, ['coral', 'genus', '', '', '']);
    R.y.set(r, dev ? [dev] : []);
    R.a.set(r, name ? [name] : []);
  };
  R.bo.set(1, ['Time', 'Genus shown']); // the header: not an answer read
  put(2, 'quiz', '', 'Made-up Player One'); // logged before the Device column
  put(3, 'quiz', 'raw-device-one', 'Made-up Player One');
  put(4, 'quiz', 'raw-device-two', 'Made-up Player One'); // the same player on another device
  put(5, 'quiz', 'raw-device-two', 'Made-up Player Two');
  put(6, 'quiz', 'raw-device-two', ''); // no name: dropped by the extract and counted there
  put(7, 'wink', 'raw-device-one', 'Made-up Player Two'); // no quiz question: dropped by the fit and counted
  const E = SD.extract(R).X;
  assert.deepStrictEqual(E.read.dropped, {noname: 1, anon: 0, deleted: 0});
  const X = Pr.rowsOf(SD.blocks(E), S),
    out = JSON.stringify(X);
  assert.ok(!/Made-up|raw-device/.test(out), 'no name and no device id leaves the loader');
  assert.deepStrictEqual(
    X.rows.map(r => [r.p, r.np]),
    [
      ['P1', 0],
      ['P1', 1],
      ['P1', 2],
      ['P2', 0]
    ],
    "a player's earlier answers run across their devices"
  );
  assert.deepStrictEqual(X.read, {
    rows: 5,
    kept: 4,
    dropped: {noname: 0, subject: 0, format: 1},
    players: 2,
    keyed_by: 'name',
    counts: {noname: 0, format: 1, subject: 0, nolineage: 4, notaxon: 4}
  });
  assert.strictEqual(Pr.checkRead({rows: X.rows, read: X.read}), X.read);
  assert.ok(Pr.checkRead({rows: X.rows}) instanceof Error, 'an export without its record fails');
  assert.ok(Pr.checkRead({rows: X.rows, read: {...X.read, rows: 7}}) instanceof Error, 'counts that do not add up fail');
  assert.ok(Pr.checkRead({rows: X.rows.slice(1), read: X.read}) instanceof Error, 'a kept count that is not the rows fails');
  // without the player (a made-up block), the device stands in, as before: the row with no device is dropped
  const D = Pr.rowsOf({...SD.blocks(E), p: new Map()}, S);
  assert.deepStrictEqual([D.read.keyed_by, D.read.dropped.nodev, D.rows.map(r => r.p)], ['device', 1, ['D1', 'D2', 'D2']]);
});

test('prep.js reads every subject’s species from its photos, only a confirmed one, as the core does (REE-395)', () => {
  const files = {
    'data.json': {gen: {Aaa: {views: {wide: [{f: 'a1', t: 'Aaa bbb', ct: 'Aaa bbb'}]}}}},
    'fish-game.json': {
      photos: {
        t01: [
          {f: 'fi1', t: 'Fff ggg', ct: 'Fff ggg', sp: 's1'},
          {f: 'fi2', t: 'Fff hhh', sp: 's2'}
        ]
      }
    },
    'seaslug-game.json': {
      photos: {
        'f:X': [
          {f: 'sl1', t: 'Sss ttt', ct: 'Sss ttt', sp: 's9'},
          {f: 'sl2', t: 'Sss', gl: 1}
        ]
      }
    }
  };
  const CC = {...C, gameOf: () => ['Aaa']};
  const taxa = Pr.photoTaxa(CC, f => files[f] || {});
  assert.deepStrictEqual(taxa, {fi1: 'Fff ggg', fi2: '', sl1: 'Sss ttt', sl2: '', a1: 'Aaa bbb'});
  assert.strictEqual(Pr.speciesOf(taxa, ['fi2', 'fi1']), 'Fff ggg', 'the first confirmed photo');
  assert.strictEqual(Pr.speciesOf(taxa, ['fi2', 'sl2']), '');
  // the core's own reading of the same records: the game's question and the replays' photo map
  const seen = files['fish-game.json'].photos.t01;
  assert.deepStrictEqual(C.stateQuestion({}, 'fish:s1', 'k4', [seen[1], seen[0]], '').keys.species, 'Fff ggg');
  assert.strictEqual(C.stateQuestion({}, 'fish:s2', 'k4', [seen[1]], '').keys.species, undefined);
  assert.deepStrictEqual(C.statePhotoMap([files['fish-game.json']]), {fi1: ['Fff ggg', ''], fi2: ['', '']});
});

test('prep.js and levelfit.py refuse to write inside the repository', () => {
  const d = tmp();
  const r = spawnSync('node', [path.join(DIR, 'prep.js'), d, path.join(ROOT, 'rw5-export.json')], {encoding: 'utf8'});
  assert.notStrictEqual(r.status, 0);
  assert.match(r.stderr, /outside the repository/);
  const q = py([path.join(DIR, 'levelfit.py'), 'run', path.join(d, 'x.json'), path.join(ROOT, 'rw5-report.json')]);
  assert.strictEqual(q.status, 2);
  assert.match(q.stdout, /outside the repository/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'rw5-export.json')) && !fs.existsSync(path.join(ROOT, 'rw5-report.json')));
});

test('the rule of the acceptance test is declared once: levelfit.py RULE, the README and the note agree', () => {
  const num = k => Number(new RegExp(`'${k}': ([0-9.]+)`).exec(SRC)[1]);
  const rule = {
    min_answers: num('min_answers'),
    min_players: num('min_players'),
    alpha: num('alpha'),
    sd_floor: num('sd_floor'),
    correction: /'correction': '([^']+)'/.exec(SRC)[1]
  };
  assert.deepStrictEqual(rule, {min_answers: 100, min_players: 5, alpha: 0.05, sd_floor: 0.02, correction: 'step-down max-T'});
  for (const [name, text] of [
    ['README', README],
    ['note', NOTE]
  ]) {
    assert.match(text, /at least 5 players with at least 100 answers/i, name);
    assert.match(text, /one-sided 5%/, name);
    assert.match(text, /step-down max-T/, name);
    assert.match(text, /Westfall/, name);
    assert.match(text, /0\.02/, name);
  }
  const P = JSON.parse(fs.readFileSync(path.join(DIR, 'params.json'), 'utf8'));
  assert.deepStrictEqual(P.rule, rule, 'the committed parameters carry the rule they were decided under');
});

test('levelfit.py --check: the committed parameters agree with the repository, and a changed file fails', () => {
  const ok = py([path.join(DIR, 'levelfit.py'), '--check']);
  assert.strictEqual(ok.status, 0, ok.stdout + ok.stderr);
  const P = JSON.parse(fs.readFileSync(path.join(DIR, 'params.json'), 'utf8'));
  const d = tmp();
  const fails = (name, change, re) => {
    const Q = JSON.parse(JSON.stringify(P));
    change(Q);
    const f = path.join(d, name + '.json');
    fs.writeFileSync(f, JSON.stringify(Q));
    const r = py([path.join(DIR, 'levelfit.py'), '--check', f]);
    assert.strictEqual(r.status, 1, name + ': ' + r.stdout + r.stderr);
    assert.match(r.stdout, re, name);
  };
  const subject = Object.keys(P.subjects).find(s => P.subjects[s].levels.some(t => t.on));
  assert.ok(subject, 'a level is on in some subject (the units, at least)');
  const off = Q => Q.subjects[subject].levels.find(t => !t.on && t.test),
    on = Q => Q.subjects[subject].levels.find(t => t.on);
  // --check applies RULE again to the figures the decision rests on, kept at full precision in each recorded step:
  // [id, spread, the per-player gains, passes]. The figures of the levels are the reading of those, rounded.
  const entry = (Q, t) => Q.subjects[subject].selection[t.family].find(st => st.on === t.id).tested.find(e => e[0] === t.id);
  assert.ok(
    P.subjects[subject].levels.filter(t => t.test).every(t => t.test.players >= 5),
    'the levels tested carry their players'
  );
  {
    const e = entry(P, on(P));
    assert.strictEqual(e.length, 4);
    assert.ok(Array.isArray(e[2]) && e[2].length === on(P).test.players, 'one gain per tested player');
    assert.ok(
      e[2].some(x => String(x).replace(/^-?0\.0*/, '').length > 8),
      'the gains are kept at full precision, not rounded'
    );
  }
  // the gains of the level switched on, turned against it: the rule now fails it, the record says it passed
  fails(
    'gains-flipped',
    Q => {
      const e = entry(Q, on(Q));
      e[2] = e[2].map(x => -Math.abs(x) - 1e-4);
    },
    /recorded as passing, the rule gives failing/
  );
  // one gain moved: the reading (the mean gain, the p values) no longer follows from the recorded gains
  fails('reading-gain', Q => (on(Q).test.gain = 0), /the reading of .* is not what its recorded gains give/);
  fails('reading-p', Q => (on(Q).test.p_maxt = 0.5), /the reading of .* is not what its recorded gains give/);
  // a level switched on by hand, outside the recorded selection
  fails('by-hand', Q => ((off(Q).on = true), (off(Q).nodes = {x: [0, 0, 1]})), /off in the selection/);
  // a step that switches on a level it records as failing
  fails('fails-on', Q => (entry(Q, on(Q))[3] = false), /recorded as failing, the rule gives passing/);
  // a player label among the nodes
  fails('player', Q => (on(Q).nodes.D3 = [0.1, 0.01, 12]), /a player label/);
  // another rule than the tool's
  fails('rule', Q => (Q.rule.alpha = 0.2), /rule is not levelfit\.py RULE/);
  // no recorded selection
  fails('no-selection', Q => delete Q.subjects[subject].selection, /no recorded selection/);
  // a unit the registry does not hold
  fails(
    'unit',
    Q => (Q.subjects[subject].levels.find(t => t.id === 'unit').nodes['coral:genus:Nowhere'] = [0, 0.1, 3]),
    /not in data\/units\.json/
  );
  // two levels of one family switched on at one step, each passing on the same base
  fails(
    'two-at-once',
    Q => {
      const fam = Q.subjects[subject].levels.filter(t => t.family === 'lineage' && t.test);
      for (const t of fam) {
        Object.assign(t.test, {p: 0.001, p_maxt: 0.001 * fam.length, gain: 0.01});
        Object.assign(t, {on: true, why: 'held-out gain beyond chance', tau_joint: t.tau, nodes: {}});
      }
      assert.ok(fam.length >= 2, 'two lineage levels tested');
    },
    /off in the selection/
  );
  // no player data: the keys of the committed file are levels, units, taxa and tag values only
  assert.doesNotMatch(JSON.stringify(P), /"[DP]\d+(\||")/);
});

test('the time block (timefit.py): additive, its rule declared once, and --check applies the rule again to its recorded gains', () => {
  const TSRC = fs.readFileSync(path.join(DIR, 'timefit.py'), 'utf8');
  const P = JSON.parse(fs.readFileSync(path.join(DIR, 'params.json'), 'utf8'));
  // additive: read and written again, the file is the same byte for byte; without the time block, today's readers read
  // the file they read before, and --check accepts it
  const rt = py([path.join(__dirname, 'test_time.py')]);
  assert.strictEqual(rt.status, 0, rt.stderr);
  const o = JSON.parse(rt.stdout);
  assert.deepStrictEqual(o, {round_trip: true, without_time: true, check_without_time: [], subjects_timed: Object.keys(P.subjects).sort()});
  Object.values(P.subjects).forEach(R =>
    assert.deepStrictEqual(
      Object.keys(R).filter(k => k !== 'inert'),
      ['head', 'levels', 'selection', 'names', 'time']
    )
  );
  // the rule: timefit.py RULE, the file's time_rule and the README agree with the study's section 2.1
  assert.deepStrictEqual(P.time_rule, {
    min_answers: 100,
    min_players: 5,
    alpha: 0.05,
    correction: 'step-down max-T',
    min_enlarged: 10,
    families: {'time side': ['U', 'P'], 'time links': ['R', 'W', 'X'], 'enlarging side': ['EP'], 'enlarging links': ['E', 'EX']}
  });
  assert.match(TSRC, /'min_enlarged': 10,/);
  assert.match(TSRC, /maxt = LF\.maxt/, "the fit's own step-down max-T");
  assert.match(README, /## The time block/);
  for (const re of [
    /one-sided sign-flip test/,
    /step-down max-T/,
    /10 enlarged answers/,
    /at least 100 answers/,
    /goes back to Pierre \(Q2\)/
  ])
    assert.match(README.slice(README.indexOf('## The time block')), re);
  const coral = P.subjects.coral.time;
  const part = (Q, s, id) => Q.subjects[s].time.parts.find(t => t.id === id);
  assert.ok(coral.selection['time side'][0].tested[0][1].length === coral.tested_players, 'one gain per tested player');
  assert.ok(
    coral.selection['time side'][0].tested[0][1].some(x => String(x).replace(/^-?0\.0*/, '').length > 8),
    'the gains are kept at full precision'
  );
  assert.doesNotMatch(JSON.stringify(P), /"[DP]\d+(\||")/, 'no player label');
  const d = tmp();
  const fails = (name, change, re) => {
    const Q = JSON.parse(JSON.stringify(P));
    change(Q);
    const f = path.join(d, name + '.json');
    fs.writeFileSync(f, JSON.stringify(Q));
    const r = py([path.join(DIR, 'levelfit.py'), '--check', f]);
    assert.strictEqual(r.status, 1, name + ': ' + r.stdout + r.stderr);
    assert.match(r.stdout, re, name);
  };
  const entry = (Q, s, fam, k, id) => Q.subjects[s].time.selection[fam][k].tested.find(e => e[0] === id);
  // the unit's intensity, switched on at step 0: its gains turned against it, the rule now fails it
  fails(
    't-flipped',
    Q => (entry(Q, 'coral', 'time side', 0, 'U')[1] = entry(Q, 'coral', 'time side', 0, 'U')[1].map(x => -Math.abs(x) - 1e-4)),
    /coral time time side step 0 U: recorded as passing, the rule gives failing/
  );
  // a link that failed, switched on by hand
  fails('t-by-hand', Q => (part(Q, 'fish', 'R').on = true), /fish time time links R: on in the parts, off in the selection/);
  // its reading no longer what its gains give
  fails('t-reading', Q => (part(Q, 'coral', 'X').test.p_maxt = 0.01), /the reading of X is not what its recorded gains give/);
  // kappa marked not testable while the unit's intensity is on
  fails(
    't-testable',
    Q => {
      const st = Q.subjects.coral.time.selection['time links'][0];
      st.tested = st.tested.filter(e => e[0] !== 'X');
      st.not_testable = ['X'];
    },
    /the open parts are \['R', 'W', 'X'\]/
  );
  // the fish have one test player with 10 enlarged answers: nothing of the enlarging families may be tested
  fails(
    't-gate',
    Q => (Q.subjects.fish.time.selection['enlarging side'] = Q.subjects.coral.time.selection['enlarging side']),
    /fish time enlarging side: fewer than 5 test players with 10 enlarged answers/
  );
  // nodes for a part that is off; a player label; a unit the registry does not hold
  fails(
    't-nodes',
    Q => (part(Q, 'coral', 'P').nodes = {x: [0, 0.01, 3]}),
    /nodes are given for the intensity and propensity parts switched on/
  );
  fails('t-player', Q => (part(Q, 'coral', 'U').nodes.D3 = [0.1, 0.01, 12]), /a player label/);
  fails('t-unit', Q => (part(Q, 'coral', 'U').nodes['coral:genus:Nowhere'] = [0, 0.01, 3]), /not in data\/units\.json/);
  // another rule; a block fitted on other levels or other rows than the levels beside it
  fails('t-rule', Q => (Q.time_rule.min_enlarged = 5), /time_rule is not timefit\.py RULE/);
  fails('t-stale', Q => (Q.subjects.coral.time.levels = ['unit']), /run timefit\.py again/);
  fails('t-rows', Q => (Q.subjects.fish.time.log.last_row = 11816), /fish time: fitted on the rows/);
  // a subject the measure cannot tell with a part on
  fails('t-slug', Q => (part(Q, 'seaslug', 'U').on = true), /seaslug time: 0 tested players/);
});

test('levelfit.py run takes the machine slot before any fit, and --check does not (rule W24)', () => {
  const main = SRC.slice(SRC.indexOf('def main(argv):'));
  const guard = main.indexOf("slot.guard('tools/studies/ree395/rewrite-pr5/levelfit.py')");
  assert.ok(guard > 0, 'main calls tools/slot.py guard');
  assert.ok(guard > main.indexOf("argv[0] == '--check'") && guard > main.indexOf('return 1 if bad else 0'), 'after the --check path');
  assert.ok(guard > main.indexOf('outside_repo(out)'), 'after the arguments are checked');
  assert.ok(guard < main.indexOf('Q = q316()') && guard < main.indexOf('Q.Clock('), 'before the estimator and its clock');
  // the inert levels' run takes it the same way, once its arguments are checked
  const inert = SRC.slice(SRC.indexOf('def main_inert(argv):'), SRC.indexOf("if __name__ == '__main__':"));
  const ig = inert.indexOf("slot.guard('tools/studies/ree395/rewrite-pr5/levelfit.py')");
  assert.ok(ig > inert.indexOf('outside_repo(f)') && ig > inert.indexOf('the inert levels read the same rows'), 'inert: after its checks');
  assert.ok(ig < inert.indexOf('Q = q316()'), 'inert: before the estimator');
  assert.strictEqual((SRC.match(/slot\.guard\(/g) || []).length, 2, 'only on the run paths (run, inert)');
});

test('levelfit.py select: two levels carrying one signal, only one switches on; two signals, both; --check reads the recorded steps', () => {
  const r = py([path.join(__dirname, 'test_select.py')]);
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  for (const k of ['correlated', 'independent', 'gate'])
    assert.deepStrictEqual(o[k].check, [], k + ': --check accepts the steps select recorded');
  // the larger statistic fails the spread gate: the other level switches on at step 0, the first is tested again at
  // step 1, its adjusted p never below the second's; --check accepts the record
  assert.deepStrictEqual(o.gate.on, {'lin:A': false, 'lin:B': true});
  assert.deepStrictEqual(
    o.gate.steps.map(st => [st.on, st.tested.map(e => [e[0], e[3]])]),
    [
      [
        'lin:B',
        [
          ['lin:A', false],
          ['lin:B', true]
        ]
      ],
      [null, [['lin:A', false]]]
    ]
  );
  assert.ok(o.gate.p_maxt['lin:A'] >= o.gate.p_maxt['lin:B'] && o.gate.p_maxt['lin:B'] <= 0.05, JSON.stringify(o.gate.p_maxt));
  // a sheet script or one of its parts that names the parameters is caught
  assert.deepStrictEqual(o.scan.map(b => b.split(' ')[0]).sort(), ['tools/sync/Code.gs', 'tools/sync/src/made_up.gs']);
  // a rank one unit lacks is not the units' partition, even when it splits the others one node per unit; with a node
  // on every row, one to one, it is
  assert.deepStrictEqual(o.same, {missing: null, full: 'unit'});
  // perfectly correlated: both pass on the base, the better one switches on, the other is tested again on top of it
  assert.deepStrictEqual(o.correlated.on, {'lin:A': true, 'lin:B': false, 'lin:C': false});
  assert.deepStrictEqual(o.correlated.chosen, ['lin:A']);
  assert.deepStrictEqual(o.correlated.step, {'lin:A': 0, 'lin:B': 1, 'lin:C': 1});
  assert.ok(
    o.correlated.calls.some(([on, name]) => name === 'lin:B' && on.includes('lin:A')),
    'lin:B retested on top of lin:A'
  );
  // two signals: both on, the second on top of the first, its adjusted p never below the first's
  assert.deepStrictEqual(o.independent.chosen, ['lin:A', 'lin:D']);
  assert.deepStrictEqual(o.independent.on, {'lin:A': true, 'lin:D': true, 'lin:C': false});
  const I = o.independent;
  assert.ok(I.p_maxt['lin:A'] <= I.p_maxt['lin:D'] && I.p_maxt['lin:D'] <= 0.05, JSON.stringify(I.p_maxt));
  // every patterns of 10 players counted: the strongest level's own p is 1 / 1024, its adjusted p at least that
  assert.strictEqual(I.p['lin:A'], 1 / 1024);
  assert.ok(I.p_maxt['lin:A'] >= I.p['lin:A']);
  // the last open level: max-T over one level is its own sign-flip p
  assert.strictEqual(I.p_maxt['lin:C'], I.p['lin:C']);
});

test('levelfit.py max-T against Holm on simulated nested levels: less conservative with a real effect, its family-wise error held under the null', () => {
  const r = py([path.join(__dirname, 'test_maxt.py')]);
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  // a hand-made family: two identical levels and their opposite. Each level's own p is 1 / 8 (3 players); the largest
  // |t| is reached by 2 of 8 patterns, so max-T gives 1 / 4 to both identical levels, where Holm gives 3 / 8
  const [t, p, adj] = o.hand;
  assert.ok(Math.abs(t[0] - Math.sqrt(12)) < 1e-12 && t[0] === t[1] && t[2] === -t[0], JSON.stringify(t));
  assert.deepStrictEqual(p, [1 / 8, 1 / 8, 1]);
  assert.deepStrictEqual(adj, [1 / 4, 1 / 4, 1]);
  // nested levels with one real effect: max-T rejects more often than Holm, and its smallest adjusted p is never above
  // Holm's in nearly every family
  assert.ok(o.effect.maxt > o.effect.holm + 0.05, JSON.stringify(o.effect));
  assert.ok(o.effect.maxt_le_holm >= 0.95, JSON.stringify(o.effect));
  // the null: the family-wise error of max-T stays at the level (within three standard errors of the simulation),
  // Holm's is far under it (its conservatism under dependence), and so is that of the whole forward selection
  const se = Math.sqrt((o.alpha * (1 - o.alpha)) / o.reps.null);
  assert.ok(o.null.maxt <= o.alpha + 3 * se, JSON.stringify(o.null));
  assert.ok(o.null.holm < o.null.maxt, JSON.stringify(o.null));
  assert.ok(o.select_null <= o.alpha + 3 * Math.sqrt((o.alpha * (1 - o.alpha)) / o.reps.effect), String(o.select_null));
});

test(
  'levelfit.py on simulated answers: known spreads come back, a spread of 0 stays off, a real level switches on, noise does not',
  {skip: !sci && 'no numpy/scipy'},
  () => {
    const r = py([path.join(__dirname, 'test_check.py'), '12']);
    assert.strictEqual(r.status, 0, r.stderr);
    const o = JSON.parse(r.stdout);
    const covers = (t, x) => t.ci95[0] <= x && x <= t.ci95[1];
    // the fit recovers the spreads it was simulated from
    assert.ok(covers(o.unit, o.truth.unit) && Math.abs(o.unit.tau - o.truth.unit) < 0.4, 'unit: ' + JSON.stringify(o.unit));
    assert.ok(
      covers(o.species, o.truth.species) && Math.abs(o.species.tau - o.truth.species) < 0.4,
      'species: ' + JSON.stringify(o.species)
    );
    assert.ok(o.var_ok, "a node's variance is positive and within its level's spread");
    // a real level switches on: every sign pattern of 8 players counted, the gain positive for nearly all
    assert.deepStrictEqual([o.unit.on, o.species.on], [true, true]);
    assert.ok(o.species.gain > 0 && o.species.p <= 0.05 && o.species.better >= 7, JSON.stringify(o.species));
    // a level whose true spread is 0 (the families) stays off, and its interval reaches 0 or nearly
    assert.strictEqual(o.family.on, false);
    assert.ok(o.family.tau < 0.2 && o.family.ci95[0] < 0.05, JSON.stringify(o.family));
    // the acceptance test rejects a grouping drawn at random
    assert.strictEqual(o.noise.on, false);
    assert.ok(['spread at 0', 'held-out gain within chance'].includes(o.noise.why), o.noise.why);
    // nothing to estimate: the units' own partition, a single node
    assert.deepStrictEqual(o.skips, ['the same partition as unit', 'one node: nothing to estimate']);
    // the test's parts: the exact sign-flip p (1 / 2^5; a tie counts; seeded draws past 16 players), the rule
    assert.deepStrictEqual(o.sign.slice(0, 2), [1 / 32, 11 / 16]);
    assert.ok(o.sign[2] <= 0.0002);
    assert.deepStrictEqual(
      o.decide.map(x => x[0] + ': ' + x[1]),
      [
        'true: held-out gain beyond chance',
        'false: spread at 0',
        'false: the measure cannot tell',
        'false: held-out gain within chance',
        'false: held-out gain within chance'
      ]
    );
  }
);

test('observers.py: an iNaturalist observer by login, another photo by its credited source, anonymous ids, no special case', () => {
  const r = py([path.join(__dirname, 'test_observers.py')]);
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  // one batched request (rule C7), the logins asked only for the iNaturalist observations
  assert.deepStrictEqual(o.asked, ['https://api.inaturalist.org/v2/observations?id=11,12,13,14&per_page=200&fields=id,user.login']);
  assert.strictEqual(o.out.p1, o.out.p2, 'two observations of one observer, an URL and a bare id: one observer');
  assert.ok(o.same, 'the same login gives the same id at every run, whatever its case');
  assert.ok(o.out.p3 && o.out.p3 !== o.out.p1, "the admin's own photo: an observer like any other");
  assert.deepStrictEqual(o.sources, [
    ['source', 'A. Diver, via FishBase'],
    ['source', 'IMR lecture'],
    ['source', 'B. Writer / Some Book']
  ]);
  assert.ok(o.ids && o.no_login, 'ids only: no login and no credit in the map');
  assert.deepStrictEqual(o.counts, {photos: 8, no_record: 1, no_source: 0, inat: 3, inat_unanswered: 1, source: 3, observers: 5});
  assert.ok(!('p7' in o.out) && !('gone' in o.out), 'no record or no answer: no observer');
});

test('the inert levels: --check applies the rule again to their recorded gains, and a changed block fails', () => {
  const P = JSON.parse(fs.readFileSync(path.join(DIR, 'params.json'), 'utf8'));
  const inert = Object.keys(P.subjects).filter(s => P.subjects[s].inert);
  assert.deepStrictEqual(inert, Object.keys(P.subjects), 'every subject carries its inert levels');
  for (const s of inert) {
    const B = P.subjects[s].inert;
    assert.deepStrictEqual(B.log, P.log, s + ': the levels’ rows');
    assert.deepStrictEqual(
      B.base,
      P.subjects[s].levels.filter(t => t.on).map(t => t.id),
      s + ': on top of the levels on'
    );
    assert.deepStrictEqual(
      B.levels.map(t => t.id).filter(id => !id.startsWith('tag:')),
      ['fmt:find', 'observer']
    );
    for (const t of B.levels) if (!t.on) assert.ok(!t.nodes, s + ' ' + t.id + ': no node while off');
  }
  // no observer login: a node of the observer level is an anonymous id (observers.py), and none is given while it is off
  assert.doesNotMatch(JSON.stringify(P), /"(?!o:[0-9a-f]{12}")o:[^"]*"/);
  const d = tmp();
  const fails = (name, change, re) => {
    const Q = JSON.parse(JSON.stringify(P));
    change(Q);
    const f = path.join(d, name + '.json');
    fs.writeFileSync(f, JSON.stringify(Q));
    const r = py([path.join(DIR, 'levelfit.py'), '--check', f]);
    assert.strictEqual(r.status, 1, name + ': ' + r.stdout + r.stderr);
    assert.match(r.stdout, re, name);
  };
  const lv = (Q, s, id) => Q.subjects[s].inert.levels.find(t => t.id === id);
  const tested = (Q, s, id) => Q.subjects[s].inert.selection.photos.flatMap(st => st.tested).filter(e => e[0] === id && e[2]);
  const subj = inert.find(s => tested(P, s, 'observer').length);
  assert.ok(subj, 'the observer is tested over the players in some subject');
  // the observer switched on by hand: the recorded selection does not switch it on
  fails(
    'i-by-hand',
    Q => Object.assign(lv(Q, subj, 'observer'), {on: true, tau_joint: 0.3, nodes: {'o:0123456789ab': [0.1, 0.01, 5]}}),
    /inert photos observer: on in the levels, off in the selection/
  );
  // a login among the nodes
  fails(
    'i-login',
    Q => Object.assign(lv(Q, subj, 'observer'), {on: true, tau_joint: 0.3, nodes: {made_up_login: [0.1, 0.01, 5]}}),
    /not a format or an anonymous observer id/
  );
  // the gains moved: the reading no longer follows from them
  fails('i-gains', Q => tested(Q, subj, 'observer').forEach(e => (e[2] = e[2].map(x => x + 1))), /the reading of observer/);
  // another base, other rows, another guess
  fails('i-base', Q => (Q.subjects[subj].inert.base = []), /its base is not the levels on beside it/);
  fails('i-rows', Q => (Q.subjects[subj].inert.log = {...Q.log, last_row: 1}), /inert: fitted on/);
  fails('i-guess', Q => (Q.subjects[subj].inert.guess = 'computed'), /inert: guess/);
  // the Find the X's node lost while it has answers
  const fx = inert.find(s => P.subjects[s].inert.answers.find);
  assert.ok(fx, 'a subject has Find the X answers');
  fails('i-find', Q => (Q.subjects[fx].inert.find = null), /the Find the X node/);
});

test(
  'the inert levels on simulated answers: a planted observer spread and Find the X offset switch on, none planted stays off',
  {skip: !sci && 'no numpy/scipy'},
  () => {
    const r = py([path.join(__dirname, 'test_inert.py'), '7']);
    assert.strictEqual(r.status, 0, r.stderr);
    const o = JSON.parse(r.stdout);
    assert.deepStrictEqual([o.planted.observer.on, o.planted.find.on], [true, true], JSON.stringify(o.planted));
    assert.ok(o.planted.observer.test.better >= 7 && o.planted.observer.tau > 0.5, JSON.stringify(o.planted.observer));
    assert.ok(o.planted.find_node[0] < -0.5, 'the Find the X node finds the planted offset: ' + o.planted.find_node);
    assert.ok(o.planted.nodes.every(k => /^o:[0-9a-f]{12}$/.test(k)) && o.planted.nodes.length === 15, 'observer ids only');
    assert.deepStrictEqual([o.null.observer.on, o.null.find.on], [false, false], JSON.stringify(o.null));
    assert.ok(o.planted.answers.observed < o.planted.answers.all, 'a photo with no known observer takes nothing from it');
    for (const k of ['planted', 'null']) {
      assert.deepStrictEqual(o[k].check, [], k + ': check_inert accepts what run_inert recorded');
      assert.ok(o[k].check_flipped.length && o[k].check_base.length, k + ': and fails a changed copy');
    }
  }
);
