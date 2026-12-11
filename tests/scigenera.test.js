require('./slot.js').testGuard();
// The fish scientific genera (app.js treeGenera, sciOpen, UNITS fish sets sci; docs/FISH_PATH.md "Levels"): offered to
// everyone once a family is at Advanced, a family's genera from its Advanced; for a player at IMR, the genera the IMR
// course names alone come without the offer from their family's Open Water, Naso only of the surgeonfishes; a photo of
// another genus keeps its family as the answer.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  block = require('./block.js'),
  {load} = require('./load.js');
const C = require('../core.js');
const ROOT = path.join(__dirname, '..'),
  src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  json = f => JSON.parse(src(f));
const F = json('fish.json'),
  PH = json('fish-photos.json'),
  APP = src('app.js');

// treeGenera and sciOpen as app.js has them, on the real fish.json; LV_AT as model.js has it.
// core.js, as the app has it (the card photo, the fish score's tree, the species units)
const ctx = {
  DOM: {EX: 0.9},
  easyCover: C.easyCover,
  treeScoreTree: C.treeScoreTree,
  treeSpUnits: C.treeSpUnits,
  treeGenSets: C.treeGenSets,
  rankWeights: C.rankWeights,
  ORG: C.ORG
};
vm.createContext(ctx);
vm.runInContext(
  [
    block(src('model.js'), 'const LV_AT = ', '\n', {through: 1, file: 'model.js'}),
    block(APP, 'function treeGenera(X, F) {', '\n}\n', {through: 1, file: 'app.js'}),
    block(APP, 'function sciOpen(L, score, met, imr, hand) {', '\n}\n', {through: 1, file: 'app.js'}),
    'this.treeGenera = treeGenera; this.sciOpen = sciOpen; this.LV_AT = LV_AT;'
  ].join('\n'),
  ctx
);
const X = ctx.treeGenera(C.treeGen(F, C.treePhotos(PH.photos, C.treeGameRead(json('fish-game.json')).photos, null)), F); // the photos in play
ctx.GX = n => X.gen[n];
const fam = n => X.gen[n].parent,
  // scores: family -> score; met: the genera already met
  plain = x => JSON.parse(JSON.stringify(x)), // out of the vm's realm, for deepStrictEqual
  open = (scores, imr, met = []) =>
    plain(
      ctx.sciOpen(
        X.sci,
        n => scores[n] || 0,
        n => met.includes(n),
        imr
      )
    );

test('the IMR genera: those an IMR sub-entry names alone, Naso alone of the surgeonfishes (Q220)', () => {
  const imrg = plain(X.sci.filter(n => X.gen[n].imrg).sort());
  assert.deepStrictEqual(imrg, ['g:Amphiprion', 'g:Chromis', 'g:Dascyllus', 'g:Heniochus', 'g:Naso', 'g:Pomacentrus']);
  ['g:Acanthurus', 'g:Ctenochaetus', 'g:Zebrasoma'].forEach(n => assert.ok(X.gen[n].imrName && !X.gen[n].imrg, n));
  // the first-meeting card: its IMR cues and slide (Anemonefish has no cues: its species, with its slide)
  assert.strictEqual(X.gen['g:Chromis'].tl, 'ID tips (IMR, Chromis, slide 8)');
  assert.strictEqual(X.gen['g:Heniochus'].tl, 'ID tips (IMR, Bannerfish, slides 13, 23)');
  // the card's common name, right after the scientific name (quiz.js introCard, app.js unitCname): fish.json common
  assert.strictEqual(X.gen['g:Heniochus'].cname, 'Bannerfishes');
  assert.ok(!X.gen['g:Amphiprion'].qt && X.gen['g:Amphiprion'].tl === 'Its species here (IMR, Anemonefish, slide 22)');
  // a genus with a presentation and no marks (tools/fish_genus_marks.json none: Abudefduf) keeps its species line
  assert.ok(X.gen['g:Abudefduf'].tl === 'Its species here' && X.gen['g:Abudefduf'].plain);
});

test('everyone: a family’s genera from its Advanced, not its Open Water (Pierre, 2026-11-08)', () => {
  assert.deepStrictEqual(open({'f:Damselfishes': 0.6}, false), {auto: [], units: []});
  const o = open({'f:Damselfishes': 0.8}, false);
  assert.ok(o.units.length > 4 && o.units.every(n => fam(n) === 'f:Damselfishes') && o.units.includes('g:Chromis'));
  assert.deepStrictEqual(o.auto, []);
  // a genus already met stays in, whatever its family's score now
  assert.deepStrictEqual(open({'f:Damselfishes': 0.3}, false, ['g:Abudefduf']).units, ['g:Abudefduf']);
  // the set wired to it: units and the offer at Advanced
  const set = block(APP, "k: 'sci',", 'page: false', {file: 'app.js'});
  assert.ok(/sciOpen\(/.test(set) && /due: [^\n]*>= LV_AT\[1\]/.test(set) && !/LV_AT\[0\]/.test(set), 'the offer at Advanced');
});

test('an IMR player: the IMR genera from their family’s Open Water, without the offer (Q219), Naso only (Q220)', () => {
  assert.deepStrictEqual(open({'f:Damselfishes': 0.4, 'f:Surgeonfishes': 0.45}, true), {auto: [], units: []});
  const o = open({'f:Damselfishes': 0.5, 'f:Surgeonfishes': 0.6, 'f:Butterflyfishes': 0.7}, true);
  assert.deepStrictEqual(o.auto.sort(), ['g:Amphiprion', 'g:Chromis', 'g:Dascyllus', 'g:Heniochus', 'g:Naso', 'g:Pomacentrus']);
  assert.deepStrictEqual(o.units, [], 'the other genera wait for Advanced and the offer');
  // at Advanced, the rest of the family's genera are offered (decision 1); the IMR genera are never in the offer
  const a = open({'f:Damselfishes': 0.85, 'f:Surgeonfishes': 0.85}, true);
  assert.ok(a.units.includes('g:Abudefduf') && a.units.includes('g:Acanthurus') && !a.units.some(n => X.gen[n].imrg));
  assert.ok(a.auto.includes('g:Naso') && !a.auto.includes('g:Acanthurus'));
});

test('bonusList: a set’s auto units play whatever the set’s state, each once', () => {
  const run = (Q, sets) => {
    const c = {Q, SETS: () => sets};
    vm.createContext(c);
    vm.runInContext(
      // a set's auto and units, views of the state version (app.js setAuto, setUnits): their computations here
      block(APP, 'const setAuto = ', '\n', {through: 1, file: 'app.js'}) +
        block(APP, 'const setUnits = ', '\n', {through: 1, file: 'app.js'}) +
        block(APP, 'const autoOf = ', '\n', {through: 1, file: 'app.js'}) +
        block(APP, 'const bonusCalc = ', '\n', {through: 1, file: 'app.js'}) +
        '\nthis.r = bonusCalc();', // the view of the state version (app.js stateView, bonusList): its computation
      c
    );
    return plain(c.r);
  };
  const S = {k: 'sci', units: () => ['g:A', 'g:B'], auto: () => ['g:B', 'g:N']};
  assert.deepStrictEqual(run({}, [S]), ['g:B', 'g:N']);
  assert.deepStrictEqual(run({sci: false}, [S]), ['g:B', 'g:N']);
  // turned off on the What I learn card (sciO, Q404 A): its auto units stop too
  assert.deepStrictEqual(run({sci: false, sciO: true}, [S]), []);
  assert.deepStrictEqual(run({sci: true}, [S]), ['g:A', 'g:B', 'g:N']);
  assert.deepStrictEqual(run({bon: true}, [{k: 'bon', units: () => ['X']}]), ['X']);
});

test('a photo of another genus keeps its family as the answer (Q221): every genus photo is in its family’s photos', () => {
  ['g:Abudefduf', 'g:Chaetodon', 'g:Acanthurus', 'g:Naso'].forEach(n => {
    const fw = new Set(X.gen[fam(n)].views.wide.map(p => p.f));
    assert.ok(X.gen[n].views.wide.length && X.gen[n].views.wide.every(p => fw.has(p.f)), n);
    assert.strictEqual(X.gen[n].rank, 'genus');
    assert.ok(!X.gen[fam(n)].rank, 'the family question stays among families');
  });
  assert.strictEqual(fam('g:Naso'), 'f:Surgeonfishes');
});

test('the back card: once, to a player who turned the set on under its earlier rules (Pierre, 2026-11-08)', () => {
  const due = Q => {
    const c = {Q, SETS: () => [{k: 'sci', rv: 1, back: {}}, {k: 'bon'}]};
    vm.createContext(c);
    vm.runInContext(block(src('quiz.js'), 'const bonusBackDue = ', '\n', {through: 1, file: 'quiz.js'}) + '\nthis.r = bonusBackDue();', c);
    return c.r ? c.r.k : null;
  };
  assert.strictEqual(due({sci: true, sciT: 1}), 'sci', 'on before the change: asked');
  assert.strictEqual(due({sci: true, sciV: 1}), null, 'a choice made under the new rules (either answer): never again');
  assert.strictEqual(due({sci: false}), null, 'turned off by the player: not asked');
  assert.strictEqual(due({}), null, 'never turned on: not asked');
  assert.strictEqual(due({bon: true}), null, 'a set with no back card');
  // either answer records the rules it was made under, and the merge carries it with the choice
  assert.ok(block(APP, 'function bonusSet(', '\n}\n', {file: 'app.js'}).includes("(Q[k + 'V'] = S.rv)"));
  assert.ok(src('sync.js').includes("['N', 'A', 'V', 'H', 'O'].forEach("), 'synced with the choice');
});

test('imrSaid: anyone who ever answered "I\u2019m at IMR" (Pierre, 2026-11-08, Q227), the history or the fallback trail', () => {
  // Read from the stored record directly (a store alone), and through sync.js keptBy (the storage read once,
  // tests/kept.test.js) with KEPT_CHECK on: the same answer.
  const said = rec => {
    const run = c => {
      vm.createContext(c);
      vm.runInContext(
        block(src('model.js'), 'const imrOf = o =>', '// Families met first', {file: 'model.js'}) + '\nthis.r = imrSaid();',
        c
      );
      return c.r;
    };
    const base = {SUBJ: {id: 'fish'}, startKey: C.startKey, startEventsOf: C.startEventsOf},
      plain = run({...base, store: {get: k => (k === 'reefid-sync-fish-start' ? rec : null)}}),
      pg = require('./kept.js').keptPage({check: true});
    if (rec !== null) pg.store.set('reefid-sync-fish-start', rec);
    const kept = run({...base, store: pg.store, keptBy: pg.keptBy});
    assert.strictEqual(kept, plain, 'kept as read directly');
    return plain;
  };
  const ev = (...h) => C.startNorm({h});
  assert.strictEqual(said(null), false, 'never asked');
  assert.strictEqual(said(ev(['imr', 0, 1, 'card'])), true, 'at IMR');
  assert.strictEqual(said({c: 'imr', t: 1, at: 0, via: 'card'}), true, 'a record from before the history');
  assert.strictEqual(said(ev(['new', 0, 1, 'card'])), false);
  assert.strictEqual(said(ev(['imr', 0, 1, 'card'], ['know', 60, 2, 'fallback'])), true, 'moved up by the fallback card: still');
  assert.strictEqual(said(ev(['imr', 0, 1, 'card'], ['new', 5, 2, 'tour'])), true, 'changed since: once is enough');
  assert.strictEqual(said(ev(['know', 0, 1, 'card'], ['imr', 9, 2, 'tour'], ['know', 60, 3, 'fallback'])), true);
  assert.strictEqual(said(ev(['know', 0, 1, 'card'], ['know', 60, 2, 'fallback'])), false);
  assert.strictEqual(said(ev(['imr', 0, 1, 'inferred'])), false, 'inferred: never clicked');
  // the fallback trail alone (fb '<answer>-<dir>': a card shown on an imr answer) recovers it
  const hi = ['imr', 'hi'].join('-'); // the fallback card shown on an imr answer, its direction 'hi'
  assert.strictEqual(said({...ev(['know', 60, 2, 'fallback']), fb: {[hi]: [60, 2]}}), true, 'fb on an imr answer');
  assert.strictEqual(said({...ev(['know', 0, 1, 'card']), fb: {'know-lo': [40, 2]}}), false);
  // kept across devices: the union of two records holds the imr answer whichever came last
  assert.strictEqual(said(C.startUnion(ev(['imr', 0, 1, 'card']), ev(['know', 0, 5, 'card']))), true, 'merged');
});

test('no subject makes a level-change proposal: the fallback check went with the level question (REE-475)', () => {
  const units = block(APP, 'const UNITS = {', '\n};\n', {file: 'app.js'});
  assert.ok(!/startFb/.test(units), 'no per-subject switch left for a card that no longer exists');
});

test('Q240: turned on by hand before Advanced, a family’s genera from its Open Water (Pierre, 2026-11-08)', () => {
  const hand = (scores, imr) =>
    plain(
      ctx.sciOpen(
        X.sci,
        n => scores[n] || 0,
        () => false,
        imr,
        true
      )
    );
  assert.ok(hand({'f:Damselfishes': 0.6}, false).units.includes('g:Abudefduf'), 'on by hand: from Open Water');
  assert.deepStrictEqual(hand({'f:Damselfishes': 0.4}, false).units, [], 'not under Open Water');
  assert.deepStrictEqual(open({'f:Damselfishes': 0.6}, false).units, [], 'by the offer: still Advanced');
  // the flag: on by hand while no family is at Advanced (S.due false), synced with the choice; the offer never sets it
  const set = (on, hand, due) => {
    const c = {
      Q: {},
      SETS: () => [{k: 'sci', rv: 1, due: () => due}],
      saveQ: () => {},
      showBon: () => {},
      RAW: null,
      Date
    };
    vm.createContext(c);
    vm.runInContext(block(APP, 'function bonusSet(', '\n}\n', {through: 1, file: 'app.js'}) + `\nbonusSet(${on}, 'sci', ${hand});`, c);
    return c.Q.sciH;
  };
  assert.strictEqual(set(true, true, false), true, 'by hand before Advanced (a record that has it keeps it)');
  assert.strictEqual(set(true, true, true), false, 'by hand once a family is at Advanced: the offer’s rule');
  assert.strictEqual(set(true, undefined, false), false, 'the offer card, the back card or the What I learn card (Q401 A)');
  assert.strictEqual(set(false, true, false), false, 'off');
  assert.ok(src('sync.js').includes("['N', 'A', 'V', 'H', 'O'].forEach("), 'synced with the choice');
  // the What I learn card never passes hand (Q401 A: the usual threshold, never sooner)
  assert.ok(/\n {2}bonusSet\(!!on, k\);\n/.test(block(APP, 'function learnSet(k, on) {', '\n}\n', {through: 1, file: 'app.js'})));
});

// The genera of circles 2 and 3 (docs/FISH_PATH.md "Levels"): every circle's genera (core.js treeGenSets), each as
// circle 1's: in
// its family's circle, its sibling genera as look-alikes, its family's line, opened at its family's Advanced, counted in
// the score's tree; a surprise card's genus none.
test('every circle: the genera of circles 2 and 3 are units as circle 1’s are', () => {
  const sp = new Map(F.species.map(s => [s.id, s])),
    want = c =>
      F.families
        .filter(f => f.circle === c && !f.wink)
        .flatMap(f => f.genera.filter(id => F.genera.find(g => g.id === id).species.some(s => sp.has(s)))),
    of = c => plain(X.sci.filter(n => X.gen[n].circle === c));
  [1, 2, 3].forEach(c => assert.deepStrictEqual(of(c), want(c), 'circle ' + c));
  assert.deepStrictEqual([of(1).length, of(2).length, of(3).length], [130, 5, 102]);
  assert.ok(!X.gen['g:Rhincodon'] && !X.gen['g:Alopias'], 'a surprise card’s genus: none');
  // a circle-2 species' genus, as a circle-1 one: its record, its sibling genus the trap, its family's line and circle
  const g = X.gen['g:Aeoliscus'],
    s = F.species.find(x => x.genus === 'g:Aeoliscus');
  assert.ok(s && s.circle === 2);
  assert.deepStrictEqual(plain([g.rank, g.parent, g.circle, g.look, g.species, g.names[0]]), [
    'genus',
    'f:Shrimpfishes',
    2,
    ['g:Centriscus'],
    [s.id],
    'Aeoliscus'
  ]);
  assert.ok(g.fam.startsWith('Shrimpfishes') && g.plain && /^ID marks/.test(g.tl) && g.qt.length && typeof g.sum === 'string');
  assert.ok(g.views.wide.every(p => p.sp === s.id));
  assert.strictEqual(X.gen['g:Centriscus'].look[0], 'g:Aeoliscus');
  // opens as circle 1's: from its family's Advanced (never an IMR genus: no IMR sub-entry outside circle 1)
  assert.deepStrictEqual(open({'f:Shrimpfishes': 0.6}, true), {auto: [], units: []});
  assert.deepStrictEqual(open({'f:Shrimpfishes': 0.8}, true).units, ['g:Aeoliscus', 'g:Centriscus']);
  assert.ok(X.sci.filter(n => X.gen[n].circle > 1).every(n => !X.gen[n].imrg));
  // counts in the score's tree: its species' entry carries it, and a genus learnt credits half their scientific names
  const K = C.subjectOf('fish').score;
  [X.tree, X.treeSp].forEach(T => {
    assert.ok(T.s.some(e => e[1] === 'g:Aeoliscus' && e[4] === 2));
    const base = Object.fromEntries(T.f.map(([u]) => [u, {mx: 1}])),
      a = C.treeScore(base, T, K),
      b = C.treeScore({...base, 'g:Aeoliscus': {mx: 1}}, T, K);
    assert.ok(b.raw > a.raw && b.by[2].S > a.by[2].S && b.by[1].S === a.by[1].S);
  });
});

// The genera of circles 2 and 3 open, and are offered as choices, with no gate left (core.js SHEET_FLOOR is past the sheet
// that replays them): every genus of the tree's sci set is in the game.
test('the genera of circles 2 and 3 are in the game now, through no gate', () => {
  const c = {TREEU: X, GX: n => X.gen[n]};
  vm.createContext(c);
  vm.runInContext(
    block(APP, 'const sciNowCalc = ', ': []);\n', {through: 1, file: 'app.js'}).replace('const sciNowCalc', 'this.sciNow'),
    c
  );
  assert.deepStrictEqual(plain(c.sciNow()), plain(X.sci));
  const set = block(APP, "k: 'sci',", 'page: false', {file: 'app.js'});
  assert.ok(/all: \(\) => sciNow\(\)/.test(set) && (set.match(/sciOpen\(sciNow\(\)/g) || []).length === 2, 'the set reads it');
  assert.ok(!/generaOn|GENERA_SHEET/.test(src('sync.js') + APP));
});

// The IMR course's genera are a declared exception to the What I learn rows (rule S1; docs/decisions/2026-12-11-level-question-removed.md):
// the real fish sets, with the real autoOf, on the real genera.
test('the IMR course genera open from Open Water whatever the names rows say: the one declared exception to a row’s Off', () => {
  // app.js whole, on the shared loader (W12); only the state it reads is the scenario's: the player's record (the families'
  // scores), the IMR answer, the species of the Common names row. The fish sets, autoOf and sciUpCalc are the real ones.
  // The app's views of the state are kept per state version, so each scenario is a fresh page.
  const player = (imr, damsel = 0.5) => {
    const scores = {'f:Damselfishes': damsel, 'f:Butterflyfishes': 0.5, 'f:Surgeonfishes': 0.5},
      {app} = load(['app.js'], {
        stubs: {
          LV_AT: ctx.LV_AT,
          SUBJ: C.SUBJECTS.find(S => S.id === 'fish'),
          GX: n => X.gen[n],
          Q: {},
          genScore: n => scores[n] || 0,
          introducedFn: () => () => false,
          imrSaid: () => imr,
          sciNow: () => X.sci,
          slateGenera: () => [],
          spPlay: () => ['s:one']
        }
      });
    app.TREEU = X; // the fish tree in play (the app sets it again while it loads: assigned after)
    app.fish = app.SETS();
    return app;
  };
  const c = player(true),
    six = ['g:Amphiprion', 'g:Chromis', 'g:Dascyllus', 'g:Heniochus', 'g:Naso', 'g:Pomacentrus'],
    autoOf = (app, q) =>
      plain(
        app.autoOf(
          app.fish.find(S => S.k === 'sci'),
          q
        )
      ).sort();
  // every state of the row, the Off of the What I learn card included: the six are in play
  [{}, {sci: true}, {sci: false}, {sci: false, sciO: true}, {sciO: true}].forEach(q =>
    assert.deepStrictEqual(autoOf(player(true), q), six, JSON.stringify(q))
  );
  // from Open Water of their family, not before
  assert.deepStrictEqual(autoOf(player(true, 0.4), {sciO: true}), ['g:Heniochus', 'g:Naso']);
  // for an IMR player only: the others follow the row
  assert.deepStrictEqual(autoOf(player(false), {}), []);
  assert.deepStrictEqual(autoOf(player(false), {sciO: true}), []);
  // the exception is the only one: of the fish sets, the others' auto units still stop with their row's Off
  const stays = plain(c.fish.filter(S => S.auto && plain(c.autoOf(S, {[S.k + 'O']: true})).length).map(S => S.k));
  assert.deepStrictEqual(stays, ['sci'], 'only the scientific genera keep their auto units under an Off (S1: a new one is declared here)');
  const sp = c.fish.find(S => S.k === 'sp');
  assert.deepStrictEqual(plain(c.autoOf(sp, {})), ['s:one'], 'the stub brings the common-name species');
  assert.deepStrictEqual(plain(c.autoOf(sp, {spO: true})), [], 'and its Off stops them');
  // what the Off keeps is the genera alone: no species by their scientific names hang from them
  c.Q = {};
  assert.ok(plain([...c.sciUpCalc()]).includes('g:Chromis'), 'the row on: the species by scientific names follow the genus');
  c.Q = {sci: false, sciO: true};
  assert.ok(!plain([...c.sciUpCalc()]).includes('g:Chromis'), 'the row Off: the genus stays, its species by scientific names do not');
});
