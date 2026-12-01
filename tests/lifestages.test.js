require('./slot.js').testGuard();
// Life stages matched (proto/lifestages.js): the drawing, run in Node on stubs as tests/oddone.test.js runs Odd one out's. It asks
// only about the phases the cited list documents (fish-phases.json), one pair of stages per round, the right photo among three
// of the stage to find, the two wrong ones of other species of a look-alike pair of families (the quiz's own duel draw, quiz.js
// duelPick, run for real below on a fixture player: it favours what players confuse), four different observations. The page is
// untimed and changes no progress: its code, and the shared helpers it uses (proto/lab.js labShots, labSheet), never call the
// quiz's recorders. Rule S1: no subject is named in it.
const test = require('node:test');
const block = require('./block.js');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SRC = read('proto/lifestages.js'),
  LAB = read('proto/lab.js'),
  SHARED = block(LAB, 'const labObs', 'function viewLab(', {file: 'proto/lab.js'});
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  block(SRC, 'const LS_PAIRS', 'LAB.add(', {file: 'proto/lifestages.js'}) +
    '\nthis.pairs = LS_PAIRS; this.sourced = lsSourced; this.index = lsIndex; this.plan = lsPlan; this.photos = lsPhotos; this.quote = lsQuote;',
  ctx
);
const realDuel = require('./labduel.js'),
  {stub, key: pairKey} = realDuel;
const copy = x => JSON.parse(JSON.stringify(x));
const {sourced, index, plan, photos, quote} = ctx;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// The list: A documents the three stages (juvenile and the adults' sexes), B the sexes only, C the initial and terminal phases only,
// D the juvenile only (no adult stage), E the sexes.
const PH = {A: {juv: 1, sex: 1}, B: {sex: 1}, C: {ip_tp: 1}, D: {juv: 1}, E: {sex: 1}};
const ph = (sp, phase, k, n = 'u1') => ({p: {f: `${sp}-${phase}-${k}`, o: `o-${sp}-${phase}-${k}`, sp, ph: phase}, n});

test('a phase is documented by its own verdict: the juvenile by juv, the female and the male by the sexes or the initial and terminal phases', () => {
  assert.strictEqual(sourced(PH.A, 'juvenile'), true);
  assert.strictEqual(sourced(PH.A, 'female'), true);
  assert.strictEqual(sourced(PH.B, 'juvenile'), false);
  assert.strictEqual(sourced(PH.B, 'male'), true);
  assert.strictEqual(sourced(PH.C, 'female'), true);
  assert.strictEqual(sourced(PH.D, 'male'), false);
  assert.strictEqual(sourced(undefined, 'male'), false);
  assert.strictEqual(sourced(PH.A, 'intermediate'), false, 'a stage the game does not ask');
  assert.strictEqual(sourced(PH.A, ''), false);
});

test('the index keeps a species the list documents with a photo in two documented stages, and only those photos', () => {
  const items = [
    ph('A', 'juvenile', 1),
    ph('A', 'female', 1),
    ph('A', 'male', 1),
    ph('A', 'intermediate', 1), // not asked
    ph('B', 'juvenile', 1), // B's juvenile is not documented
    ph('B', 'male', 1), // one documented stage only
    ph('D', 'juvenile', 1),
    ph('D', 'male', 1), // D has no adult verdict
    ph('Z', 'male', 1), // not in the list
    ph('Z', 'female', 1),
    {p: {f: 'x', sp: 'C'}, n: 'u1'}, // no stage tag
    ph('C', 'female', 1),
    ph('C', 'male', 1)
  ];
  const ix = index(items, PH);
  assert.deepStrictEqual([...ix.keys()].sort(), ['A', 'C']);
  assert.deepStrictEqual(Object.keys(ix.get('A').ph).sort(), ['female', 'juvenile', 'male']);
  assert.deepStrictEqual(Object.keys(ix.get('C').ph).sort(), ['female', 'male']);
  assert.strictEqual(ix.get('A').n, 'u1');
});

// A world: four species with female, male and juvenile photos, two in each of two families, u1 and u2, which are look-alikes.
const world = () => {
  const items = [];
  ['A', 'B', 'C', 'E'].forEach((sp, i) => {
    const n = i < 2 ? 'u1' : 'u2';
    ['female', 'male', 'juvenile'].forEach(p => items.push(ph(sp, p, 1, n), ph(sp, p, 2, n)));
  });
  return index(items, PH);
};
const unitsOf = ix => [...new Set([...ix.values()].map(e => e.n))];
// The pair draw of the page on a stand-in (quiz.js duelPick's contract): the families of the index, the look-alike pairs given.
const duel = (ix, pairs, rnd) => stub(unitsOf(ix), pairs, undefined, rnd);
const U12 = [['u1', 'u2']];

test('a round: a species with two documented stages, the stage shown before the stage to find, two other species showing it', () => {
  const ix = world(),
    rnd = seeded(5),
    seen = new Set();
  for (let k = 0; k < 400; k++) {
    const p = plan(ix, duel(ix, U12, rnd), rnd);
    assert.ok(['juvenile|female', 'juvenile|male', 'female|male'].includes(`${p.ref}|${p.tgt}`), `${p.ref} to ${p.tgt}`);
    const have = ph => !!ix.get(p.sp).ph[ph];
    assert.ok(have(p.ref) && have(p.tgt));
    assert.strictEqual(new Set([p.sp, ...p.others]).size, 3, 'three different species');
    p.others.forEach(o => assert.ok(ix.get(o).ph[p.tgt], `${o} shows no ${p.tgt}`));
    assert.ok(p.at >= 0 && p.at < 3);
    seen.add(`${p.ref}|${p.tgt}|${p.at}`);
  }
  assert.ok(seen.size >= 6, `the same pair or place every time: ${seen.size}`);
});

test('the other species are of the look-alike pair only: one of the other family first, never a family beside it, with no look-alike', () => {
  // u3 holds species too but is no look-alike of u1 or u2: none of its species is ever shown or a wrong choice
  const items = [];
  ['A', 'B', 'C', 'E', 'F', 'G'].forEach((sp, i) => {
    const n = i < 2 ? 'u1' : i < 4 ? 'u2' : 'u3';
    ['female', 'male', 'juvenile'].forEach(p => items.push(ph(sp, p, 1, n), ph(sp, p, 2, n)));
  });
  const ix = index(items, {...PH, F: {juv: 1, sex: 1}, G: {juv: 1, sex: 1}}),
    rnd = seeded(8),
    units = new Set();
  for (let k = 0; k < 400; k++) {
    const p = plan(ix, duel(ix, U12, rnd), rnd),
      mine = ix.get(p.sp).n,
      other = mine === 'u1' ? 'u2' : 'u1';
    [p.sp, ...p.others].forEach(o => units.add(ix.get(o).n));
    assert.ok(
      p.others.some(o => ix.get(o).n === other),
      `${p.sp}: ${p.others} holds none of the look-alike family ${other}`
    );
  }
  assert.deepStrictEqual([...units].sort(), ['u1', 'u2'], 'a species of a family outside the pair');
});

test('nothing to ask without a look-alike pair of two families, each with a species to set against (a new player), or with no species', () => {
  assert.strictEqual(plan(new Map(), stub([], U12)), null);
  const two = index([...['A', 'B'].flatMap(sp => [ph(sp, 'female', 1), ph(sp, 'male', 1)])], PH);
  assert.strictEqual(plan(two, duel(two, U12)), null, 'two species of one family: no pair of families');
  // a pair of families but one species each: one wrong choice only
  const one = index([ph('A', 'female', 1, 'u1'), ph('A', 'male', 1, 'u1'), ph('B', 'female', 1, 'u2'), ph('B', 'male', 1, 'u2')], PH);
  assert.strictEqual(plan(one, duel(one, U12)), null, 'two species: one wrong choice only');
  // three species of a family and one of its look-alike, which has no male: a male to find has no wrong choice of the look-alike,
  // so only the look-alike's species is asked, for its female (never the three species of the one family set against each other)
  const three = index(
    [
      ...['B', 'E', 'C'].flatMap(sp => [ph(sp, 'female', 1, 'u1'), ph(sp, 'male', 1, 'u1')]),
      ph('A', 'juvenile', 1, 'u2'),
      ph('A', 'female', 1, 'u2')
    ],
    PH
  );
  for (let k = 0; k < 50; k++) {
    const p = plan(three, duel(three, U12), seeded(k + 1));
    assert.ok(p && p.sp === 'A' && p.tgt === 'female' && p.ref === 'juvenile', `${p && p.sp} asked for its ${p && p.tgt}`);
  }
  // families with no pair between them, whatever they hold: nothing
  assert.strictEqual(plan(world(), duel(world(), [])), null);
  assert.strictEqual(plan(world(), duel(world(), [['u1', 'u3']])), null);
});

test('a pair drawn is one that plans: the plan hands the draw a keep that leaves out a pair with nothing to ask', () => {
  const one = index([ph('A', 'female', 1, 'u1'), ph('A', 'male', 1, 'u1'), ph('B', 'female', 1, 'u2'), ph('B', 'male', 1, 'u2')], PH);
  let keep = null;
  assert.strictEqual(
    plan(one, k => ((keep = k), null)),
    null
  );
  assert.strictEqual(keep(['u1', 'u2']), false);
  assert.strictEqual(keep(['u1', 'u1']), false);
  let keep2 = null;
  plan(world(), k => ((keep2 = k), null));
  assert.strictEqual(keep2(['u1', 'u2']), true);
});

// The pair is the quiz's own duel draw (quiz.js duelPick), run for real on a fixture player: it mixes up the families u1 and u2 (5
// times, and the pooled score says players do too), u5 and u6 are a classic look-alike pair, u3 and u4 are declared and nothing
// more. Life stages matched sets u1's species against u2's far more often than u3's against u4's, u5's against u6's in between.
test('it favours what this player mixes up: the own mix-up pair comes up more than an unrelated one', () => {
  const items = [],
    fams = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
  fams.forEach(n =>
    ['x', 'y'].forEach(s => ['female', 'male', 'juvenile'].forEach(p => items.push(ph(n + s, p, 1, n), ph(n + s, p, 2, n))))
  );
  const ix = index(items, Object.fromEntries(fams.flatMap(n => ['x', 'y'].map(s => [n + s, {juv: 1, sex: 1}])))),
    pairs = [
      ['u1', 'u2'],
      ['u3', 'u4'],
      ['u5', 'u6']
    ],
    duelReal = realDuel(
      block,
      read('quiz.js'),
      {pairs, mixed: {[pairKey('u1', 'u2')]: 5}, confusable: [pairKey('u1', 'u2')], classic: [pairKey('u5', 'u6')]},
      7
    ),
    group = n => (n < 'u3' ? 'u1u2' : n < 'u5' ? 'u3u4' : 'u5u6'),
    rnd = seeded(11),
    n = {u1u2: 0, u3u4: 0, u5u6: 0};
  for (let k = 0; k < 3000; k++) {
    const p = plan(ix, keep => duelReal(unitsOf(ix), keep), rnd);
    assert.strictEqual(new Set([p.sp, ...p.others].map(o => group(ix.get(o).n))).size, 1, `${p.sp} ${p.others}: two pairs mixed`);
    n[group(ix.get(p.sp).n)]++;
  }
  assert.ok(n.u1u2 > n.u3u4 * 2, `own mix-up ${n.u1u2} against unrelated ${n.u3u4}`);
  assert.ok(n.u1u2 > n.u5u6 && n.u5u6 > n.u3u4, `3 : 2 : 1 expected: ${JSON.stringify(n)}`);
});

// A photo source on stubs: photo(sp, ph, not) as the page's, from the index.
const source = ix => (sp, phase, not) => ((ix.get(sp) || {ph: {}}).ph[phase] || []).find(p => !not.includes(p.o)) || null;
const key = p => p.o;

test('the four photos: the stage shown, then the three to choose from with the right one at its place, four observations', () => {
  const ix = world(),
    rnd = seeded(3);
  for (let k = 0; k < 200; k++) {
    const p = plan(ix, duel(ix, U12, rnd), rnd),
      ph4 = copy(photos(p, ix, source(ix), key));
    assert.strictEqual(ph4.length, 4);
    assert.strictEqual(ph4[0].sp, p.sp);
    assert.strictEqual(ph4[0].ph, p.ref);
    assert.strictEqual(ph4[1 + p.at].sp, p.sp, 'the right photo is not at its place');
    assert.strictEqual(ph4[1 + p.at].ph, p.tgt);
    ph4.slice(1).forEach(x => assert.strictEqual(x.ph, p.tgt));
    assert.strictEqual(new Set(ph4.map(x => x.o)).size, 4, 'an observation twice (rule P4)');
    assert.strictEqual(new Set(ph4.slice(1).map(x => x.sp)).size, 3, 'a species twice among the choices');
  }
});

test('a species with no photo to match: no round (the caller draws another plan)', () => {
  const ix = world(),
    p = plan(ix, duel(ix, U12), seeded(2));
  assert.strictEqual(
    photos(p, ix, (sp, phase) => (sp === p.sp && phase === p.tgt ? null : {o: sp + phase, f: sp, sp, ph: phase}), key),
    null
  );
  assert.strictEqual(
    photos(p, ix, () => null, key),
    null
  );
});

test('the page is untimed and changes no progress: it never calls the quiz recorders, and names no subject', () => {
  const strip = t =>
    t
      .split('\n')
      .map(l => l.replace(/(^|\s)\/\/.*$/, ''))
      .join('\n');
  for (const [what, code] of [
    ['proto/lifestages.js', strip(SRC)],
    ['proto/lab.js labShots and labSheet', strip(SHARED)]
  ])
    for (const f of [
      'question',
      'answer',
      'recordAnswer',
      'logAnswer',
      'seenAdd',
      'dataLooks',
      'mimPairs',
      'mixedUp',
      'confusable',
      'isClassic',
      'confOf',
      'introAdd',
      'qclockArm',
      'qclockGo',
      'sendReports',
      'syncSoon',
      'store.set'
    ])
      assert.ok(!new RegExp(`\\b${f.replace('.', '\\.')}\\(`).test(code), `${what} calls ${f}`);
  const code = strip(SRC);
  // The families are set against each other by the quiz's own duel draw (rule S1), in the game alone.
  assert.ok(!/\bduelPick\(/.test(strip(SHARED)), 'proto/lab.js draws a pair');
  assert.match(code, /duelPick\(units, keep\)/, "the quiz's own duel draw over the families of the index");
  assert.match(code, /unlocked\(\)/, 'the units the player has unlocked (rule L4)');
  assert.match(code, /labShots\(/, "the draw's own photo choice, through the shared source");
  assert.match(code, /UNITS\[SUBJ\.id\]\.phases\(\)/, 'the list of documented phases of the subject on screen');
  assert.ok(
    !/['"](fish|coral|seaslug|corals)['"]|SUBJECTS\[|SUBJ\.id\s*[=!]==/.test(code),
    'proto/lifestages.js tests which subject it runs'
  );
  // Nothing named before the answer: the tiles carry no species, the stage shown is the question's own words.
  const tileFn = code.slice(code.indexOf('const tile ='), code.indexOf('root.innerHTML = `<div class="q bleed qfind lsq">'));
  assert.ok(!/label\(|short\(|sp\(|spOf|photoSrc/.test(tileFn), 'a tile names its species before the answer');
  // The photos are the choices, so they keep data-c (the quiz's own photo-failure handling, qAnswers); the reference is no button.
  assert.match(tileFn, /data-c="\$\{k - 1\}"/);
  assert.ok(!/fref[^`]*<button/.test(tileFn), 'the stage shown is a button');
});

test('Codex review #1388: each lightbox photo its own unit, a late list draws nothing, a failed list is asked again, the blur stays behind', () => {
  const strip = t =>
    t
      .split('\n')
      .map(l => l.replace(/(^|\s)\/\/.*$/, ''))
      .join('\n');
  const code = strip(SRC);
  // a wrong choice may be of another family: the enlarged photo and its report carry the unit of its own species
  assert.match(code, /genus: index\.get\(spOf\[i\]\)\.n/);
  assert.ok(!/genus: R\.n/.test(code), 'every photo takes the first one’s unit');
  // leaving the tool before the list arrives: nothing is drawn (a draw takes the page's keyboard controller)
  assert.match(code, /if \(!alive\) return;/);
  assert.match(code, /return \(\) => \(alive = false\);/);
  // a failed fetch is not kept (json gives {} on failure)
  const app = block(read('app.js'), 'phases: () =>', 'throw new Error', {file: 'app.js', through: true});
  assert.match(app, /phasesFile = null/);
  assert.match(app, /j && j\.species/);
  // the blurred copy behind each tile (::before) is behind the photos: the choices and the stage shown are positioned
  const css = read('proto/lab.css'),
    at = css.indexOf('Life stages matched (proto/lifestages.js)');
  assert.ok(at > 0);
  assert.match(css.slice(at), /\.q\.lsq \.fxt > button\[data-c\],\s*\.q\.lsq \.fxt\.fref img \{\s*position: relative;/);
  assert.match(css, /\.q\.ooq \.fxt::before,\s*\.q\.lsq \.fxt::before/);
});

// A stage's name goes only over a quote that names that stage (whole words: "Females" does not name the male); a quote about
// the sexes in general goes under the verdict's own name. The visual check of #1388 found "Male: Females have a bright yellow
// caudal fin" (the sexes' first quote said under the male) and one quote under both Male and Female.
const STAGE = {juvenile: /\bjuveniles?\b/i, female: /\bfemales?\b/i, male: /\bmales?\b/i};
const VERDICTS = {juvenile: ['juv'], female: ['sex', 'ip_tp'], male: ['sex', 'ip_tp']};

test('a stage’s name goes only over a quote that names it, the one naming it alone first; else the verdict’s name', () => {
  const P = {
    sex: {q: ['Females have a yellow tail.', 'Male with a blue body.', 'Females similar to males but red.'], s: [{t: 'A', u: ''}]},
    juv: {q: ['Adults are pink.', 'As a juvenile it is red.'], s: [{t: 'B', u: ''}]}
  };
  assert.deepStrictEqual(copy(quote(P, 'male')), {label: 'Male', q: 'Male with a blue body.', s: [{t: 'A', u: ''}]});
  assert.strictEqual(quote(P, 'female').q, 'Females have a yellow tail.');
  assert.deepStrictEqual(copy(quote(P, 'juvenile')), {label: 'Juvenile', q: 'As a juvenile it is red.', s: [{t: 'B', u: ''}]});
  // only a quote naming both: it goes under the stage, it is about it too
  assert.strictEqual(quote({sex: {q: ['Females similar to males but red.'], s: []}}, 'male').q, 'Females similar to males but red.');
  // no quote names the stage: the verdict's first quote, under the verdict's name
  assert.deepStrictEqual(copy(quote({sex: {q: ['Different colours in mature adults.'], s: []}}, 'female')), {
    label: 'Female and male',
    q: 'Different colours in mature adults.',
    s: []
  });
  assert.strictEqual(quote({juv: {q: ['Adults are pink.'], s: []}}, 'juvenile').label, 'Juvenile and adult');
  // "initial phase" is not read as the female (a source may call the juvenile so)
  const ip = quote({ip_tp: {q: ['Juveniles (Initial phase) are orange.'], s: []}}, 'female');
  assert.strictEqual(ip.label, 'Initial and terminal phases');
  // the sexes' verdict before the phases', as the stage's documentation (lsSourced)
  assert.strictEqual(quote({sex: {q: ['Male blue.'], s: []}, ip_tp: {q: ['Males green.'], s: []}}, 'male').q, 'Male blue.');
  assert.strictEqual(quote({ip_tp: {q: ['Males green.'], s: []}}, 'male').q, 'Males green.');
  // a stage the game does not ask, or no verdict for it
  assert.strictEqual(quote(P, 'intermediate'), null);
  assert.strictEqual(quote({sex: P.sex}, 'juvenile'), null);
  assert.strictEqual(quote(undefined, 'male'), null);
});

test('on the real list, every stage’s name is over a quote that names that stage, from the verdict it rests on', () => {
  const L = JSON.parse(read('fish-phases.json')).species;
  let named = 0,
    general = 0;
  for (const [id, P] of Object.entries(L))
    for (const ph of ['juvenile', 'female', 'male']) {
      const x = quote(P, ph);
      assert.strictEqual(!!x, sourced(P, ph), `${id} ${ph}: a quote exactly when the stage is documented`);
      if (!x) continue;
      const own = VERDICTS[ph].filter(k => P[k]);
      assert.ok(
        own.some(k => P[k].q.includes(x.q) && P[k].s === x.s),
        `${id} ${ph}: the quote and its sources come from the stage’s own verdict`
      );
      if (x.label === ph[0].toUpperCase() + ph.slice(1)) {
        named++;
        assert.match(x.q, STAGE[ph], `${id}: "${x.label}: ${x.q}"`);
      } else {
        general++;
        assert.ok(['Juvenile and adult', 'Female and male', 'Initial and terminal phases'].includes(x.label), x.label);
        assert.ok(!own.some(k => P[k].q.some(q => STAGE[ph].test(q))), `${id} ${ph}: a quote names the stage but is not said`);
      }
    }
  assert.ok(named > 20 && general > 20, `named ${named}, general ${general}`);
  // the cases the visual check found: Coris gaimard's (s207) sexes and Chlorurus spilurus' (s189) juvenile
  assert.strictEqual(quote(L.s207, 'male').q.slice(0, 26), 'Male with dark green-blue ');
  assert.strictEqual(quote(L.s207, 'female').q, 'Females have a bright yellow caudal fin (Ref. 48636 ).');
  assert.strictEqual(quote(L.s189, 'juvenile').q, 'Small juveniles are dark brown with four white stripes along the side.');
});

test('the sheet says a quote once: the stage shown’s is left out of More when it is the stage found’s', () => {
  const code = SRC.replace(/(^|\s)\/\/.*$/gm, '');
  assert.match(code, /say = \(x, not\) =>\s*\(?x && !\(not && not\.q === x\.q\)/);
  assert.match(code, /line: say\(said\)/);
  assert.match(code, /more: `\$\{say\(lsQuote\(P, R\.ref\), said\)\}/);
  assert.ok(!/P\.sex \|\| P\.ip_tp\)?;?\s*\n?\s*return v/.test(code), 'the old stage-blind quote');
});

test('registered: the Tools list, the service worker list and the hub icon; offered only to a subject with a list of phases', () => {
  const sw = read('sw.js'),
    app = read('app.js');
  assert.match(block(LAB, 'files: [', '],', {file: 'proto/lab.js'}), /'lifestages'/);
  assert.match(block(sw, '...[', '].map(f =>', {file: 'sw.js'}), /'lifestages'/);
  assert.match(block(LAB, 'const LAB_ICONS = {', '};', {file: 'proto/lab.js'}), /\blifestages:/);
  assert.match(SRC, /id: 'lifestages'/);
  assert.match(SRC, /on: \(\) =>[^\n]*\.phases === 'function'/);
  // the member is the fish's own (UNITS fish), once: the corals have none
  const units = block(app, 'const UNITS = {', '\n  seaslug: {', {file: 'app.js'});
  assert.strictEqual((units.match(/\bphases: \(\) =>/g) || []).length, 1);
  assert.ok(units.indexOf('phases: () =>') > units.indexOf('\n  fish: {'), 'phases is not in the corals');
  assert.match(LAB, /const LAB_V = \d+;/);
});
