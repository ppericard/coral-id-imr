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

const GS = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sync', 'src', 'statemodel.gs'), 'utf8');
const STM = new Function(GS.replace('\nconst STATE_MODEL_ = ', '\nreturn '))();
const held = ctx => ({
  stateModels: () => STM,
  statePm: () =>
    C.statePhotoMap([
      ctx.DATA && ctx.DATA.gen,
      ctx.DATA && (ctx.DATA.x || {}).gen,
      ctx.TREEU && typeof ctx.TREEU === 'object' ? ctx.TREEU.gen : null
    ])
});
module.exports = {STM, held};
