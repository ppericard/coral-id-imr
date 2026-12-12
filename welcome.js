// The welcome card: one card over Home for a player who has never opened the app, then straight into the quiz (REE-488
// step 2; Pierre, 2026-12-11 14:05 and 14:49: the quiz is the app's central element, one Home for every player). It
// replaces the eight-step guided tour. What the tour taught lives on each page's ? help; signing in has its own card
// (sync.js signinNudge: the guest card from the 5th answer of each session, or from the header's Sign in).
// The card holds, in this order:
//  1. the subject to start with, for a player who can open two subjects or more (app.js subjMine): one segmented row,
//     the subject on screen pressed. A tap switches the subject at once (app.js setSubject, which redraws the page and
//     closes the card), and the card comes back for the new subject;
//  2. the first-launch question (core.js MEMBER: "Are you in IMR's Research Assistant programme?"), for a subject that
//     asks it (core.js startAsks: not the sea slugs): Yes | No, neither pressed until tapped, and Start the quiz waits for
//     it. The answer is kept at once (model.js startSet), so the first cards of the quiz already follow it;
//  3. Start the quiz (the card's one filled button), which opens the quiz. The quiz offers the basics first, to every new
//     player (quiz.js basicsOfferShow), then the first cards.
// Escape closes the card with nothing answered: the quiz asks the question on its own card when it opens (quiz.js
// startAskShow). Shown once per browser (localStorage reefid-tour: the key keeps the tour's name, so a player who saw the
// tour is not welcomed again, and backups and resets, which touch only reefid-sync-* keys, leave it alone), never on its
// own for the admin browser, and replayable from the ? help of any page (or ?tour in the URL).
(function () {
  const KEY = 'reefid-tour';
  let saving = Promise.resolve(); // the answer being saved (model.js comes with the quiz tier)
  const PLAY =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  // The card's body for the subject on screen, and whether Start the quiz may go (nothing left to answer).
  const welcomeBody = () => {
    const asks = startAsks(SUBJ.id),
      cur = asks ? (store.get(startKey(SUBJ.id), null) || {}).c : null,
      mine = subjMine();
    const subj =
      mine.length > 1
        ? `<p class="wlab">Start with</p><div class="seg" role="group" aria-label="Subject to start with">${mine
            .map(
              S =>
                `<button type="button" data-wsubj="${S.id}" aria-pressed="${S === SUBJ}">${subjIcon(S)}<span>${esc(S.name)}</span>${S.beta ? '<small class="beta">beta</small>' : ''}</button>`
            )
            .join('')}</div>`
        : '';
    const ask = asks
      ? `<p class="wq">${esc(MEMBER_Q.q)}</p><div class="seg" role="group" aria-label="${esc(MEMBER_Q.q)}">${MEMBER_Q.opts
          .map(([c, t]) => `<button type="button" data-start="${c}" aria-pressed="${c === cur}">${esc(t)}</button>`)
          .join('')}</div><p class="wnote">${esc(MEMBER_Q.lede)}</p>`
      : '';
    return {body: `<p>It starts easy and follows your answers.</p>${subj}${ask}`, ready: !asks || !!cur};
  };
  window.welcomeShow = function () {
    if (typeof DATA === 'undefined' || !DATA || document.querySelector('.unlock.welcome')) return;
    $helpbox.hidden = true;
    $help.setAttribute('aria-expanded', 'false');
    toured = true; // app.js fromHome: the first page opened from Home is the card's, not the player's own choice
    const w = welcomeBody(),
      busy = dd => dd.querySelectorAll('[data-wsubj], [data-start], [data-wgo]');
    // Start the quiz, once the answer is kept (the quiz would ask the question again otherwise).
    const start = card => {
      if (card.querySelector('[data-wgo]').disabled) return;
      card.close('go');
      saving.catch(() => {}).then(() => go('quiz'));
    };
    const d = cardShow({
      kind: 'feature',
      emoji: '👋',
      cls: 'welcome',
      kick: `Welcome to ${esc(ORG.app)}`,
      title: 'Name reef life from photos',
      body: w.body,
      primary: {text: `${PLAY}Start the quiz`, attr: 'data-wgo', stay: true, on: () => start(d)},
      note: SYNC_URL && !SYNC ? 'Already playing on another device? <button type="button" class="linkish" data-wsign>Sign in</button>' : '',
      focus: 'h3', // never a button: a reflex Enter answers nothing
      // Seen once the player has dealt with it (Start the quiz, Sign in, Escape), never when the page changed under it
      // (route) or it was swapped for the next subject's: a card lost that way comes back on the next visit.
      onClose: how => {
        if (!['go', 'sign', 'esc', 'enter', 'tap'].includes(how)) return;
        try {
          store.raw(KEY, '1');
        } catch (e) {}
      },
      bind: dd => {
        dd.querySelector('h3').tabIndex = -1;
        const btn = dd.querySelector('[data-wgo]');
        btn.disabled = !w.ready;
        dd.querySelectorAll('[data-start]').forEach(
          b =>
            (b.onclick = () => {
              dd.querySelectorAll('[data-start]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
              // model.js comes with the quiz tier; the answer is kept as soon as it is in (a first visit on a slow line).
              saving = need(2).then(() => startSet(b.dataset.start, MEMBER.via));
              btn.disabled = false;
            })
        );
        // A subject picked: its data loads, every page is drawn for it and the card goes (route); then the card is drawn
        // again for that subject, with its own question.
        dd.querySelectorAll('[data-wsubj]').forEach(
          b =>
            (b.onclick = () => {
              if (b.getAttribute('aria-pressed') === 'true') return;
              busy(dd).forEach(x => (x.disabled = true));
              // Over another page (the card replayed from a ? help, or a first visit by a link to the quiz), the switch
              // would open that page's own cards for the new subject (quiz.js startAskShow) under this one: Home first
              // (route closes the card, which comes back below).
              if (hashNow() !== '') go('');
              saving
                .catch(() => {})
                .then(() => setSubject(b.dataset.wsubj))
                .then(
                  () => (dd.close('subject'), welcomeShow()),
                  () => (dd.isConnected ? busy(dd).forEach(x => (x.disabled = false)) : welcomeShow())
                );
            })
        );
        const sg = dd.querySelector('[data-wsign]');
        if (sg)
          sg.onclick = () => {
            dd.close('sign');
            signinNudge(true); // play: once signed in, its button reads "Start playing" and opens the quiz
          };
      }
    });
  };
  // First visit: once the data is in (app.js calls this after the first route).
  window.welcomeFirst = function () {
    let seen = false;
    try {
      seen = !!localStorage.getItem(KEY);
    } catch (e) {}
    if (!(/[?&]tour\b/.test(location.search) || (!seen && !HAS_ADMIN_TOKEN))) return;
    // Over the page the first route settled on: a link to a page of a later tier (#coral/practice/quiz) is drawn once its files
    // are in (route waits for them, then closes every card of the page it left), so the card waits for that (window.ROUTED is
    // the page drawn: app.js route). Tried for 30 s, then shown anyway.
    let n = 0;
    (function when() {
      if (window.ROUTED !== hashNow() && ++n <= 200) return void setTimeout(when, 150);
      // Another card already open (the quiz's own first-launch question, on a first visit by a link to the quiz): the
      // player is being welcomed there, one card at a time; the welcome stays unseen and comes on a later load.
      if (!document.querySelector('.unlock')) welcomeShow();
    })();
  };
  // Replay from the ? help of any page.
  document.getElementById('helpbox').addEventListener('click', e => {
    if (e.target.closest('[data-tour]')) {
      e.preventDefault();
      welcomeShow();
    }
  });
  // The data can arrive before this file has loaded: app.js then found no welcomeFirst, so the first-visit card starts here.
  if (window.APP_READY) welcomeFirst();
})();
