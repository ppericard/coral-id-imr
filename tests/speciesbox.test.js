require('./slot.js').testGuard();
// The species' hidden checklist (REE-27, Q395; docs/reviews/2026-11-23-fish-species-exams-design.md §3,
// docs/decisions/2026-12-02-species-box.md): one box per species unit, kept by the replay from the answer log. A box ticks on
// right answers on two different days, each an ordinary question on a photo never shown to the player with the unit's bar
// at Advanced or above (or an exam question), and a miss on the species, shown or given for another, unticks it.
// core.js bxStep, bxQualifies, bxDay, replayProgress, replayedOf.
const test = require('node:test'),
  assert = require('node:assert');
const C = require('../core.js');

const DAY = 864e5,
  // 2026-11-10 00:00 UTC = 08:00 in Dauin (UTC+8): the first day of the tests
  T0 = Date.UTC(2026, 10, 10, 0, 0),
  gen = {
    'sci:sa': {look: ['sci:sb'], fam: 'G'},
    'sci:sb': {look: ['sci:sa'], fam: 'G'},
    's:sc': {look: [], fam: 'F'},
    'f:X': {look: [], fam: 'X'}
  };
let n = 0;
// An answer on unit g, naming a (the right one when ok), on photo f at ms after T0; mode m.
const row = (f, ok, ms, o = {}) =>
  C.logRow(
    {
      id: 'a' + ++n,
      t: new Date(T0 + ms).toISOString(),
      g: o.g || 'sci:sa',
      a: o.a || (ok ? o.g || 'sci:sa' : o.g === 'sci:sb' ? 'sci:sa' : 'sci:sb'),
      ok,
      m: o.m || 'quiz|c',
      ph: f,
      ch: o.ch || 'sci:sa sci:sb',
      e: 0.8,
      th: 1,
      sc: {d: 0, r: 1}
    },
    'p'
  );
// 30 right answers on 30 photos in the first minutes of day 0: the unit's bar passes Advanced (0.8) at the 29th, the
// 30th already qualifies, so warm-up ends with the first qualifying answer on day 0 waiting for a second day.
const warm = (g = 'sci:sa', k = 24) => Array.from({length: k}, (_, i) => row('w' + i + g, 1, i * 1000, {g, ch: 'sci:sa sci:sb'}));
const run = (rows, o = {}) => C.replayProgress(rows, {gen, ...o}).p;
const box = (rows, g = 'sci:sa', o = {}) => (run(rows, o).P[g] || {}).bx;
const bar = (rows, g = 'sci:sa') => C.barOf(run(rows).P[g], run(rows).P, g);

test('bxStep: two qualifying rights on different days tick a box, a miss unticks it and the first day', () => {
  const d = k => T0 + k * DAY;
  const pend = k => -(C.bxDay(d(k)) + 2);
  assert.strictEqual(C.bxStep(undefined, true, false, d(0)), undefined, 'a right that does not qualify');
  assert.strictEqual(C.bxStep(undefined, true, true, d(0)), pend(0), 'the first qualifying right waits');
  assert.strictEqual(C.bxStep(pend(0), true, true, d(0) + 1000), pend(0), 'the same day: still waiting, the first day kept');
  assert.strictEqual(C.bxStep(pend(0), true, false, d(1)), pend(0), 'a right that does not qualify leaves the wait');
  assert.strictEqual(C.bxStep(pend(0), true, true, d(1)), 1, 'another day: ticked');
  assert.strictEqual(C.bxStep(pend(0), true, true, d(5)), 1);
  assert.strictEqual(C.bxStep(1, true, true, d(9)), 1, 'ticked stays');
  assert.strictEqual(C.bxStep(1, true, false, d(9)), 1);
  assert.strictEqual(C.bxStep(1, false, false, d(9)), undefined, 'a miss unticks');
  assert.strictEqual(C.bxStep(pend(0), false, false, d(1)), undefined, 'a miss drops the first day');
  assert.strictEqual(C.bxStep(undefined, false, false, d(1)), undefined);
  // a state that is no box state is none: the first qualifying right starts again
  [0, NaN, 'x', null, 2].forEach(x => assert.strictEqual(C.bxStep(x, true, true, d(3)), pend(3), String(x)));
  // a time of 0 (a row logged with none) still makes a waiting state, never a falsy one
  assert.ok(C.bxStep(undefined, true, true, 0) < 0);
});

test('bxDay: the calendar day of Dauin (UTC+8), never the device’s', () => {
  const m = Date.UTC(2026, 10, 10, 15, 59, 59), // 23:59:59 in Dauin
    e = Date.UTC(2026, 10, 10, 16, 0, 0); // 00:00:00 the next day
  assert.strictEqual(C.bxDay(e), C.bxDay(m) + 1);
  assert.strictEqual(C.bxDay(Date.UTC(2026, 10, 10, 0, 0)), C.bxDay(m), 'the whole of a day in Dauin');
  assert.strictEqual(C.BOX.AT, 0.8, 'Advanced');
});

test('bxQualifies: an exam question whatever its photo; else a photo never shown, at Advanced or above', () => {
  const seen = new Set(['a']);
  assert.strictEqual(C.bxQualifies(true, 0, ['a'], seen), true);
  assert.strictEqual(C.bxQualifies(false, 0.8, ['b'], seen), true);
  assert.strictEqual(C.bxQualifies(false, 0.79, ['b'], seen), false, 'under Advanced');
  assert.strictEqual(C.bxQualifies(false, 0.9, ['a'], seen), false, 'a photo shown before');
  assert.strictEqual(C.bxQualifies(false, 0.9, ['b', 'a'], seen), false, 'one of the photos shown before');
  assert.strictEqual(C.bxQualifies(false, 0.9, [], seen), false, 'no photo logged');
});

test('bxSpecies: the species units of any subject (LEVELS rank), no coral genus, family or genus unit', () => {
  ['sci:sa', 's:s091', 'sci:xgoniobranchussp5'].forEach(id => assert.ok(C.bxSpecies(id), id));
  ['Acropora', 'f:Damselfishes', 'g:Chromis', '', undefined, '~level'].forEach(id => assert.ok(!C.bxSpecies(id), String(id)));
});

test('the warm-up: the bar reaches Advanced, and the first answers on a seen or below-Advanced photo tick nothing', () => {
  assert.ok(bar(warm('sci:sa', 24)) < 0.8, 'under Advanced after 24 right answers');
  assert.ok(bar(warm('sci:sa', 31)) >= 0.8, 'Advanced after 31');
  assert.strictEqual(box(warm('sci:sa', 24)), undefined, 'no box under Advanced');
  assert.strictEqual(box(warm('sci:sa', 31)), -(C.bxDay(T0) + 2), 'the first qualifying answer waits on its day');
});

test('a box ticks on a second day, each right on a never-shown photo at Advanced', () => {
  const W = warm('sci:sa', 31),
    a = [...W, row('n1', 1, 2 * 60000)], // the same day: still waiting
    b = [...a, row('n2', 1, DAY + 5000)]; // the next day
  assert.strictEqual(box(a), -(C.bxDay(T0) + 2), 'same day');
  assert.strictEqual(box(b), 1, 'the next day: ticked');
  // a photo shown before never qualifies, on the next day either
  const seen = [...W, row('w3sci:sa', 1, DAY + 5000)];
  assert.strictEqual(box(seen), -(C.bxDay(T0) + 2), 'a seen photo leaves the wait as it was');
  assert.strictEqual(box([...seen, row('n3', 1, DAY + 9000)]), 1, 'a new photo then ticks it');
});

test('the day is Dauin’s calendar day: 23:00 and 01:00 across midnight are two days, 08:00 and 22:00 one', () => {
  const W = warm('sci:sa', 30),
    late = [...W, row('n1', 1, 15 * 36e5 - 1000)], // 22:59:59 in Dauin, day 0
    next = [...late, row('n2', 1, 16 * 36e5 + 1000)]; // 00:00:01 in Dauin, day 1
  assert.strictEqual(box(late), -(C.bxDay(T0) + 2));
  assert.strictEqual(box(next), 1);
});

test('a miss unticks the species, shown or given for another, and the box needs its two days again', () => {
  const W = warm('sci:sa', 31),
    ticked = [...W, row('n1', 1, DAY + 5000)];
  assert.strictEqual(box(ticked), 1);
  // the species shown and missed
  assert.strictEqual(box([...ticked, row('m1', 0, DAY + 6000)]), undefined);
  // while waiting: the first day is dropped too
  assert.strictEqual(box([...W, row('m1', 0, 60000)]), undefined);
  // the species given as the answer for another (a photo of sb, sa named): a miss on both units
  const g = [...ticked, row('m2', 0, DAY + 7000, {g: 'sci:sb', a: 'sci:sa'})];
  assert.strictEqual(box(g, 'sci:sa'), undefined, 'given for another');
  // after a miss the same rule again: the next qualifying right waits, a second day ticks
  // (the miss took the bar under Advanced: right answers on photos already seen bring it back without qualifying)
  const back = Array.from({length: 24}, (_, i) => row('w' + i + 'sci:sa', 1, DAY + 6100 + i * 1000)),
    again = [...ticked, row('m1', 0, DAY + 6000), ...back, row('n2', 1, DAY + 20000)];
  assert.ok(bar(again) >= 0.8, 'Advanced again');
  assert.strictEqual(box([...ticked, row('m1', 0, DAY + 6000), ...back]), undefined, 'seen photos qualify for nothing');
  assert.ok(box(again) < 0, 'waiting again');
  assert.strictEqual(box([...again, row('n3', 1, 2 * DAY + 7000)]), 1);
});

test('a Find the X that names nothing is a miss on the unit asked, the tapped unit’s box untouched', () => {
  const ticked = [...warm('sci:sa', 31), row('n1', 1, DAY + 5000)];
  assert.strictEqual(box(ticked), 1);
  // a photo of sb, sa tapped and never named (Find the A): nothing given for sa, its box stays
  const find = [...ticked, row('f1', 0, DAY + 6000, {g: 'sci:sb', a: 'sci:sa', m: 'quiz|f'})];
  assert.strictEqual(box(find, 'sci:sa'), 1);
  // the same answer outside a Find the X names sa for sb's photo: given, so sa unticks
  assert.strictEqual(box([...ticked, row('f1', 0, DAY + 6000, {g: 'sci:sb', a: 'sci:sa'})], 'sci:sa'), undefined);
});

test('an exam question ticks whatever its photo and its bar, on two days', () => {
  const x = [row('e1', 1, 0, {m: 'quiz|x'}), row('e1', 1, DAY + 1000, {m: 'quiz|x'})];
  assert.strictEqual(box([x[0]]), -(C.bxDay(T0) + 2));
  assert.strictEqual(box(x), 1, 'the same photo again, below Advanced: an exam question may reuse seen photos');
  assert.strictEqual(box([row('e1', 1, 0), row('e1', 1, DAY + 1000)]), undefined, 'an ordinary question on it does not');
});

test('the common-name species level and every subject: s: units box too; coral genera and families never', () => {
  const rows = Array.from({length: 40}, (_, i) => row('c' + i, 1, i * 1000, {g: 's:sc', ch: 's:sc f:X'}));
  const P = run([...rows, row('c99', 1, DAY, {g: 's:sc', ch: 's:sc f:X'})]).P;
  assert.strictEqual(P['s:sc'].bx, 1, 'a common-name species unit');
  const fam = Array.from({length: 40}, (_, i) => row('x' + i, 1, i * 1000, {g: 'f:X', ch: 'f:X s:sc'}));
  const Q = run([...fam, row('x99', 1, DAY, {g: 'f:X', ch: 'f:X s:sc'})]).P;
  assert.ok(!('bx' in Q['f:X']), 'a family unit has no box');
  const coral = Array.from({length: 40}, (_, i) =>
    C.logRow(
      {
        id: 'k' + i,
        t: new Date(T0 + i * 1000).toISOString(),
        g: 'Acropora',
        a: 'Acropora',
        ok: 1,
        m: 'quiz|c',
        ph: 'k' + i,
        ch: 'Acropora Porites',
        e: 0.8,
        th: 1,
        sc: {d: 0, r: 1}
      },
      'p'
    )
  );
  assert.ok(!('bx' in run(coral, {gen: {}}).P.Acropora), 'the corals have none');
});

test('the replay in two halves, the second on the first’s record, gives the same boxes as one replay', () => {
  const rows = [...warm('sci:sa', 31), row('n1', 1, 2 * 60000), row('n2', 1, DAY + 5000), row('m1', 0, DAY + 9000), row('n3', 1, 2 * DAY)];
  const whole = run(rows).P;
  for (let k = 1; k < rows.length; k++) {
    const first = C.replayProgress(rows.slice(0, k), {gen}),
      second = C.replayProgress(rows.slice(k), {gen, start: first}).p.P;
    assert.strictEqual(second['sci:sa'].bx, whole['sci:sa'].bx, 'split at ' + k);
  }
  // the photos of the first half are shown in the second: a repeated photo does not qualify
  const first = C.replayProgress(warm('sci:sa', 31), {gen});
  assert.strictEqual(C.replayProgress([row('w2sci:sa', 1, DAY)], {gen, start: first}).p.P['sci:sa'].bx, first.p.P['sci:sa'].bx);
});

test('the rows in any order, and an answer id twice, replay as in time order, once', () => {
  const rows = [...warm('sci:sa', 31), row('n2', 1, DAY + 5000)];
  const shuffled = rows.slice().reverse();
  assert.strictEqual(box(shuffled), box(rows));
  assert.strictEqual(box([...rows, rows[rows.length - 1].slice()]), 1);
});

test('the box is the log’s: replayedOf keeps it from the replay, never the saved copy’s', () => {
  const rep = run([...warm('sci:sa', 31), row('n1', 1, DAY + 5000)]),
    saved = {'sci:sa': {ok: 1, ko: 0, h: '1', ds: 0.5, dp: [1, 1], bx: 1}, 'sci:sb': {ok: 1, ko: 0, h: '1', bx: 1}},
    out = C.replayedOf(rep, saved, 10);
  assert.strictEqual(out['sci:sa'].bx, 1);
  const none = C.replayedOf(
    run([...warm('sci:sa', 31)].slice(0, 5)),
    {'sci:sa': {ok: 5, ko: 0, h: '11111', ds: 0.9, dp: [1, 1], bx: 1}},
    10
  );
  assert.ok(!('bx' in none['sci:sa']), 'the log has no qualifying answer: the saved copy’s box goes (rule D9)');
  // a device's merge keeps the box of the side that answered since the baseline
  const B = {'sci:sa': {ok: 4, ko: 0, h: '1111', bx: -5}},
    L = {'sci:sa': {ok: 5, ko: 0, h: '11111', bx: 1}},
    R = {'sci:sa': {ok: 4, ko: 0, h: '1111', bx: -5}};
  assert.strictEqual(C.mergeProgress(B, L, R)['sci:sa'].bx, 1);
});

test('the id scheme (REE-256): the sea slugs’ species are seaslug:sciname:Key, still species units; their genera and families are not', () => {
  assert.ok(C.bxSpecies('seaslug:sciname:s119434'));
  assert.ok(C.bxSpecies('seaslug:sciname:xgoniobranchussp5'));
  ['seaslug:genus:Goniobranchus', 'seaslug:family:Chromodorididae'].forEach(id => assert.ok(!C.bxSpecies(id), id));
  // the fish are in the scheme too since step 6b: fish:species:s091 (by common name) and fish:sciname:s091 (by scientific name),
  // their genera and families not; both spellings are read the same way
  assert.ok(C.idSwitched('fish'), 'the fish are switched: fish:species: and fish:sciname: ids');
  assert.ok(C.bxSpecies('fish:species:s091') && C.bxSpecies('fish:sciname:s091'));
  ['fish:genus:Chromis', 'fish:family:Damselfishes'].forEach(id => assert.ok(!C.bxSpecies(id), id));
  assert.ok(C.bxSpecies('s:s091') && C.bxSpecies('sci:s091'), 'the spelling from before the scheme');
});

test('a sea slug species replays its box under the scheme’s ids, as under the old ones', () => {
  const sp = 'seaslug:sciname:sa',
    other = 'seaslug:sciname:sb',
    g = {[sp]: {look: [other], fam: 'seaslug:genus:G'}, [other]: {look: [sp], fam: 'seaslug:genus:G'}};
  const rw = (f, ok, ms, u = sp) =>
    C.logRow(
      {
        id: 'a' + ++n,
        t: new Date(T0 + ms).toISOString(),
        g: u,
        a: ok ? u : sp,
        ok,
        m: 'quiz|c',
        ph: f,
        ch: sp + ' ' + other,
        e: 0.8,
        th: 1,
        sc: {d: 0, r: 1}
      },
      'p'
    );
  const rows = [...Array.from({length: 31}, (_, i) => rw('w' + i, 1, i * 1000)), rw('n1', 1, DAY + 5000)];
  assert.strictEqual(C.replayProgress(rows, {gen: g}).p.P[sp].bx, 1);
  assert.strictEqual(C.replayProgress(rows.slice(0, 31), {gen: g}).p.P[sp].bx, -(C.bxDay(T0) + 2));
});

test('the box survives the id move of a switched subject: a record keeps it under its new id, the one with more answers wins a collision', () => {
  const up = id => C.idUp(id, 'seaslug'),
    rec = {'sci:sa': {ok: 9, ko: 1, h: '1111', bx: 1}, 'sci:sb': {ok: 5, ko: 0, h: '11111', bx: -20771}},
    key = C.subjKey('seaslug', 'progress');
  // a saved copy: the sheet's and the device's move (idCopy) keep the record whole
  const moved = JSON.parse(C.idCopy({[key]: JSON.stringify(rec)}, id => up(id), ['seaslug'])[key]);
  assert.strictEqual(moved['seaslug:sciname:sa'].bx, 1);
  assert.strictEqual(moved['seaslug:sciname:sb'].bx, -20771);
  assert.ok(!('sci:sa' in moved), 'under the new id only');
  // a replay the sheet answers (idReplay)
  const rp = C.idReplay({rv: 7, n: 2, rec, ids: [], fp: '', st: ''}, up);
  assert.strictEqual(rp.rec['seaslug:sciname:sa'].bx, 1);
  // a copy that holds both spellings of one species: the record with more answers stays whole, its box with it
  const both = JSON.parse(
    C.idCopy(
      {[key]: JSON.stringify({'sci:sa': {ok: 9, ko: 1, h: '1', bx: 1}, 'seaslug:sciname:sa': {ok: 2, ko: 0, h: '11', bx: -5}})},
      id => up(id),
      ['seaslug']
    )[key]
  );
  assert.strictEqual(both['seaslug:sciname:sa'].bx, 1);
});

test('the boxes are a new rules version of each subject with species units (rule D5), no card (rule D6)', () => {
  ['fish', 'seaslug'].forEach(id => {
    // (the boxes' version, whichever later ones follow it: the fish's 11 and the sea slugs' 7 are the id scheme's, REE-256)
    const L = C.rvsOf(id),
      box = L.find(x => /hidden checklist/.test(x.why));
    assert.ok(box, id);
    assert.strictEqual(box.msg, null, id + ': silent');
    L.forEach((x, i) => assert.strictEqual(x.v, i + 1, id + ': numbered from 1 with no gap'));
  });
});
