// The admin and the evaluation tools read units in either spelling (docs/spec/data.md "Unit ids and the registry").
// Readers pass (id, subject) to the mapper: the old ids by default (idIn), the scheme with idUp. A prefix like g: is
// shared by several subjects, so the record or its request tells us which one. Loaded after core.js or required by Node.
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' && module.exports ? require('./core.js') : root;
  const bind = (f, subject) => id => (typeof id === 'string' && id ? f(id, subject) : id);
  // An answer-log row (readAnswers' [player id, time ms, shown, answered, right, mode, photos, expected, ability, new photos,
  // choices, …], or the Answers tab's [name, time, shown, answered, right, mode, photos, id, expected, ability, new photos,
  // choices, …]: the layouts tools/abilityeval.js normalise tells apart by the type of the time) with its units mapped: the
  // unit shown (2), the one answered (3), a duel's mode (5), the choices (10, or 11 in the tab) and Offered (tab only), as core.js idEntry
  // reads an app's queue entry. A row that moves is a copy; any other is the row itself.
  function idRowIn(r, f = C.idIn) {
    if (!Array.isArray(r)) return r;
    const ch = typeof r[1] === 'number' ? 10 : 11,
      e = {g: r[2], a: r[3], m: r[5], ch: r[ch]};
    if (ch === 11 && r[28]) {
      try {
        e.of = JSON.parse(r[28]);
      } catch {}
    }
    const o = C.idEntry(e, bind(f, C.rowSubject(r)));
    if (o === e) return r;
    const out = r.slice();
    out[2] = o.g;
    out[3] = o.a;
    out[5] = o.m;
    out[ch] = o.ch;
    if (o.of !== e.of) out[28] = JSON.stringify(o.of);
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
  function idAnswersIn(j, f = C.idIn, subject = C.replaySubject()) {
    if (!j || typeof j !== 'object' || Array.isArray(j)) return j;
    const rows = idRowsIn(j.rows, f),
      players = values(j.players, p => {
        if (!Array.isArray(p) || !p[3]) return p;
        const gd = keys(p[3], bind(f, subject), first => first);
        return gd === p[3] ? p : [...p.slice(0, 3), gd, ...p.slice(4)];
      });
    return rows === j.rows && players === j.players ? j : {...j, rows, players};
  }
  // The pooled photo statistics (?stats=1, readStats: photos, gd, conf) with their units mapped.
  const idStatsIn = (st, f = C.idIn, subject = (st && st.s) || C.replaySubject()) => C.idStats(st, bind(f, subject));
  // The player state's served models (?stm=1: {subject: M}) with their units mapped (core.js stateModelsAsk: the pooled
  // level of units and its time block's), so a replay of rows brought in by idRowsIn finds each row's unit node; the rest
  // as served, the models untouched.
  const idStmIn = (models, f = C.idIn) => C.stateModelsAsk(models, f);
  // The Reports tab's rows [id, time, reporter, verified, reason, expected, answered, suggested, note, mode, photos, where, …]
  // with the unit expected (5), the one answered (6), the one suggested (7: a whole id only, it is free text) and the game's
  // mode (9) mapped, as core.js idReport reads a report.
  // Reports have no Subject column. A full unit, Where, a known photo or a unique alias from data/units.json can
  // supply it. Never let idUp guess the default subject for an unplaced row. Its index goes to the caller, if asked.
  function idReportRowsIn(rows, f = C.idIn, {photoSubj, registry, unplaced} = {}) {
    if (!Array.isArray(rows)) return rows;
    const aliases = new Map();
    for (const {id, old} of registry?.units || []) {
      for (const x of old || []) aliases.set(x, aliases.has(x) && aliases.get(x) !== id ? null : id);
    }
    const named = x => C.idParts(x)?.subject;
    const out = rows.map((r, i) => {
      if (!Array.isArray(r)) return r;
      const e = {g: r[5], a: r[6], m: r[9]},
        page = C.routeIn(r[11]),
        units = [e.g, e.a].filter(Boolean),
        subject =
          units.map(named).find(Boolean) ||
          (!page.bare && page.S.id) ||
          (photoSubj &&
            String(r[10] || '')
              .split(/\s+/)
              .filter(Boolean)
              .map(x => photoSubj(x))
              .find(Boolean)) ||
          units.map(x => named(aliases.get(x))).find(Boolean);
      if (!subject && units.length && unplaced) unplaced.push(i);
      // A capitalised word is enough for idUp to spell a flat unit. The free-text suggestion needs a registry match.
      const map = subject ? bind(f, subject) : x => (named(x) ? f(x, named(x)) : x),
        o = C.idReport(e, map),
        fix = r[7],
        alias = aliases.get(fix),
        suggested = named(fix) || (subject && alias && C.idUp(fix, subject) === alias ? subject : null),
        mapped = suggested ? f(fix, suggested) : fix;
      if (o === e && mapped === fix) return r;
      const w = r.slice();
      w[5] = o.g;
      w[6] = o.a;
      w[7] = mapped;
      w[9] = o.m;
      return w;
    });
    return out.every((r, i) => r === rows[i]) ? rows : out;
  }
  // A player's saved copy ({key: the JSON text of its value}, as userData hands it over) with the units of each subject's
  // progress, first-meeting cards and custom quiz mapped.
  const idSavedIn = (d, f = C.idIn) => C.idCopy(d, f);
  // The admin's two doors (tests/iddoors.test.js lists the crossings). Always compare keys in the old form before
  // mapping in either direction: that way a bare name and its full id meet even though only one contains a colon.
  // Two keys of one map that reach one unit once mapped (a draft that holds both forms of it: `coral:genus:Acropora` and
  // `Acropora`) are one entry: core.js idsRead alone would keep the first and drop the other's choices, which are Pierre's
  // (rule A1). Their values are merged: maps by key, any other value that disagrees by the later key's, the draft's own
  // order saying which is newer. What holds no such pair comes back as the very object.
  const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const put = (o, k, v) => Object.defineProperty(o, k, {value: v, enumerable: true, writable: true, configurable: true});
  const values = (o, map) => {
    if (!plain(o)) return o;
    let out = o;
    for (const [key, value] of Object.entries(o)) {
      const x = map(value);
      if (x !== value) {
        if (out === o) out = {...o};
        put(out, key, x);
      }
    }
    return out;
  };
  const mergeChoices = (a, b) => {
    if (!plain(a) || !plain(b)) return b;
    const out = {};
    Object.keys(a).forEach(k => put(out, k, k in b ? mergeChoices(a[k], b[k]) : a[k]));
    Object.keys(b).forEach(k => k in a || put(out, k, b[k]));
    return out;
  };
  function collide(v, f) {
    if (Array.isArray(v)) {
      let w = null;
      v.forEach((x, i) => {
        const y = collide(x, f);
        if (y !== x) (w = w || v.slice())[i] = y;
      });
      return w || v;
    }
    if (!plain(v)) return v;
    // a key that holds no colon is its own mapped key (a bare coral name, a photo id): only the others are asked
    const to = k => (k.includes(':') ? Object.keys(C.idsRead({[k]: 0}, f))[0] : k),
      keys = Object.keys(v),
      first = new Map();
    let out = null;
    keys.forEach(k => {
      const t = to(k),
        x = collide(v[k], f);
      if (first.has(t)) {
        const j = first.get(t);
        out = out || {...v};
        // Combining two nodes can bring the two spellings of a keyed slot together for the first time.
        put(out, j, collide(mergeChoices(out[j], x), f));
        delete out[k];
      } else {
        first.set(t, k);
        if (x !== v[k]) put((out = out || {...v}), k, x);
      }
    });
    return out || v;
  }
  // Units, pairs and lists or maps of them. For a flat subject the old ids are bare, so the colon check in
  // idsRead misses them. Curation has its own reader below, where a name can also be text for display.
  function doorIn(v, subject, f = C.idIn) {
    const map = bind(f, subject),
      part = collide(v, bind(C.idIn, subject));
    if (f !== C.idIn && C.subjectOf(subject).flat) {
      if (plain(part) && 'unit' in part) return field(part, 'unit', map);
      const names = {has: x => C.idUp(x, subject) !== x || !!C.idParts(x)};
      return C.idsFlat(part, names, map);
    }
    return C.idsRead(part, map);
  }
  // A published part can contain only a flag. Look only at unit slots, never a note, a photo or a display name.
  // A part without a unit yet follows the top level. An empty file keeps the old spelling.
  function firstUnit(p) {
    if (!p) return;
    const key = o => Object.keys(o || {})[0],
      pair = key(p.mont) || key(p.content?.pairs),
      flag = Object.values(p.flag || {}).find(x => x?.unit || x?.sp);
    return (
      key(p.genera) ||
      key(p.content?.nodes) ||
      pair?.split('|')[0] ||
      flag?.unit ||
      flag?.sp ||
      key(p.cn) ||
      Object.values(p.add || {})[0] ||
      Object.values(p.out || {})[0] ||
      key(Object.values(p.names || {})[0])
    );
  }
  const field = (o, key, fn) => {
    if (!plain(o) || !Object.hasOwn(o, key)) return o;
    const x = fn(o[key]);
    return x === o[key] ? o : {...o, [key]: x};
  };
  const keys = (o, fn, merge = mergeChoices) => {
    if (!plain(o)) return o;
    const entries = Object.keys(o).map(k => [k, fn(k)]);
    if (entries.every(([k, n]) => k === n)) return o;
    const out = {};
    for (const [k, n] of entries) put(out, n, Object.hasOwn(out, n) ? merge(out[n], o[k]) : o[k]);
    return out;
  };
  // In a tree's curation the old species values are record keys (s091), not unit ids (s:s091).
  // The subject's first name level selects the full id for those slots only. The rest goes through idsRead.
  function speciesPart(p, S, full) {
    const lv = S.names[0],
      pre = C.LEVELS[lv].pre;
    const species = x => {
      if (typeof x !== 'string' || !x || C.idParts(x)) return x;
      if (!full) return x.startsWith(pre) ? x.slice(pre.length) : x;
      return C.spUnitId(lv, x, S.id);
    };
    let out = p;
    for (const key of ['add', 'out']) out = field(out, key, m => values(m, species));
    out = field(out, 'cn', m => keys(m, species));
    out = field(out, 'genera', m => values(m, r => field(r, 'feat', a => keys(a, species))));
    return field(out, 'flag', m => values(m, r => field(r, 'sp', species)));
  }
  // One subject's part, in the spelling the latest published curation.json uses. Translate silently, never refuse.
  function doorOut(v, subject, published) {
    if (!published || !subject) return doorIn(v, subject);
    const S = C.subjectOf(subject),
      k = S.admin.cur,
      full = !!C.idParts((k && firstUnit(published[k])) || firstUnit(published)),
      f = full ? C.idUp : C.idIn;
    if (!S.flat) return speciesPart(doorIn(v, subject, f), S, full);
    if (!full) return doorIn(v, subject);
    const map = bind(f, subject),
      out = C.idsFlatCur(collide(v, bind(C.idIn, subject)), map);
    return field(out, 'flag', m => values(m, r => field(r, 'unit', map)));
  }
  const API = {idRowIn, idRowsIn, idAnswersIn, idStatsIn, idStmIn, idReportRowsIn, idSavedIn, doorIn, doorOut};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
