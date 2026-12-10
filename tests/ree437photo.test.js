require('./slot.js').testGuard();
// REE-437, step 3 of the engine rewrite: the photo part of the offline fit (tools/studies/ree395/photo-part/): the
// loader's three keys (prep.js: the specimen, the photos shown, the hand-made Key groups) and the committed record's
// check (photofit.py --check, standard library only: the fit's rule applied again to the recorded gains). Made-up
// answers, devices and names only (rules D1, D2). The fit itself on made-up players: tests/ree437photofit.test.js.
// Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tools', 'studies', 'ree395', 'photo-part'),
  FIT = path.join(ROOT, 'tools', 'studies', 'ree395', 'rewrite-pr5'),
  PY = process.env.Q316_PYTHON || 'python3';
const P5 = require(path.join(FIT, 'prep.js')),
  PP = require(path.join(DIR, 'prep.js')),
  C = require(path.join(ROOT, 'core.js')),
  TT = require(path.join(ROOT, 'taxtree.js'));
const py = (args, opt = {}) => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 120000, ...opt});
const SRC = fs.readFileSync(path.join(DIR, 'photofit.py'), 'utf8'),
  LEVELFIT = fs.readFileSync(path.join(FIT, 'levelfit.py'), 'utf8'),
  README = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8'),
  NOTE = fs.readFileSync(path.join(ROOT, 'docs', 'reviews', '2026-12-10-engine-step3-photo-specimen-part.md'), 'utf8'),
  PARTS = path.join(DIR, 'parts.json');

test('prep.js: a row gets its specimen, its photos shown as one node, and the Key groups above its unit', () => {
  const INAT = 'https://www.inaturalist.org/observations/';
  const files = {
    'data.json': {
      gen: {
        Aaa: {
          views: {
            wide: [
              {f: 'a1', t: 'Aaa bbb', ct: 'Aaa bbb', o: INAT + '11'},
              {f: 'a2', t: 'Aaa bbb', o: INAT + '11'},
              {f: 'a3', t: 'Aaa', o: INAT + '12'},
              {f: 'a4', t: 'Aaa'}
            ]
          }
        },
        Mmm: {views: {wide: [{f: 'm1', t: 'Mmm ccc', o: 'colony-7'}]}}
      }
    },
    'tools/taxonomy.json': {lineage: {coral: {root: 1, nodes: {1: {name: 'R', rank: 'Phylum'}}, gen: {}}}},
    'data/coral-tree.json': {
      v: 1,
      views: {
        key: {
          nodes: [
            {id: 'k:1', name: '1 · A made-up group', rank: 'group'},
            {id: 'f:Fam', name: 'Fam', rank: 'family', up: 'k:1'},
            {id: 'Aaa', name: 'Aaa', rank: 'genus', up: 'f:Fam'},
            {id: 'k:none', name: 'No group'},
            {id: 'Mmm', name: 'Mmm', rank: 'genus', up: 'k:none'}
          ]
        }
      }
    }
  };
  const S = {
    C: {...C, gameOf: () => ['Aaa', 'Mmm'], unitIn: (s, id) => id, subjectOf: s => ({id: s})},
    A: {photoMeta: () => ({}), photoMetaFish: () => ({})},
    TT,
    rd: f => files[f] || null
  };
  const B = {cg: new Map(), l: new Map(), rv: new Map(), y: new Map()};
  const put = (r, shown, mode, photos, dev) => {
    B.cg.set(r, [shown, shown, '1', mode, photos]);
    B.l.set(r, ['Aaa Mmm Xxx Yyy']);
    B.rv.set(r, ['coral', 'genus', '', '', '']);
    B.y.set(r, [dev]);
  };
  put(2, 'Aaa', 'quiz', 'a1', 'raw-device-one'); // one photo: its observation, itself as the node
  put(3, 'Aaa', 'quiz', 'a2 a1', 'raw-device-one'); // two photos of one observation: one specimen, one set
  put(4, 'Aaa', 'quiz', 'a1 a3', 'raw-device-two'); // two observations shown together: no one specimen
  put(5, 'Aaa', 'quiz', 'a4', 'raw-device-two'); // a photo with no observation is its own
  put(6, 'Mmm', 'quiz', 'm1', 'raw-device-two'); // a colony named otherwise; a unit in no group
  put(7, 'Aaa', 'quiz|f', 'm1 a1', 'raw-device-one'); // a Find the X that logs two tiles: no photo-side key
  put(8, 'Aaa', 'quiz', 'zz9', 'raw-device-one'); // a photo no record holds: its own specimen
  const X = PP.addParts(P5.rowsOf(B, S), S);
  assert.ok(!JSON.stringify(X).includes('raw-device'), 'no raw device id leaves the loader');
  assert.deepStrictEqual(
    X.rows.map(r => [r.o, r.st]),
    [
      ['i11', 'a1'],
      ['i11', 'a1 a2'],
      ['', 'a1 a3'],
      ['a4', 'a4'],
      ['colony-7', 'm1'],
      ['', ''],
      ['zz9', 'zz9']
    ]
  );
  // every photo shown has a record today: not the Find the X with no tile, nor the photo no record holds
  assert.deepStrictEqual(
    X.rows.map(r => r.kn),
    [true, true, true, true, true, false, false]
  );
  // the Key groups from the unit up, every ranked node above it; a group with no rank is no node
  assert.deepStrictEqual(X.rows[0].key, {family: 'f:Fam', group: 'k:1'});
  assert.deepStrictEqual(Object.keys(X.rows[0].key), ['family', 'group'], 'from the unit up');
  assert.deepStrictEqual(X.rows[4].key, {});
  assert.deepStrictEqual(X.nodes['coral|k:1'], {name: '1 · A made-up group', rank: 'group'});
  assert.strictEqual(PP.keyTree(TT, null), null);
  assert.deepStrictEqual(PP.keyOf(TT, null, C, 'Aaa'), {}, 'a subject with no Key view has no group');
  // the specimen is the key of the state's photo memory (core.js obsKey), read from the core's own photo map
  const pm = C.statePhotoMap([files['data.json']]);
  assert.strictEqual(PP.specimenOf(C, pm, ['a2']), C.obsKey(INAT + '11', 'a2'));
});

test('the real Key views: every fish and sea slug unit of the path sits in a group, as does a coral genus of a lecture group', () => {
  const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const units = rd('data/units.json').units.filter(u => u.status === 'active');
  for (const s of ['fish', 'seaslug']) {
    const T = PP.keyTree(TT, rd(`data/${s}-tree.json`));
    const fam = units.filter(u => u.id.startsWith(s + ':family:'));
    assert.ok(fam.length > 20, s);
    fam.forEach(u => assert.deepStrictEqual(Object.keys(PP.keyOf(TT, T, C, u.id)), ['group'], u.id));
    const gen = units.find(u => u.id.startsWith(s + ':genus:'));
    assert.deepStrictEqual(Object.keys(PP.keyOf(TT, T, C, gen.id)), ['family', 'group'], gen.id);
  }
  const T = PP.keyTree(TT, rd('data/coral-tree.json'));
  assert.deepStrictEqual(Object.keys(PP.keyOf(TT, T, C, 'coral:genus:Acropora')), ['group']);
});

test('the fit knows the three levels, and the photo part has no rule of its own', () => {
  for (const f of ["name == 'obs'", "name == 'photo'", "name.startswith('key:')"]) assert.ok(LEVELFIT.includes(f), f);
  assert.ok(!/^RULE\s*=/m.test(SRC) && SRC.includes('L.RULE'), 'photofit.py reads levelfit.py RULE');
  // the note's declared gate (its section 1.4, committed before any row was read) is that rule: the record carries it,
  // and --check fails a record whose rule is not levelfit.py RULE (below)
  const rule = JSON.parse(fs.readFileSync(PARTS, 'utf8')).rule;
  assert.deepStrictEqual(rule, {min_answers: 100, min_players: 5, alpha: 0.05, sd_floor: 0.02, correction: 'step-down max-T'});
  const gate = NOTE.split('### 1.4')[1].split('### 1.5')[0];
  for (const w of ['at least 100 answers', 'fewer than 5 test', 'above 0.02 logits', 'step-down max-T, is at 5%'])
    assert.ok(gate.includes(w), w);
  assert.ok(README.includes('levelfit.py') && README.includes('parts.json'));
});

test('photofit.py --check: the committed record is what the rule gives; a changed copy fails', () => {
  const r = py([path.join(DIR, 'photofit.py'), '--check']);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const P = JSON.parse(fs.readFileSync(PARTS, 'utf8'));
  assert.ok(!/"[DP]\d+(\||")/.test(JSON.stringify(P)), 'no player label');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ree437-'));
  const bad = (name, change) => {
    const Q = JSON.parse(JSON.stringify(P));
    change(Q);
    const f = path.join(tmp, name + '.json');
    fs.writeFileSync(f, JSON.stringify(Q));
    const x = py([path.join(DIR, 'photofit.py'), '--check', f]);
    assert.strictEqual(x.status, 1, name + ': ' + x.stdout);
    return x.stdout;
  };
  const subs = Object.keys(P.subjects);
  assert.ok(subs.length, 'the record holds a subject');
  // each subject's block names the rows it was fitted on (two subjects may be judged on other rows)
  subs.forEach(s => assert.ok(P.subjects[s].log.tab === 'Answers' && P.subjects[s].log.first_row <= P.subjects[s].log.last_row, s));
  assert.match(
    bad('rows', Q => delete Q.subjects[subs[0]].log),
    /does not name the rows it was fitted on/
  );
  // the gains of a tested level turned around: the rule applied again no longer gives the recorded verdict
  const tested = subs.find(s => Object.values(P.subjects[s].selection).some(st => st.some(x => x.tested.some(e => e[2]))));
  if (tested)
    assert.match(
      bad('gains', Q =>
        Object.values(Q.subjects[tested].selection).forEach(st =>
          st.forEach(x => x.tested.forEach(e => e[2] && (e[2] = e[2].map(g => (e[3] ? -Math.abs(g) - 1e-4 : Math.abs(g) + 0.05)))))
        )
      ),
      /the rule gives|the rule switches on|not what its recorded gains give/
    );
  assert.match(
    bad('base', Q => (Q.subjects[subs[0]].base = ['nothing'])),
    /is not the levels on in params\.json/
  );
  assert.match(
    bad('rule', Q => (Q.rule.alpha = 0.5)),
    /rule is not levelfit\.py RULE/
  );
  assert.match(
    bad('level', Q => (Q.subjects[subs[0]].levels.find(t => t.family === 'below').id = 'tag:view')),
    /levels below the unit are not/
  );
  // a level on in a subject under the gate: a subject with a level on recorded with 3 test players, or a level
  // switched on in a subject the gate left out
  const passed = subs.find(s => P.subjects[s].levels.some(t => t.on)),
    under = subs.find(s => P.subjects[s].verdict);
  assert.ok(passed || under, 'the record holds a level on, or a subject under the gate');
  assert.match(
    bad('gate', Q => {
      if (passed) return Object.assign(Q.subjects[passed], {tested_players: 3, verdict: 'the measure cannot tell'});
      const t = Q.subjects[under].levels.find(x => x.family === 'below');
      t.on = true;
      t.nodes = {x1: [0.1, 0.01, 3]};
    }),
    /on under the gate/
  );
  // a node's variance the fit cannot give: negative, or far above its level's spread for a node of one answer
  // (levelfit.py node_bad: under a guess a right answer can take a little curvature away, never this much)
  if (passed) {
    const node = (Q, v) => {
      const t = Q.subjects[passed].levels.find(x => x.on && x.tau_joint > 0.1);
      t.nodes[Object.keys(t.nodes)[0]] = v;
    };
    assert.match(
      bad('variance', Q => node(Q, [0.1, 9, 1])),
      /a variance within the level's spread/
    );
    assert.match(
      bad('negative', Q => node(Q, [0.1, -0.01, 1])),
      /a variance within the level's spread/
    );
    // and the record's own nodes of one or two answers, a few of them just above the spread squared, pass (the check above)
    const t = P.subjects[passed].levels.find(x => x.on && x.tau_joint > 0.1);
    assert.ok(
      Object.values(t.nodes).some(v => v[1] > t.tau_joint ** 2),
      'the record holds a node wider than its prior'
    );
  }
  fs.rmSync(tmp, {recursive: true, force: true});
});
