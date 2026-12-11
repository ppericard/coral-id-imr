// REE-256 S2, the gate's proof on old app shells (docs/reviews/2026-12-11-id-scheme-plan.md §3, "The gate's proof"):
// three app shells taken from the history (before the sea slugs' switch, 6a; between the fish's, 6b, and the corals', 6c;
// after 6c), each with a device holding queued answers in its own spelling, run against the gated sync script of this
// checkout on the in-memory sheet (tests/gas.js). Each old shell's sync.js runs in its own tests/syncpage.js of the time,
// with its own core.js, progress.js, app.js and data files; the sheet is this checkout's tools/sync/Code.gs. Then today's
// shell (this checkout's sync.js) starts on the device the old one left (its one-time moves, core.js idsMove) and sends.
// Checked for each: the old shell's requests are refused with 'update' only or accepted, nothing in an old spelling is
// stored, the device's queues stay whole after a refusal, and in the end every queued answer is logged once, in the scheme.
//
// Reads the history with git (git archive of each revision into a temporary folder, deleted after); writes nothing in the
// repository and sends nothing anywhere (rule D1); made-up names (rule D2). CI fetches two commits only, so this is a
// study run by hand, not a test:
//
//   node tools/studies/ree256-gate/oldshells.js [--json]
//
// Exits 1 when a check fails.
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const SHELLS = [
  ['before 6a (all three subjects in the old ids)', '19e6e9f8'],
  ['between 6b and 6c (the corals still old)', '987e30a2'],
  ['after 6c (every subject in the scheme)', '24a3eecc']
];
const FILES = ['core.js', 'core', 'sync.js', 'progress.js', 'app.js', 'data.json', 'curation.json', 'fish.json', 'seaslug.json', 'tests'];
const later = async () => {
  for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r));
};
const copy = o => JSON.parse(JSON.stringify(o));
const lsOf = ctx => {
  const o = {};
  for (let i = 0; i < ctx.localStorage.length; i++) o[ctx.localStorage.key(i)] = ctx.localStorage.getItem(ctx.localStorage.key(i));
  return o;
};
const rows = (s, tab) => (s.sheets[tab] ? copy(s.sheets[tab].rows.slice(1).filter(r => r && r.some(c => c !== '' && c != null))) : []);

// The files of FILES at rev, written under a new temporary folder (git show of each: git archive leaves tests/ out, by
// .gitattributes export-ignore); tests/ only its own files, not its sub-folders.
function checkout(rev) {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'reefid-shell-'));
  const git = (args, o = {}) => cp.execFileSync('git', args, {cwd: ROOT, maxBuffer: 1 << 30, ...o});
  FILES.forEach(f => {
    const L = String(git(['ls-tree', f === 'tests' ? '' : '-r', '--name-only', rev, '--', f === 'tests' ? 'tests/' : f].filter(Boolean)))
      .split('\n')
      .filter(Boolean);
    L.forEach(p => {
      const t = path.join(dir, p);
      fs.mkdirSync(path.dirname(t), {recursive: true});
      try {
        fs.writeFileSync(t, git(['show', rev + ':' + p], {stdio: ['ignore', 'pipe', 'ignore']}));
      } catch (e) {} // a sub-folder of tests/
    });
  });
  return dir;
}

// A page served as the deployed site serves it: its build in <meta name="build"> and app.js's stamp in its link, which
// sync.js appVer sends as av (the harness's own page has neither, and sends none). b: the build number.
function deployed(P, b) {
  const q = P.ctx.document.querySelector;
  P.ctx.document.querySelector = sel =>
    /name="build"/.test(sel) ? {content: String(b)} : /app\.js\?v=/.test(sel) ? {href: 'app.js?v=' + (b * 7919).toString(16).padStart(10, '0')} : q(sel);
  return P;
}

async function shell(label, rev, NEW, C) {
  const dir = checkout(rev),
    out = {shell: label, rev, checks: []};
  const ok = (what, cond, detail) => out.checks.push({what, ok: !!cond, ...(detail === undefined ? {} : {detail})});
  try {
    const OLD = require(path.join(dir, 'tests', 'syncpage.js'));
    const s = NEW.loadCodeGs(NEW.withData()); // the gated script of this checkout
    // 1. A signed-in device: three answers played on the old shell, then its sync.
    const A = deployed(OLD.page(s, {SYNC: {name: 'P1 Old', pin: '1234'}}), 1400);
    A.play('o1');
    A.play('o2', undefined, 0);
    A.play('o3');
    const queued = copy(A.ctx.SYNC.log),
      unit = queued[0].g;
    out.spelling = unit;
    await A.syncPush();
    await later();
    // Each request as [what it asked, the reply's error or ok]: a load (name, gname), a save (answers), else its first key.
    const what = r => (r.body.ld || r.body.gname ? 'load' : r.body.name && r.body.answers ? 'save' : r.body.name ? 'load' : Object.keys(r.body)[0] || '?'),
      replies = A.reqs.map(r => what(r) + ' ' + ((r.reply && r.reply.error) || (r.reply && r.reply.ok ? 'ok' : '?')));
    out.oldReplies = replies;
    const old = !C.idParts(unit),
      logged = rows(s, 'Answers');
    if (old) {
      ok('every request of the old shell refused with update only', replies.length && replies.every(e => / update$/.test(e)), replies);
      ok('nothing logged from it', logged.length === 0, logged.length);
      ok('nothing written to RAs', rows(s, 'RAs').length === 0);
      ok("its queue kept whole (sync.js drops an answer only on a reply's log)", JSON.stringify(A.store.get('reefid-account').log.map(x => x.id)) === JSON.stringify(queued.map(x => x.id)));
    } else ok('a shell holding the scheme is accepted and logs once', logged.length === 3, replies);
    // A report the old shell queued (sync.js reportDialog) about the same unit, sent by it: never refused with its batch
    // (sync.js sendReports drops it on rep only); a unit cell in an old spelling is set aside, the report written.
    A.repQueue({id: 'rp1', t: OLD.T(5), why: 'wrong', g: unit, a: unit, ph: '', m: 'quiz', w: 'practice/quiz', fix: 'Porites', note: 'made-up'}, '');
    A.sendReports();
    await later();
    const R = rows(s, 'Reports'),
      aside = rows(s, 'Events').filter(r => r[2] === 'aside');
    out.report = R.map(r => ({Expected: r[4], Answered: r[5], 'Suggested genus': r[6]}));
    ok('the report written once, its queue emptied', R.length === 1 && R[0][11] === 'rp1' && A.store.get('reefid-reports', []).length === 0, R.length);
    ok('its unit cells in the scheme, or blank and set aside', old ? R[0][4] === '' && R[0][5] === '' && aside.length === 2 : R[0][4] === unit && aside.length === 0, aside.map(r => r[3]));
    // 2. A device that never signed in: its anonymous queue, sent by the old shell.
    const Q = [OLD.qa('n1', unit, 1, OLD.T(10)), OLD.qa('n2', unit, 0, OLD.T(11))];
    const B = deployed(OLD.page(s, {ls: {'reefid-anon-queue': JSON.stringify(Q), 'reefid-anon-id': JSON.stringify('anonold001')}}), 1400);
    B.ctx.sendAnon();
    await later();
    const anonRows = () => rows(s, 'Answers').filter(r => String(r[0]).startsWith('~anon '));
    if (old) {
      ok('the anonymous send refused with update', B.reqs.every(r => r.reply && r.reply.error === 'update'), B.reqs.map(r => r.reply && r.reply.error));
      ok('its anonymous queue kept whole', JSON.stringify(B.store.get('reefid-anon-queue', []).map(x => x.id)) === '["n1","n2"]');
      ok('nothing logged from it', anonRows().length === 0);
    }
    // 3. Today's shell on each device the old one left: its one-time moves, then its sends, each answer once.
    const lsA = lsOf(A.ctx),
      A2 = deployed(NEW.page(s, {SYNC: JSON.parse(lsA['reefid-account']), ls: lsA}), 1600);
    await A2.syncPush();
    await later();
    const lsB = lsOf(B.ctx),
      B2 = deployed(NEW.page(s, {ls: lsB}), 1600);
    B2.ctx.sendAnon();
    await later();
    const all = rows(s, 'Answers'),
      ids = all.map(r => String(r[7])).sort();
    ok('every queued answer logged once in the end', JSON.stringify(ids) === JSON.stringify(['n1', 'n2', 'o1', 'o2', 'o3']), ids);
    ok('every unit cell logged in the scheme', all.every(r => C.idParts(r[2]) && C.idParts(r[3]) && String(r[11]).split(' ').every(u => C.idParts(u))), all.map(r => r[2]));
    ok('the queues are empty', (A2.store.get('reefid-account').log || []).length === 0 && B2.store.get('reefid-anon-queue', []).length === 0);
    ok("today's shell met no refusal", [...A2.reqs, ...B2.reqs].every(r => !(r.reply && r.reply.error === 'update')));
  } catch (e) {
    ok('ran', false, String((e && e.stack) || e).slice(0, 600));
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  return out;
}

(async () => {
  const NEW = require(path.join(ROOT, 'tests', 'syncpage.js')),
    C = require(path.join(ROOT, 'core.js'));
  const R = [];
  for (const [label, rev] of SHELLS) R.push(await shell(label, rev, NEW, C));
  if (process.argv.includes('--json')) console.log(JSON.stringify(R, null, 1));
  else
    R.forEach(r => {
      console.log(`${r.shell} (${r.rev}): units spelt ${r.spelling}; the old shell's replies: ${(r.oldReplies || []).join(', ')}`);
      r.checks.forEach(c => console.log(`  ${c.ok ? 'ok  ' : 'FAIL'} ${c.what}${c.ok || c.detail === undefined ? '' : ': ' + JSON.stringify(c.detail)}`));
    });
  process.exit(R.every(r => r.checks.every(c => c.ok)) ? 0 : 1);
})();
