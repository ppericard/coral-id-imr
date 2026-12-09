// REE-395, the engine rewrite's PR 8 (docs/LEARNING.md "Offers over the whole tree"): the offline replay check of the
// offers logged in shadow. From one logged answer (its Context's selection record s, docs/spec/answer.md "Context", with o
// and the marks of the inputs the device read beside it: model.js offerMarks) and the inputs kept by those marks, it
// rebuilds the offers (model.js wholeOffers) and compares them with the logged o, byte for byte (Pierre, 2026-12-10 06:05:
// «s'il suffit de rajouter les versions au journal pour pouvoir recalculer, ben oui, dans ce cas-là, on peut le faire si
// ça prend pas beaucoup de place»; the decision: docs/decisions/2026-12-10-offer-inputs-logged.md).
//
// The inputs, each found by its mark in the record (inputs is {P, play, met, stats, models}):
// - P: the player's records before the answer, as the replay of the Answers log rebuilds them (core.js replayProgress,
//   rule D9); the answers count that seeds the sample is read from them (model.js answersSoFar);
// - play[pl]: the units in play (app.js pool), a list;
// - met[mt]: the units met and ready: {intro: the intro map (model.js introMap), clock: the answer clock {c, n} (tally)};
// - stats[ps]: the pooled statistics the device held: {photos, conf, gd, ptm, mem, fmt} (model.js PSTAT, PCONF, PGD, PTM,
//   PMEM, PFMT);
// - models[md]: the served state model (core.js stateModelOf's), none when the record has no md;
// - fl and im, logged as they are: the first-launch answer in force and the IMR answer.
// The content (the Context's cv, the answer's), the app build (b) and the rules version (r) name the engine to load: E is
// model.js in a vm with that content (tools/ratedworld.js engine on the fixture, tests/offerreplay.test.js).
// Read-only: it fetches nothing, writes nothing outside the vm it is given, and reads no real row by itself (rule D1).
//
//   node tools/studies/ree395/offerreplay.js <answer.json> <inputs.json> [coral|fish|seaslug]
//
// answer.json: {s: the record}; inputs.json as above. Runs the rated world's engine of the subject (tools/ratedworld.js,
// the committed units) and prints {same, rec, logged, marks: each mark rebuilt and whether it is the logged one}.
const vm = require('vm');
const C = require('../../../core.js');

// A copy made in the vm's realm (the engine's objects are its own).
const into = (ctx, x) => (x === undefined ? undefined : vm.runInContext(`(${JSON.stringify(x)})`, ctx));
const copy = x => (x === undefined || x === null ? x : JSON.parse(JSON.stringify(x)));
// The marks the replay needs beside o.
const MARKS = ['pl', 'ps', 'mt', 'md', 'fl', 'im'];

// What the device held when it made the offers on engine E (model.js in a vm), on the units in play play and the model M:
// the inputs to keep, each by its mark. A device's part of the fixture (tests/offerreplay.test.js), and what a kept store
// holds for a real one.
function inputsOf(E, play, M) {
  const ctx = E.ctx,
    get = vm.runInContext(
      '({intro: introMap(), clock: {c: tally(), n: answersSoFar()}, stats: {photos: PSTAT, conf: PCONF, gd: PGD, ptm: PTM, mem: PMEM, fmt: PFMT}})',
      ctx
    );
  return {P: copy(ctx.P), play: copy(play), met: copy({intro: get.intro, clock: get.clock}), stats: copy(get.stats), model: copy(M)};
}
// The inputs of several devices' answers kept by their marks (each answer's record s): {P: by answer, play, met, stats,
// models}.
function keep(store, s, inp) {
  store.play[s.pl] = inp.play;
  store.met[s.mt] = inp.met;
  store.stats[s.ps] = inp.stats;
  if (s.md) store.models[s.md] = inp.model;
  return store;
}
// The offers rebuilt on engine E from the logged record s and the kept inputs (P the records before the answer): {same: the
// rebuilt o is the logged one, rec, logged, marks: {mark: [rebuilt, logged]}, missing: the marks with no kept input}.
function rebuild(E, s, inputs) {
  const rec = C.selCheck(s);
  if (!rec || !rec.o) return {same: false, why: 'no record with o'};
  const missing = [
    !inputs.play[rec.pl] && 'pl',
    !inputs.met[rec.mt] && 'mt',
    !inputs.stats[rec.ps] && 'ps',
    rec.md && !inputs.models[rec.md] && 'md'
  ].filter(Boolean);
  if (missing.length) return {same: false, missing};
  const ctx = E.ctx,
    st = inputs.stats[rec.ps],
    met = inputs.met[rec.mt];
  ctx.P = into(ctx, inputs.P);
  ctx.__in = into(ctx, {st, met, fl: rec.fl || '', im: rec.im === 1});
  vm.runInContext(
    [
      'PSTAT = __in.st.photos; PCONF = __in.st.conf; PGD = __in.st.gd; PTM = __in.st.ptm; PMEM = __in.st.mem; PFMT = __in.st.fmt;',
      'INTROS = __in.met.intro; CB = {...CB, c: __in.met.clock.c, n: __in.met.clock.n};',
      'store.set(startK(), __in.fl ? {c: __in.fl} : null);',
      'imrNow = (x => () => x)(__in.im);',
      // nothing kept from another answer's inputs
      'OFFER_DATA = null; OFFER_U = null; STATS_FP = null; if (typeof GDIFF !== "undefined") GDIFF = {};'
    ].join('\n'),
    ctx
  );
  delete ctx.__in;
  const F = vm.runInContext('({wholeOffers, answersSoFar})', ctx),
    play = into(ctx, inputs.play[rec.pl]),
    M = rec.md ? into(ctx, inputs.models[rec.md]) : null,
    W = F.wholeOffers({at: F.answersSoFar(), play, M}),
    marks = Object.fromEntries(MARKS.map(k => [k, [W && W.marks[k] !== '' ? W.marks[k] : undefined, rec[k]]]));
  return {same: !!W && W.rec === rec.o, rec: W ? W.rec : null, logged: rec.o, marks};
}

module.exports = {MARKS, inputsOf, keep, rebuild};

if (require.main === module) {
  const fs = require('fs'),
    RW = require('../../ratedworld.js'),
    [a, i, subject = 'coral'] = process.argv.slice(2);
  if (!a || !i) {
    console.error('usage: node tools/studies/ree395/offerreplay.js <answer.json> <inputs.json> [coral|fish|seaslug]');
    process.exit(2);
  }
  const ans = JSON.parse(fs.readFileSync(a, 'utf8')),
    inputs = JSON.parse(fs.readFileSync(i, 'utf8')),
    U0 = RW.unitsOf(subject === 'coral' ? 'coral' : 'fish'),
    U = subject === 'seaslug' ? {...U0, subject: 'seaslug'} : U0,
    E = RW.engine(U, RW.world(U0, 3), {app: 'truth', seed: 1});
  const out = rebuild(E, ans.s, inputs);
  console.log(JSON.stringify(out, null, 1));
  process.exit(out.same ? 0 : 1);
}
