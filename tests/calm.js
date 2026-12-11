// Playwright's chromium for the smoke tests, with every context opened under prefers-reduced-motion: reduce unless it asks
// for something else (test-suite review P10, 2026-11-04, approved by Pierre): no entrance animation to wait for or to finish
// by hand, fewer frames to draw on a machine several sessions share (a boot measured about 0.30 CPU-s instead of 0.43).
// A check about motion passes reducedMotion itself: the right-answer celebration in pages.smoke.js (both values), and the
// brand-new player (newPlayer), who plays as a phone with no setting does. Tools that measure (tools/perf.js...) keep
// Playwright as it is. Every launch takes the machine slot first (tests/slot.js, rule W24): a smoke that forgot to call
// slot() still waits its turn; one that did runs in its own slot at once.
const path = require('path'),
  fs = require('fs'),
  {execFileSync} = require('child_process'),
  pw = require('playwright'),
  slot = require('./slot.js');
// The players' copy of the curation (curation-play.json, which the deploy writes: tools/curplay.py), written here too
// when it is missing or older than curation.json, so every smoke plays the file the site serves.
const ROOT = path.join(__dirname, '..');
const curPlay = () => {
  const mt = f => {
    try {
      return fs.statSync(path.join(ROOT, f)).mtimeMs;
    } catch (e) {
      return -1;
    }
  };
  if (mt('curation-play.json') < mt('curation.json'))
    execFileSync('python3', [path.join(ROOT, 'tools', 'curplay.py'), ROOT], {stdio: 'ignore'});
};
// Each context also gets tests/lightstub.js first: a test's sheet stub reads the app's light saves as the script does;
// and tests/facheck.js: every false-alarm rate read from the app's table checked against the scan (core.js FA_CHECK),
// every storage value kept parsed against a fresh read (sync.js KEPT_CHECK), every view of the state version read again
// against a computation now (app.js VIEW_CHECK).
const LIGHTSTUB = path.join(__dirname, 'lightstub.js'),
  FACHECK = path.join(__dirname, 'facheck.js'),
  BASICSOFFER = path.join(__dirname, 'basicsoffer.js'),
  GUESTCARD = path.join(__dirname, 'guestcard.js');
const calm = b => {
  const nc = b.newContext.bind(b);
  b.newContext = async (o = {}) => {
    const c = await nc({reducedMotion: 'reduce', ...o});
    await c.addInitScript({path: LIGHTSTUB});
    await c.addInitScript({path: FACHECK});
    // and tests/basicsoffer.js: the basics offer of a new player skipped, unless the smoke is about it (window.keepBasicsOffer).
    await c.addInitScript({path: BASICSOFFER});
    // and tests/guestcard.js: the guest card of a player not signed in continued as a guest, unless the smoke is about it
    // (window.keepGuestCard).
    await c.addInitScript({path: GUESTCARD});
    // A smoke that asks (REEFID_IDVISIBLE=1: tests/pages.smoke.js) has the text on every page of every context read for a unit's id
    // shown as a name (tests/idvisible.js); what it finds is in idvisible.hits, which that smoke fails on at its end.
    if (process.env.REEFID_IDVISIBLE) await require('./idvisible.js').install(c);
    return c;
  };
  return b;
};
module.exports = {
  ...pw,
  chromium: {
    launch: async (...a) => {
      curPlay();
      await slot(path.basename(process.argv[1] || 'smoke'));
      return calm(await pw.chromium.launch(...a));
    }
  }
};
