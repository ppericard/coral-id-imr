// The player state's models as a device holds them once it has read ?stm=1 (model.js stateModels, statePm; sync.js
// loadStm), for tests that run sync.js on stubs against the sync script on an in-memory sheet (tests/gas.js): that
// script replays under the rules versions that switch the state on (core.js rvState; RVS 19, FISH_RVS 12, SEASLUG_RVS 9),
// so the device adopts its replays only while it holds the model each version names (sync.js replayAdopt). STM: the
// models as the script serves them (tools/sync/src/statemodel.gs, STATE_MODEL_), the units in the scheme's form the app
// holds. held(ctx): the two readers, statePm reading the page's own content (DATA, TREEU) as model.js does. A test of a
// device without the model passes its own stateModels.
const fs = require('fs'),
  path = require('path');
const C = require('../core.js');

// Each subject's is the one its rules in force name, of the script's two tables (core.js stateServing, Code.gs stmNow_:
// STATE_MODEL_, and STATE_REFIT_ since the refit of REE-478 was switched on).
const table = (file, name) =>
  new Function(
    fs.readFileSync(path.join(__dirname, '..', 'tools', 'sync', 'src', file), 'utf8').replace(`\nconst ${name} = `, '\nreturn ')
  )();
const STM = C.stateServing([table('statemodel.gs', 'STATE_MODEL_'), table('staterefit.gs', 'STATE_REFIT_')]);
const held = ctx => ({
  stateModels: () => STM,
  statePm: () =>
    C.statePhotoMap([
      ctx.DATA && ctx.DATA.gen,
      ctx.DATA && (ctx.DATA.x || {}).gen,
      ctx.TREEU && typeof ctx.TREEU === 'object' ? ctx.TREEU.gen : null
    ])
});
// The state option of the sheet's replay under subject sid's rules in force (Code.gs stateRpl_), for a test's expected
// replay of rows in the ids of form (core.js idForm: '' the bare ids of before an app that names no subject sends): the
// served model renamed into that form (core.js stateModelsAsk, idAsk; null: the form the sheet keeps, core.js idKept,
// for rows in the scheme), the photo records of the subject's content documents docs as the sheet reads them from main
// (statePm_, core.js statePhotoMap). models: other served models (a test that changes the sheet's STATE_MODEL_ the same
// way).
const sheetState = (sid, docs, form = '', models = STM) =>
  C.stateFor(sid, C.rvOf(sid), C.stateModelsAsk(models, form === null ? C.idKept : C.idAsk(C.idForm(form))), C.statePhotoMap(docs));

// Made-up players on a subject's real content (tests/stateon.test.js, tests/rec.test.js). content(sid): the subject's
// content as the sheet reads it from main (Code.gs mainJson_: its ids in the scheme), its replay units (subjGen_) and its
// photo records (statePm_).
const ROOT = path.join(__dirname, '..');
function content(sid) {
  const S = C.subjectOf(sid),
    file = S.replay ? 'data.json' : S.replayed.file || S.pool.files[0],
    doc = C.idsOfFile(JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')), file),
    gen = S.replayed.gen(doc),
    pm = C.statePhotoMap([doc]);
  return {S, gen, pm};
}
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// One made-up player's answers on the subject's real units and photos (n answers, right with chance pr), as the
// replay's rows: the mark and the rank the game gives (core.js logRow).
function rowsOf(sid, gen, pm, n, pr, seed, who = 'p') {
  const R = rng(seed),
    units = Object.keys(gen).slice(0, 14),
    files = Object.keys(pm).slice(0, 80),
    rows = [];
  for (let i = 0; i < n; i++) {
    const t = units[Math.floor(R() * units.length)],
      ok = R() < pr,
      chs = [t, ...units.filter(u => u !== t).slice(0, 3)];
    rows.push(
      C.logRow(
        {
          id: who + i,
          t: new Date(Date.UTC(2026, 11, 1, 6, 0, i)).toISOString(),
          s: sid,
          g: t,
          a: ok ? t : chs[1],
          ok: ok ? 1 : 0,
          m: i % 7 === 3 ? 'quiz|k2' : 'quiz',
          ph: files[i % files.length],
          ch: chs.join(' '),
          rt: 3 + (i % 6),
          zm: i % 9 === 0 ? 1 : 0,
          rk: C.subjectOf(sid).rank || 'genus',
          sc: {d: Math.round((R() - 0.5) * 100) / 100, m: 0, i: 0}
        },
        who
      )
    );
  }
  return rows;
}
// The state option under subject sid's rules in force for rows in the scheme (the form the sheet keeps).
const stOn = (sid, pm, models = STM) => C.stateFor(sid, C.rvOf(sid), C.stateModelsAsk(models, C.idKept), pm);
module.exports = {STM, held, sheetState, content, rowsOf, stOn};
