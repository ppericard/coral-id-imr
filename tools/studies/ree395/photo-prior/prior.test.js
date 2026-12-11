require('../../../../tests/slot.js').testGuard();
// REE-494: the descriptor prior of the offline fit (tools/studies/ree395/photo-prior/): the loader's descriptors
// (prep.js: each photo's ease, tags, view, quality and crop, centred on its list; a question's mean over its photos)
// and the committed record's check (priorfit.py --check, standard library only: the fit's rule applied again to the
// recorded gains). Made-up photos, answers and players only (rules D1, D2). The fit itself on made-up players:
// priorfit.test.js. Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..', '..'),
  DIR = __dirname,
  PY = process.env.Q316_PYTHON || 'python3';
const PR = require(path.join(DIR, 'prep.js')),
  P5 = require(path.join(DIR, '..', 'rewrite-pr5', 'prep.js')),
  PP = require(path.join(DIR, '..', 'photo-part', 'prep.js')),
  C = require(path.join(ROOT, 'core.js')),
  A = require(path.join(ROOT, 'analysis.js')),
  TT = require(path.join(ROOT, 'taxtree.js'));
const py = (args, opt = {}) => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 120000, ...opt});
const PRIOR = path.join(DIR, 'prior.json');
const near = (a, b) => Math.abs(a - b) < 1e-6;
// The seven judged tags, in the code's order (judging/GRID.md "The code").
const TAGS = ['pose', 'whole', 'light', 'colour', 'clarity', 'size', 'count'];

// Made-up content files: one fish list of three judged photos, one coral genus of three photos (one cropped, one not
// rated).
const files = {
  'fish-game.json': {
    photos: {
      t01: [
        {f: 'f1', t: 'Aaa bbb', e: 5, jt: 'p1g0sl1'},
        {f: 'f2', t: 'Aaa bbb', e: 3, jt: 'o1g1sm1', cr: [0, 0, 1, 1]},
        {f: 'f3', t: 'Aaa bbb', e: 1, jt: 'o0d1bs1w'},
        {f: 'f4', t: 'Aaa bbb'}
      ]
    }
  },
  'data.json': {
    gen: {
      Ccc: {
        views: {
          wide: [{f: 'c1', t: 'Ccc'}, {f: 'c2', t: 'Ccc'}],
          macro: [{f: 'c3', t: 'Ccc'}]
        }
      }
    }
  },
  'curation.json': {quality: {c1: 3, c3: 1}, crop: {c2: [0, 0, 1, 1]}},
  'quality.json': {q: {}},
  'tools/taxonomy.json': {lineage: {coral: {root: 1, nodes: {1: {name: 'R', rank: 'Phylum'}}, gen: {}}, fish: {root: 1, nodes: {1: {name: 'R', rank: 'Phylum'}}, gen: {}}}}
};
const S = {
  C: {...C, gameOf: () => ['Ccc'], unitIn: (s, id) => id, subjectOf: s => ({id: s})},
  A: {...A, photoMetaFish: () => ({})},
  TT,
  rd: f => files[f] || null
};

test('prep.js: a photo carries its ease, its seven tags, its view, its quality and its crop, centred on its list', () => {
  const D = PR.described(S);
  // the columns are the core's own (core.js statePhotoDesc, what the game and the replays read)
  assert.deepStrictEqual(D.raw.f2, C.statePhotoDesc(files['fish-game.json'].photos.t01[1]));
  assert.deepStrictEqual([D.raw.f2.ease, D.raw.f2['pose=o'], D.raw.f2['size=m'], D.raw.f2.cropped], [-3, 1, 1, 1]);
  assert.deepStrictEqual(D.raw.f4, {}, 'a record without ease or tags describes nothing');
  assert.strictEqual(D.list.f1, 'fish|t01');
  assert.deepStrictEqual(D.raw.c1, {'view=wide': 1, 'quality=3': 1, cropped: 0});
  assert.deepStrictEqual(D.raw.c2, {'view=wide': 1, cropped: 1}, 'a coral not rated has no quality');
  assert.strictEqual(D.list.c3, 'coral|Ccc');
  const Z = PR.centred(D);
  // the ease counted against, on the list's mean (3): the easiest photo is 2 points under it
  assert.ok(near(Z.f1.ease, -2) && near(Z.f2.ease, 0) && near(Z.f3.ease, 2));
  // one column per value of a tag: 1 for the photo's own, 0 for the others, each less the value's share of the list
  assert.ok(near(Z.f1['pose=p'], 2 / 3) && near(Z.f1['pose=o'], -2 / 3) && near(Z.f2['pose=o'], 1 / 3));
  assert.ok(near(Z.f3['size=s'], 2 / 3) && near(Z.f3['size=l'], -1 / 3) && near(Z.f3['whole=0'], 2 / 3));
  assert.ok(near(Z.f2.cropped, 1 - 1 / 3), 'the crop is centred over the photos of the list that describe something');
  assert.deepStrictEqual(Z.f4, {}, 'and a photo that describes nothing has no column');
  for (const f of ['f1', 'f2', 'f3'])
    for (const t of TAGS)
      assert.ok(near(Object.keys(Z[f]).filter(k => k.startsWith(t + '=')).reduce((s, k) => s + Z[f][k], 0), 0), f + ' ' + t);
  assert.ok(near(Z.c3['view=macro'], 2 / 3) && near(Z.c1['quality=3'], 1 / 2) && near(Z.c1['quality=1'], -1 / 2));
  assert.ok(!Object.keys(Z.c2).some(k => k.startsWith('quality=')));
  // a list's columns sum to 0 over its photos: the prior never moves its unit
  for (const k of ['ease', 'pose=o', 'cropped']) assert.ok(near(['f1', 'f2', 'f3'].reduce((s, f) => s + (Z[f][k] || 0), 0), 0), k);
});

test('prep.js: a question takes the mean of its photos, and a photo without a descriptor falls back to its list', () => {
  const Z = PR.centred(PR.described(S));
  const one = PR.questionZ(Z, ['f1']);
  assert.strictEqual(one.zn, 1);
  assert.strictEqual(one.z.ease, -2);
  assert.ok(!('colour=1' in PR.questionZ(Z, ['c1']).z));
  const two = PR.questionZ(Z, ['c1', 'c3']);
  assert.strictEqual(two.zn, 2);
  assert.ok(near(two.z['view=macro'], (2 / 3 - 1 / 3) / 2));
  // a photo no record holds counts 0: half of the other's value
  const half = PR.questionZ(Z, ['f1', 'gone']);
  assert.deepStrictEqual([half.zn, half.z.ease], [1, -1]);
  assert.deepStrictEqual(PR.questionZ(Z, ['gone']), {z: {}, zn: 0});
  assert.deepStrictEqual(PR.questionZ(Z, []), {z: {}, zn: 0});
});

test('prep.js: the rows of the fit get z, zn and the ease their photos share', () => {
  const B = {cg: new Map(), l: new Map(), rv: new Map(), y: new Map()};
  const put = (r, s, shown, photos) => {
    B.cg.set(r, [shown, shown, '1', 'quiz', photos]);
    B.l.set(r, ['Aaa Ccc Xxx Yyy']);
    B.rv.set(r, [s, s === 'fish' ? 'family' : 'genus', '', '', '']);
    B.y.set(r, ['raw-device-one']);
  };
  put(2, 'fish', 'Aaa', 'f3');
  put(3, 'coral', 'Ccc', 'c1 c3');
  put(4, 'fish', 'Aaa', 'gone');
  const X = PR.addDesc(PP.addParts(P5.rowsOf(B, S), S), S);
  assert.deepStrictEqual(
    X.rows.map(r => [r.zn, r.e || 0, Object.keys(r.z).length > 0]),
    [
      [1, 1, true],
      [2, 0, true],
      [0, 0, false]
    ]
  );
  assert.strictEqual(X.rows[0].z.ease, 2);
  assert.ok(!JSON.stringify(X).includes('raw-device'));
});

test('the real content files: every fish and sea slug photo in play carries the ease and the seven tags', () => {
  const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const cov = PR.coverage({C, A, rd: f => (fs.existsSync(path.join(ROOT, f)) ? rd(f) : null)});
  for (const s of ['fish', 'seaslug']) {
    const n = cov[s].photos,
      sum = k => Object.values(cov[s].values[k] || {}).reduce((a, b) => a + b, 0);
    assert.ok(n > 1000, s);
    for (const k of ['ease', ...TAGS]) assert.strictEqual(sum(k), n, s + ' ' + k);
  }
  assert.deepStrictEqual(Object.keys(cov.coral.values).sort(), ['cropped', 'quality', 'view']);
});

test('priorfit.py --check: the committed record is what the rule gives; a changed copy fails', t => {
  if (!fs.existsSync(PRIOR)) return t.skip('no record yet');
  const r = py([path.join(DIR, 'priorfit.py'), '--check']);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const P = JSON.parse(fs.readFileSync(PRIOR, 'utf8'));
  assert.ok(!/"[DP]\d+(\||")/.test(JSON.stringify(P)), 'no player label');
  assert.deepStrictEqual(P.rule, {min_answers: 100, min_players: 5, alpha: 0.05, sd_floor: 0.02, correction: 'step-down max-T'});
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ree494-'));
  const bad = (name, change) => {
    const Q = JSON.parse(JSON.stringify(P));
    change(Q);
    const f = path.join(tmp, name + '.json');
    fs.writeFileSync(f, JSON.stringify(Q));
    const x = py([path.join(DIR, 'priorfit.py'), '--check', f]);
    assert.strictEqual(x.status, 1, name + ': ' + x.stdout);
    return x.stdout;
  };
  const s = Object.keys(P.subjects).find(k => P.subjects[k].tested_players >= 5);
  assert.ok(s, 'a subject past the gate');
  // a recorded test turned around: the rule, applied again, no longer gives the recorded verdict
  assert.match(
    bad('flipped', Q =>
      Q.subjects[s].selection['photo part'].forEach(st =>
        st.tested.forEach(e => {
          if (e[2]) e[2] = e[3] ? e[2].map(x => -Math.abs(x) - 1e-4) : e[2].map(x => Math.abs(x) + 0.05);
        })
      )
    ),
    /recorded as|switches on|the reading of/
  );
  assert.match(
    bad('base', Q => (Q.subjects[s].base = ['nothing'])),
    /is not the levels on in params.json/
  );
  assert.match(
    bad('levels', Q => Q.subjects[s].levels.reverse()),
    /its levels are not/
  );
  assert.match(
    bad('rule', Q => (Q.rule.alpha = 0.5)),
    /rule is not levelfit.py RULE/
  );
  fs.rmSync(tmp, {recursive: true, force: true});
});
