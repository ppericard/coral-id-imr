require('./slot.js').testGuard();
// The id contract (docs/reviews/2026-11-23-one-id-scheme.md §2.1 and §4 A1, REE-256 step 2): every unit has one id,
// <subject>:<rank>:<Key>, and core.js idParts, the alias tables and idUp / idDown map each subject's ids in use to it and back.
// Dormant: nothing calls them yet, so these tests read the content files and the functions, never the app.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js');

const ROOT = path.join(__dirname, '..'),
  J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')),
  {SUBJECTS, LEVELS, ID_RE, ID_RANKS, ID_ALIASES, idParts, idUp, idDown, spUnitId} = C;

// Every spelling the scheme must take, [subject, id before it]: a flat subject's keys, a tree subject's families and genera,
// and each of its species at both kinds of name, whether or not the subject builds that unit (SUBJECTS names).
function spellings() {
  const out = [];
  for (const S of SUBJECTS) {
    const D = J((S.replayed && S.replayed.file) || S.pool.files[0]);
    if (S.flat) {
      // (the ids in use before the scheme are the names; data.json keys a genus by its unit id and carries its name)
      [...Object.values(D.gen), ...Object.values((D.x || {}).gen || {})].forEach(r => out.push([S.id, r.name]));
      continue;
    }
    [...D.families, ...D.genera].forEach(x => out.push([S.id, x.id]));
    ['cn', 'sci'].forEach(k => D.species.forEach(s => out.push([S.id, spUnitId(k, s.id)])));
  }
  return out;
}
const ALL = spellings();

test('every unit of every subject has one id of the scheme: two colons, a known subject and rank, within the caps', () => {
  assert.ok(ALL.length > 2000, 'the three subjects are read: ' + ALL.length);
  assert.deepStrictEqual(
    [...new Set(ALL.map(x => x[0]))],
    SUBJECTS.map(S => S.id)
  );
  const seen = new Set(),
    low = new Set();
  for (const [subject, old] of ALL) {
    const id = idUp(old, subject),
      p = idParts(id);
    assert.ok(p, `${subject} ${old} -> ${id}`);
    assert.strictEqual(p.subject, subject, id);
    assert.strictEqual(id.split(':').length, 3, id);
    assert.ok(id.length <= 64 && p.subject.length <= 12 && p.rank.length <= 10 && p.key.length <= 40, id);
    assert.ok(!seen.has(id), 'no duplicate: ' + id);
    assert.ok(!low.has(id.toLowerCase()), 'no two ids equal but for case: ' + id);
    seen.add(id);
    low.add(id.toLowerCase());
  }
});

test('each subject keeps its own ids: no id in use before the scheme is two subjects units', () => {
  const by = new Map();
  for (const [subject, old] of ALL) by.set(old, (by.get(old) || new Set()).add(subject));
  assert.deepStrictEqual(
    [...by].filter(([, s]) => s.size > 1).map(([o]) => o),
    []
  );
});

test('each alias table is one to one over the ids in use: idDown(idUp(x)) is x, idUp is idempotent, the two forms differ by shape', () => {
  for (const [subject, old] of ALL) {
    const id = idUp(old, subject);
    assert.notStrictEqual(id, old, `${subject} ${old} is spelt again`);
    assert.strictEqual(idDown(id), old, `${id} gives back ${old}`);
    assert.strictEqual(idUp(id, subject), id, `idUp is idempotent on ${id}`);
    assert.strictEqual(idUp(id), id, `an id of the scheme passes whatever the subject asked`);
    assert.strictEqual(idParts(old), null, `${old} is told from an id of the scheme by its shape`);
    assert.strictEqual(idDown(old), old, `${old} passes idDown`);
  }
});

test('the informal sea slug species takes the key its scientific-name unit already has', () => {
  assert.strictEqual(idUp('s:x:goniobranchus-sp5', 'seaslug'), 'seaslug:species:xgoniobranchussp5');
  assert.strictEqual(idUp('sci:xgoniobranchussp5', 'seaslug'), 'seaslug:sciname:xgoniobranchussp5');
  assert.strictEqual(idDown('seaslug:species:xgoniobranchussp5'), 's:x:goniobranchus-sp5');
  assert.strictEqual(idDown('seaslug:sciname:xgoniobranchussp5'), 'sci:xgoniobranchussp5');
  // the named id's spelling is its alone: the rule never gives another old id that same id
  assert.strictEqual(idUp('s:xgoniobranchussp5', 'seaslug'), 's:xgoniobranchussp5');
  assert.strictEqual(idUp('s:x:goniobranchus-sp5', 'seaslug').length, 33, 'the longest id of the plan');
});

test('the spelling of the examples of the plan, by subject', () => {
  const E = {
    coral: [['Acropora', 'coral:genus:Acropora']],
    fish: [
      ['f:Damselfishes', 'fish:family:Damselfishes'],
      ['g:Naso', 'fish:genus:Naso'],
      ['s:s091', 'fish:species:s091'],
      ['sci:s091', 'fish:sciname:s091']
    ],
    seaslug: [
      ['f:Chromodorididae', 'seaslug:family:Chromodorididae'],
      ['sci:s119434', 'seaslug:sciname:s119434'],
      ['s:s119434', 'seaslug:species:s119434']
    ]
  };
  for (const [subject, rows] of Object.entries(E))
    for (const [old, id] of rows) {
      assert.strictEqual(idUp(old, subject), id);
      assert.deepStrictEqual(idParts(id), {subject, rank: id.split(':')[1], key: id.split(':')[2]});
    }
  // a blank subject is the subject of an unlabelled row, as the sheet reads it
  assert.strictEqual(idUp('Acropora'), 'coral:genus:Acropora');
  assert.strictEqual(idUp('Acropora', ''), 'coral:genus:Acropora');
  // an old id read under another subject is no unit of it
  assert.strictEqual(idUp('Acropora', 'fish'), 'Acropora');
  assert.strictEqual(idUp('f:Damselfishes', 'coral'), 'f:Damselfishes');
  assert.strictEqual(idUp('f:Damselfishes', 'nosuch'), 'f:Damselfishes');
});

test('what is no unit id passes unchanged: a level, a feat, a blank, a key with more than letters and digits', () => {
  for (const s of ['~level', '_basics', '_run', '', 'a b', 'x:y', 'f:', 'g:with-hyphen', '1abc', 'Acropora|Isopora', 'q'.repeat(41)]) {
    const subject = s.includes(':') ? 'fish' : 'coral';
    assert.strictEqual(idUp(s, subject), s, JSON.stringify(s));
    assert.strictEqual(idDown(s), s, JSON.stringify(s));
  }
  assert.strictEqual(idUp(null), '');
  assert.strictEqual(idUp(undefined, 'fish'), '');
  assert.strictEqual(idParts(null), null);
  assert.strictEqual(idParts(42), null);
  assert.strictEqual(idParts({}), null);
});

test('the shape: letters and digits, the caps of each part, exactly two colons, 64 characters at most', () => {
  const ok = s => ID_RE.test(s),
    sub = 'a' + 'b'.repeat(11),
    rank = 'c' + 'd'.repeat(9),
    key = 'K' + 'e'.repeat(39);
  assert.ok(ok(`${sub}:${rank}:${key}`) && `${sub}:${rank}:${key}`.length === 64, 'the longest id is 64 characters');
  assert.ok(!ok(`${sub}x:${rank}:${key}`), 'subject: 12 at most');
  assert.ok(!ok(`${sub}:${rank}x:${key}`), 'rank: 10 at most');
  assert.ok(!ok(`${sub}:${rank}:${key}x`), 'key: 40 at most');
  for (const bad of [
    'coral:genus',
    'coral:genus:A:B',
    ':genus:A',
    'coral::A',
    'coral:genus:',
    'Coral:genus:A',
    'coral:Genus:A',
    '1coral:genus:A',
    'coral:1genus:A',
    'coral:genus:1A',
    'coral:genus:A-B',
    'coral:genus:A_B',
    'coral:genus:A B',
    'coral:genus:Ä',
    'coral:genus:A\n',
    'coral:genus:a:b'
  ])
    assert.ok(!ok(bad), JSON.stringify(bad));
  for (const good of ['coral:genus:Acropora', 'x1:y2:Z3', 'fish:sciname:s091', 'a:b:c']) assert.ok(ok(good), good);
  // the contract adds the known subject and the known rank word
  assert.strictEqual(idParts('nosuch:genus:A'), null);
  assert.strictEqual(idParts('coral:nosuch:A'), null);
  assert.deepStrictEqual(
    idParts('coral:family:Acroporidae'),
    {subject: 'coral', rank: 'family', key: 'Acroporidae'},
    'a coral family, phase 2'
  );
});

test('the rank words are the levels of LEVELS, and every subject has its table', () => {
  assert.deepStrictEqual(Object.keys(ID_RANKS), Object.keys(LEVELS));
  assert.deepStrictEqual(Object.values(ID_RANKS), ['family', 'genus', 'species', 'sciname']);
  Object.entries(ID_RANKS).forEach(([k, w]) => assert.ok(/^[a-z][a-z0-9]{0,9}$/.test(w) && (k !== 'family' || LEVELS[k].rank === w), k));
  assert.deepStrictEqual(
    Object.keys(ID_ALIASES),
    SUBJECTS.map(S => S.id)
  );
  for (const S of SUBJECTS) {
    const A = ID_ALIASES[S.id];
    assert.ok(/^[a-z][a-z0-9]{0,11}$/.test(S.id), `${S.id}: a subject id the scheme can carry`);
    if (S.flat) assert.deepStrictEqual(A.rules, {'': S.rank}, `${S.id}: a flat subject has one level`);
    else assert.deepStrictEqual(A.rules, Object.fromEntries(Object.entries(LEVELS).map(([k, L]) => [L.pre, ID_RANKS[k]])), S.id);
    assert.strictEqual(new Set(Object.values(A.rules)).size, Object.keys(A.rules).length, `${S.id}: one prefix per rank word`);
    // a named id is one the rule cannot spell (its key is more than letters and digits), and takes a valid id
    for (const [old, id] of Object.entries(A.names)) {
      assert.ok(idParts(id), id);
      assert.ok(!ID_RE.test(idUpRule(S.id, old)), `${old}: the rule alone would have spelt it`);
    }
  }
});
// The rule alone, for a named id: its prefix swapped for the subject and the rank word, the rest as the key.
function idUpRule(subject, old) {
  const A = ID_ALIASES[subject],
    pre = Object.keys(A.rules).find(p => old.startsWith(p));
  return `${subject}:${A.rules[pre]}:${old.slice(pre.length)}`;
}

test('every id the content refers to (looks, sources, pairs, slates, calibration) is a unit that the scheme spells', () => {
  const D = J('data.json'),
    cur = J('curation.json'),
    cal = J('calibration-set.json'),
    gens = Object.values({...D.gen, ...D.x.gen}),
    ids = {coral: new Set(gens.map(g => g.name))}, // (the ids in use before the scheme: the names; data.json keys them by unit id)
    pick = r => (Array.isArray(r) ? r[0] : r),
    refs = {
      coral: [
        ...gens.flatMap(g => (g.look || []).map(C.idDown)),
        ...gens.flatMap(g => Object.keys(g.lsrc || {}).map(C.idDown)),
        ...Object.keys(cur.mont || {}).flatMap(k => k.split('|')),
        ...Object.keys(cal.coral || {}).map(C.idDown), // (written in the scheme since step 6c: read as the names the lists below are)
        ...C.BENTHIC,
        ...C.BONUS,
        ...Object.keys(cur.genera || {})
      ]
    },
    species = {};
  for (const s of ['fish', 'seaslug']) {
    const F = J(s + '.json'),
      cc = cur[s] || {};
    ids[s] = new Set([...F.families, ...F.genera].map(x => x.id));
    species[s] = new Set(F.species.map(x => x.id));
    refs[s] = [
      ...F.families.flatMap(f => [...(f.look || []).map(pick), ...Object.keys(f.lsrc || {})]),
      ...F.genera.flatMap(g => [...(g.look || []).map(pick), ...(g.dlook || []), ...Object.keys(g.lsrc || {})]),
      ...F.species.flatMap(x => [x.family, x.genus].filter(Boolean)),
      ...Object.keys(cc.genera || {})
    ];
    // a species named by a look-alike pair or a species' look is a record id: its units are spUnitId's at each kind
    for (const id of [...(F.lookalikes || []).flatMap(p => [p.a, p.b]), ...F.species.flatMap(x => (x.look || []).map(pick))]) {
      assert.ok(species[s].has(id), `${s}: ${id} is no species`);
      for (const k of ['cn', 'sci']) assert.ok(idParts(idUp(spUnitId(k, id), s)), `${s} ${id} ${k}`);
    }
  }
  for (const [subject, list] of Object.entries(refs)) {
    assert.ok(list.length > 20, `${subject}: references read`);
    for (const id of new Set(list)) {
      assert.ok(ids[subject].has(id), `${subject}: ${id} is no unit`);
      assert.ok(idParts(idUp(id, subject)), `${subject}: ${id} has no id of the scheme`);
    }
  }
});
