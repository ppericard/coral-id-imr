// The admin and the evaluation tools read a unit id in both forms (docs/reviews/2026-11-23-one-id-scheme.md §3 step 5;
// docs/spec/data.md "Unit ids and the registry"): the ids in use before the scheme (`Acropora`, `f:Damselfishes`) and the
// ids of the scheme (`coral:genus:Acropora`, `fish:family:Damselfishes`), in any mix. Whatever the sheet, a saved export or a
// stored report hands over is brought to the one form the page and the tools compute in, once, where it comes in, by the
// same functions the sheet receives with (core.js idIn, idEntry, idReport, idStats, idCopy, idsRead): one form kept, named in
// one place (idIn), so the step that moves a subject changes that one line. Idempotent, and each function returns what it
// was given when no id moves, so today's data (all of it in the old form) reads exactly as before.
// Pure functions, no DOM. Loaded by admin.html after core.js, and required by the tools that read the answer log
// (tools/abilityeval.js, analyses.js, memreplay.js, realcheck.js, rtprep.js, fallbackeval.js) and by tools/calibset.js.
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' && module.exports ? require('./core.js') : root;
  // An answer-log row (readAnswers' [player id, time ms, shown, answered, right, mode, photos, expected, ability, new photos,
  // choices, …], or the Answers tab's [name, time, shown, answered, right, mode, photos, id, expected, ability, new photos,
  // choices, …]: the layouts tools/abilityeval.js normalise tells apart by the type of the time) with its units mapped: the
  // unit shown (2), the one answered (3), a duel's mode (5) and the choices (10, or 11 in the tab's), as core.js idEntry
  // reads an app's queue entry. A row that moves is a copy; any other is the row itself.
  function idRowIn(r, f = C.idIn) {
    if (!Array.isArray(r)) return r;
    const ch = typeof r[1] === 'number' ? 10 : 11,
      e = {g: r[2], a: r[3], m: r[5], ch: r[ch]},
      o = C.idEntry(e, f);
    if (o === e) return r;
    const out = r.slice();
    out[2] = o.g;
    out[3] = o.a;
    out[5] = o.m;
    out[ch] = o.ch;
    return out;
  }
  // A list of answer-log rows, each through idRowIn; the list itself when no row moves.
  function idRowsIn(rows, f = C.idIn) {
    if (!Array.isArray(rows)) return rows;
    const out = rows.map(r => idRowIn(r, f));
    return out.every((r, i) => r === rows[i]) ? rows : out;
  }
  // A reply of the sheet that carries answer rows (readAnswers: {rows, players: {id: [learned, seen, total, {genus:
  // ability}]}}, readLive: {rows, last, …}) with its rows and the genera of its players mapped; the reply itself when none moves.
  function idAnswersIn(j, f = C.idIn) {
    if (!j || typeof j !== 'object' || Array.isArray(j)) return j;
    const rows = idRowsIn(j.rows, f),
      players = C.idsRead(j.players, f);
    return rows === j.rows && players === j.players ? j : {...j, rows, players};
  }
  // The pooled photo statistics (?stats=1, readStats: photos, gd, conf) with their units mapped.
  const idStatsIn = (st, f = C.idIn) => C.idStats(st, f);
  // The player state's served models (?stm=1: {subject: M}) with their units mapped (core.js stateModelsAsk: the pooled
  // level of units and its time block's), so a replay of rows brought in by idRowsIn finds each row's unit node; the rest
  // as served, the models untouched.
  const idStmIn = (models, f = C.idIn) => C.stateModelsAsk(models, id => f(id));
  // The Reports tab's rows [id, time, reporter, verified, reason, expected, answered, suggested, note, mode, photos, where, …]
  // with the unit expected (5), the one answered (6), the one suggested (7: a whole id only, it is free text) and the game's
  // mode (9) mapped, as core.js idReport reads a report.
  function idReportRowsIn(rows, f = C.idIn) {
    if (!Array.isArray(rows)) return rows;
    const out = rows.map(r => {
      if (!Array.isArray(r)) return r;
      const e = {g: r[5], a: r[6], fix: r[7], m: r[9]},
        o = C.idReport(e, f);
      if (o === e) return r;
      const w = r.slice();
      w[5] = o.g;
      w[6] = o.a;
      w[7] = o.fix;
      w[9] = o.m;
      return w;
    });
    return out.every((r, i) => r === rows[i]) ? rows : out;
  }
  // A player's saved copy ({key: the JSON text of its value}, as userData hands it over) with the units of each subject's
  // progress, first-meeting cards and custom quiz mapped.
  const idSavedIn = (d, f = C.idIn) => C.idCopy(d, id => f(id));
  const API = {idRowIn, idRowsIn, idAnswersIn, idStatsIn, idStmIn, idReportRowsIn, idSavedIn};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
