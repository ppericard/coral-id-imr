# Cards seen and comparisons opened: a log in the sheet, joined to the answers by device

Date: 2026-12-02. PR: #1703. Rules or docs touched: docs/spec/sync.md "Cards seen" and "The Answers tab", privacy.html, home.js About › Privacy, D3, D4, D7.

## Context

An Analyses view of learning cannot tell what a player had been shown before an answer: no record says which
first-meeting cards a device met nor which comparisons it opened. The sheet's Answers tab already holds the device of each
answer (Device) but no reader served it, and the Events tab's read window (the last 3,000 rows) is shared with the errors.
Serving the Device and keeping a new log are changes to what the sheet stores and serves (AGENTS.md "Always ask first").

## Decision

- **The log and the join** (Pierre, 2026-11-26 16:55 Manila, REE-41): «oui» to logging the sheets viewed and comparisons
  opened as a new event kind joined to the answers by device, the Device column read or added in the sheet (a sheet
  column change, asked and allowed). Built as two kinds, `card` (a first-meeting card shown, `quiz.js` `introShow`) and
  `cmp` (a comparison opened, `learn.js` `viewCompare`), the option recommended in the issue.
- **Integrator's calls while building** (implementation, not decided item by item): the kinds are kept in their own
  tab, Cards, as the Pages summaries are, so the errors keep the Events read window; they have their own caps and their
  own per-visit budget, so an error is never refused for them; the Device is served by `readAnswers` only when asked
  (`devs: 1`), at index 25 because index 24 is the replay rows' answer id; a unit is logged once a visit, a pair once a
  visit; the genus sheet page itself is not logged (the answer names cards and comparisons). The privacy texts name the
  two new things counted.
- **Not in this decision**: the response time in the Elo (an engine change, waiting for the Response time view) and the
  Learning view that reads the log, which follows in its own PR.

## Consequences

- The sheet script gains the Cards tab, the `readCards` read and `readAnswers` with `devs` (changes file, rule D3); the app
  queues the log from the script of `CARDS_SHEET` and does exactly what it did before otherwise (rule D4).
- A Cards row names a device, never a player. A deleted account's answers lose their Device (`devBlank_`, rule D7), so
  its Cards rows reach no answer; an archived record's answers carry flag 2 and a merge keeps the Device.
- Specified in docs/spec/sync.md "Cards seen"; `tests/cardslog.test.js`, `tests/gates.test.js`.
