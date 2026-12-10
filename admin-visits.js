// Players › Visits (docs/ARCHITECTURE.md; the "layout A" mockup of the study of activity outside the quiz): who opens
// the app and what for, games or not, signed in or not, from data already logged: the pages-opened summaries of the
// sheet's Pages tab (admin.js loadPages, one or more rows a visit) and the once-a-visit `load` rows of its Events tab
// (admin.js loadEvents: the first page, the window width, installed or not), joined to the answer log (who ever
// answered) and the player list (names). One scrolling page under the filters Subject (all by default), Period, Visits
// ("Without a game" by default), Who and Device. One page for every subject (as the list of players, admin.js SHARED,
// the switch inert there): one list of visits, each
// marked with the subjects whose pages it opened, a page of each subject its own row (a fish page is logged as
// fish.<page>: core.js pageName, pageSubj). Loaded after admin.js, whose helpers it uses (esc, pct, sbar, kpis, dateText,
// clock, pname, store, sheetAgain, the loads, subjSvg); its words are in the page help (HELP.visits, rule A2).

// The pure part (VISITS, devClass, visitsOf, visitSubj, visitsPick, visitPeriods, visitKpis, visitorSubj, screensOf…) is
// in admin-visits-pure.js, loaded before this file (tests/visits.test.js).

/* ---------- The page ---------- */
const VF = Object.assign({subj: 'all', per: '30', vis: 'nogame', who: 'all', dev: 'all', by: 'day'}, store.get('reefid-admin-visits', {}));
if (!SUBJECTS.some(S => S.id === VF.subj)) VF.subj = 'all'; // a subject no longer listed: every subject
const VREPLAY = SUBJECTS.find(S => S.replay); // the subject whose genus sheets a summary lists, one by one
const VOPEN = new Set(); // the visitors unfolded
let vAll = false; // every visitor listed, not only the most recent
const VKIND = {in: 'Signed in', anon: 'Not signed in', never: 'Never answered'},
  VDEV = {phone: 'Phone', tablet: 'Tablet', computer: 'Computer'},
  VFROM = ['quiz', 'learn', 'progress', 'other'];
// A page of subject S, in its words (S: SUBJECTS; core.js pageName names a page for the concept, whatever the subject).
function vPage(p, S) {
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1),
    L = {
      home: 'Home',
      'learn.units': cap(S.many),
      'learn.sheet': sheetsLabel(S),
      'learn.look-alikes': 'Look-alikes',
      'learn.compare': 'Compare',
      'learn.basics': S.what + ' basics',
      'identify.key': S.what + ' ID Key',
      'practice.quiz': 'Quiz',
      'practice.custom': 'Custom quiz',
      'practice.duels': 'Duels',
      'practice.memory': 'Memory',
      progress: 'My progress',
      leaderboard: 'Leaderboard',
      'leaderboard.achievements': 'Achievements',
      tools: 'Tools',
      about: 'About',
      'about.delete-account': 'Delete my account',
      other: 'Other'
    };
  return L[p] || (p.startsWith('tools.') ? 'Tools › ' + p.slice(6) : p);
}
// The page groups of Pages opened, in the app's order; a page no group names goes to Other.
const VSECS = [
  ['Home', p => p === 'home'],
  ['Learn', p => p.startsWith('learn.')],
  ['Identify', p => p.startsWith('identify.')],
  ['Practice', visitGame],
  ['Progress', p => p === 'progress' || p === 'leaderboard' || p.startsWith('leaderboard.')],
  ['Other', () => true]
];
const VORDER = [
  'home',
  'learn.units',
  'learn.sheet',
  'learn.look-alikes',
  'learn.compare',
  'learn.basics',
  'identify.key',
  'practice.quiz',
  'practice.custom',
  'practice.duels',
  'practice.memory',
  'progress',
  'leaderboard',
  'leaderboard.achievements',
  'tools',
  'about'
];
const vMins = s => (s < 60 ? '<1 min' : s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h'),
  vHours = s => (s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h'),
  vDay = t => {
    const d = new Date(t),
      p2 = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  },
  vWhen = t => (t >= dayStart() ? 'today ' + dateText(t, 'hm') : clock(t)),
  vSeg = (k, L, label) =>
    `<span class="adm-qseg adm-sseg" role="group" aria-label="${label}">${L.map(
      ([v, w]) => `<button type="button" data-vf="${k}" data-v="${v}" aria-pressed="${VF[k] === v}">${w}</button>`
    ).join('')}</span>`;
// A subject's mark: its icon (the switch's, admin.js subjSvg), its name as its label.
const vMark = S => `<span class="adm-vsj" role="img" aria-label="${esc(S.name)}" title="${esc(S.name)}">${subjSvg(S)}</span>`,
  // The subjects a visit opened, marked (Corals, Fish, both).
  vMarks = v => `<span class="adm-vsjs">${v.subj.map(id => vMark(subjectOf(id))).join('')}</span>`,
  // Every subject on screen (the Subject filter on All).
  vMany = () => VF.subj === 'all' && SUBJECTS.length > 1;
// A page name (as logged: fish.<page> for a fish page) in its subject's words, marked with its subject when every subject
// is on screen or the page is another subject's than the one filtered (a visit's first page).
function vLab(n) {
  const [sid, p] = pageSubj(n),
    S = subjectOf(sid);
  return (vMany() || sid !== VF.subj ? vMark(S) : '') + esc(vPage(p, S));
}
// The rows the page reads: the Pages rows, the load rows, who answered and who signed in.
function vLoads() {
  return ((EVS && EVS.rows) || [])
    .filter(r => r[3] === 'load')
    .map(r => {
      let d = {};
      try {
        d = JSON.parse(r[7] || '{}');
      } catch (e) {}
      return {t: r[1], dev: r[2], w: Number(d.w) || 0, st: d.st ? 1 : 0, p0: typeof d.p0 === 'string' ? d.p0 : ''};
    });
}
// Computed once per read of the four, not at each filter click.
let VMEMO = {};
function vData() {
  if (VMEMO.p === PGS && VMEMO.e === EVS && VMEMO.a === ANS && VMEMO.u === USERS) return VMEMO.v;
  const named = new Map();
  ((USERS && USERS.users) || []).forEach(u => u.id && named.set(u.id, u.name));
  const answered = new Set(((ANS && (ANS.all || ANS.rows)) || []).map(r => r[0]));
  const v = visitsOf(PGS.rows || [], {
    split: pageSubj,
    order: SUBJECTS.map(S => S.id),
    answered,
    named,
    loads: vLoads(),
    // The genus sheets of a summary are data.json's genera (sync.js pvGenus): the replayed subject's.
    sheets: (VREPLAY || {}).id
  });
  VMEMO = {p: PGS, e: EVS, a: ANS, u: USERS, v};
  return v;
}
// The Screens card: the devices of the last 90 days by width band, then the most common sizes (screensOf). Not filtered,
// so it is drawn even when the filters keep no visit.
function vScreens(now) {
  const SC = screensOf(PGS.rows || [], now);
  return `<section class="adm-scard adm-hsec" data-visits="screens"><h3>Screens <small>${SC.n} devices, ${VISITS.SCREEN_DAYS} d</small></h3>${
    SC.n
      ? `<div class="adm-tscroll"><table class="adm-tbl" data-vsc="bands"><thead><tr><th>Width</th><th></th><th class="n">Devices</th><th class="n"></th></tr></thead><tbody>${SC.bands
          .map(b => `<tr><td>${esc(b.k)}</td><td>${sbar(b.n, SC.n)}</td><td class="n">${b.n}</td><td class="n">${pct(b.n, SC.n)}</td></tr>`)
          .join(
            ''
          )}</tbody></table></div><h3 class="adm-vh3">Most common sizes</h3><div class="adm-tscroll"><table class="adm-tbl" data-vsc="sizes"><thead><tr><th>Size</th><th class="n" title="Pixel ratio">Ratio</th><th></th><th class="n">Devices</th><th class="n"></th></tr></thead><tbody>${SC.sizes
          .map(
            z =>
              `<tr><td>${z.w} × ${z.h}</td><td class="n">${z.d}</td><td>${sbar(z.n, SC.n)}</td><td class="n">${z.n}</td><td class="n">${pct(z.n, SC.n)}</td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<p class="note">None yet.</p>'
  }</section>`;
}
function renderVisits() {
  status();
  const here = cur,
    head = (since = '') =>
      `<div class="adm-shead"><button type="button" class="adm-fchip plain" data-vload title="Read the visits again">↻</button>${since ? `<small class="note">since ${since}</small>` : ''}</div>`;
  if (!PGS || !ANS || !USERS || !EVS) {
    $v.innerHTML = head() + '<p class="note">Loading…</p>';
    Promise.all([PGS ? null : loadPages(), ANS ? null : loadStats(), USERS ? null : loadUsers(), EVS ? null : loadEvents()]).then(
      () => cur === here && render()
    );
    return;
  }
  pagesFresh(here);
  if (PGS.err) {
    $v.innerHTML = head() + `<p class="note">${esc(PGS.err)}</p>`;
    bindVisits();
    return;
  }
  const now = Date.now(),
    V = vData(),
    P = visitsPick(V, VF, now),
    rows = P.rows,
    filt = `<div class="adm-vfilt">${[
      SUBJECTS.length > 1 && vSeg('subj', [['all', 'All'], ...SUBJECTS.map(S => [S.id, `${subjSvg(S)}${esc(S.name)}`])], 'Subject'),
      vSeg(
        'per',
        [
          ['7', '7 d'],
          ['30', '30 d'],
          ['all', 'All']
        ],
        'Period'
      ),
      vSeg(
        'vis',
        [
          ['nogame', 'Without a game'],
          ['all', 'All visits']
        ],
        'Visits'
      ),
      vSeg(
        'who',
        [
          ['all', 'Everyone'],
          ['in', 'Signed in'],
          ['anon', 'Not signed in'],
          ['never', 'Never answered']
        ],
        'Who'
      ),
      vSeg(
        'dev',
        [
          ['all', 'All'],
          ['phone', 'Phone'],
          ['tablet', 'Tablet'],
          ['computer', 'Computer']
        ],
        'Device'
      )
    ]
      .filter(Boolean)
      .join('')}</div>`,
    // A read that failed says so: without the Events read, no first page, installed app or tablet is known.
    warn = [
      USERS.err && 'Players: ' + USERS.err,
      ANS.old && 'Answers: ' + (ANS.err || 'not available'),
      EVS.err && `Events: ${EVS.err} (first page, installed app and tablets not known)`
    ].filter(Boolean);
  if (!rows.length) {
    $v.innerHTML =
      head(V.length ? vDay(P.since) : '') +
      filt +
      warn.map(t => `<p class="note">${esc(t)}</p>`).join('') +
      '<p class="note">No visit.</p>' +
      `<div class="adm-sgrid">${vScreens(now)}</div>`;
    bindVisits();
    return;
  }
  const all = VF.vis === 'all',
    K = visitKpis(P);
  const top = kpis([
    [all ? 'Visits' : 'Visits without a game', `${K.n}${all ? '' : `<small>of ${K.of}</small>`}`],
    ['Visitors', K.visitors],
    ['Never answered', K.never],
    ['Median visit', vMins(K.med)],
    ['On a phone', pct(K.phone, K.n)]
  ]);

  // Visits over time: without a game in the accent; on All visits, with a game in its tint above it.
  const B = visitPeriods(P.all, P.since, now, VF.by === 'week' ? 'week' : 'day'),
    nv = b => b.ng + (all ? b.g : 0),
    nw = b => (all ? b.who : b.whoNg).size,
    maxV = Math.max(1, ...B.map(nv)),
    maxW = Math.max(1, ...B.map(nw)),
    cols = B.map(
      b =>
        `<div title="${b.k}: ${b.ng} without a game${all ? `, ${b.g} with one` : ''}">${
          all ? `<i class="adm-vgame" style="height:${(100 * b.g) / maxV}%"></i>` : ''
        }<i style="height:${(100 * b.ng) / maxV}%"></i></div>`
    ).join(''),
    wcols = B.map(b => `<div title="${b.k}: ${nw(b)} visitors"><i style="height:${(100 * nw(b)) / maxW}%"></i></div>`).join(''),
    H = Array(24).fill(0);
  rows.forEach(v => H[new Date(v.t).getHours()]++);
  const maxH = Math.max(1, ...H),
    hcols = H.map((n, h) => `<div title="${h}:00-${h + 1}:00: ${n} visits"><i style="height:${(100 * n) / maxH}%"></i></div>`).join(''),
    axis = B.length ? `<p class="adm-axis"><span>${B[0].k}</span><span>${B[B.length - 1].k}</span></p>` : '',
    nog = P.all.filter(v => !v.game).length,
    legend = all
      ? `<p class="adm-legend"><span><i class="adm-vnogame"></i>Without a game ${nog}</span><span><i class="adm-vgame"></i>With a game ${P.all.length - nog}</span></p>`
      : '';
  const time = `<section class="adm-scard adm-actv wide" data-visits="time"><div class="adm-shead"><h3>Visits over time</h3>${vSeg(
    'by',
    [
      ['day', 'Day'],
      ['week', 'Week']
    ],
    'Period'
  )}</div>${legend}
    <div class="adm-acols">
      <div class="adm-acol"><h4>Visits</h4><div class="adm-cols stack">${cols}</div>${axis}</div>
      <div class="adm-acol"><h4>Visitors</h4><div class="adm-cols">${wcols}</div>${axis}</div>
      <div class="adm-acol"><h4>Hour of day</h4><div class="adm-cols">${hcols}</div><p class="adm-axis"><span>0 h</span><span>12 h</span><span>23 h</span></p></div>
    </div></section>`;

  // Pages opened: per page (a page of each subject its own row, marked with it on All) the visits that opened it, their
  // share, the visitors, the median time in a visit that opened it and the total, in groups.
  const PG = Object.create(null);
  rows.forEach(v =>
    Object.entries(v.P).forEach(([k, [, s]]) => {
      const o = (PG[k] = PG[k] || {vis: 0, who: new Set(), s: [], tot: 0});
      o.vis++;
      o.who.add(v.who);
      o.s.push(s);
      o.tot += s;
    })
  );
  const pg = k => pageSubj(k)[1],
    sj = k => SUBJECTS.findIndex(S => S.id === pageSubj(k)[0]),
    ord = k => (VORDER.includes(pg(k)) ? VORDER.indexOf(pg(k)) : VORDER.length),
    left = new Set(Object.keys(PG)),
    pageRows = VSECS.map(([sec, f]) => {
      const R = [...left]
        .filter(k => f(pg(k)))
        .sort((a, b) => ord(a) - ord(b) || pg(a).localeCompare(pg(b)) || sj(a) - sj(b) || PG[b].vis - PG[a].vis);
      R.forEach(k => left.delete(k));
      if (!R.length) return '';
      return (
        (R.length > 1 || sec !== vPage(pg(R[0]), subjectOf(pageSubj(R[0])[0]))
          ? `<tr class="adm-vsec"><td colspan="7">${sec}</td></tr>`
          : '') +
        R.map(
          k =>
            `<tr><td>${vLab(k)}</td><td class="n">${PG[k].vis}</td><td>${sbar(PG[k].vis, rows.length)}</td><td class="n">${pct(PG[k].vis, rows.length)}</td><td class="n">${PG[k].who.size}</td><td class="n">${vMins(visitMed(PG[k].s))}</td><td class="n">${vHours(PG[k].tot)}</td></tr>`
        ).join('')
      );
    }).join('');
  const pages = `<section class="adm-scard adm-hsec wide" data-visits="pages"><h3>Pages opened</h3><div class="adm-tscroll"><table class="adm-tbl adm-vpages"><thead><tr><th>Page</th><th class="n">Visits</th><th></th><th class="n" title="Share of the visits">Share</th><th class="n">Visitors</th><th class="n" title="Median time on the page in a visit that opened it">Median</th><th class="n">Total</th></tr></thead><tbody>${pageRows}</tbody></table></div></section>`;

  // Each subject's ID Key (every subject on All, the one filtered otherwise): its visits, visitors, median time, first
  // page; by who.
  const keyCard = S => {
    const kn = S.pv + 'identify.key',
      KY = rows.filter(v => v.P[kn]),
      kSec = L => (L.length ? vMins(visitMed(L.map(v => v.P[kn][1]))) : '–'),
      kKind = ['in', 'anon', 'never']
        .map(k => {
          const L = KY.filter(v => v.kind === k);
          return `<tr><td>${VKIND[k]}</td><td class="n">${L.length}</td><td class="n">${new Set(L.map(v => v.who)).size}</td><td class="n">${L.length ? kSec(L) : ''}</td></tr>`;
        })
        .join('');
    return `<section class="adm-scard" data-visits="key" data-vkey="${esc(S.id)}"><h3>${esc(vPage('identify.key', S))}</h3><div class="adm-vkeyk">
      <div><b>${KY.length}</b><span>Visits</span></div><div><b>${new Set(KY.map(v => v.who)).size}</b><span>Visitors</span></div>
      <div><b>${kSec(KY)}</b><span>Median time</span></div><div><b>${rows.filter(v => v.p0 === kn).length}</b><span>First page</span></div></div>
      <div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Who</th><th class="n">Visits</th><th class="n">Visitors</th><th class="n">Median</th></tr></thead><tbody>${kKind}</tbody></table></div>
      <p class="adm-vlater" title="Needs a sheet change (agreed for later)">Steps inside the Key: later</p></section>`;
  };
  const key = (vMany() ? SUBJECTS.filter(S => rows.some(v => v.on[S.id])) : [subjectOf(VF.subj)]).map(keyCard).join('');

  // Genus sheets (the replayed subject's): the most opened, by how many visitors, the time, how they were reached most.
  const GS = Object.create(null);
  rows.forEach(v =>
    Object.entries(v.G).forEach(([g, [n, s, F]]) => {
      const o = (GS[g] = GS[g] || {n: 0, who: new Set(), s: 0, from: {}});
      o.n += n;
      o.who.add(v.who);
      o.s += s;
      Object.entries(F).forEach(([f, c]) => (o.from[f] = (o.from[f] || 0) + c));
    })
  );
  const GL = Object.entries(GS).sort((a, b) => b[1].n - a[1].n || b[1].s - a[1].s || a[0].localeCompare(b[0])),
    maxG = GL.length ? GL[0][1].n : 1,
    gRows = GL.slice(0, VISITS.SHEETS)
      .map(
        ([g, o]) =>
          `<tr><td>${uname(g)}</td><td class="n">${o.n}</td><td>${sbar(o.n, maxG)}</td><td class="n">${o.who.size}</td><td class="n">${vHours(o.s)}</td><td>${esc(
            Object.entries(o.from).sort((a, b) => b[1] - a[1] || VFROM.indexOf(a[0]) - VFROM.indexOf(b[0]))[0][0]
          )}</td></tr>`
      )
      .join('');
  const GS0 = VREPLAY;
  const sheets =
    GS0 && (VF.subj === 'all' || VF.subj === GS0.id)
      ? `<section class="adm-scard adm-hsec" data-visits="sheets"><h3>${esc(vPage('learn.sheet', GS0))} <small>${GL.length} ${esc(GS0.many)}</small></h3><div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>${esc(
          GS0.one.charAt(0).toUpperCase() + GS0.one.slice(1)
        )}</th><th class="n">Opened</th><th></th><th class="n">Visitors</th><th class="n">Time</th><th title="How the sheet was reached most often">From</th></tr></thead><tbody>${
          gRows || '<tr><td colspan="6" class="note">None.</td></tr>'
        }</tbody></table></div></section>`
      : '';

  // The first page of the visits (their load row), then the device.
  const FP = new Map();
  rows.forEach(v => {
    const k = v.p0 || '';
    FP.set(k, (FP.get(k) || 0) + 1);
  });
  const fRows = [...FP.entries()]
      .sort((a, b) => !a[0] - !b[0] || b[1] - a[1])
      .map(
        ([k, n]) =>
          `<tr><td>${k ? vLab(k) : 'Not known'}</td><td>${sbar(n, rows.length)}</td><td class="n">${n}</td><td class="n">${pct(n, rows.length)}</td></tr>`
      )
      .join(''),
    dRows = ['phone', 'tablet', 'computer']
      .flatMap(c =>
        [
          [1, 'installed app'],
          [0, 'browser tab'],
          [null, 'not known']
        ].map(([i, t]) => {
          const L = rows.filter(v => v.cls === c && v.inst === i);
          return L.length
            ? `<tr><td>${VDEV[c]}, ${t}</td><td>${sbar(L.length, rows.length)}</td><td class="n">${L.length}</td><td class="n">${new Set(L.map(v => v.who)).size}</td></tr>`
            : '';
        })
      )
      .join('');
  const first = `<section class="adm-scard adm-hsec" data-visits="first"><h3>First page</h3><div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Page</th><th></th><th class="n">Visits</th><th class="n"></th></tr></thead><tbody>${fRows}</tbody></table></div>
    <h3 class="adm-vh3">Device</h3><div class="adm-tscroll"><table class="adm-tbl" data-visits="device"><thead><tr><th>How</th><th></th><th class="n">Visits</th><th class="n">Visitors</th></tr></thead><tbody>${dRows}</tbody></table></div></section>`;

  const screens = vScreens(now);

  // Visitors: one row each, the newest visit first; a row unfolds their visits; the name opens their Journey.
  const VL = [];
  {
    const by = new Map();
    rows.forEach(v => (by.get(v.who) || by.set(v.who, []).get(v.who)).push(v));
    by.forEach((L, w) => {
      const PS = Object.create(null);
      L.forEach(v => Object.entries(v.P).forEach(([k, [, s]]) => pageSubj(k)[1] !== 'home' && (PS[k] = (PS[k] || 0) + s)));
      VL.push({
        w,
        v: L[0],
        L,
        last: L[0].t,
        s: L.reduce((a, v) => a + v.s, 0),
        days: new Set(L.map(v => vDay(v.t))).size,
        // The subjects of their visits, in order (the marks of the row).
        subj: SUBJECTS.map(S => S.id).filter(id => L.some(v => v.subj.includes(id))),
        top: Object.entries(PS)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
      });
    });
    VL.sort((a, b) => b.last - a.last);
  }
  // A visitor's Journey, on the subject of their visits (visitorSubj), named by its link (data-own).
  const whoLink = (v, L) => {
      const h = esc(
        subjectOf(
          visitorSubj(
            L,
            VF.subj,
            SUBJECTS.map(S => S.id)
          )
        ).hash
      );
      return v.signed
        ? `<a href="#${h}players/list/journey/${encodeURIComponent(v.name)}" data-own>${pname(v.name)}</a>`
        : v.id
          ? `<a href="#${h}players/list/anon/${encodeURIComponent(v.id)}" data-own title="Not signed in"><code>${esc(v.id)}</code></a>`
          : `<code title="A wrong code: the device">${esc(v.dev)}</code>`;
    },
    shown = vAll ? VL : VL.slice(0, VISITS.TOP),
    vRows = shown
      .map(o => {
        const open = VOPEN.has(o.w),
          det = open
            ? `<tr class="adm-udet adm-vdet"><td colspan="10"><table class="adm-vvis"><tbody>${o.L.slice(0, VISITS.OPEN)
                .map(
                  x =>
                    `<tr><td>${vWhen(x.t)}</td><td>${vMins(x.s)}</td><td>${vMarks(x)}</td><td>${Object.entries(x.P)
                      .sort((a, b) => b[1][1] - a[1][1])
                      .map(([p, [n, s]]) => `${vLab(p)} <small>${pageSubj(p)[1] === 'learn.sheet' ? n + ' · ' : ''}${vMins(s)}</small>`)
                      .join(' · ')}${
                      Object.keys(x.G).length
                        ? ` <span class="adm-vwho">(${Object.keys(x.G)
                            .map(g => '<i>' + esc(g) + '</i>')
                            .join(', ')})</span>`
                        : ''
                    }</td></tr>`
                )
                .join('')}${
                o.L.length > VISITS.OPEN
                  ? `<tr><td></td><td colspan="3" class="adm-vwho">and ${o.L.length - VISITS.OPEN} earlier visits</td></tr>`
                  : ''
              }</tbody></table></td></tr>`
            : '';
        return `<tr class="adm-urow${open ? ' open' : ''}" data-vopen="${esc(o.w)}" tabindex="0" aria-expanded="${open}"><td>${whoLink(o.v, o.L)}</td><td><span class="adm-vwho">${
          o.v.signed && o.v.kind === 'never' ? 'Signed in, never answered' : VKIND[o.v.kind]
        }</span></td><td>${vMarks(o)}</td><td>${vWhen(o.last)}</td><td class="n">${o.L.length}</td><td class="n">${o.days}</td><td class="n">${vHours(o.s)}</td><td>${o.top
          .map(([p, s]) => `${vLab(p)} <small>${vMins(s)}</small>`)
          .join(' · ')}</td><td>${VDEV[o.v.cls]}${o.v.inst ? ' · app' : ''}</td><td>${open ? '▾' : '▸'}</td></tr>${det}`;
      })
      .join('');
  const list = `<section class="adm-scard adm-recent wide" data-visits="visitors"><h3>Visitors <small>${VL.length}</small></h3><div class="adm-tscroll"><table class="adm-tbl"><thead><tr><th>Visitor</th><th>Who</th><th title="The subjects of their visits">Subjects</th><th>Last visit</th><th class="n">Visits</th><th class="n">Days</th><th class="n">Time</th><th>Mostly</th><th>Device</th><th></th></tr></thead><tbody>${vRows}</tbody></table></div>${
    VL.length > VISITS.TOP
      ? `<p class="adm-vmore"><button type="button" class="linkish" data-vall>${vAll ? `Show the ${VISITS.TOP} most recent` : `Show all ${VL.length}`}</button></p>`
      : ''
  }</section>`;

  $v.innerHTML = `<div class="adm-vis">${head(vDay(P.since))}${filt}${warn.map(t => `<p class="note">${esc(t)}</p>`).join('')}${top}<div class="adm-sgrid">${time}${pages}${key}${sheets}${first}${screens}${list}</div></div>`;
  bindVisits();
}
function bindVisits() {
  $v.querySelectorAll('[data-vf]').forEach(
    b =>
      (b.onclick = () => {
        VF[b.dataset.vf] = b.dataset.v;
        store.set('reefid-admin-visits', VF);
        render();
      })
  );
  // A tap (or Enter / Space) on a visitor unfolds their visits, again folds them; their link opens the Journey.
  $v.querySelectorAll('[data-vopen]').forEach(tr => {
    const flip = () => {
      const k = tr.dataset.vopen;
      VOPEN.has(k) ? VOPEN.delete(k) : VOPEN.add(k);
      render();
      const back = [...$v.querySelectorAll('[data-vopen]')].find(x => x.dataset.vopen === k);
      if (back) back.focus({preventScroll: true});
    };
    // No value returned: a false would cancel the visitor's link inside the row.
    tr.onclick = e => {
      if (!e.target.closest('a, button')) flip();
    };
    tr.onkeydown = e => {
      if (e.target === tr && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        flip();
      }
    };
  });
  const a = $v.querySelector('[data-vall]');
  if (a)
    a.onclick = () => {
      vAll = !vAll;
      render();
    };
  const rl = $v.querySelector('[data-vload]');
  if (rl)
    rl.onclick = () => {
      sheetAgain('pages', 'events', 'ans', 'users');
      render();
    };
}
HELP.visits = `<p>Who opens the app and what for, games or not, signed in or not, from what the app already sends: the summary of each visit (the pages opened, how many times and for how long each was on screen, sheet v30, the Pages tab) and its once-a-visit load row (the Events tab). <b>One visit</b> = the summaries with the same visit id (the app sends one each time it is left). Its time is that of its first summary; its length is the time its pages were on screen. One page for every subject, as the list of players: the switch does nothing here. Each visit is marked with the subjects whose pages it opened (a page drawn with Fish on screen is logged as fish.&lt;page&gt;): Corals, Fish or both, counted once.</p>
  <p><b>Subject</b>: <b>All</b> (the default): every visit, each page of each subject its own row, marked with its subject's icon (the Coral ID Key and the Fish ID Key apart). One subject: the visits that opened one of its pages, each counted with that subject's pages only (its length, its pages, a game or not), still marked with every subject it opened. <b>Period</b>: the last 7 or 30 days, or everything read (the last 10,000 summaries). <b>Visits</b>: <b>Without a game</b> (the default) or <b>All visits</b>. A game = a Practice page (the quiz, the custom quiz, duels, Memory) of any subject on All, of the subject filtered otherwise; a visit to the Lab (Tools) counts as without a game. <b>Who</b>: <b>Signed in</b> (with answers), <b>Not signed in</b> (an anonymous device with answers), <b>Never answered</b> (no answer in any subject, signed in or not). <b>Device</b>: see below.</p>
  <p><b>The numbers</b>: the visits (and, without a game, of how many in all), the visitors, those who never answered, the median visit, the share of visits on a phone. <b>Visits over time</b>: per day or week (from Monday), the visits and the visitors; on All visits the visits with a game in the paler colour above those without; then the visits by hour of the day (this browser's time). <b>Pages opened</b>: per page, the visits that opened it and their share, the visitors, the median time on the page in a visit that opened it, the total time. <b>ID Key</b> (the Coral ID Key, the Fish ID Key, a card each on All): its visits, visitors, median time and the visits that started on it, by who; the steps inside the Key are not counted yet (a sheet change). <b>${vPage('learn.sheet', VREPLAY)}</b> (the corals'; not on Fish alone): the ${VISITS.SHEETS} most opened, by how many visitors, the time on them, and how they were reached most often (quiz feedback, Learn, My progress, other). <b>First page</b> and <b>installed app</b> come from the visit's load row (same device, sent within the visit's first minutes): "Not known" when the Events read (its last 3000 rows) no longer has it. <b>Visitors</b>: one row each, newest first, marked with the subjects of their visits; a tap unfolds their last ${VISITS.OPEN} visits, each marked with its subjects; the name or id opens their Journey, on the subject filtered (on All, the subject they spent most time on).</p>
  <p><b>Device</b> (approximate): a <b>phone</b> is a browser that says it is a mobile one; a <b>tablet</b> is estimated from the window width of the device's load rows (their median): a mobile browser ${VISITS.PHONE} px wide or more, or a computer's browser from ${VISITS.PHONE} to ${VISITS.DESK - 1} px (an iPad's Safari presents itself as a Mac). Only devices with a load row in the Events read get a width (recent devices); the others are a phone or a computer by their browser. A phone held sideways or a narrow computer window can be misread.</p>
  <p><b>Screens</b> (sheet v177; to design games with several photos): the devices that sent their screen in the last ${VISITS.SCREEN_DAYS} days, whatever the filters above, each counted once with its most common size. The app sends it with each summary, coarse on purpose: the usable window in CSS pixels (what a page can lay out, browser bars left out), rounded to 10 px, the pixel ratio to one decimal, portrait or landscape. <b>Width</b>: a phone by the width of its short side (≤360, 361-390, 391-414, 415-600, worked out on the phone from the exact width, so a 393 px phone shown as 390 × … still counts in 391-414), a tablet or a desktop as in Device above (a mobile browser 600 px wide or more on its short side: a tablet). <b>Most common sizes</b>: width × height as sent (a phone held sideways shows its landscape size), the pixel ratio most of those devices have. The players' devices that have not opened the app since are not counted; nor are older summaries (sent before the sheet kept the screen).</p>
  <p>What is not seen: a first visit left within seconds, a page the phone closed without the app being left (its summary is lost), local copies and automated browsers. Anonymous ids only; a name only for those who signed in.</p>`;
