  // A player's saved data (the sheet's Data, Code.gs save), with the keys of the subjects after the first (fish:
  // reefid-sync-fish-*) that the saved copy holds and the incoming one lacks kept from the saved copy: an app from before
  // that subject saves its whole record without them, and replacing the record would erase that progress, which no
  // answer log can rebuild. saved, data: {key: value}; returns the data to save.
  function keepSubjectKeys(saved, data) {
    const out = {...(data || {})},
      pre = SUBJECTS.slice(1).map(S => KEYS.SYNC + S.id + '-');
    Object.keys(saved || {}).forEach(k => {
      if (!(k in out) && pre.some(x => k.startsWith(x))) out[k] = saved[k];
    });
    return out;
  }

  // The draft is never published as a whole copy: it is merged, key by key, onto the latest published curation.
  // merge3(base, mine, theirs): base = the published curation this draft started from; a key I changed since base
  // keeps my value, every other key takes the published one (so choices published from another browser or device
  // are never lost). Objects merge key by key; lists and plain values are single choices. Same choice on both sides = conflict, mine wins.
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o),
    eq = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  // conf (optional): collects the paths where both sides changed the same choice differently, so Publish can say which
  // published choices this draft replaced (the rule stays the same: mine wins).
  // The maps whose values are single choices though objects: the content editor's entries ({v, was, src, t, by}, written
  // whole at each Save: contentSet), a node's under content nodes <id> and the pairs under content pairs. Merged key by
  // key, a hide on one device (v null, read as no change from a slot never edited) and a rewording on another would mix
  // into one entry; whole, they conflict and mine wins.
  const wholeAt = p =>
    (p.length >= 3 && p[p.length - 3] === 'content' && p[p.length - 2] === 'nodes') ||
    (p.length >= 2 && p[p.length - 2] === 'content' && p[p.length - 1] === 'pairs');
  function merge3(base, mine, theirs, conf, path = []) {
    const b = isObj(base) ? base : {},
      m = isObj(mine) ? mine : {},
      t = isObj(theirs) ? theirs : {},
      whole = wholeAt(path),
      out = {};
    new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)]).forEach(k => {
      const both = isObj(m[k]) && isObj(t[k]) && !whole;
      if (conf && !both && !eq(m[k], b[k]) && !eq(t[k], b[k]) && !eq(m[k], t[k])) conf.push([...path, k]);
      const v = eq(m[k], b[k]) ? t[k] : eq(t[k], b[k]) ? m[k] : both ? merge3(b[k], m[k], t[k], conf, [...path, k]) : m[k];
      // A copy, never a shared object: setQ & co. edit DRAFT's maps in place, and a map shared with SAVED would change
      // both, hiding the edit from Publish.
      if (v !== undefined && !(isObj(v) && !Object.keys(v).length && k !== 'genera'))
        out[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    });
    return out;
  }
  // An old draft saved before drafts kept their base: add what it has on top of the published curation, never remove.
  function mergeOld(mine, theirs) {
    const m = isObj(mine) ? mine : {},
      t = isObj(theirs) ? theirs : {},
      out = {...t};
    Object.keys(m).forEach(k => {
      out[k] = isObj(m[k]) && isObj(t[k]) ? mergeOld(m[k], t[k]) : m[k] === undefined ? t[k] : m[k];
    });
    return out;
  }

  // Two admin tabs in one browser: each keeps its draft in memory and writes all of it to localStorage on every click, so
  // without a merge the last tab clicked would erase the other tab's clicks. When another tab writes its draft, this tab
  // merges it onto its own: shared = the draft both tabs last agreed on (what this tab last wrote or took),
  // mine = this tab's draft, other = the one just written. Returns the merged draft and whether this tab must write it back
  // (it holds clicks the other tab lacks). Compared without key order, so two tabs never bounce the same draft back and forth.
  const canon = o =>
    JSON.stringify(o, (k, v) =>
      isObj(v)
        ? Object.keys(v)
            .sort()
            .reduce((a, x) => ((a[x] = v[x]), a), {})
        : v
    );
  function mergeTabs(shared, mine, other) {
    const draft = merge3(shared, mine, other);
    draft.genera = draft.genera || {};
    return {draft, share: canon(draft) !== canon(other), changed: canon(draft) !== canon(mine)};
  }

  // The ultimate exam on the level record (score.js ultPct; docs/decisions/2026-12-03-ultimate-exam-core.md), in a merge of
  // two devices or two accounts: o, the merged record; x and y, the two sides. um, the time it was passed: the larger, so
  // a pass is never lost; ux, the exam under way: the one with the later time (ts), whichever side answered more.
  function ultKeep(o, x, y) {
    const um = Math.max(Number(x.um) || 0, Number(y.um) || 0),
      ux = [x.ux, y.ux].filter(isObj).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0))[0];
    if (um) o.um = um;
    else delete o.um;
    if (ux) o.ux = JSON.parse(JSON.stringify(ux));
    else delete o.ux;
  }
  // Two devices on one account (app.js mergeSaved): three-way merge of the per-genus progress. B = the record as last
  // sent or received, P = this device, R = the record just pulled. Counts add up (R + P - B), so neither side's answers
  // are lost or counted twice; the latest local state wins for the per-genus model when this device answered since B.
  function mergeProgress(B, P, R) {
    const Z = {ok: 0, ko: 0, streak: 0},
      out0 = {};
    B = B || {};
    P = P || {};
    R = R || {};
    new Set([...Object.keys(R), ...Object.keys(P)]).forEach(g => {
      const b = B[g] || Z,
        l = P[g] || Z,
        r = R[g] || Z,
        out = {...r};
      out.ok = Math.max(0, (r.ok || 0) + (l.ok || 0) - (b.ok || 0));
      out.ko = Math.max(0, (r.ko || 0) + (l.ko || 0) - (b.ko || 0));
      // Typed questions (ty, faOf): added up like the counts.
      const ty = Math.max(0, (r.ty || 0) + (l.ty || 0) - (b.ty || 0));
      if (ty) out.ty = ty;
      else delete out.ty;
      // A record recalculated here for the photo memory (pm, memRecalc) with no answer of its own counts as this device's
      // model only while the other side has not moved since B: answers saved from another device win over a mere
      // recalculation (an old copy reopened must not undo a passed exam), and the recalculation is applied to them after
      // the merge (model.js memRecalcAll).
      // The same for a record this device adopted from the sheet's full replay (rv, the rules version: sync.js
      // replayAdopt): it replaces the copy of the same answers, unless the other side has answered since.
      const moved = x => (x.ok || 0) + (x.ko || 0) !== (b.ok || 0) + (b.ko || 0) || (x.h || '') !== (b.h || ''),
        mine = moved(l) || (((l.pm || 0) !== (b.pm || 0) || (l.rv || 0) !== (b.rv || 0)) && !moved(r));
      out.streak = mine ? l.streak || 0 : r.streak || 0;
      if (mine && l.h) out.h = l.h;
      if (mine)
        // vr: the Elo step's volatility (app.js abilityStep), part of the model the device that played updated; lt: the
        // global level at the genus's last own step (levelMove), which goes with its th.
        // dp, ds: the domain-score bar's posterior and bar (domStep), the model of that device's answers like pg.
        // vl: the variant groups the log left (replayedOf), cleared by that device's right answers (model.js varRight).
        // bx: a species' box (replayProgress bxStep), the log's, with that device's answers on top.
        // st: the player state's part (ability.js stateParts), which goes with th; on the global level sc and sv, the
        // readers' scale and the model's version it was scored with (stateScore), and the pace and the enlarging habit
        // (tp, zh: ability.js stateTime), parts of that device's state.
        'lv run L pg dp ds pm rv th lt vr ro ex mx vl bx st sc sv tp zh'.split(' ').forEach(k => {
          if (l[k] !== undefined) out[k] = l[k];
          else delete out[k];
        });
      // The photo memory's parts (sm, the global level's: ability.js stateMem), one per observation: the device that
      // played keeps its own, and an observation only the other device met keeps the other's, so neither device's
      // meetings are lost.
      const sm = {...(isObj(r.sm) ? r.sm : {}), ...(mine && isObj(l.sm) ? l.sm : {})};
      if (Object.keys(sm).length) out.sm = sm;
      else delete out.sm;
      // The variant groups left (vl), less every group either device has cleared since B: one B has,
      // missing from a side that holds the same replay (its rv, B's), which only a right answer there takes away (model.js
      // varRight). A group stays left only while neither device has answered it right, as the log will say.
      const cleared = x =>
          Array.isArray(b.vl) && (x.rv || 0) === (b.rv || 0) ? b.vl.filter(g => !(Array.isArray(x.vl) ? x.vl : []).includes(g)) : [],
        cut = [...cleared(l), ...cleared(r)];
      if (Array.isArray(out.vl) && cut.length) {
        out.vl = out.vl.filter(g => !cut.includes(g));
        if (!out.vl.length) delete out.vl;
      }
      // Times for the comeback after a break (model.js): the latest answer (at) and the latest day answered right (dl) of
      // either device; days answered right (dd) the larger count (two devices on different days count one less: safe side).
      ['at', 'dl', 'dd'].forEach(k => {
        const v = Math.max(Number(l[k]) || 0, Number(r[k]) || 0);
        if (v) out[k] = v;
        else delete out[k];
      });
      if (l.cor || r.cor) out.cor = 1;
      if (l.du || r.du) out.du = 1;
      ultKeep(out, l, r);
      // Mix-ups (conf: genus answered instead) and offers (off: genus offered as a wrong choice) add up across devices, and
      // so do the global level's answer times (rt, rtWeight: how many timed answers took each tenth of a second) and a
      // Find the X's share of the mix-ups and offers (fc, fo: core.js faOf takes them out of the false-alarm rate).
      ['conf', 'off', 'fc', 'fo', 'rt', 'tyk'].forEach(f => {
        const c = {...(r[f] || {})};
        Object.keys(l[f] || {}).forEach(k => {
          const v = (c[k] || 0) + l[f][k] - ((b[f] || {})[k] || 0);
          if (v > 0) c[k] = v;
          else delete c[k];
        });
        if (Object.keys(c).length) out[f] = c;
        else delete out[f];
      });
      // Photos seen [shown, right]: added up like the mix-ups, so two devices never lose or double-count a photo.
      const ps = {...(r.ps || {})};
      Object.keys(l.ps || {}).forEach(f => {
        const x = ps[f] || [0, 0],
          y = l.ps[f],
          z = (b.ps || {})[f] || [0, 0];
        ps[f] = [0, 1].map(i => Math.max(0, x[i] + y[i] - z[i]));
      });
      if (Object.keys(ps).length) out.ps = ps;
      else delete out.ps;
      if (out.ok + out.ko || out.h) out0[g] = out;
    });
    return out0;
  }

  // Two accounts of one person merged in the admin (user management): A = the name that goes away, B = the
  // name kept, both as saved by the app (progData: localStorage key -> string). Every saved key merges by its rule in
  // SAVED_MERGE, the table the devices' merges read too (sync.js mergeSaved, signIn): the achievements of both accounts,
  // the newer leaderboard choice, the notices told, the first-launch records (so the replay after the merge applies each
  // account's answers' priors at their times) and the surprise cards met on either. Their answers are different answers,
  // so counts add up (ok, ko, mix-ups, offers, photos seen), milestones are kept if either has them, and the per-genus
  // model (ability th, knowledge L, recent results h...) comes from whichever account answered that genus more
  // (mergeUserP). Display settings are B's (A's where B has none); bonus genera unlocked or on (bon) on either stay so
  // (quizUnion). Returns B's data with the merged records.
  // Each subject's progress and quiz settings are merged on their own (SUBJECTS: reefid-sync-<id>-progress, -quiz): a
  // subject neither account played stays out of the result; its opt-in sets (optin) on either stay on.
  function mergeUsers(A, B) {
    A = A || {};
    B = B || {};
    const J = (d, k) => {
      try {
        return JSON.parse(d[k] || 'null');
      } catch (e) {
        return null;
      }
    };
    const out = {...A, ...B},
      // (the first subject's progress always: the corals always run)
      keys = new Set([...Object.keys(A), ...Object.keys(B), subjKey(SUBJECTS[0].id, 'progress')]);
    keys.forEach(k => {
      const r = savedRule(k);
      if (!r) return;
      const a = J(A, k),
        b = J(B, k);
      // The account kept is the record merged into (mine), as this device's is at a sync.
      if (r.join) {
        if (a !== null || b !== null) out[k] = JSON.stringify(r.join(b, a));
        return;
      }
      if (!r.accounts) return;
      const v = r.accounts(b, a, r.S);
      if (v === undefined) delete out[k];
      else out[k] = JSON.stringify(v);
    });
    return out;
  }
  // The one-time notices a player has seen, on any device of the account (so a device holding an old copy of the account
  // never shows again what another device showed): a list of tokens, one per
  // notice seen (progress.js: 'recalc:<note id>' an update note, 'rv:<version>' a rules version's card, 'mx:<unit>@<time>'
  // a learned mark taken away, 'sorry' the apology, 'hello:<subject>-<mode>' a subject's card, 'board' the leaderboard
  // note). It travels with the progress (KEYS.SYNC) and merges as the union (sync.js mergeSaved, signIn; mergeUsers), so
  // a notice told on one device is never told again on another. Anything but a short string is dropped; sorted.
  const TOLD = {KEY: KEYS.SYNC + 'told', MAX: 120};
  function toldUnion(a, b) {
    const out = new Set();
    [a, b].forEach(L => Array.isArray(L) && L.forEach(t => typeof t === 'string' && t && t.length <= TOLD.MAX && out.add(t)));
    return [...out].sort();
  }
  // The surprise cards (winks) two records have met (quiz.js winkMerge at a sync, mergeUsers for two accounts): {wink id:
  // answer count when shown}, the union, the earlier count kept; anything else in either is ignored (each surprise once
  // per player).
  function winkUnion(a, b) {
    const out = {};
    [a, b].forEach(r => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return;
      Object.keys(r).forEach(n => {
        const v = Math.max(0, Number(r[n]) || 0);
        if (!(n in out) || v < out[n]) out[n] = v;
      });
    });
    return out;
  }
  // How each saved key of a player merges when two records of one person meet (the sheet's Data: the reefid-sync keys,
  // KEYS.SYNC): two devices of one account at a sync (sync.js mergeSaved), this device's records at a sign-in to a known
  // account (sync.js signIn), two accounts merged in the admin (mergeUsers). One table, read by the three (Pierre,
  // 2026-12-10 06:39: one module per rule, never a copy; 06:57, REE-426: «oui, corrige la fusion pour garder les succès
  // des deux»). A key is global (reefid-sync-<name>: global) or a subject's (reefid-sync-<subject>-<name>, subjKey:
  // subject). Each rule:
  // - join(mine, other): the merged value of two parsed records, either possibly null. mine is the record merged into
  //   (this device's at a sync; the account's at a sign-in; the account kept, B, in mergeUsers), other the one coming in.
  //   Every path that merges the key calls it (savedJoin), so the three give one result.
  // - mine: the record merged into keeps its own value (A's only where B has none, in mergeUsers): a display setting.
  // - accounts(mine, other, S) / devices: where two accounts and two devices merge a key differently, each path's rule and
  //   why (rule S1: a named difference). accounts returns the merged value, undefined to leave the key out; devices names
  //   the device paths' own code.
  // tests/savedmerge.test.js fails when a key the app saves has no rule here.
  const tOf = x => (isObj(x) && Number(x.t)) || 0,
    // An absent side (null, undefined) always gives way to a present choice, a bare legacy 0 or 1 included (a 0 merged
    // into nothing must stay 0: progress.js boardOn reads an absent choice as on). Codex review #1873.
    newestT = (m, o) => (m == null ? o : o == null ? m : tOf(o) > tOf(m) ? o : m),
    // Two achievement records (SAVED_MERGE ach; the restart after Codex review #1873, rule W27): a version never decides
    // which achievements a merge keeps. The recount that turns an older record into a current one (progress.js
    // achMigrate, achPending: core.js achRecount on the player's progress) needs the progress and the units of a device,
    // which the admin's merge and the sheet do not have; so the merge keeps every achievement of both records (the
    // earliest date of each, the feats as mergeAch merges them) and labels the result with the older of their versions
    // (a side without a record or a version gives none). A result below ACH_V is recounted where it lands: on the device
    // right after the merge (sync.js mergeSavedIn), at the next start (app.js: achMigrate), so an achievement of an older
    // record is recounted, never kept as it is nor dropped, and recounting the union gives what recounting each side and
    // then merging would (achRecount keeps each achievement the progress meets, with its earliest date). Two current
    // records merge as before.
    achJoin = (m, o) => {
      const vs = [m, o].filter(x => isObj(x) && typeof x._v === 'number').map(x => x._v),
        v = vs.length ? Math.min(...vs) : undefined,
        A = isObj(m) ? JSON.parse(JSON.stringify(m)) : {},
        lab = x => {
          if (v === undefined) delete x._v;
          else x._v = v;
          return x;
        };
      // (both labelled v, mergeAch takes every achievement of the other)
      return lab(mergeAch(lab(A), isObj(o) ? lab({...o}) : o, v));
    },
    MINE = {mine: true},
    NO_REPLAY = {
      accounts: () => undefined,
      devices: 'set when a replay is adopted (sync.js mergeSubject, replayAdopt)',
      why: 'the merged record of two accounts is no replay of the two logs together'
    },
    NOT_YET = 'two accounts: not merged yet, the account kept keeps its own';
  const SAVED_MERGE = {
    global: {
      // The achievements: both records, every achievement with its earliest date, the best run, the feats (achJoin,
      // mergeAch); a result older than ACH_V is recounted on the device (progress.js achMigrate).
      ach: {join: achJoin},
      // The leaderboard choice ({v, t}, progress.js BOARD; a bare 0 or 1 the older form): the newer by its time t; on the
      // same time, mine; an absent side gives way to the other.
      board: {join: newestT},
      // The one-time notices told (TOLD): the union.
      told: {join: (m, o) => toldUnion(m, o)},
      // The subject on screen and the display settings: the record merged into keeps its own.
      subject: MINE,
      theme: MINE,
      size: MINE,
      settings: MINE,
      palette: MINE,
      cvd: MINE,
      order: MINE,
      pview: MINE,
      gview: MINE,
      cmpview: MINE,
      lkswiped: MINE
    },
    subject: {
      // The first-launch record: the union of both histories (startUnion).
      start: {join: (m, o) => startUnion(m, o)},
      // The surprise cards met: the union, the earlier count kept (winkUnion).
      wink: {join: (m, o) => winkUnion(m, o)},
      // The progress. Two accounts: different answers, so counts add up and the busier account's model wins per genus
      // (mergeUserP). Two devices: one history seen twice, so a three-way merge on the last record both shared (R + P - B:
      // mergeProgress, sync.js mergeSubject and signIn), which needs that shared record.
      progress: {
        accounts: (m, o) => mergeUserP(o || {}, m || {}),
        devices: 'three-way on the record both last shared (mergeProgress)',
        why: "two accounts' answers are different answers; two devices' are one history"
      },
      // The quiz settings. Two accounts: quizUnion. Two devices: per opt-in the newer choice by its time, after the progress
      // reset's check (sync.js mergeSubject).
      quiz: {
        accounts: (m, o, S) => (m || o ? quizUnion(o, m, S) : undefined),
        devices: 'per opt-in the newer choice by its time, after the reset check (sync.js mergeSubject)',
        why: "one account's devices make one sequence of choices; two accounts' choices were made apart"
      },
      // The rules version the progress was replayed with (sync.js RVK) and its structure stamp (stKey). Two accounts:
      // none, so every device of the account asks for the replay of both histories in time order (the sheet relabels the
      // answers; a merged model of 20 older right answers and 10 newer misses would keep pg 0.96 for good).
      rv: NO_REPLAY,
      st: NO_REPLAY,
      // The progress reset's time, the first-meeting cards and their offer, the custom quiz's selection.
      reset: {...MINE, devices: 'the newer reset decides which progress stays (sync.js mergeSubject)', why: NOT_YET},
      intro: {...MINE, devices: 'the cards seen on either (model.js introMerge)', why: NOT_YET},
      'intro-offer': {...MINE, devices: 'the newer offer (model.js introMerge)', why: NOT_YET},
      custom: {...MINE, devices: 'the newer selection by its time (sync.js mergeSavedIn)', why: NOT_YET}
    }
  };
  // The rule of saved key k (SAVED_MERGE), with its subject S (null for a global key); null for a key without one.
  function savedRule(k) {
    if (typeof k !== 'string' || !k.startsWith(KEYS.SYNC)) return null;
    const n = k.slice(KEYS.SYNC.length),
      S = SUBJECTS.find(x => n.startsWith(x.id + '-')) || null,
      T = S ? SAVED_MERGE.subject : SAVED_MERGE.global,
      name = S ? n.slice(S.id.length + 1) : n;
    return Object.prototype.hasOwnProperty.call(T, name) ? {...T[name], S} : null;
  }
  // Two parsed records of saved key k merged by its join (SAVED_MERGE): mine, the record merged into; other, the one
  // coming in. A key without a join keeps mine.
  function savedJoin(k, mine, other) {
    const r = savedRule(k);
    return r && r.join ? r.join(mine, other) : mine;
  }
  // One subject S's quiz settings of two accounts (SAVED_MERGE quiz): qa = the account that goes away, qb = the one kept.
  // qb's settings, the larger bu; an opt-in set (optin) on either stays on; a What I learn row turned off (k + 'O') stays
  // off only where both accounts have it off (or only one played the subject): on either stays on, a row on by default
  // included (tests/namesrows.test.js). An offer declined on either account is not made more often for the merge: the
  // larger "Not now" count.
  function quizUnion(qa, qb, S) {
    const q = {...(qa || {}), ...(qb || {}), bu: Math.max((qa || {}).bu || 0, (qb || {}).bu || 0)};
    S.optin.forEach(k => {
      if ((qa || {})[k] || (qb || {})[k]) q[k] = true;
      if (q[k] || (qa && qb && !(qa[k + 'O'] && qb[k + 'O']))) delete q[k + 'O'];
      const n = Math.max((qa || {})[k + 'N'] || 0, (qb || {})[k + 'N'] || 0);
      if (n) q[k + 'N'] = n;
    });
    return q;
  }
  // A part of the slate opened by choice (app.js UNITS opens: fish circle 3; docs/FISH_PATH.md): a "no" keeps its units
  // closed, and the player can still open them later. From the subject's quiz settings q and the part's key k. o: met
  // (one of its units already opened on a card), due (its
  // threshold reached), left (a unit of it not open yet), at (the answer clock, model.js tally). on: the player said yes, or was
  // never asked and has one of its units open (it opened by itself before the choice existed: kept on). row: My progress
  // offers to open it. ask: its card is due: never answered, or once more OPEN_AGAIN answers after a first "Not now"
  // (a "no" seen without its count counts as one), then never.
  const OPEN_AGAIN = 200;
  function openState(q, k, o = {}) {
    q = q || {};
    const v = q[k],
      on = v === true || (v === undefined && !!o.met),
      row = !on && !!o.due && !!o.left,
      ask = row && (v === undefined || (v === false && (q[k + 'N'] || 1) < 2 && (o.at || 0) >= (q[k + 'A'] || 0) + OPEN_AGAIN));
    return {on, row, ask};
  }
  // One subject's progress of two accounts (mergeUsers).
  function mergeUserP(a, b) {
    const P = {};
    const n = s => (s.ok || 0) + (s.ko || 0),
      add = (x, y) => {
        const o = {...(x || {})};
        Object.keys(y || {}).forEach(k => {
          o[k] = (o[k] || 0) + y[k];
        });
        return o;
      };
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(g => {
      const x = a[g] || {},
        y = b[g] || {},
        main = n(x) > n(y) ? x : y,
        o = {...(main === x ? y : x), ...main};
      // The progress comes from the same account as the rest of the model (a record with no pg gets it recomputed, never
      // the other account's): its domain-score bar (dp, ds) when it has one, the other account's never mixed in; else its
      // moving average.
      if (domOn(main)) {
        [o.dp, o.ds] = [main.dp.slice(), main.ds];
        delete o.pg;
      } else {
        delete o.dp;
        delete o.ds;
        if (typeof main.pg === 'number' || main.h || typeof main.L === 'number') o.pg = pgOf(main);
      }
      // The photo memory mark goes with that progress (memRecalc): the other account's would leave it uncorrected.
      if (main.pm) o.pm = main.pm;
      else delete o.pm;
      // The player state's part goes with the ability it gives (th), and so do the global level's scale and model version
      // (stateScore), the pace and the enlarging habit (tp, zh): never the other account's mixed in. The photo memory's
      // parts (sm) are the same person's meetings with each observation: the union, the account that answered more winning
      // on one both met.
      ['st', 'sc', 'sv', 'tp', 'zh'].forEach(k => (main[k] !== undefined ? (o[k] = main[k]) : delete o[k]));
      const sm = {...(isObj(x.sm) ? x.sm : {}), ...(isObj(y.sm) ? y.sm : {}), ...(isObj(main.sm) ? main.sm : {})};
      if (Object.keys(sm).length) o.sm = sm;
      else delete o.sm;
      // The level a genus's ability was last stepped against (lt, model.js levelRise) is the old account's: the merged
      // account's level is another, so the level's rise counts again from the genus's next own answer.
      delete o.lt;
      o.ok = (x.ok || 0) + (y.ok || 0);
      o.ko = (x.ko || 0) + (y.ko || 0);
      if ((x.ty || 0) + (y.ty || 0))
        o.ty = (x.ty || 0) + (y.ty || 0); // typed questions on the unit (faOf), the same person's
      else delete o.ty;
      o.streak = main.streak || 0;
      // Answer times (rt, the global level's) add up like the mix-ups, a Find the X's share of them too (fc, fo): the
      // same person's.
      ['conf', 'off', 'fc', 'fo', 'rt', 'tyk'].forEach(f => {
        const c = add(x[f], y[f]);
        if (Object.keys(c).length) o[f] = c;
        else delete o[f];
      });
      const ps = {...(x.ps || {})};
      Object.keys(y.ps || {}).forEach(f => {
        const p = ps[f] || [0, 0];
        ps[f] = [p[0] + y.ps[f][0], p[1] + y.ps[f][1]];
      });
      if (Object.keys(ps).length) o.ps = ps;
      else delete o.ps;
      if (x.cor || y.cor) o.cor = 1;
      if (x.du || y.du) o.du = 1;
      ultKeep(o, x, y);
      if (o.ok + o.ko || o.h) P[g] = o;
    });
    return P;
  }

