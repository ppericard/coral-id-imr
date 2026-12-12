require('./slot.js').testGuard();
// Sync script (tools/sync/Code.gs) against an in-memory sheet: node --test tests/
const block = require('./block.js'); // the block of a browser file a test runs, its markers checked
const test = require('node:test'),
  assert = require('node:assert');
const {loadCodeGs, madeBefore} = require('./gas.js');
// Every reply carries the script's VERSION as v: read from the script, so a version bump edits no test (a number
// pinned here collided between every pair of PRs that bump it).
const SV = Number(
  /const VERSION = (\d+);/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', 'tools', 'sync', 'Code.gs'), 'utf8'))[1]
);

const prog = n => ({'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: n, ko: 0}})});
const ans = (id, extra = {}) => ({
  id,
  t: '2026-11-01T00:00:00Z',
  g: 'Acropora',
  a: 'Acropora',
  ok: 1,
  m: 'quiz',
  ph: 'acropora-1 acropora-2',
  ...extra
});

test('new RA, save and load back, with revision', () => {
  const s = loadCodeGs();
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}), {ok: true, found: false, v: SV});
  const r = s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {}, answers: [ans('a1')]});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.log, true);
  assert.strictEqual(r.rev, 1);
  const g = s.get({name: 'ana', pin: '1234'});
  assert.strictEqual(g.found, true);
  assert.strictEqual(g.rev, 1);
  assert.deepStrictEqual(g.data, prog(3));
});

test('a stale write is refused but its answers are kept', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: []});
  const r = s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [ans('b1')], at: 0});
  assert.strictEqual(r.error, 'stale');
  assert.strictEqual(r.log, true);
  assert.strictEqual(r.rev, 1);
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, prog(1));
  assert.strictEqual(s.sheets.Answers.getLastRow(), 2);
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [ans('b1')], at: 1}).rev, 2);
  assert.strictEqual(s.sheets.Answers.getLastRow(), 2, 'a resent answer is not logged twice');
});

test('older apps (no at) are still accepted', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}});
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}}).ok, true);
});

test('progress over 50,000 characters is saved in chunks and read back whole', () => {
  const s = loadCodeGs(),
    ps = {};
  for (let i = 0; i < 4000; i++) ps['acropora-cand-' + (100000000 + i)] = [3, 2];
  const data = {'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 1, ko: 0, ps}})};
  assert.ok(JSON.stringify(data).length > 120000);
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: []}).ok, true);
  assert.strictEqual(s.sheets.RAs.getRange(2, 8).getValue(), '@Progress data');
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, data);
  // shrinking again clears the leftover chunks
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, at: 1});
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, prog(1));
});

test('rows written by v5 (JSON in RAs column H) are read and get revision 0', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}});
  delete s.sheets['Progress data'];
  const g = s.get({name: 'Ana', pin: '1234'});
  assert.strictEqual(g.rev, 0);
  assert.deepStrictEqual(g.data, prog(1));
});

test('names and answer fields never become formulas', () => {
  const s = loadCodeGs();
  s.post({
    name: '=IMPORTDATA("x")',
    pin: '1234',
    data: prog(1),
    summary: {genera: {Acropora: 'ok'}},
    answers: [ans('c1', {g: '=HYPERLINK("x")', m: '+bad', ph: '=x'})]
  });
  const all = Object.values(s.sheets).flatMap(sh => sh.rows.flat());
  assert.ok(!all.some(v => v && v.formula && !/^=QUERY/.test(v.formula)), 'no formula except the Activity QUERY');
  const row = s.sheets.Answers.getRange(2, 1, 1, 7).getValues()[0];
  assert.strictEqual(row[0], '=IMPORTDATA("x")');
  assert.strictEqual(row[2], '');
  assert.strictEqual(row[5], '');
  assert.strictEqual(row[6], '');
  assert.strictEqual(s.get({name: '=IMPORTDATA("x")', pin: '1234'}).found, true);
});

test('a code hash starting with + still matches', () => {
  const s = loadCodeGs();
  // find a name whose hash starts with '+'
  let name = null;
  for (let i = 0; i < 5000 && !name; i++) if (s.ctx.hash_('ra' + i, '1234')[0] === '+') name = 'ra' + i;
  assert.ok(name);
  s.post({name, pin: '1234', data: prog(1), summary: {}});
  // An account from before the slow hash (Code.gs codeOk_): its cell the fast hash, with the text mark safe_ adds.
  require('vm').runInContext(
    `(ra => ra.getRange(find_(ra, '${name}'), 7).setValue(safe_(hash_('${name}', '1234'))))(sheet_('RAs', HEAD))`,
    s.ctx
  );
  assert.strictEqual(s.get({name, pin: '1234'}).found, true);
  assert.ok(s.post({name, pin: '1234', data: prog(2), summary: {}}).ok, 'a save keeps the cell as it is');
  assert.strictEqual(s.get({name, pin: '1234'}).found, true);
});

test('five wrong codes block the name for a while', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}});
  for (let i = 0; i < 5; i++) assert.strictEqual(s.get({name: 'Ana', pin: '000' + i}).error, 'pin');
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).error, 'wait');
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}}).error, 'wait');
});

test('anonymous ids use a secret salt; the caller learns its own id with its code', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {learned: 1}, answers: [ans('d1')]});
  const T = 'ghp_write000000000000000000';
  const a = s.post({readAnswers: 1, token: T});
  const id = a.rows[0][0];
  assert.strictEqual(a.me, undefined);
  assert.ok(s.props.ANON_SALT);
  const pub = require('crypto').createHash('sha256').update('imr-coral-id|anon|ana').digest('base64').slice(0, 8);
  assert.notStrictEqual(id, pub, 'not the old public-salt id');
  assert.strictEqual(s.post({readAnswers: 1, token: T, aname: 'Ana', apin: '1234'}).me, id);
  assert.strictEqual(s.post({readAnswers: 1, token: T, aname: 'Ana', apin: '9999'}).me, undefined);
  assert.ok(a.players[id]);
  assert.ok(s.post({readStats: 1, token: T}).ras[id]);
  // Per-player numbers are admin-only (the public leaderboard names players); the public stats keep the photos.
  assert.strictEqual(s.get({answers: '1'}).error, 'token');
  assert.strictEqual(s.post({readAnswers: 1}).error, 'token');
  assert.strictEqual(s.post({readStats: 1, token: 'ghp_readonly0000000000000'}).error, 'token');
  const open = s.get({stats: '1'});
  assert.ok(open.photos && open.conf && !open.ras, 'no per-player ability in public');
});

const rep = (id, extra = {}) => ({
  id,
  t: '2026-11-01T00:00:00Z',
  why: 'wrong',
  // the units in the scheme, as today's app sends them (the Reports tab keeps them as sent: REE-256 S2); fix is the name
  // the player typed or picked, never a unit
  g: 'coral:genus:Acropora',
  a: 'coral:genus:Montipora',
  fix: 'Montipora',
  note: 'corallites',
  m: 'quiz',
  ph: 'acropora-1 acropora-2',
  ...extra
});

test('reports: logged once, reporter verified by code, never mistaken for a progress write', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {}});
  assert.deepStrictEqual(s.post({rname: 'Ana', rpin: '1234', reports: [rep('r1')]}), {ok: true, rep: true, v: SV});
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r1'), rep('r2', {why: 'multi', fix: ''})]});
  s.post({rname: 'Bob', rpin: '', reports: [rep('r3', {why: 'bogus'}), rep('r4', {why: 'photo', note: '=HYPERLINK("x")'})]});
  const R = s.sheets.Reports;
  assert.strictEqual(R.getLastRow(), 4, 'r1 once, r2, r4; r3 has no valid reason');
  assert.deepStrictEqual(R.getRange(2, 2, 1, 5).getValues()[0], [
    'Ana',
    1,
    'Wrong answer',
    'coral:genus:Acropora',
    'coral:genus:Montipora'
  ]);
  assert.deepStrictEqual(R.getRange(4, 2, 1, 2).getValues()[0], ['Bob', 0]);
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, prog(3), 'progress untouched');
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r5', {why: 'idea', g: '', a: '', fix: '', ph: '', m: 'page', w: 'idkey|form=M'})]});
  assert.deepStrictEqual(
    R.getRange(5, 4, 1, 8)
      .getValues()[0]
      .slice(0, 1)
      .concat(R.getRange(5, 9, 1, 3).getValues()[0]),
    ['Suggestion', 'page', '', 'idkey|form=M']
  );
});

test("v57: a load lists the ids of the player's own verified reports (Q66), never another's or an unverified one", () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {}});
  s.post({name: 'Bob', pin: '5678', data: prog(1), summary: {}});
  assert.ok(!('reps' in s.get({name: 'Ana', pin: '1234'})), 'none yet: no field');
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r1'), rep('r2', {why: 'photo'})]});
  s.post({rname: 'Ana', rpin: '', reports: [rep('r3')]}); // typed name, not verified
  s.post({rname: 'Bob', rpin: '5678', reports: [rep('r4')]});
  assert.deepStrictEqual(s.get({name: 'ana', pin: '1234'}).reps, ['r1', 'r2']);
  assert.deepStrictEqual(s.get({name: 'Bob', pin: '5678'}).reps, ['r4']);
  assert.strictEqual(s.get({name: 'Ana', pin: '0000'}).reps, undefined, 'a wrong code gets nothing');
});

test('v34: a save from an app that does not know a subject keeps that subject in the saved copy (Codex review #442)', () => {
  const s = loadCodeGs(),
    fish = {'reefid-sync-fish-progress': JSON.stringify({t01: {ok: 10, ko: 2}}), 'reefid-sync-fish-quiz': '{"c2":true}'};
  s.post({name: 'Ana', pin: '1234', data: {...prog(1), ...fish}, summary: {}});
  // An app from before fish saves its whole record, with no fish key: the fish keys stay.
  s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}});
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, {...prog(2), ...fish});
  // A fish-aware app's save is taken as it is: a reset fish progress is an empty record, kept as such.
  s.post({name: 'Ana', pin: '1234', data: {...prog(2), 'reefid-sync-fish-progress': '{}'}, summary: {}});
  assert.deepStrictEqual(JSON.parse(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-fish-progress']), {});
  // The corals' keys are never kept that way: the saving app owns them.
  s.post({name: 'Ana', pin: '1234', data: {}, summary: {}});
  assert.ok(!('reefid-sync-coral-progress' in s.get({name: 'Ana', pin: '1234'}).data));
});

test('reports list: only a GitHub token that can write to the repo, checked once', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}});
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r1'), rep('r2', {why: 'other'})]});
  assert.strictEqual(s.post({readReports: 1}).error, 'token');
  assert.strictEqual(s.post({readReports: 1, token: 'ghp_readonly0000000000000'}).error, 'token');
  assert.strictEqual(s.post({readReports: 1, token: 'bad_token_0000000000000000'}).error, 'token');
  const a = s.post({readReports: 1, token: 'ghp_write000000000000000000'});
  assert.strictEqual(a.rows.length, 2);
  assert.strictEqual(a.rows[0][0], 'r2', 'newest first');
  assert.deepStrictEqual(a.rows[1].slice(2, 9), [
    'Ana',
    1,
    'wrong',
    'coral:genus:Acropora',
    'coral:genus:Montipora',
    'Montipora',
    'corallites'
  ]);
  assert.strictEqual(a.rows[0][11], '', 'where (v8)');
  // A fish report keeps its units and its photo, as sent; an old entry id is no unit of the scheme: its cell is blank and
  // the id set aside in Events (REE-256 S2).
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r3', {g: 'fish:family:Damselfishes', a: 't05', fix: '', ph: 'fi464458713'})]});
  const f = s.post({readReports: 1, token: 'ghp_write000000000000000000'}).rows.find(r => r[0] === 'r3');
  assert.deepStrictEqual([f[5], f[6], f[10]], ['fish:family:Damselfishes', '', 'fi464458713']);
  // A scientific-genus question's units are kept too, never stored empty.
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r4', {g: 'fish:genus:Platax', a: 'fish:genus:Chromis', fix: '', ph: 'fi1'})]});
  const gq = s.post({readReports: 1, token: 'ghp_write000000000000000000'}).rows.find(r => r[0] === 'r4');
  assert.deepStrictEqual([gq[5], gq[6]], ['fish:genus:Platax', 'fish:genus:Chromis']);
  const n = s.fetched.length;
  s.post({readReports: 1, token: 'ghp_write000000000000000000'});
  assert.strictEqual(s.fetched.length, n, 'remembered for 10 minutes');
  assert.ok(!JSON.stringify(s.cache).includes('ghp_write'), 'the token itself is never stored');
  assert.strictEqual(s.get({reports: '1', name: 'Ana', pin: '1234'}).found, true, 'no GET for reports');
});

// Admin user management.
const TOK = 'ghp_write000000000000000000';
const seed = () => {
  const s = loadCodeGs();
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(3),
    summary: {learned: 1, seen: 2, total: 39},
    answers: [ans('a1'), ans('a2', {ok: 0, a: 'Montipora', m: 'quiz-duel'})]
  });
  s.post({name: 'Ana B', pin: '5678', data: prog(2), summary: {learned: 0, seen: 1, total: 39}, answers: [ans('b1')]});
  s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {}, answers: [ans('c1')]});
  s.post({rname: 'Ana B', rpin: '5678', reports: [{id: 'r1', why: 'photo', t: '2026-11-01T00:00:00Z'}]});
  return s;
};

test('users: admin token only; one row per player with their numbers', () => {
  const s = seed();
  assert.strictEqual(s.post({users: 1}).error, 'token');
  assert.strictEqual(s.post({users: 1, token: 'ghp_readonly0000000000000'}).error, 'token');
  const r = s.post({users: 1, token: TOK});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.v, SV);
  const ana = r.users.find(u => u.name === 'Ana');
  // The anonymous id of ?answers=1, so the admin can put names on the anonymous stats.
  const a = s.post({readAnswers: 1, token: TOK});
  assert.ok(ana.id && a.rows.some(x => x[0] === ana.id));
  assert.notStrictEqual(ana.id, r.users.find(u => u.name === 'Ana B').id);
  assert.strictEqual(ana.answers, 2);
  assert.strictEqual(ana.right, 1);
  assert.strictEqual(ana.learned, 1);
  assert.strictEqual(ana.days, 1);
  assert.deepStrictEqual(ana.modes, {quiz: [1, 1], 'quiz-duel': [1, 0]});
  assert.deepStrictEqual(
    ana.mix,
    [['coral:genus:Acropora', 'coral:genus:Montipora', 1]],
    'in the form the sheet keeps the corals in (step 6c)'
  );
  assert.strictEqual(r.users.find(u => u.name === 'Ana B').reports, 1);
  assert.strictEqual(s.post({userData: 'ana b', token: TOK}).rev, 1);
});

test('userMerge: progress written to into, answers and reports relabelled, from removed and refused afterwards', () => {
  const s = seed();
  const merged = prog(5);
  assert.strictEqual(s.post({userMerge: {from: 'Ana B', into: 'Ana', data: merged, at: 0}, token: TOK}).error, 'stale');
  const r = s.post({userMerge: {from: 'Ana B', into: 'Ana', data: merged, at: 1}, token: TOK});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.answers, 1);
  assert.strictEqual(r.reports, 1);
  assert.strictEqual(r.rev, 2);
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, merged);
  const u = s.post({users: 1, token: TOK});
  assert.deepStrictEqual(u.users.map(x => x.name).sort(), ['Ana', 'Ben']);
  assert.strictEqual(u.users.find(x => x.name === 'Ana').answers, 3);
  assert.deepStrictEqual(
    u.removed.map(x => [x.name, x.into]),
    [['Ana B', 'Ana']]
  );
  // The old device of "Ana B": a pull and a send both get 'gone', and its new answers go to Ana.
  assert.deepStrictEqual(s.get({name: 'Ana B', pin: '5678'}), {ok: false, error: 'gone', into: 'Ana', v: SV});
  const w = s.post({name: 'Ana B', pin: '5678', data: prog(9), summary: {}, answers: [ans('b2')]});
  assert.strictEqual(w.error, 'gone');
  assert.strictEqual(w.log, true);
  assert.strictEqual(s.post({users: 1, token: TOK}).users.find(x => x.name === 'Ana').answers, 4);
  assert.strictEqual(s.sheets.RAs.getLastRow(), 3, 'no account re-created for Ana B');
  // Someone new may still take the name with another code.
  assert.strictEqual(s.post({name: 'Ana B', pin: '0000', data: prog(1), summary: {}}).ok, true);
});

test("v57: a name taken again after its account was deleted never gets the old account's reports (Codex review #581)", () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}});
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('old1')]});
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).reps, ['old1']);
  assert.strictEqual(s.post({userDelete: 'Ana', token: TOK}).ok, true);
  // The deleted account's own device: 'gone', and never its reports.
  const g = s.get({name: 'Ana', pin: '1234'});
  assert.deepStrictEqual([g.error, g.reps], ['gone', undefined]);
  s.post({name: 'Ana', pin: '9999', data: prog(1), summary: {}});
  assert.ok(!('reps' in s.get({name: 'Ana', pin: '9999'})), "the old account's report is not the new one's");
  s.post({rname: 'Ana', rpin: '9999', reports: [rep('new1', {t: new Date(Date.now() + 60000).toISOString()})]});
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '9999'}).reps, ['new1']);
});

test('userDelete: rows gone; answers kept anonymously unless asked; the old code is refused', () => {
  const s = seed();
  const r = s.post({userDelete: 'Ben', token: TOK});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.answers, 1);
  assert.ok(
    s.sheets.Answers.rows.some(x => /^~deleted /.test(x[0])),
    'answers kept for photo difficulty, without the name'
  );
  assert.ok(!s.sheets.RAs.rows.some(x => x && x[0] === 'Ben'));
  assert.strictEqual(s.get({name: 'Ben', pin: '1111'}).error, 'gone');
  const d = s.post({userDelete: 'Ana B', answers: true, token: TOK});
  assert.strictEqual(d.answers, 1);
  assert.ok(!s.sheets.Answers.rows.some(x => x && /Ana B/.test(x[0])));
  assert.strictEqual(s.post({userDelete: 'Nobody', token: TOK}).error, 'user');
});

test('a duel on a chosen pair keeps its mode (rated as 2 choices)', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('d1', {m: 'quiz-duel|Acropora|Montipora'})]});
  // (kept in the scheme's spelling since the corals' switch, step 6c: the game's word stays, the two units are the scheme's)
  assert.strictEqual(s.sheets.Answers.getRange(2, 6).getValue(), 'quiz-duel|coral:genus:Acropora|coral:genus:Montipora');
});

// Self-update: a higher VERSION on GitHub main replaces the code, makes a version and repoints the web app.
const CODE = require('fs').readFileSync(require('path').join(__dirname, '..', 'tools', 'sync', 'Code.gs'), 'utf8');
const MANIFEST = require('fs').readFileSync(require('path').join(__dirname, '..', 'tools', 'sync', 'appsscript.json'), 'utf8');
// A Code.gs as the release side writes it for a manifest: it names the manifest's SHA-256 (MANIFEST_SHA256, REE-349).
const named = (code, manifest) =>
  code.replace(
    /^const MANIFEST_SHA256 = '[0-9a-f]{64}';/m,
    `const MANIFEST_SHA256 = '${require('crypto').createHash('sha256').update(manifest).digest('hex')}';`
  );
const resp = (code, body) => ({
  getResponseCode: () => code,
  getContentText: () => (typeof body === 'string' ? body : JSON.stringify(body))
});
// An up-to-date run with no version count kept yet counts the versions (Code.gs selfVersionsRun_), nothing else.
const COUNT_ONLY = 'get /versions?pageSize=50';
// The web app deployment WEB serves the version it points at (6 at first, this repository's VERSION): its /exec answers
// a GET with no parameter as doGet_ does, with that version's v (Code.gs selfServeCheck_, tests/selfupdate.test.js).
function fakeGoogle(remote) {
  const calls = [],
    made = {6: SV};
  let point = 6;
  return {
    calls,
    fetch: (url, o) => {
      // GitHub's raw files: the code, and the manifest it names (MANIFEST_SHA256).
      const u = new URL(url);
      if (u.hostname === 'raw.githubusercontent.com') return u.pathname.endsWith('/Code.gs') ? resp(200, remote) : resp(200, MANIFEST);
      if (url.startsWith('https://script.google.com/macros/s/WEB/exec?')) return resp(200, {ok: false, error: 'input', v: made[point]});
      if (!url.includes('script.googleapis.com')) return null;
      const m = (o.method || 'get').toLowerCase(),
        p = url.replace(/^.*\/projects\/SCRIPT_ID/, '');
      calls.push(m + ' ' + p + (o.payload ? ' ' + o.payload.slice(0, 80) : ''));
      if (m === 'post' && p === '/versions') made[7] = Number(/"description":"v(\d+)/.exec(o.payload)[1]);
      if (m === 'put' && p === '/deployments/WEB') point = JSON.parse(o.payload).deploymentConfig.versionNumber;
      if (m === 'get' && p === '/content')
        return resp(200, {
          files: [
            {name: 'appsscript', type: 'JSON', source: '{}'},
            {name: 'Code', type: 'SERVER_JS', source: 'old'}
          ]
        });
      if (m === 'post' && p === '/versions') return resp(200, {versionNumber: 7});
      if (m === 'get' && p === '/deployments')
        return resp(200, {
          deployments: [
            {deploymentId: 'HEAD', deploymentConfig: {}},
            {deploymentId: 'WEB', deploymentConfig: {versionNumber: 6}, entryPoints: [{entryPointType: 'WEB_APP'}]}
          ]
        });
      return resp(200, {});
    }
  };
}
test('autoUpdate: same version on GitHub does nothing', () => {
  const g = fakeGoogle(CODE),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.deepStrictEqual(g.calls, [COUNT_ONLY], 'nothing installed: only the version count (none kept yet)');
});
test('autoUpdate: a higher version is installed and the web app deployment repointed', () => {
  const next = CODE.replace(/const VERSION = (\d+);/, (_, v) => `const VERSION = ${Number(v) + 1};`);
  const g = fakeGoogle(next),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.deepStrictEqual(
    g.calls.map(c => c.split(' ').slice(0, 2).join(' ')),
    ['get /content', 'put /content', 'post /versions', 'get /deployments', 'put /deployments/WEB', 'get /versions?pageSize=50']
  );
  assert.ok(g.calls[1].includes('"name":"appsscript"'));
  assert.ok(g.calls[4].includes('"versionNumber":7'));
  assert.match(String(s.sheets['Deploy log'].rows[1][1]), /^deployed v\d+ as version 7 \(1 web app deployment\)/);
});
test('autoUpdate: never installs a version that would stop the updates', () => {
  const next = CODE.replace(/const VERSION = (\d+);/, (_, v) => `const VERSION = ${Number(v) + 1};`).replace(
    /function autoUpdate\(/g,
    'function gone('
  );
  const g = fakeGoogle(next),
    s = loadCodeGs({fetch: g.fetch});
  assert.strictEqual(s.ctx.autoUpdate(), 'skipped');
  assert.deepStrictEqual(g.calls, []);
});

// The Apps Script version limit (Code.gs SELF_VERSIONS; the 2026-11-22 incident: 200 versions kept, every POST /versions
// answered 429 for 36 hours). `v.kept`: the versions the project keeps, served by GET /versions 50 a page; `v.full`: POST
// /versions answers Google's 429 RESOURCE_EXHAUSTED; `v.down`: GET /versions answers 503 (the count fails). All can change between runs (a person deleted old versions).
function fakeVersions(remote, v) {
  const g = fakeGoogle(remote);
  return {
    calls: g.calls,
    fetch: (url, o = {}) => {
      // The Apps Script API's own host and this project's path, parsed (never a substring of the URL).
      const u = new URL(url),
        api = u.hostname === 'script.googleapis.com' && u.pathname.startsWith('/v1/projects/SCRIPT_ID/'),
        m = (o.method || 'get').toLowerCase(),
        path = api ? u.pathname.slice('/v1/projects/SCRIPT_ID'.length) : '',
        p = path + u.search;
      if (api && m === 'post' && path === '/versions' && v.full) {
        g.calls.push('post /versions');
        return resp(429, {
          error: {
            code: 429,
            message: 'Cannot create more versions: Script has reached the limit of 200 versions.',
            status: 'RESOURCE_EXHAUSTED'
          }
        });
      }
      if (api && m === 'get' && path === '/versions') {
        g.calls.push('get ' + p);
        if (v.down) return resp(503, 'unavailable');
        const q = u.searchParams,
          from = Number(q.get('pageToken') || 0),
          to = Math.min(v.kept, from + Number(q.get('pageSize')));
        return resp(200, {
          versions: Array.from({length: Math.max(0, to - from)}, (_, i) => ({versionNumber: from + i + 1})),
          ...(to < v.kept ? {nextPageToken: String(to)} : {})
        });
      }
      return g.fetch(url, o);
    }
  };
}
const NEXT = CODE.replace(/const VERSION = (\d+);/, (_, v) => `const VERSION = ${Number(v) + 1};`);
const alerts = s => (s.sheets.Alerts ? s.sheets.Alerts.rows.slice(1).map(r => String(r[1])) : []);
const deployLog = s => s.sheets['Deploy log'].rows.slice(1).map(r => String(r[1]));

test('versions: 169 kept after a deploy is no alert, and the stats reply carries no count', () => {
  const v = {kept: 169},
    g = fakeVersions(NEXT, v),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.deepStrictEqual(
    g.calls.filter(c => c.startsWith('get /versions')),
    [
      'get /versions?pageSize=50',
      'get /versions?pageSize=50&pageToken=50',
      'get /versions?pageSize=50&pageToken=100',
      'get /versions?pageSize=50&pageToken=150'
    ],
    'every page counted'
  );
  assert.strictEqual(JSON.parse(s.props.AUTO_VERSIONS).n, 169);
  assert.deepStrictEqual(alerts(s), []);
  assert.deepStrictEqual(
    deployLog(s).map(l => l.split(' ')[0]),
    ['deployed', 'serving'],
    'the deploy line and its serving check only'
  );
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, undefined);
});

test('versions: 170 kept after a deploy writes one Alerts and Deploy log line, once a day, and the stats reply says 170', () => {
  const v = {kept: 170},
    g = fakeVersions(NEXT, v),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  const want =
    'sheet script versions: 170 of 200 kept, the self-update stops at 200 (about 10 are used a day); delete old versions in the Apps Script editor (Project history)';
  assert.deepStrictEqual(alerts(s), [want]);
  assert.match(deployLog(s)[0], /^deployed v/);
  assert.strictEqual(deployLog(s)[1], want);
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, 170);
  // The next deploy the same day: counted (171), no second line.
  v.kept = 171;
  delete s.props.AUTO_PENDING;
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.strictEqual(alerts(s).length, 1, 'once a day');
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, 171);
  // A day later: a new line.
  const st = JSON.parse(s.props.AUTO_VERSIONS);
  s.props.AUTO_VERSIONS = JSON.stringify({...st, alerted: st.alerted - 86400000});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.strictEqual(alerts(s).length, 2);
  assert.match(alerts(s)[1], /^sheet script versions: 171 of 200 kept/);
});

test('versions: 200 kept after a deploy says the limit is reached', () => {
  const g = fakeVersions(NEXT, {kept: 200}),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.deepStrictEqual(alerts(s), [
    'sheet script versions: limit reached, 200 of 200: the self-update is stopped; delete old versions in the Apps Script editor (Project history)'
  ]);
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, 200);
});

test('versions: a 429 at POST /versions is said plainly, the update stays pending, and a clean-up finishes it', () => {
  const v = {kept: 200, full: true},
    g = fakeVersions(NEXT, v),
    s = loadCodeGs({fetch: g.fetch});
  assert.strictEqual(s.ctx.autoUpdate(), 'error');
  const line = deployLog(s)[0];
  assert.strictEqual(
    line,
    'error: version limit reached: delete old versions in the Apps Script editor (Project history), 200 of 200 are kept; the next run then finishes the update'
  );
  assert.doesNotMatch(line, /RESOURCE_EXHAUSTED|\{/, 'no raw JSON');
  assert.ok(s.props.AUTO_PENDING, 'the code is in place: the next run finishes the deployment');
  assert.deepStrictEqual(alerts(s), [
    'sheet script versions: limit reached, 200 of 200: the self-update is stopped; delete old versions in the Apps Script editor (Project history)'
  ]);
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, 200, 'the Health check can name it');
  // 15 minutes later, still full: the same plain line again, no second Alerts line.
  assert.strictEqual(s.ctx.autoUpdate(), 'error');
  assert.strictEqual(deployLog(s)[1], line);
  assert.strictEqual(alerts(s).length, 1);
  // Old versions deleted by hand: the next run deploys, counts again, and the warning is gone.
  v.full = false;
  v.kept = 120;
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.strictEqual(JSON.parse(s.props.AUTO_VERSIONS).n, 120);
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, undefined);
  assert.strictEqual(alerts(s).length, 1);
});

test('versions: with no count kept (the install was finished by the updater before), an up-to-date run counts', () => {
  const v = {kept: 185},
    g = fakeVersions(CODE, v),
    s = loadCodeGs({fetch: g.fetch});
  assert.strictEqual(s.props.AUTO_VERSIONS, undefined);
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.strictEqual(g.calls.filter(c => c.startsWith('get /versions')).length, 4, 'counted at once');
  assert.strictEqual(JSON.parse(s.props.AUTO_VERSIONS).n, 185);
  assert.match(alerts(s)[0], /^sheet script versions: 185 of 200 kept/);
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, 185);
});

test('versions: a failed count is tried again from the up-to-date runs, at most once an hour', () => {
  const v = {kept: 175, down: true},
    g = fakeVersions(CODE, v),
    s = loadCodeGs({fetch: g.fetch});
  const asked = () => g.calls.filter(c => c.startsWith('get /versions')).length;
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.strictEqual(asked(), 1, 'tried, failed');
  const st = JSON.parse(s.props.AUTO_VERSIONS);
  assert.strictEqual(st.failed, true);
  assert.strictEqual(st.n, null, 'no count known yet');
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, undefined);
  s.ctx.autoUpdate();
  assert.strictEqual(asked(), 1, 'not asked again within the hour');
  v.down = false;
  s.props.AUTO_VERSIONS = JSON.stringify({...st, at: st.at - 3600000});
  s.ctx.autoUpdate();
  assert.strictEqual(asked(), 5, 'an hour later: counted (4 pages)');
  assert.strictEqual(JSON.parse(s.props.AUTO_VERSIONS).n, 175);
  assert.strictEqual(JSON.parse(s.props.AUTO_VERSIONS).failed, undefined);
  // A failed count after a deploy is kept as failed too, with the last good count: the up-to-date runs then retry it.
  v.down = true;
  const t = loadCodeGs({fetch: fakeVersions(NEXT, v).fetch});
  t.props.AUTO_VERSIONS = JSON.stringify({n: 120, at: Date.now() - 86400000});
  assert.match(t.ctx.autoUpdate(), /^deployed v/);
  assert.match(deployLog(t)[1], /^version count: GET \/versions\?pageSize=50 503/);
  assert.deepStrictEqual((({n, failed}) => ({n, failed}))(JSON.parse(t.props.AUTO_VERSIONS)), {n: 120, failed: true});
});

test('versions: an up-to-date run counts again only while the count is high, at most once an hour', () => {
  const v = {kept: 150},
    g = fakeVersions(CODE, v),
    s = loadCodeGs({fetch: g.fetch});
  s.props.AUTO_VERSIONS = JSON.stringify({n: 120, at: Date.now() - 7200000});
  s.ctx.autoUpdate();
  assert.deepStrictEqual(g.calls, [], 'a low count is not counted again');
  s.props.AUTO_VERSIONS = JSON.stringify({n: 180, at: Date.now() - 600000, alerted: Date.now() - 600000});
  s.ctx.autoUpdate();
  assert.deepStrictEqual(g.calls, [], 'counted 10 minutes ago');
  s.props.AUTO_VERSIONS = JSON.stringify({n: 180, at: Date.now() - 3600000, alerted: Date.now() - 3600000});
  s.ctx.autoUpdate();
  assert.strictEqual(g.calls.filter(c => c.startsWith('get /versions')).length, 3, 'an hour later: counted again (150)');
  assert.strictEqual(JSON.parse(s.props.AUTO_VERSIONS).n, 150);
  assert.strictEqual(s.get({stats: '1', av: 'health'}).vers, undefined, 'the clean-up is seen without a deploy');
});

// The release branch (rule D3): the script installs from `release`, which only the
// merge train moves; main is read only while GitHub says `release` does not exist (404).
// `branches`: what each branch answers for tools/sync/*: a status number, or the text of its Code.gs (its manifest then
// says which branch it came from, and the Code.gs served names that manifest's digest: MANIFEST_SHA256, REE-349).
// `seen` lists what was read; `installed` the files the script put.
function fakeBranches(branches) {
  const g = fakeGoogle(''),
    seen = [],
    installed = [],
    manifest = b => JSON.stringify({...JSON.parse(MANIFEST), from: b});
  return {
    calls: g.calls,
    seen,
    installed,
    fetch: (url, o) => {
      const m = /raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([^/]+)\/tools\/sync\/([\w.]+)\?/.exec(url);
      if (!m) {
        if ((o || {}).method === 'put' && /\/content$/.test(url)) installed.push(JSON.parse(o.payload));
        return g.fetch(url, o);
      }
      seen.push(m[1] + '/' + m[2]);
      const a = branches[m[1]];
      if (typeof a === 'number') return resp(a, 'status ' + a);
      if (m[2] === 'Code.gs') return resp(200, named(a, manifest(m[1])));
      return (branches.noManifest || []).includes(m[1]) ? resp(404, 'no manifest') : resp(200, manifest(m[1]));
    }
  };
}
const bump = (code, n) => code.replace(/const VERSION = (\d+);/, (_, v) => `const VERSION = ${Number(v) + n};`);

test('autoUpdate reads release, never main, once release exists: main is ahead of it and that is not installed', () => {
  const g = fakeBranches({release: CODE, main: bump(CODE, 1)}),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.deepStrictEqual(g.seen, ['release/Code.gs']);
  assert.deepStrictEqual(g.calls, [COUNT_ONLY], 'nothing installed');
});

test('autoUpdate installs the release branch: its code and its manifest, the version says where from', () => {
  const g = fakeBranches({release: bump(CODE, 1), main: bump(CODE, 5)}),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.deepStrictEqual(g.seen, ['release/Code.gs', 'release/appsscript.json']);
  const files = g.installed[0].files;
  assert.strictEqual(
    files.find(f => f.name === 'Code').source,
    named(bump(CODE, 1), files.find(f => f.name === 'appsscript').source),
    'the release code (it names the manifest installed with it), not the main one'
  );
  assert.strictEqual(JSON.parse(files.find(f => f.name === 'appsscript').source).from, 'release');
  assert.ok(
    g.calls.some(c => /^post \/versions .*from GitHub release/.test(c)),
    g.calls.join('\n')
  );
  assert.match(String(s.sheets['Deploy log'].rows[1][1]), /^deployed v\d+ as version 7 \(1 web app deployment\), from release$/);
});

test('autoUpdate falls back to main only while release does not exist (404), one branch for the whole run', () => {
  const g = fakeBranches({release: 404, main: bump(CODE, 1)}),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^deployed v/);
  assert.deepStrictEqual(g.seen, ['release/Code.gs', 'main/Code.gs', 'main/appsscript.json']);
  assert.strictEqual(JSON.parse(g.installed[0].files.find(f => f.name === 'appsscript').source).from, 'main');
  assert.ok(
    g.calls.some(c => /^post \/versions .*from GitHub main/.test(c)),
    g.calls.join('\n')
  );
  assert.match(String(s.sheets['Deploy log'].rows[1][1]), /, from main$/);
});

test('autoUpdate with no release branch and main up to date: up to date, nothing logged, the trigger work still runs', () => {
  const g = fakeBranches({release: 404, main: CODE}),
    s = loadCodeGs({fetch: g.fetch});
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.deepStrictEqual(g.seen, ['release/Code.gs', 'main/Code.gs']);
  assert.deepStrictEqual(g.calls, [COUNT_ONLY], 'nothing installed');
  assert.ok(
    Object.keys(s.props).some(k => /^ONCE_/.test(k)),
    'the one-shot migrations ran: the up-to-date path was reached through the fallback'
  );
  assert.strictEqual(s.sheets['Deploy log'].rows.slice(1).filter(r => /from main/.test(r[1])).length, 0, 'no log row for the fallback');
});

test('autoUpdate: any answer for release but 404 (a 5xx, a rate limit) is a failed read: main is never consulted', () => {
  for (const code of [500, 502, 429, 403, 301]) {
    const g = fakeBranches({release: code, main: bump(CODE, 1)}),
      s = loadCodeGs({fetch: g.fetch});
    assert.strictEqual(s.ctx.autoUpdate(), 'github ' + code);
    assert.deepStrictEqual(g.seen, ['release/Code.gs']);
    assert.deepStrictEqual(g.calls, []);
    assert.deepStrictEqual(g.installed, []);
  }
});

test('autoUpdate: a main with no release and no autoUpdate is skipped as before, and main answering 404 too is a failed read', () => {
  const g = fakeBranches({release: 404, main: bump(CODE, 1).replace(/function autoUpdate\(/g, 'function gone(')}),
    s = loadCodeGs({fetch: g.fetch});
  assert.strictEqual(s.ctx.autoUpdate(), 'skipped');
  const h = fakeBranches({release: 404, main: 404}),
    t = loadCodeGs({fetch: h.fetch});
  assert.strictEqual(t.ctx.autoUpdate(), 'github 404');
  assert.deepStrictEqual(h.seen, ['release/Code.gs', 'main/Code.gs']);
});

test('autoUpdate: the manifest is never taken from another branch than the code (release has the code, no manifest)', () => {
  const g = fakeBranches({release: bump(CODE, 1), main: bump(CODE, 1), noManifest: ['release']}),
    s = loadCodeGs({fetch: g.fetch});
  // The code names its manifest (MANIFEST_SHA256, REE-349): without it nothing is installed, and main's is never tried.
  assert.strictEqual(s.ctx.autoUpdate(), 'github 404');
  assert.deepStrictEqual(g.seen, ['release/Code.gs', 'release/appsscript.json']);
  assert.deepStrictEqual(g.installed, []);
  assert.deepStrictEqual(g.calls, [], 'no Apps Script call');
});

test('autoUpdate: an interrupted update (code in place, deploy failed) is finished on the next run', () => {
  const next = CODE.replace(/const VERSION = (\d+);/, (_, v) => `const VERSION = ${Number(v) + 1};`);
  // First run: the code goes in, then /versions fails.
  const g = fakeGoogle(next),
    f0 = g.fetch,
    s = loadCodeGs({fetch: (u, o) => (/\/versions$/.test(u) ? resp(503, 'unavailable') : f0(u, o))});
  assert.strictEqual(s.ctx.autoUpdate(), 'error');
  assert.ok(s.props.AUTO_PENDING, 'the pending version is remembered');
  // Next run, by the new code itself (same VERSION as GitHub): it finishes the deployment instead of saying "up to date".
  const g2 = fakeGoogle(CODE),
    s2 = loadCodeGs({fetch: g2.fetch});
  s2.props.AUTO_PENDING = s.props.AUTO_PENDING;
  assert.match(s2.ctx.autoUpdate(), /^deployed v/);
  assert.deepStrictEqual(
    g2.calls.map(c => c.split(' ').slice(0, 2).join(' ')),
    ['post /versions', 'get /deployments', 'put /deployments/WEB', 'get /versions?pageSize=50']
  );
  assert.strictEqual(s2.props.AUTO_PENDING, undefined);
});

// Anonymous answers.
test('anonymous answers are logged under ~anon <id>, then move to the name at sign-in', () => {
  const s = loadCodeGs();
  assert.deepStrictEqual(s.post({anon: 'abc123xyz0', anonAnswers: [ans('z1'), ans('z2')]}), {ok: true, log: true, v: SV});
  assert.strictEqual(s.post({anon: 'Bad Id!', anonAnswers: [ans('z3')]}).error, 'input');
  assert.deepStrictEqual(
    s.sheets.Answers.rows.slice(1).map(r => r[0]),
    ['~anon abc123xyz0', '~anon abc123xyz0']
  );
  // An existing name with the wrong code moves nothing.
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: []});
  assert.strictEqual(s.post({name: 'Ana', pin: '9999', data: prog(9), summary: {}, answers: [], anon: 'abc123xyz0'}).error, 'pin');
  assert.deepStrictEqual(
    s.sheets.Answers.rows.slice(1).map(r => r[0]),
    ['~anon abc123xyz0', '~anon abc123xyz0']
  );
  const r = s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [ans('z1'), ans('z2'), ans('z4')], anon: 'abc123xyz0'});
  assert.strictEqual(r.ok, true);
  const names = s.sheets.Answers.rows.slice(1).map(x => x[0]);
  assert.deepStrictEqual(names, ['Ana', 'Ana', 'Ana'], 'moved to the name, and the resent answers were not logged twice');
});

test('v18: a device that never signed in rates the photos once its answers are clearly above chance', () => {
  const s = loadCodeGs(),
    at = i => new Date(Date.UTC(2026, 10, 1, 0, 0, i)).toISOString(),
    L = Array.from({length: 12}, (_, i) => ans('w' + i, {ph: 'pic-' + i, t: at(i)}));
  s.post({anon: 'device0001', anonAnswers: L.slice(0, 9)});
  assert.deepStrictEqual(s.get({stats: '1'}).photos['pic-0'], [0, 0, 0, 0, 'Acropora'], 'fewer than TRUST.N answers: no photo moved');
  s.post({anon: 'device0001', anonAnswers: L.slice(9)});
  for (const k of Object.keys(s.cache)) delete s.cache[k]; // stats are cached 10 minutes
  const p = s.get({stats: '1'}).photos['pic-11'];
  assert.ok(p && p[1] > 0 && p[0] < 0, 'without signing in, a real player rates the photos: ' + JSON.stringify(p));
  assert.strictEqual(p[3], 1, 'plain count beside the weighed one (v18): answered once, weighs under 1');
  // Random clicks (wrong every time here) stay out, signed in or not.
  const B = Array.from({length: 12}, (_, i) => ans('b' + i, {ph: 'bot-' + i, ok: 0, a: 'Porites', t: at(20 + i)}));
  s.post({anon: 'clicker001', anonAnswers: B});
  for (const k of Object.keys(s.cache)) delete s.cache[k];
  // A photo nobody rated sits at its genus offset (moved by the real player's answers on the genus above).
  const st = s.get({stats: '1'});
  assert.deepStrictEqual(st.photos['bot-0'], [st.gd.Acropora[0], 0, 0, 0, 'Acropora'], 'answers at chance move nothing');
});

test('v17: one player whatever the capitalisation of the name (trust and history per photo)', () => {
  const s = loadCodeGs(),
    A = (i, ph) => ans('k' + i, {ph, t: new Date(Date.UTC(2026, 10, 1, 0, 0, i)).toISOString()});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [0, 1, 2, 3, 4, 5].map(i => A(i, 'pic-' + i))});
  s.post({
    name: 'ana',
    pin: '1234',
    data: prog(2),
    summary: {},
    answers: [6, 7, 8, 9, 10, 11].map(i => A(i, i === 11 ? 'pic-0' : 'pic-' + i))
  });
  const P = s.get({stats: '1'}).photos;
  assert.ok(P['pic-10'][1] > 0, '12 right answers under Ana and ana make one trusted player (6 each would not)');
  assert.strictEqual(P['pic-0'][1], 0.5, 'one history per photo, whatever the spelling: weights 0 (answer 1) and 11/21 (answer 12)');
});

test('v17: every player starts as a beginner (PLAYER0 = -1), not an average player', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000';
  s.post({name: 'New', pin: '1234', data: prog(1), summary: {}, answers: [ans('b1', {ok: 0, a: 'Porites'})]});
  const ras = Object.values(s.post({readStats: 1, token: T}).ras);
  assert.strictEqual(ras.length, 1);
  assert.ok(ras[0][0] < -1 && ras[0][0] > -1.5, 'one miss from -1: ' + ras[0][0]);
});

test("v17 anonDelete: admin only, removes the answers of chosen anonymous ids, never a named player's", () => {
  const s = loadCodeGs(),
    T = {token: 'ghp_write000000000000000000'};
  s.post({anon: 'testrun001', anonAnswers: [ans('t1'), ans('t2')]});
  s.post({anon: 'realdev001', anonAnswers: [ans('r1')]});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('n1')]});
  const rows = s.post({readAnswers: 1, ...T}).rows,
    test = rows[0][0], // the first rows logged are the test run's
    named = rows.find(r => !r[11])[0];
  assert.deepStrictEqual(
    rows.map(r => r[11]),
    [1, 1, 1, 0]
  );
  assert.strictEqual(s.post({anonDelete: [test], token: 'nope'}).error, 'token');
  const r = s.post({anonDelete: [named, test], ...T});
  assert.deepStrictEqual([r.ok, r.answers], [true, 2]);
  assert.deepStrictEqual(
    s.sheets.Answers.rows.slice(1).map(x => x[0]),
    ['~anon realdev001', 'Ana'],
    "only the chosen anonymous id; a named player's answers are never deleted"
  );
});

test('v19 events: anonymous error reports and one-tap answers, logged once, capped, read by admins only', () => {
  const s = loadCodeGs(),
    ev = (id, x) => ({id, t: '2026-11-02T00:00:00Z', av: '159', ua: 'Chrome 140', ...x});
  assert.strictEqual(s.post({dev: 'Not An Id', events: [ev('e1', {k: 'err', msg: 'x'})]}).error, 'input');
  const r = s.post({
    dev: 'dev0000001',
    events: [
      ev('e1', {k: 'err', msg: '=HYPERLINK("x") TypeError: a is undefined', src: 'app.js:120', pg: 'quiz'}),
      ev('e2', {k: 'photo', f: 'acropora-wide-1', pg: 'quiz'}),
      ev('e3', {k: 'pulse', r: 'hard', m: 'quiz', n: 25, rr: 40, lv: -0.8, met: 7}),
      ev('e4', {k: 'nope', msg: 'unknown kind'})
    ]
  });
  assert.deepStrictEqual(r, {ok: true, ev: true, v: SV});
  s.post({dev: 'dev0000001', events: [ev('e1', {k: 'err', msg: 'again'})]});
  const E = s.sheets.Events;
  assert.strictEqual(E.getLastRow(), 4, 'three events, an unknown kind and a resent id are not logged');
  const row = E.getRange(2, 1, 1, 10).getValues()[0];
  assert.ok(!E.rows.flat().some(v => v && v.formula), 'never written as a formula');
  assert.ok(String(row[3]).includes('TypeError'));
  assert.strictEqual(row[1], 'dev0000001');
  assert.deepStrictEqual(JSON.parse(E.getRange(4, 7).getValue()), {r: 'hard', m: 'quiz', n: 25, rr: 40, lv: -0.8, met: 7});
  assert.strictEqual(s.post({readEvents: 1}).error, 'token');
  const a = s.post({readEvents: 1, token: 'ghp_write000000000000000000'});
  assert.deepStrictEqual(
    a.rows.map(x => [x[0], x[3]]),
    [
      ['e3', 'pulse'],
      ['e2', 'photo'],
      ['e1', 'err']
    ],
    'newest first'
  );
  // Caps: 200 per device every 6 hours.
  const many = n => Array.from({length: n}, (_, i) => ev('m' + i + 'x' + n, {k: 'err', msg: 'm'}));
  for (let i = 0; i < 4; i++) assert.strictEqual(s.post({dev: 'flood00001', events: many(50)}).ok, true);
  assert.strictEqual(s.post({dev: 'flood00001', events: many(1)}).error, 'busy');
});

// An event's id starts with its creation time (sync.js ev). The ids are checked against the tab's last 2000 rows; an id
// made before the window began reads the rows before it too, so a retry that arrives after the window moved on is
// still skipped, and an old id that is new is still written. A normal request reads the window only.
for (const [tab, kind] of [
  ['Events', 'err'],
  ['Pages', 'pages']
]) {
  test(`${tab} duplicate check: a window of 2000 rows, the whole id column only for an id made before the window began`, () => {
    const s = loadCodeGs(),
      STEP = 60000,
      T0 = Math.floor(Date.now() / STEP) * STEP - 40 * 86400000,
      N = 2100;
    const mk = (ms, tail) => ({
      id: ms.toString(36) + tail,
      t: new Date(ms).toISOString(),
      k: kind,
      msg: 'm',
      pg: 'quiz',
      vi: 'visit0001',
      na: 1,
      r: {home: [1, 5]},
      g: {}
    });
    const at = i => T0 + i * STEP;
    s.post({dev: 'dev0000001', events: [mk(at(0), 'prim')]});
    const sh = s.sheets[tab];
    // A tab of N rows, one a minute: the window (last 2000) starts at row 102, rows 2..101 are outside it.
    sh.rows.length = 1;
    for (let i = 0; i < N; i++) sh.rows.push([new Date(at(i)), 'dev0000001', kind, '', '', '', '', '', '', mk(at(i), 'seed').id]);
    const seeded = i => mk(at(i), 'seed');
    // The ids of the rows a request read, as ranges of the Id column.
    const reads = [],
      getRange = sh.getRange;
    sh.getRange = (r, c, nr = 1, nc = 1) => (c === 10 && reads.push(nr), getRange(r, c, nr, nc));
    const ids = () => sh.rows.slice(1).map(r => r[9]);
    const send = (events, dev = 'dev0000002') => ((reads.length = 0), assert.strictEqual(s.post({dev, events}).ok, true));
    const count = id => ids().filter(x => x === id).length;
    const fresh = mk(at(N + 5), 'new1'),
      oldNew = mk(at(7) + 1, 'old1'); // made inside the first 100 minutes: before the window's oldest row

    // A new event, and a retry of one inside the window: the window only, nothing read beyond 2000 rows.
    send([fresh, seeded(500), seeded(1000)]);
    assert.deepStrictEqual(reads, [2000], 'one read, of the window');
    assert.strictEqual(count(fresh.id), 1, 'the new event is written');
    assert.strictEqual(count(seeded(500).id), 1, 'a retry inside the window is skipped');
    assert.strictEqual(count(seeded(1000).id), 1);
    assert.strictEqual(sh.getLastRow() - 1, N + 1);

    // A retry older than the window that is a duplicate: skipped, found by the read of the rows before the window.
    send([seeded(5)]);
    assert.deepStrictEqual(reads, [2000, N + 1 - 2000], 'the window, then the rows before it');
    assert.strictEqual(count(seeded(5).id), 1, 'an old duplicate is skipped');
    assert.strictEqual(sh.getLastRow() - 1, N + 1);

    // An old id that is new: written.
    send([oldNew]);
    assert.strictEqual(count(oldNew.id), 1, 'an old id that was never seen is written');
    assert.strictEqual(sh.getLastRow() - 1, N + 2);
    send([oldNew]);
    assert.strictEqual(count(oldNew.id), 1, 'and skipped when it comes again');

    // A mixed batch: a new event, a window duplicate, an old duplicate, an old new id, the same ones again.
    const old2 = mk(at(1) + 2, 'old2'),
      fresh2 = mk(at(N + 9), 'new2');
    send([fresh2, seeded(900), seeded(2), old2]);
    assert.strictEqual(count(fresh2.id), 1);
    assert.strictEqual(count(old2.id), 1);
    assert.strictEqual(count(seeded(900).id), 1);
    assert.strictEqual(count(seeded(2).id), 1);
    assert.strictEqual(sh.getLastRow() - 1, N + 4, 'only the two new ids were written');
    send([fresh2, seeded(900), seeded(2), old2]);
    assert.strictEqual(sh.getLastRow() - 1, N + 4, 'the same batch again writes nothing');

    // A short id carries no time: it reads the whole column.
    send([{...mk(at(N + 11), 'x'), id: 'e1'}]);
    assert.deepStrictEqual(reads, [2000, N + 4 - 2000]);
    assert.strictEqual(count('e1'), 1);
    send([{...mk(at(N + 11), 'x'), id: 'e1'}]);
    assert.strictEqual(count('e1'), 1);

    // Rows come in as they arrive, not as they were made: an old event written late can sit at the window's start. Its
    // time is no bound for the rows before it, so a retry of an old row is still skipped.
    const late = sh.rows.findIndex(r => r[9] === oldNew.id) + 1; // the row number of the old id written late
    for (let j = 0; sh.getLastRow() - 1 < late + 1998; j++)
      sh.rows.push([new Date(at(N + 20 + j)), 'dev0000001', kind, '', '', '', '', '', '', mk(at(N + 20 + j), 'seed').id]);
    assert.strictEqual(sh.getLastRow() - 1 - 1998, late, 'the late row is the first of the window');
    send([seeded(500)]);
    assert.strictEqual(count(seeded(500).id), 1, 'a retry of an old row, with a late row opening the window, is skipped');
    send([oldNew]);
    assert.strictEqual(count(oldNew.id), 1, 'and the late row itself');
  });
}

test('Events duplicate check: a tab shorter than the window is checked whole, whatever the ids', () => {
  const s = loadCodeGs(),
    ev = id => ({id, t: '2026-11-02T00:00:00Z', k: 'err', msg: 'x'});
  s.post({dev: 'dev0000001', events: [ev('a1'), ev('b2')]});
  s.post({dev: 'dev0000001', events: [ev('a1'), ev('c3')]});
  assert.deepStrictEqual(
    s.sheets.Events.rows.slice(1).map(r => r[9]),
    ['a1', 'b2', 'c3'],
    'a tab shorter than the window is read whole, whatever the ids'
  );
});

// The one-tap question's bank (core.js PULSEQ) needs no sheet change: the item id rides in src (Where column) and the
// answer's code in r (Message column), both kept as text; Detail keeps r only for easy / ok / hard. What the admin reads back (readEvents) is what the app sent, for every item and code of the bank.
test('v19 events carry the one-tap bank: item id in Where, answer code in Message, as they came', () => {
  const {PULSEQ, PULSE_SHOWN, PULSE_SKIP, PULSE_NONE, pulseScore} = require('../core.js'),
    s = loadCodeGs(),
    // Every answer of every item, and each item's prompt events (shown, Not now, moved on without a tap).
    sent = PULSEQ.flatMap(it => [...it.a.map(([r]) => r), PULSE_SHOWN, PULSE_SKIP, PULSE_NONE].map(r => ({q: it.id, r}))),
    events = sent.map((x, i) => ({
      id: 'p' + i,
      t: '2026-11-03T00:00:00Z',
      k: 'pulse',
      r: x.r,
      src: x.q,
      m: i % 2 ? 'quiz-duel' : 'quiz',
      n: 20,
      rr: 70,
      lv: 0.3,
      met: 12,
      av: '200',
      ua: 'Chrome 141'
    }));
  assert.strictEqual(s.post({dev: 'dev0000009', events}).ok, true);
  const rows = s
    .post({readEvents: 1, token: 'ghp_write000000000000000000'})
    .rows.reverse()
    .filter(x => x[3] === 'pulse');
  assert.deepStrictEqual(
    rows.map(x => ({q: x[5], r: x[4]})),
    sent,
    'item and code read back as sent'
  );
  rows.forEach((x, i) => {
    const d = JSON.parse(x[7]);
    assert.strictEqual(d.r, ['easy', 'ok', 'hard'].includes(sent[i].r) ? sent[i].r : '');
    assert.strictEqual(d.m, i % 2 ? 'quiz-duel' : 'quiz');
    assert.strictEqual(d.lv, 0.3);
    const sc = pulseScore(x[5], x[4]);
    if ([PULSE_SHOWN, PULSE_SKIP, PULSE_NONE].includes(x[4])) assert.deepStrictEqual(sc, {d: null, f: null}, 'no answer');
    else assert.ok(sc.d !== null || sc.f !== null, 'scored by the admin');
  });
});

test('v21 load events: load times, the line and the CDN server, nothing else kept', () => {
  const s = loadCodeGs();
  s.post({
    dev: 'dev0000002',
    events: [
      {
        id: 'l1',
        t: '2026-11-02T00:00:00Z',
        k: 'load',
        pg: 'quiz',
        av: '170',
        ua: 'Chrome 140 mobile',
        pop: 'cache-mnl9725-MNL',
        p0: 'home',
        t0: 21.4,
        qo: 30.2,
        q1: 40.5,
        nx: 'quiz',
        bps: 86,
        kb: 512,
        sw: 0,
        sv: 1,
        th: 'light',
        w: 390,
        st: 1,
        extra: 'dropped'
      },
      {id: 'l2', k: 'load', pop: '=cmd()', p0: '=1+1', th: 'pink', t0: 99999}
    ]
  });
  const E = s.sheets.Events;
  assert.strictEqual(E.getRange(2, 4).getValue(), 'cache-mnl9725-MNL');
  assert.deepStrictEqual(JSON.parse(E.getRange(2, 7).getValue()), {
    p0: 'home',
    t0: 21.4,
    qo: 30.2,
    q1: 40.5,
    nx: 'quiz',
    bps: 86,
    kb: 512,
    sw: 0,
    sv: 1,
    th: 'light',
    w: 390,
    st: 1
  });
  assert.strictEqual(E.getRange(3, 4).getValue(), '', 'a server name that is not one is dropped');
  const d = JSON.parse(E.getRange(3, 7).getValue());
  assert.strictEqual(d.p0, '');
  assert.strictEqual(d.th, '');
  assert.strictEqual(d.t0, 3600);
});

test('v124 fromhome events: the first page opened from Home, its seconds on Home, the tier wait and the tour, nothing else', () => {
  const s = loadCodeGs();
  s.post({
    dev: 'dev0000003',
    events: [
      {
        id: 'h1',
        t: '2026-11-09T00:00:00Z',
        k: 'fromhome',
        pg: 'learn/genera',
        av: '170',
        ua: 'Chrome 140 mobile',
        to: 'genera',
        s: 12.34,
        w: 1,
        tr: 0,
        extra: 'x'
      },
      {id: 'h2', k: 'fromhome', to: '=cmd()', s: 1e9, w: 'yes', tr: 1}
    ]
  });
  const E = s.sheets.Events;
  assert.strictEqual(E.getRange(2, 3).getValue(), 'fromhome');
  assert.strictEqual(E.getRange(2, 4).getValue(), 'genera', 'the page in the message column');
  assert.deepStrictEqual(JSON.parse(E.getRange(2, 7).getValue()), {s: 12.34, w: 1, tr: 0});
  assert.strictEqual(E.getRange(3, 4).getValue(), '', 'a page name that is not one is dropped');
  assert.deepStrictEqual(JSON.parse(E.getRange(3, 7).getValue()), {s: 86400, w: 1, tr: 1});
});

test("v30 pages events: cleaned, in their own tab, under the admin's id of the player (never the name)", () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000',
    pg = (id, x = {}) => ({
      id,
      t: '2026-11-03T10:00:00Z',
      k: 'pages',
      pg: 'quiz',
      av: '190',
      ua: 'Chrome 140 mobile',
      vi: 'visit0001',
      na: 42,
      r: {home: [1, 5], quiz: [2, 300], genus: [2, 40]},
      g: {Acropora: [1, 30, 'quiz', 1], Porites: [1, 10, 'learn', 0]},
      ...x
    });
  // A device not signed in, with answers logged under "~anon devanon001", and a signed-in player Ana.
  s.post({anon: 'devanon001', anonAnswers: [ans('x1')], av: '190'});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('y1')], av: '190'});
  const A = s.post({readAnswers: 1, token: T}).rows,
    anonAid = A.find(r => r[11] === 1)[0],
    anaAid = s.post({users: 1, token: T}).users.find(u => u.name === 'Ana').id;
  // Anonymous: its answer id becomes the admin's id of its answers.
  const r1 = s.post({
    dev: 'dev0000009',
    eanon: 'devanon001',
    events: [pg('p1', {note: '=cmd()', f: 'https://x/y.jpg'}), {id: 'e1', k: 'err', msg: 'boom'}]
  });
  assert.deepStrictEqual(r1, {ok: true, ev: true, v: SV});
  // Signed in: the name and code, checked; a wrong code, an unknown name or a bad id: no id, still logged.
  s.post({dev: 'dev0000009', ename: 'ana', epin: '1234', events: [pg('p2')]});
  s.post({dev: 'dev0000009', ename: 'Ana', epin: '9999', events: [pg('p3')]});
  s.post({dev: 'dev0000009', ename: 'Nobody', epin: '1234', events: [pg('p4')]});
  s.post({dev: 'dev0000009', eanon: 'NOT AN ID', events: [pg('p5')]});
  s.post({dev: 'dev0000009', events: [pg('p6')]});
  s.post({dev: 'dev0000009', eanon: 'devanon001', events: [pg('p1')]}); // sent again: skipped
  const PG = s.sheets.Pages,
    rows = PG.rows.slice(1);
  assert.deepStrictEqual(
    rows.map(r => [r[9], r[2], r[3]]),
    [
      ['p1', 'pages', anonAid],
      ['p2', 'pages', anaAid],
      ['p3', 'pages', ''],
      ['p4', 'pages', ''],
      ['p5', 'pages', ''],
      ['p6', 'pages', '']
    ]
  );
  assert.ok(anonAid && anaAid && anonAid !== anaAid);
  // The two admin ids are the expected values of the player column (asserted above) and 8 characters of a hash under a random
  // salt, so one can hold "ana" by chance (about 1 run in 2,700): every other cell is scanned, and the ids are neither the name
  // nor the raw answer id.
  assert.ok(![anonAid, anaAid].some(v => /^(ana|devanon001)$/i.test(v)), 'an admin id is not the name nor the raw answer id');
  assert.ok(
    !PG.rows.flat().some(v => v !== anonAid && v !== anaAid && /ana|devanon001|1234/i.test(String(v))),
    'neither the name, the code nor the raw answer id is kept'
  );
  assert.deepStrictEqual(JSON.parse(rows[0][6]), {
    r: {home: [1, 5], quiz: [2, 300], genus: [2, 40]},
    g: {Acropora: [1, 30, 'quiz', 1], Porites: [1, 10, 'learn', 0]},
    vi: 'visit0001',
    na: 42
  });
  assert.strictEqual(s.post({dev: 'dev0000009', ename: 'Ana', epin: '1234', events: [{id: 'e2', k: 'err', msg: 'x'}]}).ok, true);
  assert.strictEqual(s.sheets.RAs.rows.length, 2, 'an event never creates an account');
  // The other events stay in Events; a wrong code in an event never throttles the player's own sign-in.
  assert.deepStrictEqual(
    s.sheets.Events.rows.slice(1).map(r => [r[9], r[2]]),
    [
      ['e1', 'err'],
      ['e2', 'err']
    ]
  );
  for (let i = 0; i < 6; i++) s.post({dev: 'dev0000009', ename: 'Ana', epin: '000' + i, events: [pg('q' + i)]});
  assert.strictEqual(s.get({name: 'Ana', pin: '1234', av: '190'}).ok, true);
  // Read by admins: readEvents as before (Events), pages: 1 for the Pages tab, newest first.
  assert.strictEqual(s.post({readEvents: 1, pages: 1}).error, 'token');
  assert.deepStrictEqual(
    s.post({readEvents: 1, token: T}).rows.map(r => r[0]),
    ['e2', 'e1']
  );
  const P = s.post({readEvents: 1, pages: 1, token: T}).rows;
  assert.strictEqual(P.length, 12);
  assert.deepStrictEqual(P[P.length - 1].slice(0, 5), ['p1', Date.parse('2026-11-03T10:00:00Z'), 'dev0000009', 'pages', anonAid]);
});

// The screen of a summary: kept rounded in the Pages tab's Detail, no new column.
test('pages events keep the screen, rounded and clamped again, in the Detail JSON; no column added', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000',
    pg = (id, vp) => ({
      id,
      t: '2026-11-18T02:00:00Z',
      k: 'pages',
      av: '190',
      ua: 'Chrome 140 mobile',
      vi: 'visit' + id,
      r: {quiz: [1, 9]},
      g: {},
      vp
    });
  s.post({
    dev: 'dev0000013',
    events: [
      pg('v1', {w: 390, h: 660, d: 2.6, o: 'p', b: 2}),
      pg('v2', {w: 393.4, h: 851, d: 2.625, o: 'p', b: 2, ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)', name: 'Ana'}),
      pg('v3', {w: '=HYPERLINK("x")', h: 800, d: 3}),
      pg('v4')
    ]
  });
  const rows = s.sheets.Pages.rows;
  assert.strictEqual(rows[0].length, 10, 'the Pages tab keeps its ten columns');
  const det = rows.slice(1).map(r => JSON.parse(r[6]).vp);
  assert.deepStrictEqual(det, [{w: 390, h: 660, d: 2.6, o: 'p', b: 2}, {w: 390, h: 850, d: 2.6, o: 'p', b: 2}, undefined, undefined]);
  assert.ok(!rows.flat().some(v => /Mozilla|Pixel|Ana|HYPERLINK/.test(String(v))), 'nothing but the rounded screen is kept');
  // The admin reads it back as it is.
  const P = s.post({readEvents: 1, pages: 1, token: T}).rows;
  assert.deepStrictEqual(JSON.parse(P.find(r => r[0] === 'v1')[7]).vp, {w: 390, h: 660, d: 2.6, o: 'p', b: 2});
});

test("v30 pages events follow the player's answers: sign-in claim, rename, merge, delete, anonDelete (Codex review #423)", () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000',
    pg = id => ({id, t: '2026-11-03T10:00:00Z', k: 'pages', vi: 'v' + id, na: 1, r: {genus: [1, 5]}, g: {Acropora: [1, 5, 'quiz', 1]}}),
    ids = () => s.sheets.Pages.rows.slice(1).map(r => [r[9], r[3]]),
    aidOf = w => vm.runInContext(`aid_(${JSON.stringify(w)})`, s.ctx),
    users = () => s.post({users: 1, token: T}).users,
    answerIds = () => new Set(s.post({readAnswers: 1, token: T}).rows.map(r => r[0]));
  // Played anonymously (answers and two sheets opened), then signed in as Ana: the answers move to Ana, the sheets too.
  s.post({anon: 'devanon002', anonAnswers: [ans('a1')], av: '190'});
  s.post({dev: 'dev0000011', eanon: 'devanon002', events: [pg('p1'), pg('p2')]});
  s.post({anon: 'devanon003', anonAnswers: [ans('a2')], av: '190'});
  s.post({dev: 'dev0000012', eanon: 'devanon003', events: [pg('p3')]});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], anon: 'devanon002', av: '190'});
  const ana = users().find(u => u.name === 'Ana').id;
  assert.deepStrictEqual(
    ids(),
    [
      ['p1', ana],
      ['p2', ana],
      ['p3', aidOf('~anon devanon003')]
    ],
    "the claimed device's sheets join the account, another device's stay apart"
  );
  assert.ok(answerIds().has(ana));
  // Merged into Ben: Ben's now.
  s.post({name: 'Ben', pin: '4321', data: prog(1), summary: {}, answers: [ans('b1')], av: '190'});
  const ben = users().find(u => u.name === 'Ben').id;
  assert.strictEqual(s.post({userMerge: {from: 'Ana', into: 'Ben', data: prog(2)}, token: T}).ok, true);
  assert.deepStrictEqual(ids().slice(0, 2), [
    ['p1', ben],
    ['p2', ben]
  ]);
  // Archived: the archive keeps them.
  assert.strictEqual(s.post({userArchive: {from: 'Ben', into: 'Ben-old'}, token: T}).ok, true);
  const arch = s.post({users: 1, token: T}).archived.find(u => u.name === 'Ben-old').id;
  assert.deepStrictEqual(ids().slice(0, 2), [
    ['p1', arch],
    ['p2', arch]
  ]);
  // Deleted with the answers kept: the answers stay under the "~deleted" id, the sheets opened go.
  assert.strictEqual(s.post({userDelete: 'Ben-old', answers: false, token: T}).ok, true);
  const del = aidOf('~deleted ' + arch);
  assert.deepStrictEqual(ids(), [['p3', aidOf('~anon devanon003')]]);
  assert.ok(answerIds().has(del));
  s.post({name: 'Dee', pin: '2222', data: prog(1), summary: {}, answers: [ans('d1')], av: '190'});
  s.post({dev: 'dev0000014', ename: 'Dee', epin: '2222', events: [pg('p5')]});
  const dee = users().find(u => u.name === 'Dee').id;
  assert.strictEqual(s.post({anonDelete: [del, aidOf('~anon devanon003'), dee], token: T}).ok, true);
  assert.deepStrictEqual(ids(), [['p5', dee]], "a named player's sheets are never deleted by anonDelete");
  s.post({userDelete: 'Dee', answers: true, token: T});
  // Deleted with the answers: the sheets go too.
  s.post({name: 'Cid', pin: '1111', data: prog(1), summary: {}, answers: [ans('c1')], av: '190'});
  s.post({dev: 'dev0000013', ename: 'Cid', epin: '1111', events: [pg('p4')]});
  assert.strictEqual(ids().length, 1);
  assert.strictEqual(s.post({userDelete: 'Cid', answers: true, token: T}).ok, true);
  assert.deepStrictEqual(ids(), []);
});

test('v30 pages events: an app before v30 sends none, and its other events are logged as before', () => {
  const s = loadCodeGs();
  // An old app's events (no av, no player id) and an unknown kind.
  const r = s.post({
    dev: 'dev0000010',
    events: [
      {id: 'o1', k: 'err', msg: 'x'},
      {id: 'o2', k: 'later', msg: 'y'}
    ]
  });
  assert.deepStrictEqual(r, {ok: true, ev: true, v: SV});
  assert.deepStrictEqual(
    s.sheets.Events.rows.slice(1).map(x => x[9]),
    ['o1']
  );
  assert.strictEqual(s.sheets.Pages, undefined, 'no Pages tab until a pages event arrives');
  assert.deepStrictEqual(s.post({readEvents: 1, pages: 1, token: 'ghp_write000000000000000000'}).rows, []);
});

test('floods are capped: per anonymous id, and the first refusal goes to the Alerts tab', () => {
  const s = loadCodeGs(),
    many = n => Array.from({length: n}, (_, i) => ans('f' + Math.random().toString(36).slice(2, 8) + i));
  for (let i = 0; i < 6; i++) assert.strictEqual(s.post({anon: 'flooder001', anonAnswers: many(100)}).ok, true);
  assert.strictEqual(s.post({anon: 'flooder001', anonAnswers: many(10)}).error, 'busy');
  assert.strictEqual(s.post({anon: 'flooder001', anonAnswers: many(10)}).error, 'busy');
  assert.strictEqual(s.sheets.Alerts.rows.length, 2, 'one alert line (plus the header), not one per refusal');
  assert.match(String(s.sheets.Alerts.rows[1][1]), /limit reached: a:flooder001/);
  assert.strictEqual(s.post({anon: 'someoneelse', anonAnswers: many(5)}).ok, true, 'other players are not blocked');
});

// readAlerts: the admin's To do › Alerts reads the Alerts tab,
// admin token only, newest first, the last 3000 lines, as readEvents; a capped name is served as its admin id, never the
// name, and the tab itself is never changed by the read.
test('readAlerts: admin only, newest first, the last 3000, a capped name served as its admin id', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000',
    run = c => require('vm').runInContext(c, s.ctx),
    add = (t, x) => s.sheets.Alerts.appendRow([new Date(t), x]);
  assert.strictEqual(s.post({readAlerts: 1}).error, 'token');
  assert.strictEqual(s.post({readAlerts: 1, token: 'ghp_read0000000000000000000'}).error, 'token', 'a read-only token is refused');
  assert.deepStrictEqual(s.post({readAlerts: 1, token: T}), {ok: true, rows: [], v: SV}, 'no Alerts tab yet: no line');
  // A flood writes its line (over_), then lines as the other writers and redact_ leave them.
  const many = n => Array.from({length: n}, (_, i) => ans('al' + n + 'x' + i));
  for (let i = 0; i < 6; i++) s.post({anon: 'flooder002', anonAnswers: many(100 + i)});
  assert.strictEqual(s.post({anon: 'flooder002', anonAnswers: many(10)}).error, 'busy');
  // Two live accounts, one named with a ~ (nothing forbids it): their lines are served (rule D7: the next test).
  s.post({name: 'Ana Demo', pin: '1234', data: prog(1), summary: {}});
  s.post({name: '~Tilda Demo', pin: '1234', data: prog(1), summary: {}});
  const t0 = Date.now() + 1000;
  add(t0, 'limit reached: n:ana demo (3000 per 6 h)');
  add(t0 + 1000, 'limit reached: n:~deleted Ab12Cd34 (3000 per 6 h)');
  add(t0 + 1500, 'limit reached: n:~tilda demo (3000 per 6 h)');
  add(t0 + 2000, `photos not of the unit shown: ${run("aid_('Ana Demo')")} (3 of 10 answers)`);
  const before = JSON.stringify(s.sheets.Alerts.rows),
    r = s.post({readAlerts: 1, token: T});
  assert.strictEqual(JSON.stringify(s.sheets.Alerts.rows), before, 'the read changes nothing in the tab');
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(
    r.rows.map(x => x[1]),
    [
      `photos not of the unit shown: ${run("aid_('Ana Demo')")} (3 of 10 answers)`,
      `limit reached: n:${run("aid_('~Tilda Demo')")} (3000 per 6 h)`,
      `limit reached: n:${run("aid_('Ana Demo')")} (3000 per 6 h)`,
      'limit reached: a:flooder002 (600 per 6 h)'
    ],
    'newest first; the name as the id admin Players shows (aid_ is case-blind), a name starting with ~ too; a deleted account (redact_) left out'
  );
  assert.ok(!/ana demo|tilda/i.test(JSON.stringify(r)), 'no name in the reply');
  assert.strictEqual(r.rows[0][0], t0 + 2000, 'the time in ms');
  // The window: the last 3000 lines, as readEvents.
  for (let i = 0; i < 3000; i++) add(t0 + 3000 + i, 'limit reached: anon (6000 per 6 h)');
  const w = s.post({readAlerts: 1, token: T}).rows;
  assert.strictEqual(w.length, 3000);
  assert.strictEqual(w[2999][0], t0 + 3000, 'the oldest lines fall out of the window');
});

// Rule D7: a line that names an account or a device by its admin id is
// served only while that id is a current writer's (a live account, a device not signed in with answers): a deleted,
// merged-away or archived account's line is left out, as is a device's once it signed in or was deleted; the lines that
// name nobody stay. The tab keeps every line.
test('readAlerts (rule D7): a deleted, merged or archived account leaves no line; a device follows its answers', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000',
    id = n => require('vm').runInContext(`aid_(${JSON.stringify(n)})`, s.ctx);
  ['Ana', 'Ana B', 'Ben', 'Cat'].forEach((n, i) => s.post({name: n, pin: '1234', data: prog(1), summary: {}, answers: [ans('d7n' + i)]}));
  ['devkeep001', 'devsign001', 'devgone001'].forEach(d => s.post({anon: d, anonAnswers: [ans('d7' + d)]}));
  const line = {
    ana: `photos not of the unit shown: ${id('Ana')} (1 of 1 answers)`,
    anaB: `photos not of the unit shown: ${id('Ana B')} (1 of 1 answers)`,
    ben: `photos not of the unit shown: ${id('Ben')} (1 of 1 answers)`,
    keep: `photos not of the unit shown: ${id('~anon devkeep001')} (1 of 1 answers)`,
    sign: `photos not of the unit shown: ${id('~anon devsign001')} (1 of 1 answers)`,
    gone: `photos not of the unit shown: ${id('~anon devgone001')} (1 of 1 answers)`,
    outAna: `left out of the statistics: device ${id('~anon devx00001')} signed in as ${id('Ana')}, left out too`,
    outBen: `left out of the statistics: device ${id('~anon devx00002')} signed in as ${id('Ben')}, left out too`,
    sdAna: `limit reached: sd:${id('Ana')} (3 per 6 h)`,
    sdCat: `limit reached: sd:${id('Cat')} (3 per 6 h)`,
    nCat: 'limit reached: n:cat (3000 per 6 h)',
    nBen: 'limit reached: n:ben (3000 per 6 h)',
    anon: 'limit reached: anon (6000 per 6 h)',
    a: 'limit reached: a:devgone001 (600 per 6 h)',
    ev: 'limit reached: ev:dev0000021 (200 per 6 h)',
    other: 'a line in a format of the future'
  };
  const t0 = Date.now() - 60e3;
  require('vm').runInContext("sheet_('Alerts', ['Time', 'Event'])", s.ctx);
  Object.values(line).forEach((x, i) => s.sheets.Alerts.appendRow([new Date(t0 + i * 1000), x]));
  const seen = () => s.post({readAlerts: 1, token: T}).rows.map(r => r[1]);
  assert.strictEqual(seen().length, Object.keys(line).length, 'before: every line, each account and device current');
  // The device signs in, another is deleted (anonDelete), Ben is deleted keeping his answers, Ana B merged into Ana, Cat archived.
  s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, anon: 'devsign001'});
  assert.strictEqual(s.post({anonDelete: [id('~anon devgone001')], token: T}).answers, 1);
  s.post({userDelete: 'Ben', token: T});
  s.post({userMerge: {from: 'Ana B', into: 'Ana', data: prog(3)}, token: T});
  s.post({userArchive: {from: 'Cat', into: 'Cat-old'}, token: T});
  // Ana B's id line followed the merge: its id became Ana's (redact_ rewrites the ids as it does the names), so it reads as Ana's.
  const anaB = line.anaB.replace(id('Ana B'), id('Ana')),
    kept = ['ana', anaB, 'keep', 'outAna', 'sdAna', 'anon', 'a', 'ev', 'other'].map(k => line[k] || k).reverse();
  assert.deepStrictEqual(seen(), kept, 'only the live accounts, the device still not signed in, and the lines that name nobody');
  const tab = JSON.stringify(s.sheets.Alerts.rows);
  assert.ok(/n:~deleted [^ ]+ \(3000/.test(tab) && /n:cat-old \(3000/i.test(tab), 'redact_ rewrote the names in the tab');
  // The ids of the removed accounts were rewritten in the tab (never a name in an id slot): Ben's to his "~deleted" id, Cat's to
  // Cat-old's, Ana B's to Ana's; the devices' lines stay as they are.
  const delB = id('~deleted ' + id('Ben'));
  ['ben', 'outBen', 'sdCat', 'anaB'].forEach(k => assert.ok(!tab.includes(line[k]), `the tab no longer holds the old id of ${k}`));
  [`photos not of the unit shown: ${delB} (`, `signed in as ${delB},`, `limit reached: sd:${id('Cat-old')} (`].forEach(x =>
    assert.ok(tab.includes(x), `the tab holds ${x}`)
  );
  ['sign', 'gone'].forEach(k => assert.ok(tab.includes(line[k]), `the tab keeps ${k}`));
  // A new account takes a deleted, merged-away or archived name again: the old account's lines are not its lines.
  ['Ben', 'Ana B', 'Cat'].forEach((n, i) => s.post({name: n, pin: '1234', data: prog(1), summary: {}, answers: [ans('d7again' + i)]}));
  assert.deepStrictEqual(seen(), kept, 'a name taken again shows none of the old account lines');
});

test('new accounts are capped per 6 hours', () => {
  const s = loadCodeGs();
  for (let i = 0; i < 40; i++) assert.strictEqual(s.post({name: 'P' + i, pin: '1234', data: prog(1), summary: {}}).ok, true);
  assert.strictEqual(s.post({name: 'P40', pin: '1234', data: prog(1), summary: {}}).error, 'busy');
  assert.strictEqual(s.post({name: 'P1', pin: '1234', data: prog(2), summary: {}}).ok, true, 'existing accounts still sync');
});

test('anonymous answers also move to a brand-new account at its first sync', () => {
  const s = loadCodeGs();
  s.post({anon: 'newplayer1', anonAnswers: [ans('y1')]});
  assert.strictEqual(
    s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {}, answers: [ans('y1'), ans('y2')], anon: 'newplayer1'}).ok,
    true
  );
  assert.deepStrictEqual(
    s.sheets.Answers.rows.slice(1).map(r => r[0]),
    ['Ben', 'Ben']
  );
});

// Public leaderboard.
test('board: signed-in players by progress then level; opted-out players and their codes never shown', () => {
  const s = seed();
  s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {learned: 2, seen: 3, total: 39, pct: 41.6, board: 1}, answers: [ans('a3')]});
  s.post({name: 'Ana B', pin: '5678', data: prog(2), summary: {learned: 1, seen: 1, total: 39, pct: 12, board: 0}, answers: []});
  s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {pct: 41.6}, answers: [ans('c2')]});
  const b = s.get({board: '1'});
  assert.strictEqual(b.ok, true);
  assert.strictEqual(b.v, SV);
  assert.deepStrictEqual(b.rows.map(r => r[0]).sort(), ['Ana', 'Ben'], 'Ana B opted out');
  assert.ok(
    b.rows.every(r => r.length === 3 && r[1] === 42 && r[2] === null),
    'name, progress rounded, no level under 200 answers (v15): nothing else'
  );
  assert.ok(!JSON.stringify(b).match(/1234|1111|hash|reefid-sync/), 'no code, hash or progress data');
  // An app that sends no board value (older) keeps the saved choice: Ana B stays off.
  s.post({name: 'Ana B', pin: '5678', data: prog(2), summary: {learned: 1, seen: 1, total: 39}, answers: [ans('b2')]});
  // Cached 5 minutes, then the opt-out is seen.
  s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {pct: 41.6, board: 0}, answers: []});
  assert.strictEqual(s.get({board: '1'}).rows.length, 2, 'cached');
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  assert.deepStrictEqual(
    s.get({board: '1'}).rows.map(r => r[0]),
    ['Ana']
  );
});

// The corals' board on the one scale of every game genus (rule L6). The "By genus" columns are the script's own, the
// scale from data.json (Code.gs scale_: core.js gameOf, the slate then the bonus genera), each filled from the save
// summary's status for it, whatever genera the app sent; its grid widened first when it is too narrow (a tab of the
// slate's width, made by the older script), and board_ ranks every player over that header; a save from an app of before
// (the slate alone) fills the slate's columns and leaves the bonus ones blank, so the scale holds.
const DATA_TEXT = require('fs').readFileSync(require('path').join(__dirname, '..', 'data.json'), 'utf8'),
  dataFetch = url => (/\/main\/data\.json$/.test(url) ? {getResponseCode: () => 200, getContentText: () => DATA_TEXT} : null);
test('board: the corals rank over the "By genus" header, the bonus genera included, an older app\'s save after it too', () => {
  const C = require('../core.js'),
    s = loadCodeGs({fetch: dataFetch}),
    D = JSON.parse(DATA_TEXT),
    slate = C.slateOf(D),
    scale = C.gameOf(D),
    P = {Acropora: {ok: 30, ko: 0, h: '1111111111', pg: 0.9, mx: 1}, Isopora: {ok: 30, ko: 0, h: '1111111111', pg: 0.9, mx: 1}},
    // At today's rules version, so the board reads this copy as it is (no replay to adopt first, rule D8).
    data = {'reefid-sync-coral-progress': JSON.stringify(P), 'reefid-sync-coral-rv': JSON.stringify(C.RV)},
    genera = L => Object.fromEntries(L.map(n => [n, P[n] ? 'ok' : 'new']));
  assert.ok(scale.includes('Isopora') && !slate.includes('Isopora'));
  // A tab as the older script left it: the slate's columns, its grid no wider (writing past it fails, as in Sheets).
  s.post({
    name: 'Cy',
    pin: '2222',
    data: prog(1),
    summary: {learned: 0, seen: 1, total: slate.length, genera: genera(slate), pct: 1, board: 1}
  });
  const T = s.sheets['By genus'];
  T.rows.forEach((row, i) => (T.rows[i] = row.slice(0, 2 + slate.length)));
  T.maxCols = 2 + slate.length;
  const r = s.post({
    name: 'Ana',
    pin: '1234',
    data,
    summary: {learned: 1, seen: 1, total: slate.length, genera: genera(scale), pct: C.pctOf(P, scale), board: 1}
  });
  assert.ok(r.ok, 'the save of the wider summary');
  assert.strictEqual(s.sheets['By genus'].maxCols, 2 + scale.length, 'the grid widened');
  const head = () => s.sheets['By genus'].rows[0].slice(2).filter(Boolean);
  assert.deepStrictEqual(head(), scale, 'the header: the slate then the bonus genera');
  assert.strictEqual(s.get({board: '1'}).rows.find(r => r[0] === 'Ana')[1], C.pctOf(P, scale));
  assert.notStrictEqual(C.pctOf(P, scale), C.pctOf(P, slate), 'the two scales differ for this player');
  // An older app's save: the slate alone.
  s.post({
    name: 'Ben',
    pin: '1111',
    data: prog(3),
    summary: {learned: 0, seen: 1, total: slate.length, genera: genera(slate), pct: 1, board: 1}
  });
  assert.deepStrictEqual(head(), scale, 'still the whole scale');
  assert.deepStrictEqual(
    T.rows.find(x => x[0] === 'Ben').slice(2 + slate.length),
    scale.slice(slate.length).map(() => ''),
    "the older app's row: the bonus columns blank"
  );
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  assert.strictEqual(s.get({board: '1'}).rows.find(r => r[0] === 'Ana')[1], C.pctOf(P, scale));
});

// The client never chooses the "By genus" columns (Codex security review on #1474): a new account's save naming
// thousands of genera of its own widens the grid to the scale at most and stores none of them; with data.json
// unreadable, no column is written at all.
test('"By genus": unknown genera in a save are ignored, the grid never grows past the scale', () => {
  const C = require('../core.js'),
    D = JSON.parse(DATA_TEXT),
    scale = C.gameOf(D),
    s = loadCodeGs({fetch: dataFetch}),
    flood = Object.fromEntries(Array.from({length: 9000}, (_, i) => ['Fake' + i, 'ok']));
  flood.Acropora = 'ok';
  s.post({name: 'Cy', pin: '2222', data: prog(1), summary: {learned: 0, seen: 1, total: 40, genera: {Acropora: 'new'}}});
  const T = s.sheets['By genus'];
  T.maxCols = 2 + scale.length;
  const r = s.post({name: 'Eve', pin: '3333', data: prog(1), summary: {learned: 0, seen: 1, total: 40, genera: flood}});
  assert.ok(r.ok, r.error);
  assert.strictEqual(T.maxCols, 2 + scale.length, 'no column added');
  assert.deepStrictEqual(T.rows[0].slice(2), scale, 'the header: the scale, no key of the client');
  assert.ok(
    T.rows.every(x => x.length <= 2 + scale.length),
    'no row wider than the scale'
  );
  assert.ok(!/Fake/.test(JSON.stringify(T.rows)), 'no unknown genus stored');
  assert.strictEqual(T.rows.find(x => x[0] === 'Eve')[2 + scale.indexOf('Acropora')], 'Learned', 'a known genus filled');
  // data.json unreadable: the tab is not written (nor made), the save still goes through.
  const u = loadCodeGs();
  assert.ok(u.post({name: 'Eve', pin: '3333', data: prog(1), summary: {learned: 0, seen: 1, total: 40, genera: flood}}).ok);
  assert.ok(!u.sheets['By genus'] || !/Fake/.test(JSON.stringify(u.sheets['By genus'].rows)));
});

// One leaderboard per subject (no merged ranking): fixtures only.
test('board (v95): each subject its own board, by its % over the units its apps sent, then its level; the corals as before', () => {
  const s = seed();
  const fish = (P, coral = 3) => ({...prog(coral), 'reefid-sync-fish-progress': JSON.stringify(P)});
  const units = ['fish:family:Chaetodontidae', 'fish:family:Pomacanthidae', 'fish:family:Labridae', 'fish:family:Acanthuridae'];
  const lvl = th => ({ok: 220, ko: 30, th});
  // No units sent yet (an older app): fish players listed with no % (–), never the corals' Progress column.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: fish({'fish:family:Labridae': {ok: 3, ko: 1, pg: 0.4}}),
    summary: {pct: 41.6, board: 1},
    answers: []
  });
  assert.deepStrictEqual(s.get({board: '1', s: 'fish'}).rows, [['Ana', null, null]], 'no units kept yet');
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  // Ana: two families mastered, Elo from 250 answers. Ben: the same %, a higher level. Ana B: opted out (her coral choice
  // holds for every board). Cy: corals only, never on the fish board.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: fish({
      'fish:family:Chaetodontidae': {ok: 9, ko: 0, mx: 1},
      'fish:family:Pomacanthidae': {ok: 9, ko: 0, mx: 1},
      '~level': lvl(0.5)
    }),
    summary: {pct: 41.6, board: 1, boards: {fish: units, coral: ['Acropora'], nope: ['x']}},
    answers: []
  });
  s.post({
    name: 'Ben',
    pin: '1111',
    data: fish({'fish:family:Labridae': {ok: 9, ko: 0, mx: 1}, 'fish:family:Acanthuridae': {ok: 9, ko: 0, mx: 1}, '~level': lvl(1.5)}, 0),
    summary: {pct: 2, board: 1, boards: {fish: ['=SUM(A1)', ...units]}},
    answers: []
  });
  s.post({name: 'Ana B', pin: '5678', data: fish({'fish:family:Labridae': {ok: 9, ko: 0, mx: 1}}), summary: {board: 0}, answers: []});
  s.post({name: 'Cy', pin: '2222', data: prog(5), summary: {pct: 60, board: 1}, answers: [ans('cy1')]});
  assert.strictEqual(
    s.props.BOARD_UNITS_fish,
    JSON.stringify(units),
    'the units kept: a formula-like word dropped, no list for the corals or an unknown subject'
  );
  assert.ok(!('BOARD_UNITS_coral' in s.props) && !('BOARD_UNITS_nope' in s.props));
  const F = s.get({board: '1', s: 'fish'});
  assert.strictEqual(F.v, SV);
  assert.deepStrictEqual(
    F.rows,
    [
      ['Ben', 50, 1.5],
      ['Ana', 50, 0.5]
    ],
    'by the fish % (2 of 4 families learned), then the fish level; Ana B opted out, Cy has no fish progress'
  );
  // The corals' board is unchanged: no s, an unknown subject, or one without a board.
  const C = s.get({board: '1'}).rows;
  assert.deepStrictEqual(s.get({board: '1', s: 'nope'}).rows, C);
  assert.ok(
    C.some(r => r[0] === 'Cy') && C.find(r => r[0] === 'Ana')[2] === null,
    'the coral board reads the coral progress, not the fish level'
  );
  // Each board cached apart, 5 minutes; an admin's hide holds for every board and drops every board's cache at once.
  assert.ok(s.cache['board15:coral'] && s.cache['board15:fish']);
  s.post({name: 'Ana', pin: '1234', data: fish({}), summary: {board: 1}, answers: []});
  assert.deepStrictEqual(
    s.get({board: '1', s: 'fish'}).rows.map(r => r[0]),
    ['Ben', 'Ana'],
    'cached 5 minutes'
  );
  s.post({userBoard: 'Ben', hide: true, token: TOK});
  assert.ok(!s.cache['board15:coral'] && !s.cache['board15:fish'], 'every board cache dropped');
  s.post({name: 'Ana', pin: '1234', data: fish({'fish:family:Labridae': {ok: 1, ko: 0, pg: 0.1}}), summary: {board: 1}, answers: []});
  assert.deepStrictEqual(
    s.get({board: '1', s: 'fish'}).rows.map(r => r[0]),
    ['Ana'],
    'hidden from the fish board too'
  );
  // An archive leaves both boards at once (rosterChanged_ drops every board's cache).
  s.get({board: '1'});
  s.post({userArchive: {from: 'Ana', into: 'Ana-test'}, token: TOK});
  assert.ok(!s.cache['board15:fish'] && !s.cache['board15:coral'], 'every board cache dropped');
  assert.deepStrictEqual(s.get({board: '1', s: 'fish'}).rows, []);
});

test('board (v101): a subject with a global score ranks by core.js treeScore over the tree its apps sent', () => {
  const s = seed();
  const fish = P => ({...prog(3), 'reefid-sync-fish-progress': JSON.stringify(P)});
  // Two families (the common one weighs 3, the rare one 1), one genus unit under the common one.
  const tree = {
    f: [
      ['fish:family:Pomacentridae', 3, 1],
      ['fish:family:Gobiidae', 1, 3]
    ],
    s: [
      [3, 'fish:genus:Chromis', '', [], 1],
      [1, '', '', [], 3]
    ]
  };
  const lvl = th => ({ok: 220, ko: 30, th});
  s.post({
    name: 'Ana',
    pin: '1234',
    data: fish({'fish:family:Gobiidae': {ok: 9, ko: 0, mx: 1}, '~level': lvl(1)}),
    summary: {board: 1, boards: {fish: tree}},
    answers: []
  });
  s.post({
    name: 'Ben',
    pin: '1111',
    data: fish({'fish:family:Pomacentridae': {ok: 9, ko: 0, mx: 1}, 'fish:genus:Chromis': {ok: 9, ko: 0, mx: 1}, '~level': lvl(0.5)}),
    summary: {board: 1},
    answers: []
  });
  // The tree as the board reads it back (Code.gs boardUnits_; kept in chunks, tests/boardtree.test.js).
  const kept = () => JSON.stringify(s.ctx.boardUnits_({id: 'fish'}));
  assert.strictEqual(kept(), JSON.stringify(tree), 'the tree kept as sent');
  // Ana: the rare family only, √(0.25 × 1/4) = 25%. Ben: the common family and its genus, √(0.25 × 3/4 + 0.75 × 0.8 ×
  // 0.5 × 3/4) = √0.4125 = 64%.
  assert.deepStrictEqual(s.get({board: '1', s: 'fish'}).rows, [
    ['Ben', 64, 0.5],
    ['Ana', 25, 1]
  ]);
  // A tree that fails the checks keeps the one stored; a list from an older app never replaces a tree (the
  // board would go back to the families' mean while the apps show the global score).
  s.post({name: 'Ana', pin: '1234', data: fish({}), summary: {board: 1, boards: {fish: {f: [['=SUM(A1)', 1, 1]], s: []}}}, answers: []});
  s.post({
    name: 'Ana',
    pin: '1234',
    data: fish({}),
    summary: {board: 1, boards: {fish: {f: [['fish:family:Gobiidae', 1, 1]], s: [[1, 'g:X', '', ['n:1', 'n:2', 'n:3', 'n:4'], 1]]}}},
    answers: []
  });
  assert.strictEqual(kept(), JSON.stringify(tree), 'a formula-like unit or 4 common names: refused');
  s.post({
    name: 'Ana',
    pin: '1234',
    data: fish({}),
    summary: {board: 1, boards: {fish: ['fish:family:Pomacentridae', 'fish:family:Gobiidae']}},
    answers: []
  });
  assert.strictEqual(kept(), JSON.stringify(tree), 'an older app list: the tree kept');
  // Before any tree, a list is kept and read (an app from before the score).
  const t = seed();
  t.post({name: 'Cy', pin: '2222', data: fish({}), summary: {board: 1, boards: {fish: ['fish:family:Pomacentridae']}}, answers: []});
  assert.strictEqual(t.props.BOARD_UNITS_fish, JSON.stringify(['fish:family:Pomacentridae']));
});

test('board (v20): an admin hides a player from the leaderboard; their own syncs never bring them back', () => {
  const s = seed();
  s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {pct: 41.6, board: 1}, answers: [ans('a3')]});
  s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {pct: 30, board: 1}, answers: [ans('c2')]});
  const ben = () => s.get({board: '1'}).rows.some(r => r[0] === 'Ben');
  assert.ok(ben());
  assert.strictEqual(s.post({userBoard: 'Ben', hide: true}).error, 'token', 'admin only');
  assert.strictEqual(s.post({userBoard: 'Nobody', hide: true, token: TOK}).error, 'user');
  assert.deepStrictEqual(s.post({userBoard: 'ben', hide: true, token: TOK}), {ok: true, board: -1, v: SV});
  assert.ok(!ben(), 'hidden at once (cache cleared)');
  assert.ok(
    s.get({board: '1'}).rows.some(r => r[0] === 'Ana'),
    'the others stay'
  );
  // Ben's app keeps sending board: 1 (his own setting): he stays hidden.
  s.post({name: 'Ben', pin: '1111', data: prog(2), summary: {pct: 35, board: 1}, answers: [ans('c3')]});
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  assert.ok(!ben(), 'still hidden after his own sync');
  assert.strictEqual(s.post({users: 1, token: TOK}).users.find(u => u.name === 'Ben').board, -1, 'the admin list says so');
  assert.deepStrictEqual(s.post({userBoard: 'Ben', hide: false, token: TOK}), {ok: true, board: 1, v: SV});
  assert.ok(ben(), 'shown again');
});

// Beta groups (a subject opens to a group Pierre picks in the admin, not one site-wide switch): a group whose beta
// setting names the subject (Code.gs groupDo_; tests/playergroups.test.js has the rest of the model).
test("groups (v48): the admin adds and removes players of a beta subject's group; the replies carry each player's", () => {
  const s = seed();
  // Fish opens to all: the group mechanics, kept for a subject that opens to a group, on fish set
  // back to 'group' here.
  require('vm').runInContext("CORE_.SUBJECTS.find(S => S.id === 'fish').open = 'group'", s.ctx);
  const groups = (n, pin) => s.get({name: n, pin}).groups;
  assert.deepStrictEqual(groups('Ana', '1234'), [], 'in no group: [] (the app closes the beta subject)');
  const g = s.post({groupMake: {n: 'Fish beta', beta: 'fish'}, token: TOK}).group.id;
  assert.strictEqual(s.post({userGroup: 'Ana', group: g, on: true}).error, 'token', 'admin only');
  assert.strictEqual(s.post({userGroup: 'Ana', group: 'fish', on: true, token: TOK}).error, 'group', 'a group that exists only');
  assert.strictEqual(s.post({userGroup: 'Nobody', group: g, on: true, token: TOK}).error, 'user');
  assert.deepStrictEqual(s.post({userGroup: 'ana', group: g, on: true, token: TOK}), {
    ok: true,
    group: g,
    n: 1,
    members: 1,
    v: SV
  });
  assert.strictEqual(s.post({userGroup: 'Ana', group: g, on: true, token: TOK}).n, 0, 'once');
  assert.deepStrictEqual(groups('Ana', '1234'), ['fish'], 'the load reply');
  assert.deepStrictEqual(s.post({name: 'Ana', pin: '1234', data: prog(4), summary: {}, answers: []}).groups, ['fish'], 'the save reply');
  assert.deepStrictEqual(groups('Ben', '1111'), [], 'the others not');
  assert.strictEqual(s.get({name: 'Ana', pin: '9999'}).groups, undefined, 'never with a wrong code');
  // Everyone at once (a list): unknown names skipped, members counted once.
  const all = s.post({userGroup: ['Ana', 'Ana B', 'Ben', 'Nobody', 'ben'], group: g, on: true, token: TOK});
  assert.deepStrictEqual([all.n, all.members], [2, 3]);
  const list = s.post({users: 1, token: TOK}).users;
  assert.deepStrictEqual(
    Object.fromEntries(list.map(u => [u.name, u.groups])),
    {Ana: ['fish'], 'Ana B': ['fish'], Ben: ['fish']},
    'the admin list'
  );
  assert.deepStrictEqual([...s.sheets.Groups.rows[0]], ['Group', 'Name', 'Added', 'Code hash']);
  // Out again.
  assert.strictEqual(s.post({userGroup: 'Ben', group: g, on: false, token: TOK}).n, 1);
  assert.deepStrictEqual(groups('Ben', '1111'), []);
  // A merge carries the memberships; an archive and a delete remove them.
  assert.strictEqual(s.post({userArchive: {from: 'Ana', into: 'Ana-test'}, token: TOK}).ok, true);
  assert.ok(!s.sheets.Groups.rows.some(r => /^Ana(-test)?$/.test(r[1])), 'archived: in no group');
  const m = s.post({userMerge: {from: 'Ana B', into: 'Ben', data: prog(2)}, token: TOK});
  assert.strictEqual(m.ok, true);
  assert.deepStrictEqual(groups('Ben', '1111'), ['fish'], "the merged name's group joins the kept name's");
  assert.ok(!s.sheets.Groups.rows.some(r => r[1] === 'Ana B'), 'the merged name leaves the tab');
  assert.strictEqual(s.post({userDelete: 'Ben', token: TOK}).ok, true);
  assert.ok(!s.sheets.Groups.rows.some(r => r[1] === 'Ben'), 'deleted: out of the group');
  assert.strictEqual(s.post({userGroup: ['Ana-test'], group: g, on: true, token: TOK}).members, 0, 'an archive is never added');
});

// The groups follow SUBJECTS open: 'group' (core.js subjGroup), not the beta label: a subject that opens to all opens to
// everyone, its group's members kept (the group stays, its beta setting opens nothing until it is back to 'group').
test("groups (v53): a subject that opens to all opens nothing through a group, whatever its beta label; back to 'group', its members count again", () => {
  const s = seed();
  const open = v => require('vm').runInContext(`CORE_.SUBJECTS.find(S => S.id === 'fish').open = ${JSON.stringify(v)}`, s.ctx);
  open('group'); // a group first, then open to all as fish is
  const g = s.post({groupMake: {n: 'Fish beta', beta: 'fish'}, token: TOK}).group.id;
  assert.strictEqual(s.post({userGroup: 'Ana', group: g, on: true, token: TOK}).n, 1);
  open('all');
  // a beta label does not make a group: the sea slugs, in beta and open to all
  assert.ok(require('vm').runInContext("!!CORE_.SUBJECTS.find(S => S.id === 'seaslug').beta", s.ctx), 'a beta label');
  assert.strictEqual(require('vm').runInContext('groupIds_().length', s.ctx), 0, 'no subject opens to a group');
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).groups, [], 'no group for a subject open to all');
  assert.strictEqual(s.post({groupMake: {n: 'Sea slug beta', beta: 'seaslug'}, token: TOK}).error, 'beta', 'no beta setting for it');
  assert.ok(
    s.sheets.Groups.rows.some(r => r[1] === 'Ana'),
    'the rows stay in the tab'
  );
  open('group');
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).groups, ['fish'], 'back to the group: the same members');
});

test('archive (v58, was rename v20): the record moves to the archive name, out of the leaderboard; the old name starts over', () => {
  const s = seed();
  s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {pct: 41.6, board: 1}, answers: [ans('r1'), ans('r2')]});
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('rr1')]});
  const before = s.sheets.Answers.rows.filter(r => r[0] === 'Ana').length;
  assert.strictEqual(s.post({userArchive: {from: 'Ana', into: 'Ana-test'}}).error, 'token', 'admin only');
  assert.strictEqual(s.post({userArchive: {from: 'Ana', into: 'Ben'}, token: TOK}).error, 'exists');
  const r = s.post({userArchive: {from: 'ana', into: 'Ana-test'}, token: TOK});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.answers, before);
  assert.strictEqual(s.sheets.Answers.rows.filter(x => x[0] === 'Ana').length, 0, 'no answer left under the old name');
  assert.strictEqual(s.sheets.Reports.rows.filter(x => x[1] === 'Ana-test').length, 1, 'the report follows');
  // The renamed record keeps its progress (an archive, read in the admin: the code hash is tied to the name, so the app
  // does not open it); it is off the leaderboard.
  const old = s.post({userData: 'Ana-test', token: TOK});
  assert.deepStrictEqual(old.data, C.idCopy(prog(3), C.idKept), 'in the form the sheet keeps the corals in (step 6c)');
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  assert.ok(!s.get({board: '1'}).rows.some(x => x[0] === 'Ana-test'));
  // "Ana" is free: signing in again under it (after signing out on the device) starts an empty account.
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).found, false);
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: {}, summary: {board: 1}, answers: []}).ok, true);
  const L = s.post({users: 1, token: TOK});
  assert.ok(!L.users.some(u => u.name === 'Ana-test'), 'an archive is not a player');
  assert.deepStrictEqual(
    L.archived.map(a => [a.name, a.answers, a.reports]),
    [['Ana-test', before, 1]]
  );
});

test('archive (v58): names merged into the archived player follow it to the archive', () => {
  const s = seed();
  s.post({name: 'Alias', pin: '4321', data: prog(1), summary: {}, answers: [ans('al1')]});
  const al = s.post({userData: 'Alias', token: TOK}),
    an = s.post({userData: 'Ana', token: TOK});
  assert.strictEqual(s.post({userMerge: {from: 'Alias', into: 'Ana', data: {...an.data}, at: an.rev}, token: TOK}).ok, true, al.ok);
  assert.strictEqual(s.post({userArchive: {from: 'Ana', into: 'Ana-test'}, token: TOK}).ok, true);
  s.post({name: 'Ana', pin: '1234', data: {}, summary: {}, answers: []}); // Ana starts over
  // A device still signed in as Alias: told it is gone, into the archive, and its answers land there.
  assert.strictEqual(s.get({name: 'Alias', pin: '4321'}).into, 'Ana-test');
  s.post({name: 'Alias', pin: '4321', data: prog(1), summary: {}, answers: [ans('al2')]});
  assert.ok(!s.sheets.Answers.rows.some(r => r[0] === 'Ana' && r[7] === 'al2'), 'never into the new Ana');
  assert.ok(
    s.sheets.Answers.rows.some(r => r[0] === 'Ana-test' && r[7] === 'al2'),
    'into the archive'
  );
});

test('board: a player saved before v14 ranks by learned / total until their next sync', () => {
  const s = seed();
  const ra = s.sheets.RAs;
  assert.ok(ra, 'RAs tab');
  // Simulate an old row: no Progress, no Board.
  const rows = ra.rows;
  const r = rows.find(x => x[0] === 'Ana');
  r[8] = '';
  r[9] = '';
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  const ana = s.get({board: '1'}).rows.find(x => x[0] === 'Ana');
  assert.strictEqual(ana[1], Math.round((100 * 1) / 39), 'learned 1 of 39');
});

test("board (v63): the level is the app's own (saved ~level th), from 200 answers of that record; equal progress ranks by level", () => {
  const s = seed();
  // One player level shown everywhere. The answers below would give the sheet's own chain
  // (stats_ R, from -1) other values: the board ignores it and reads the level the app saved.
  const many = (p, n) => Array.from({length: n}, (_, i) => ans(p + i, {ok: i % 4 ? 1 : 0}));
  const lv = (n, L) => ({'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: n, ko: 0}, '~level': L})});
  s.post({name: 'Ana', pin: '1234', data: lv(3, {ok: 150, ko: 52, th: 0.734}), summary: {pct: 50}, answers: many('x', 200)});
  s.post({name: 'Ben', pin: '1111', data: lv(3, {ok: 100, ko: 20, th: 2}), summary: {pct: 50}, answers: many('y', 120)});
  s.post({name: 'Cy', pin: '2222', data: lv(3, {ok: 400, ko: 100, th: 1.2}), summary: {pct: 50}, answers: []});
  s.post({name: 'Di', pin: '3333', data: prog(3), summary: {pct: 50}, answers: many('z', 220)});
  const b = s.get({board: '1'}).rows,
    row = n => b.find(r => r[0] === n);
  assert.strictEqual(
    row('Ana')[2],
    0.734,
    'Ana: her saved level as it is (eloScore rounds the Elo, 1147 on every device; Codex review #639)'
  );
  assert.strictEqual(row('Ben')[2], null, 'Ben: 120 answers in his level record, no level yet (a high th is not enough)');
  assert.strictEqual(row('Cy')[2], 1.2, 'Cy: no answer rows on the sheet, the level still comes from his saved progress');
  assert.strictEqual(row('Di')[2], null, 'Di: no ~level saved, no level (never the sheet chain)');
  const ras = s.post({readStats: 1, token: TOK}).ras;
  assert.ok(
    Object.values(ras).some(x => x[1] >= 200 && x[0] !== 0.734),
    'the sheet chain R still exists inside stats_, with other values'
  );
  assert.deepStrictEqual(
    b.map(r => r[0]),
    ['Cy', 'Ana', 'Ben', 'Di', 'Ana B'],
    "equal progress: by level, a level above none; the seed's Ana B (answers, 0%) last"
  );
});

test('board (v63): a player with answers stays listed at 0% before the level shows (Codex review #639)', () => {
  const s = seed();
  const one = {'reefid-sync-coral-progress': JSON.stringify({Acropora: {ok: 0, ko: 1, pg: 0}, '~level': {ok: 0, ko: 1, th: -0.3}})};
  s.post({name: 'Eve', pin: '4444', data: one, summary: {pct: 0}, answers: [ans('e1', {ok: 0})]});
  s.post({name: 'Fay', pin: '5555', data: {'reefid-sync-coral-progress': '{}'}, summary: {pct: 0}, answers: []});
  const b = s.get({board: '1'}).rows;
  assert.deepStrictEqual(
    b.find(r => r[0] === 'Eve'),
    ['Eve', 0, null],
    'one wrong answer: listed, 0%, no level yet'
  );
  assert.ok(!b.some(r => r[0] === 'Fay'), 'no answer at all: not listed');
});

test('achs: how many signed-in players hold each achievement; counts only', () => {
  const s = loadCodeGs();
  const data = A => ({...prog(1), 'reefid-sync-ach': JSON.stringify(A)});
  s.post({name: 'Ana', pin: '1234', data: data({met10: 1, run10: 2, _best: 12}), summary: {}, answers: []});
  s.post({name: 'Ben', pin: '1111', data: data({met10: 3}), summary: {}, answers: []});
  s.post({name: 'Cy', pin: '2222', data: prog(1), summary: {}, answers: []});
  const a = s.get({achs: '1'});
  assert.strictEqual(a.v, SV);
  assert.strictEqual(a.n, 2, 'players with a record');
  assert.deepStrictEqual(a.counts, {met10: 2, run10: 1}, 'no _ fields');
  assert.ok(!JSON.stringify(a).match(/Ana|Ben/), 'no names');
});

test('board (v16): the % is computed from the saved progress with the app formula, the same as core.js pctOf', () => {
  const {pctOf, gameOf} = require('../core.js');
  // The "By genus" columns are the script's scale from data.json (Code.gs scale_), whatever genera the app sends.
  const s = loadCodeGs({fetch: dataFetch}),
    scale = gameOf(JSON.parse(DATA_TEXT));
  const genera = {Acropora: 'mid', Porites: 'ok', Favites: 'new', Galaxea: 'mid'};
  const P = {
    Acropora: {ok: 8, ko: 2, pg: 0.5},
    Porites: {ok: 20, ko: 1, pg: 0.7, mx: 1},
    Galaxea: {ok: 12, ko: 1, pg: 0.82, ex: {k: 2, v: ['wide'], at: 30}},
    Millepora: {ok: 3, ko: 0, pg: 0.7},
    '~level': {ok: 40, ko: 4, th: 1}
  };
  // The app sent 5%: the sheet's own computation wins.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {'reefid-sync-coral-progress': JSON.stringify(P)},
    summary: {pct: 5, genera},
    answers: [ans('p1')]
  });
  const want = pctOf(P, scale);
  assert.ok(want > 5);
  assert.strictEqual(s.get({board: '1'}).rows.find(r => r[0] === 'Ana')[1], want);
  // Progress saved before s.pg (BKT's L, or only recent results; learned or not) is recomputed the same way (pgOf).
  const Q = {
    Acropora: {ok: 5, ko: 1, h: '1101111', L: 0.9},
    Porites: {ok: 9, ko: 0, h: '111111111', L: 0.99, mx: 1},
    Galaxea: {ok: 2, ko: 0, h: '11'}
  };
  s.post({name: 'Ben', pin: '1111', data: {'reefid-sync-coral-progress': JSON.stringify(Q)}, summary: {genera}, answers: [ans('q1')]});
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  assert.strictEqual(s.get({board: '1'}).rows.find(r => r[0] === 'Ben')[1], pctOf(Q, scale));
});

// model.js's opening hold (INTRO, holdNext, holdStep, holdSync) run in Node on a stub store: the app's own code.
// v: the script version sync.js sheetV says (none: no sheetV, as a page without sync.js: the opening hold reads the logged e,
// model.js holdRead); src: another model.js (a mutant's, tests "REE-376 hold:").
function modelHold(saved = {}, {v, src = require('fs').readFileSync(require('path').join(__dirname, '..', 'model.js'), 'utf8')} = {}) {
  const intro = /const INTRO = \{[\s\S]*?\n\};\n/.exec(src)[0],
    hold = block(src, 'const HOLDK = ', '// Comeback after a break (Pierre');
  // The corals' keys (app.js sKey / sDev for the current subject), and what core.js gives the page (holdE, HOLD_SHEET).
  const ctx = {
    store: {get: (k, d) => (k in saved ? saved[k] : d), set: (k, v) => (saved[k] = v)},
    sKey: n => 'reefid-sync-coral-' + n,
    sDev: n => 'reefid-' + n,
    holdE: require('../core.js').holdE,
    HOLD_SHEET: require('../core.js').HOLD_SHEET,
    HOLD_STATE_SHEET: require('../core.js').HOLD_STATE_SHEET,
    modeFlags: require('../core.js').modeFlags,
    ...(v === undefined ? {} : {sheetV: () => v})
  };
  require('vm').createContext(ctx);
  require('vm').runInContext(intro + hold + '\nthis.step = holdStep; this.sync = holdSync; this.now = () => HOLDS;', ctx);
  return ctx;
}

test('v23 hold: the sheet replays the opening hold of model.js over the answers in time order, gentle restart left out', () => {
  const s = loadCodeGs(),
    m = modelHold();
  // A run of misses, a recovery, warm answers (|w, never counted), an older row without expected success, an answer
  // logged later than its neighbours, all sent out of order in two batches.
  const R = [1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 1];
  const L = R.map((ok, i) => {
    const warm = i >= 12 && i < 16;
    return ans('h' + i, {
      t: new Date(Date.UTC(2026, 10, 1, 8, 0, i === 7 ? 40 : i)).toISOString(),
      ok,
      a: ok ? 'Acropora' : 'Porites',
      m: warm ? 'quiz|w' + (i % 2 ? '|k2' : '') : i % 5 === 4 ? 'quiz|k2' : 'quiz',
      ...(i === 3 ? {} : {e: Math.round((0.55 + ((i * 37) % 41) / 100) * 100) / 100})
    });
  });
  const byTime = L.slice().sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  byTime.forEach(a => !/\|w/.test(a.m) && m.step(a.e, a.ok));
  const want = m.now();
  assert.ok(want >= 1.5, 'the sequence ends on a hold, so the test means something: ' + want);
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(15)});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(0, 15)});
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).hold, want);
  // Cached until the player's next answers; their next answer changes it.
  assert.ok('hold~coral:ana' in s.cache);
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [ans('h99', {t: '2026-11-01T09:00:00Z', ok: 0, a: 'Porites', e: 0.9})]
  });
  m.step(0.9, 0);
  assert.strictEqual(s.get({name: 'ana', pin: '1234'}).hold, m.now());
  // Another player's answers never count: a player without answers has no hold.
  s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {}, answers: []});
  assert.strictEqual(s.get({name: 'Ben', pin: '1111'}).hold, 0);
  // Only the answers since the last progress reset count (reefid-sync-coral-reset: the app's reset starts the hold over).
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {...prog(0), 'reefid-sync-coral-reset': JSON.stringify('2026-11-01T08:00:20Z')},
    summary: {},
    answers: []
  });
  const m2 = modelHold();
  byTime.filter(a => a.t > '2026-11-01T08:00:20Z' && !/\|w/.test(a.m)).forEach(a => m2.step(a.e, a.ok));
  m2.step(0.9, 0);
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).hold, m2.now());
});

test("v23 hold: the sheet's sum plus the unconfirmed answers is the hold on every device (model.js holdSync)", () => {
  const all = [0.8, 0.9, 0.7, 0.85, 0.6, 0.9].map((e, i) => ({
      id: 'u' + i,
      t: `2026-11-01T08:00:0${i}Z`,
      e,
      ok: i % 3 === 2 ? 1 : 0,
      m: 'quiz'
    })),
    one = modelHold();
  all.forEach(a => one.step(a.e, a.ok));
  // The sheet has the first four; the last two wait in the device's log: the result is the sum over all six.
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: all.slice(0, 4).map(a => ans(a.id, a))});
  const h = s.get({name: 'Ana', pin: '1234'}).hold,
    saved = {'reefid-hold': 0},
    dev = modelHold(saved);
  dev.sync(h, all.slice(4));
  assert.strictEqual(dev.now(), one.now());
  assert.strictEqual(saved['reefid-hold'], one.now(), 'saved on the device');
  // A device held by answers paid back on another device follows the sheet (the same answers everywhere); a warm
  // answer, or one from before the reset, in the log is not added; an older sheet (no hold) changes nothing.
  const hi = modelHold({'reefid-hold': 9});
  hi.sync(0, []);
  assert.strictEqual(hi.now(), 0);
  const w = modelHold({'reefid-sync-coral-reset': '2026-11-01T08:00:04Z'});
  w.sync(1, [
    {t: '2026-11-01T08:00:03Z', e: 0.9, ok: 0, m: 'quiz'},
    {t: '2026-11-01T08:00:05Z', e: 0.9, ok: 0, m: 'quiz|w|k2'},
    {t: '2026-11-01T08:00:06Z', e: 0.9, ok: 0, m: 'quiz'}
  ]);
  assert.strictEqual(w.now(), 1.8);
  // A comeback answer after a break (|c, since the comeback replaced the gentle restart) counts, with its own e, on the
  // device and on the sheet (hold_ leaves out |w only).
  const c = modelHold();
  c.sync(0, [{t: '2026-11-01T08:00:07Z', e: 0.62, ok: 0, m: 'quiz|c|k2'}]);
  assert.strictEqual(c.now(), 0.52);
  const sc = loadCodeGs();
  sc.post({name: 'Cy', pin: '1234', data: prog(1), summary: {}, answers: [ans('c1', {e: 0.62, ok: 0, m: 'quiz|c|k2'})]});
  assert.strictEqual(sc.get({name: 'Cy', pin: '1234'}).hold, 0.52);
  const old = modelHold({'reefid-hold': 0.5});
  old.sync(undefined, all);
  assert.strictEqual(old.now(), 0.5);
  // A send whose reply was lost: its answers are on the sheet and still in the log; the reply's ids keep them from
  // counting twice.
  const lost = loadCodeGs();
  lost.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: all.map(a => ans(a.id, a))});
  const r = lost.get({name: 'Ana', pin: '1234'}),
    again = modelHold({'reefid-hold': 0});
  assert.ok(r.holdIds.includes('u5'));
  again.sync(r.hold, all, r.holdIds);
  assert.strictEqual(again.now(), one.now());
});

test("v23 hold: a send of answers older than another device's gets the hold in time order back (Codex review #370)", () => {
  const s = loadCodeGs(),
    at = i => `2026-11-01T08:00:${String(i).padStart(2, '0')}Z`;
  // Device A: 8 right answers; device B, offline before them: 3 misses, sent afterwards.
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [...Array(8)].map((_, i) => ans('a' + i, {t: at(10 + i), e: 0.8, ok: 1}))
  });
  const r = s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [0, 1, 2].map(i => ans('b' + i, {t: at(1 + i), e: 0.8, ok: 0, a: 'Montipora'}))
  });
  assert.strictEqual(r.hold, 0, 'three misses, then eight right answers: paid back');
  const dev = modelHold({'reefid-hold': 2.1});
  dev.sync(r.hold, [], r.holdIds);
  assert.strictEqual(dev.now(), 0);
});

// REE-376 (Pierre, 2026-12-02 07:28, «2 oui», the decision of REE-374): the opening hold reads each answer's full prediction,
// the logged e with its format offset (core.js holdE), on the device (model.js holdRead, in holdStep and holdSync) and in the
// sheet (Code.gs hold_), the app from the script of HOLD_SHEET on (rule D4). The sheet's own cases (holdE, the cache, the
// mutants of hold_) are in tests/holdfull.test.js, the gate's in tests/gates.test.js.
const RH = require('./holdlog.js'),
  RH_N = require('../core.js').HOLD_SHEET,
  RH_SORT = (a, b) => (a.t < b.t ? -1 : 1);
// The log in time order through the device's live step (quiz.js: holdStep(entry, good)), the sum the device holds after.
const rhLive = (dev, L = RH.LOG) => (
  L.filter(RH.counted)
    .sort(RH_SORT)
    .forEach(a => dev.step(a, a.ok)),
  dev.now()
);
const rhSheet = (L = RH.LOG) => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(40)});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(0, 40)});
  return s;
};

test('REE-376 hold: the device and the sheet compute the same hold on the same log', () => {
  const dev = modelHold({}, {v: RH_N}),
    got = rhLive(dev);
  assert.strictEqual(got, RH.FULL, 'the device, step by step: the full prediction');
  const r = rhSheet().get({name: 'Ana', pin: '1234'});
  assert.strictEqual(r.hold, RH.FULL, 'the sheet');
  assert.strictEqual(r.hold, got, 'the device and the sheet agree');
  assert.notStrictEqual(r.hold, RH.PLAIN, 'and it is not the sum of the logged e alone');
});

test("REE-376 hold: the device's sum of the sheet's hold and its queued answers is the sheet's hold (holdSync, the reply's own v)", () => {
  // The sheet has the first 60; the device queues the last 45 (15 of them also on the sheet, its reply lost, the ids say so).
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: RH.LOG.slice(0, 60)});
  const r = s.get({name: 'Ana', pin: '1234'}),
    // The reply's v is the script's VERSION until the queue gives this change its number: the sum is read as from a script
    // that has HOLD_SHEET, as the reply of that script will say. The stored version is stale: the reply's v decides.
    dev = modelHold({}, {v: RH_N - 5});
  dev.sync(r.hold, RH.LOG.slice(45), r.holdIds, RH_N);
  assert.strictEqual(dev.now(), RH.FULL);
  assert.strictEqual(dev.now(), rhSheet().get({name: 'Ana', pin: '1234'}).hold);
  // The whole log queued, none on the sheet yet: the device alone gives the sheet's hold.
  const alone = modelHold({}, {v: RH_N});
  alone.sync(0, RH.LOG, [], RH_N);
  assert.strictEqual(alone.now(), RH.FULL);
});

test('REE-376 hold (rule D4): below HOLD_SHEET the device reads the logged e, as the script before sums it; from it, the full prediction', () => {
  for (const [v, want] of [
    [RH_N - 1, RH.PLAIN],
    [RH_N, RH.FULL],
    [RH_N + 3, RH.FULL]
  ]) {
    assert.strictEqual(rhLive(modelHold({}, {v})), want, `live steps at v${v}`);
    const w = modelHold({}, {v});
    w.sync(0, RH.LOG, [], v);
    assert.strictEqual(w.now(), want, `holdSync at v${v}`);
  }
  // A sync without the reply's version reads the one last seen; a page with no sheetV at all (no sync.js), the logged e.
  const seen = modelHold({}, {v: RH_N});
  seen.sync(0, RH.LOG, []);
  assert.strictEqual(seen.now(), RH.FULL);
  const bare = modelHold();
  bare.sync(0, RH.LOG, []);
  assert.strictEqual(bare.now(), RH.PLAIN);
  // holdStep and holdSync still take a number (an expectation read already: tools, tests).
  const d = modelHold({}, {v: RH_N - 1});
  d.step(0.9, 0);
  assert.strictEqual(d.now(), 0.8);
  // The reply's v wins over the stored one, both ways.
  const up = modelHold({}, {v: RH_N - 1}),
    down = modelHold({}, {v: RH_N});
  up.sync(0, [RH.LOG[1]], [], RH_N);
  down.sync(0, [RH.LOG[1]], [], RH_N - 1);
  assert.notStrictEqual(up.now(), down.now());
});

test("REE-376 hold: sync.js holdAdopt hands holdSync the reply's own version; quiz.js hands holdStep the whole entry", () => {
  const probe = text => {
    const code = block(text, 'const holdOf = ', "// The corals' replay (SUBJECTS replay)", {file: 'sync.js'}),
      got = [],
      S = {id: 'coral', replay: true},
      ctx = {
        SUBJ: S,
        store: {get: () => ''},
        sKey: n => n,
        subjEntries: l => l,
        inSubject: (id, f) => f(),
        holdSync: (...a) => got.push(a)
      };
    require('vm').createContext(ctx);
    require('vm').runInContext(code + '\nthis.adopt = holdAdopt;', ctx);
    ctx.adopt(S, {hold: 2.5, holdIds: ['x'], v: 249}, [{id: 'q'}]);
    ctx.adopt(S, {holds: {coral: {h: 1.5, ids: []}}, v: 247}, []);
    return JSON.stringify(got);
  };
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'sync.js'), 'utf8');
  assert.strictEqual(
    probe(src),
    JSON.stringify([
      [2.5, [{id: 'q'}], ['x'], 249],
      [1.5, [], [], 247]
    ])
  );
  // Its mutants: the reply's version dropped, or another one given.
  for (const [what, to] of [
    ["the reply's version dropped", 'x.ids)'],
    ['no version', 'x.ids, undefined)']
  ])
    assert.notStrictEqual(probe(RH.once(src, 'x.ids, j && j.v)', to, what)), probe(src), `mutant not caught: ${what}`);
  const quiz = block(
    require('fs').readFileSync(require('path').join(__dirname, '..', 'quiz.js'), 'utf8'),
    'function recordAnswer({',
    '\n}\n',
    {
      file: 'quiz.js'
    }
  );
  assert.ok(
    quiz.includes('holdStep(ans, good);'),
    'quiz.js recordAnswer: the hold reads the whole entry (e, mode, choices, scoring record)'
  );
  assert.ok(!quiz.includes('holdStep(ans.e'), 'not the logged e alone');
});

test('REE-376 hold: mutants of the device hold (model.js) are caught', () => {
  const MODEL = require('fs').readFileSync(require('path').join(__dirname, '..', 'model.js'), 'utf8'),
    run = src => {
      const out = [];
      for (const v of [RH_N - 1, RH_N]) {
        out.push(rhLive(modelHold({}, {v, src})));
        const w = modelHold({}, {v: RH_N - 5, src});
        w.sync(0, RH.LOG, [], v);
        out.push(w.now());
      }
      return out;
    },
    want = run(MODEL);
  assert.deepStrictEqual(want, [RH.PLAIN, RH.PLAIN, RH.FULL, RH.FULL]);
  const HF = ') >= N;',
    HS = "const e = a && typeof a === 'object' ? holdRead(a) : a;",
    HR = 'holdE(Number(a.e), a.m, a.ch, a.sc, holdFull(v, HOLD_STATE_SHEET))';
  [
    ['the gate one version late', HF, ') >= N + 1;'],
    ['the gate always on', HF, ') >= 0;'],
    ['the gate always off', HF, ') >= Infinity;'],
    ['the gate above its version', HF, ') > N;'],
    ["the stored version always, never the reply's", 'Number(v === undefined ?', 'Number(true ?'],
    ["holdSync without the reply's version", 'holdNext(t, holdRead(a, v), a.ok)', 'holdNext(t, holdRead(a), a.ok)'],
    ['holdSync reads the logged e', 'holdNext(t, holdRead(a, v), a.ok)', 'holdNext(t, a.e, a.ok)'],
    ['holdStep reads the logged e of an entry', HS, "const e = a && typeof a === 'object' ? a.e : a;"],
    ['holdStep reads an entry as no expectation', HS, 'const e = a;'],
    ['holdRead without the offset', HR, 'Number(a.e)'],
    ['holdRead without the mode', HR, 'holdE(Number(a.e), undefined, a.ch, a.sc, holdFull(v, HOLD_STATE_SHEET))'],
    ['holdRead without the choices', HR, 'holdE(Number(a.e), a.m, undefined, a.sc, holdFull(v, HOLD_STATE_SHEET))'],
    ['holdRead without the scoring record', HR, 'holdE(Number(a.e), a.m, a.ch, undefined, holdFull(v, HOLD_STATE_SHEET))']
  ].forEach(([what, from, to]) => {
    const src = RH.once(MODEL, from, to, what);
    let got;
    try {
      got = run(src);
    } catch (e) {
      return; // does not run: caught
    }
    assert.notDeepStrictEqual(got, want, `mutant not caught: ${what}`);
  });
});

// REE-472: the log with the 2- and 3-plausible questions scored by the player state with a format part of its own (their
// record's b): from HOLD_STATE_SHEET the device and the sheet read those as their logged e alone, and agree; before it,
// the device reads them with the offset, as the script before sums (its scoreRec drops b).
test('REE-472 hold (rule D4): an answer the state scored with its own format part counts its e once, on the device and the sheet', () => {
  const LB = RH.LOG.map(a => (a.sc && /\|k[23]/.test(a.m) ? {...a, sc: {...a.sc, b: 1}} : a)),
    N = require('../core.js').HOLD_STATE_SHEET,
    want = RH.sumOf(LB, a => (a.sc && a.sc.b ? a.e : RH.fullOf(a)));
  assert.ok(want < RH.FULL - 1, `${want} against ${RH.FULL}`);
  assert.strictEqual(rhLive(modelHold({}, {v: N}), LB), want, 'the device, step by step');
  assert.strictEqual(rhSheet(LB).get({name: 'Ana', pin: '1234'}).hold, want, 'the sheet');
  const q = modelHold({}, {v: N - 5});
  q.sync(0, LB, [], N);
  assert.strictEqual(q.now(), want, "the queued answers, by the reply's own v");
  assert.strictEqual(rhLive(modelHold({}, {v: N - 1}), LB), RH.FULL, 'below the gate: with the offset, as before');
});

test('v23 hold: answers moved to the name (sign-in) count at once', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: []});
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).hold, 0);
  s.post({anon: 'abc123xyz0', anonAnswers: [1, 2, 3].map(i => ans('m' + i, {t: `2026-11-01T08:00:0${i}Z`, ok: 0, a: 'Porites', e: 0.8}))});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], anon: 'abc123xyz0'});
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).hold, 2.1);
});

// One-engine step 5, the sheet's half (docs/reviews/2026-11-19-one-engine-audit.md §3): one hold path for every subject
// the sheet replays, each over its own answers since its own reset, as model.js holds it per subject; the replay
// subject's hold and holdIds unchanged for the apps that read only them.
test("one hold path: every replayed subject's hold, over its own answers since its own reset, is model.js's", () => {
  const C = require('../core.js'),
    R = C.replaySubject(),
    others = C.replayedSubjects(),
    at = i => `2026-11-01T08:${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}Z`;
  assert.ok(others.length >= 2, 'the fish and the sea slugs are replayed: ' + others);
  const unit = {fish: 'f:Damselfishes', seaslug: 'g:Chromodoris'};
  // Each subject its own run of answers, interleaved in time, with a gentle-restart answer (|w) and a surprise card's
  // (wink) that never count; the expected success differs per subject so a mix-up shows.
  const subjs = [R].concat(others),
    L = [];
  subjs.forEach((sid, k) => {
    for (let i = 0; i < 14; i++) {
      const u = unit[sid] || 'Acropora',
        m = i === 5 ? 'quiz|w' : i === 9 ? 'wink' : 'quiz';
      L.push(
        ans(`${sid.slice(0, 2)}${i}`, {
          s: sid === R ? undefined : sid,
          ...(sid === 'fish' ? {rk: 'family'} : {}),
          t: at(i * subjs.length + k),
          g: u,
          a: (i + k) % 3 ? 'other' : u,
          ok: (i + k) % 3 ? 0 : 1,
          m,
          e: Math.round((0.6 + 0.1 * k + (i % 4) / 20) * 100) / 100
        })
      );
    }
  });
  const want = (sid, since = '') => {
    const m = modelHold();
    L.filter(a => (a.s || R) === sid && a.t > since && !/\|w/.test(a.m) && a.m !== 'wink')
      .sort((a, b) => (a.t < b.t ? -1 : 1))
      .forEach(a => m.step(a.e, a.ok));
    return m.now();
  };
  const s = loadCodeGs(),
    P = Date.parse(at(0)),
    get = () => s.get({name: 'Ana', pin: '1234', light: '1', pt: String(P)});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(20)});
  const r = s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(0, 20), light: 1, pt: P});
  const g = get();
  // A request without light (an app from before the lighter saves) gets the replay subject's hold alone, as before.
  const old = s.get({name: 'Ana', pin: '1234', pt: String(P)});
  assert.ok(!('holds' in old));
  assert.strictEqual(old.hold, want(R));
  assert.strictEqual(old.holdIds.length, L.filter(a => (a.s || R) === R && a.m === 'quiz').length);
  for (const x of [r, g]) {
    assert.deepStrictEqual(Object.keys(x.holds).sort(), subjs.slice().sort());
    for (const sid of subjs) assert.strictEqual(x.holds[sid].h, want(sid), sid);
    assert.ok(
      subjs.every(sid => want(sid) > 0) && new Set(subjs.map(sid => want(sid))).size === subjs.length,
      'the holds differ: ' + subjs.map(sid => want(sid))
    );
    // The replay subject's, as before, in hold and holdIds too.
    assert.strictEqual(x.hold, x.holds[R].h);
    assert.deepStrictEqual(x.holdIds, x.holds[R].ids);
  }
  // Each subject's ids are its own answers' only, never a wink's.
  for (const sid of subjs)
    assert.deepStrictEqual(
      g.holds[sid].ids.slice().sort(),
      L.filter(a => (a.s || R) === sid && a.m !== 'wink' && !/\|w/.test(a.m))
        .map(a => a.id)
        .sort(),
      sid
    );
  // A subject's reset starts its hold over and no other's.
  const F = others[0],
    cut = at(20),
    d = {...prog(1), [C.subjKey(F, 'reset')]: JSON.stringify(cut)};
  s.post({name: 'Ana', pin: '1234', data: d, summary: {}, answers: []});
  const g2 = get();
  assert.strictEqual(g2.holds[F].h, want(F, cut));
  assert.notStrictEqual(want(F, cut), want(F));
  for (const sid of subjs.filter(x => x !== F)) assert.strictEqual(g2.holds[sid].h, want(sid), sid);
  // One cache key per subject, the same form for each.
  const keys = Object.keys(s.cache)
    .filter(k => /^hold/.test(k))
    .sort();
  assert.deepStrictEqual(keys, subjs.map(sid => `hold~${sid}:ana`).sort());
  // Answers moved to the name (a sign-in: relabel_, the tab's row count unchanged) drop every subject's cached hold.
  const B = [1, 2, 3].map(i => ({id: 'm' + i, s: F, t: at(90 + i), ok: 0, e: 0.8, m: 'quiz'}));
  s.post({anon: 'abc123xyz0', anonAnswers: B.map(a => ans(a.id, {...a, g: unit[F], a: 'other', rk: 'family'}))});
  get();
  s.post({name: 'Ana', pin: '1234', data: d, summary: {}, answers: [], anon: 'abc123xyz0'});
  L.push(...B);
  assert.ok(want(F, cut) > g2.holds[F].h, 'the moved misses add to the hold');
  assert.strictEqual(get().holds[F].h, want(F, cut));
});

test('v23 Answers: Seconds and Enlarged at the end, sanitised; the columns before them never move', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000';
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [
      ans('t1', {rt: 7.34, zm: 1, e: 0.8, ch: 'Acropora Porites'}),
      ans('t2', {rt: 9999, zm: 0}),
      ans('t3', {rt: -3, zm: 'x'}),
      ans('t4', {rt: '12', zm: true}),
      ans('t5')
    ]
  });
  const A = s.sheets.Answers;
  assert.deepStrictEqual([...A.rows[0].slice(11, 14)], ['Choices', 'Seconds', 'Enlarged']);
  assert.deepStrictEqual(
    A.rows.slice(1).map(r => [r[7], r[8], r[11], r[12], r[13]]),
    [
      ['t1', 0.8, 'coral:genus:Acropora coral:genus:Porites', 7.3, 1],
      ['t2', '', '', 600, 0],
      ['t3', '', '', 0, ''],
      ['t4', '', '', '', 1],
      ['t5', '', '', '', '']
    ]
  );
  // readAnswers: the anonymous flag stays at index 11, seconds and enlarged follow (null when not logged).
  assert.deepStrictEqual(
    s.post({readAnswers: 1, token: T}).rows.map(x => x.slice(10, 14)),
    [
      ['coral:genus:Acropora coral:genus:Porites', 0, 7.3, 1], // (as the tab keeps it: the corals' scheme, step 6c; the admin reads both forms)
      ['', 0, 600, 0],
      ['', 0, 0, null],
      ['', 0, null, 1],
      ['', 0, null, null]
    ]
  );
  // An older tab without them gets the two headers; its old rows read as not logged.
  const s2 = loadCodeGs();
  s2.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('o1')]});
  s2.sheets.Answers.rows.forEach(x => (x.length = 12));
  s2.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('o2', {rt: 3, zm: 0})]});
  assert.deepStrictEqual([...s2.sheets.Answers.rows[0].slice(12, 14)], ['Seconds', 'Enlarged']);
  assert.deepStrictEqual(
    s2.post({readAnswers: 1, token: T}).rows.map(x => x.slice(12, 14)),
    [
      [null, null],
      [3, 0]
    ]
  );
  // The players list and the photo stats read as before.
  assert.strictEqual(s.post({users: 1, token: T}).users[0].answers, 5);
  assert.strictEqual(s.get({stats: '1'}).ok, true);
});

test('v44 Answers: the UTC offset at the end, sanitised; readAnswers carries it at index 14', () => {
  // The time of day at home, for players outside the sheet's time zone (minutes east of UTC).
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000';
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [ans('z1', {tz: 480}), ans('z2', {tz: -300}), ans('z3', {tz: 900}), ans('z4', {tz: '480'}), ans('z5', {tz: 330.5}), ans('z6')]
  });
  const A = s.sheets.Answers;
  assert.deepStrictEqual([...A.rows[0].slice(13, 15)], ['Enlarged', 'UTC offset']);
  assert.deepStrictEqual(
    A.rows.slice(1).map(r => r[14]),
    [480, -300, '', '', '', '']
  );
  assert.deepStrictEqual(
    s.post({readAnswers: 1, token: T}).rows.map(x => x[14]),
    [480, -300, null, null, null, null]
  );
});

test("v59 Answers: a typed answer's raw text and its spelling step at the end, sanitised, logged only", () => {
  // A close typo of the right name is retyped once (quiz.js typeBind); the raw text of typed answers is kept, so
  // near-misses can be studied.
  const s = loadCodeGs();
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [
      ans('y1', {ty: 'Pectinea', tr: 1}),
      ans('y2', {ty: '  pactinia ', tr: 0}),
      ans('y3', {ty: '=HYPERLINK("x")'}),
      ans('y4', {ty: 'a'.repeat(60) + '\u0007', tr: 'yes'}),
      ans('y5', {ty: 42}),
      ans('y6')
    ]
  });
  const A = s.sheets.Answers;
  assert.deepStrictEqual([...A.rows[0].slice(15, 17)], ['Typed', 'Retyped right']);
  assert.deepStrictEqual(
    A.rows.slice(1).map(r => [r[15], r[16]]),
    [
      ['Pectinea', 1],
      ['pactinia', 0],
      ['=HYPERLINK("x")', ''], // stored as text behind the quote prefix (safe_), never a formula
      ['a'.repeat(40), ''],
      ['', ''],
      ['', '']
    ]
  );
});

test('v44 one-shot tz: the rows logged before get +480 in their empty UTC offset cells, once, never over a value', () => {
  // Every answer logged before the UTC offset column came from players on Philippine time.
  const CODE = require('fs').readFileSync(require('path').join(__dirname, '..', 'tools', 'sync', 'Code.gs'), 'utf8');
  const s = loadCodeGs({
    fetch: url => (url.includes('raw.githubusercontent.com') ? {getResponseCode: () => 200, getContentText: () => CODE} : null)
  });
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('o1'), ans('o2'), ans('o3')]});
  const A = s.sheets.Answers;
  A.rows.forEach(x => (x.length = 14)); // a tab from before the column: no header, no cells
  A.rows[2][14] = -300; // a value already there stays
  A.rows.splice(3, 0, []); // an empty row between answers stays empty
  // The function itself: fills the empty cells of answer rows only, and a second call finds nothing to fill.
  assert.strictEqual(require('vm').runInContext('ONCE_.tz()', s.ctx), 'UTC offset +480 in 2 empty cells of 4 rows');
  assert.strictEqual(A.rows[0][14], 'UTC offset');
  assert.deepStrictEqual(
    A.rows.slice(1).map(r => r[14]),
    [480, -300, '', 480]
  );
  assert.strictEqual(require('vm').runInContext('ONCE_.tz()', s.ctx), 'UTC offset +480 in 0 empty cells of 4 rows');
  // Run by the new script itself once (autoUpdate, up to date), logged in the Deploy log; never again.
  A.rows[1][14] = '';
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.strictEqual(A.rows[1][14], 480);
  assert.ok(s.props.ONCE_tz, 'marked done');
  const log = () =>
    s.sheets['Deploy log'].rows
      .slice(1)
      .map(r => String(r[1]))
      .filter(l => l.startsWith('one-shot tz'));
  assert.deepStrictEqual(log(), [`one-shot tz (v${SV}): UTC offset +480 in 1 empty cells of 4 rows`]);
  A.rows[1][14] = '';
  s.ctx.autoUpdate();
  assert.strictEqual(A.rows[1][14], '', 'once only');
  assert.strictEqual(log().length, 1);
  assert.deepStrictEqual(
    s.post({readAnswers: 1, token: 'ghp_write000000000000000000'}).rows.map(x => x[14]),
    [null, -300, 480]
  );
});
test('v24: the flood caps count only answers the sheet does not have yet (Codex review #372)', () => {
  const s = loadCodeGs(),
    batch = k => [...Array(100)].map((_, i) => ans('r' + k + 'x' + i)),
    send = L => s.post({anon: 'abcd1234ef', anonAnswers: L});
  for (let k = 0; k < 6; k++) assert.strictEqual(send(batch(k)).log, true);
  // The same 600 again (the app's one-time catch-up): accepted, nothing logged, nothing counted.
  for (let k = 0; k < 6; k++) assert.strictEqual(send(batch(k)).log, true);
  // ...so a new answer is still over the 600 of this window only because of the first 600, not the resend.
  assert.strictEqual(send([ans('brandnew')]).error, 'busy');
  const t = loadCodeGs(),
    sendT = L => t.post({anon: 'abcd1234ef', anonAnswers: L});
  for (let k = 0; k < 5; k++) sendT(batch(k));
  for (let k = 0; k < 5; k++) sendT(batch(k)); // 500 resent: no quota used
  assert.strictEqual(sendT([ans('brandnew')]).log, true, '501st distinct answer still fits');
});

test('v25: a request without av (an app before 2026-11-03) is logged as old, once an hour per sender', () => {
  const s = loadCodeGs(),
    old = () => (s.sheets.Events ? s.sheets.Events.rows.filter(r => r[2] === 'old') : []);
  s.get({stats: '1'});
  s.get({stats: '1'});
  s.get({stats: '1', av: '180'});
  s.post({anon: 'abcd1234ef', anonAnswers: [ans('o1')]});
  s.post({anon: 'abcd1234ef', anonAnswers: [ans('o2')], av: '180'});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: []});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], av: '180'});
  // A load with a made-up name, or a wrong code, logs nothing; a global cap holds the rest.
  for (let i = 0; i < 20; i++) s.get({name: 'Nobody' + i, pin: '1234'});
  s.get({name: 'Ana', pin: '9999'});
  const m = old().map(r => String(r[3]));
  assert.strictEqual(m.length, 3, m.join(' | '));
  assert.ok(m.some(x => /photo stats/.test(x)) && m.some(x => /~anon abcd1234ef/.test(x)) && m.some(x => /save \(Ana\)/.test(x)));
});

// An exception thrown out of doGet / doPost would make Apps Script answer with its HTML error page, which has no CORS
// header, so the browser would report "Failed to fetch" / "Load failed" although the script had answered: every reply
// is the script's own JSON.
test('v50: a script lock held by another request is answered as JSON (lock), never thrown', () => {
  const s = loadCodeGs();
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], av: '300'}).rev, 1);
  s.lock.busy = true;
  const r = s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [ans('l1')], av: '300', at: 1});
  assert.deepStrictEqual([r.ok, r.error, r.log, r.v], [false, 'lock', undefined, SV]);
  assert.strictEqual(s.post({dev: 'dev0000001', events: [{id: 'e1', t: '2026-11-05T00:00:00Z', k: 'err', msg: 'x'}]}).error, 'lock');
  assert.strictEqual(s.post({anon: 'abcd1234ef', anonAnswers: [ans('l2')], av: '300'}).error, 'lock');
  assert.strictEqual(s.post({reports: [{id: 'r1', why: 'other', note: 'n'}], rname: 'Ana', rpin: '1234'}).error, 'lock');
  s.lock.busy = false;
  // Nothing was written: the save sent again goes through, its answer logged once.
  const again = s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [ans('l1')], av: '300', at: 1});
  assert.deepStrictEqual([again.ok, again.log, again.rev], [true, true, 2]);
  assert.strictEqual(s.sheets.Answers.rows.filter(x => x[7] === 'l1').length, 1);
});

test('v50: an exception (a Sheets service failure, a broken request) is answered as JSON (server), with a short message', () => {
  const s = loadCodeGs();
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], av: '300'});
  const ss = s.ctx.SpreadsheetApp.getActiveSpreadsheet;
  s.ctx.SpreadsheetApp.getActiveSpreadsheet = () => {
    throw new Error('Service Spreadsheets timed out while accessing document with id 1R-L_JqKz9eFF8jvnmPy2g12Zrpn__uWm1Y32kkMfQUE.');
  };
  for (const r of [
    s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [ans('s1')], av: '300', at: 1}),
    s.get({name: 'Ana', pin: '1234', av: '300'})
  ]) {
    assert.deepStrictEqual([r.ok, r.error, r.v], [false, 'server', SV]);
    assert.match(r.msg, /^Service Spreadsheets timed out/);
    assert.ok(!/1R-L_JqKz9eFF8jvnmPy2g12Zrpn__uWm1Y32kkMfQUE/.test(r.msg), 'no long id in the reply: ' + r.msg);
  }
  s.ctx.SpreadsheetApp.getActiveSpreadsheet = ss;
  assert.strictEqual(s.ctx.doPost({postData: {contents: '{"name": "Ana", '}}).error, 'server');
});

// A device that stays on an old app version is logged with its device: the photo stats request carries the app version (av), the anonymous device id (dev) and the minutes the page has been open (up).
test('v50: a device on a replaced app version is logged as old with its device id and version, once in 6 hours', () => {
  const s = loadCodeGs(),
    H = 36e5,
    top = (b, ago) => (s.props.BUILD_TOP = JSON.stringify({b, t: Date.now() - ago})),
    old = () => (s.sheets.Events ? s.sheets.Events.rows.filter(r => r[2] === 'old') : []),
    stats = (av, dev, up) => s.get({stats: '1', av, dev, up: String(up)});
  stats('300-aaaa', 'devnew0001', 0);
  assert.strictEqual(JSON.parse(s.props.BUILD_TOP).b, 300, 'the newest build reported is kept');
  stats('320-bbbb', 'devnew0001', 0);
  assert.strictEqual(JSON.parse(s.props.BUILD_TOP).b, 320);
  stats('300-aaaa', 'devold0001', 45); // replaced a moment ago: the worker is updating it
  assert.strictEqual(old().length, 0);
  top(320, 2 * H);
  stats('300-aaaa', 'devold0002', 3); // just opened on a version replaced 2 h ago: its worker takes over now
  stats('320-bbbb', 'devnew0001', 300); // the newest version, open for hours: fine
  stats('admin', 'devold0004', 300); // the admin page (no build number)
  stats('300-aaaa', 'devold0005', 300); // a page open 5 h on a version replaced 2 h ago: it did not pick up the new one
  assert.strictEqual(old().length, 1, 'only the page left open on the replaced version is logged');
  stats('300-aaaa', 'devold0005', 310); // the same device again: not within 6 hours
  top(320, 25 * H);
  stats('290-cccc', 'devold0003', 0); // replaced a day ago: a device that keeps starting an old version
  s.get({stats: '1', av: '290-cccc', up: '0'}); // no device id: nothing to match, nothing logged
  stats('99999-dddd', 'devbad0001', 0); // a made-up build far ahead of the newest is not taken as the newest
  assert.strictEqual(JSON.parse(s.props.BUILD_TOP).b, 320);
  const L = old();
  assert.deepStrictEqual(
    L.map(r => [r[1], r[7]]),
    [
      ['devold0005', '300-aaaa'],
      ['devold0003', '290-cccc']
    ]
  );
  assert.match(String(L[0][3]), /^app behind: build 300, newest 320 for 2 h, page open 300 min$/);
});

// A hold computed from an older read of the Answers tab must not be kept in the cache past answers logged since (two
// saves of one account at once: the first reads the tab, the second logs and drops the cache, the first must not write
// its older hold back). The cached hold says
// how many rows the tab had when it was read, and is used only while the tab still has as many.
test('v50: a cached hold read before answers logged since is not reused', () => {
  const s = loadCodeGs(),
    miss = id => ans(id, {a: 'Montipora', ok: 0, e: 0.9});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [miss('h1')], av: '300'});
  const h1 = s.get({name: 'Ana', pin: '1234', av: '300'}).hold;
  // Two more misses reach the tab while the cache keeps the hold of one (as the interleaving above leaves it).
  const A = s.sheets.Answers;
  ['h2', 'h3'].forEach(id =>
    A.appendRow(['Ana', new Date('2026-11-01T00:00:01Z'), 'Acropora', 'Montipora', 0, 'quiz', 'p', id, 0.9, '', '', '', '', '', ''])
  );
  const h3 = s.get({name: 'Ana', pin: '1234', av: '300'}).hold;
  assert.ok(h3 > h1, `the hold of 3 misses (${h3}) is above the hold of 1 (${h1})`);
});

test('v25: the old-app log is capped for everyone (Codex review #373)', () => {
  const s = loadCodeGs();
  for (let i = 0; i < 400; i++) s.post({anon: 'id' + String(i).padStart(8, '0'), anonAnswers: [ans('c' + i)]});
  assert.ok(s.sheets.Events.rows.filter(r => r[2] === 'old').length <= 300);
});

// Full replay by the sheet (progress recalculated from the whole answer log, automatically): the
// script embeds core.js (tools/sync_core.py) and replays a player's rows when their app applied an older rules version.
const C = require('../core.js'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  {execFileSync} = require('child_process');
const DJSON = fs.readFileSync(path.join(__dirname, '..', 'data.json'), 'utf8'),
  CJSON0 = fs.readFileSync(path.join(__dirname, '..', 'curation.json'), 'utf8'),
  GEN = (d => {
    const out = {};
    [d.gen, d.x.gen].forEach(G => Object.keys(G).forEach(n => out[n] || (out[n] = {look: G[n].look || [], fam: String(G[n].fam || '')})));
    return out;
  })(JSON.parse(DJSON));
// The player state the sheet's replay takes under the corals' rules in force (RVS 19; tests/stm.stub.js sheetState): the
// served model in the bare ids these tests write, data.json's photo records.
const CST = () => require('./stm.stub.js').sheetState('coral', [JSON.parse(DJSON)]);
// data.json from GitHub, served here (counted), and curation.json, whose look-alike pairs the coral replay lays over it
// (Code.gs subjRpl_); anything else is the default stub.
const withData = (n = {c: 0}) => ({
  n,
  fetch: url =>
    /\/main\/data\.json$/.test(url)
      ? (n.c++, {getResponseCode: () => 200, getContentText: () => DJSON})
      : /\/main\/curation\.json$/.test(url)
        ? {getResponseCode: () => 200, getContentText: () => CJSON0}
        : null
});
const qa = (id, i, x = {}) =>
  ans(id, {
    t: new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString(),
    g: 'Acropora',
    a: i % 4 === 3 ? 'Montipora' : 'Acropora',
    ok: i % 4 === 3 ? 0 : 1,
    ph: 'acropora-wide-' + (i % 5),
    ch: 'Acropora Montipora Porites Pocillopora',
    e: 0.8,
    th: 1,
    ...x
  });

test("v28: core.js embedded in Code.gs is the app's core.js, and keeps its names to itself", () => {
  execFileSync('python3', [path.join(__dirname, '..', 'tools', 'sync_core.py'), '--check']);
  const s = loadCodeGs();
  assert.strictEqual(vm.runInContext('CORE_.RV', s.ctx), C.RV);
  assert.strictEqual(vm.runInContext('typeof replayProgress', s.ctx), 'undefined', "no core.js name among the script's globals");
  assert.strictEqual(vm.runInContext('TRUST === CORE_.TRUST', s.ctx), false, 'Code.gs keeps its own constants');
  assert.strictEqual(vm.runInContext('typeof CORE_.replayProgress', s.ctx), 'function');
  // The script says its version in every reply; the app reads it as at least the gate floor (core.js SHEET_FLOOR), never
  // above this one (tests/gates.test.js).
  assert.ok(vm.runInContext('VERSION', s.ctx) >= C.SHEET_FLOOR);
  assert.strictEqual(vm.runInContext('CORE_.SHEET_FLOOR', s.ctx), C.SHEET_FLOOR);
});

// Each answer carries what the app scored it with (core.js scoreRec), kept in the Answers
// column Scoring (found by its name), served by readAnswers at index 22 (core.js LOG_SC, its column W) and replayed from it: the sheet's replay is the
// app's own scoring of those rows, whatever pooled stats the sheet holds.
test('v61 Answers: the scoring record kept, checked and replayed', () => {
  const f = withData(),
    s = loadCodeGs({fetch: f.fetch}),
    T = 'ghp_write000000000000000000',
    sc = i => ({
      d: 0.5 + i / 10,
      f: i % 2 ? -0.4 : 0,
      c: i === 3 ? 0.21 : 0,
      l: i % 3 ? 1 : 0,
      ...(i === 5 ? {r: 0.6, h: 'acropora-macro-9'} : {})
    }),
    L = Array.from({length: 8}, (_, i) => qa('k' + i, i, {sc: sc(i)}));
  // A broken record (no d, a field out of range) is kept as far as it is sound, or not at all.
  L.push(qa('k8', 8, {sc: {f: -1}}), qa('k9', 9, {sc: {d: 1, r: 7, h: 'bad name'}}), qa('k10', 10));
  const r = s.post({name: 'Ana', pin: '1234', data: prog(9), summary: {}, answers: L, rv: 0});
  const A = s.sheets.Answers,
    col = A.rows[0].indexOf('Scoring');
  assert.deepStrictEqual(
    [col, A.rows[0].length],
    [22, 29],
    'Scoring in column W (core.js LOG_SC), Rejected tries (v100), Device (Q312), Photo answered (Q371), Content version, Context and Offered after it'
  );
  assert.strictEqual(col, C.LOG_SC);
  assert.deepStrictEqual(
    A.rows.slice(1).map(x => x[col]),
    [...L.slice(0, 8).map(a => JSON.stringify(C.scoreRec(a.sc))), '', '{"d":1}', '']
  );
  const rows = s.post({readAnswers: 1, token: T}).rows;
  assert.deepStrictEqual(
    rows.map(x => x[22]),
    [...L.slice(0, 8).map(a => C.scoreRec(a.sc)), null, {d: 1}, null]
  );
  // The replay: the app's own engine over the same rows, their records included (logRow index 22).
  const st = s.get({stats: '1'}),
    want = C.replayProgress(
      L.map(a => C.logRow(a, 'ana')),
      {gen: GEN, mem: st.mem, conf: st.conf, gd: st.gd, state: CST()}
    ).ana.P;
  assert.deepStrictEqual(r.replay.rec, want);
  // Scored from the records, not from the stats: other stats give the same record.
  assert.deepStrictEqual(
    C.replayProgress(
      L.slice(0, 8).map(a => C.logRow(a, 'ana')),
      {gen: GEN, mem: [0, -2, -3, -4]}
    ).ana.P.Acropora,
    C.replayProgress(
      L.slice(0, 8).map(a => C.logRow(a, 'ana')),
      {gen: GEN}
    ).ana.P.Acropora
  );
  assert.deepStrictEqual(want.Acropora.ps['acropora-macro-9'], [1, 0], 'the hint revealed after the answer: shown, not recognised');
});

test('v28: a player whose app applied an older rules version gets the replay of their log, stored once', () => {
  const f = withData(),
    s = loadCodeGs({fetch: f.fetch}),
    L = Array.from({length: 12}, (_, i) => qa('r' + i, i)),
    data = prog(9);
  s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: L.slice(0, 8)}); // an app that sends no rv: no replay
  assert.ok(!s.sheets.Replayed, 'nothing replayed for an app that cannot adopt it');
  const r = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: L.slice(8), rv: 0});
  assert.ok(r.ok && r.replay, JSON.stringify(r).slice(0, 200));
  const st = s.get({stats: '1'}),
    want = C.replayProgress(
      L.map(a => C.logRow(a, 'ana')),
      {gen: GEN, mem: st.mem, conf: st.conf, gd: st.gd, state: CST()}
    ).ana.P;
  assert.deepStrictEqual(r.replay.rec, want, 'the same engine over the same rows');
  assert.deepStrictEqual([r.replay.rv, r.replay.n, r.replay.ids.length], [C.RV, 12, 12]);
  assert.ok(
    r.replay.rec.Acropora.ds > 0 &&
      Array.isArray(r.replay.rec.Acropora.dp) &&
      typeof r.replay.rec.Acropora.th === 'number' &&
      r.replay.rec['~level'].ok === 9
  );
  // The Replayed tab: Name, Rules, Rows, Since, Updated, Record.
  const T = s.sheets.Replayed;
  assert.deepStrictEqual([...T.rows[0]], ['Name', 'Rules', 'Rows', 'Since', 'Updated', 'Record']);
  assert.deepStrictEqual(
    Array.from(T.rows.slice(1), x => [x[0], x[1], x[2], x[3]]),
    [['Ana', C.RV, 12, 0]]
  );
  // (the tab keeps the record in the form the sheet keeps the corals' units in, the scheme's: step 6c)
  assert.deepStrictEqual(JSON.parse(T.rows[1][5]), C.idReplay({rec: want}, id => C.idUp(id, 'coral')).rec);
  // The player's own copy is never rewritten by the replay.
  const g = s.get({name: 'Ana', pin: '1234', rv: '0'});
  assert.deepStrictEqual(g.data, data);
  assert.deepStrictEqual(g.replay.rec, want);
  // Stored: a second request reuses it (a marker put in the tab comes back), data.json read once for the replay's genera
  // (cached); the replay, under the script lock, fetches no photo pool (stats_ there reads the cached pools
  // only), and the public stats above, which hold no lock, read it once for the corals' photo pool (cached); and once for
  // the photo records the player state reads under the rules in force (statePm_, cached 6 hours).
  T.rows[1][5] = '{"mark":1}';
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234', rv: '0'}).replay.rec, {mark: 1});
  assert.strictEqual(f.n.c, 3);
  // An app that applied this version gets nothing.
  assert.ok(!s.get({name: 'Ana', pin: '1234', rv: String(C.RV)}).replay);
  assert.ok(!s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [], rv: C.RV}).replay);
  // A newer rules version than the stored one: replayed again.
  T.rows[1][1] = C.RV - 1;
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234', rv: '0'}).replay.rec, want);
  assert.strictEqual(T.rows[1][1], C.RV);
  // New rows since: replayed again over them, still one row in the tab.
  const r2 = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [qa('r12', 12), qa('r13', 13)], rv: 0});
  assert.strictEqual(r2.replay.n, 14);
  assert.strictEqual(r2.replay.rec.Acropora.ok + r2.replay.rec.Acropora.ko, 14);
  assert.deepStrictEqual(
    Array.from(T.rows.slice(1), x => [x[0], x[2]]),
    [['Ana', 14]]
  );
  // Still the player's own copy, as saved.
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data, data);
  const raw = JSON.parse(s.sheets['Progress data'].rows[1].slice(2).join(''));
  assert.ok(raw._acct, 'with its generation (v58)');
  delete raw._acct;
  assert.deepStrictEqual(
    raw,
    C.idCopy(data, C.idKept),
    'stored in the form the sheet keeps the corals in (step 6c), served to an app that names none as it was'
  );
});

// The player list carries each player's full replay as the admin computed it
// from the answer log and their saved copy (rp: [progress %, learned, the saved copy's %]), so Players makes no call per
// player; the replay record is the Replayed tab's, reused while the player's rows are the same.
test("v42: the player list carries each player's replayed progress, learned and saved %, from the Replayed tab", () => {
  const f = withData(),
    s = loadCodeGs({fetch: f.fetch}),
    L = Array.from({length: 12}, (_, i) => qa('r' + i, i)),
    data = prog(9);
  s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: L});
  s.post({name: 'Ben', pin: '1111', data: prog(1), summary: {}, answers: []});
  const r = s.post({users: 1, token: TOK}),
    st = s.get({stats: '1'}),
    D = JSON.parse(DJSON),
    list = C.slateOf(D),
    // The two % over the one scale of every game genus, the bonus genera included (rule L6: Code.gs scale_, as
    // the app's header); Learned over the slate.
    scale = C.gameOf(D),
    P = JSON.parse(data['reefid-sync-coral-progress']),
    rec = C.replayProgress(
      L.map(a => C.logRow(a, 'ana')),
      {gen: GEN, mem: st.mem, conf: st.conf, gd: st.gd, state: CST()}
    ).ana.P,
    G = C.replayedOf({P: rec}, P);
  assert.ok(scale.length > list.length && list.every(n => scale.includes(n)), 'the scale holds the slate and more');
  const ana = r.users.find(u => u.name === 'Ana');
  assert.deepStrictEqual(ana.rp, [C.pctOf(G, scale), C.learnedOf(G, list), C.pctOf(P, scale)]);
  assert.ok(ana.rp[0] > 0);
  assert.deepStrictEqual(r.users.find(u => u.name === 'Ben').rp, [C.pctOf(P1(), scale), C.learnedOf(P1(), list), C.pctOf(P1(), scale)]);
  // Stored in the Replayed tab, one row a player, and reused: a marker put in Ana's record comes back in her %.
  const T = s.sheets.Replayed;
  assert.deepStrictEqual(
    Array.from(T.rows.slice(1), x => [x[0], x[1], x[2]]),
    [
      ['Ana', C.RV, 12],
      ['Ben', C.RV, 0]
    ]
  );
  // (a record in the form the sheet keeps the corals in: the scheme's, step 6c)
  T.rows[1][5] = JSON.stringify(Object.fromEntries(scale.map(g => [C.idUp(g, 'coral'), {pg: 1, ok: 30, ko: 0, h: '1111111111', u: 1}])));
  assert.strictEqual(s.post({users: 1, token: TOK}).users.find(u => u.name === 'Ana').rp[0], 95);
  // A new answer: replayed again, still one row for her.
  s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [qa('r12', 12)]});
  const again = s.post({users: 1, token: TOK}).users.find(u => u.name === 'Ana');
  assert.strictEqual(T.rows[1][2], 13);
  assert.strictEqual(T.rows.length, 3);
  assert.ok(Array.isArray(again.rp));
  // Four times in all: once for the replay's units under the content editor's pairs (subjRpl_), once for the player
  // state's photo records (statePm_), once for the slate (dataJson_), once for the photo pool of the list (pools_), each
  // then cached.
  assert.strictEqual(f.n.c, 4, 'data.json read once for each, then cached');
  // Without data.json: no rp (the admin reads the saved copies itself).
  const s2 = loadCodeGs();
  s2.post({name: 'Ana', pin: '1234', data, summary: {}, answers: L});
  assert.ok(!('rp' in s2.post({users: 1, token: TOK}).users[0]));
});
const P1 = () => JSON.parse(prog(1)['reefid-sync-coral-progress']);

test('v28: the replay counts only the answers after a progress reset, and none without data.json', () => {
  const s = loadCodeGs(withData()),
    L = Array.from({length: 6}, (_, i) => qa('s' + i, i)),
    data = {...prog(2), 'reefid-sync-coral-reset': JSON.stringify(new Date(Date.UTC(2026, 10, 3, 6, 0, 3, 500)).toISOString())};
  const r = s.post({name: 'Ben', pin: '1234', data, summary: {}, answers: L, rv: 0});
  assert.strictEqual(r.replay.n, 2);
  assert.strictEqual(s.sheets.Replayed.rows[1][3], Date.UTC(2026, 10, 3, 6, 0, 3, 500));
  const t = loadCodeGs({fetch: url => (/data\.json/.test(url) ? {getResponseCode: () => 404, getContentText: () => ''} : null)});
  const r2 = t.post({name: 'Ben', pin: '1234', data, summary: {}, answers: L, rv: 0});
  assert.ok(r2.ok && !r2.replay, 'data.json unreadable: no replay, the save goes through');
});

test('v28: a device that never signed in gets its replay with its anonymous answers', () => {
  const s = loadCodeGs(withData()),
    L = Array.from({length: 5}, (_, i) => qa('n' + i, i));
  const r = s.post({anon: 'abcd1234ef', anonAnswers: L, rv: 0});
  assert.ok(r.log && r.replay && r.replay.n === 5 && r.replay.rec.Acropora.ok === 4, JSON.stringify(r).slice(0, 200));
  assert.strictEqual(s.sheets.Replayed.rows[1][0], '~anon abcd1234ef');
  assert.ok(!s.post({anon: 'abcd1234ef', anonAnswers: [qa('n9', 9)]}).replay, 'no rv: none');
});

test('v28: the replay ids cover every row from the oldest answer the device still queues (pt; Codex review #399)', () => {
  const s = loadCodeGs(withData()),
    L = Array.from({length: 601}, (_, i) => qa('p' + i, i)),
    data = prog(1);
  s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: L});
  // An app that sends no pt: the last HOLD.IDS rows, as before.
  const old = s.get({name: 'Ana', pin: '1234', rv: '0'}).replay.ids;
  assert.deepStrictEqual([old.length, old[0], old[499]], [500, 'p101', 'p600']);
  // The device's queue starts at the first answer: every row from there (601), on a load and on a save.
  assert.strictEqual(s.get({name: 'Ana', pin: '1234', rv: '0', pt: String(Date.parse(L[0].t))}).replay.ids.length, 601);
  const r = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: L.slice(0, 50), rv: 0, pt: Date.parse(L[0].t)});
  assert.strictEqual(r.replay.ids.length, 601);
  // A queue that starts later: from there on, never fewer than the last HOLD.IDS.
  assert.strictEqual(s.get({name: 'Ana', pin: '1234', rv: '0', pt: String(Date.parse(L[590].t))}).replay.ids.length, 500);
  // Anonymous answers too.
  const a = s.post({anon: 'abcd1234ef', anonAnswers: [qa('q1', 1), qa('q2', 2)], rv: 0, pt: Date.parse(qa('q1', 1).t)});
  assert.deepStrictEqual(a.replay.ids, ['q1', 'q2']);
});

test('v28: the hold ids cover every row from the oldest answer the device still queues, as the replay ids (pt; Codex review #399)', () => {
  // 601 answers sent and logged, the reply lost: all still queued on the device.
  const s = loadCodeGs(),
    L = Array.from({length: 601}, (_, i) => qa('h' + i, i)),
    pt = Date.parse(L[0].t),
    one = modelHold();
  L.forEach(a => one.step(a.e, a.ok));
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L});
  // An app that sends no pt: the last HOLD.IDS rows (and the cache keeps them).
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).holdIds.length, 500);
  // A load or a save from the device whose queue starts at the first answer: every row from there, past the cache.
  const r = s.get({name: 'Ana', pin: '1234', pt: String(pt)});
  assert.deepStrictEqual([r.holdIds.length, r.holdIds[0]], [601, 'h0']);
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: L.slice(0, 10), pt}).holdIds.length, 601);
  // A queue that starts later: never fewer than the last HOLD.IDS.
  assert.strictEqual(s.get({name: 'Ana', pin: '1234', pt: String(Date.parse(L[590].t))}).holdIds.length, 500);
  // The device adds none of its queued answers again (model.js holdSync): the hold of the 601 answers, once each.
  const dev = modelHold();
  dev.sync(r.hold, L, r.holdIds);
  assert.strictEqual(dev.now(), one.now());
});

test("v28: an anonymous device's replay counts only the answers after its progress reset (reset; Codex review #399)", () => {
  const s = loadCodeGs(withData()),
    L = Array.from({length: 6}, (_, i) => qa('z' + i, i)),
    reset = new Date(Date.UTC(2026, 10, 3, 6, 0, 3, 500)).toISOString();
  s.post({anon: 'abcd1234ef', anonAnswers: L});
  const r = s.post({anon: 'abcd1234ef', anonAnswers: [], rv: 0, reset});
  assert.strictEqual(r.replay.n, 2);
  assert.strictEqual(s.sheets.Replayed.rows[1][3], Date.parse(reset));
  // No reset sent (an app before this): every answer, as before.
  assert.strictEqual(s.post({anon: 'abcd1234ef', anonAnswers: [], rv: 0}).replay.n, 6);
});

// The app's keys were renamed with the app (IMR Reef ID, core.js LEGACY_KEYS). An app from before the
// rename still saves the old names, the renamed app saves the new ones plus a copy under the old ones (core.js
// withLegacy): the sheet reads the new name first, else the old one. rename-app: keep-begin
test('v33: saved data is read under the new key names or the old ones (progress, reset, achievements)', () => {
  const {pctOf, withLegacy, gameOf} = require('../core.js');
  // The board's columns: the script's scale from data.json (Code.gs scale_).
  const s = loadCodeGs({fetch: dataFetch}),
    P = {Acropora: {ok: 8, ko: 2, pg: 0.5, th: 0.4}, Porites: {ok: 20, ko: 1, pg: 0.7, mx: 1, th: 1.2}},
    genera = {Acropora: 'mid', Porites: 'ok', Favites: 'new'},
    oldP = {'imr-coral-progress': JSON.stringify(P)},
    newP = {'reefid-sync-coral-progress': JSON.stringify(P)};
  // The leaderboard %: an old app's save, a renamed app's save, and the renamed app's save with its old-name copy.
  s.post({name: 'Old', pin: '1234', data: oldP, summary: {pct: 1, genera}, answers: [ans('o1')]});
  s.post({name: 'New', pin: '1234', data: newP, summary: {pct: 1, genera}, answers: [ans('n1')]});
  s.post({name: 'Both', pin: '1234', data: withLegacy(newP), summary: {pct: 1, genera}, answers: [ans('b1')]});
  const rows = s.get({board: '1'}).rows,
    want = pctOf(P, gameOf(JSON.parse(DATA_TEXT)));
  assert.ok(want > 1);
  ['Old', 'New', 'Both'].forEach(n => assert.strictEqual(rows.find(r => r[0] === n)[1], want, n));
  // Both names with different values (never sent by the app; a guard): the new one wins.
  assert.strictEqual(s.ctx.dataKey_({'imr-coral-progress': 'old', 'reefid-sync-coral-progress': 'new'}, 'progress'), 'new');
  assert.strictEqual(s.ctx.dataKey_({'imr-coral-progress': 'old'}, 'progress'), 'old');
  assert.strictEqual(s.ctx.dataKey_({}, 'progress'), undefined);
  // The abilities for the photo statistics (abilities_), and the last progress reset for the opening hold (resetOf_).
  assert.deepStrictEqual({...s.ctx.abilities_(JSON.stringify(oldP))}, {Acropora: 0.4, Porites: 1.2});
  assert.deepStrictEqual({...s.ctx.abilities_(JSON.stringify(newP))}, {Acropora: 0.4, Porites: 1.2});
  const t = '2026-11-01T08:00:20Z';
  assert.strictEqual(s.ctx.resetOf_({'imr-coral-reset': JSON.stringify(t)}), Date.parse(t));
  assert.strictEqual(s.ctx.resetOf_({'reefid-sync-coral-reset': JSON.stringify(t)}), Date.parse(t));
  assert.strictEqual(s.ctx.resetOf_({}), 0);
  // Achievements: old names, new names, both (new wins: the old copy's extra achievement is not counted).
  const s2 = loadCodeGs();
  s2.post({name: 'Ana', pin: '1234', data: {...oldP, 'imr-coral-ach': JSON.stringify({met10: 1})}, summary: {}, answers: []});
  s2.post({name: 'Ben', pin: '1111', data: {...newP, 'reefid-sync-ach': JSON.stringify({met10: 1, run10: 1})}, summary: {}, answers: []});
  s2.post({
    name: 'Cy',
    pin: '2222',
    data: {...newP, 'reefid-sync-ach': JSON.stringify({met10: 1}), 'imr-coral-ach': JSON.stringify({cor1: 1})},
    summary: {},
    answers: []
  });
  const a = s2.get({achs: '1'});
  assert.strictEqual(a.n, 3);
  assert.deepStrictEqual(a.counts, {met10: 3, run10: 1});
});
// rename-app: keep-end

// The Replayed tab's cache is keyed by the first-launch history too (core.js startFp, folded
// into its Since column): a replay made with one history (a stale save) is not reused once the saved history changes.
test('v36: the stored replay is not reused when the first-launch history changes (Codex review #428)', () => {
  const f = withData(),
    s = loadCodeGs({fetch: f.fetch}),
    L = Array.from({length: 12}, (_, i) => qa('r' + i, i)),
    K = C.startKey('coral'),
    rec = c => ({c, t: 1, at: 0, via: 'tour', w: [], fb: {}, h: [[c, 0, 1, 'tour']]}),
    data = c => ({...prog(9), [K]: JSON.stringify(rec(c))});
  // Under the player state the first-launch answer sets where the root starts (M.pr); the served priors are all at the
  // pooled mean today (tools/studies/ree395/switchon/README.md), so the sheet's model here starts "know well" higher.
  const {STM, sheetState} = require('./stm.stub.js'),
    know = [1.9, 1.2],
    models = {...STM, coral: {...STM.coral, pr: {...STM.coral.pr, know}}};
  vm.runInContext(`STATE_MODEL_.coral.pr = Object.assign({}, STATE_MODEL_.coral.pr, {know: ${JSON.stringify(know)}})`, s.ctx);
  const r1 = s.post({name: 'Ana', pin: '1234', data: data('new'), summary: {}, answers: L, rv: 0});
  const st = s.get({stats: '1'}),
    want = c =>
      C.replayProgress(
        L.map(a => C.logRow(a, 'ana')),
        {
          gen: GEN,
          mem: st.mem,
          conf: st.conf,
          gd: st.gd,
          starts: {ana: rec(c)},
          state: sheetState('coral', [JSON.parse(DJSON)], '', models)
        }
      ).ana.P;
  assert.deepStrictEqual(r1.replay.rec, want('new'));
  assert.notDeepStrictEqual(want('know'), want('new'), 'the prior changes the replay of these answers');
  // The same answers, the history now "know well" (a merged save): replayed again, not the stored "new" replay.
  const r2 = s.post({name: 'Ana', pin: '1234', data: data('know'), summary: {}, answers: [], rv: 0});
  assert.deepStrictEqual(r2.replay.rec, want('know'));
  const T = s.sheets.Replayed;
  assert.strictEqual(T.rows.length, 2, 'still one row');
  assert.strictEqual(String(T.rows[1][3]), '0#' + C.startFp(rec('know')));
  // Unchanged history: the stored replay is reused (a marker put in the tab comes back).
  T.rows[1][5] = '{"mark":1}';
  assert.deepStrictEqual(s.post({name: 'Ana', pin: '1234', data: data('know'), summary: {}, answers: [], rv: 0}).replay.rec, {mark: 1});
});

// Rule D7: a deleted account leaves nothing in normal operation.
const v55 = () => {
  const s = seed();
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rb1', why: 'photo', t: '2026-11-01T00:00:00Z'}]});
  s.post({dev: 'dev0000021', ename: 'Ben', epin: '1111', events: [{id: 'pg1', k: 'pages', t: Date.now(), av: '190', s: {quiz: [1, 60]}}]});
  // Name mentions in the log tabs: an old app's event names the player, a capped name is named in Alerts.
  require('vm').runInContext(
    "oldApp_('load', 'Ben'); sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), 'limit reached: n:ben (3000 per 6 h)'])",
    s.ctx
  );
  s.cache['board15:coral'] = s.cache.achs15 = s.cache['stats17:coral~s'] = '{}';
  return s;
};
const rplAdd = (s, ...names) =>
  names.forEach(n =>
    require('vm').runInContext(`sheet_(RPL.TAB, RPL.HEAD).appendRow([${JSON.stringify(n)}, 1, 1, 0, new Date(), '{}'])`, s.ctx)
  );
const tabText = (s, tab) => JSON.stringify((s.sheets[tab] || {rows: []}).rows);

test('v55 delete everything: answers, reports, page summaries, name mentions and caches go; only the tombstone stays', () => {
  const s = v55();
  assert.ok(tabText(s, 'Pages').length > 2 && /\(Ben\)/.test(tabText(s, 'Events')));
  const r = s.post({userDelete: 'Ben', answers: true, token: TOK});
  assert.deepStrictEqual([r.ok, r.answers, r.reports], [true, 1, 1]);
  ['RAs', 'Answers', 'Reports', 'Progress data', 'By genus', 'Replayed', 'Events', 'Alerts'].forEach(t =>
    assert.ok(!/\bben\b/i.test(tabText(s, t)), `no "Ben" left in ${t}`)
  );
  assert.strictEqual(s.sheets.Pages.getLastRow(), 1, 'the page summaries are deleted');
  assert.match(tabText(s, 'Events'), /\(~deleted [^)]+\)/);
  assert.match(tabText(s, 'Alerts'), /n:~deleted \S+ \(3000/);
  assert.ok(/Ben/.test(tabText(s, 'Removed')), 'the tombstone stays');
  assert.deepStrictEqual(
    [s.cache['board15:coral'], s.cache.achs15, s.cache['stats17:coral~s']],
    [undefined, undefined, undefined],
    'caches cleared'
  );
  assert.strictEqual(s.get({name: 'Ben', pin: '1111'}).error, 'gone');
});

test('v55 delete keeping answers: answers and reports anonymised (Verified 0), flag 2, never a player in stats', () => {
  const s = v55();
  const r = s.post({userDelete: 'Ben', answers: false, token: TOK});
  assert.deepStrictEqual([r.ok, r.answers, r.reports], [true, 1, 1]);
  const rep = s.sheets.Reports.rows.find(x => x && x[11] === 'rb1');
  assert.match(String(rep[1]), /^~deleted /);
  assert.strictEqual(rep[2], 0, 'never verified');
  assert.ok(!/\bben\b/i.test(tabText(s, 'Reports')) && !/\bben\b/i.test(tabText(s, 'Events')));
  assert.strictEqual(s.sheets.Pages.getLastRow(), 1, 'the page summaries are deleted (Q88)');
  const a = s.post({readAnswers: 1, token: TOK}).rows;
  const del = a.filter(x => x[11] === 2);
  assert.strictEqual(del.length, 1, 'the kept answer is flagged 2');
  assert.ok(a.filter(x => x[11] !== 2).every(x => x[11] === 0));
  s.post({anon: 'devanon777', anonAnswers: [ans('z1')], av: '190'});
  assert.strictEqual(s.post({readAnswers: 1, token: TOK}).rows.find(x => x[11] === 1).length, 24, 'a device never signed in stays 1');
  const st = s.post({readStats: 1, token: TOK});
  assert.ok(!(del[0][0] in st.ras), 'no ability for the deleted id');
  assert.ok(Object.keys(st.photos).length > 0, 'its answer still rates the photos');
});

test('v55 merge clears the caches and moves name mentions to the name it joined', () => {
  const s = v55();
  const m = s.post({userMerge: {from: 'Ben', into: 'Ana', data: prog(4)}, token: TOK});
  assert.strictEqual(m.ok, true);
  assert.deepStrictEqual([s.cache['board15:coral'], s.cache.achs15, s.cache['stats17:coral~s']], [undefined, undefined, undefined]);
  assert.match(tabText(s, 'Events'), /\(Ana\)/);
  assert.ok(!/\(Ben\)/.test(tabText(s, 'Events')));
});

test('v55 a removed sender: merged reports go to the name it joined, deleted ones to no name, never verified', () => {
  const s = seed();
  s.post({userMerge: {from: 'Ana B', into: 'Ana', data: prog(4)}, token: TOK});
  s.post({userDelete: 'Ben', answers: true, token: TOK});
  s.post({rname: 'Ana B', rpin: '5678', reports: [{id: 'rm1', why: 'photo'}]});
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rd1', why: 'photo'}]});
  const row = id => s.sheets.Reports.rows.find(x => x && x[11] === id);
  assert.deepStrictEqual([row('rm1')[1], row('rm1')[2]], ['Ana', 1]);
  assert.deepStrictEqual([row('rd1')[1], row('rd1')[2]], ['', 0]);
  // Someone new under the deleted name with another code: their reports are theirs, the old device's still go nowhere.
  s.post({name: 'Ben', pin: '9999', data: prog(1), summary: {}});
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rd2', why: 'photo'}]});
  s.post({rname: 'Ben', rpin: '9999', reports: [{id: 'rn1', why: 'photo'}]});
  assert.deepStrictEqual([row('rd2')[1], row('rd2')[2]], ['', 0]);
  assert.deepStrictEqual([row('rn1')[1], row('rn1')[2]], ['Ben', 1]);
});

test('v55 Replayed: a device row goes when its answers are claimed or deleted', () => {
  const s = loadCodeGs(),
    rpl = () => s.sheets.Replayed.rows.slice(1).map(r => String(r[0]));
  // Two anonymous devices with their full replay record (replay_ writes it when an app with older rules asks).
  s.post({anon: 'devanon101', anonAnswers: [ans('x1')], av: '190'});
  s.post({anon: 'devanon102', anonAnswers: [ans('x2')], av: '190'});
  rplAdd(s, '~anon devanon101', '~anon devanon102');
  assert.deepStrictEqual(rpl(), ['~anon devanon101', '~anon devanon102']);
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], anon: 'devanon101', av: '190'});
  assert.ok(!rpl().includes('~anon devanon101'), 'claimed at sign-in');
  const id = require('vm').runInContext("aid_('~anon devanon102')", s.ctx);
  s.post({anonDelete: [id], token: TOK});
  assert.ok(!rpl().includes('~anon devanon102'), 'deleted with its answers');
});

// The other subjects' replays (every player's progress recalculated from their answers): the other subjects the sheet replays (core.js replayedSubjects: fish) get their replay too, from
// their own rows and units (core.js treeReplayGen over fish.json), asked by their own rules version (rvs), in their own tab.
const FJSON = fs.readFileSync(path.join(__dirname, '..', 'fish.json'), 'utf8'),
  CJSON = fs.readFileSync(path.join(__dirname, '..', 'curation.json'), 'utf8'),
  FGEN = C.treeReplayGen(JSON.parse(FJSON));
// curation.json too: the content editor's structure the fish replay applies (Code.gs subjCur_, sheet overlay step 3).
const withFish = (n = {c: 0, f: 0, cur: 0}) => ({
  n,
  fetch: url =>
    /\/main\/data\.json$/.test(url)
      ? (n.c++, {getResponseCode: () => 200, getContentText: () => DJSON})
      : /\/main\/fish\.json$/.test(url)
        ? (n.f++, {getResponseCode: () => 200, getContentText: () => FJSON})
        : /\/main\/curation\.json$/.test(url)
          ? (n.cur++, {getResponseCode: () => 200, getContentText: () => CJSON})
          : null
});
const fa = (id, i, x = {}) =>
  ans(id, {
    t: new Date(Date.UTC(2026, 10, 7, 6, 0, i)).toISOString(),
    s: 'fish',
    rk: 'family',
    g: 'f:Damselfishes',
    a: i % 3 === 2 ? 'f:Butterflyfishes' : 'f:Damselfishes',
    ok: i % 3 === 2 ? 0 : 1,
    m: 'quiz|c',
    ph: 'fi' + (100 + (i % 4)),
    ch: 'f:Damselfishes f:Butterflyfishes f:Angelfishes f:Wrasses',
    e: 0.8,
    th: 1,
    sc: {d: 0, r: 1},
    ...x
  });
// The variant table the fish replay reads (Code.gs subjVar_, core.js treeVarTable), from the repository's files
// as the sheet reads them from main (tests/gas.js serves the photo files), made once.
let FVARS = null;
const fvars = () =>
  FVARS ||
  (FVARS = (S =>
    S.replayed.vars(
      JSON.parse(FJSON),
      ['fish.json', 'fish-photos.json', 'fish-game.json', 'curation.json'].map(f =>
        JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))
      ),
      S
    ))(C.subjectOf('fish')));
const fishWant = (L, id, o = {}) =>
  C.replayProgress(
    L.map(a => C.logRow(a, id)),
    // the player state under the fish's rules in force (FISH_RVS 12), as the sheet's replay takes it
    {gen: FGEN, vars: fvars(), state: require('./stm.stub.js').sheetState('fish', [JSON.parse(FJSON)]), ...o}
  )[id].P;

test('sheet replays per subject: the fish progress replayed from its own answers, asked by its own rules version, kept in its own tab', () => {
  const f = withFish(),
    s = loadCodeGs({fetch: f.fetch}),
    F = Array.from({length: 9}, (_, i) => fa('f' + i, i)),
    K = Array.from({length: 4}, (_, i) => qa('k' + i, i)),
    data = prog(3);
  // An app that asks for no fish replay (every app before this script's): none, the corals' as before.
  const r0 = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [...K, ...F.slice(0, 6)], rv: 0});
  assert.ok(r0.replay && !r0.replays, 'no fish replay unasked');
  assert.ok(!s.sheets['Replayed Fish']);
  assert.strictEqual(r0.replay.n, 4, "the corals' replay counts the coral rows only");
  const r = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: F.slice(6), rv: C.RV, rvs: {fish: 0}});
  assert.ok(!r.replay, 'the corals applied: none');
  const want = fishWant(F, 'ana');
  assert.deepStrictEqual(r.replays.fish.rec, want, 'the same engine over the fish rows, with the fish units');
  assert.deepStrictEqual([r.replays.fish.rv, r.replays.fish.n, r.replays.fish.ids.length], [C.rvOf('fish'), 9, 9]);
  assert.ok(Array.isArray(want['f:Damselfishes'].dp) && want['f:Butterflyfishes'], 'the unit wrongly given counted');
  const T = s.sheets['Replayed Fish'];
  // Its own rules versions (core.js FISH_RVS): a fish replay never replays the corals again.
  assert.ok(C.rvOf('fish') >= 1 && C.rvsOf('fish') !== C.RVS);
  assert.deepStrictEqual([...T.rows[0]], ['Name', 'Rules', 'Rows', 'Since', 'Updated', 'Record']);
  assert.deepStrictEqual(
    Array.from(T.rows.slice(1), x => [x[0], x[1], x[2]]),
    [['Ana', C.rvOf('fish'), 9]]
  );
  assert.deepStrictEqual(
    Array.from(s.sheets.Replayed.rows.slice(1), x => [x[0], x[2]]),
    [['Ana', 4]],
    "the corals' tab keeps the corals' record only"
  );
  // Reused while the rows are the same (a marker comes back); fish.json read once for the units (cached) and once for
  // the player state's photo records (statePm_, cached), never for the photo pools under the script lock, the variant
  // table made with the units (Code.gs subjRpl_).
  T.rows[1][5] = '{"mark":1}';
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234', rv_fish: '0'}).replays.fish.rec, {mark: 1});
  assert.strictEqual(f.n.f, 2);
  // Applied: nothing; an unknown subject or a bad value: nothing.
  assert.ok(!s.get({name: 'Ana', pin: '1234', rv_fish: String(C.rvOf('fish'))}).replays);
  assert.ok(!s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [], rvs: {coral: 0, nope: 0, fish: 'x'}}).replays);
  // The fish reset (reefid-sync-fish-reset) cuts the fish rows only; the first-launch answer is the fish one.
  const reset = new Date(Date.UTC(2026, 10, 7, 6, 0, 4, 500)).toISOString(),
    start = {c: 'imr', t: Date.UTC(2026, 10, 1)},
    d2 = {...data, 'reefid-sync-fish-reset': JSON.stringify(reset), 'reefid-sync-fish-start': JSON.stringify(start)},
    r2 = s.post({name: 'Ana', pin: '1234', data: d2, summary: {}, answers: [], rv: 0, rvs: {fish: 0}});
  assert.strictEqual(r2.replays.fish.n, 4);
  assert.deepStrictEqual(r2.replays.fish.rec, fishWant(F.slice(5), 'ana', {starts: {ana: start}}));
  assert.strictEqual(r2.replay.n, 4, "the corals' rows, whatever the fish reset");
});

// No floor (rule D9: the log is the only reference, a fish bar may go down): the replay is the log's, whatever the saved
// copy, and a record kept as {P, F} by an older script is read as its P.
test('sheet replays per subject: the fish replay is the log alone, not floored against the saved copy', () => {
  const f = withFish(),
    s = loadCodeGs({fetch: f.fetch}),
    F = Array.from({length: 9}, (_, i) => fa('f' + i, i)),
    high = {'f:Damselfishes': {ok: 6, ko: 0, h: '111111', pg: 0.9}, 'f:Angelfishes': {ok: 1, ko: 0, h: '1', pg: 0.2}},
    data = {...prog(3), 'reefid-sync-fish-progress': JSON.stringify(high)},
    raw = fishWant(F, 'ana');
  const r = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: F, rvs: {fish: 0}});
  assert.deepStrictEqual(r.replays.fish.rec, raw, "the log's replay, the saved bars not in it");
  const T = s.sheets['Replayed Fish'];
  // (kept in the form the sheet keeps the fish in, the scheme's: REE-256 step 6b; the reply to an app that names none is in the old ids)
  const rawK = C.idReplay({rec: raw}, id => C.idUp(id, 'fish')).rec;
  assert.deepStrictEqual(JSON.parse(T.rows[1].slice(5).join('')), rawK, 'kept as the record alone');
  // A record kept as {P, F} (an older script's floored one) for today's rules, rows and reset: read as its P.
  T.rows[1].splice(5, T.rows[1].length - 5, JSON.stringify({P: rawK, F: high}));
  const r2 = s.post({name: 'Ana', pin: '1234', data, summary: {}, answers: [], rvs: {fish: 0}});
  assert.deepStrictEqual(r2.replays.fish.rec, raw);
});

test('sheet replays per subject: an anonymous device gets its fish replay since its own fish reset', () => {
  const f = withFish(),
    s = loadCodeGs({fetch: f.fetch}),
    F = Array.from({length: 6}, (_, i) => fa('a' + i, i)),
    reset = new Date(Date.UTC(2026, 10, 7, 6, 0, 1, 500)).toISOString(),
    r = s.post({anon: 'devfish001', anonAnswers: F, rvs: {fish: 0}, sreset: {fish: reset}, av: '190'});
  assert.deepStrictEqual(r.replays.fish.rec, fishWant(F.slice(2), '~anon devfish001'));
  assert.strictEqual(s.sheets['Replayed Fish'].rows[1][0], '~anon devfish001');
  // Claimed at sign-in: its replay rows go in every tab.
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [], anon: 'devfish001', av: '190'});
  assert.deepStrictEqual(s.sheets['Replayed Fish'].rows.length, 1);
});

test('sheet replays per subject: a delete, a merge or an archive drops the fish replay rows too', () => {
  const f = withFish(),
    s = loadCodeGs({fetch: f.fetch}),
    names = () => s.sheets['Replayed Fish'].rows.slice(1).map(r => String(r[0]));
  ['Ana', 'Ana B', 'Cy', 'Di'].forEach((n, k) =>
    s.post({name: n, pin: '1234', data: prog(1), summary: {}, answers: [fa(n + 'x', k)], rvs: {fish: 0}})
  );
  assert.deepStrictEqual(names(), ['Ana', 'Ana B', 'Cy', 'Di']);
  s.post({userMerge: {from: 'Ana B', into: 'Ana', data: prog(2), at: 1}, token: TOK});
  s.post({userDelete: 'Cy', token: TOK});
  s.post({userArchive: {from: 'Di', into: 'Di-test'}, token: TOK});
  assert.deepStrictEqual(names(), ['Ana']);
});

// A "Replayed Fish" tab that stands empty, without its header (made by anything but the script): find_ on a tab of no
// row throws, so every fish replay would fail before it was stored or sent (replays_ leaves a failed subject out).
test('v117 an empty Replayed tab made by hand: the replay gets its header and its record, and is sent', () => {
  const s = loadCodeGs({fetch: withFish().fetch}),
    F = Array.from({length: 9}, (_, i) => fa('f' + i, i));
  s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {}, answers: F, rv: C.RV});
  s.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Replayed Fish');
  const r = s.post({name: 'Ana', pin: '1234', data: prog(3), summary: {}, answers: [], rv: C.RV, rvs: {fish: 0}, at: 1});
  assert.ok(r.replays && r.replays.fish, 'the fish replay sent');
  assert.deepStrictEqual(r.replays.fish.rec, fishWant(F, 'ana'));
  const T = s.sheets['Replayed Fish'];
  assert.deepStrictEqual([...T.rows[0]], ['Name', 'Rules', 'Rows', 'Since', 'Updated', 'Record'], 'its header');
  assert.deepStrictEqual(
    Array.from(T.rows.slice(1), x => [x[0], x[1], x[2]]),
    [['Ana', C.rvOf('fish'), 9]],
    'its record'
  );
  // A load asks for it too (rv_fish): the record kept is the one sent.
  assert.strictEqual(s.get({name: 'Ana', pin: '1234', rv_fish: '0'}).replays.fish.n, 9);
});

// A player named after an Object property is a player like any other in the replay (core.js replayProgress keyed by
// player id: a plain object would read Object's constructor for "constructor", and replay nothing).
test('replays of players named constructor, __proto__, toString: their own answers, each subject', () => {
  ['constructor', '__proto__', 'toString'].forEach(nm => {
    const s = loadCodeGs({fetch: withFish().fetch}),
      F = Array.from({length: 9}, (_, i) => fa('f' + i, i));
    madeBefore(s, () => s.post({name: nm, pin: '1234', data: prog(3), summary: {}, answers: F, rv: C.RV})); // an account from before the refusal of reserved names
    const r = s.post({name: nm, pin: '1234', data: prog(3), summary: {}, answers: [], rv: 0, rvs: {fish: 0}, at: 1});
    assert.deepStrictEqual(r.replays.fish.rec, fishWant(F, nm.toLowerCase()), nm + ': the fish replay of its answers');
    assert.deepStrictEqual([r.replay && r.replay.n, r.replay && r.replay.rec], [0, {}], nm + ': the corals, none logged');
  });
});

// An older core.js replayProgress replayed none of the answers of a player keyed "constructor" or "__proto__" (it read
// the member every plain object inherits as their record), so a record kept for them may be wrong:
// replay_ never reuses one for such a key and makes it again, each subject; another player's is reused as before.
test('a kept replay record is never reused for a player keyed like an inherited member: made again', () => {
  ['Ana', 'constructor', '__proto__'].forEach(nm => {
    const s = loadCodeGs({fetch: withFish().fetch}),
      F = Array.from({length: 9}, (_, i) => fa('f' + i, i)),
      K = Array.from({length: 4}, (_, i) => qa('k' + i, i)),
      ask = () => s.post({name: nm, pin: '1234', data: prog(3), summary: {}, answers: [], rv: 0, rvs: {fish: 0}});
    madeBefore(s, () => s.post({name: nm, pin: '1234', data: prog(3), summary: {}, answers: [...K, ...F], rv: C.RV})); // as above
    const r0 = ask(),
      want = {fish: r0.replays.fish.rec, coral: r0.replay.rec};
    assert.deepStrictEqual(want.fish, fishWant(F, nm.toLowerCase()), nm + ': its fish answers');
    assert.strictEqual(r0.replay.n, 4, nm + ': its coral answers');
    // A record kept with today's rules, the same rows and reset, as one made by the replay before the fix would be.
    s.sheets['Replayed Fish'].rows[1][5] = '{"mark":1}';
    s.sheets.Replayed.rows[1][5] = '{"mark":1}';
    const r = ask();
    if (nm === 'Ana') assert.deepStrictEqual([r.replays.fish.rec, r.replay.rec], [{mark: 1}, {mark: 1}], 'reused');
    else {
      assert.deepStrictEqual([r.replays.fish.rec, r.replay.rec], [want.fish, want.coral], nm + ': made again');
      assert.notStrictEqual(s.sheets.Replayed.rows[1][5], '{"mark":1}', nm + ': and kept');
    }
  });
});

// The corals' analyses are refitted every 1000 coral answers: the head counts each subject's rows apart, so the fish
// answers never move the corals' count.
test("v105 analyses head: each subject counted apart, the corals' answers never take the fish ones", () => {
  const s = seed(),
    fish = (id, extra = {}) => ans(id, {s: 'fish', rk: 'family', g: 'f:Damselfishes', a: 'f:Damselfishes', ...extra});
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(3),
    summary: {},
    answers: [fish('f1'), fish('f2'), fish('f3', {ok: 0, a: 'f:Gobies'}), ans('a3', {s: 'coral'})],
    at: 1
  });
  // a row with no player (the readAnswers log leaves it out: so does the count), and a surprise card's answer (Mode
  // wink: counted nowhere)
  s.sheets.Answers.appendRow(['', new Date(), 'Acropora', 'Acropora', 1, 'quiz']);
  const wink = ['Ana', new Date(), 'f:WhaleSharks', 'f:Damselfishes', 0, 'wink'];
  wink[17] = 'fish';
  s.sheets.Answers.appendRow(wink);
  const h = s.post({analysesGet: 1, head: 1, token: TOK});
  assert.deepStrictEqual(
    h.counts,
    {coral: 5, fish: 3, seaslug: 0},
    'four coral rows logged before v60 or with Subject coral, three fish, none of the sea slugs'
  );
  assert.strictEqual(h.subject, 'coral');
  assert.strictEqual(h.answers, 5, "the corals' answers, not the tab's 10 rows");
  assert.strictEqual(s.post({analysesGet: 1, head: 1, token: TOK, subject: 'fish'}).answers, 3);
  // the same count as the log the Action reads (readAnswers) and the admin's (core.js subjCounts)
  const C = require('../core.js');
  assert.deepStrictEqual(C.subjCounts(s.post({readAnswers: 1, token: TOK}).rows), h.counts);
  // the stored meta keeps the report's subject
  s.post({analysesPut: 1, report: JSON.stringify({R: {}, answers: 5, made: 1, AV: 1, subject: 'coral'}), token: TOK});
  assert.strictEqual(s.post({analysesGet: 1, head: 1, token: TOK}).stored.subject, 'coral');
});

// Each subject's analyses: one report per subject, each in its
// own tab: a fish report never replaces the corals', and each head names its own subject's stored report.
test('v113 analyses: one stored report per subject, each in its own tab', () => {
  const s = seed(),
    rep = (subject, answers) => JSON.stringify({R: {1000: {}}, M: [1000], answers, made: answers, AV: 1, ...(subject ? {subject} : {})}),
    put = (subject, answers) => s.post({analysesPut: 1, report: rep(subject, answers), token: TOK}),
    get = o => s.post({analysesGet: 1, token: TOK, ...o});
  assert.strictEqual(put('coral', 2000).stored.subject, 'coral');
  assert.strictEqual(put('fish', 1000).stored.subject, 'fish');
  assert.ok(s.sheets['Analyses Fish'], "the fish report in a tab of its own, as the fish replay's");
  assert.strictEqual(JSON.parse(s.sheets.Analyses.rows[1][1]).answers, 2000, "the corals' report untouched by the fish one");
  // the head and the whole report of each subject; no subject asked: the replayed subject's (the corals'), as before
  assert.strictEqual(get({head: 1}).stored.answers, 2000);
  assert.strictEqual(get({head: 1}).subject, 'coral');
  assert.strictEqual(get({head: 1, subject: 'fish'}).stored.answers, 1000);
  assert.strictEqual(get({head: 1, subject: 'fish'}).stored.subject, 'fish');
  assert.strictEqual(JSON.parse(get({subject: 'fish'}).report).answers, 1000);
  assert.strictEqual(JSON.parse(get({subject: 'coral'}).report).answers, 2000);
  assert.ok(!('report' in get({head: 1, subject: 'fish'})), 'the head alone, cheap');
  // a report with no subject is the replayed subject's, as before; a subject the script does not know is refused
  assert.strictEqual(put('', 3000).stored.subject, 'coral');
  assert.strictEqual(get({head: 1}).stored.answers, 3000);
  assert.strictEqual(get({head: 1, subject: 'fish'}).stored.answers, 1000);
  assert.deepStrictEqual(put('benthos', 1000), {ok: false, error: 'input', v: s.post({analysesGet: 1, head: 1, token: TOK}).v});
  assert.strictEqual(get({head: 1, subject: 'benthos'}).error, 'input');
  // a fish report not stored yet: no stored meta, no report, its own answers counted
  const t = seed();
  assert.strictEqual(t.post({analysesGet: 1, head: 1, token: TOK, subject: 'fish'}).stored, null);
  assert.strictEqual(t.post({analysesGet: 1, token: TOK, subject: 'fish'}).report, undefined);
  // stale per report: an account removed after the fish report was stored marks it stale too
  assert.strictEqual(get({head: 1, subject: 'fish'}).stale, false);
  s.props.ROSTER_AT = String(Date.now() + 1000);
  assert.strictEqual(get({head: 1, subject: 'fish'}).stale, true);
  assert.strictEqual(get({head: 1}).stale, true);
});

test('v55 analyses head: a report stored before the last delete or merge is stale', () => {
  const s = seed(),
    rep = JSON.stringify({R: {}, answers: 4, made: 1, AV: 1});
  assert.strictEqual(s.post({analysesPut: 1, report: rep, token: TOK}).ok, true);
  const t0 = JSON.parse(s.sheets.Analyses.rows[1][1]).at;
  assert.strictEqual(s.post({analysesGet: 1, head: 1, token: TOK}).stale, false);
  s.props.ROSTER_AT = String(t0 + 1);
  assert.strictEqual(s.post({analysesGet: 1, head: 1, token: TOK}).stale, true);
  s.props.ROSTER_AT = '0';
  s.post({userDelete: 'Ben', answers: true, token: TOK});
  assert.ok(Number(s.props.ROSTER_AT) >= t0, 'a delete marks the roster changed');
});

test('v55 one-shot removedcleanup: orphan Replayed rows and reports of accounts deleted outright, counts logged', () => {
  const s = seed(),
    vm = require('vm');
  s.post({anon: 'devanon201', anonAnswers: [ans('y1')], av: '190'});
  s.post({anon: 'devanon202', anonAnswers: [ans('y2')], av: '190'});
  rplAdd(s, '~anon devanon201', '~anon devanon202');
  // An older script's state: a device's answers claimed without its Replayed row, and an account deleted with its report kept.
  s.sheets.Answers.rows.forEach(r => r[0] === '~anon devanon201' && (r[0] = 'Ana'));
  vm.runInContext(
    "['RAs', DATA_TAB, 'By genus'].forEach(t => dropRows_(t, 'Ana B')); sheet_('Removed', REMOVED).appendRow(['Ana B', 'h', '', new Date()])",
    s.ctx
  );
  // A merged name's report (Into set) and a live player's are kept.
  vm.runInContext("sheet_('Removed', REMOVED).appendRow(['Old', 'h', 'Ana', new Date()])", s.ctx);
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rk1', why: 'photo'}]});
  s.sheets.Reports.rows.push([new Date('2026-11-01'), 'Old', 1, 'Bad photo', '', '', '', '', '', '', '', 'rk2']);
  assert.strictEqual(
    vm.runInContext('ONCE_.removedcleanup()', s.ctx),
    'Replayed 1 orphan row of devices with no answer left, Reports 1 row of accounts deleted outright'
  );
  assert.deepStrictEqual(
    s.sheets.Replayed.rows.slice(1).map(r => r[0]),
    ['~anon devanon202']
  );
  assert.deepStrictEqual(
    s.sheets.Reports.rows
      .slice(1)
      .filter(r => r && r[11])
      .map(r => r[11]),
    ['rk1', 'rk2']
  );
  assert.strictEqual(
    vm.runInContext('ONCE_.removedcleanup()', s.ctx),
    'Replayed 0 orphan rows of devices with no answer left, Reports 0 rows of accounts deleted outright'
  );
});

test('v55 (Codex review #600): a name merged into an account deleted later points nowhere; a removal during an analysis run leaves it stale', () => {
  const s = seed();
  s.post({userMerge: {from: 'Ana B', into: 'Ben', data: prog(2)}, token: TOK});
  s.post({userDelete: 'Ben', answers: true, token: TOK});
  assert.deepStrictEqual(s.get({name: 'Ana B', pin: '5678'}), {ok: false, error: 'gone', into: '', v: SV});
  s.post({rname: 'Ana B', rpin: '5678', reports: [{id: 'rz1', why: 'photo'}]});
  const row = s.sheets.Reports.rows.find(x => x && x[11] === 'rz1');
  assert.deepStrictEqual([row[1], row[2]], ['', 0]);
  // The Analyses job reads the answers (with the roster), an account is removed, then the job stores its report.
  const a = s.post({readAnswers: 1, token: TOK});
  assert.ok(a.roster > 0);
  s.props.ROSTER_AT = String(a.roster + 1000);
  assert.strictEqual(s.post({analysesPut: 1, report: JSON.stringify({R: {}, answers: 1, AV: 1}), roster: a.roster, token: TOK}).ok, true);
  assert.strictEqual(s.post({analysesGet: 1, head: 1, token: TOK}).stale, true);
});

test('v55 (Codex reviews #600, #603): successive merges redirect the older tombstones; a roster snapshot of 0 is kept', () => {
  const s = seed();
  s.post({userMerge: {from: 'Ana B', into: 'Ana', data: prog(2)}, token: TOK});
  s.post({userMerge: {from: 'Ana', into: 'Ben', data: prog(3)}, token: TOK});
  assert.strictEqual(s.get({name: 'Ana B', pin: '5678'}).into, 'Ben', 'A → B → C: A points to C');
  s.post({rname: 'Ana B', rpin: '5678', reports: [{id: 'rc1', why: 'photo'}]});
  const row = s.sheets.Reports.rows.find(x => x && x[11] === 'rc1');
  assert.deepStrictEqual([row[1], row[2]], ['Ben', 1]);
  // The first removal ever happens while the Analyses job computes: its snapshot (0) is older.
  const t = loadCodeGs();
  t.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('q1')]});
  const a = t.post({readAnswers: 1, token: TOK});
  assert.strictEqual(a.roster, 0);
  t.post({name: 'Cid', pin: '1111', data: prog(1), summary: {}, answers: []});
  t.post({userDelete: 'Cid', answers: true, token: TOK});
  assert.strictEqual(t.post({analysesPut: 1, report: JSON.stringify({R: {}, answers: 1, AV: 1}), roster: a.roster, token: TOK}).ok, true);
  assert.strictEqual(t.post({analysesGet: 1, head: 1, token: TOK}).stale, true);
});

test('v55 (Codex review #600): a removed account whose name is throttled still never gets its name on a report', () => {
  const s = seed(),
    vm = require('vm');
  s.post({userDelete: 'Ben', answers: true, token: TOK});
  vm.runInContext("for (let i = 0; i < 10; i++) failed_('Ben')", s.ctx);
  assert.ok(vm.runInContext("blocked_('Ben')", s.ctx), 'the name is throttled');
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rt1', why: 'photo'}]});
  const row = s.sheets.Reports.rows.find(x => x && x[11] === 'rt1');
  assert.deepStrictEqual([row[1], row[2]], ['', 0]);
});

test('v58 archive: Board -2, out of every normal reader; its answers flagged 2 and in no ability; merge refused, delete allowed', () => {
  const s = seed();
  s.post({
    name: 'Ana',
    pin: '1234',
    data: {...prog(3), 'reefid-sync-ach': JSON.stringify({q1: 1})},
    summary: {board: 1},
    answers: [ans('x1')]
  });
  assert.strictEqual(s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK}).ok, true);
  const row = s.sheets.RAs.rows.find(r => r && r[0] === 'Ana-old');
  assert.strictEqual(row[9], -2, 'Board -2');
  Object.keys(s.cache).forEach(k => delete s.cache[k]);
  assert.ok(!s.get({board: '1'}).rows.some(r => r[0] === 'Ana-old'), 'off the leaderboard');
  assert.strictEqual(s.get({achs: '1'}).n, 0, 'no achievement share');
  const a = s.post({readAnswers: 1, token: TOK}),
    id = s.post({users: 1, token: TOK}).archived[0].id;
  assert.ok(!(id in a.players), 'not a player in readAnswers');
  assert.ok(a.rows.filter(r => r[0] === id).every(r => r[11] === 2) && a.rows.some(r => r[0] === id), 'its answers flagged 2');
  assert.ok(!(id in s.post({readStats: 1, token: TOK}).ras), 'no ability');
  assert.strictEqual(s.post({userMerge: {from: 'Ana-old', into: 'Ben', data: prog(1)}, token: TOK}).error, 'archived');
  assert.strictEqual(s.post({userMerge: {from: 'Ben', into: 'Ana-old', data: prog(1)}, token: TOK}).error, 'archived');
  assert.strictEqual(s.post({userBoard: 'Ana-old', hide: false, token: TOK}).error, 'archived');
  assert.strictEqual(s.post({userArchive: {from: 'Ana-old', into: 'Ana-older'}, token: TOK}).error, 'archived');
  // The Inbox learns an archive's reports from readReports itself (verified 2).
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rv1', why: 'photo'}]});
  s.sheets.Reports.rows.push([new Date(), 'Ana-old', 1, 'Bad photo', '', '', '', '', '', '', '', 'rv2']);
  const rr = s.post({readReports: 1, token: TOK}).rows;
  assert.deepStrictEqual([rr.find(r => r[0] === 'rv2')[3], rr.find(r => r[0] === 'rv1')[3]], [2, 1]);
  // The old name answers found: false (the app's archived path, sync.js), and a delete still takes the archive.
  assert.strictEqual(s.get({name: 'Ana', pin: '1234'}).found, false);
  assert.strictEqual(s.post({userDelete: 'Ana-old', answers: true, token: TOK}).ok, true);
  assert.strictEqual(s.post({users: 1, token: TOK}).archived.length, 0);
});

test('v58 selfDelete: the code checked, everything deleted, the tombstone written, capped; never a progress write', () => {
  const s = seed();
  s.post({rname: 'Ben', rpin: '1111', reports: [{id: 'rs1', why: 'photo'}]});
  assert.strictEqual(s.post({selfDelete: 1, name: 'Ben', pin: '1111'}).error, 'input', 'name / pin are never read');
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ben', dpin: '0000'}).error, 'pin');
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Nobody', dpin: '0000'}).error, 'user');
  const r = s.post({selfDelete: 1, dname: 'ben', dpin: '1111', av: '190'});
  assert.deepStrictEqual([r.ok, r.deleted, r.answers, r.reports], [true, true, 1, 1]);
  ['RAs', 'Answers', 'Reports', 'Progress data', 'By genus'].forEach(t => assert.ok(!/\bben\b/i.test(tabText(s, t)), t));
  assert.ok(/Ben/.test(tabText(s, 'Removed')));
  assert.strictEqual(s.get({name: 'Ben', pin: '1111'}).error, 'gone');
  // A retry after a lost reply: already deleted.
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ben', dpin: '1111'}).deleted, true);
  // Capped: 3 tries per name every 6 hours (this is Ben's 4th).
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ben', dpin: '1111'}).error, 'busy');
  // An archive is the trainer's, never deleted here.
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ana-old', dpin: '1234'}).error, 'pin');
});

test('v58 (Codex review #603): a self-deletion of a name merged meanwhile deletes nothing and says gone; archived page summaries are in no normal read', () => {
  const s = seed();
  s.post({userMerge: {from: 'Ana B', into: 'Ana', data: prog(4)}, token: TOK});
  assert.deepStrictEqual(s.post({selfDelete: 1, dname: 'Ana B', dpin: '5678'}), {ok: false, error: 'gone', into: 'Ana', v: SV});
  assert.ok(
    s.post({users: 1, token: TOK}).users.some(u => u.name === 'Ana'),
    'the joined account is kept'
  );
  s.post({dev: 'dev0000031', ename: 'Ben', epin: '1111', events: [{id: 'pa1', k: 'pages', t: Date.now(), av: '190', s: {quiz: [1, 60]}}]});
  assert.strictEqual(s.post({readEvents: 1, pages: 1, token: TOK}).rows.length, 1);
  s.post({userArchive: {from: 'Ben', into: 'Ben-old'}, token: TOK});
  assert.strictEqual(s.post({readEvents: 1, pages: 1, token: TOK}).rows.length, 0, 'not read by the normal views');
  assert.strictEqual(s.sheets.Pages.getLastRow(), 2, 'kept in the tab');
});

test('v58 (Codex review #603): each account has a generation (_acct) its saves keep; a name taken again after an archive gets another', () => {
  const s = seed(),
    acct = (n, pin) => s.get({name: n, pin}).acct;
  const a1 = acct('Ana', '1234');
  assert.ok(/^[0-9a-f]{12}$/.test(a1));
  s.post({name: 'Ana', pin: '1234', data: prog(5), summary: {}, at: 1});
  assert.strictEqual(acct('Ana', '1234'), a1, 'kept by a save that does not send it');
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}});
  assert.ok(acct('Ana', '1234') && acct('Ana', '1234') !== a1, 'a new generation');
  // A merge keeps the kept account's generation.
  const ben = acct('Ben', '1111');
  s.post({userMerge: {from: 'Ana B', into: 'Ben', data: {...prog(2), _acct: 'zzz'}}, token: TOK});
  assert.strictEqual(acct('Ben', '1111'), ben);
});

test('v58 (Codex review #603): a self-deletion from a device of another generation deletes nothing; an archive keeps its page summaries for its Journey', () => {
  const s = seed();
  const old = s.get({name: 'Ana', pin: '1234'}).acct;
  s.post({dev: 'dev0000041', ename: 'Ana', epin: '1234', events: [{id: 'pj1', k: 'pages', t: Date.now(), av: '190', s: {quiz: [1, 60]}}]});
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('n1')]});
  assert.deepStrictEqual(s.post({selfDelete: 1, dname: 'Ana', dpin: '1234', dacct: old}), {ok: false, error: 'archived', v: SV});
  assert.ok(
    s.post({users: 1, token: TOK}).users.some(u => u.name === 'Ana'),
    'the fresh account is kept'
  );
  const ev = s.post({readEvents: 1, pages: 1, token: TOK});
  assert.deepStrictEqual([ev.rows.length, ev.arch.length], [0, 1]);
  // The fresh account's own device (its generation) deletes it.
  const now = s.get({name: 'Ana', pin: '1234'}).acct;
  assert.strictEqual(s.post({selfDelete: 1, dname: 'Ana', dpin: '1234', dacct: now}).deleted, true);
});

test('v58 (Codex review #603): archiving moves the name mentions in the log tabs, so deleting the archive leaves none', () => {
  const s = v55();
  s.post({userArchive: {from: 'Ben', into: 'Ben-old'}, token: TOK});
  assert.ok(!/\(Ben\)/.test(tabText(s, 'Events')) && /\(Ben-old\)/.test(tabText(s, 'Events')), 'Events names the archive');
  assert.match(tabText(s, 'Alerts'), /n:Ben-old \(3000/);
  // The admin's To do › Alerts (readAlerts; rule D7) leaves the archive's line out, as a normal
  // view; a live account's line stays, under its admin id (every case: the readAlerts rule D7 test).
  require('vm').runInContext("sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), 'limit reached: n:ana (3000 per 6 h)'])", s.ctx);
  const al = s.post({readAlerts: 1, token: TOK}).rows.map(r => r[1]);
  assert.deepStrictEqual(al, [`limit reached: n:${require('vm').runInContext("aid_('Ana')", s.ctx)} (3000 per 6 h)`]);
  assert.match(tabText(s, 'Alerts'), /n:Ben-old \(3000/, 'the tab keeps it');
  s.post({userDelete: 'Ben-old', answers: true, token: TOK});
  ['Events', 'Alerts'].forEach(t => assert.ok(!/\bben\b/i.test(tabText(s, t)), `no "Ben" left in ${t}`));
});

test('v58 (Codex review #603): a report queued under an archived record never lands on the name taken again', () => {
  const s = seed();
  const old = s.get({name: 'Ana', pin: '1234'}).acct;
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  // Sent while the name has no account: no reporter, never verified.
  s.post({rname: 'Ana', rpin: '1234', racct: old, reports: [rep('qa1')]});
  // The name taken again with the same code: a report of the old generation is not the new account's.
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('n1')]});
  s.post({rname: 'Ana', rpin: '1234', racct: old, reports: [rep('qa2')]});
  const now = s.get({name: 'Ana', pin: '1234'}).acct;
  assert.notStrictEqual(now, old);
  s.post({rname: 'Ana', rpin: '1234', racct: now, reports: [rep('qa3')]});
  const row = id => s.sheets.Reports.rows.find(x => x && x[11] === id);
  assert.deepStrictEqual(
    ['qa1', 'qa2', 'qa3'].map(id => [row(id)[1], row(id)[2]]),
    [
      ['', 0],
      ['', 0],
      ['Ana', 1]
    ]
  );
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).reps, ['qa3'], 'only its own report thanked');
  assert.strictEqual(s.post({users: 1, token: TOK}).users.find(u => u.name === 'Ana').reports, 1);
});

test('v58 (Codex review #603): a save of another generation is refused under the lock, nothing logged or written', () => {
  const s = seed();
  const old = s.get({name: 'Ana', pin: '1234'}).acct;
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  // Archived between the device's load and its save: the name has no account now.
  assert.deepStrictEqual(s.post({name: 'Ana', pin: '1234', acct: old, data: prog(9), summary: {}, answers: [ans('g1')], at: 1}), {
    ok: false,
    error: 'archived',
    v: SV
  });
  // Taken again with the same code meanwhile: the old device's save is refused too.
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('n1')]});
  const now = s.get({name: 'Ana', pin: '1234'}).acct;
  assert.strictEqual(
    s.post({name: 'Ana', pin: '1234', acct: old, data: prog(9), summary: {}, answers: [ans('g2')], at: 1}).error,
    'archived'
  );
  const ids = s.sheets.Answers.rows.map(r => r[7]).join(); // the Id column
  assert.ok(!/g1|g2/.test(ids), 'no answer of the old generation logged');
  assert.notDeepStrictEqual(s.get({name: 'Ana', pin: '1234'}).data['reefid-sync-coral-progress'], prog(9)['reefid-sync-coral-progress']);
  // Its own generation saves as before.
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', acct: now, data: prog(2), summary: {}, answers: [ans('n2')]}).ok, true);
});

test('v58 (Codex review #603): page summaries of another generation are filed under no player', () => {
  const s = seed();
  const old = s.get({name: 'Ana', pin: '1234'}).acct;
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('n1')]});
  const now = s.get({name: 'Ana', pin: '1234'}).acct;
  const pg = id => ({id, k: 'pages', t: Date.now(), av: '190', s: {quiz: [1, 60]}});
  s.post({dev: 'dev0000051', ename: 'Ana', epin: '1234', eacct: old, events: [pg('po1')]});
  s.post({dev: 'dev0000051', ename: 'Ana', epin: '1234', eacct: now, events: [pg('po2')]});
  const P = s.sheets.Pages.rows.slice(1);
  assert.strictEqual(P.length, 2);
  const who = id => P.find(r => JSON.stringify(r).includes(id))[3];
  assert.strictEqual(who('po1'), '', 'the old generation: no player');
  assert.notStrictEqual(who('po2'), '', 'its own generation: the player');
});

test("v58 (Codex review #603): a save's reply carries the account generation, so the creating device knows it at once", () => {
  const s = loadCodeGs();
  const r = s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('c1')]});
  assert.strictEqual(typeof r.acct, 'string');
  assert.strictEqual(r.acct, s.get({name: 'Ana', pin: '1234'}).acct);
  assert.strictEqual(s.post({name: 'Ana', pin: '1234', acct: r.acct, data: prog(2), summary: {}, answers: []}).acct, r.acct);
});

test('v58 (Codex review #603): a report of another generation has no reporter whatever its code (another code, throttled)', () => {
  const s = seed();
  const old = s.get({name: 'Ana', pin: '1234'}).acct;
  s.post({userArchive: {from: 'Ana', into: 'Ana-old'}, token: TOK});
  s.post({name: 'Ana', pin: '5678', data: prog(1), summary: {}, answers: [ans('n1')]});
  s.post({rname: 'Ana', rpin: '1234', racct: old, reports: [rep('qb1')]});
  // Throttled: wrong codes for the name, then the old device's report.
  for (let k = 0; k < 6; k++) s.get({name: 'Ana', pin: '000' + k});
  s.post({rname: 'Ana', rpin: '1234', racct: old, reports: [rep('qb2')]});
  const row = id => s.sheets.Reports.rows.find(x => x && x[11] === id);
  assert.deepStrictEqual(
    ['qb1', 'qb2'].map(id => [row(id)[1], row(id)[2]]),
    [
      ['', 0],
      ['', 0]
    ]
  );
  assert.strictEqual(s.post({users: 1, token: TOK}).users.find(u => u.name === 'Ana').reports, 0);
});

// Fish answers logged from the very first answer, at any taxonomic level: five columns at the end of Answers, and only the replayed subject's rows (the corals') feed what the script
// computes, so a fish answer never moves a coral number.
const fishAns = (id, extra = {}) =>
  ans(id, {
    g: 't01',
    a: 't05',
    ok: 0,
    ph: 'fi464458713',
    ch: 't01 t05 t09 g:Chromis',
    s: 'fish',
    rk: 'family',
    tn: 'Damselfish',
    ta: 'Moorish Idol',
    sp: 'Pomacentrus moluccensis',
    ...extra
  });
test('v60 Answers: Subject, Rank, Taxon shown, Taxon answered, Species shown; readAnswers serves them at 17-21, after the Typed and Retyped right of v59 at 15-16', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000';
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [
      ans('f1'), // an older app: no subject, a coral genus answer
      ans('f2', {s: 'coral', rk: 'genus', ty: 'Acropra', tr: 1}),
      fishAns('f3'),
      fishAns('f4', {
        g: 'fish:genus:Chromis',
        a: 'fish:genus:Dascyllus',
        rk: 'genus',
        tn: 'Chromis',
        ta: 'Dascyllus',
        m: 'quiz-duel|fish:genus:Chromis|fish:genus:Dascyllus'
      }),
      fishAns('f5', {s: '=x', rk: 'Bad rank', tn: '=HYPERLINK("x")', sp: '+1'})
    ]
  });
  const A = s.sheets.Answers;
  assert.deepStrictEqual(
    [...A.rows[0].slice(15, 22)],
    ['Typed', 'Retyped right', 'Subject', 'Rank', 'Taxon shown', 'Taxon answered', 'Species shown']
  );
  const R = A.rows.slice(1);
  assert.deepStrictEqual(R[0].slice(17, 22), ['coral', 'genus', '', '', '']);
  assert.deepStrictEqual(R[1].slice(15, 22), ['Acropra', 1, 'coral', 'genus', '', '', '']);
  // The old entry ids an older app sends are logged as the book's families (core.js renameLogEntry).
  assert.deepStrictEqual(R[2].slice(17, 22), ['fish', 'family', 'Damselfishes', 'Moorish Idol', 'Pomacentrus moluccensis']);
  assert.deepStrictEqual(
    [R[2][2], R[2][3], R[2][11]],
    [
      'fish:family:Damselfishes',
      'fish:family:MoorishIdol',
      'fish:family:Damselfishes fish:family:MoorishIdol fish:family:Wrasses fish:genus:Chromis'
    ],
    'the units, old entry ids renamed to their families'
  );
  assert.deepStrictEqual(
    [R[3][2], R[3][3], R[3][5], R[3][18], R[3][19]],
    ['fish:genus:Chromis', 'fish:genus:Dascyllus', 'quiz-duel|fish:genus:Chromis|fish:genus:Dascyllus', 'genus', 'Chromis']
  );
  // Nothing that is not a subject id, a rank word or a name is stored (no formula either).
  assert.deepStrictEqual(R[4].slice(17, 20), ['coral', 'genus', '']);
  assert.strictEqual(R[4][21], '');
  const rows = s.post({readAnswers: 1, token: T}).rows;
  assert.ok(rows.every(r => r.length === 24));
  assert.deepStrictEqual(
    [rows[0].slice(15, 17), rows[1].slice(15, 17)],
    [
      ['', null],
      ['Acropra', 1]
    ],
    'v59 Typed and Retyped right at 15-16'
  );
  assert.deepStrictEqual(
    rows.map(r => r.slice(17, 20)),
    [
      ['coral', 'genus', ''],
      ['coral', 'genus', ''],
      ['fish', 'family', 'Damselfishes'],
      ['fish', 'genus', 'Chromis'],
      ['coral', 'genus', '']
    ]
  );
  assert.strictEqual(rows[2][21], 'Pomacentrus moluccensis');
});

// Species shown keeps the label of a species with no name yet (tools/seaslug_informal.json: Goniobranchus sp. 5), a
// digit only as the number after "sp. "; any other name with a digit is refused.
test('v170 Answers: Species shown keeps a species with no name yet (Goniobranchus sp. 5), a fish species unit (s:s091) still logs', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000';
  const slug = (id, sp) =>
    ans(id, {
      g: 'g:Goniobranchus',
      a: 'g:Goniobranchus',
      ph: 'seaslug-goniobranchus-sp5-cand-2617827',
      ch: 'g:Goniobranchus g:Hypselodoris',
      s: 'seaslug',
      rk: 'genus',
      tn: 'Goniobranchus',
      ta: 'Goniobranchus',
      sp
    });
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [
      slug('n1', 'Goniobranchus sp. 5'),
      slug('n2', 'Goniobranchus sp. 5, Goniobranchus reticulatus'),
      slug('n3', 'Goniobranchus sp. 12'),
      // still refused: a digit anywhere but the number after "sp. " that ends a name, 4 digits, no letter first
      slug('n4', 'Goniobranchus 5'),
      slug('n5', 'Goniobranchus sp. 5000'),
      slug('n6', '=Goniobranchus sp. 5'),
      slug('n7', '5 Goniobranchus sp. 5'),
      slug('n8', 'Goniobranchus sp.5'),
      slug('n9', 'Goniobranchus sp. 5x'),
      slug('n10', 'Goniobranchus sp. 5 =1+1'),
      // a fish species unit (core.js treeSpUnits: s: and the species id) and its photo's species
      fishAns('n11', {
        g: 'fish:species:s091',
        a: 'fish:species:s084',
        ch: 'fish:species:s091 fish:species:s084 fish:species:s102',
        m: 'quiz-duel|fish:species:s091|fish:species:s084',
        rk: 'species',
        tn: 'Blue-green chromis',
        ta: 'Black-axil chromis',
        sp: 'Chromis viridis'
      })
    ]
  });
  const R = s.sheets.Answers.rows.slice(1),
    row = id => R.find(r => r[7] === id);
  assert.deepStrictEqual(
    ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10'].map(id => row(id)[21]),
    ['Goniobranchus sp. 5', 'Goniobranchus sp. 5, Goniobranchus reticulatus', 'Goniobranchus sp. 12', '', '', '', '', '', '', '']
  );
  assert.deepStrictEqual(row('n1').slice(17, 22), ['seaslug', 'genus', 'Goniobranchus', 'Goniobranchus', 'Goniobranchus sp. 5']);
  assert.deepStrictEqual(
    [2, 3, 5, 11, 17, 18, 19, 20, 21].map(i => row('n11')[i]),
    [
      'fish:species:s091',
      'fish:species:s084',
      'quiz-duel|fish:species:s091|fish:species:s084',
      'fish:species:s091 fish:species:s084 fish:species:s102',
      'fish',
      'species',
      'Blue-green chromis',
      'Black-axil chromis',
      'Chromis viridis'
    ],
    'a fish species unit and its photo species, as before'
  );
  // readAnswers (the admin's Journey and Analyses) serves the rows in the tab's order, the label at 21 as it is.
  const rows = s.post({readAnswers: 1, token: T}).rows,
    srv = id => rows[R.indexOf(row(id))];
  assert.strictEqual(rows.length, R.length);
  assert.ok(rows.every(r => r.length === 24));
  assert.deepStrictEqual(srv('n1').slice(17, 22), ['seaslug', 'genus', 'Goniobranchus', 'Goniobranchus', 'Goniobranchus sp. 5']);
  assert.deepStrictEqual(
    [srv('n1')[2], srv('n1')[3], srv('n1')[6]],
    // (the sea slugs' units are logged in the scheme's spelling: their switch; the admin reads either, idin.js)
    ['seaslug:genus:Goniobranchus', 'seaslug:genus:Goniobranchus', 'seaslug-goniobranchus-sp5-cand-2617827']
  );
  assert.deepStrictEqual([srv('n4')[21], srv('n11')[2], srv('n11')[21]], ['', 'fish:species:s091', 'Chromis viridis']);
});

test('v170 Answers: every species name of the game files is kept in Species shown', () => {
  const s = loadCodeGs(),
    names = ['fish', 'seaslug'].flatMap(f =>
      require(`../${f}.json`)
        .species.map(x => x.name)
        .filter(Boolean)
    );
  assert.ok(names.includes('Goniobranchus sp. 5'));
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: names.map((sp, i) => fishAns('sn' + i, {sp}))});
  const kept = s.sheets.Answers.rows.slice(1).map(r => r[21]);
  assert.deepStrictEqual(
    names.filter((n, i) => kept[i] !== n),
    []
  );
});

test('v60: a tab from before v60 (15 columns, no cells beyond) reads the new fields as the default subject', () => {
  const s = loadCodeGs(),
    T = 'ghp_write000000000000000000';
  s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [ans('o1'), ans('o2')]});
  const A = s.sheets.Answers;
  A.rows.forEach(x => (x.length = 15));
  A.getMaxColumns = () => 15; // the real grid: a read past it throws
  const get = A.getRange;
  A.getRange = (r, c, nr, nc) => {
    if (c + (nc || 1) - 1 > A.getMaxColumns()) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
    return get(r, c, nr, nc);
  };
  A.insertColumnsAfter = (at, n) => (A.getMaxColumns = () => at + n);
  assert.deepStrictEqual(
    s.post({readAnswers: 1, token: T}).rows.map(r => r.slice(15, 22)),
    [
      ['', null, 'coral', 'genus', '', '', ''],
      ['', null, 'coral', 'genus', '', '', '']
    ]
  );
  assert.strictEqual(s.get({stats: '1'}).ok, true);
  // The next answer logged adds the columns and their header.
  s.post({name: 'Ana', pin: '1234', data: prog(2), summary: {}, answers: [fishAns('o3')], at: 1});
  assert.strictEqual(A.rows[0][17], 'Subject');
  assert.strictEqual(A.rows[3][17], 'fish');
});

test('v60: fish rows move no coral number: photo ratings, offsets, confusions, hold, replay, the admin list', () => {
  const T = 'ghp_write000000000000000000',
    coral = [...Array(30)].map((_, i) =>
      ans('c' + i, {ok: i % 3 ? 1 : 0, a: i % 3 ? 'Acropora' : 'Montipora', ch: 'Acropora Montipora', e: 0.6, th: 0})
    );
  const run = withFish => {
    const s = loadCodeGs(withData());
    const fish = withFish
      ? [...Array(40)].map((_, i) => fishAns('x' + i, {ph: 'acropora-1 fi' + i, ok: i % 2, e: 0.9, ch: 'Acropora Montipora t01'}))
      : [];
    s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: [...coral, ...fish]});
    s.post({name: 'Bea', pin: '1234', data: prog(1), summary: {}, answers: coral.map(a => ({...a, id: 'b' + a.id}))});
    const st = s.get({stats: '1'}),
      u = s.post({users: 1, token: T}).users.find(x => x.name === 'Ana'),
      g = s.get({name: 'Ana', pin: '1234', rv: 0});
    return {
      photos: st.photos,
      conf: st.conf,
      mem: st.mem,
      gd: st.gd,
      hold: g.hold,
      n: g.replay && g.replay.n,
      answers: u.answers,
      mix: u.mix
    };
  };
  const a = run(false),
    b = run(true);
  assert.deepStrictEqual(b, a);
  assert.strictEqual(a.n, 30, 'the replay counts the coral rows only');
});

// The fish units are the book's families, not the IMR entries, and the rows logged with entries are renamed once: an
// old app's entry ids are logged as families, one map per row (a Diploprion photo makes t13
// the Soapfishes, so a right answer stays right); ONCE_ fishunits renames the rows and reports logged before.
test('v69 fish units: old entry ids logged as families (one map per row), reports too, and the one-shot for the rows before', () => {
  const vm = require('vm'),
    s = loadCodeGs();
  s.post({
    name: 'Ana',
    pin: '1234',
    data: prog(1),
    summary: {},
    answers: [
      fishAns('u1', {g: 't13', a: 't13', ok: 1, ch: 't13 t01 t02 t03', tn: 'Groupers', ta: 'Groupers', sp: 'Diploprion bifasciatum'}),
      fishAns('u2', {g: 't01', a: 't13', ch: 't13 t01', m: 'quiz-duel|t01|t13', ta: 'Groupers'}),
      fishAns('u3', {
        g: 'fish:family:Soapfishes',
        a: 'fish:family:Groupers',
        ch: 'fish:family:Soapfishes fish:family:Groupers',
        tn: 'Soapfishes',
        ta: 'Groupers',
        sp: 'Diploprion bifasciatum'
      }),
      ans('u4', {s: 'coral', rk: 'genus', ty: '=1+1'})
    ]
  });
  const A = s.sheets.Answers,
    R = A.rows.slice(1),
    cols = r => [r[2], r[3], r[5], r[11], r[19], r[20]];
  assert.deepStrictEqual(cols(R[0]), [
    'fish:family:Soapfishes',
    'fish:family:Soapfishes',
    'quiz',
    'fish:family:Soapfishes fish:family:Damselfishes fish:family:Butterflyfishes fish:family:Angelfishes',
    'Soapfishes',
    'Soapfishes'
  ]);
  assert.deepStrictEqual(cols(R[1]), [
    'fish:family:Damselfishes',
    'fish:family:Groupers',
    'quiz-duel|fish:family:Damselfishes|fish:family:Groupers',
    'fish:family:Groupers fish:family:Damselfishes',
    'Damselfishes',
    'Groupers'
  ]);
  assert.deepStrictEqual(
    cols(R[2]),
    ['fish:family:Soapfishes', 'fish:family:Groupers', 'quiz', 'fish:family:Soapfishes fish:family:Groupers', 'Soapfishes', 'Groupers'],
    'new ids as they come'
  );
  assert.strictEqual(
    R[3][2],
    'coral:genus:Acropora',
    'a coral row: in the corals’ scheme as logged (step 6c), the fish’s own entries are not its business'
  );
  const typed0 = R[3][15];
  assert.strictEqual(typed0, '=1+1', 'stored as text (the apostrophe of safe_ hidden, as Sheets does)');
  // Rows logged with entry ids: put the old ids back, then the one-shot.
  [R[0][2], R[0][3], R[0][11], R[0][19], R[0][20]] = ['t13', 't13', 't13 t01 t02 t03', 'Groupers', 'Groupers'];
  [R[1][2], R[1][3], R[1][5]] = ['t01', 't13', 'quiz-duel|t01|t13'];
  s.post({rname: 'Ana', rpin: '1234', reports: [rep('r1', {g: 't13', a: 't01', fix: ''})]});
  const P = s.sheets.Reports;
  assert.deepStrictEqual(
    P.rows[1].slice(4, 6),
    ['', ''],
    'a report naming old entries: never renamed as it comes, its cells set aside (REE-256 S2)'
  );
  assert.deepStrictEqual(
    s.sheets.Events.rows
      .slice(1)
      .filter(x => x[2] === 'aside')
      .map(x => x[3]),
    ['report Expected: t13', 'report Answered: t01']
  );
  P.rows[1][4] = 't13'; // a row logged before (the one-shot's own case)
  assert.strictEqual(
    vm.runInContext('ONCE_.fishunits()', s.ctx),
    'units renamed (fish entries → families): Answers 2 fish rows, Reports 1 cell'
  );
  // (the one-shot goes through renameLogEntry: the Answers rows come out in the scheme; the Reports tab keeps the ids before it,
  // as the admin reads them)
  assert.deepStrictEqual(cols(R[0]), [
    'fish:family:Soapfishes',
    'fish:family:Soapfishes',
    'quiz',
    'fish:family:Soapfishes fish:family:Damselfishes fish:family:Butterflyfishes fish:family:Angelfishes',
    'Soapfishes',
    'Soapfishes'
  ]);
  assert.deepStrictEqual(cols(R[1]).slice(0, 3), [
    'fish:family:Damselfishes',
    'fish:family:Groupers',
    'quiz-duel|fish:family:Damselfishes|fish:family:Groupers'
  ]);
  assert.strictEqual(P.rows[1][4], 'f:Groupers');
  assert.strictEqual(R[3][2], 'coral:genus:Acropora');
  assert.strictEqual(R[3][15], typed0, 'a typed answer kept as it was stored (only the renamed columns are written: Codex review #654)');
  assert.strictEqual(
    vm.runInContext('ONCE_.fishunits()', s.ctx),
    'units renamed (fish entries → families): Answers 0 fish rows, Reports 0 cells'
  );
});

test("v81: the load and save replies carry the Notes tab's card lines (notes_), Pierre's text never in the repo", () => {
  const s = loadCodeGs(withData());
  // No Notes tab: an empty object.
  const r0 = s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: []});
  assert.deepStrictEqual(r0.notes, {});
  const N = s.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Notes');
  N.appendRow(['Key', 'Text']);
  N.appendRow(['card.rv8.ps', 'PS: thanks to a player who asked the right question.']);
  N.appendRow(['private', 'not a card line: never served']);
  N.appendRow(['card.bad key', 'a key with a space: never served']);
  N.appendRow(['card.long', 'x'.repeat(400)]);
  const want = {'card.rv8.ps': 'PS: thanks to a player who asked the right question.', 'card.long': 'x'.repeat(300)};
  assert.deepStrictEqual(s.post({name: 'Ana', pin: '1234', data: prog(1), summary: {}, answers: []}).notes, want);
  assert.deepStrictEqual(s.get({name: 'Ana', pin: '1234'}).notes, want);
  // The card's PS key is the one rules version 9's apology reads (core.js RV_SORRY ps).
  assert.ok(C.RV_SORRY.ps in want);
});
