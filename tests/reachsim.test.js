require('./slot.js').testGuard();
// tools/reachsim.js --log (REE-378, rule L12): the real log replayed one answer at a time, as the sheet replays it, with
// each player's first-launch history passed as `starts`, their answers in time order, and for each Again, duel and draw
// question the reach model.js's own reachOf gives at that moment. Made-up players, units, photos and numbers only: nothing
// reaches the real sheet (rule D1), no real name is written (rule D2).
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const C = require('../core.js'),
  R = require('../tools/reachsim.js');

const ROOT = path.join(__dirname, '..'),
  MODEL = fs.readFileSync(path.join(ROOT, 'model.js'), 'utf8'),
  TOOL = fs.readFileSync(path.join(ROOT, 'tools', 'reachsim.js'), 'utf8');

// Made-up units: two look-alikes, two others.
const GEN = {
  Aaa: {look: ['Bbb'], fam: 'F1'},
  Bbb: {look: ['Aaa'], fam: 'F1'},
  Ccc: {look: [], fam: 'F2'},
  Ddd: {look: [], fam: 'F3'}
};
const DATA = {gen: GEN};
// Each unit's easiest question, [d, sd, dOne, sdOne] (learnsim --out reachLo).
const LO = {Aaa: [-1.0, 0.7, -2.0, 0.7], Bbb: [0.8, 0.7], Ccc: [-0.5, 0.7], Ddd: null};
const FMT = {k2: [1.19, 1000], k4: [0.24, 2000], again: [0.16, 700], qduel: [0.2, 500]};
const STATS = {fmt: FMT, gd: {}};

// The tab's time text, at minute m after a made-up first launch (Asia/Taipei clock, as the sheet writes it).
const T0 = Date.UTC(2026, 11, 1, 2, 0); // 2026-12-01 10:00 on the tab's clock
const text = m => {
  const d = new Date(T0 + m * 60000 + 8 * 3600000);
  return d.toISOString().slice(0, 16).replace('T', ' ');
};
// An Answers tab row (values as strings, columns A to AC).
let seq = 0;
const tab = (name, m, unit, answered, right, mode = 'quiz|k4', choices = 'Aaa Bbb Ccc Ddd', over = {}) => {
  const r = new Array(29).fill('');
  Object.assign(
    r,
    {
      0: name,
      1: text(m),
      2: unit,
      3: answered,
      4: right ? '1' : '0',
      5: mode,
      6: `${unit}-p${seq % 7}.jpg`,
      7: `id${++seq}`,
      8: '0.6',
      9: '0',
      10: '',
      11: choices,
      12: '5'
    },
    over
  );
  return r;
};
const HEAD = ['Name', 'Time', 'Genus shown', 'Answered', 'Right', 'Mode', 'Photos', 'Id', 'Expected', 'Ability'];
// A made-up player's answers: a fixed pseudo-random run over the units, every 6th an Again, every 11th a duel slipped in.
function player(name, n, seed = 7) {
  let s = seed;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647,
    U = ['Aaa', 'Bbb', 'Ccc', 'Ddd'],
    rows = [];
  for (let i = 0; i < n; i++) {
    const u = U[Math.floor(rnd() * 4)],
      ok = rnd() < 0.7;
    if (i % 6 === 5)
      rows.push(tab(name, i * 2, u, ok ? u : u === 'Aaa' ? 'Bbb' : 'Aaa', ok, 'quiz', `${u} ${u === 'Aaa' ? 'Bbb' : 'Aaa'}`));
    else if (i % 11 === 10) rows.push(tab(name, i * 2, u, ok ? u : 'Ccc', ok, 'quiz|d|k2', `${u} Ccc`));
    else rows.push(tab(name, i * 2, u, ok ? u : 'Ccc', ok));
  }
  return rows;
}
const KNOW = {c: 'know', at: 0, t: T0 - 60000, via: 'card'};

test("the tab's time text is a real instant: the spreadsheet's clock, tz hours ahead of UTC", () => {
  assert.strictEqual(R.timeOf('2026-12-01 14:05', 8), Date.UTC(2026, 11, 1, 6, 5));
  assert.strictEqual(R.timeOf('2026-12-01 14:05:30', 8), Date.UTC(2026, 11, 1, 6, 5, 30));
  assert.strictEqual(R.timeOf('2026-12-01 14:05', 0), Date.UTC(2026, 11, 1, 14, 5));
  assert.strictEqual(R.timeOf(1234, 8), 1234);
  assert.strictEqual(R.timeOf('2026-12-01T06:05:00Z', 8), Date.UTC(2026, 11, 1, 6, 5));
  assert.strictEqual(R.timeOf('', 8), 0);
  assert.strictEqual(R.timeOf('not a time', 8), 0);
});

test('starts: read from the RAs and Progress data tabs as Code.gs reads them, or from a map of records', () => {
  const data = (start, reset) =>
    JSON.stringify({
      ...(start ? {'reefid-sync-coral-start': JSON.stringify(start)} : {}),
      ...(reset ? {'reefid-sync-coral-reset': JSON.stringify(reset)} : {})
    });
  const ras = {
    values: [
      ['Name', 'Updated', 'Learned', 'Seen', 'Total', 'Review first', 'Code hash', 'Data'],
      ['Made Up One', '', '', '', '', '', '', data(KNOW, '2026-12-01T01:00:00.000Z')],
      ['made up two', '', '', '', '', '', '', '@Progress data'],
      ['Made Up Three', '', '', '', '', '', '', '{"no":"start"}'],
      ['Made Up Four', '', '', '', '', '', '', 'not json'],
      ['Made Up Five', '', '', '', '', '', '', data({c: 'new', at: 0, t: 5, via: 'card'})]
    ]
  };
  // Progress data: the data in the columns from C on, joined; its row wins over the RAs' (Code.gs replayedAll_).
  const json = data({c: 'imr', at: 0, t: T0, via: 'card'}),
    pd = {
      values: [
        ['Name', 'Revision', 'Data'],
        ['MADE UP TWO', 3, json.slice(0, 10), json.slice(10)],
        ['Made Up Five', 1, data(KNOW)]
      ]
    };
  const S = R.startsFrom([ras, pd]);
  assert.deepStrictEqual(S.get('made up one'), {start: KNOW, reset: Date.parse('2026-12-01T01:00:00.000Z')});
  assert.strictEqual(S.get('made up two').start.c, 'imr');
  assert.strictEqual(S.get('made up two').reset, 0);
  assert.deepStrictEqual(S.get('made up three'), {start: null, reset: 0});
  assert.ok(!S.has('made up four'), 'data that does not read: no record');
  assert.strictEqual(S.get('made up five').start.c, 'know', 'the Progress data row wins');
  // The older name of the reset key is read first, as Code.gs dataKey_.
  const old = R.dataOf(JSON.stringify({[R.RESET_KEYS[0]]: '"2026-11-30T00:00:00Z"', [R.RESET_KEYS[1]]: '"2026-12-01T00:00:00Z"'}));
  assert.strictEqual(old.reset, Date.parse('2026-11-30T00:00:00Z'));
  // A map of records, by name, or {start, reset}.
  const M = R.startsFrom([{'Made Up One': KNOW, 'Made Up Two': {start: KNOW, reset: '2026-12-01T01:00:00Z'}, Bad: 5}]);
  assert.deepStrictEqual(M.get('made up one'), {start: KNOW, reset: 0});
  assert.strictEqual(M.get('made up two').reset, Date.parse('2026-12-01T01:00:00Z'));
  assert.ok(!M.has('bad'));
});

test('the players: coral rows only, each id once, after the last reset, in time order (a stable sort), pseudonym order by first answer', () => {
  const late = tab('Made Up One', 30, 'Aaa', 'Aaa', 1), // an offline batch's older answer, sent after newer ones
    rows = [
      tab('Made Up One', 50, 'Bbb', 'Bbb', 1),
      tab('Made Up One', 40, 'Aaa', 'Aaa', 0),
      late,
      [...late], // the same answer id twice (a restore): once
      tab('Made Up One', 40, 'Ccc', 'Ccc', 1), // the same minute as another: the tab's order stays
      tab('Made Up One', 10, 'Ddd', 'Ddd', 1, 'quiz|k4', 'Ddd Aaa Bbb Ccc', {17: 'fish'}), // a fish row: not a coral answer
      tab('Made Up Two', 5, 'Aaa', 'Aaa', 1)
    ];
  const P = R.logPlayers([HEAD, ...rows], {tz: 8});
  assert.deepStrictEqual(
    P.map(p => p.key),
    ['made up two', 'made up one'],
    'by first answer'
  );
  const one = P.find(p => p.key === 'made up one');
  assert.deepStrictEqual(
    one.L.map(r => r[2]),
    ['Aaa', 'Aaa', 'Ccc', 'Bbb']
  );
  assert.deepStrictEqual(
    one.L.map(r => r[1]),
    [30, 40, 40, 50].map(m => T0 + m * 60000)
  );
  // A progress reset: the answers before it are not the replay's (Code.gs rplMake_ since).
  const S = new Map([['made up one', {start: null, reset: T0 + 35 * 60000}]]),
    after = R.logPlayers([HEAD, ...rows], {tz: 8, starts: S}).find(p => p.key === 'made up one');
  assert.deepStrictEqual(
    after.L.map(r => r[2]),
    ['Aaa', 'Ccc', 'Bbb']
  );
});

test("one answer at a time with starts gives the full replay's state; without them the replay is of a player new to corals", () => {
  const rows = player('Made Up One', 40),
    L = R.logPlayers([HEAD, ...rows], {tz: 8})[0].L,
    opts = {gen: GEN, fmt: FMT};
  const th = P => Object.fromEntries(Object.keys(P).map(n => [n, P[n].th]));
  const stepped = start => {
    const seen = [];
    const st = R.replayPlayer(L, start, opts, (r, P, prior) => seen.push(prior));
    return {P: st.p.P, seen};
  };
  const full = (start, rs = L) => C.replayProgress(rs, {...opts, starts: start ? {p: start} : {}}).p.P;
  // The state the player's last answer leaves is the full replay's, with their history and without.
  assert.deepStrictEqual(th(stepped(KNOW).P), th(full(KNOW)));
  assert.deepStrictEqual(th(stepped(null).P), th(full(null)));
  // The history changes the abilities: 'know' starts a unit's first answer from a higher level (Codex on #1701: 0.34 against 1.19).
  const first = (start, k) => R.replayPlayer(L.slice(0, k), start, opts, () => {}).p.P[L[0][2]].th;
  assert.ok(first(KNOW, 1) > first(null, 1) + 0.3, `${first(KNOW, 1)} against ${first(null, 1)}`);
  const a = stepped(null).P,
    b = stepped(KNOW).P;
  assert.notDeepStrictEqual(th(a), th(b));
  // The prior each answer is read with is the history's at that answer's time: 0 before the first launch answer, then 'know''s.
  assert.deepStrictEqual(
    stepped(KNOW).seen,
    L.map(() => C.startPriorAt(KNOW, T0))
  );
  assert.ok(C.startPriorAt(KNOW, T0) > 1);
  assert.strictEqual(stepped(null).seen[0], 0);
  const later = {c: 'know', at: 0, t: T0 + 20 * 60000, via: 'card'}, // chosen 20 minutes into the player's answers
    seen = stepped(later).seen;
  assert.strictEqual(seen[0], 0);
  assert.strictEqual(seen[seen.length - 1], C.startPriorAt(later, Infinity));
  assert.deepStrictEqual(
    seen,
    L.map(r => C.startPriorAt(later, r[1]))
  );
});

// The reach of a unit on a made-up state: the tool's reading against the formula, written out here.
const aimOff = (aim, k, df) => {
    const x = (aim - 1 / k) / (1 - 1 / k);
    return Math.log(x / (1 - x)) - df;
  },
  reachFormula = (th, lo, aim, k, df) => Math.exp(-Math.pow(Math.max(0, lo[0] - th + aimOff(aim, k, df)) / lo[1], 2) / 2);

test("reach: model.js reachOf on the replayed state, in the question's own format", () => {
  const P = {[C.LEVEL]: {th: 0}, Aaa: {ok: 2, ko: 6, th: -1.2}, Bbb: {ok: 2, ko: 6, th: -1.2}, Ccc: {ok: 1, ko: 0, th: -1.2}},
    aim = C.aimOf(0),
    rd = R.reachReader({lo: {...LO, Ccc: [0.9, 0.7]}, stats: STATS, gen: GEN});
  rd.at(P, 0);
  // The draw's format at ability -1.2: no trap, so the most generous: 2 plausible choices, the k2 offset. Bbb's pair alone
  // (a shaky unit: not its single view), Ccc's pair.
  assert.ok(Math.abs(rd.reach('Bbb') - reachFormula(-1.2, LO.Bbb, aim, 2, 1.19)) < 1e-12, rd.reach('Bbb'));
  assert.ok(Math.abs(rd.reach('Ccc') - reachFormula(-1.2, [0.9, 0.7], aim, 2, 1.19)) < 1e-12);
  // An Again or a duel aims with its own offset (about a logit lower than k2's): the same unit is further out of reach.
  assert.ok(Math.abs(rd.reach('Bbb', 'again') - reachFormula(-1.2, LO.Bbb, aim, 2, 0.16)) < 1e-12);
  assert.ok(Math.abs(rd.reach('Bbb', 'qduel') - reachFormula(-1.2, LO.Bbb, aim, 2, 0.2)) < 1e-12);
  assert.ok(rd.reach('Bbb', 'again') < rd.reach('Bbb'));
  // No question (null) or a unit the draw data does not hold: no factor.
  assert.strictEqual(rd.reach('Ddd'), 1);
  assert.strictEqual(rd.reach('Zzz'), 1);
  // The pair's gate (reachPick): the best reach among its units, in the question's format.
  assert.strictEqual(rd.gate(['Bbb', 'Ddd'], 'again'), 1);
  assert.strictEqual(rd.gate(['Bbb', 'Ccc'], 'again'), Math.max(rd.reach('Bbb', 'again'), rd.reach('Ccc', 'again')));
  // The ability is core.js abilityOf with the prior: a unit never answered starts from it.
  rd.at({[C.LEVEL]: {th: 0}}, 1.25);
  assert.strictEqual(rd.ability('Ccc'), C.abilityOf({[C.LEVEL]: {th: 0}}, 'Ccc', 1.25));
  assert.ok(rd.ability('Ccc') >= 1);
});

test('reach: the easiest photo of any view alone counts only where that format can be drawn (model.js reachOf)', () => {
  // Aaa: pair at -1.0, its easiest photo alone at -2.0 (+ the single view's own cost is in the data).
  const P = {[C.LEVEL]: {th: 0}, Aaa: {ok: 2, ko: 6, th: -1.2}},
    aim = C.aimOf(0),
    shaky = R.reachReader({lo: LO, stats: STATS, gen: GEN}),
    held = R.reachReader({lo: LO, stats: {...STATS, gd: {Aaa: [-3, 100]}}, gen: GEN}); // a unit held: met, not shaky
  shaky.at(P, 0);
  held.at(P, 0);
  assert.ok(Math.abs(shaky.reach('Aaa') - reachFormula(-1.2, LO.Aaa, aim, 2, 1.19)) < 1e-12, 'a shaky unit at a beginner level: the pair');
  assert.ok(
    Math.abs(held.reach('Aaa') - reachFormula(-1.2, [LO.Aaa[2], LO.Aaa[3]], aim, 2, 1.19)) < 1e-12,
    'held: its calibration questions show one view'
  );
  assert.ok(held.reach('Aaa') >= shaky.reach('Aaa'));
  // Single views drawn at the ability (FORMAT: from 0.54 on): they count, held or not.
  const hi = R.reachReader({lo: {Aaa: [3, 0.7, -1, 0.7]}, stats: STATS, gen: GEN});
  hi.at({[C.LEVEL]: {th: 1}, Aaa: {ok: 1, ko: 0, th: 1}}, 0);
  assert.ok(hi.reach('Aaa') > 0.99);
  // A file with the pair alone (an older learnsim --out: two numbers) reads as the pair.
  const two = R.reachReader({lo: {Aaa: [LO.Aaa[0], LO.Aaa[1]]}, stats: {...STATS, gd: {Aaa: [-3, 100]}}, gen: GEN});
  two.at(P, 0);
  assert.ok(Math.abs(two.reach('Aaa') - reachFormula(-1.2, [LO.Aaa[0], LO.Aaa[1]], aim, 2, 1.19)) < 1e-12);
});

test("reach: the tool runs model.js's own code (a changed rule there is read, a copy would not follow), and its gate is reachPick's", () => {
  const P = {[C.LEVEL]: {th: 0}, Bbb: {ok: 2, ko: 6, th: -1.2}, Ccc: {ok: 2, ko: 6, th: -1.2}},
    on = R.reachReader({lo: LO, stats: STATS, gen: GEN}),
    off = R.reachReader({lo: LO, stats: STATS, gen: GEN, model: MODEL.replace('const REACH = 1;', 'const REACH = 0;')});
  on.at(P, 0);
  off.at(P, 0);
  assert.strictEqual(on.REACH, 1);
  assert.strictEqual(off.REACH, 0);
  assert.ok(on.reach('Bbb') < 0.5);
  assert.strictEqual(off.reach('Bbb'), 1);
  assert.throws(() => R.reachReader({model: MODEL.replace('const reachOf = ', 'const reachOf2 = ')}), /reachOf|not found/);
  // The gate is the chance model.js reachPick asks the pair with: just under it a pick is made, just over it none.
  for (const f of ['again', 'qduel']) {
    const g = on.gate(['Bbb', 'Ccc'], f);
    assert.ok(g > 0 && g < 1, String(g));
    assert.ok(['Bbb', 'Ccc'].includes(on.pickWith(['Bbb', 'Ccc'], f, g - 1e-9)));
    assert.strictEqual(on.pickWith(['Bbb', 'Ccc'], f, g + 1e-9), null);
  }
  // drawW is model.js's too: 1 - x c, the chance to recognise an average photo, how sure the Elo is.
  const w = on.drawW('Bbb');
  assert.ok(Math.abs(w - (1 - ((1 / (1 + Math.exp(1.2))) * 8) / (8 + C.ELO.n))) < 1e-12, String(w));
});

test("--log end to end: the history changes the figures, the tab's order does not, and no name is printed", () => {
  const one = player('Zed Madeup', 60, 11),
    two = player('Yan Notreal', 55, 5),
    tabRows = [...one, ...two],
    V = [HEAD, ...tabRows],
    base = {V, lo: LO, stats: STATS, data: DATA, tz: 8},
    starts = R.startsFrom([{'zed madeup': KNOW}]);
  const without = R.readLog(base),
    withS = R.readLog({...base, starts});
  assert.deepStrictEqual(
    without.players.map(p => p.label),
    ['P1', 'P2']
  );
  assert.strictEqual(without.withStart, 0);
  assert.strictEqual(withS.withStart, 1);
  assert.deepStrictEqual(
    withS.players.map(p => p.start),
    [true, false]
  );
  // P2 has no record: their figures do not move. P1's reach moves, as their abilities do.
  assert.deepStrictEqual(withS.players[1].recs, without.players[1].recs);
  const reach = r => r.players[0].recs.map(c => c.reach);
  assert.notDeepStrictEqual(reach(withS), reach(without));
  assert.ok(
    withS.players[0].recs.some(c => c.contrast && c.gate !== null),
    'Agains and duels carry their gate'
  );
  assert.ok(withS.players[0].recs.some(c => c.fk === 'qduel') && withS.players[0].recs.some(c => c.fk === 'again'));
  // The pooled bands hold the draw's questions on a unit already answered; the contrast questions go by their gate.
  const draws = withS.players.flatMap(p => p.recs.filter(c => !c.fresh && !c.contrast)).length,
    B = withS.pooled.bands;
  assert.strictEqual(B.hi.length + B.mid.length + B.out.length, draws);
  assert.strictEqual(withS.pooled.con.length, withS.players.flatMap(p => p.recs.filter(c => c.contrast)).length);
  // The tab's order: an offline batch sent late (here, the first half of the answers after the second) changes nothing.
  const shuffled = readLogOf([HEAD, ...one.slice(30), ...two, ...one.slice(0, 30)]);
  function readLogOf(v) {
    return R.readLog({...base, V: v, starts});
  }
  assert.deepStrictEqual(shuffled.players[0].recs, withS.players[0].recs);
  // The report: pseudonyms only, in the tool's own words.
  const rep = R.reportLog(withS, {starts: true});
  assert.ok(/P1: 60 answers/.test(rep) && /P2 \(no first-launch record\): 55 answers/.test(rep), rep);
  assert.ok(!/zed|madeup|yan|notreal/i.test(rep), 'no name in the report');
  assert.ok(/1 of the 2 players reported have a record/.test(rep));
  assert.ok(/No --starts: every player replayed as new to corals/.test(R.reportLog(without, {})));
  // --from: only players who started at or after a time (the first one's first answer is at minute 0).
  assert.strictEqual(R.readLog({...base, from: R.timeOf(text(1), 8)}).players.length, 0);
  assert.strictEqual(R.readLog({...base, from: R.timeOf(text(0), 8)}).players.length, 2);
  // --min: a player with fewer answers than the minimum is left out.
  assert.strictEqual(R.readLog({...base, min: 58}).players.length, 1);
  // --units: the units at the end, with their ability and reach.
  const u = R.readLog({...base, units: true}).players[0].units;
  assert.ok(u.length >= 3 && u.every(x => isFinite(x.ability) && x.reach > 0 && x.reach <= 1));
});

// A made-up player's run over the routes a question can come by: the photo quiz's draw (mode quiz), an Again (quiz, 2
// choices), a look-alike duel slipped in (quiz|d), the custom quiz (quiz|s), the Duel tab (quiz-duel) and the live game (live).
const routes = () => {
  const rows = [];
  let m = 0;
  const add = (unit, right, mode, choices) => rows.push(tab('Made Up One', m++, unit, right ? unit : 'Ccc', right, mode, choices));
  add('Aaa', 1, 'quiz|k4'); // 0 draw
  add('Bbb', 1, 'quiz|k4'); // 1 draw
  add('Aaa', 1, 'quiz', 'Aaa Bbb'); // 2 Again (asked on Aaa)
  add('Ccc', 1, 'quiz|k4'); // 3 draw
  add('Ddd', 1, 'quiz-duel', 'Ddd Ccc'); // 4 Duel tab
  add('Bbb', 0, 'live', 'Bbb Ccc'); // 5 live game, two choices
  add('Ddd', 1, 'quiz|k4'); // 6 draw
  add('Aaa', 1, 'quiz|d|k2', 'Aaa Bbb'); // 7 duel slipped in
  add('Bbb', 1, 'quiz|s|k4'); // 8 custom quiz
  add('Ccc', 1, 'quiz|k4'); // 9 draw
  add('Aaa', 1, 'quiz|k4'); // 10 draw
  add('Aaa', 1, 'quiz|k4'); // 11 draw
  return rows;
};
const readOne = (rows, extra = {}) => R.readLog({V: [HEAD, ...rows], lo: LO, stats: STATS, data: DATA, tz: 8, min: 0, ...extra});

test("the routes: a Duel-tab or live answer is replayed but is no draw question and no contrast gate; the draw's window takes the draw's route only", () => {
  const res = readOne(routes()),
    recs = res.players[0].recs;
  assert.deepStrictEqual(
    recs.map(c => c.route),
    ['draw', 'draw', 'again', 'draw', 'duel', 'live', 'draw', 'qduel', 'custom', 'draw', 'draw', 'draw']
  );
  // The gate is for the Again and the duel slipped in; a live question with two choices is none, nor is the Duel tab's.
  assert.deepStrictEqual(
    recs.map(c => c.contrast),
    [false, false, true, false, false, false, false, true, false, false, false, false]
  );
  // The pooled bands and the per-player draw figures hold the draw questions on a unit already answered, nothing else.
  const draws = recs.filter(c => c.route === 'draw' && !c.fresh).length,
    B = res.pooled.bands;
  assert.strictEqual(B.hi.length + B.mid.length + B.out.length, draws);
  assert.ok(draws < recs.filter(c => !c.fresh && !c.contrast).length, 'the Duel tab, live and custom answers are among the others');
  assert.ok(new RegExp(`draw questions out of reach \\d+ of ${draws} `).test(R.reportLog(res, {})));
  // Their answers are still in the progress: the Duel tab's answer on Ddd makes Ddd a unit already answered when it is drawn.
  assert.strictEqual(recs[6].fresh, false);
  // The repeat window (model.js lastQs) before each answer: the draw's route (and the duel slipped in, which takes the place
  // of the unit drawn) update it; an Again, the Duel tab and the live game do not.
  assert.deepStrictEqual(
    recs.map(c => c.last),
    [
      [],
      ['Aaa'],
      ['Aaa', 'Bbb'],
      ['Aaa', 'Bbb'],
      ['Aaa', 'Bbb', 'Ccc'],
      ['Aaa', 'Bbb', 'Ccc'],
      ['Aaa', 'Bbb', 'Ccc'],
      ['Aaa', 'Bbb', 'Ccc', 'Ddd'],
      ['Bbb', 'Ccc', 'Ddd', 'Aaa'],
      ['Ccc', 'Ddd', 'Aaa', 'Bbb'],
      ['Ddd', 'Aaa', 'Bbb', 'Ccc'],
      ['Aaa', 'Bbb', 'Ccc', 'Aaa']
    ]
  );
});

test('the draw share is read where the app drew: not before an Again, a Duel-tab or a live question', () => {
  const res = readOne(routes()),
    recs = res.players[0].recs;
  // The weighted draw ran before a draw question and before a duel slipped in (drawn, then replaced), with two units met at
  // least: answers 3, 6, 7, 9, 10 and 11 of the run above; not before the Again, the Duel tab, live or custom ones.
  assert.strictEqual(res.players[0].draw.before.length, 6);
  assert.strictEqual(res.players[0].draw.after.length, 6);
  assert.deepStrictEqual(
    recs.map(c => c.drew),
    [true, true, false, true, false, false, true, true, false, true, true, true],
    'the routes the weighted draw ran before'
  );
});

test("the full expectation keeps the comeback's recall outside the sigmoid, as scoreAnswer has it", () => {
  // Logged e = g + (1 - g) R sig(S (th - dm)); the format's offset df moves the sigmoid's argument by S df, never R.
  const one = sc =>
    readOne([tab('Made Up One', 0, 'Aaa', 'Aaa', 1, 'quiz|k2', 'Aaa Bbb Ccc Ddd', {8: '0.625', 9: '0', 22: JSON.stringify(sc)})], {
      stats: {...STATS, fmt: {k2: [1, 1000]}}
    });
  // g 0.5, R 0.5, the sigmoid at 0.5, offset 1: 0.683 (folding R into the difficulty gave 0.738).
  const a = one({d: 0.1, r: 0.5}).players[0].recs[0].e;
  assert.ok(Math.abs(a - (0.5 + 0.5 * 0.5 * (1 / (1 + Math.exp(-1))))) < 1e-9, String(a));
  // The shared slope S scales the offset in the sigmoid's argument.
  const b = one({d: 0.1, r: 0.5, s: 2}).players[0].recs[0].e;
  assert.ok(Math.abs(b - (0.5 + 0.5 * 0.5 * (1 / (1 + Math.exp(-2))))) < 1e-9, String(b));
  // No recall (a row with no scoring record, or R 1): the plain offset. Logged e 0.75 is the sigmoid at 0.5 (g 0.5).
  const c = readOne([tab('Made Up One', 0, 'Aaa', 'Aaa', 1, 'quiz|k2', 'Aaa Bbb Ccc Ddd', {8: '0.75', 9: '0'})], {
    stats: {...STATS, fmt: {k2: [1, 1000]}}
  }).players[0].recs[0].e;
  assert.ok(Math.abs(c - (0.5 + 0.5 * (1 / (1 + Math.exp(-1))))) < 1e-9, String(c));
  assert.ok(Math.abs(one({d: 0.1}).players[0].recs[0].e - (0.5 + 0.5 * (1 / (1 + Math.exp(-(Math.log(0.25 / 0.75) + 1)))))) < 1e-9);
});

test('--log from the command line, with files: the tool reads exported files only, and never the network', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'reachsim-')),
    w = (f, x) => (fs.writeFileSync(path.join(dir, f), JSON.stringify(x)), path.join(dir, f));
  const files = {
    log: w('log.json', {values: [HEAD, ...player('Zed Madeup', 40, 3)]}),
    lo: w('lo.json', LO),
    stats: w('stats.json', STATS),
    data: w('data.json', DATA),
    starts: w('starts.json', {'Zed Madeup': KNOW})
  };
  const run = extra =>
    require('child_process').execFileSync(
      process.execPath,
      [
        path.join(ROOT, 'tools', 'reachsim.js'),
        '--log',
        files.log,
        '--lo',
        files.lo,
        '--stats',
        files.stats,
        '--data',
        files.data,
        ...extra
      ],
      {encoding: 'utf8'}
    );
  const a = run([]),
    b = run(['--starts', files.starts]);
  assert.ok(/P1: 40 answers/.test(a) && /P1: 40 answers/.test(b));
  assert.ok(/No --starts/.test(a) && /1 of the 1 players reported have a record/.test(b));
  assert.notStrictEqual(a, b);
  assert.ok(!/zed|madeup/i.test(a + b));
  fs.rmSync(dir, {recursive: true});
  // Reading files is all it does (rule D1): no network module, no request, no sheet address, no name.
  assert.ok(
    !/require\('(https?|net|tls|dgram|child_process)'\)|fetch\(|XMLHttpRequest|script\.google|docs\.google|spreadsheets/.test(TOOL)
  );
});
