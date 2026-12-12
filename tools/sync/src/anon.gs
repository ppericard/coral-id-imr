// Players who never sign in: their answers still improve the photo ratings and the confusions. POST {anon: random
// device id, anonAnswers: [...]}: logged like a signed-in player's, under the name
// "~anon <id>" (no name, no code). Signing in later moves them to the name (doPost, p.anon). Caps: 100 answers per
// request, 600 per id and 6000 for all anonymous players every 6 hours; over that: {ok: false, error: 'busy'}.
function anon_(p){  // also p.pt (replay_) and p.reset: the device's progress reset, the replay's cutoff
  const id = String(p.anon || '');
  if (!/^[a-z0-9]{8,16}$/.test(id)) return {ok: false, error: 'input'};
  const L = p.anonAnswers.slice(0, 100), form = idformSeen_(p);
  // The gate (events.gs UPDATE_): an old shell, or an answer spelt as before the scheme, refuses the send whole, before
  // anything is counted or logged; the device keeps its queue.
  if (idfOld_(p, form)) return gateNo_(p, 'anonymous answers', 'idform');
  if (idfApp_(p) && L.some(idAnswerOld_)) return gateNo_(p, 'anonymous answers', 'answers');
  // Counters are read and written under the script lock, so concurrent requests cannot both pass a cap.
  const lock = lock_();
  try {
    const f = freshAnswers_(L);
    if (f.fresh.length && (over_('a:' + id, 600, f.fresh.length) || over_('anon', 6000, f.fresh.length))) return {ok: false, error: 'busy'};
    logAnswers_('~anon ' + id, f.fresh, f.seen, p.dev);
    // A device that never signed in gets its full replay too, under its anonymous id (replay_), when its app applied an
    // older rules version.
    const out = {ok: true, log: true};
    TIM_.op = 'anon save';  // timed as a whole, to its reply (timEnd_)
    // Only the answers after the device's progress reset (p.reset, as resetOf_ reads a signed-in player's).
    try { const rp = replay_('~anon ' + id, resetAt_(p.reset), typeof p.rv === 'number' ? p.rv : NaN, p.pt, p.start && typeof p.start === 'object' ? p.start : null, CORE_.replaySubject(), stMain_(p)); if (rp) out.replay = rp; } catch (err) {}
    // the other subjects' (replays_), each since its own reset with its own first-launch answer (sreset, sstart:
    // {subject: the device's reefid-sync-<subject>-reset and -start}), already under this lock.
    const rps = replays_('~anon ' + id, null, p.rvs, p.pt, {reset: p.sreset, start: p.sstart}, true, {sts: p.sts, stn: p.stn}); if (rps) out.replays = rps;
    return formOut_(out, form);  // in the form the device holds (its idform), as a save's reply
  } finally { lock.releaseLock(); }
}
// Flood guard: a counter per key in the script cache for a 6-hour window. Call it under the script lock (doPost, anon_,
// logReports_ hold it), so a read and the write that follows are not interleaved with another request. Returns true (and counts nothing) when adding
// n would pass the limit; the first refusal of a window is written to the "Alerts" tab, so Pierre and agents see it.
function over_(key, limit, n){
  n = n || 1;
  const c = CacheService.getScriptCache(), w = Math.floor(Date.now() / 216e5), k = 'cap:' + key + ':' + w, v = Number(c.get(k) || 0);
  if (v + n > limit) {
    if (!c.get(k + ':alert')) { c.put(k + ':alert', '1', 21600); try { sheet_('Alerts', ['Time', 'Event']).appendRow([new Date(), safe_('limit reached: ' + key + ' (' + limit + ' per 6 h)')]); } catch (e) {} }
    return true;
  }
  c.put(k, String(v + n), 21600);
  return false;
}

