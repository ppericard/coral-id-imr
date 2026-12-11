// Self-update from GitHub, so the script redeploys without anyone (docs/ARCHITECTURE.md "Progress sync (Google
// Sheet)"; docs/decisions/2026-11-18-release-branch.md). A time trigger
// (installAutoUpdate, run once by hand in the editor) calls autoUpdate every 15 minutes: when tools/sync/Code.gs on the
// release branch carries a higher VERSION, the script replaces its own code with it (and its manifest with tools/sync/appsscript.json),
// saves a new version and points the existing web app deployment(s) at it, through the Apps Script API with the
// script's own OAuth token. The /exec URL never changes. Needs, once: the Apps Script API switched on in
// https://script.google.com/home/usersettings, the manifest's scopes accepted (running installAutoUpdate asks), and a
// first manual deploy of this version. A newer file without autoUpdate is never installed (it would end the updates);
// every attempt that does something is written to the "Deploy log" tab. Anyone who can push to the release branch can
// change this script, and only the merge train (tools/train.py, rule W26) pushes it: the script installs the code a
// green train tested, never a commit that reached main without the train
// (the admin's Publish, the Candidate photos workflow). While the branch does not exist (GitHub answers 404 for it, and
// only for that) the script reads main, so the first update that reads release cannot lose its way; any other answer
// (a 5xx, a rate limit, no network) is a failed read, never a reason to take main's code. One branch per run, and the
// manifest must be the one this code was released with (REE-349): Code.gs names the SHA-256 of its commit's
// tools/sync/appsscript.json (MANIFEST_SHA256, below; tools/check_versions.py fails a commit where they differ), and a
// run that installs reads both files from the branch and installs only when the manifest it read has that digest. A train
// that moves the branch between the two reads makes them differ: nothing is installed, one Deploy log line says so, and
// the next run reads both again. No API is asked, and the up-to-date runs read Code.gs alone. The data files the script
// reads (data.json, curation.json, the fish files) stay on main: they are data, and the admin's Publish and the photo
// workflow are how they change.
// An install saves at most one Apps Script version (REE-349, REE-234): the number is kept in AUTO_SAVED once saved, and
// the runs that finish an interrupted deployment reuse it instead of saving another, so a deployment call that keeps
// failing cannot use up the 200 versions Google keeps (about 96 runs a day).
const SELF_BRANCH = 'release', SELF_FALLBACK = 'main';
const MANIFEST_SHA256 = 'c64a6ab200671b2e20e8da042237b373b288a5fd7e09b08420db591f32f7cd9d';  // tools/sync/appsscript.json: python3 tools/sheet_version.py --digest
const selfRaw_ = branch => 'https://raw.githubusercontent.com/' + REPO + '/' + branch + '/tools/sync/';
// The SHA-256 of a text, as 64 lower-case hex digits (of its UTF-8 bytes).
const selfDigest_ = text => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
// The version saved for the update in progress, from AUTO_SAVED {v, ver}: the version deployed and the Apps Script version
// number saved for it; null when none.
function selfSavedGet_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_SAVED') || 'null'); return s && typeof s.v === 'number' && typeof s.ver === 'number' ? s : null; } catch (e) { return null; }
}
// Run once by hand: makes the trigger, then checks right away that the Apps Script API answers this script (a project
// whose hidden Cloud project can't use the API fails here, with what to do, instead of at the first real update).
function installAutoUpdate(){
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'autoUpdate').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoUpdate').timeBased().everyMinutes(15).create();
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + '/content', {headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true});
  const msg = r.getResponseCode() === 200 ? 'Self-update ready: the Apps Script API answers. ' + autoUpdate()
    : 'Self-update NOT ready: the Apps Script API answered ' + r.getResponseCode() + ' (' + r.getContentText().slice(0, 200) + '). Check that the API is on in script.google.com/home/usersettings, else link a Google Cloud project with the Apps Script API enabled (see HANDOVER).';
  sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), msg.slice(0, 500)]);
  Logger.log(msg);
  return msg;
}
// Each run is timed (the Timings tab: timStart_, timEnd_), trims that tab (timTrim_) and keeps the old-app count (idfFlush_) whatever it did.
function autoUpdate(){
  timStart_(TIM.EVERY_TRIGGER);
  TIM_.op = 'trigger';
  try { return autoUpdate_(); } finally { idfFlush_(); timTrim_(); timEnd_(); }
}
function autoUpdate_(){
  const log = m => sheet_('Deploy log', ['Time', 'Event']).appendRow([new Date(), String(m).slice(0, 500)]);
  try {
    let branch = SELF_BRANCH;  // the release branch, main only while that branch does not exist
    const get = f => UrlFetchApp.fetch(selfRaw_(branch) + f + '?t=' + Date.now(), {muteHttpExceptions: true});
    let src = get('Code.gs');
    if (src.getResponseCode() === 404) { branch = SELF_FALLBACK; src = get('Code.gs'); }
    if (src.getResponseCode() !== 200) return 'github ' + src.getResponseCode();
    const code = src.getContentText(), m = /const VERSION = (\d+);/.exec(code), v = m ? Number(m[1]) : 0;
    let man = null;
    // AUTO_PENDING: a version whose code is already in place but whose deployment did not finish (a failed /versions or
    // /deployments call). The code running now is then that version, so it must finish the deployment, not skip it.
    const props = PropertiesService.getScriptProperties(), pending = Number(props.getProperty('AUTO_PENDING') || 0);
    if (v <= VERSION && !pending) { try { once_(log); } finally { codesRun_(log); boardWarmRun_(log); statsFoldRun_(log); selfVersionsRun_(log); selfServeRun_(log); } return 'up to date (v' + VERSION + ')'; }
    if (v > VERSION && code.indexOf('function autoUpdate(') < 0) { log('v' + v + ' not installed: it has no autoUpdate'); return 'skipped'; }
    if (v > VERSION) {
      // The manifest this code was released with (REE-349): install only when the manifest read has the digest the code
      // names; a branch that moved between the two reads fails that, and the next run reads both again.
      const want = /^const MANIFEST_SHA256 = '([0-9a-f]{64})';/m.exec(code);
      if (!want) { log('v' + v + ' not installed: it names no manifest digest (MANIFEST_SHA256)'); return 'skipped'; }
      man = get('appsscript.json');
      const mc = man.getResponseCode();
      if (mc !== 200) { log('v' + v + ' not installed: GitHub answered ' + mc + ' for appsscript.json; the next run asks again'); return 'github ' + mc; }
      const got = selfDigest_(man.getContentText());
      if (got !== want[1]) {
        log('v' + v + ' not installed: the manifest read (' + got.slice(0, 7) + ') is not the one this code names (' + want[1].slice(0, 7) + '), the branch moved between the two reads; the next run reads both again');
        return 'not installed (manifest does not match)';
      }
    }
    const api = selfApi_;
    let saved = selfSavedGet_(), ver = null, reused = false;
    if (v > VERSION) {
      const files = api('get', '/content').files || [], js = files.filter(f => f.type === 'SERVER_JS');
      if (js.length !== 1) { log('v' + v + ' not installed: expected one script file, found ' + js.length); return 'skipped'; }
      props.setProperty('AUTO_PENDING', String(v));
      props.deleteProperty('AUTO_SAVED');  // a version saved for earlier code is not this code's
      saved = null;
      api('put', '/content', {files: files.map(f => ({name: f.name, type: f.type,
        source: f.type === 'SERVER_JS' ? code : f.name === 'appsscript' ? man.getContentText() : f.source}))});
    }
    const dv = Math.max(v, pending);
    // An update already saved as an Apps Script version (the deployment failed after it) is deployed again from that
    // version, never saved again: a failing deployment would otherwise save one version every run. A version a person
    // deleted since (404) is saved again.
    if (saved && saved.v === dv && VERSION === dv) {
      try { api('get', '/versions/' + saved.ver); ver = {versionNumber: saved.ver}; reused = true; }
      catch (e) { if (e.status !== 404) throw e; props.deleteProperty('AUTO_SAVED'); }
    }
    if (!ver) {
      ver = api('post', '/versions', {description: 'v' + dv + ' from GitHub ' + branch});
      props.setProperty('AUTO_SAVED', JSON.stringify({v: dv, ver: ver.versionNumber}));
    }
    const deps = (api('get', '/deployments').deployments || []).filter(d => d.deploymentConfig && d.deploymentConfig.versionNumber && (d.entryPoints || []).some(e => e.entryPointType === 'WEB_APP'));
    const before = deps.map(d => d.deploymentConfig.versionNumber);  // what they served until now (selfServeStart_)
    deps.forEach(d => api('put', '/deployments/' + d.deploymentId, {deploymentConfig: {versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: 'v' + dv + ' (auto)'}}));
    props.deleteProperty('AUTO_PENDING'); props.deleteProperty('AUTO_SAVED');
    log('deployed v' + dv + ' as version ' + ver.versionNumber + ' (' + deps.length + ' web app deployment' + (deps.length === 1 ? '' : 's') + ')' + (v > VERSION ? '' : ', finishing an interrupted update' + (reused ? ' (version already saved)' : '')) + ', from ' + branch);
    try { selfVersionsSave_(selfVersionsCount_(), log); } catch (e) { log('version count: ' + e.message); selfVersionsFailed_(); }  // the deploy itself is done; the up-to-date runs try again
    let served = false;
    try { served = selfServeStart_(dv, ver.versionNumber, deps, before, log); } catch (e) { log('serving check: ' + e.message); }
    return 'deployed v' + dv + (served ? '' : ' (not verified serving)');
  } catch (e) {
    // Google's 429 at POST /versions is the version limit (RESOURCE_EXHAUSTED, "Cannot create more versions"): said plainly,
    // every run until it is fixed (AUTO_PENDING then finishes the update), and in the Alerts tab once a day.
    if (e.status === 429 && e.call === 'post /versions') {
      log('error: version limit reached: delete old versions in the Apps Script editor (Project history), ' + SELF_VERSIONS.MAX + ' of ' + SELF_VERSIONS.MAX + ' are kept; the next run then finishes the update');
      try { selfVersionsSave_(SELF_VERSIONS.MAX, () => {}); } catch (x) {}
      return 'error';
    }
    log('error: ' + e.message); return 'error';
  }
}
// The Apps Script API on this script, with its own OAuth token: the reply's JSON, or an Error carrying the HTTP status
// (status) and the call ('post /versions'), so a caller can tell the version limit from any other failure.
function selfApi_(method, path, body){
  const o = {method: method, headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true};
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + path, o), s = r.getResponseCode();
  if (s >= 300) { const e = new Error(method.toUpperCase() + ' ' + path + ' ' + s + ': ' + r.getContentText().slice(0, 300)); e.status = s; e.call = method + ' ' + path.split('?')[0]; throw e; }
  return JSON.parse(r.getContentText() || '{}');
}
// The Apps Script version limit. Google keeps at most 200 versions a project, and every self-update saves one (about 10
// a day); at 200, POST /versions answers 429 and the script can no longer update itself (2026-11-22: 36 hours stuck at
// v218 until old versions were deleted by hand). The API can list versions but not delete one (projects.versions:
// create, get, list), so only a person can free them: the Apps Script editor, Project history. The script counts them
// after each deploy, and from the up-to-date runs at most every RECOUNT while no count is kept, the last one failed, or
// it is at WARN or over (so a clean-up is seen without waiting for the next deploy). At WARN or over it writes one line to the Alerts tab (the admin's To do > Alerts) and the
// Deploy log, at most once every ALERT, with the count and what to do; a 429 at POST /versions is counted as MAX. The
// last count is the Script Property AUTO_VERSIONS ({n, at, alerted, failed}: times in ms, n null before a good count), and while it is at WARN or over the
// public stats reply carries it as `vers` (doGet_), so the hourly Health check names the limit (tools/health.py): a
// number of versions, nothing about anyone.
const SELF_VERSIONS = {MAX: 200, WARN: 170, RECOUNT: 3600000, ALERT: 86400000, PAGE: 50, PAGES: 10};
function selfVersionsGet_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_VERSIONS') || 'null'); return s && typeof s.at === 'number' ? s : null; } catch (e) { return null; }
}
// The number of versions the project keeps (GET /versions, page by page; PAGES pages at most, far past MAX).
function selfVersionsCount_(){
  let n = 0, tok = '';
  for (let i = 0; i < SELF_VERSIONS.PAGES; i++) {
    const r = selfApi_('get', '/versions?pageSize=' + SELF_VERSIONS.PAGE + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
    n += (r.versions || []).length;
    tok = r.nextPageToken || '';
    if (!tok) break;
  }
  return n;
}
// Keeps the count n; at WARN or over, the Alerts and Deploy log line (log) unless one was written less than ALERT ago.
function selfVersionsSave_(n, log){
  const now = Date.now(), was = selfVersionsGet_(), s = {n: n, at: now};
  if (n >= SELF_VERSIONS.WARN) {
    s.alerted = was && was.alerted || 0;
    if (now - s.alerted >= SELF_VERSIONS.ALERT) {
      s.alerted = now;
      const line = 'sheet script versions: ' + (n >= SELF_VERSIONS.MAX ? 'limit reached, ' + SELF_VERSIONS.MAX + ' of ' + SELF_VERSIONS.MAX + ': the self-update is stopped'
        : n + ' of ' + SELF_VERSIONS.MAX + ' kept, the self-update stops at ' + SELF_VERSIONS.MAX + ' (about 10 are used a day)')
        + '; delete old versions in the Apps Script editor (Project history)';
      try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), line]); } catch (e) {}
      log(line);
    }
  }
  PropertiesService.getScriptProperties().setProperty('AUTO_VERSIONS', JSON.stringify(s));
}
// A count that failed: the last good count kept (n, null when none), the try's time, `failed`, so the next try waits
// RECOUNT. Never throws.
function selfVersionsFailed_(){
  try { const was = selfVersionsGet_() || {}, s = {n: typeof was.n === 'number' ? was.n : null, at: Date.now(), failed: true};
    if (was.alerted) s.alerted = was.alerted;
    PropertiesService.getScriptProperties().setProperty('AUTO_VERSIONS', JSON.stringify(s)); } catch (e) {}
}
// From a run that finds the script up to date: counts when no count is kept yet (the install of the version that brought
// the count was finished by the updater before it, which counts nothing), when the last count failed, or while it was at
// WARN or over; never more than once every RECOUNT once a count or a try is kept (a failing API is not asked every run).
// A good count under WARN is only renewed by the next deploy. Never throws.
function selfVersionsRun_(log){
  const s = selfVersionsGet_();
  if (s && !s.failed && typeof s.n === 'number' && s.n < SELF_VERSIONS.WARN) return;
  if (s && Date.now() - s.at < SELF_VERSIONS.RECOUNT) return;
  try { selfVersionsSave_(selfVersionsCount_(), log); } catch (e) { selfVersionsFailed_(); }
}
// The version that answers (REE-342). A deployment the API repointed is no proof that the new build serves: the API can
// accept the change while the /exec URL still answers an older version, and a build that fails to load answers no JSON.
// After each deploy the updater asks every web app deployment it repointed (a GET with no parameter, which reads nothing
// and answers {ok: false, error: 'input', v}: doGet_) and compares the reply's v with the version deployed. The result
// is the Script Property AUTO_SERVE {v, ver, deps: [{id, url}], before, at, checked, seen, ok, alerted, good}: v the
// version deployed, ver its Apps Script version, before the version numbers the deployments served until then, seen
// what each one answered, good {v, ver} the last version seen serving, carried from deploy to deploy. It stays after a
// success, as the last good version. Fail-closed: until v answers at every deployment the deploy is "not verified",
// every up-to-date run asks again (one GET a deployment; never a new version, never a deployment change) and the Deploy
// log says when it answers. An older version still answering GRACE after the deploy, or a reply that is not the
// script's JSON (a build that fails to load, whose own trigger runs may never come), writes one line to the Alerts tab
// and the Deploy log, at most once every ALERT, with what answers and the last good version. It never repoints or rolls
// back: that stays a person's decision (Apps Script editor, Deploy > Manage deployments).
const SELF_SERVE = {GRACE: 1800000, ALERT: 86400000};
function selfServeGet_(){
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('AUTO_SERVE') || 'null'); return s && typeof s.v === 'number' && Array.isArray(s.deps) ? s : null; } catch (e) { return null; }
}
// A web app deployment's /exec URL: the one the API gives (a Workspace account's has its domain in it), else its usual form.
function selfServeUrl_(d){
  const e = (d.entryPoints || []).filter(x => x.entryPointType === 'WEB_APP' && x.webApp && typeof x.webApp.url === 'string' && x.webApp.url.indexOf('https://script.google.com/') === 0)[0];
  return e ? e.webApp.url : 'https://script.google.com/macros/s/' + encodeURIComponent(d.deploymentId) + '/exec';
}
// What one web app answers: {v: its VERSION or null, what: 'v236', 'HTTP 500', 'no JSON' or 'no answer: …'}. Never throws.
function selfServeAsk_(url){
  try {
    const r = UrlFetchApp.fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), {muteHttpExceptions: true}), c = r.getResponseCode();
    if (c !== 200) return {v: null, what: 'HTTP ' + c};
    let j = null;
    try { j = JSON.parse(r.getContentText()); } catch (e) {}
    return j && typeof j.v === 'number' ? {v: j.v, what: 'v' + j.v} : {v: null, what: 'no JSON'};
  } catch (e) { return {v: null, what: 'no answer: ' + String(e && e.message).slice(0, 100)}; }
}
// The deploy just made (dv as Apps Script version ver, to deps, which served the version numbers before): a new
// AUTO_SERVE, checked at once. True when dv answers at every deployment.
function selfServeStart_(dv, ver, deps, before, log){
  const was = selfServeGet_(), good = was ? (was.ok ? {v: was.v, ver: was.ver} : was.good || null) : null;
  return selfServeCheck_({v: dv, ver: ver, at: Date.now(), before: before, good: good, ok: false,
    deps: deps.map(d => ({id: String(d.deploymentId), url: selfServeUrl_(d)}))}, log, true);
}
// Asks every deployment of s, keeps the result (AUTO_SERVE), logs and alerts as above. first: the run that deployed.
function selfServeCheck_(s, log, first){
  const now = Date.now(), seen = s.deps.map(d => ({id: d.id, a: selfServeAsk_(d.url)})), mins = Math.round((now - s.at) / 60000);
  s.ok = seen.length > 0 && seen.every(x => x.a.v === s.v);
  s.checked = now;
  s.seen = seen.length ? seen.map(x => (seen.length > 1 ? '…' + x.id.slice(-6) + ' ' : '') + x.a.what).join(', ') : 'nothing (no web app deployment found)';
  if (s.ok) { delete s.alerted; log('serving check: v' + s.v + (first ? ' answers' : ' now answers, ' + mins + ' min after the deploy') + ' (' + s.seen + ')'); }
  else {
    if (first) log('serving check: v' + s.v + ' NOT verified, the web app answers ' + s.seen + '; asked again at each run');
    const broken = !seen.length || seen.some(x => x.a.v === null);
    if ((broken || now - s.at >= SELF_SERVE.GRACE) && now - (s.alerted || 0) >= SELF_SERVE.ALERT) {
      s.alerted = now;
      const last = s.good ? 'version ' + s.good.ver + ' (v' + s.good.v + ') was the last seen serving'
        : s.before && s.before.length ? 'it served version ' + s.before.join(', ') + ' before' : '';
      const line = 'sheet script: v' + s.v + ' was deployed as version ' + s.ver + ' ' + mins + ' min ago but the web app answers ' + s.seen
        + (last ? '; ' + last : '') + '; Deploy > Manage deployments in the Apps Script editor shows what each deployment serves';
      try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), line.slice(0, 500)]); } catch (e) {}
      log(line);
    }
  }
  PropertiesService.getScriptProperties().setProperty('AUTO_SERVE', JSON.stringify(s));
  return s.ok;
}
// From a run that finds the script up to date: asks again while the last deploy is not verified, for the version now
// running only (a script replaced by hand since is not this check's). Never throws.
function selfServeRun_(log){
  try { const s = selfServeGet_(); if (s && !s.ok && s.v === VERSION) selfServeCheck_(s, log, false); } catch (e) { log('serving check: ' + e.message); }
}

