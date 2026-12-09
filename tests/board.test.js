require('./slot.js').testGuard();
// The leaderboard recalculated with today's rules (rule D8: recalculated with progress, even for players who do not
// reconnect): a player whose
// saved copy applied an older rules version of a subject is ranked on that subject's board by the progress their app
// will hold once it adopts the replay of their log (core.js replayAdopted), from the replay kept in the Replayed tab
// (made ahead by the 15-minute trigger, Code.gs boardWarm_); a player up to date keeps their saved values. Made-up names.
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const {loadCodeGs, madeBefore} = require('./gas.js');
const C = require('../core.js');

const ROOT = path.join(__dirname, '..'),
  CODE = fs.readFileSync(path.join(ROOT, 'tools', 'sync', 'Code.gs'), 'utf8'),
  DJSON = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'),
  FJSON = fs.readFileSync(path.join(ROOT, 'fish.json'), 'utf8'),
  SJSON = fs.readFileSync(path.join(ROOT, 'seaslug.json'), 'utf8'),
  CJSON = fs.readFileSync(path.join(ROOT, 'curation.json'), 'utf8'),
  TOK = 'ghp_write000000000000000000';
const resp = (code, body) => ({
  getResponseCode: () => code,
  getContentText: () => (typeof body === 'string' ? body : JSON.stringify(body))
});
// data.json and fish.json from GitHub (counted), and the script itself at the same version: autoUpdate finds itself up
// to date and runs the leaderboard's replays (boardWarm_).
// hook.data: run at the first fetch of data.json (inside the first coral replay the trigger makes, outside the lock).
const withAll = (n = {data: 0, fish: 0, seaslug: 0}, hook = {}) => ({
  n,
  fetch: url =>
    /\/main\/data\.json$/.test(url)
      ? (n.data++ || !hook.data || hook.data(), resp(200, DJSON))
      : /\/main\/fish\.json$/.test(url)
        ? (n.fish++, resp(200, FJSON))
        : /\/main\/seaslug\.json$/.test(url) // the sea slugs' replay units (core.js SUBJECTS seaslug replayed file)
          ? ((n.seaslug = (n.seaslug || 0) + 1), resp(200, SJSON))
          : /\/main\/curation\.json$/.test(url) // the content editor's structure the fish replay applies (Code.gs subjCur_)
            ? resp(200, CJSON)
            : /\/release\/tools\/sync\/Code\.gs/.test(url) // the script installs from the release branch (rule D3)
              ? resp(200, CODE)
              : /\/release\/tools\/sync\/appsscript\.json/.test(url)
                ? resp(200, '{}')
                : null
});
const ans = (id, x) => ({id, t: '2026-11-01T00:00:00Z', g: 'Acropora', a: 'Acropora', ok: 1, m: 'quiz', ph: 'acropora-1', ...x});
// Coral answers, 1 in 4 a mix-up with Montipora.
const qa = (id, i) =>
  ans(id, {
    t: new Date(Date.UTC(2026, 10, 3, 6, 0, i)).toISOString(),
    a: i % 4 === 3 ? 'Montipora' : 'Acropora',
    ok: i % 4 === 3 ? 0 : 1,
    ph: 'acropora-wide-' + (i % 5),
    ch: 'Acropora Montipora Porites Pocillopora',
    e: 0.8,
    th: 1
  });
// Fish answers as the app logs them, 1 in 3 a mix-up with the butterflyfishes.
const fa = (id, i) =>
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
    sc: {d: 0, r: 1}
  });
// Sea slug answers as the app logs them (its genera from the start: rk genus), 1 in 3 a mix-up with a sibling genus.
const sa = (id, i) =>
  ans(id, {
    t: new Date(Date.UTC(2026, 10, 17, 6, 0, i)).toISOString(),
    s: 'seaslug',
    rk: 'genus',
    g: 'g:Chromodoris',
    a: i % 3 === 2 ? 'g:Hypselodoris' : 'g:Chromodoris',
    ok: i % 3 === 2 ? 0 : 1,
    m: 'quiz|c',
    ph: 'seaslug-' + (100 + (i % 4)),
    ch: 'g:Chromodoris g:Hypselodoris g:Goniobranchus g:Glossodoris',
    e: 0.8,
    th: 1,
    sc: {d: 0, r: 1}
  });
const GENERA = {Acropora: 'mid', Montipora: 'new', Porites: 'new', Pocillopora: 'new'},
  // The corals' board units: the script's own scale over data.json (Code.gs scale_, core.js gameOf: the "By genus"
  // columns, whatever genera the summary names).
  CLIST = C.gameOf(JSON.parse(DJSON)),
  FUNITS = ['f:Damselfishes', 'f:Butterflyfishes', 'f:Angelfishes', 'f:Wrasses'],
  SUNITS = ['g:Chromodoris', 'g:Hypselodoris', 'g:Goniobranchus', 'g:Glossodoris'];
// Each subject with a leaderboard and rules versions, its fixtures: its saved progress key, a saved copy whose bars the
// replay of its answers moves, those answers, the summary that sends its board's units, the units its % is over.
const FIX = {
  coral: {
    saved: {Acropora: {ok: 9, ko: 0, h: '111111111', pg: 0.95}, '~level': {ok: 260, ko: 0, th: 2.5}},
    answers: n => Array.from({length: 12}, (_, i) => qa(n + i, i)),
    summary: {genera: GENERA, board: 1},
    units: CLIST
  },
  fish: {
    saved: {'f:Damselfishes': {ok: 1, ko: 0, h: '1', pg: 0.1}, 'f:Angelfishes': {ok: 1, ko: 0, h: '1', pg: 0.2}},
    answers: n => Array.from({length: 9}, (_, i) => fa(n + i, i)),
    summary: {board: 1, boards: {fish: FUNITS}},
    units: FUNITS
  },
  seaslug: {
    saved: {'g:Chromodoris': {ok: 1, ko: 0, h: '1', pg: 0.1}, 'g:Glossodoris': {ok: 1, ko: 0, h: '1', pg: 0.2}},
    answers: n => Array.from({length: 9}, (_, i) => sa(n + i, i)),
    summary: {board: 1, boards: {seaslug: SUNITS}},
    units: SUNITS
  }
};
const BOARDED = C.SUBJECTS.filter(S => S.board && C.rvsOf(S.id).length);
// A player's saved data: each subject's progress, and the rules version each applied (rv: {subject: version}; none: 0).
const dataOf = (P, rv = {}) =>
  Object.fromEntries(
    BOARDED.flatMap(S => [
      [C.subjKey(S.id, 'progress'), JSON.stringify(P[S.id] || {})],
      ...(rv[S.id] !== undefined ? [[C.subjKey(S.id, 'rv'), JSON.stringify(rv[S.id])]] : [])
    ])
  );
const allSaved = () => Object.fromEntries(BOARDED.map(S => [S.id, FIX[S.id].saved]));
// A player saved with an app that asks for no replay (no rv): their answers logged, their copy as sent.
function play(s, name, pin, rv, extra = {}) {
  // Answer ids from a hash of the name: an id holding "__proto__" is refused when logged (Code.gs protoWord_), and the log
  // is the only reference (rule D9), so such a player would have no answer at all. Short: the sheet keeps an id's first 20
  // characters and logs each once (Code.gs newIds_), so two answers whose ids share them would be one.
  const id = C.hash53(name.toLowerCase()).slice(0, 6),
    answers = BOARDED.flatMap(S => FIX[S.id].answers('p' + id + S.id));
  // each subject's board units joined (boards: {subject: units})
  const summary = Object.assign({}, ...BOARDED.map(S => FIX[S.id].summary), extra, {
    boards: Object.assign({}, ...BOARDED.map(S => FIX[S.id].summary.boards || {}))
  });
  const r = s.post({name, pin, data: dataOf(allSaved(), rv), summary, answers});
  assert.ok(r.ok && !r.replay && !r.replays, JSON.stringify(r).slice(0, 200));
}
const tabOf = sid => (sid === C.replaySubject() ? 'Replayed' : 'Replayed ' + C.subjectOf(sid).name);
const keptOf = (s, sid, name) => {
  const row = (s.sheets[tabOf(sid)] || {rows: []}).rows.find(r => String(r[0]).toLowerCase() === name.toLowerCase());
  if (!row) return null;
  const o = JSON.parse(row.slice(5).join(''));
  return o && o.F ? o.P : o;
};
// What the player's app will show once it adopts the kept replay: core.js replayAdopted over the saved copy.
// The fixtures as the sheet keeps them: a subject switched to the id scheme has its saved progress and units in it.
const keptFix = S => ({saved: C.renameUnits(S, FIX[S.id].saved), units: FIX[S.id].units.map(u => C.unitIn(S, u))});
const shown = (s, S, name, top = C.rvOf(S.id)) => {
  const K = keptFix(S),
    M = C.replayAdopted(keptOf(s, S.id, name), K.saved, top),
    L = M['~level'];
  return [name, C.pctOf(M, K.units), L && (L.ok || 0) + (L.ko || 0) >= 200 ? L.th : null];
};
const savedRow = (S, name) => {
  const K = keptFix(S),
    P = K.saved,
    L = P['~level'];
  return [name, C.pctOf(P, K.units), L && L.ok + L.ko >= 200 ? L.th : null];
};
const board = (s, S) => s.get({board: '1', s: S.id}).rows;
const clearBoards = s => Object.keys(s.cache).forEach(k => /^board15:/.test(k) && delete s.cache[k]);

test('every subject with a leaderboard and rules versions has its fixtures here (a new one must be checked too)', () => {
  assert.ok(BOARDED.length >= 2, BOARDED.map(S => S.id).join());
  BOARDED.forEach(S => assert.ok(FIX[S.id], 'fixtures for ' + S.id));
  // A subject whose progress the sheet replays has rules versions, so its board follows them (rule D8).
  C.SUBJECTS.filter(S => S.board && (S.replay || S.replayed)).forEach(S => assert.ok(C.rvsOf(S.id).length, S.id));
});

test('a player behind the rules: every board shows the replayed progress and level once the trigger made the replay', () => {
  const f = withAll(),
    s = loadCodeGs({fetch: f.fetch});
  play(s, 'Ana', '1234', {}); // behind every subject's rules (no version applied)
  play(s, 'Ben', '1111', Object.fromEntries(BOARDED.map(S => [S.id, C.rvOf(S.id)]))); // up to date
  // Before the trigger: nothing replayed yet, the saved copies as saved; the board fetches nothing and replays nothing.
  const n0 = s.fetched.length;
  BOARDED.forEach(S => {
    assert.deepStrictEqual(
      board(s, S).sort((a, b) => (a[0] < b[0] ? -1 : 1)),
      [savedRow(S, 'Ana'), savedRow(S, 'Ben')]
    );
    assert.ok(!s.sheets[tabOf(S.id)], 'no replay made by the board');
  });
  assert.strictEqual(s.fetched.length, n0, 'the board fetches nothing');
  // The 15-minute trigger, the script up to date: Ana's replays made (one per subject), Ben's not.
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  BOARDED.forEach(S => {
    assert.deepStrictEqual(
      s.sheets[tabOf(S.id)].rows.slice(1).map(r => [r[0], r[1]]),
      [['Ana', C.rvOf(S.id)]]
    );
    const rows = board(s, S),
      ana = rows.find(r => r[0] === 'Ana'),
      want = shown(s, S, 'Ana');
    assert.deepStrictEqual(ana, want, S.id + ': the replayed progress and level, as her app will hold them');
    assert.notDeepStrictEqual(ana, savedRow(S, 'Ana'), S.id + ': the replay moved her');
    assert.deepStrictEqual(
      rows.find(r => r[0] === 'Ben'),
      savedRow(S, 'Ben'),
      S.id + ': up to date, his saved values'
    );
  });
  const log = () => s.sheets['Deploy log'].rows.filter(r => /^leaderboard/.test(String(r[1])));
  assert.strictEqual(log().length, 1);
  assert.match(String(log()[0][1]), new RegExp('^leaderboard: ' + BOARDED.length + ' replays made'));
  // Reused while the rules, rows and reset are the same: the next run makes none, and the board reads the record kept.
  s.ctx.autoUpdate();
  assert.strictEqual(log().length, 1, 'nothing made again');
  // The very record her app gets at her next sync (Code.gs replay_ reuses it): the board shows what she will see.
  // (an app that holds the sea slugs in the scheme says so: idform, and gets the record as the sheet keeps it)
  const g = s.get({
    name: 'Ana',
    pin: '1234',
    rv: '0',
    idform: C.idSwitchedList().join(','),
    ...Object.fromEntries(BOARDED.filter(S => !S.replay).map(S => ['rv_' + S.id, '0']))
  });
  BOARDED.forEach(S => {
    const rp = S.replay ? g.replay : g.replays[S.id];
    assert.deepStrictEqual(rp.rec, keptOf(s, S.id, 'Ana'), S.id + ': her sync reuses the record the board ranked her by');
    assert.strictEqual(s.sheets[tabOf(S.id)].rows.length, 2, 'still one row');
  });
});

test('the fish board: the replay of the log as the app adopts it, no floor (Q330): a saved bar above the log comes down', () => {
  const S = C.subjectOf('fish');
  const f = withAll(),
    s = loadCodeGs({fetch: f.fetch});
  play(s, 'Ana', '1234', {});
  s.ctx.autoUpdate();
  // (the fish are kept and computed in the id scheme, step 6b: the fixtures as the sheet keeps them, keptFix)
  const K = keptFix(S),
    high = K.saved,
    rec = C.replayProgress(
      FIX.fish.answers('anafish').map(a => C.logRow(C.renameLogEntry(S, a), 'ana')),
      // the variant table the sheet made and keeps (Code.gs subjVar_, from the cache: nothing fetched again)
      {
        gen: C.treeReplayGen(C.idsOfFile(JSON.parse(FJSON), 'fish.json')),
        vars: s.ctx.subjVar_('fish'),
        // the player state under the fish's rules in force (FISH_RVS 12), in the form the sheet keeps (tests/stm.stub.js)
        state: require('./stm.stub.js').sheetState('fish', [JSON.parse(FJSON)], null)
      }
    ).ana.P,
    M = C.replayAdopted(rec, high, C.rvOf('fish'));
  assert.deepStrictEqual(keptOf(s, 'fish', 'Ana'), rec, "the sheet's replay, not floored");
  assert.deepStrictEqual(board(s, S), [['Ana', C.pctOf(M, K.units), null]]);
  // A unit the log has no answer on, with answers saved (the Angelfishes): its answers go (rule D9).
  K.units.filter(u => high[u] && !rec[u] && (high[u].ok || high[u].ko)).forEach(u => assert.ok(!M[u], u));
});

// "Learned" asks each variant group (a fish rules version): the sheet's replay
// decides from the answer log (rule D9) with the variant table it makes (Code.gs subjVar_, core.js treeVarTable), so the
// fish board follows for every player at once (rule D8), whoever never reconnects.
test('Learned and the variant groups on the fish board: a mark without each group right in the log goes, for every player at once', () => {
  const S = C.subjectOf('fish'),
    f = withAll(),
    s = loadCodeGs({fetch: f.fetch}),
    K = keptFix(S), // (the fish are kept and computed in the id scheme, step 6b)
    D = C.unitIn(S, 'f:Damselfishes'),
    T = s.ctx.subjVar_('fish'),
    U = T[D],
    juv = U.v.find(x => x[1] !== 'ph')[0],
    phs = U.v.find(x => x[1] === 'ph')[0],
    at = Date.UTC(2026, 10, 8), // learned after every answer of the log: no miss after it takes the mark (replayedOf lm)
    learned = {...FIX.fish.saved, 'f:Damselfishes': {...FIX.fish.saved['f:Damselfishes'], mx: at}}, // as an app sends it
    learnedK = C.renameUnits(S, learned), // as the sheet keeps it
    // Ana's answers on photos with no variant; Ben's the same, his first two right ones on a juvenile and a male photo.
    send = (name, pin, A) => {
      const r = s.post({
        name,
        pin,
        data: dataOf({...allSaved(), fish: learned}, {fish: C.rvOf('fish') - 1}),
        summary: FIX.fish.summary,
        answers: A
      });
      assert.ok(r.ok, JSON.stringify(r).slice(0, 200));
    };
  assert.deepStrictEqual(C.varLeftOf(U, 1, {}), ['juv', 'ph'], 'the Damselfishes have both groups');
  send('Ana', '1234', FIX.fish.answers('anafish'));
  send(
    'Ben',
    '1111',
    FIX.fish.answers('benfish').map((a, i) => (i < 2 ? {...a, ph: i ? phs : juv} : a))
  );
  // Before the trigger: both learned on the board, as their saved copies (behind the current fish rules) say.
  const pct = P => C.pctOf(P, K.units);
  assert.deepStrictEqual(
    board(s, S).map(r => r[1]),
    [pct(learnedK), pct(learnedK)]
  );
  // The trigger makes the replays: neither player reconnects.
  s.ctx.autoUpdate();
  clearBoards(s);
  const M = name => C.replayAdopted(keptOf(s, 'fish', name), learnedK, C.rvOf('fish')),
    rows = Object.fromEntries(board(s, S).map(r => [r[0], r[1]]));
  assert.deepStrictEqual(keptOf(s, 'fish', 'Ana')[D].vl, ['juv', 'ph'], 'no group right in her log');
  assert.ok(!M('Ana')[D].mx, 'Ana: the mark taken away by the replay');
  assert.deepStrictEqual(
    M('Ana')[D].ex,
    {k: C.MX_EXAM.n, t: C.MX_EXAM.typed, v: [], ts: at, at: 0},
    'her exam kept as passed but for the groups'
  );
  assert.strictEqual(rows.Ana, pct(M('Ana')), 'her board follows without her reconnecting');
  assert.ok(!('vl' in keptOf(s, 'fish', 'Ben')[D]), 'each group right in his log');
  assert.strictEqual(M('Ben')[D].mx, at, 'Ben keeps his mark');
  assert.strictEqual(rows.Ben, pct(M('Ben')));
  // The same answers but for the photos: only her learned mark makes the difference.
  assert.strictEqual(M('Ben')[D].ok, M('Ana')[D].ok);
  assert.ok(rows.Ana < rows.Ben, `Ana ${rows.Ana} under Ben ${rows.Ben}`);
});

test('the opt-out, an admin hide and an archive hold on every board; such a player gets no replay made', () => {
  const f = withAll(),
    s = loadCodeGs({fetch: f.fetch});
  play(s, 'Ana', '1234', {});
  play(s, 'Ana B', '5678', {}, {board: 0}); // opted out
  play(s, 'Cy', '2222', {});
  play(s, 'Dee', '3333', {});
  s.post({userBoard: 'Cy', hide: true, token: TOK});
  s.post({userArchive: {from: 'Dee', into: 'Dee-old'}, token: TOK});
  s.ctx.autoUpdate();
  BOARDED.forEach(S => {
    assert.deepStrictEqual(
      board(s, S).map(r => r[0]),
      ['Ana']
    );
    assert.deepStrictEqual(
      s.sheets[tabOf(S.id)].rows.slice(1).map(r => r[0]),
      ['Ana'],
      'replays made for listed players only'
    );
  });
});

test('no heavy work under the script lock: the replays are made outside it, written only when it is free', () => {
  const f = withAll(),
    s = loadCodeGs({fetch: f.fetch});
  play(s, 'Ana', '1234', {});
  // The one-shot migrations done long ago, as on the live sheet (each takes the lock: Code.gs once_).
  vm.runInContext('Object.keys(ONCE_)', s.ctx).forEach(k => (s.props['ONCE_' + k] = '1'));
  s.lock.busy = true; // another request holds the lock for the whole run
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  assert.ok(f.n.data >= 1 && f.n.fish >= 1, 'the units fetched, the replays made, with the lock held elsewhere');
  BOARDED.forEach(S => assert.ok(!s.sheets[tabOf(S.id)] || s.sheets[tabOf(S.id)].getLastRow() < 2, 'nothing written'));
  // The board itself takes no lock: it answers while the lock is busy, with the saved copies.
  BOARDED.forEach(S => assert.deepStrictEqual(board(s, S), [savedRow(S, 'Ana')]));
  s.lock.busy = false;
  clearBoards(s);
  s.ctx.autoUpdate();
  BOARDED.forEach(S => assert.deepStrictEqual(board(s, S), [shown(s, S, 'Ana')]));
});

test('the board reads the record kept, cached 5 minutes; a record of another rules version, row count or reset is not read', () => {
  const f = withAll(),
    s = loadCodeGs({fetch: f.fetch});
  play(s, 'Ana', '1234', {});
  s.ctx.autoUpdate();
  const S = C.subjectOf(C.replaySubject()),
    T = s.sheets.Replayed,
    // The record kept, a learned Acropora in it (its level kept: a replay with answers always has one).
    // (the record is kept in the form the sheet keeps the corals' units in, the scheme's: step 6c)
    mark = {...JSON.parse(T.rows[1].slice(5).join('')), 'coral:genus:Acropora': {ok: 30, ko: 0, mx: 1}};
  T.rows[1][5] = JSON.stringify(mark);
  assert.deepStrictEqual(
    board(s, S),
    [shown(s, S, 'Ana')].map(r => [r[0], r[1], r[2]]),
    'cached: as before'
  );
  clearBoards(s);
  const M = C.replayAdopted(mark, C.renameUnits(S, FIX.coral.saved), C.RV);
  assert.deepStrictEqual(
    board(s, S)[0][1],
    C.pctOf(
      M,
      CLIST.map(id => C.idUp(id, 'coral'))
    ),
    'the record kept, as the app adopts it'
  );
  // Another row count (an answer logged since without a replay adopted): not read, the saved copy until the next run.
  T.rows[1][2] = 99;
  clearBoards(s);
  assert.deepStrictEqual(board(s, S), [savedRow(S, 'Ana')]);
  T.rows[1][2] = 12;
  T.rows[1][1] = C.RV - 1;
  clearBoards(s);
  assert.deepStrictEqual(board(s, S), [savedRow(S, 'Ana')], 'another rules version: not read');
  // The next run makes it again under today's rules.
  s.ctx.autoUpdate();
  assert.strictEqual(T.rows[1][1], C.RV);
  assert.notDeepStrictEqual(board(s, S), [savedRow(S, 'Ana')]);
});

// Rule D8: a new rules version of any subject (its RVS, FISH_RVS, a future subject's rvs) reaches its board for every
// player at once, through the same trigger, with nothing to add per subject or per version.
test('a new rules version of any subject leaves no board stale: the players up to date before it are replayed under it', () => {
  BOARDED.forEach(S => {
    const f = withAll(),
      s = loadCodeGs({fetch: f.fetch}),
      top = C.rvOf(S.id);
    play(s, 'Ben', '1111', Object.fromEntries(BOARDED.map(X => [X.id, C.rvOf(X.id)]))); // up to date
    s.ctx.autoUpdate();
    assert.deepStrictEqual(board(s, S), [savedRow(S, 'Ben')], S.id + ': up to date, nothing replayed');
    assert.ok(!s.sheets[tabOf(S.id)]);
    // A new rules version of this subject only, appended as rule D5 says (core.js rvsOf: the list the app and the script read).
    vm.runInContext(`CORE_.rvsOf(${JSON.stringify(S.id)}).push({v: ${top + 1}, at: '2026-11-09', why: 'test', msg: CORE_.RV_CARD})`, s.ctx);
    assert.strictEqual(vm.runInContext(`CORE_.rvOf(${JSON.stringify(S.id)})`, s.ctx), top + 1);
    clearBoards(s);
    s.ctx.autoUpdate();
    assert.deepStrictEqual(
      s.sheets[tabOf(S.id)].rows.slice(1).map(r => [r[0], r[1]]),
      [['Ben', top + 1]],
      S.id + ': replayed under the new version'
    );
    assert.deepStrictEqual(board(s, S), [shown(s, S, 'Ben', top + 1)], S.id + ': the board follows it');
    assert.notDeepStrictEqual(board(s, S), [savedRow(S, 'Ben')]);
    // The other subjects' boards: their players still up to date, as saved.
    BOARDED.filter(X => X !== S).forEach(X => assert.deepStrictEqual(board(s, X), [savedRow(X, 'Ben')], X.id));
  });
});

// Rule D7: a replay made outside the lock while the account is deleted never brings its rows back.
test('an account deleted while the trigger replays it: none of its replays written, the other players still are', () => {
  const hook = {},
    f = withAll(undefined, hook),
    s = loadCodeGs({fetch: f.fetch});
  play(s, 'Ana', '1234', {});
  play(s, 'Ben', '1111', {});
  f.n.data = 0; // the saves read data.json too (their "By genus" columns, Code.gs scale_): counted from the trigger on
  hook.data = () => assert.ok(s.post({selfDelete: 1, dname: 'Ana', dpin: '1234'}).deleted, 'deleted mid-run');
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  // data.json read in the run for the corals' units (the delete runs at that first read, inside the replay) and for the
  // photo records the player state reads under the rules in force (statePm_)
  assert.strictEqual(f.n.data, 2, 'the delete ran inside the replay');
  BOARDED.forEach(S => {
    assert.deepStrictEqual(
      s.sheets[tabOf(S.id)].rows.slice(1).map(r => r[0]),
      ['Ben'],
      S.id + ': nothing of the deleted account'
    );
    assert.deepStrictEqual(board(s, S), [shown(s, S, 'Ben')]);
  });
  assert.ok(!s.sheets.Answers.rows.some(r => r[0] === 'Ana'));
});

test('answers logged while the trigger replays: that replay dropped, made again over them at the next run', () => {
  const hook = {},
    f = withAll(undefined, hook),
    s = loadCodeGs({fetch: f.fetch}),
    S = C.subjectOf(C.replaySubject());
  play(s, 'Ana', '1234', {});
  // The answer comes in while the trigger makes the first coral replay, outside the lock: from step 8 of the design note
  // the coral units are made before the replays (subjStRefresh_ reads data.json under the content editor's pairs), so the
  // replay itself is where it comes, not data.json's fetch.
  const mk = s.ctx.rplMake_;
  let late = false;
  s.ctx.rplMake_ = (...a) => {
    if (!late && a[4] === S.id) {
      late = true;
      assert.ok(s.post({name: 'Ana', pin: '1234', data: dataOf(allSaved()), summary: {}, at: 1, answers: [qa('late', 40)]}).log);
    }
    return mk(...a);
  };
  s.ctx.autoUpdate();
  assert.ok(late, 'the answer came in during the replay');
  assert.ok(!s.sheets.Replayed || !s.sheets.Replayed.rows.slice(1).some(r => r[0] === 'Ana'), 'made over 12 rows, 13 now: not written');
  s.ctx.autoUpdate();
  assert.deepStrictEqual(
    s.sheets.Replayed.rows.slice(1).map(r => [r[0], r[2]]),
    [['Ana', 13]]
  );
  clearBoards(s);
  assert.deepStrictEqual(board(s, S), [shown(s, S, 'Ana')]);
});

// A player named after a member of Object.prototype is an entry like any other.
test('players named constructor, __proto__, toString: every board served, their replays made', () => {
  const f = withAll(),
    s = loadCodeGs({fetch: f.fetch}),
    names = ['constructor', '__proto__', 'toString', 'hasOwnProperty'];
  madeBefore(s, () => names.forEach((n, i) => play(s, n, String(2000 + i), {}))); // accounts from before the refusal of reserved names
  play(s, 'Ben', '1111', Object.fromEntries(BOARDED.map(S => [S.id, C.rvOf(S.id)])));
  BOARDED.forEach(S => assert.strictEqual(board(s, S).length, names.length + 1, S.id + ': served before the trigger'));
  assert.match(s.ctx.autoUpdate(), /^up to date/);
  BOARDED.forEach(S => {
    assert.deepStrictEqual(
      s.sheets[tabOf(S.id)].rows
        .slice(1)
        .map(r => r[0])
        .sort(),
      [...names].sort(),
      S.id + ': each replayed'
    );
    const rows = board(s, S);
    names.forEach(n =>
      assert.deepStrictEqual(
        rows.find(r => r[0] === n),
        shown(s, S, n),
        S.id + ' ' + n
      )
    );
    assert.deepStrictEqual(
      rows.find(r => r[0] === 'Ben'),
      savedRow(S, 'Ben')
    );
  });
});

// One-engine step 9 (docs/reviews/2026-11-19-one-engine-audit.md §3, rule S1): one replay path and one leaderboard path
// in the sync script for every subject. Each subject differs only by what it declares: its rows, units, rules versions
// and Replayed tab (SUBJECTS replayed tab), its pooled statistics (SUBJECTS offsets), and, for the save summary's subject
// (the subject of the unprefixed fields, replay), the "By genus" columns and Progress column (the one exception the S1
// test lists, tests/subject-neutral.test.js ALLOWED).
const fnOf = name => {
  const i = CODE.indexOf('\nfunction ' + name + '(');
  assert.ok(i > 0, name);
  return CODE.slice(i, CODE.indexOf('\n}\n', i));
};
test('one replay path and one leaderboard path in the sync script: no test on a subject in the replay, one declared in the board', () => {
  for (const f of ['replay_', 'rplMine_', 'rplMake_', 'boardRpl_', 'board_', 'boardWarm_'])
    assert.doesNotMatch(fnOf(f), /replaySubject\(\)|SUBJECTS\.find\(|\b(main|first)\s*=[^=]/, f);
  for (const f of ['replay_', 'rplMine_', 'rplMake_', 'boardRpl_', 'boardWarm_']) assert.doesNotMatch(fnOf(f), /sumSubj_/, f);
  assert.deepStrictEqual(fnOf('board_').match(/sumSubj_\(\)/g), ['sumSubj_()'], 'board_: the save summary subject, once');
  const s = loadCodeGs({fetch: withAll().fetch}),
    run = code => JSON.parse(vm.runInContext('JSON.stringify(' + code + ')', s.ctx));
  // Each subject's Replayed tab: the one it declares (the corals', named before there was another), else its name's.
  const tabs = C.SUBJECTS.filter(S => S.replay || S.replayed).map(S => [S.id, (S.replayed && S.replayed.tab) || 'Replayed ' + S.name]);
  assert.deepStrictEqual(run('holdSubjects_().map(id => [id, rplTab_(id)])'), tabs);
  assert.strictEqual(run('rplTab_(CORE_.replaySubject())'), 'Replayed', 'the corals keep their tab (REE-256 question D)');
  assert.deepStrictEqual(
    run('rplTabs_()'),
    tabs.map(t => t[1])
  );
  // The save summary is the subject of the app's syncSummary (sync.js: the first subject with a board).
  assert.match(
    fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8'),
    /function syncSummary\(\) \{\n {2}const B = SUBJECTS\.find\(x => x\.board\);/
  );
  assert.strictEqual(run('sumSubj_()'), C.SUBJECTS.find(x => x.board).id);
  // Each board cached under its own key.
  assert.deepStrictEqual(
    BOARDED.map(S => run(`boardCache_(CORE_.subjectOf('${S.id}'))`)),
    BOARDED.map(S => 'board15:' + S.id)
  );
});

test('the replay reads pooled statistics for a subject with offsets only, its own', () => {
  const s = loadCodeGs({fetch: withAll().fetch}),
    run = code => vm.runInContext(code, s.ctx);
  play(s, 'Ana', '1234', {});
  // The pooled statistics the replay asks for, by subject (statsServed_, then stats_ while there is no snapshot).
  run(
    '__asked = []; const __st = stats_; statsServed_ = sid => (__asked.push(sid), null); stats_ = (read, sid) => (__asked.push(sid), __st(read, sid));'
  );
  const got = {};
  BOARDED.forEach(S => {
    run('__asked.length = 0');
    const rp = s.ctx.replay_('Ana', 0, 0, NaN, null, S.id, undefined);
    assert.ok(rp && rp.n > 0 && Object.keys(rp.rec).length, S.id + ': replayed');
    got[S.id] = JSON.parse(run('JSON.stringify(__asked)'));
  });
  assert.deepStrictEqual(
    got,
    Object.fromEntries(BOARDED.map(S => [S.id, S.offsets ? [S.id, S.id] : []])),
    'its own pooled statistics, for a subject with offsets only'
  );
  // Planted: the same replay without the offsets reads none and gives another record (what the parameter switches).
  const R = C.SUBJECTS.find(S => S.offsets);
  run('dropHold_(""); __asked.length = 0');
  s.sheets[tabOf(R.id)].rows.splice(1);
  const on = s.ctx.replay_('Ana', 0, 0, NaN, null, R.id, undefined).rec;
  run(`CORE_.subjectOf('${R.id}').offsets = false; __asked.length = 0`);
  s.sheets[tabOf(R.id)].rows.splice(1);
  const off = s.ctx.replay_('Ana', 0, 0, NaN, null, R.id, undefined).rec;
  assert.strictEqual(run('__asked.length'), 0, 'none asked');
  assert.notDeepStrictEqual(off, on, 'the pooled statistics move the record');
});

// The sea slugs' score tree in the sheet (docs/decisions/2026-12-04-seaslug-score-tree-core.md), through the paths the fish
// use, none of them naming a subject: the sheet makes it from seaslug.json (SUBJECTS seaslug replayed tree, Code.gs subjRpl_);
// while the apps send the board their genera (no app has a sea slug tree yet), it ranks by the genera's mean, as before; once
// an app sends a tree, by the tree the sheet makes, and a list from an older app never replaces it (boardUnitsSave_, board_).
test('the sea slugs: the board ranks by the genera sent, then by the tree the sheet makes once an app sends one', () => {
  const S = C.subjectOf('seaslug'),
    f = withAll(),
    s = loadCodeGs({fetch: f.fetch}),
    T = C.treeBoardTree(C.contentApply(S, C.idsOfFile(JSON.parse(SJSON), 'seaslug.json'), JSON.parse(CJSON)), 'genus'),
    // two genera learned, and one species of the first by its scientific name
    P = {'g:Chromodoris': {ok: 9, ko: 0, mx: 1}, 'g:Hypselodoris': {ok: 9, ko: 0, mx: 1}, 'sci:s119434': {ok: 9, ko: 0, mx: 1}},
    K = C.renameUnits(S, P),
    data = dataOf({seaslug: P}, Object.fromEntries(BOARDED.map(x => [x.id, C.rvOf(x.id)]))),
    save = b => s.post({name: 'Ana', pin: '1234', data, summary: {board: 1, boards: {seaslug: b}}, answers: []}),
    pct = () => (clearBoards(s), board(s, S).find(r => r[0] === 'Ana')[1]),
    mean = C.pctOf(
      K,
      SUNITS.map(u => C.unitIn(S, u))
    ),
    tree = C.treeScore(K, T, S.score).pct;
  assert.ok(K['seaslug:sciname:s119434'] && T.f.length === 78 && T.s.length === 206, 'the tree in the ids the sheet keeps');
  assert.notStrictEqual(mean, tree);
  // Today's apps: the genera, by their mean; the sheet holds no tree for them (bt '').
  let r = save(SUNITS);
  assert.ok(r.ok && !r.replays, JSON.stringify(r).slice(0, 200));
  assert.strictEqual(r.bt.seaslug, '');
  assert.strictEqual(pct(), mean);
  // The 15-minute trigger makes the sheet's tree from seaslug.json: the board stays on the genera the apps send.
  const n0 = f.n.seaslug;
  s.ctx.subjStRefresh_();
  assert.ok(f.n.seaslug > n0, 'seaslug.json read');
  assert.ok(
    Object.keys(s.cache).some(k => k.startsWith('stree4:seaslug')),
    'its tree kept'
  );
  assert.strictEqual(pct(), mean);
  // An app with a tree (the switch): the board ranks by the sheet's tree, which is the app's.
  r = save(T);
  assert.ok(r.ok && r.bt.seaslug, 'the checksum of the tree kept');
  assert.strictEqual(pct(), tree);
  // An older app's list never replaces it.
  save(SUNITS);
  assert.strictEqual(pct(), tree);
});
