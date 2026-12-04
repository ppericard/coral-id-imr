// The admin's Analyses report (ARCHITECTURE.md "Analyses"; rule L13, compute once): runs every analysis of analysis.js
// on the answer log at each milestone (the first 1000, 2000, 3000, … answers) and stores the report in the sync sheet,
// where the admin reads it: the primary source. The admin's "Recompute here" runs the same code in its own tab.
//   node tools/analyses.js --sheet [--force]   the GitHub Action (.github/workflows/analyses.yml): one report per
//                                             subject (core.js SUBJECTS analyses), each from its own answers (core.js
//                                             subjRows): reads the log with readAnswers and stores the report with
//                                             analysesPut, both with the admin token in ANALYSES_ADMIN_TOKEN; does
//                                             nothing for a subject until its answers reach a round thousand its stored
//                                             report does not hold (or the code changed, or an account was removed:
//                                             stale), unless --force (plan)
//   node tools/analyses.js --in answers.json [--subject fish] --out report.json   a saved readAnswers reply (kept
//                                             outside the repo), one subject's answers (the corals' by default)
//   node tools/analyses.js --demo --out report.json              the admin demo's made-up answers, no network
// --boot N: bootstrap draws for the latest milestone (default 999, analysis.js BOOT); --boot-history N: for the earlier
// ones (default 199, until their answers add up to 60,000; none beyond: analysis.js report). Seeded: the same answers
// give the same report. With 999 draws the latest milestone takes about 1.7 minutes per 1000 answers (docs/LEARNING.md
// "Multifactor analyses", Runtimes); the job's limit is 2 hours. It prints counts only, never an id, a name or a
// player's number: the Actions log of a public repository is public. The report itself holds per-player results (anonymous ids): it goes to the
// sheet (private), never to the repo, an artifact or the log.
const fs = require('fs'),
  path = require('path');
const A = require('../analysis.js'),
  C = require('../core.js'),
  {idRowsIn} = require('../idin.js');
const ROOT = path.join(__dirname, '..');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
// data.json as the app reads it: the instance's course file laid on where it lacks the lecture's records (REE-294 (b)).
const rdData = () => C.withCourse(rd('data.json'), rd(C.COURSE_FILE));
const MAX = 2400000; // under the sheet's 2.5 MB cap (Code.gs AN_MAX)

// The photos' features from the public files of this checkout, for a subject whose analyses read them (core.js SUBJECTS
// analyses photos): true, the corals' view, quality, sharpness and source (analysis.js photoMeta); 'judged', its photos'
// judged ease, phase and framing from its game file (SUBJECTS admin files gm: fish-game.json, seaslug-game.json;
// photoMetaFish, kept apart in fph: the other analyses read ph as the corals' views); none for another subject. rk: the
// reference rank of a subject whose ranks the models tell apart (analysis.js rankRef: the fish's family, the sea slugs'
// genus), none for the corals.
const metaOf = (subject = C.replaySubject()) => {
  const S = C.subjectOf(subject),
    k = (S.analyses || {}).photos,
    rk = A.rankRef(S),
    m =
      k === 'judged'
        ? {ph: {}, fph: A.photoMetaFish(C.treeGameRead(rd(S.admin.files.gm)))}
        : k
          ? {ph: A.photoMeta(rdData(), rd('curation.json'), rd('quality.json'), rd('data/metrics.json'))}
          : {ph: {}};
  // mod: the common-name modifier words of the species units a tree subject asks by their common name (analysis.js
  // modMeta, from its tree file), for Confusions' shared-word effect; none where no species has a common name
  const mod = rk && S.admin.files.f ? A.modMeta(rd(S.admin.files.f)) : {};
  return {...m, ...(rk ? {rk} : {}), ...(Object.keys(mod).length ? {mod} : {})};
};
// The subjects with an Analyses report (core.js SUBJECTS analyses), the replayed one (the corals) first: one report per
// subject, each refitted every 1000 of its own answers.
const subjects = () => {
  const L = C.SUBJECTS.filter(S => S.analyses).map(S => S.id),
    r = C.replaySubject();
  return L.includes(r) ? [r, ...L.filter(x => x !== r)] : L;
};
const syncUrl = () => /const SYNC_URL = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1];

// The newest milestone of n answers of the analysed subject (0: none yet; another subject's answers never move it). A
// stored report holds every round thousand up to its
// answer count (analysis.js report), so this is also the newest milestone of the stored report, read from the sheet's
// cheap head.
const lastOf = n => Math.floor((Number(n) || 0) / A.STEP) * A.STEP;
// What the hourly run does with the sheet's head (answers: the analysed subject's answers; st: the stored report's meta or null): compute
// when the log reaches a round thousand the stored report does not hold (or fell below its newest: answers deleted),
// when the analysis code changed (AV), when an account left normal operation since the stored report (removed: the
// head's stale), or by hand (force); never before the first 1000 answers. Pure, tested.
// Returns {go, why: 'none' | 'wait' | 'first' | 'new' | 'code' | 'removed' | 'force', last: the stored report's newest milestone,
// now: the log's, next: the one after it}.
function plan(answers, st, force, removed) {
  const now = lastOf(answers),
    last = st ? lastOf(st.answers) : 0,
    next = now + A.STEP;
  // removed with no milestone left (answers deleted below the first): the stored report is replaced by an empty one
  const why = !now ? (st && removed ? 'removed' : 'none') : !st ? 'first' : now !== last ? 'new' : st.av !== A.AV ? 'code' : removed ? 'removed' : force ? 'force' : 'wait';
  return {go: why !== 'none' && why !== 'wait', why, last, now, next};
}
// The subject's name first (Corals: …): the log counts that subject's answers only.
const planText = (answers, p, subject = C.replaySubject()) =>
  `${C.subjectOf(subject).name}: ` +
  (p.now ? `${answers} answers, newest milestone ${p.now}: the next one at ${p.next}.` : `${answers} answers, no milestone yet: the first one at ${A.STEP}.`);
// The analysed subject's answers in the sheet's head: its own count (counts), else every row of every subject (an
// older script: an upper bound, so the run reads the whole log to count the subject's, below).
const headCount = (head, subject) => (head.counts && typeof head.counts[subject] === 'number' ? head.counts[subject] : Number(head.answers) || 0);

// One POST to the sync script, answered with its JSON reply. Apps Script answers a POST with a redirect to its reply
// (fetch follows it as a GET, as the admin page does). The compute between two calls takes minutes, long enough for the
// runner's network to drop an idle keep-alive connection without a word (REE-235: the put got a reset, and a failed
// one never reached the script): so no connection is kept (`Connection: close`), and a request that fails at the network
// (the fetch or the read of the reply rejects) is tried once more after a pause, on a new connection. Every call is safe
// to repeat (the reads change nothing; analysesPut replaces the whole report). A reply that is not JSON, or an error
// JSON the script answers by name, is no network failure: not tried again. A failure returns {error} naming its cause
// (the network error's code, else its message), so the log says why. o: {fetch, wait: ms before the second try}.
async function sheetPost(url, body, o = {}) {
  const f = o.fetch || fetch,
    wait = o.wait != null ? o.wait : 1500,
    text = JSON.stringify(body);
  let why = '';
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise(r => setTimeout(r, wait));
    let raw, status;
    try {
      const r = await f(url, {method: 'POST', body: text, headers: {connection: 'close'}});
      status = r.status;
      raw = await r.text();
    } catch (e) {
      why = `network: ${(e && e.cause && (e.cause.code || e.cause.message)) || (e && e.code) || (e && e.message) || 'unknown'}`;
      continue;
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      return {error: `reply is not JSON (HTTP ${status})`};
    }
  }
  return {error: `no reply, ${why}, after a second try`};
}

// io: {post(body) -> reply, log(text)}; o: {force, B, Bh, subject: the analysed subject, the replayed one (the corals) by
// default}. Returns what happened, in a word.
async function sheetRun(io, token, o = {}) {
  const post = b => io.post({...b, token}),
    subject = o.subject || C.replaySubject();
  const head = await post({analysesGet: 1, head: 1, subject});
  if (!head || !head.ok) {
    io.log(`The sync script refused the admin token (${(head && head.error) || 'no reply'}). Nothing done.`);
    return 'refused';
  }
  // Another subject's report only from a reply that names it (Code.gs stores one report per subject): one that does not
  // comes from an older script and would be the corals' stored report, this one stored in its place.
  if (subject !== C.replaySubject() && head.subject !== subject) {
    io.log(`${C.subjectOf(subject).name}: the sync script's reply names another subject (v${head.v || '?'}). Nothing done.`);
    return 'old';
  }
  const st = head.stored,
    // head.stale, an account deleted, merged or archived since the stored report: refit at once, from scratch
    // (no milestone reused), so no per-player result of a removed account stays in the report.
    stale = st && (st.av !== A.AV || !!head.stale),
    n = headCount(head, subject),
    p = plan(n, st, o.force, !!head.stale);
  if (!p.go) {
    io.log(planText(n, p, subject));
    return 'wait';
  }
  const prev = st && !stale ? await post({analysesGet: 1, subject}) : null;
  let old = null;
  try {
    old = prev && prev.report ? C.idsRead(JSON.parse(prev.report)) : null; // its units in the one form the analyses compute in
  } catch (e) {
    old = null;
  }
  const ans = await post({readAnswers: 1});
  if (!ans || !ans.ok || !Array.isArray(ans.rows)) {
    io.log(`Could not read the answer log (${(ans && ans.error) || 'no reply'}). Nothing done.`);
    return 'refused';
  }
  // The analysed subject's answers only (the log holds every subject's: core.js subjRows), without the players and
  // devices the admin left out of the statistics (analysis.js leftOut, as the admin's Recompute here); an exclusion
  // changed makes the stored report stale (the sheet's rosterChanged_), so it is refitted.
  // The units of the rows in the one form the analyses compute in, whichever form the log holds them in (idin.js).
  ans.rows = A.leftOut(idRowsIn(C.subjRows(ans.rows, subject)), ans.excluded);
  // Judged again on the answers the report reads: the stored report's count is that same count, so an unchanged log
  // never stores again (the head's count includes the answers left out, an upper bound: it only decides whether the log
  // is read).
  const count = ans.rows.length;
  const q = plan(count, st, o.force, !!head.stale);
  if (!q.go) {
    io.log(planText(count, q, subject));
    return 'wait';
  }
  const t0 = Date.now(),
    rep = {...A.compact(A.report(ans.rows, metaOf(subject), old, {B: o.B, Bh: o.Bh, seed: 1}), MAX), subject},
    text = JSON.stringify(rep);
  if (text.length > MAX) {
    io.log(`The report is still ${Math.round(text.length / 1000)} kB after compaction, over the sheet's cap: not stored.`);
    return 'refused';
  }
  // the roster as the answers were read, so a removal during this run leaves the report stale
  const put = await post({analysesPut: 1, report: text, ...(typeof ans.roster === 'number' ? {roster: ans.roster} : {})});
  if (!put || !put.ok) {
    io.log(`The sheet did not store the report (${(put && put.error) || 'no reply'}).`);
    return 'refused';
  }
  const kept = rep.M.filter(M => old && old.R && old.R[M] && old.R[M].fp === rep.R[M].fp).length;
  const last = rep.R[rep.M[rep.M.length - 1]];
  io.log(
    `Stored: ${C.subjectOf(subject).name}, ${rep.answers} answers, ${rep.M.length} milestones (${kept} reused), ${last ? last.B : 0} bootstrap draws for the latest, ${Math.round(text.length / 1000)} kB, ${Math.round((Date.now() - t0) / 1000)} s.`
  );
  return 'stored';
}
// Every subject's report in turn (subjects: the corals first), each judged on its own answers (sheetRun). Returns
// {subject: what happened}; a refused one (the token, the log, the sheet) makes the job fail, an older script's 'old' not.
async function sheetRunAll(io, token, o = {}) {
  const out = {};
  for (const subject of subjects()) {
    out[subject] = await sheetRun(io, token, {...o, subject});
    // the token refused or the script too old for the corals' report: the same for every other subject
    if (subject === C.replaySubject() && out[subject] !== 'wait' && out[subject] !== 'stored') break;
  }
  return out;
}

if (require.main === module) {
  const argv = process.argv.slice(2),
    arg = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null),
    B = arg('--boot') != null ? Number(arg('--boot')) : A.BOOT,
    Bh = arg('--boot-history') != null ? Number(arg('--boot-history')) : undefined,
    log = t => console.log(t),
    // --in: the subject whose answers are analysed (the replayed one by default; --demo: the corals' made-up answers)
    subject = argv.includes('--demo') || !arg('--subject') ? C.replaySubject() : C.subjectOf(arg('--subject')).id;
  require('../tests/slot.js').guard('tools/analyses.js');  // one heavy run at a time on the machine (tests/slot.js, rule W24)
  (async () => {
    if (argv.includes('--sheet')) {
      const token = process.env.ANALYSES_ADMIN_TOKEN;
      if (!token) {
        log('ANALYSES_ADMIN_TOKEN is not set: skipped (docs/HANDOVER.md, "Analyses report").');
        return;
      }
      const url = syncUrl();
      const io = {
        // Apps Script answers a POST with a redirect to its reply (fetch follows it as a GET, as the admin page does).
        post: b => sheetPost(url, b),
        log
      };
      const r = await sheetRunAll(io, token, {force: argv.includes('--force'), B, Bh});
      if (Object.values(r).includes('refused')) process.exitCode = 1;
      return;
    }
    let rows;
    if (argv.includes('--demo')) rows = A.demoLog(rdData(), Date.now() - 3 * 864e5, {cur: rd('curation.json'), qual: rd('quality.json'), met: rd('data/metrics.json')});
    else if (arg('--in')) {
      const J = JSON.parse(fs.readFileSync(arg('--in'), 'utf8'));
      rows = idRowsIn(C.subjRows(Array.isArray(J) ? J : J.rows, subject));
    } else
      throw new Error(
        'usage: node tools/analyses.js --sheet [--force] | --in answers.json [--subject fish] --out report.json | --demo --out report.json'
      );
    const rep = {...A.compact(A.report(rows, metaOf(subject), null, {B, Bh, seed: 1}), MAX), subject},
      out = arg('--out');
    if (out) fs.writeFileSync(out, JSON.stringify(rep));
    log(`${rep.answers} answers, ${rep.M.length} milestones${out ? ', written to ' + out : ''}.`);
  })();
}
module.exports = {sheetPost, sheetRun, sheetRunAll, subjects, metaOf, plan, lastOf, planText, headCount};
