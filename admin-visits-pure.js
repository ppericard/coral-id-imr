// Players › Visits, the pure part (docs/ARCHITECTURE.md; tests/visits.test.js): the visits read from the Pages and Events
// rows, the filters, the periods, the KPIs and the Screens bands, with no page and no global of the admin, so Node runs
// it as the browser does. admin-visits.js draws them (renderVisits) and is loaded after this file: the page's words and
// what it reads are described there. The names stay bare globals in the browser (Object.assign on the window, as
// admin-taxa.js does) and are the module's exports in Node.
(function (root) {
  const VISITS = {
    PHONE: 600, // a window at least this wide on a phone's browser is a tablet's (DESIGN.md size classes)
    DESK: 1024, // a computer's browser (an iPad's Safari says it is a Mac) under this width: a tablet
    NEAR: 120, // seconds: a load row joins the visit whose first summary it precedes by at most the visit's first part + this
    SLACK: 1, // seconds a load row may follow the first summary (sync.js sends the load row first, in the same moment)
    MAX: 60, // periods at most in the charts over time (the last ones), as Activity
    TOP: 12, // visitors listed before "Show all"
    SHEETS: 8, // genus sheets listed
    OPEN: 8, // visits shown in an unfolded visitor
    SCREEN_DAYS: 90, // Screens: the devices seen in the last this many days, whatever the filters
    SIZES: 8 // Screens: the most common sizes listed
  };
  // A game = a Practice page (quiz, custom quiz, duels, Memory); the Lab (Tools) is not one.
  const visitGame = p => /^practice\./.test(p);
  const visitMed = L => {
    const S = L.filter(x => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b);
    return S.length ? S[Math.floor(S.length / 2)] : 0;
  };
  // A device's class: a phone from its browser (sync.js uaShort: "… mobile"), a tablet estimated from the window
  // widths of its load rows (their median): a phone's browser at least PHONE wide, or a computer's browser between PHONE
  // and DESK (an iPad's Safari presents itself as a Mac). No width known (a device not in the Events read): its browser.
  function devClass(ua, W) {
    const mob = / mobile$/.test(String(ua || '')),
      w = visitMed((W || []).filter(x => x > 0));
    if (mob) return w >= VISITS.PHONE ? 'tablet' : 'phone';
    return w >= VISITS.PHONE && w < VISITS.DESK ? 'tablet' : 'computer';
  }
  // The visits, every subject's, newest first. rows: the Pages rows ({t, dev, id, vi, r, g, ua}: admin.js pagesRows), one
  // or more a visit (one each time the app was left, each with its own counts). o: split(page name) → [subject id, page]
  // (core.js pageSubj: a page drawn with Fish on screen is fish.<page>), null to leave a name out; order: the subject ids
  // in their order; answered: the ids with answers (any subject); named: Map id → name (signed in); loads: the load rows
  // {t, dev, w, st, p0}; sheets: the subject whose genus sheets (g) these are (data.json's genera), none if falsy. A visit is
  // {k, who, id, dev, t (its first summary), last, P {page name: [times, seconds]}, G {genus: [times, seconds, {from:
  // times}]} (how each summary reached it), s (seconds), game, subj (the subjects whose pages it opened,
  // in order), on {subject: {P, G, s, game}} (the visit as one subject sees it: its pages, its genus sheets, its time, a game
  // of its), kind (in: signed in, anon: not signed in, both with answers; never: no answer), signed, name, cls (phone,
  // tablet, computer), inst (1 installed, 0 a browser tab, null not known), p0 (the first page's name, null not known)}.
  function visitsOf(rows, o) {
    const split = o.split || (n => ['', n]),
      order = o.order || [],
      answered = o.answered || new Set(),
      named = o.named || new Map(),
      LD = Object.create(null),
      UA = Object.create(null),
      V = Object.create(null);
    (o.loads || []).forEach(x => (LD[x.dev] = LD[x.dev] || []).push(x));
    rows
      .slice()
      .sort((a, b) => a.t - b.t)
      .forEach(x => {
        if (x.ua) UA[x.dev] = x.ua; // the newest browser of the device
        const who = x.id || 'dev:' + x.dev,
          k = who + '|' + x.vi,
          v = (V[k] = V[k] || {
            k,
            who,
            id: x.id || '',
            dev: x.dev,
            t: x.t,
            last: x.t,
            s1: 0,
            P: Object.create(null),
            G: Object.create(null),
            s: 0,
            on: Object.create(null)
          });
        v.last = x.t;
        Object.entries(x.r || {}).forEach(([n, [c, s]]) => {
          if (v.t === x.t) v.s1 += s;
          const sp = split(n);
          if (!sp) return;
          const a = (v.P[n] = v.P[n] || [0, 0]),
            u = (v.on[sp[0]] = v.on[sp[0]] || {P: Object.create(null), G: Object.create(null), s: 0, game: false}),
            b = (u.P[n] = u.P[n] || [0, 0]);
          a[0] += c;
          a[1] += s;
          b[0] += c;
          b[1] += s;
          v.s += s;
          u.s += s;
          if (visitGame(sp[1])) u.game = true;
        });
        if (o.sheets)
          Object.entries(x.g || {}).forEach(([g, [c, s, from]]) => {
            const a = (v.G[g] = v.G[g] || [0, 0, Object.create(null)]);
            a[0] += c;
            a[1] += s;
            a[2][from] = (a[2][from] || 0) + c;
          });
      });
    const L = Object.values(V)
        .filter(v => Object.keys(v.P).length)
        .sort((a, b) => a.t - b.t),
      used = new Set(),
      cls = Object.create(null);
    L.forEach(v => {
      // Its load row: the device's, sent within the visit's first part (at the first quiz photo, when the app was first
      // left, or 3 min after the first page), so never after its first summary (sync.js: loadSend before pagesSend), the
      // latest before it, each load row joined once: the next visit's load row, sent after, is never this one's.
      const near = (LD[v.dev] || [])
        .filter(x => !used.has(x) && x.t >= v.t - (v.s1 + VISITS.NEAR) * 1000 && x.t <= v.t + VISITS.SLACK * 1000)
        .sort((a, b) => b.t - a.t)[0];
      if (near) used.add(near);
      const all = LD[v.dev] || [],
        st = all.filter(x => x.st).length;
      if (!(v.dev in cls))
        cls[v.dev] = devClass(
          UA[v.dev],
          all.map(x => x.w)
        );
      v.cls = cls[v.dev];
      v.inst = near ? (near.st ? 1 : 0) : all.length ? (st * 2 >= all.length ? 1 : 0) : null;
      v.p0 = near && near.p0 ? near.p0 : null;
      v.subj = Object.keys(v.on).sort((a, b) => (order.indexOf(a) + 1 || 1e9) - (order.indexOf(b) + 1 || 1e9) || a.localeCompare(b));
      v.game = v.subj.some(x => v.on[x].game);
      // The genus sheets are their subject's: on its side only.
      if (v.on[o.sheets]) v.on[o.sheets].G = v.G;
      v.signed = named.has(v.id);
      v.name = v.signed ? named.get(v.id) : '';
      v.kind = !answered.has(v.id) ? 'never' : v.signed ? 'in' : 'anon';
      delete v.s1;
    });
    return L.reverse();
  }
  // The visits a filter keeps. f: {subj: 'all' (the default) | a subject id, per: '7' | '30' | 'all' (days), vis: 'nogame' |
  // 'all', who: 'all' | 'in' | 'anon' | 'never', dev: 'all' | 'phone' | 'tablet' | 'computer'}. One subject: the visits that
  // opened one of its pages, each as that subject sees it (its pages, genus sheets, time, a game of its: v.on), marked with
  // every subject it opened (subj). all: every visit of the subject, period, who and device (games or not); rows: those the
  // Visits filter keeps; since: the start of the period (the first visit for All).
  function visitSubj(V, sid) {
    return !sid || sid === 'all' ? V : V.filter(v => v.on[sid]).map(v => Object.assign({}, v, v.on[sid]));
  }
  function visitsPick(V, f, now) {
    const S = visitSubj(V, f.subj),
      since = f.per === 'all' ? Math.min(now, ...S.map(v => v.t)) : now - Number(f.per) * 864e5,
      all = S.filter(v => v.t >= since && (f.who === 'all' || v.kind === f.who) && (f.dev === 'all' || v.cls === f.dev));
    return {since, all, rows: f.vis === 'all' ? all : all.filter(v => !v.game)};
  }
  // Visits per day or ISO week (from Monday), local time, from since to now, gaps filled, the last VISITS.MAX: {k, ng
  // (without a game), g (with one), who (visitors, Set), whoNg (visitors of the visits without a game)}.
  function visitPeriods(L, since, now, by) {
    const p2 = n => String(n).padStart(2, '0'),
      day = t => {
        const d = new Date(t);
        d.setHours(0, 0, 0, 0);
        if (by === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        return d;
      },
      key = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`,
      B = new Map();
    for (let d = day(since); d.getTime() <= now; d.setDate(d.getDate() + (by === 'week' ? 7 : 1)))
      B.set(key(d), {k: key(d), ng: 0, g: 0, who: new Set(), whoNg: new Set()});
    L.forEach(v => {
      const b = B.get(key(day(v.t)));
      if (!b) return;
      v.game ? b.g++ : b.ng++;
      b.who.add(v.who);
      if (!v.game) b.whoNg.add(v.who);
    });
    return [...B.values()].slice(-VISITS.MAX);
  }
  // The numbers at the top: visits (and of how many, games included, when only those without a game are shown), visitors,
  // those who never answered, the median visit (seconds), the share on a phone.
  function visitKpis(P) {
    const who = new Map();
    P.rows.forEach(v => who.set(v.who, v));
    return {
      n: P.rows.length,
      of: P.all.length,
      visitors: who.size,
      never: [...who.values()].filter(v => v.kind === 'never').length,
      med: visitMed(P.rows.map(v => v.s)),
      phone: P.rows.filter(v => v.cls === 'phone').length
    };
  }
  // The subject a visitor's Journey opens on: the one filtered; on All, the subject they spent the most
  // time on in their visits (L, each counted whole: v.on), the first in order on a tie. Their link names it (data-own), so
  // the switch's side never picks the Journey of a subject they did not visit.
  function visitorSubj(L, sel, order) {
    if (sel && sel !== 'all') return sel;
    const T = Object.create(null);
    L.forEach(v => Object.entries(v.on || {}).forEach(([id, u]) => (T[id] = (T[id] || 0) + u.s)));
    const ids = Object.keys(T).sort((a, b) => T[b] - T[a] || (order.indexOf(a) + 1 || 1e9) - (order.indexOf(b) + 1 || 1e9));
    return ids[0] || order[0];
  }
  // Screens (docs/ARCHITECTURE.md: the screen sizes the players really use, for the multi-photo game formats): from the
  // summaries that carry the screen (core.js VIEWPORT: the CSS viewport rounded to 10 px, the pixel ratio,
  // the orientation and the band of the short side), the devices that sent one in the last SCREEN_DAYS days, whatever
  // the page's filters. A device counts once, with its most common size (the latest on a tie) and its newest browser.
  // Its band: a phone (devClass on its short side) by the band it sent (b: 0 ≤360, 1 361-390, 2 391-414, 3 415-600,
  // taken from the exact width on the device); a tablet or a desktop by devClass (a mobile browser's short side, a
  // computer browser's width). {n: devices, bands: [{k, n}] in SCREEN_BANDS' order, sizes: [{w, h, d (the most common
  // ratio), n}] the most common first, at most SIZES}.
  const SCREEN_BANDS = ['≤360', '361-390', '391-414', '415-600', 'Tablet', 'Desktop'];
  function screenBand(ua, vp) {
    const mob = / mobile$/.test(String(ua || '')),
      c = devClass(ua, [mob ? Math.min(vp.w, vp.h) : vp.w]);
    return c === 'phone' ? Math.max(0, Math.min(3, Number(vp.b) || 0)) : c === 'tablet' ? 4 : 5;
  }
  function screensOf(rows, now) {
    const since = now - VISITS.SCREEN_DAYS * 864e5,
      D = Object.create(null),
      key = vp => vp.w + '×' + vp.h;
    rows.forEach(x => {
      if (!x.vp || !(x.t >= since)) return;
      const d = (D[x.dev] = D[x.dev] || {S: Object.create(null), t: -Infinity, ua: ''}),
        s = (d.S[key(x.vp)] = d.S[key(x.vp)] || {n: 0, t: -Infinity, vp: x.vp});
      s.n++;
      if (x.t >= s.t) {
        s.t = x.t;
        s.vp = x.vp;
      }
      if (x.t >= d.t) {
        d.t = x.t;
        d.ua = x.ua;
      }
    });
    const devs = Object.values(D).map(d => {
        const vp = Object.values(d.S).sort((a, b) => b.n - a.n || b.t - a.t)[0].vp;
        return {vp, band: screenBand(d.ua, vp)};
      }),
      Z = new Map();
    devs.forEach(({vp}) => {
      const z = Z.get(key(vp)) || Z.set(key(vp), {w: vp.w, h: vp.h, n: 0, D: new Map()}).get(key(vp));
      z.n++;
      z.D.set(vp.d, (z.D.get(vp.d) || 0) + 1);
    });
    return {
      n: devs.length,
      bands: SCREEN_BANDS.map((k, i) => ({k, n: devs.filter(d => d.band === i).length})),
      sizes: [...Z.values()]
        .sort((a, b) => b.n - a.n || a.w - b.w || a.h - b.h)
        .slice(0, VISITS.SIZES)
        .map(z => ({w: z.w, h: z.h, d: [...z.D.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0], n: z.n}))
    };
  }
  const API = {
    VISITS,
    visitGame,
    visitMed,
    devClass,
    visitsOf,
    visitSubj,
    visitsPick,
    visitPeriods,
    visitKpis,
    visitorSubj,
    SCREEN_BANDS,
    screenBand,
    screensOf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else Object.assign(root, API);
})(this);
