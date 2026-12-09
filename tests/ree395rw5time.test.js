require('./slot.js').testGuard();
// @slow: the time block fitted twice on made-up players, each player left out in turn (a planted link, and none)
// REE-406, lane T1: the time block of the offline fit (tools/studies/ree395/rewrite-pr5/timefit.py). Made-up players and
// answers only (rules D1, D2): the joint update with the answer alone is core/ability.js stateStep's; a planted link and
// a planted unit intensity switch on through the fit's acceptance test, and with nothing planted nothing switches on;
// check_block accepts what the run recorded. Q316_PYTHON: another python3.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tools', 'studies', 'ree395', 'rewrite-pr5'),
  PY = process.env.Q316_PYTHON || 'python3';
const py = (args, opt = {}) => spawnSync(PY, ['-B', ...args], {encoding: 'utf8', timeout: 240000, ...opt});
const SRC = fs.readFileSync(path.join(DIR, 'timefit.py'), 'utf8');

test('timefit.py --selftest: a planted link and a planted unit intensity switch on, nothing planted switches nothing on', () => {
  const r = py([path.join(DIR, 'timefit.py'), '--selftest']);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const o = JSON.parse(r.stdout);
  assert.deepStrictEqual(o.bad, []);
  const on = w => Object.keys(o.parts[w]).filter(c => o.parts[w][c].on);
  // planted: L_right 0.6 and units' intensities of spread 0.4; the link's size is found on the other players with its
  // sign, and the unit's spread near the planted one; L_wrong, which was not planted, stays off
  assert.deepStrictEqual(on('planted'), ['U', 'R']);
  const R = o.parts.planted.R;
  assert.ok(R.gain > 0 && R.p_maxt <= 0.05 && R.better >= 8 && R.zero_folds === 0, JSON.stringify(R));
  assert.ok(R.size_folds[1] > 0.3, 'every fold finds the link: ' + JSON.stringify(R.size_folds));
  assert.ok(Math.abs(o.parts.planted.U.sd - 0.4) < 0.15, JSON.stringify(o.parts.planted.U));
  // a test player who types every answer has no timed answer: left out of the time side's comparisons (10 of 11), kept
  // in the links' (their answers are judged); a family left under 5 players cannot tell; no NaN reaches the file
  assert.deepStrictEqual(o.extra.typed, {tested_players: 11, time_side_players: 10, links_players: 11});
  assert.deepStrictEqual(o.extra.kept, [6, 4]);
  assert.deepStrictEqual(o.extra.recorded, [6, 4], 'the step records the gains of the players it kept');
  assert.deepStrictEqual(o.extra.on, [true, false]);
  assert.strictEqual(o.extra.why4, 'the measure cannot tell');
  assert.strictEqual(o.extra.nan_refused, true, 'write_params refuses NaN');
  // six test players, two typing every answer: the time side keeps 4 and cannot tell, its parts carry their players
  // only; the links keep 6; check_block accepts the honest block and refuses it with a reading or a verdict changed
  const G = o.extra.gate;
  assert.strictEqual(G.tested_players, 6);
  assert.deepStrictEqual(G.U, ['the measure cannot tell', {players: 4}]);
  assert.deepStrictEqual(G.P, ['the measure cannot tell', {players: 4}]);
  assert.strictEqual(G.R_players, 6);
  assert.deepStrictEqual(G.honest, []);
  assert.ok(
    G.reading.some(b => /the reading of U is not what its recorded gains give/.test(b)),
    JSON.stringify(G.reading)
  );
  assert.ok(
    G.passing.some(b => /recorded as passing, the rule gives failing \(the measure cannot tell\)/.test(b)),
    JSON.stringify(G.passing)
  );
  // L_right on refits the time side: the unit's spread written is that fit's, as sigma and the nodes are
  const F = o.extra.refit;
  assert.ok(F.LR > 0 && F.U_sd === F.sd_tu && F.B_sigma === F.sigma, JSON.stringify(F));
  assert.strictEqual(o.parts.planted.U.sd, F.sd_tu);
  // none: every part off, each for a reason the rule gives; the enlarging families cannot tell (no mark logged)
  assert.deepStrictEqual(on('none'), []);
  for (const c of ['U', 'P', 'R', 'W']) assert.strictEqual(o.parts.none[c].why, 'held-out gain within chance', c);
  assert.strictEqual(o.parts.none.X.why, 'not testable on this base', 'kappa needs a time intensity on');
  for (const c of ['EP', 'E', 'EX']) assert.strictEqual(o.parts.none[c].why, 'the measure cannot tell', c);
});

test('timefit.py run refuses an export inside the repository, and takes the machine slot after its arguments (rule W24)', () => {
  const r = py([path.join(DIR, 'timefit.py'), 'run', path.join(ROOT, 'rw5-time-export.json')]);
  assert.strictEqual(r.status, 2);
  assert.match(r.stdout, /outside the repository/);
  const main = SRC.slice(SRC.indexOf('def main(argv):'));
  const guard = main.indexOf("slot.guard('tools/studies/ree395/rewrite-pr5/timefit.py')");
  assert.ok(guard > main.indexOf('outside_repo(src)') && guard > main.indexOf("'--selftest'"), 'after the arguments and the self-test');
  assert.ok(guard < main.indexOf('json.load('), 'before the export is read');
  assert.strictEqual((SRC.match(/slot\.guard\(/g) || []).length, 1, 'only on the run path');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rw5t-'));
  const prep = spawnSync('node', [path.join(DIR, 'timeprep.js'), d, path.join(d, 'f.json'), path.join(ROOT, 'rw5-time-export.json')], {
    encoding: 'utf8'
  });
  assert.notStrictEqual(prep.status, 0);
  assert.match(prep.stderr, /outside the repository/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'rw5-time-export.json')));
});
