// The live mode (docs/reviews/2026-11-18-live-mode-design.md): a trainer and a group of students answer the same photo
// questions at the same time, through this script, polled. Everything lives in
// the script cache, never in a sheet tab: the session (LV key lv:<code>, written by the trainer's calls only), the roster
// (lv:<code>:r, written by joins only, under the script lock) and one value per student (lv:<code>:p:<pid>, written by
// that student's calls only, which the app sends one at a time), so two writers never race on one value. A reveal and an
// answer also take the script lock, for a moment each (LV.LOCK at most): the reveal freezes every answer accepted before
// it, and an answer re-checks the phase under the lock, so none lands after a reveal that missed it.
// Each value is kept LV.TTL seconds from its last write (the cache's most: 6 hours); a session older than LV.MAX counts as
// ended.
// POST {lv: 'start', lname, lpin, s, t, n, lim} (the trainer's account in lname / lpin, never name / pin: an older
// script answers 'input' and never takes it for a progress save) → {ok, code, tk}; {lv: 'host', code, tk, act?, q?} →
// the trainer's view (lvHostView_); {lv: 'join', code, nick} → {ok, pid, pk, name}; {lv: 'poll', code, pid, pk, hx} →
// the student's view (lvView_; hx: how many revealed questions the page went through); {lv: 'answer', code, pid, pk, qi,
// c} → {ok}. Errors: input, role, pin, wait, archived, user, gone (no such session, or ended), phase, full, busy, lock,
// update (the gate: an old app shell, or a question whose choices are no units of the scheme; lv_, lvOld_).
const LV = {TTL: 21600, MAX: 6 * 3600e3, PLAYERS: 40, JOINS: 400, GRACE: 3000, QMAX: 30, LIM: [5, 120], BASE: 100, BONUS: 100, TOP: 5, LOCK: 5000};
const lvKey_ = (code, k) => 'lv:' + code + (k ? ':' + k : '');
const lvCode_ = x => (/^\d{6}$/.test(String(x || '')) ? String(x) : '');
const lvId_ = x => (/^[a-z0-9]{8,24}$/.test(String(x || '')) ? String(x) : '');
const lvRand_ = n => Utilities.getUuid().replace(/-/g, '').slice(0, n);
function lvGet_(k){ try { const v = CacheService.getScriptCache().get(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function lvPut_(k, o){ CacheService.getScriptCache().put(k, JSON.stringify(o), LV.TTL); }
// The session of a code, null when there is none or it is older than LV.MAX.
function lvSession_(code){ const S = code && lvGet_(lvKey_(code)); return S && Date.now() - S.at < LV.MAX ? S : null; }
// Plain text as shown: no control character or angle bracket, spaces folded, at most n characters (never written to a
// sheet). A nickname: 1 to 20 of them.
const lvText_ = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const lvNick_ = x => lvText_(x, 20);
// The points of an answer: a right one LV.BASE plus up to LV.BONUS for the time left (ms used of limMs), else 0.
function lvPoints_(ok, ms, limMs){
  if (!ok) return 0;
  const f = Math.max(0, Math.min(1, 1 - ms / limMs));
  return LV.BASE + Math.round(LV.BONUS * f);
}
// A question as the trainer's page sends it, filtered: {ph: [{f, u, v}] (1-3 photos: the file stem, the address to show,
// the view), ch: [[id, label]] (exactly 4, ids distinct), k: the right choice's index}; null when anything does not fit.
// An address is the site's img/, or https on a host name, with no quote, space, bracket or backslash.
const LV_U = /^(img\/|https:\/\/[A-Za-z0-9.-]+\/)[A-Za-z0-9_.\/%~+=&?:-]{1,400}$/, LV_F = /^[A-Za-z0-9_. -]{1,120}$/;
// A choice's id is a unit of the scheme (core.js idParts), kept as it is sent for the length of the game (REE-256 S2).
const lvId0_ = c => (Array.isArray(c) && CORE_.idParts(String(c[0])) ? String(c[0]) : '');
// Does a question name a choice that is no unit of the scheme (an app shell that still holds the ids of before it)? Then
// the trainer's action is refused with the gate's 'update' (lvAct_; events.gs UPDATE_), never 'input'.
const lvOld_ = q => !!q && typeof q === 'object' && Array.isArray(q.ch) && q.ch.some(c => Array.isArray(c) && c[0] != null && String(c[0]) !== '' && !lvId0_(c));
function lvQ_(q){
  if (!q || typeof q !== 'object' || !Array.isArray(q.ph) || !Array.isArray(q.ch)) return null;
  const ph = q.ph.slice(0, 3).map(p => (p && LV_F.test(String(p.f)) && LV_U.test(String(p.u)) ? {f: String(p.f), u: String(p.u), v: word_(p.v, /^[a-z]{1,12}$/, 12)} : null));
  const ch = q.ch.map(c => (lvId0_(c) && !protoWord_(lvId0_(c)) ? [lvId0_(c), lvText_(c[1], 60)] : null));
  if (!ph.length || ph.some(p => !p) || ch.length !== 4 || ch.some(c => !c || !c[1]) || new Set(ch.map(c => c[0])).size !== 4) return null;
  if (!Number.isInteger(q.k) || q.k < 0 || q.k > 3) return null;
  return {ph: ph, ch: ch, k: q.k};
}
// The students' values of a session, {pid: record}, in roster order: [[pid, name, record or null]].
function lvPlayers_(code){
  const R = lvGet_(lvKey_(code, 'r')) || [];
  if (!R.length) return [];
  const got = CacheService.getScriptCache().getAll(R.map(r => lvKey_(code, 'p:' + r[0])));
  return R.map(r => { let o = null; try { o = JSON.parse(got[lvKey_(code, 'p:' + r[0])] || 'null'); } catch (e) {} return [r[0], r[1], o]; });
}
// Standings: [[name, points, right]] by points, then right answers, then the order of joining.
const lvStand_ = L => L.map((x, i) => [x[1], (x[2] && x[2].s) || 0, (x[2] && x[2].r) || 0, i]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || a[3] - b[3]).map(x => x.slice(0, 3));
// The trainer's account checked (its code, not locked, not archived) and its right to host the game's subject (live at
// 'subject:<s>': a group's live at the instance or at that subject): {name, h, id} or {error}.
function lvTrainer_(p){
  const name = String(p.lname || '').trim().slice(0, 40), pin = String(p.lpin || '').trim();
  if (!name || !/^\d{4}$/.test(pin)) return {error: 'input'};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RAs'), r = sh ? find_(sh, name) : 0;
  if (!r) return {error: 'user'};
  if (blocked_(name)) return {error: 'wait'};
  const row = sh.getRange(r, 1, 1, HEAD.length).getValues()[0], h = codeOf_(row, name, pin);  // the stored cell (codeOf_)
  if (!h) { failed_(name); return {error: 'pin'}; }
  if (archived_(row)) return {error: 'archived'};
  const who = {name: String(row[0]), h: h, id: auid_(String(row[0]))}, sc = scopeOf_('subject:' + String(p.s || '')) || INST_SCOPE_;
  if (!can_(who, 'live', sc)) {
    if (!over_('auditdeny', AUDIT.DENY)) audit_(who.id, 'live start', sc, 'denied', '');
    return {error: 'role'};
  }
  return who;
}
function lvStart_(p){
  const who = lvTrainer_(p);
  if (who.error) return {ok: false, error: who.error};
  const n = Math.round(Number(p.n)), lim = Math.round(Number(p.lim)), sid = String(p.s || '');
  // A subject open to every player only: one in beta for a group (open: 'group') is never hosted.
  if (!(n >= 1 && n <= LV.QMAX) || !(lim >= LV.LIM[0] && lim <= LV.LIM[1]) || !CORE_.SUBJECTS.some(S => S.id === sid && S.open !== 'group')) return {ok: false, error: 'input'};
  let code = '';
  for (let i = 0; i < 20 && !code; i++) { const c = String(100000 + Math.floor(Math.random() * 900000)); if (!lvGet_(lvKey_(c))) code = c; }
  if (!code) return {ok: false, error: 'busy'};
  // host: the trainer's account and code hash, so each later host action checks the right again (lvHost_); the cache
  // is the script's own, never sent.
  const S = {code: code, tk: lvRand_(18), at: Date.now(), s: sid, t: lvText_(p.t, 80),
    n: n, lim: lim, ph: 'lobby', qi: -1, q: null, op: 0, ends: 0, rev: null, hist: [], host: {name: who.name, h: who.h, id: who.id}};
  lvPut_(lvKey_(code), S);
  lvPut_(lvKey_(code, 'r'), []);
  audit_(who.id, 'live start', 'subject:' + sid, 'ok', '');
  return {ok: true, code: code, tk: S.tk};
}
// The trainer's action on session S (players L): 'q' opens the next question (q, lvQ_), 'rev' reveals it, 'end' ends.
// Returns an error word, or '' once S is changed.
function lvAct_(S, act, q, L, now){
  if (act === 'q') {
    if (S.ph !== 'lobby' && S.ph !== 'rev' || S.qi + 1 >= S.n) return 'phase';
    if (lvOld_(q)) return 'update';
    const Q = lvQ_(q);
    if (!Q) return 'input';
    Object.assign(S, {ph: 'q', qi: S.qi + 1, q: Q, op: now, ends: now + S.lim * 1000, rev: null});
    return '';
  }
  if (act === 'rev') {
    if (S.ph !== 'q') return 'phase';
    const d = [0, 0, 0, 0];
    L.forEach(x => { const a = x[2] && x[2].a && x[2].a[S.qi]; if (a) d[a[0]]++; });
    const tot = d.reduce((t, x) => t + x, 0);
    S.ph = 'rev';
    S.rev = {k: S.q.k, d: d, tot: tot, top: lvStand_(L).slice(0, LV.TOP)};
    // ids and fs (the choices' ids, the photos' stems): what a student's page logs an answer with (lvView_ past).
    S.hist = S.hist.concat([{qi: S.qi, t: S.q.ch[S.q.k][1], k: S.q.k, d: d, n: L.length, ch: S.q.ch.map(c => c[1]), f: S.q.ph[0].u,
      ids: S.q.ch.map(c => c[0]), fs: S.q.ph.map(p => p.f)}]).slice(-LV.QMAX);
    return '';
  }
  if (act === 'end') {
    if (S.ph === 'end') return 'phase';
    S.ph = 'end';
    return '';
  }
  return 'input';
}
function lvHost_(p){
  const code = lvCode_(p.code), S = lvSession_(code);
  if (!S) return {ok: false, error: 'gone'};
  if (String(p.tk || '') !== S.tk) return {ok: false, error: 'input'};
  const now = Date.now(), act = String(p.act || '');
  // Each host action that moves the game (a question, a reveal) checks the trainer's right again (decision 7 of
  // docs/decisions/2026-11-26-roles-groups-assignments.md, Astra's second risk): live at the game's subject, the account
  // live under the code it started with. A right taken since ends the game for everyone (its students see it ended) and
  // answers 'role'. Ending it and reading the view stay open. A game started before host was kept goes on until it ends.
  if ((act === 'q' || act === 'rev') && S.host && !can_({name: S.host.name, h: S.host.h, id: S.host.id}, 'live', 'subject:' + S.s)) {
    if (!over_('auditdeny', AUDIT.DENY)) audit_(S.host.id || '', 'live ' + act, 'subject:' + S.s, 'denied', '');
    if (S.ph !== 'end') { S.ph = 'end'; lvPut_(lvKey_(code), S); }
    return {ok: false, error: 'role'};
  }
  if (act === 'rev') {
    // The reveal freezes the answers (lvAct_): the students' records read and the session written under the script lock,
    // as an answer is (lvAnswer_), so every answer accepted is in it and none comes after it.
    const lock = lock_(LV.LOCK);
    try {
      const L = lvPlayers_(code), e = lvAct_(S, 'rev', null, L, now);
      if (e) return {ok: false, error: e};
      lvPut_(lvKey_(code), S);
      return lvHostView_(S, L, now);
    } finally { lock.releaseLock(); }
  }
  const L = lvPlayers_(code);
  if (p.act) {
    const e = lvAct_(S, String(p.act), p.q, L, now);
    if (e) return {ok: false, error: e};
    lvPut_(lvKey_(code), S);
  }
  return lvHostView_(S, L, now);
}
// What the trainer's page shows: the phase, the roster's names, how many answered the question open, its right answer
// (the trainer's own), the reveal, the standings (every student: the podium and the list at the end) and the summary.
function lvHostView_(S, L, now){
  const cnt = S.ph === 'q' || S.ph === 'rev' ? L.filter(x => x[2] && x[2].a && x[2].a[S.qi]).length : 0;
  return {ok: true, ph: S.ph, qi: S.qi, n: S.n, lim: S.lim, s: S.s, t: S.t, names: L.map(x => x[1]), cnt: cnt,
    left: S.ph === 'q' ? Math.max(0, S.ends - now) : 0, q: S.ph === 'q' || S.ph === 'rev' ? S.q : null, rev: S.rev,
    stand: lvStand_(L), hist: S.ph === 'end' ? S.hist : undefined};
}
function lvJoin_(p){
  const code = lvCode_(p.code), nick = lvNick_(p.nick);
  if (!code || !nick) return {ok: false, error: 'input'};
  if (!lvSession_(code)) return {ok: false, error: 'gone'};
  const lock = lock_(5000);
  try {
    const S = lvSession_(code);
    if (!S || S.ph === 'end') return {ok: false, error: 'gone'};
    const R = lvGet_(lvKey_(code, 'r')) || [];
    if (R.length >= LV.PLAYERS) return {ok: false, error: 'full'};
    if (over_('lvjoin', LV.JOINS)) return {ok: false, error: 'busy'};
    const taken = new Set(R.map(r => r[1].toLowerCase()));
    let name = nick;
    for (let i = 2; taken.has(name.toLowerCase()); i++) name = nick.slice(0, 17) + ' ' + i;
    const pid = lvRand_(10), pk = lvRand_(16);
    lvPut_(lvKey_(code, 'p:' + pid), {k: pk, n: name, s: 0, r: 0, a: {}, sq: -1, st: 0});
    lvPut_(lvKey_(code, 'r'), R.concat([[pid, name]]));
    return {ok: true, pid: pid, pk: pk, name: name};
  } finally { lock.releaseLock(); }
}
// A student's record, checked with their key: [S, record] or {error}.
function lvMe_(p){
  const code = lvCode_(p.code), pid = lvId_(p.pid), S = lvSession_(code);
  if (!S) return {error: 'gone'};
  const me = pid && lvGet_(lvKey_(code, 'p:' + pid));
  if (!me || String(p.pk || '') !== me.k) return {error: 'input'};
  return {S: S, me: me, code: code, pid: pid};
}
function lvPoll_(p){
  const x = lvMe_(p);
  if (x.error) return {ok: false, error: x.error};
  const {S, me, code, pid} = x, now = Date.now();
  // The question first served to this student now: its clock starts here (lvAnswer_), whatever the poll's lag.
  if (S.ph === 'q' && me.sq !== S.qi) { me.sq = S.qi; me.st = now; lvPut_(lvKey_(code, 'p:' + pid), me); }
  const hx = Math.max(0, Math.floor(Number(p.hx) || 0));
  return lvView_(S, me, now, S.ph === 'rev' || S.ph === 'end' ? lvPlayers_(code) : null, hx);
}
// What a student's page shows: never the right answer before the reveal, never another student's key or answers.
// past: the student's own accepted answers to the questions revealed since the page's hx-th (hn: how many are revealed),
// each {qi, t: the right choice's id, c: the one accepted, ch: the choices' ids, f: the photos' stems}, so the page logs
// every accepted answer, and only those, even one whose reveal it never saw.
function lvView_(S, me, now, L, hx){
  const a = me.a[S.qi], out = {ok: true, ph: S.ph, qi: S.qi, n: S.n, lim: S.lim, s: S.s, me: {n: me.n, s: me.s, r: me.r}};
  if (S.ph === 'q' || S.ph === 'rev') out.q = {ph: S.q.ph, ch: S.q.ch};
  if (S.ph === 'q') { out.left = Math.max(0, S.ends - now); out.mine = a ? a[0] : -1; }
  if (L) {
    const st = lvStand_(L), i = st.findIndex(r => r[0] === me.n);
    out.rank = i + 1;
    out.of = st.length;
    out.top = st.slice(0, LV.TOP);
  }
  if (S.ph === 'rev') out.rev = {k: S.rev.k, d: S.rev.d, tot: S.rev.tot, mine: a ? a[0] : -1, pts: a ? a[1] : 0};
  out.hn = S.hist.length;
  const past = S.hist.slice(hx || 0).filter(h => h.ids && me.a[h.qi]).map(h => ({qi: h.qi, t: h.ids[h.k], c: h.ids[me.a[h.qi][0]], ch: h.ids, f: h.fs}));
  if (past.length) out.past = past;
  return out;
}
// The answer's time is when it came (now), before any wait for the lock. Checked once without the lock (a late or wrong
// call never waits for it), then again under it with the session and the record read afresh: a reveal (lvHost_) either
// came first, and the answer is too late, or comes after, and holds it.
function lvAnswer_(p){
  const now = Date.now(), c = Number(p.c), late = S => S.ph !== 'q' || Number(p.qi) !== S.qi || now > S.ends + LV.GRACE;
  let x = lvMe_(p);
  if (x.error) return {ok: false, error: x.error};
  if (late(x.S)) return {ok: false, error: 'phase'};
  if (!Number.isInteger(c) || c < 0 || c > 3) return {ok: false, error: 'input'};
  const lock = lock_(LV.LOCK);
  try {
    x = lvMe_(p);
    if (x.error) return {ok: false, error: x.error};
    const {S, me, code, pid} = x;
    if (late(S)) return {ok: false, error: 'phase'};
    if (me.a[S.qi]) return {ok: true, mine: me.a[S.qi][0]};
    const limMs = S.lim * 1000, ms = Math.max(0, Math.min(limMs, now - (me.sq === S.qi ? me.st : S.op))), ok = c === S.q.k, pts = lvPoints_(ok, ms, limMs);
    me.a[S.qi] = [c, pts, ms];
    me.s += pts;
    me.r += ok ? 1 : 0;
    lvPut_(lvKey_(code, 'p:' + pid), me);
    return {ok: true, mine: c};
  } finally { lock.releaseLock(); }
}
function lv_(p){
  const k = p.lv;
  // A game's first requests (start, host, join) are counted as old or new (idformSeen_); its polls and answers come from a
  // shell that already joined, and counting a poll a second would only add cache writes.
  const form = k === 'start' || k === 'host' || k === 'join' ? idformSeen_(p) : CORE_.idForm(p.idform);
  // The gate (events.gs UPDATE_): a first request from an old shell (idfOld_; today's live requests carry no av, so the
  // check is the count's, and the question's grammar, lvOld_, is what refuses an old trainer's page).
  if ((k === 'start' || k === 'host' || k === 'join') && idfOld_(p, form)) return gateNo_(p, 'live ' + k, 'idform');
  const r = k === 'host' ? lvHost_(p) : null;
  if (r && r.error === 'update') gateLog_(p, 'live host', 'question');
  return liveAs_(k === 'start' ? lvStart_(p) : k === 'host' ? r : k === 'join' ? lvJoin_(p) : k === 'poll' ? lvPoll_(p) : k === 'answer' ? lvAnswer_(p) : {ok: false, error: 'input'}, form);
}
// A live reply's units in the form its asker holds (core.js idForm), when it names the game's subject: the question's
// choices (q.ch), the history's choice ids (hist) and the student's past answers (past), which the page logs as answers.
function liveAs_(r, form){
  if (!r || !form.length || form.indexOf(r.s) < 0) return r;
  const as = id => CORE_.idAs(id, r.s), L = x => (Array.isArray(x) ? x.map(as) : x), out = Object.assign({}, r);
  if (r.q && Array.isArray(r.q.ch)) out.q = Object.assign({}, r.q, {ch: r.q.ch.map(c => (Array.isArray(c) ? [as(c[0])].concat(c.slice(1)) : c))});
  if (Array.isArray(r.hist)) out.hist = r.hist.map(h => Object.assign({}, h, h && h.ids ? {ids: L(h.ids)} : {}));
  if (Array.isArray(r.past)) out.past = r.past.map(x => Object.assign({}, x, {t: as(x.t), c: as(x.c), ch: L(x.ch)}));
  return out;
}

