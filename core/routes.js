  // routes: begin
  // The app's addresses (docs/spec/front-end.md "Addresses and routing"; docs/ARCHITECTURE.md "Pages and routing"):
  // #<section>/<page>[/<thing>…][?filters], in the words on screen; every subject puts its prefix first (SUBJECTS hash:
  // coral/, fish/, seaslug/) on the pages of the sections that follow the subject (ROUTE_SUBJ). Inside, the app names a
  // page by its page key ('units', 'sheet-coral:genus:Acropora', 'cmp|A|B'…: a page every subject has is named for the
  // concept, never for one subject's rank; the address keeps the subject's own words); routeOut and routeIn translate one into the other, here
  // only. No old address is read (rule W3): routeIn gives an unknown one no key, the corals' former bare ones
  // (#practice/quiz, before #coral/practice/quiz; Pierre, 2026-12-01 13:45) included.
  const ROUTE_SUBJ = ['learn', 'practice', 'identify', 'progress'];
  // A section's own page, for its bare address (#learn) and an unknown address inside it (the header tabs' targets).
  const ROUTE_FIRST = {
    learn: 'units',
    practice: 'quiz',
    identify: 'idkey',
    progress: 'progress',
    leaderboard: 'board',
    tools: 'lab',
    about: 'about'
  };
  const ROUTE_FIXED = {
    quiz: 'practice/quiz',
    'quiz-custom': 'practice/custom',
    'quiz-duel': 'practice/duels',
    pairs: 'practice/memory',
    cmp: 'learn/look-alikes',
    basics: 'learn/basics',
    progress: 'progress',
    board: 'leaderboard',
    ach: 'leaderboard/achievements',
    about: 'about',
    // Delete my account (Code.gs selfDelete): a page reached from About, its |done state after the deletion.
    'delete-account': 'about/delete-account',
    lab: 'tools',
    idkey: 'identify/key',
    fishkey: 'identify/key',
    // The live mode (live.js): a student's join page, its session code as a filter
    // (#live?code=123456, the address the trainer's lobby shows), and the trainer's page.
    live: 'live',
    'live-host': 'live/host'
  };
  const routeEnc = x => encodeURIComponent(x).replace(/%2C/g, ',');
  // The subject an address that names none stands for: the corals, the registry's first.
  const routeSubj0 = () => SUBJECTS[0];
  // The units a page key holds against the ids an address spells. An address keeps the ids as they were before a subject was
  // switched to the scheme (SUBJECTS renamed scheme: #seaslug/learn/genus/Goniobranchus, #seaslug/learn/compare/g:A/g:B), so
  // a bookmark of today opens the same page: routeOut writes a unit id of S in the old spelling (a sheet id too: the species
  // prefix then the unit, s:seaslug:sciname:s1), routeIn takes an old id, or a bare name, for the unit it names (unitIn).
  const routeDown = (S, x) => {
    if (!(S && S.renamed && S.renamed.scheme)) return x;
    const q = Object.values(S.sheets || {}).find(p => x.startsWith(p) && idParts(x.slice(p.length)));
    return q ? q + idDown(x.slice(q.length)) : idDown(x);
  };
  const routeUp = (S, x) => (S && S.renamed && S.renamed.scheme ? unitIn(S, x) : x);
  // The address of page key k for subject S (default: the corals), without '#'. null for no known page.
  function routeOut(k, S) {
    S = S || routeSubj0();
    const s = String(k == null ? '' : k),
      [b, ...a] = s.split('|');
    let p, q;
    if (!s || s === 'home') return '';
    if (b === 'units' && !a.length) p = 'learn/' + S.many;
    else if (b.startsWith('sheet-') && b.length > 6 && !a.length) {
      // A subject with sheets at several ranks (SUBJECTS sheets: fish families, genera, species) names the rank of the
      // sheet from its id's prefix (sheet-f:Damselfishes: #fish/learn/family/Damselfishes); any other sheet is its unit's.
      // A species by its scientific name (sci:s091: LEVELS sci) opens its species' sheet, its unit id kept after the
      // prefix (#fish/learn/species/sci:s091; treeSheets spOf reads it back).
      const id = routeDown(S, b.slice(6)),
        w =
          Object.keys(S.sheets || {}).find(x => id.startsWith(S.sheets[x]) && id.length > S.sheets[x].length) ||
          (levelOf(id) === 'sci' && (S.sheets || {}).species ? 'species' : undefined);
      p = 'learn/' + (w || S.one) + '/' + routeEnc(w && id.startsWith(S.sheets[w]) ? id.slice(S.sheets[w].length) : id);
    } else if (b.startsWith('cmp-') && b.length > 4 && a.length === 1)
      p = 'learn/compare/' + routeEnc(routeDown(S, b.slice(4))) + '/' + routeEnc(routeDown(S, a[0]));
    else if (b.startsWith('lab-') && b.length > 4) p = 'tools/' + [b.slice(4), ...a].map(routeEnc).join('/');
    else if ((b === 'idkey' || b === 'fishkey') && a.length <= 1) {
      p = ROUTE_FIXED[b];
      // The Key's clues (form=B;box=B1;not=wall.plo) as filters, kept as they are (the Key encodes its free text).
      if (a[0]) q = a[0].split(';').filter(Boolean).join('&');
    } else if (b === 'live' && (!a.length || (a.length === 1 && /^\d{6}$/.test(a[0])))) {
      p = 'live';
      if (a[0]) q = 'code=' + a[0];
    } else if (b === 'basics') {
      // Coral basics: its step, glossary term or view as segments, its editing switch (|edit) as a filter.
      const e = a[a.length - 1] === 'edit';
      p = ['learn/basics', ...(e ? a.slice(0, -1) : a).map(routeEnc)].join('/');
      if (e) q = 'edit=1';
    } else if (
      ROUTE_FIXED[b] &&
      (!a.length ||
        (['cmp', 'quiz-duel'].includes(b) && a.length === 2) ||
        (b === 'quiz-custom' && a.length === 1 && a[0] === 'play') ||
        (b === 'delete-account' && a.length === 1 && a[0] === 'done'))
    )
      p = [ROUTE_FIXED[b], ...a.map(x => routeEnc(['cmp', 'quiz-duel'].includes(b) ? routeDown(S, x) : x))].join('/');
    else return null;
    const pre = ROUTE_SUBJ.includes(p.split('/')[0]) ? S.hash || '' : '';
    return pre + p + (q ? '?' + q : '');
  }
  // The page an address shows: {S: its subject, bare: no subject prefix, key: its page key (null: unknown), sec: its
  // section (for an unknown address inside a known section), fall: the page key to show instead of an unknown one}.
  // Split before decoding: the filters off the raw hash first, then each segment decoded alone.
  // tool(S): the subject's Identify tool (app.js UNITS identify), 'idkey' when not given.
  function routeIn(h, tool) {
    const raw = String(h == null ? '' : h).replace(/^#/, ''),
      qi = raw.indexOf('?'),
      dec = x => {
        try {
          return decodeURIComponent(x);
        } catch (e) {
          return x;
        }
      };
    let seg = (qi < 0 ? raw : raw.slice(0, qi)).split('/').map(dec);
    const query = qi < 0 ? '' : raw.slice(qi + 1),
      Sx = SUBJECTS.find(s => s.hash && seg[0] + '/' === s.hash),
      S = Sx || routeSubj0();
    if (Sx) seg = seg.slice(1);
    while (seg.length && seg[seg.length - 1] === '') seg.pop();
    const out = (key, sec) => ({S, bare: !Sx, key, sec: sec || seg[0] || 'home', fall: key != null ? key : ROUTE_FIRST[seg[0]] || ''});
    const [s0, s1, ...r] = seg,
      n = seg.length,
      kv = query.split('&').filter(Boolean);
    if (!n) return out(query ? null : '', 'home');
    if (seg.some(x => x === '' || x.includes('|'))) return out(null);
    const key = (() => {
      if (s0 === 'learn') {
        if (s1 === 'basics') {
          const e = kv.some(x => /^edit(=|$)/.test(x));
          return ['basics', ...r, ...(e ? ['edit'] : [])].join('|');
        }
        if (s1 === S.many && n === 2) return 'units';
        if (S.sheets && S.sheets[s1] && n === 3) return 'sheet-' + routeUp(S, S.sheets[s1] + r[0]);
        if (s1 === S.one && n === 3) return 'sheet-' + routeUp(S, r[0]);
        if (s1 === 'look-alikes' && (n === 2 || n === 4)) return ['cmp', ...r.map(x => routeUp(S, x))].join('|');
        if (s1 === 'compare' && n === 4) return 'cmp-' + routeUp(S, r[0]) + '|' + routeUp(S, r[1]);
      } else if (s0 === 'practice') {
        if (s1 === 'quiz' && n === 2) return 'quiz';
        if (s1 === 'custom' && (n === 2 || (n === 3 && r[0] === 'play'))) return ['quiz-custom', ...r].join('|');
        if (s1 === 'duels' && (n === 2 || n === 4)) return ['quiz-duel', ...r.map(x => routeUp(S, x))].join('|');
        if (s1 === 'memory' && n === 2) return 'pairs';
      } else if (s0 === 'identify') {
        if (s1 === 'key' && n === 2) return (tool ? tool(S) : 'idkey') + (kv.length ? '|' + kv.join(';') : '');
      } else if (s0 === 'progress' && n === 1) return 'progress';
      else if (s0 === 'leaderboard' && n === 1) return 'board';
      else if (s0 === 'leaderboard' && s1 === 'achievements' && n === 2) return 'ach';
      else if (s0 === 'about' && n === 1) return 'about';
      else if (s0 === 'about' && s1 === 'delete-account' && (n === 2 || (n === 3 && r[0] === 'done')))
        return ['delete-account', ...r].join('|');
      else if (s0 === 'tools') return n === 1 ? 'lab' : ['lab-' + s1, ...r].join('|');
      else if (s0 === 'live' && n === 1) {
        const c = /^code=(\d{6})$/.exec(kv.find(x => /^code=/.test(x)) || '');
        return c ? 'live|' + c[1] : 'live';
      } else if (s0 === 'live' && s1 === 'host' && n === 2) return 'live-host';
      return null;
    })();
    // A section that follows the subject is the only place a subject prefix means something, and the only place one is
    // needed: with none, its address is an old one (#practice/quiz), read as no page.
    if (key != null && !Sx === ROUTE_SUBJ.includes(s0)) return out(null);
    return out(key);
  }
  // The page name of a page key, logged in the visit summary ('pages') and used for the photo size per page:
  // its address's section and page, its things and filters dropped ('learn.units', 'learn.sheet', 'learn.look-alikes',
  // 'practice.duels', 'identify.key', 'tools.anatomy', 'leaderboard.achievements', 'progress', 'home'), whatever the
  // subject (a page's identity). A page every subject has is named for the concept, not for a subject's rank: the list of
  // units is 'learn.units' (its address says the subject's words, genera, families), a unit's sheet 'learn.sheet' (a
  // genus, a family or a species alike). pre: the prefix of the subject on screen (SUBJECTS pv): a page drawn
  // with Fish on screen is 'fish.<page>' ('fish.practice.quiz', 'fish.home'). '.' and '-' are in PAGES.RE: the sheet
  // (pagesClean) keeps these names as they come.
  function pageName(h, pre = '') {
    const s = String(h == null ? '' : h).replace(/^#/, ''),
      S0 = routeSubj0(),
      p = routeOut(s, Object.assign({}, S0, {hash: ''})),
      seg = p == null ? null : p.split('?')[0].split('/');
    // The corals' words in the address (S0 many, one) are the page's own: the concept's names stand for them.
    if (seg && seg[0] === 'learn') seg[1] = seg[1] === S0.many ? 'units' : seg[1] === S0.one ? 'sheet' : seg[1];
    let n = !s || s === 'home' ? 'home' : !seg ? 'other' : seg.slice(0, 2).join('.');
    if (!PAGES.RE.test(n)) n = 'other';
    if (!pre) return n;
    return PAGES.RE.test(pre + n) ? pre + n : pre + 'other';
  }
  // routes: end
  // routes-migration: begin
  // The data written under the old addresses and page names (before the current URL scheme), moved once
  // (rule W3: no old address is read anywhere else; the app moves its own stored data at start-up, migrateRoutes; the
  // sheet moves its rows once, Code.gs ONCE_ in its own PR). The old addresses were the page keys of their day, so routeOut
  // is their translation (through KEY_OLD for the keys named for the corals' rank, genera and g-<genus>). Delete this with
  // its callers once every device and the sheet have moved.
  // A page key from before the units' and sheets' own names ('genera', 'g-Acropora') to today's ('units', 'sheet-Acropora').
  const KEY_OLD = s => (s === 'genera' ? 'units' : s.startsWith('g-') && s.length > 2 ? 'sheet-' + s.slice(2) : s);
  // An old address (the raw hash, without '#') to its new one; a new or unknown one is left as it is.
  const routeRename = h => {
    const s = String(h == null ? '' : h).replace(/^#/, ''),
      n = s === 'home' ? 'home' : routeOut(KEY_OLD(s === 'quiz-board' ? 'progress' : s === 'credits' ? 'about' : s));
    return n == null ? s : n;
  };
  // An old page name (genus, compare, lookalikes, quiz, fish.quiz, lab-anatomy…) to its new one (learn.sheet,
  // learn.compare, learn.look-alikes, practice.quiz, fish.practice.quiz, tools.anatomy); a new one is left as it is. The
  // names of the scheme before the neutral ones, learn.genera and learn.genus (the corals' rank for the page of every
  // subject), go to learn.units and learn.sheet, with the prefix of their subject kept.
  const PAGE_OLD = {genera: 'units', genus: 'sheet-x', compare: 'cmp-x|y', lookalikes: 'cmp'};
  const PAGE_RANK = {'learn.genera': 'learn.units', 'learn.genus': 'learn.sheet'};
  function pageRename(n) {
    const s = String(n == null ? '' : n),
      S = SUBJECTS.find(x => x.pv && s.startsWith(x.pv)),
      pre = S ? S.pv : '',
      b = s.slice(pre.length);
    if (Object.prototype.hasOwnProperty.call(PAGE_RANK, b)) return pre + PAGE_RANK[b];
    if (
      /^(learn|practice|identify|leaderboard|tools)\./.test(b) ||
      ['home', 'progress', 'about', 'other', 'tools', 'leaderboard'].includes(b)
    )
      return s;
    const k = PAGE_OLD[b] || (b === 'lab' ? 'lab' : b),
      m = pageName(k, pre);
    return m === pre + 'other' ? s : m;
  }
  // This device's data under the old names (app.js and admin.js at start-up, after migrateStorage): the photo size per page
  // (reefid-sync-size, keyed by page name: learn.genera, learn.genus, genera, genus, pair, idkey, lab-gallery, lab-elim;
  // tips dropped), the events
  // still queued (reefid-evq: each one's address, a visit summary's page names), the photos flagged (reefid-photo-flags:
  // where they were seen). Idempotent (a value the sheet sends back from an older device is moved at the next start).
  // Returns the keys it wrote. The names of the latest scheme come first: their value wins over an older name's.
  const SIZE_OLD = {
    'learn.genera': 'learn.units',
    'learn.genus': 'learn.sheet',
    genera: 'learn.units',
    genus: 'learn.sheet',
    pair: 'learn.compare',
    idkey: 'identify.key',
    'lab-gallery': 'tools.gallery',
    'lab-elim': 'tools.elim',
    tips: null
  };
  function migrateRoutes(s) {
    try {
      s = s || localStorage;
    } catch (e) {
      return [];
    }
    const done = [],
      edit = (k, f) => {
        try {
          const v = s.getItem(k);
          if (v === null) return;
          const w = JSON.stringify(f(JSON.parse(v)));
          if (w !== v) (s.setItem(k, w), done.push(k));
        } catch (e) {}
      };
    edit('reefid-sync-size', o => {
      if (!isObj(o)) return o;
      Object.keys(SIZE_OLD).forEach(a => {
        if (!Object.prototype.hasOwnProperty.call(o, a)) return;
        if (SIZE_OLD[a] && !Object.prototype.hasOwnProperty.call(o, SIZE_OLD[a])) o[SIZE_OLD[a]] = o[a];
        delete o[a];
      });
      return o;
    });
    edit('reefid-evq', L =>
      !Array.isArray(L)
        ? L
        : L.map(x => {
            if (!isObj(x)) return x;
            const y = {...x};
            if (typeof y.pg === 'string') y.pg = routeRename(y.pg).slice(0, 60);
            if (isObj(y.r)) {
              const r = {};
              Object.keys(y.r).forEach(n => {
                const m = pageRename(n),
                  a = r[m],
                  b = y.r[n];
                r[m] = Array.isArray(a) && Array.isArray(b) ? [a[0] + b[0], a[1] + b[1]] : b;
              });
              y.r = r;
            }
            return y;
          })
    );
    edit('reefid-photo-flags', L =>
      !Array.isArray(L)
        ? L
        : L.map(x => {
            if (!isObj(x) || typeof x.where !== 'string') return x;
            const [h, ...rest] = x.where.split(' · ');
            return {...x, where: [h === 'home' ? h : routeRename(h) || 'home', ...rest].join(' · ')};
          })
    );
    return done;
  }
  // routes-migration: end
