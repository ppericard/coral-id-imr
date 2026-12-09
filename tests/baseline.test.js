require('./slot.js').testGuard();
// The frozen engine baselines (tools/baseline/README.md; REE-395, the rewrite's PR 3): today's scorer and selectors kept
// runnable, byte for byte, after the live engine moves on. Each version's files are the ones of the main commit it was cut
// from; its outputs on the made-up log and offers of tools/baseline/pin.js are those recorded on that commit's own
// core.js and model.js; no edit of the live engine reaches them; the replays name the one they run. Made-up players,
// units and photos only: nothing reaches the real sheet or the real log (rules D1, D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {execFileSync} = require('child_process');
const C = require('../core.js');
const BL = require('../tools/baseline/load.js'),
  PIN = require('../tools/baseline/pin.js');
const ROOT = path.join(__dirname, '..'),
  DIR = path.join(ROOT, 'tools', 'baseline');
const VERSIONS = JSON.parse(fs.readFileSync(path.join(DIR, 'versions.json'), 'utf8'));

// v1's hashes, recorded on main's core.js and model.js at 4dde8d58 (before the switch-on) before the copy was made, and
// written here as well as in versions.json: a pin changed in one place only fails.
const V1 = {
  commit: '4dde8d58287570422d6bd40fd91f6375b8003dda',
  scorer: '8d4d04a7d65261fa56d6cee95162e0e89e04d44503d2cd45fa7f7e71ebc35cd9',
  selectors: '79d6d579648e8111ab2de1f5cdddef7455745033f641004dcd5e1861f5825e50'
};

// The commit, when this checkout has it (CI's checkout is 2 commits deep: then the blob ids alone answer).
const git = args => {
  try {
    return execFileSync('git', args, {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch (e) {
    return null;
  }
};

test('the versions: v1 is listed, each with its commit, its files and its pins', () => {
  assert.ok(BL.versions().includes('v1'));
  BL.versions().forEach(v => {
    const E = VERSIONS[v];
    assert.match(E.commit, /^[0-9a-f]{40}$/, v);
    assert.ok(Object.keys(E.files).length && E.pins && E.pins.scorer && E.pins.selectors, v);
    assert.ok(E.selectors.cuts.length && E.selectors.names.length, v);
  });
  assert.throws(() => BL.core('v0'), /no baseline v0/);
});

test("each version's folder holds its files and no other, each the one frozen from its commit, byte for byte", t => {
  BL.versions().forEach(v => {
    const E = VERSIONS[v];
    assert.deepStrictEqual(fs.readdirSync(path.join(DIR, v)).sort(), Object.keys(E.files).sort(), `${v}: nothing slipped in or out`);
    Object.entries(E.files).forEach(([name, f]) => {
      const buf = fs.readFileSync(path.join(DIR, v, name));
      assert.strictEqual(BL.sha256(buf), f.sha256, `${v}/${name} sha256`);
      assert.strictEqual(BL.blobOf(buf), f.blob, `${v}/${name} git blob`);
      const there = git(['rev-parse', '--verify', '--quiet', `${E.commit}:${f.from}`]);
      if (there) assert.strictEqual(there, f.blob, `${v}/${name} is ${E.commit}'s ${f.from}`);
      else t.diagnostic(`${E.commit} is not in this checkout: ${v}/${name} checked by its recorded blob id only`);
      // a frozen file loads nothing of the repository: no require at all
      assert.ok(!/\brequire\(/.test(buf.toString('utf8')), `${v}/${name} requires nothing`);
    });
  });
});

test("v1 is today's engine before the switch-on: its commit, its settings and its pins", () => {
  const E = VERSIONS.v1;
  assert.strictEqual(E.commit, V1.commit);
  assert.deepStrictEqual(E.pins, {scorer: V1.scorer, selectors: V1.selectors});
  const B = BL.core('v1'),
    S = BL.selectors('v1');
  assert.deepStrictEqual(
    B.SUBJECTS.map(x => [x.id, B.rvOf(x.id), B.stateOn(x.id)]),
    [
      ['coral', 18, false],
      ['fish', 11, false],
      ['seaslug', 8, false]
    ],
    'the rules versions before the switch-on, the player state off'
  );
  assert.deepStrictEqual(B.ELO, {th0: 0, kmax: 0.8, kmin: 0.25, n: 15, lo: -1.5, hi: 3, vr: 0.1, vg: 2});
  assert.deepStrictEqual(B.RTIME, {K: 1.5, LO: 0.5, HI: 1.5, MIN: 10});
  assert.deepStrictEqual([S.SEL_V, S.SERVE, S.SHADOW, S.SHADOW_BAND, S.INTRO.HOLD, S.INTRO.SLACK], [4, 1, 1, 0.1, 1.5, 0.1]);
});

test('each version gives the outputs recorded on the main it was cut from', () => {
  BL.versions().forEach(v => assert.deepStrictEqual(PIN.hashes(BL.core(v), BL.selectors(v)), VERSIONS[v].pins, v));
});

test('the made-up log reaches what the pins hold: answers replayed in every arm, every bracket case', () => {
  const B = BL.core('v1'),
    S = BL.selectors('v1'),
    o = PIN.scorer(B),
    s = PIN.selectors(S);
  ['served', 'time off', 'moving average', 'memory off'].forEach(k => assert.ok(o[k].answers.length > 400, k));
  const es = k => o[k].answers.map(x => x[2].e).join();
  assert.notStrictEqual(es('served'), es('time off'), 'the response time moves the abilities');
  assert.notStrictEqual(es('served'), es('memory off'), 'the photo memory moves the expectations');
  assert.ok(
    o.hold.some((h, i) => h !== PIN.madeUpLog()[i][7]),
    'the format offsets move the hold'
  );
  assert.deepStrictEqual([...new Set(s.bracket.map(b => b[3].fb))].sort(), ['', 'easy', 'gap', 'hard', 'one']);
  assert.ok(new Set(s.shadow.map(b => b[5].fb)).size >= 4, 'selector B: a bracket and its fallbacks');
});

test('no edit of the live engine reaches a baseline', () => {
  const B = BL.core('v1');
  assert.notStrictEqual(B, C, 'the baseline is a module of its own');
  assert.notStrictEqual(B.ELO, C.ELO);
  // An edit to the live engine, as a later PR would make it: the live outputs move, the baseline's do not.
  const kmax = C.ELO.kmax,
    K = C.RTIME.K;
  try {
    C.ELO.kmax = 0.5;
    C.RTIME.K = 1;
    const live = PIN.hashes(C, BL.selectors('v1')).scorer;
    assert.notStrictEqual(live, V1.scorer, 'the live edit changes the live scorer');
    assert.strictEqual(PIN.hashes(B, BL.selectors('v1')).scorer, V1.scorer, 'and not the baseline');
  } finally {
    C.ELO.kmax = kmax;
    C.RTIME.K = K;
  }
  // The selectors read the baseline's own core, not the live one's.
  const S = BL.selectors('v1');
  assert.strictEqual(S.fullP(0, 0, 0, 4), 0.625);
});

test('a baseline file that changed is refused, never run', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reefid-baseline-'));
  try {
    fs.mkdirSync(path.join(tmp, 'v1'));
    const core = fs.readFileSync(path.join(DIR, 'v1', 'core.js'), 'utf8'),
      model = fs.readFileSync(path.join(DIR, 'v1', 'model.js'), 'utf8');
    fs.writeFileSync(path.join(tmp, 'v1', 'core.js'), core.replace('kmax: 0.8', 'kmax: 0.9'));
    fs.writeFileSync(path.join(tmp, 'v1', 'model.js'), model);
    assert.throws(() => BL.core('v1', tmp), /not the file frozen/);
    assert.throws(() => BL.selectors('v1', tmp), /not the file frozen/);
    fs.writeFileSync(path.join(tmp, 'v1', 'core.js'), core);
    fs.writeFileSync(path.join(tmp, 'v1', 'model.js'), model.replace('const SEL_V = 4;', 'const SEL_V = 5;'));
    assert.throws(() => BL.selectors('v1', tmp), /not the file frozen/);
    assert.throws(() => BL.modelSource('v1', tmp), /not the file frozen/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});

test('the replays name their baseline: --baseline, today arm by the baseline named, v1 by default', () => {
  const ST = path.join(ROOT, 'tools', 'studies', 'ree395');
  ['rewrite-pr6/replay.js', 'rewrite-pr6/timereplay.js', 'photo-memory/replay.js'].forEach(f => {
    const src = fs.readFileSync(path.join(ST, f), 'utf8');
    assert.ok(src.includes("const BASE = opt('--baseline') || 'v1';") && src.includes('TODAY = BL.scorer(BASE, C);'), f);
  });
  assert.strictEqual(BL.scorer('live', C), C);
  assert.strictEqual(BL.scorer('v1', C), BL.core('v1'));
  // PR 6's today arm on the made-up log, by the baseline: the baseline's own replay, answer by answer.
  const RP = require('../tools/studies/ree395/rewrite-pr6/replay.js'),
    B = BL.core('v1'),
    log = PIN.madeUpLog(),
    rows = log.map(r => ({row: r, p: r[0]})),
    today = RP.replays(rows, PIN.GEN, B, PIN.GEN).today(),
    own = new Map();
  B.replayProgress(log, {gen: PIN.GEN, onAnswer: (r, a) => own.set(r, a.e)});
  assert.ok(own.size > 400);
  rows.forEach(x => assert.strictEqual(today.get(x), own.get(x.row)));
  const k2 = log.find(r => r[B.LOG_SC] && r[5] === 'quiz|k2');
  assert.strictEqual(RP.full(0.6, {row: k2}, B), B.holdE(0.6, 'quiz|k2', k2[10], k2[B.LOG_SC]));
  assert.notStrictEqual(RP.full(0.6, {row: k2}, B), 0.6, "the full prediction reads the format's logged offset");
});
