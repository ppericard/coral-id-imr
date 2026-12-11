// An init script for every smoke context (tests/calm.js): the basics offer (quiz.js basicsOfferShow) comes before the first
// cards of every new player, so a smoke that is not about it skips it, as a player does, with the offer's own skip button, the
// moment the card is in the page (so a smoke's own click on "the card on screen" never meets it).
// A page with window.keepBasicsOffer set by a later init script of the smoke (tests/pages.smoke.js startSmoke, the fish
// smoke's welcome check) leaves it on screen for the check about the offer itself.
(() => {
  const skip = () => {
    if (window.keepBasicsOffer) return;
    const b = document.querySelector('.unlock.basicsq [data-skip]');
    if (b) b.click();
  };
  new MutationObserver(skip).observe(document, {childList: true, subtree: true});
  setInterval(skip, 100);
})();
