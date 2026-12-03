# Codex comparison 07: quality engineering, delivery and operations

Linear: REE-327. Translated into English from the French Linear document "Comparaison indépendante Codex · REE-327 · Quality engineering, delivery and operations".

**Independent reading by Codex.** [A9N](<https://docs.google.com/document/d/1YHls3lLM0yXxjMgXmK6AM2SXboUuE3DHM5M1Brhbiks/edit>) and [J5C](<https://docs.google.com/document/d/1_zpsRKiVxnvE3-8k1jwXAVgvQEsaeRuFEL7Sdpx6plw/edit>) concern [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). The mentions of trials, sample sizes and observations below refer to the conditions described by their authors.

### Two complementary findings

J5C describes a solid chain for testing and delivering the same Git tree, with a particularly rich history of reviews and tests. A9N shows the limit of that signal: in its check, 32,182 recorded media names use the same placeholder image in the fixture, candidates included. The test establishes that a quiz runs, not that the right specimen appeared. Likewise, two health checks accepted a synthetic site whose scripts were not available. Keep the fast doubles and add a small check of media that are really published, chosen and validated by a curator, as well as a synthetic path that must reach a usable question.

### What deserves a decision now

Both authors ask for a restore in an isolated installation. J5C documents the weekly frequency and the absence of any exercise found; A9N shows that, with identical cells, the absence of migration markers can change the groups and the display at restart. A common exercise must check identifiers, groups, revocations and deletions made after the backup, then the replay of a pending answer exactly once. Time the recovery and have the acceptable loss chosen before investing in one cadence or another database.

J5C recommends reducing the cost of PR checks and considers a daily promotion; A9N shows an interaction between two versions, where an old URL could return the new bytes on a local static server. **Decision:** test the transition between two versions with an interrupted session, then choose between keeping two versions of assets, an explicit resume or another mechanism. The local measurement does not demonstrate a production incident; it is not enough to impose one release to production per day. Add a targeted WebKit path, then a real device, for storage/worker changes. The Apps Script-specific checks and the alert to a person who can act call for validation separate from Chromium coverage.

**Follow-up.** [REE-121](<https://linear.app/reef-id/issue/REE-121>) for proportionate checks; relate the Apps Script deployment to [REE-234](<https://linear.app/reef-id/issue/REE-234>). Production checks stay passive, without exposing learners' data.
