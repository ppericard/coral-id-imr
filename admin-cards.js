// Analyses › Learning › Cards (#analyses/learning/cards; REE-41, docs/decisions/2026-12-02-cards-seen-log.md,
// docs/spec/admin-players.md "Live analyses"): what players had been shown before the answers that followed, read live from
// the sheet's Cards tab (readEvents with cards: 1: the first-meeting cards shown and the comparisons opened, one row each,
// Device = the anonymous id of the device) joined by device to the answers (readAnswers with devs: 1: index 25, the Device of
// the device that sent the answer). Two descriptions, no verdict (rule A5: what it can conclude, and the answers it would
// take):
//  - First answers: a player's first answer on a genus, on a device whose log was already running (its first Cards row is
//    the start of its window), by whether the genus's card had been shown on that device before the answer. Right, against
//    the app's own expected chance (index 7), as the other pages read it.
//  - Comparisons: on each device that opened a comparison, the questions that offered the two genera together, before and
//    after its first opening: how often the shown one of the two was mixed up with the other. The mix-up that led to the
//    opening (the last offer before it, a mix-up of that pair, under LEAD) is left out of before: the page offers the
//    comparison after a wrong answer, so keeping it would read as an improvement by itself.
// It describes what followed; it never says what a card or a comparison caused (the players who read them are not the
// others, and the answers also improve with time). A Cards row names a device, never a player, and nothing here names one:
// no player, no device id on screen (rule D2, D7). Every subject's, through this one code path (rule S1; admin.js EVERY):
// the Corals | Fish | Sea slugs switch picks the subject, whose own units (SUBJECTS one, many, analyses one, many) and names
// (repUnit) the page uses; nothing in cardsRead depends on the subject but its id.
//
// The pure part (cardsParse, cardsRead, CARDS) runs in Node too: tests/cardsview.test.js.
(function (root) {
  const K = typeof module !== 'undefined' && module.exports ? require('./core.js') : root;
  // DEV: the index of the Device in a readAnswers row asked with devs (Code.gs answers_; 24 is the replay rows' answer id).
  // FIRST: the first answers each group needs before the two are put side by side; PAIR_DEVS and PAIR_OFFERS: the devices,
  // and the offers on each side of the opening, a comparison needs. LEAD: how soon after a mix-up an opening is taken to
  // follow it. SHOW: the rows of a table before "more". READ: the rows readEvents serves of the Cards tab (Code.gs CARDS_READ,
  // the newest); a read that fills it (cardsCut) may have lost the rows that began a device's log, so a device whose first row
  // read is within GRACE (a week) of the oldest row read is left out (its first card or opening may be older).
  const CARDS = {DEV: 25, FIRST: 30, PAIR_DEVS: 5, PAIR_OFFERS: 50, LEAD: 120000, SHOW: 12, READ: 10000, GRACE: 7 * 864e5};
  const SEP = '\u0000';
  // The time of the oldest row of a Cards read when the read is cut (the tab holds more than it served: nearly READ rows
  // came, some archived devices' rows being left out of them), else 0: the log is whole.
  const cardsCut = rows => {
    const L = (Array.isArray(rows) ? rows : []).filter(r => Array.isArray(r) && isFinite(Number(r[1])));
    return L.length >= CARDS.READ * 0.9 ? Math.min(...L.map(r => Number(r[1]))) : 0;
  };
  // The answers and the Cards rows without the players and devices the admin left out of the statistics (Players' Leave out:
  // readAnswers excluded, the player list's excluded; the rows' first column, as analysis.js leftOut), and without the
  // Cards rows of a device whose every answer is one of theirs. rows: every row of the answer log read with devices (every
  // subject's), C: cardsParse's rows.
  function cardsLeftOut(rows, C, excluded) {
    const sx = new Set(Array.isArray(excluded) ? excluded : []),
      R = Array.isArray(rows) ? rows : [];
    if (!sx.size) return {rows: R, cards: C};
    const out = new Set(),
      kept = new Set();
    R.forEach(r => {
      const d = r && r[CARDS.DEV];
      if (typeof d === 'string' && d) (sx.has(r[0]) ? out : kept).add(d);
    });
    return {rows: R.filter(r => !(r && sx.has(r[0]))), cards: C.filter(c => !out.has(c.dev) || kept.has(c.dev))};
  }
  // The rows of the Cards tab as readEvents serves them ([id, time ms, device, kind, message, where, page, detail, app,
  // browser]) as {t, dev, k: 'card' | 'cmp', s: subject, u: the unit | a, b: the pair, smaller first, st}. An older script
  // answers the Events tab to cards: 1, which holds neither kind: nothing comes out. Units read as the sheet keeps them (idIn).
  function cardsParse(rows, idIn = K.idIn) {
    const out = [];
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if (!Array.isArray(r) || (r[3] !== 'card' && r[3] !== 'cmp')) return;
      let d = null;
      try {
        d = JSON.parse(r[7] || '{}');
      } catch (e) {}
      const dev = String(r[2] || ''),
        t = Number(r[1]),
        s = d && typeof d.s === 'string' ? d.s : '';
      if (!dev || !isFinite(t) || !s) return;
      if (r[3] === 'card') {
        const u = idIn(String(r[4] || ''), s);
        if (u) out.push({t, dev, k: 'card', s, u, st: d.st ? 1 : 0});
        return;
      }
      const P = String(r[4] || '')
        .split('|')
        .map(x => idIn(x, s))
        .sort();
      if (P.length === 2 && P[0] && P[1] && P[0] !== P[1]) out.push({t, dev, k: 'cmp', s, a: P[0], b: P[1]});
    });
    return out;
  }
  const grp = () => ({n: 0, ok: 0, oke: 0, exp: 0, en: 0, devs: new Set()});
  function gadd(g, r) {
    g.n++;
    if (r[4]) g.ok++;
    if (typeof r[7] === 'number') {
      g.en++;
      g.exp += r[7];
      if (r[4]) g.oke++;
    }
    g.devs.add(r[CARDS.DEV]);
  }
  // The two descriptions, for one subject. A: that subject's answer rows read with devs (a deleted account's left out by the
  // caller, rule D7); C: cardsParse's rows of every subject, sid the subject read (the start of a device's window is its
  // first row of any subject: the log was running). Returns
  //   {nCard, nCmp, devs, joined, since, first: {with, none, ready, need}, units: [{u, devs, n, ok, exp, en}],
  //    cmp: {nb, mb, na, ma, devs, units, ready}, pairs: [{a, b, devs, both, nb, mb, na, ma}]}
  // where a group is {n: first answers, ok, oke (right among those with an expectation), exp, en (answers with one), devs}.
  function cardsRead(A, C, sid, from = 0) {
    const rows = (Array.isArray(A) ? A : [])
        .filter(r => Array.isArray(r) && r[0] && r[2] && typeof r[1] === 'number')
        .sort((x, y) => x[1] - y[1]),
      L = Array.isArray(C) ? C : [],
      mine = L.filter(c => c.s === sid),
      W0 = new Map(),
      cardAt = new Map(),
      byDev = new Map();
    let since = 0;
    L.forEach(c => {
      if (!W0.has(c.dev) || c.t < W0.get(c.dev)) W0.set(c.dev, c.t);
    });
    // from (cardsCut): the devices that may have begun before the rows read are left out of both descriptions
    const skip = new Set();
    if (from) W0.forEach((w, d) => w <= from + CARDS.GRACE && skip.add(d));
    mine.forEach(c => {
      if (!since || c.t < since) since = c.t;
      if (c.k !== 'card') return;
      const k = c.dev + SEP + c.u;
      if (!cardAt.has(k) || c.t < cardAt.get(k)) cardAt.set(k, c.t);
    });
    rows.forEach(r => {
      const d = r[CARDS.DEV];
      if (typeof d !== 'string' || !d) return;
      if (!byDev.has(d)) byDev.set(d, []);
      byDev.get(d).push(r);
    });
    // First answers: each player's first answer on a genus (any device), kept when it was given on a device whose log was
    // already running; "with" when that device had been shown the genus's card before it.
    const firstOf = new Map(),
      withC = grp(),
      none = grp(),
      U = new Map();
    rows.forEach(r => {
      const k = r[0] + SEP + r[2];
      if (!firstOf.has(k)) firstOf.set(k, r);
    });
    firstOf.forEach(r => {
      const d = r[CARDS.DEV];
      if (typeof d !== 'string' || !d || !W0.has(d) || skip.has(d) || r[1] < W0.get(d)) return;
      const c = cardAt.get(d + SEP + r[2]);
      if (c == null || c > r[1]) return gadd(none, r);
      gadd(withC, r);
      if (!U.has(r[2])) U.set(r[2], grp());
      gadd(U.get(r[2]), r);
    });
    const units = [...U]
      .map(([u, g]) => ({u, devs: g.devs.size, n: g.n, ok: g.ok, exp: g.exp, en: g.en}))
      .sort((x, y) => y.n - x.n || y.devs - x.devs || (x.u < y.u ? -1 : 1));
    // Comparisons: each device's first opening of a pair, the offers of the pair before and after it.
    const open = new Map();
    mine
      .filter(c => c.k === 'cmp')
      .forEach(c => {
        const k = c.dev + SEP + c.a + SEP + c.b;
        if (skip.has(c.dev)) return;
        if (!open.has(k) || c.t < open.get(k).t) open.set(k, c);
      });
    const P = new Map(),
      cmp = {nb: 0, mb: 0, na: 0, ma: 0, devs: new Set(), units: 0};
    open.forEach(c => {
      let nb = 0,
        mb = 0,
        na = 0,
        ma = 0,
        last = null;
      (byDev.get(c.dev) || []).forEach(r => {
        const g = r[2];
        if (g !== c.a && g !== c.b) return;
        const o = g === c.a ? c.b : c.a;
        if (
          !String(r[10] || '')
            .split(/\s+/)
            .includes(o)
        )
          return;
        const mix = !r[4] && r[3] === o ? 1 : 0;
        if (r[1] < c.t) {
          nb++;
          mb += mix;
          last = {t: r[1], mix};
        } else {
          na++;
          ma += mix;
        }
      });
      // the mix-up that led to the opening is not "before"
      if (last && last.mix && c.t - last.t <= CARDS.LEAD) {
        nb--;
        mb--;
      }
      const key = c.a + SEP + c.b,
        p = P.get(key) || {a: c.a, b: c.b, devs: new Set(), both: 0, nb: 0, mb: 0, na: 0, ma: 0};
      P.set(key, p);
      p.devs.add(c.dev);
      if (nb > 0 && na > 0) {
        p.both++;
        p.nb += nb;
        p.mb += mb;
        p.na += na;
        p.ma += ma;
        cmp.nb += nb;
        cmp.mb += mb;
        cmp.na += na;
        cmp.ma += ma;
        cmp.devs.add(c.dev);
        cmp.units++;
      }
    });
    const pairs = [...P.values()]
      .map(p => ({...p, devs: p.devs.size}))
      .sort((x, y) => y.both - x.both || y.devs - x.devs || y.na + y.nb - (x.na + x.nb) || (x.a + x.b < y.a + y.b ? -1 : 1));
    const devsHere = new Set(mine.map(c => c.dev));
    return {
      nCard: mine.filter(c => c.k === 'card').length,
      nCmp: mine.filter(c => c.k === 'cmp').length,
      devs: devsHere.size,
      joined: [...devsHere].filter(d => byDev.has(d)).length,
      since,
      first: {
        with: withC,
        none,
        ready: withC.n >= CARDS.FIRST && none.n >= CARDS.FIRST,
        need: [Math.max(0, CARDS.FIRST - withC.n), Math.max(0, CARDS.FIRST - none.n)]
      },
      units,
      cmp: {
        nb: cmp.nb,
        mb: cmp.mb,
        na: cmp.na,
        ma: cmp.ma,
        devs: cmp.devs.size,
        units: cmp.units,
        ready: cmp.devs.size >= CARDS.PAIR_DEVS && cmp.nb >= CARDS.PAIR_OFFERS && cmp.na >= CARDS.PAIR_OFFERS
      },
      pairs,
      left: skip.size
    };
  }
  const API = {CARDS, cardsParse, cardsRead, cardsCut, cardsLeftOut};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);

// ---- The admin view (browser only: admin.js state and helpers) ----
const CARDS_PAGE = 'analyses/learning/cards';
// The Cards log joined to the answers: CRD (admin.js loadCards) holds the Cards tab's rows and the answer log read with
// devices; read once for each subject on screen (CRD.res).
// The players and devices left out of the statistics (Players › List › Leave out) are left out, as the Analyses report does
// (analysis.js leftOut): the player list's ids when loaded (the freshest after a Leave out), else the answer read's. The
// reading is kept for the subject and the ids it was made with.
function cardsOf(S) {
  const r = (CRD.res = CRD.res || {}),
    ex = (typeof USERS !== 'undefined' && USERS && Array.isArray(USERS.excluded) && USERS.excluded) || CRD.excluded || [],
    k = S.id + '|' + ex.join(',');
  if (!r[k]) {
    const L = cardsLeftOut(
      CRD.ans.filter(x => !goneRow(x)),
      cardsParse(CRD.cards),
      ex
    );
    r[k] = cardsRead(subjRows(L.rows, S.id), L.cards, S.id, cardsCut(CRD.cards));
  }
  return r[k];
}
function renderCards() {
  status();
  const here = cur,
    S = ASUBJ,
    head = since =>
      `<div class="adm-shead"><button type="button" class="adm-fchip plain" data-cload title="Read the log again">↻</button>${since ? `<small class="note">since ${since}</small>` : ''}</div>`,
    bind = () => {
      const b = $v.querySelector('[data-cload]');
      if (b)
        b.onclick = () => {
          sheetAgain('cards');
          render();
        };
    };
  if (!CRD) {
    $v.innerHTML = head() + '<p class="note">Loading…</p>';
    bind();
    loadCards().then(() => cur === here && render());
    return;
  }
  // kept 5 minutes (an error 30 s): drawn again once when a newer read comes in
  if (Date.now() - crdAt >= (CRD.err ? 30000 : 300000)) {
    const was = CRD;
    loadCards().then(x => x !== was && cur === here && render());
  }
  if (CRD.err) {
    $v.innerHTML = head() + `<p class="note">${esc(CRD.err)}</p>`;
    bind();
    return;
  }
  // the subject's registry names its units (a fish family by its name, not by its id's key): read once, then drawn again
  if (!reg(S)) regLoad(S).then(() => cur === here && reg(S) && render());
  const R = cardsOf(S),
    FIRST = CARDS.FIRST,
    // the subject's own words for its units: "genus" / "genera" (the corals, the sea slugs), "family or genus" / "families and
    // genera" (the fish: its questions ask families, genera and species units)
    one = ((S.analyses && S.analyses.one) || S.one).toLowerCase(),
    n = x => x.toLocaleString(),
    rate = (a, m) => (m ? pct(a, m) : '–'),
    tbl = (cols, rows, tall) =>
      `<div class="adm-tscroll${tall ? ' tall' : ''}"><table class="adm-tbl"><thead><tr>${cols
        .map(c => (c.startsWith('n:') ? `<th class="n">${c.slice(2)}</th>` : `<th>${c}</th>`))
        .join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`,
    // right against the app's expected chance, in points: over the answers that carry an expectation
    diff = g => {
      const v = g.en ? Math.round((100 * (g.oke - g.exp)) / g.en) : null;
      return v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
    },
    grow = (t, g) =>
      `<tr><td>${t}</td><td class="n">${g.n}</td><td class="n">${rate(g.ok, g.n)}</td><td class="n">${g.en ? pct(g.exp, g.en) : '–'}</td><td class="n">${diff(g)}</td></tr>`;
  if (!R.devs && !R.nCard && !R.nCmp) {
    $v.innerHTML = head() + '<p class="note">Not enough data yet: no card or comparison logged yet.</p>';
    bind();
    return;
  }
  const kp = kpis([
      ['Cards shown', n(R.nCard)],
      ['Comparisons opened', n(R.nCmp)],
      ['Devices', n(R.devs)],
      ['Devices with answers', n(R.joined)]
    ]),
    // each table's own line of what it can conclude (rule A5), with what it would take
    fnote = R.first.ready
      ? ''
      : `<p class="note">Not enough data yet: ${R.first.with.n} first answers after a card and ${R.first.none.n} with no card logged, ${FIRST} of each needed.</p>`,
    firstSec = `<section class="adm-scard wide" data-cards="first"><h3>First answers on a ${esc(one)}</h3>${fnote}${
      R.first.with.n + R.first.none.n
        ? tbl(
            ['', 'n:First answers', 'n:Right', 'n:Expected', 'n:Right − expected'],
            [grow('After its card', R.first.with), grow('No card logged', R.first.none)]
          )
        : ''
    }</section>`,
    uRows = R.units.map(
      u =>
        `<tr><td>${repUnit(u.u, true, S)}</td><td class="n">${u.n}</td><td class="n">${rate(u.ok, u.n)}</td><td>${sbar(u.ok, u.n || 1)}</td></tr>`
    ),
    unitSec = R.units.length
      ? `<section class="adm-scard wide" data-cards="units"><h3>${esc(manyWord(S))} after their card</h3>${tbl(
          [stopWord(S), 'n:First answers', 'n:Right', ''],
          uRows,
          uRows.length > CARDS.SHOW
        )}</section>`
      : '',
    C = R.cmp,
    cnote = C.ready
      ? ''
      : `<p class="note">Not enough data yet: ${C.devs} ${C.devs === 1 ? 'device' : 'devices'} with offers on both sides of a comparison, ${C.nb} offers before and ${C.na} after; ${CARDS.PAIR_DEVS} devices and ${CARDS.PAIR_OFFERS} offers on each side needed.</p>`,
    crow = (t, m, o) => `<tr><td>${t}</td><td class="n">${o}</td><td class="n">${m}</td><td class="n">${rate(m, o)}</td></tr>`,
    pRows = R.pairs.map(
      p =>
        `<tr><td>${repUnit(p.a, true, S)} / ${repUnit(p.b, true, S)}</td><td class="n">${p.devs}</td><td class="n">${p.both ? `${p.mb}/${p.nb}` : '–'}</td><td class="n">${p.both ? `${p.ma}/${p.na}` : '–'}</td></tr>`
    ),
    cmpSec = `<section class="adm-scard wide" data-cards="cmp"><h3>After a comparison</h3>${cnote}${
      C.units
        ? tbl(['', 'n:Offers', 'n:Mixed up', 'n:Rate'], [crow('Before it opened', C.mb, C.nb), crow('After it opened', C.ma, C.na)])
        : ''
    }${
      pRows.length
        ? tbl(['Pair', 'n:Devices', 'n:Mixed up before', 'n:Mixed up after'], pRows, pRows.length > CARDS.SHOW)
        : '<p class="note">None opened yet.</p>'
    }</section>`;
  // a read that filled the Cards tab's window: the devices whose log may begin before it are left out of both tables
  const cut = R.left
    ? `<p class="note">${R.left} ${R.left === 1 ? 'device' : 'devices'} left out: the log's oldest rows are past the ${n(CARDS.READ)} read.</p>`
    : '';
  $v.innerHTML = head(R.since ? dateText(R.since, 'dm') : '') + kp + cut + `<div class="adm-sgrid">${firstSec}${unitSec}${cmpSec}</div>`;
  bind();
}
