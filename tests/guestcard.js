// An init script for every smoke context (tests/calm.js): the guest card (sync.js signinNudge guest, quiz.js guestCardShow)
// comes to a player not signed in at the 5th answer of every session, so a smoke that is not about it continues as a guest,
// as a player does, with the card's own button the moment the card is in the page (its wait for the reflex tap, GUEST_CARD.WAIT,
// lifted: the smoke is not the reflex), so a smoke's own click on "the card on screen" never meets it.
// A page with window.keepGuestCard set by a later init script of the smoke (tests/pages.smoke.js guest card) leaves it on
// screen for the check about the card itself.
(() => {
  const skip = () => {
    if (window.keepGuestCard) return;
    const b = document.querySelector('.unlock.guestnudge [data-guest]');
    if (b) {
      b.disabled = false;
      b.click();
    }
  };
  new MutationObserver(skip).observe(document, {childList: true, subtree: true});
  setInterval(skip, 100);
})();
