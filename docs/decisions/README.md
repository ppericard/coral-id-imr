# Decision records

A decision record keeps why something was decided, so the docs can say only what the code does now (rule W19, in
[docs/rules/ship.md](../rules/ship.md)). A PR that carries out a decision adds one. History of what shipped stays in git
and the PRs, never in the docs. To find what was decided about a subject, read the index below, then the record.

## Naming

`docs/decisions/YYYY-MM-DD-topic.md`: the date the decision was taken (Manila), then a short lowercase topic with
hyphens (`2026-11-18-release-branch.md`). There is no running number: the date and the topic are the identity, and a
list sorted by name is the order of the decisions. One decision per file; decisions taken together in one PR (a batch of
rule wordings) may share a file, each under its own heading. A later decision that changes an earlier one gets its own
record and links to the first; the first is never rewritten, except to add a line "Changed by:" naming the newer record.
A record is added by the PR that carries the decision out, and its row is added to the index below in the same PR.

## What a record holds

Short: a page at most, in English, no real names (rule D2). The first line is the title: the topic and the decision in
one line. The second is `Date: YYYY-MM-DD. PR: #N. Rules or docs touched: ...`; the date is the file name's, and the
PR is the one that carries the decision out (the `PR` field is how the index finds it).

- **Context**: what was the situation and the question, in two or three sentences.
- **Decision**: what was decided, with Pierre's words quoted and dated (in French where he spoke French), or the
  integrator's call marked as such (AGENTS.md "Working mode"). A choice made while building and not decided with him
  says so.
- **Consequences**: what changes in the code, the data, the rules or for the players; what it rules out; where it is
  specified now (the rule, the ARCHITECTURE or LEARNING section, the PR number).

`tests/docs.test.js` checks that every record has its date (the same as its file name's), its PR, its three sections,
links that resolve, and a row in the index.

## Template

```markdown
# Topic: the decision in one line

Date: YYYY-MM-DD. PR: #N. Rules or docs touched: ...

## Context

...

## Decision

... (Pierre, YYYY-MM-DD: "his words")

## Consequences

...
```

A record that gathers several decisions of one PR (like the rule wordings) keeps the date and PR line and gives each
decision its own heading with its context, decision and consequences in a short paragraph.

## Index

Newest first, every record, written by `python3 tools/decisions_index.py --fix`.

| Date | Record | PR |
|---|---|---|
| 2026-12-14 | [Species that look different: a warning on a miss, and a card once per account](2026-12-14-species-warning-and-card.md) | #1957 |
| 2026-12-12 | [The Flounders and the Soles: a declared look-alike pair, sourced, with a replay of every player](2026-12-12-flounders-soles-pair.md) | #1945 |
| 2026-12-12 | [The offer replay's two missing inputs kept: each pooled-statistics reply by its stamp, and a comeback's clock](2026-12-12-offer-replay-inputs-kept.md) | #1943 |
| 2026-12-11 | [The two photos of a card compare, enlarge on a tap and are large on a computer](2026-12-11-card-photos-compare.md) | #1918 |
| 2026-12-11 | [Coral ease grid: the pose, whole and key-character lines follow the view, with one mushroom-coral line](2026-12-11-coral-grid-by-view.md) | #1934 |
| 2026-12-11 | [The player state refitted with one shared drift and the photo parts, switched on](2026-12-11-engine-refit.md) | #1911 |
| 2026-12-11 | [Fish caps: flatfish, stingrays and seamoths are judged against the top view, their reference view](2026-12-11-fish-reference-view.md) | #1927 |
| 2026-12-11 | [A sign-in card for guests at the 5th answer of each session, with one argument for everyone](2026-12-11-guest-signin-card.md) | #1924 |
| 2026-12-11 | [Home puts the quiz first: one Play door for every player, the tour replaced by one welcome card](2026-12-11-home-quiz-first.md) | #1931 |
| 2026-12-11 | [The first-launch level question is removed, with its replacements](2026-12-11-level-question-removed.md) | #1909 |
| 2026-12-11 | [The value draw serves the photo quiz, built switched off: no Again, the duel the one 2-choice format](2026-12-11-value-draw-served.md) | #1920 |
| 2026-12-11 | [The value draw on the whole-tree offers, in shadow: the value corrected, study B's fallback, its pick logged as vd](2026-12-11-value-draw-shadow.md) | #1907 |
| 2026-12-10 | [Admin: a bare cross that only closes or hides is normal; one that decides says so in a word](2026-12-10-admin-close-cross.md) | #1880 |
| 2026-12-10 | [Admin: explicit buttons in place of the cross](2026-12-10-admin-explicit-buttons.md) | #1868 |
| 2026-12-10 | [A sure add drawn as a Check goes into play; its answered state has one writer](2026-12-10-check-into-play.md) | #1865 |
| 2026-12-10 | [The Poor coral photos enter like the Fair ones, and the Poor photos the auto-sort had rejected come back](2026-12-10-coral-poor-enter.md) | #1962 |
| 2026-12-10 | [The offers' inputs logged: the marks an offline replay needs to rebuild the offers over the whole tree](2026-12-10-offer-inputs-logged.md) | #1875 |
| 2026-12-10 | [One mode reader: every reader of an answer's mode flags goes through core.js modeFlags](2026-12-10-one-mode-reader.md) | #1876 |
| 2026-12-10 | [One module per rule, whatever the language: Python calls the JS module, and each rule has one home](2026-12-10-one-module-per-rule.md) | #1877 |
| 2026-12-10 | [Test rules that let the suite shrink: findings triaged before a test, a removed path takes its tests, test smells](2026-12-10-test-rules-shrink.md) | #1888 |
| 2026-12-09 | [The player state's computed guess: built in the core, switched off, judged on the real log](2026-12-09-computed-guess-switched-off.md) | #1851 |
| 2026-12-09 | [Pierre's own photos: a bonus outside every cap, and the candidate queue weighted by units](2026-12-09-own-photos-bonus.md) | #1852 |
| 2026-12-09 | [Taxon counts when confirmed: each observation is read down to the deepest taxon confirmed on it, at every rank](2026-12-09-taxon-counts-when-confirmed.md) | #1850 |
| 2026-12-09 | [Complete offers over the whole tree, in shadow: no unit drawn first, the Again and the duel offers like any other](2026-12-09-whole-tree-offers-shadow.md) | #1857 |
| 2026-12-08 | [The photo memory of the player state: built, switched off, and what its replay says before the switch](2026-12-08-photo-memory-part.md) | #1834 |
| 2026-12-08 | [The player state served and read everywhere, its switch still off](2026-12-08-player-state-served.md) | #1837 |
| 2026-12-08 | [The player state of the engine's rewrite: built in the core, switched off, judged by a replay before anything is served](2026-12-08-player-state-switched-off.md) | #1831 |
| 2026-12-08 | [The player state switched on for the corals, the fish and the sea slugs, by one rules version each](2026-12-08-player-state-switched-on.md) | #1846 |
| 2026-12-08 | [Response time in the player state: the seconds and the enlarging mark observed beside the answer, the player-side links waiting for a decision](2026-12-08-response-time-in-the-state.md) | #1842 |
| 2026-12-07 | [The bracket served: a question's offers scored with the full prediction, the one served chosen to hold the aim](2026-12-07-bracket-served.md) | #1825 |
| 2026-12-07 | [The full selection record: the offer generator's version, offers, sampling and serving chances and memory logged per question, in one text](2026-12-07-selection-record-generator.md) | #1830 |
| 2026-12-07 | [Species notes: one optional record per unit for its species, and a sourced line under the instance's ID tips](2026-12-07-species-notes.md) | #1823 |
| 2026-12-07 | [The taxonomic tree above the units: one reference's full lineage, every level inert until a fit shows it informs](2026-12-07-taxonomic-lineage-inert.md) | #1827 |
| 2026-12-05 | [The missed-photo weight in the draw capped at 1: a photo already shown never weighs more than with no memory](2026-12-05-missed-photo-weight-cap.md) | #1816 |
| 2026-12-05 | [The per-player reserve's take-back: practice takes a species' reserved photos back once it has no other new one](2026-12-05-reserve-take-back.md) | #1821 |
| 2026-12-04 | [The hunts: harder look-alike, young, phase and rare-species achievements in a section of their own, and Usual suspects](2026-12-04-fish-hunts.md) | #1769 |
| 2026-12-04 | [Agents hand back at PR open; the integrator resumes the same agent on a finding, a red check or a conflict](2026-12-04-hand-back-at-pr-open.md) | #1793 |
| 2026-12-04 | [The sea slugs' % is their score tree: the app's switch, the fish's tree for every tree subject](2026-12-04-seaslug-score-switch.md) | #1781 |
| 2026-12-04 | [The sea slugs' score tree in the shared core: the fish's tree, its trunk at the unit rank](2026-12-04-seaslug-score-tree-core.md) | #1768 |
| 2026-12-04 | [The selection record on every route, logged in the Answers' Context as s: no new column, no version gate, no rules version](2026-12-04-selection-record-logged.md) | #1789 |
| 2026-12-04 | [The ultimate exam's weights: a genus on the trunk weighs its species once, so the sea slugs' exam asks 114 genera, not 126](2026-12-04-ultimate-exam-trunk-genus.md) | #1797 |
| 2026-12-03 | [Corals get a judged ease 1 to 5 on the grid the fish and sea slugs share: the nine criteria, one shared section](2026-12-03-coral-ease-grid.md) | #1749 |
| 2026-12-03 | [The corals' units are spelt subject:rank:Key; their bare names are read by their own names, the device moves its ids once](2026-12-03-corals-id-switch.md) | #1737 |
| 2026-12-03 | [The project's state lives in Linear; STATUS keeps only what Linear cannot hold](2026-12-03-project-state-in-linear.md) | #1747 |
| 2026-12-03 | [Sea slug basics earns an achievement, "Horns to gills"](2026-12-03-seaslug-basics-achievement.md) | #1746 |
| 2026-12-03 | [The ultimate exam in the app: announced on My progress at 99%, 150 questions on the Quiz page, at most 7 misses](2026-12-03-ultimate-exam-app.md) | #1763 |
| 2026-12-03 | [The ultimate exam in the shared core: the % stops at 99 until it is passed, its answers have their own format](2026-12-03-ultimate-exam-core.md) | #1759 |
| 2026-12-03 | [Rule W27: a sheet script part is a lane once cut; a player file's part only once it takes its subject explicitly and a test with several subjects covers it](2026-12-03-w27-cut-part-lanes.md) | #1748 |
| 2026-12-02 | [Cards seen and comparisons opened: a log in the sheet, joined to the answers by device](2026-12-02-cards-seen-log.md) | #1703 |
| 2026-12-02 | [The fish's units are spelt subject:rank:Key; the old IMR entries stay chained in front, the device moves its ids once](2026-12-02-fish-id-switch.md) | #1722 |
| 2026-12-02 | [The opening hold reads the full prediction, the format offset included](2026-12-02-hold-reads-full-prediction.md) | #1706 |
| 2026-12-02 | [The sea slugs' species achievements: two more rungs, at 5 and 25 species at Advanced, beside 1, 10 and 50](2026-12-02-seaslug-species-ladder.md) | #1707 |
| 2026-12-02 | [Selection in shadow: both candidate selectors run on the device, in memory; the log record comes with the sheet step](2026-12-02-selection-in-shadow.md) | #1720 |
| 2026-12-02 | [The species' hidden checklist: a box per species, ticked on right answers on two different days, kept by the replay](2026-12-02-species-box.md) | #1718 |
| 2026-12-02 | [The species' group exam: the species of a family or a genus learned together once every box is ticked](2026-12-02-species-group-exam.md) | #1726 |
| 2026-12-02 | [Rule W27 by part: each core/*.js part is its own lane; core.js and Code.gs's copy are regenerated on a conflict](2026-12-02-w27-by-part.md) | #1711 |
| 2026-12-02 | [Within reach: a unit, an Again or a duel the player cannot answer near the aim is set aside, softly](2026-12-02-within-reach.md) | #1701 |
| 2026-12-01 | [The Lab's look-alike games draw their pair through the quiz's duel draw, so they favour what players confuse](2026-12-01-lab-duels-favour-confusions.md) | #1676 |
| 2026-12-01 | [Photo checks: one admin screen to exclude or move the photos an agent proposes, applied at once](2026-12-01-photo-checks-screen.md) | #1692 |
| 2026-12-01 | [The sea slugs' units are spelt subject:rank:Key; the device moves its ids once, the sheet translates for good](2026-12-01-sea-slugs-id-switch.md) | #1714 |
| 2026-11-30 | [Coverage, every subject: the usable observations held (Obs. Dauin and Own)](2026-11-30-coverage-usable-observations.md) | #1660 |
| 2026-11-30 | [Matrix: four links, then the verdict; the per-pair feedback of the Lab prototype is gone](2026-11-30-matrix-four-links.md) | #1677 |
| 2026-11-30 | [The admin's Reviews page: review sets checked by hand, a disagree corrects the decision](2026-11-30-reviews-page.md) | #1659 |
| 2026-11-27 | [Answers tab: Context and Offered columns, with the record format stamped in Context](2026-11-27-answers-context-offered-columns.md) | #1644 |
| 2026-11-27 | [Find the X: a wrong tap is a miss on the unit asked and a mix-up of the pair, never the tapped unit given](2026-11-27-find-the-x-wrong-tap.md) | #1663 |
| 2026-11-27 | [Devices keep confirmed answers about 14 days and send them again to a restored sheet](2026-11-27-keep-confirmed-answers.md) | #1664 |
| 2026-11-26 | [Checks follow the question, not the size of the change: a simulation only for a mechanics question](2026-11-26-checks-follow-the-question.md) | #1616 |
| 2026-11-26 | [Cycloseris / Lithophyllon: a one-sided tell-apart line, from the Cycloseris side](2026-11-26-cycloseris-lithophyllon-line.md) | #1787 |
| 2026-11-26 | [Fish families are named in English, even in the French chat](2026-11-26-fish-families-in-english.md) | #1617 |
| 2026-11-26 | [Keep the independent review method in the repository](2026-11-26-independent-review-rounds.md) | #1622 |
| 2026-11-26 | [Judged ease within its unit only: a photo's prior centred on its unit's mean ease, a unit's difficulty its offset](2026-11-26-judged-ease-within-unit.md) | #1571 |
| 2026-11-26 | [The lecture photos' tool inputs move into the IMR layer; rule C8 (3) names the instance's reference list](2026-11-26-lecture-inputs-layer.md) | #1784 |
| 2026-11-26 | [My progress gets a "Next step" line and the phone quiz a Colony / Close-up switch (REE-70)](2026-11-26-next-step-and-views-switch.md) | #1688 |
| 2026-11-26 | ["Not now" always gets a when; Scheduled is a date; a trigger must be sure to come](2026-11-26-not-now-gets-a-when.md) | #1609 |
| 2026-11-26 | [Alpha: the effort of a refactor is never an argument](2026-11-26-refactor-effort-no-argument.md) | #1619 |
| 2026-11-26 | [Rights: roles, groups and assignments, each scoped to the instance or a list of subjects](2026-11-26-roles-groups-assignments.md) | #1615 |
| 2026-11-25 | [The lecture's photo references move into the IMR instance's layer, written by `datajson.dump()`; the coral slate is declared and checked](2026-11-25-course-layer.md) | #1582 |
| 2026-11-25 | [A species' own common names: a `curation.json` `fish` `cn` key, laid over the built names by one reader](2026-11-25-fish-common-names-key.md) | #1568 |
| 2026-11-25 | [The IMR names and family spellings of the fish entries, and every entry's PDF sections: moved into the IMR instance's layer](2026-11-25-fish-node-names-split.md) | #1580 |
| 2026-11-25 | [The PDF's species fields and `src: slides`: moved into the IMR instance's layer; `deploy.key` into `tools/instance.json`](2026-11-25-fish-pdf-fields-split.md) | #1578 |
| 2026-11-25 | [Admin opening on a phone: the answer log comes column by column, the same rows in about half the bytes](2026-11-25-lean-answer-log.md) | #1579 |
| 2026-11-25 | [The course's words in `ORG`: the core writes them from one place, at today's values](2026-11-25-org-course-words.md) | #1575 |
| 2026-11-25 | [The ★ rule read from the unit's own record, for every subject](2026-11-25-star-rule-as-unit-field.md) | #1581 |
| 2026-11-25 | ["Did you know?" tip (g): the corallites hint, for the player who never opens it after many misses](2026-11-25-tip-g-corallites-hint.md) | #1587 |
| 2026-11-25 | ["Did you know?" tip (h): the keyboard keys, for the desktop player who always clicks](2026-11-25-tip-h-keyboard-keys.md) | #1590 |
| 2026-11-24 | [Pierre's own observations come in whatever the room, for every subject](2026-11-24-own-observations-everywhere.md) | #1534 |
| 2026-11-24 | [The sea slugs take the fish's strong-blur cap: a strongly blurred photo is at most 2](2026-11-24-sea-slug-blur-cap-as-the-fish.md) | #1532 |
| 2026-11-24 | [The sea slugs take the fish's softened caps: a partial animal and a head-on or rear view at most 4, the typical look shared](2026-11-24-sea-slug-caps-as-the-fish.md) | #1524 |
| 2026-11-24 | [The sea slugs take every photo of an observation, as the fish do](2026-11-24-seaslug-every-photo.md) | #1525 |
| 2026-11-24 | [The sea slugs have no game cap: every photo judged sure plays, as the fish's](2026-11-24-seaslug-no-game-cap.md) | #1544 |
| 2026-11-24 | [The sea slugs' species achievements: 1, 10 and 50 species at Advanced by their scientific names, and every star](2026-11-24-seaslug-species-achievements.md) | #1515 |
| 2026-11-24 | [What a duplicate photo is: a burst or the same framing; another zoom, framing, angle or pose is an `alt`, every subject](2026-11-24-what-a-duplicate-is.md) | #1524 |
| 2026-11-23 | [The refill takes the most-faved observations first for a species short of easy adults](2026-11-23-easy-refill-faves.md) | #1476 |
| 2026-11-23 | [A species short of easy adults may take faved candidates beyond its cap](2026-11-23-faved-beyond-cap.md) | #1487 |
| 2026-11-23 | [Judged ease weight: one shared value, 0.3 logit a point, for every subject whose photos carry a judged ease](2026-11-23-judged-ease-weight.md) | #1519 |
| 2026-11-23 | [Pages opened: pagehide also queues the summary; keeping it across a killed page left for its own issue](2026-11-23-pages-kept-copy.md) | #1471 |
| 2026-11-23 | [A rule not followed gets a Linear issue, not an automatic new rule](2026-11-23-rule-not-followed-issue.md) | #1501 |
| 2026-11-22 | [core.js split into parts: core/*.js joined by tools/sync_core.py into the core.js the pages load, byte for byte](2026-11-22-core-parts.md) | #1452 |
| 2026-11-22 | [The fish box pass: Sonnet 5.5 medium, measured on 120 photos, the mimicry pairs first](2026-11-22-fish-box-model.md) | #1426 |
| 2026-11-22 | [Fish species sheets show their sexes or colour phases from the cited phase list, as a declared sheet part](2026-11-22-fish-species-phases-section.md) | #1434 |
| 2026-11-22 | [A kept question is lost only when it is about its own first-meeting card's genus](2026-11-22-pending-question-other-card.md) | #1428 |
| 2026-11-22 | [Tasks that only come back on a date or a trigger are labelled Scheduled and left out of every list](2026-11-22-scheduled-tasks.md) | #1453 |
| 2026-11-22 | [About lists the sources the sea slugs' data cites, by a declaration in the subject's entry](2026-11-22-seaslug-about-sources.md) | #1442 |
| 2026-11-22 | [Sea slug species look-alikes: the decided species pairs in play as declared look-alikes](2026-11-22-seaslug-species-pairs-in-play.md) | #1433 |
| 2026-11-22 | ["Did you know?" tip (f): typed answers, a close spelling counts, for the player who answers "I don't know" every time](2026-11-22-tip-f-typed-answers.md) | #1454 |
| 2026-11-21 | [A found answer is evidence, not an automatic instruction](2026-11-21-answers-as-evidence.md) | #1361 |
| 2026-11-21 | [About › Photos reads as a credit and a thank you, not an explanation](2026-11-21-calmer-about-photos.md) | #1409 |
| 2026-11-21 | [Comeback by genus: a stability multiplier fitted from the logged recall, descriptive, an upper bound](2026-11-21-comeback-by-genus.md) | #1398 |
| 2026-11-21 | [The two compared photos after a wrong answer: stacked or side by side, whichever shows them larger](2026-11-21-compare-photos-stacked-on-phones.md) | #1351 |
| 2026-11-21 | [Corals: the bonus genera count on one scale of every game genus, today's % kept as the IMR slate score](2026-11-21-coral-one-scale.md) | #1474 |
| 2026-11-21 | [Down the tree: a Lab prototype, one photo named family, then genus, then species, each step a partial credit shown on screen only](2026-11-21-down-the-tree-lab.md) | #1387 |
| 2026-11-21 | [The answer feedback no longer says "(IMR)" as its line's source](2026-11-21-feedback-no-imr-label.md) | #1353 |
| 2026-11-21 | [Find the X on a mimicry pair: the class's photo is the decoy tile, dormant until the class has tiles](2026-11-21-find-the-x-mimicry-pair.md) | #1412 |
| 2026-11-21 | [Find the X on the species: both kinds of name, the same share, the units in play only](2026-11-21-find-the-x-species.md) | #1410 |
| 2026-11-21 | [Fish basics earns an achievement, "Fin to tail"](2026-11-21-fish-basics-achievement.md) | #1369 |
| 2026-11-21 | [A family the game covers with few species gets at least 90 candidate photos](2026-11-21-fish-family-floor.md) | #1379 |
| 2026-11-21 | [The fish phase flag comes from the cited phase list too, and the phase card names the list's sources](2026-11-21-fish-phase-flag-from-cited-list.md) | #1395 |
| 2026-11-21 | [The fish welcome's names step: common names, scientific names or both, right after the first-launch question](2026-11-21-fish-welcome-names-step.md) | #1396 |
| 2026-11-21 | [Groups by scope, in the Rights column; one audited write for every rights change](2026-11-21-groups-by-scope.md) | #1554 |
| 2026-11-21 | [The admin's Crop works on an IMR lecture photo traced to its original](2026-11-21-lecture-crop.md) | #1400 |
| 2026-11-21 | [Life stages matched: a Lab prototype on the documented phases only, a stage shown and the same species at another stage among three, the source said](2026-11-21-life-stages-lab.md) | #1388 |
| 2026-11-21 | [Linear is where open work is tracked; ROADMAP.md keeps pointers and the subjects not transferred yet](2026-11-21-linear-tracking.md) | #1360 |
| 2026-11-21 | [Name modifiers in Confusions: a shared common-name word as an exploratory effect, with the genus and look-alikes held](2026-11-21-name-modifiers-in-confusions.md) | #1403 |
| 2026-11-21 | [One Remove in the admin: one click, out for good, an Undo just after, one list to put a photo back](2026-11-21-one-remove.md) | #1393 |
| 2026-11-21 | [The photo's time term: a separate term per photo, faded by information, each answer weighed by its level's steadiness](2026-11-21-photo-time-term.md) | #1357 |
| 2026-11-21 | [Player trajectories: the profiles' behaviours on windows of a player's whole history, Learning › Trajectories](2026-11-21-player-trajectories.md) | #1401 |
| 2026-11-21 | [The quiz keeps its question when the player leaves and comes back](2026-11-21-quiz-keeps-pending-question.md) | #1375 |
| 2026-11-21 | [R2 is given up for a visit after three photos fail in a row, not after one](2026-11-21-r2-given-up-after-three.md) | #1416 |
| 2026-11-21 | [The draw's few easiest before Open Water are counted by observation the draw can show, not by photo](2026-11-21-rare-few-by-observation.md) | #1376 |
| 2026-11-21 | [Before Open Water a unit rotates at least its 12 easiest observations' worth, so an easy photo added never makes a cliff](2026-11-21-rare-few-floor.md) | #1391 |
| 2026-11-21 | [A report can carry a screenshot or photo, reduced on the phone and kept in a tab of the sheet](2026-11-21-report-image.md) | #1354 |
| 2026-11-21 | [The player's time net of the photo's: a right answer's z less its photos' time term, a silent replay](2026-11-21-rt-net-photo.md) | #1414 |
| 2026-11-21 | [Sea slug species look-alikes: the two sourced pairs recorded as decided species pairs, not yet in play](2026-11-21-seaslug-species-pairs.md) | #1394 |
| 2026-11-21 | [The machine slot serves its waiters in arrival order](2026-11-21-slot-arrival-order.md) | #1424 |
| 2026-11-21 | [Find the X for the sea slugs plays: the boxes and tiles are in, checked on the real tiles](2026-11-21-slug-find-the-x-plays.md) | #1411 |
| 2026-11-21 | ["Did you know?" tip (b): the look-alike duels, for players who never opened the Duel tab](2026-11-21-tip-b-look-alike-duels.md) | #1370 |
| 2026-11-21 | ["Did you know?" tip (c): My mix-ups, for players with several pairs mixed up who never saw the view](2026-11-21-tip-c-my-mix-ups.md) | #1420 |
| 2026-11-21 | ["Did you know?" tip (d): Coral basics, for the "new" player who never opened it](2026-11-21-tip-d-coral-basics.md) | #1446 |
| 2026-11-21 | ["Did you know?" tip (e): Identify (the Coral ID Key), for the player who never opened it](2026-11-21-tip-e-identify.md) | #1450 |
| 2026-11-21 | [The admin's auto-sort of the tree subjects named tree*, not fish*](2026-11-21-tree-names-autosort.md) | #1390 |
| 2026-11-21 | [The tree sheets' helpers of learn.js named tree*, not fish*](2026-11-21-tree-names-learn-sheets.md) | #1389 |
| 2026-11-21 | [One tree-game builder: the sea slugs' photos in play are the fish's, one photo once across every list](2026-11-21-tree-photo-once.md) | #1405 |
| 2026-11-21 | [The builds write each subject's tree section, a file of its own the Tree tab reads](2026-11-21-tree-section.md) | #1368 |
| 2026-11-21 | [The Tree names each subject's circles in its own words; the coral Look-alikes page reads the pairs in force](2026-11-21-tree-words-and-pairs.md) | #1385 |
| 2026-11-21 | [Admin: an auto-sort run that lands after the admin's clicks is laid onto his Undo steps, not one of its own](2026-11-21-undo-background-run.md) | #1408 |
| 2026-11-21 | [Rule W27: no fixed number of Codex rounds; a part whose findings keep coming back leaves the PR](2026-11-21-w27-no-round-count.md) | #1355 |
| 2026-11-20 | [A level opens in a group: at least 4 close units together, no question before](2026-11-20-a-level-opens-in-a-group.md) | #1331 |
| 2026-11-20 | [Admin opening on a phone: the scripts a visit to Activity does not need wait for their page](2026-11-20-admin-lazy-loads.md) | #1336 |
| 2026-11-20 | [A photo the auto-sort put in has a route out, and the admin's pages read its proposals as the game does](2026-11-20-auto-route-out-pages-read-anew.md) | #1313 |
| 2026-11-20 | [Cards per subject: the one-tap question's session is the subject's, and the sea slugs' all-met card before circle 3](2026-11-20-cards-per-subject.md) | #1318 |
| 2026-11-20 | [The two compared photos after a wrong answer show whole](2026-11-20-compare-photos-whole.md) | #1316 |
| 2026-11-20 | [Coral slate numbers, lecture slides and lecture ID tips: moved into the IMR instance's layer](2026-11-20-coral-slate-slides-tips-split.md) | #1309 |
| 2026-11-20 | [Find the X's own offset: a format of its own, `find`, at 0 until its subject's format offsets are read](2026-11-20-find-the-x-own-offset.md) | #1299 |
| 2026-11-20 | [The admin corrects the fish name index in a family's Names box; a species' own list waits for a format](2026-11-20-fish-names-admin.md) | #1311 |
| 2026-11-20 | [Fish colour phases sourced: a cited list of each game species' phases, beyond the IMR presentation](2026-11-20-fish-phases-sourced.md) | #1342 |
| 2026-11-20 | [Fish slides, IMR tag and dive-sign mark: moved into the IMR instance's layer](2026-11-20-fish-slides-tag-split.md) | #1328 |
| 2026-11-20 | [A flag clears itself when its photo leaves play, and a flag on a photo that no longer exists is no task](2026-11-20-flags-clear-themselves.md) | #1294 |
| 2026-11-20 | [A goatfish judged a juvenile against its own note loses the flag; the juvenile card's per-photo trigger waits for the integrator's design](2026-11-20-juvenile-card-follows-the-judged-phase.md) | #1323 |
| 2026-11-20 | [The juvenile card shows the young beside an adult, only for species whose young are sourced as different](2026-11-20-juvenile-card-shows-young-beside-adult.md) | #1329 |
| 2026-11-20 | [The Lab tools that ask a unit run on the subject on screen: Type the genus, Blur reveal, the Look-alike web](2026-11-20-lab-tools-every-subject.md) | #1280 |
| 2026-11-20 | [A unit's card on a Learn list opens its sheet, whole: no "Open the sheet", no marks heading or sources there](2026-11-20-learn-cards-open-the-sheet.md) | #1290 |
| 2026-11-20 | [The 86 Corals of the World screenshots are replaced by their originals, on R2](2026-11-20-lecture-originals.md) | #1292 |
| 2026-11-20 | [IMR lecture photos are never drawn larger than their own pixels](2026-11-20-lecture-photos-never-upscaled.md) | #1289 |
| 2026-11-20 | [A name root that echoes another unit's ID tip shows with a warning, never held back](2026-11-20-name-root-warning.md) | #1308 |
| 2026-11-20 | [A subject with no ID key built shows no Identify door and no Identify tab](2026-11-20-no-key-no-door.md) | #1340 |
| 2026-11-20 | [One admin for every subject: the fish parity row becomes the one-engine plan](2026-11-20-one-admin-every-subject.md) | #1288 |
| 2026-11-20 | [Each subject adopts its own opening hold from the sheet](2026-11-20-one-hold-path-app.md) | #1349 |
| 2026-11-20 | [One opening hold path on the sheet for every subject; the app still adopts the corals' only](2026-11-20-one-hold-path-sheet.md) | #1346 |
| 2026-11-20 | [Report a problem: a line of its own on the answer's feedback, never behind More](2026-11-20-report-link-in-view.md) | #1319 |
| 2026-11-20 | [Sea slug basics: the basics module for the sea slugs, and Basics open for them](2026-11-20-seaslug-basics.md) | #1286 |
| 2026-11-20 | [The sea slug box pass: Opus 5.5 medium, decided by a second sample, and the judging import takes the box](2026-11-20-seaslug-box-model.md) | #1295 |
| 2026-11-20 | [Sea slug ID marks: Caloria and Taringa from a game species' own description, Ardeadoris and Verconia left](2026-11-20-seaslug-marks-retry.md) | #1325 |
| 2026-11-20 | [Find the X for the sea slugs: the shared tile code in, no tile yet (no box on any photo)](2026-11-20-slug-find-the-x.md) | #1284 |
| 2026-11-20 | [The coral pairs with a bonus or Key-only genus: 24 tell-apart lines written, one kept without](2026-11-20-tellapart-bonus-pairs.md) | #1296 |
| 2026-11-20 | [Tool and admin data in `data/`, what players load stays at the root](2026-11-20-tool-admin-data-into-data.md) | #1298 |
| 2026-11-19 | [Photo stats › Difficulty for the fish: one page for every subject with ratings of its own](2026-11-19-admin-difficulty-every-subject.md) | #1270 |
| 2026-11-19 | [Admin opening on a phone: curation.json read raw and kept by sha, suggest.json no longer holds a Players page back](2026-11-19-admin-opening.md) | #1271 |
| 2026-11-19 | [The admin's Taxa view: the taxa out of play and why, one page for every subject, read from what the admin holds](2026-11-19-admin-taxa-view.md) | #1169 |
| 2026-11-19 | [Every answer of Pierre's reaches its doc, and an append-only ledger of his answers](2026-11-19-answers-ledger.md) | #1188 |
| 2026-11-19 | [What the auto-sort proposed reads the newer judgement; a photo it set aside has a route back](2026-11-19-auto-proposals-newer-judgement.md) | #1259 |
| 2026-11-19 | [Auto-sort follow-up (c): the admin-only keys stay out of the players' copy, no second file](2026-11-19-autosort-followup.md) | #1183 |
| 2026-11-19 | [The check tools stop at 40 minutes, and level 3 waits for Pierre's go on a GitHub runner](2026-11-19-check-cap.md) | #1274 |
| 2026-11-19 | [CI speed, second step: the admin 1280 smoke in three groups balanced by the measured time of each part](2026-11-19-ci-admin-split.md) | #1243 |
| 2026-11-19 | [CI speed: the unit tests in two shards, the fish fresh players side by side](2026-11-19-ci-speed.md) | #1177 |
| 2026-11-19 | [The Coral Finder book is a source like any other, with no credit line of its own](2026-11-19-coral-finder-credit.md) | #1194 |
| 2026-11-19 | [Coral look-alike pairs: the IMR lecture's split from the Coral Finder's, into the IMR instance's layer](2026-11-19-coral-pairs-split.md) | #1170 |
| 2026-11-19 | [The custom quiz for every subject: one key per subject, the groups declared in `UNITS`](2026-11-19-custom-quiz-every-subject.md) | #1277 |
| 2026-11-19 | [Decisions found in the comments of tests/ (fifth pass)](2026-11-19-decisions-from-comments-tests-5.md) | #1153 |
| 2026-11-19 | [Decisions found in the comments of tests/ (sixth pass)](2026-11-19-decisions-from-comments-tests-6.md) | #1157 |
| 2026-11-19 | [Decisions found in the comments of tools/ and the workflows (third pass)](2026-11-19-decisions-from-comments-tools.md) | #1160 |
| 2026-11-19 | [Doc size marks: a warning to check the doc, never a wall; ROADMAP keeps its open items, the decisions index is whole](2026-11-19-doc-size-marks.md) | #1255 |
| 2026-11-19 | [The duel achievement counts a right Again like a right duel](2026-11-19-duel-ach-again.md) | #1227 |
| 2026-11-19 | [Fish photos: a full-size look when the judge doubts; the juvenile re-rate's tag doubts settled](2026-11-19-fish-full-size-look.md) | #1269 |
| 2026-11-19 | [The fish genus page's "Don't confuse with" lists sourced pairs only](2026-11-19-fish-genus-dont-confuse.md) | #1171 |
| 2026-11-19 | [Fish ID Key for EventMeasure: every IMR PDF species, by key group, family and genus, in the Lab](2026-11-19-fish-id-key-lab.md) | #1258 |
| 2026-11-19 | [Juveniles (fish and sea slugs): no ease cap; the judged ease is the starting point](2026-11-19-fish-juvenile-no-cap.md) | #1237 |
| 2026-11-19 | [The fish juveniles sourced per species: a class label for the analyses and a line on the species sheet](2026-11-19-fish-juveniles-sourced.md) | #1235 |
| 2026-11-19 | [Fish name roots, circles 2-3: every genus rooted or skipped](2026-11-19-fish-name-roots.md) | #1248 |
| 2026-11-19 | [The fish read their own pooled statistics in the app, merged with no further simulation](2026-11-19-fish-own-stats.md) | #1148 |
| 2026-11-19 | [Fish reference photos: one judgement, the level read from the photo](2026-11-19-fish-reference-from-photo.md) | #1045 |
| 2026-11-19 | [The admin's registry reads the structure and text in force, from the published curation](2026-11-19-fish-registry-content.md) | #1161 |
| 2026-11-19 | [Fish judging rubric: the gold set's corrections](2026-11-19-fish-rubric-gold-set.md) | #1218 |
| 2026-11-19 | [A fish photo with a look-alike near its edge plays once a crop takes it out](2026-11-19-fish-saving-crop.md) | #1223 |
| 2026-11-19 | [Fish species sheets: sourced adult ID marks, shown as drafts until Pierre validates them](2026-11-19-fish-species-marks.md) | #1232 |
| 2026-11-19 | [The fish species units are named on the admin's pages, in their genus's block on the Heatmap](2026-11-19-fish-units-named-admin.md) | #1159 |
| 2026-11-19 | [The corals' Photos › Genera tab is folded into the Tree, its photo curation one shared section for every subject](2026-11-19-genera-into-tree.md) | #1214 |
| 2026-11-19 | [Fish genera with IMR cues: our sourced ID marks under them, as the families](2026-11-19-genus-marks-beside-imr-cues.md) | #1231 |
| 2026-11-19 | [Fish genus marks from more sources: Reef Life Survey, FishBase, Fishes of Australia, an FAO catalogue](2026-11-19-genus-marks-more-sources.md) | #1260 |
| 2026-11-19 | [Groups carry an instance's rights; one Trainers group and per-cohort trainer lists; Admin outside the groups](2026-11-19-groups-carry-rights.md) | #1190 |
| 2026-11-19 | [The Journey lists the opt-in choices of every subject beside its steps](2026-11-19-journey-optin-steps.md) | #1166 |
| 2026-11-19 | [learnsim fish profiles: species known by the IMR cheatsheet and commonness, values assumed until fitted](2026-11-19-learnsim-fish-species.md) | #1251 |
| 2026-11-19 | [Live answers on units not opened count, opening nothing; answers before a card are never its question](2026-11-19-live-locked-units.md) | #1234 |
| 2026-11-19 | [Load order: learn.js after the quiz's tier, the Lab's stylesheet with the last tier](2026-11-19-load-order-b-d.md) | #1175 |
| 2026-11-19 | [The Look-alikes deck and Compare for every subject](2026-11-19-lookalikes-compare-every-subject.md) | #1278 |
| 2026-11-19 | [Matrix: a Lab prototype, four photos and five names, two taps, a free retry, untimed, no effect on progress](2026-11-19-matrix-lab.md) | #1262 |
| 2026-11-19 | [Memory for every subject](2026-11-19-memory-every-subject.md) | #1279 |
| 2026-11-19 | [Mimicry pairs: their marks after a mix-up, as the feedback's line](2026-11-19-mimicry-marks-feedback.md) | #1247 |
| 2026-11-19 | [The mimicry pairs drilled: a photo of the class makes its model's unit a trap, the pair duels on its two species](2026-11-19-mimicry-pairs-drilled.md) | #1162 |
| 2026-11-19 | [Every game mode for every subject: the Duel tab first, a closed mode names its reason](2026-11-19-modes-every-subject.md) | #1265 |
| 2026-11-19 | [No photo twice in a few questions: the draw reads the questions planned and shown, the strong RA's shown score lags a little at 1,000 answers](2026-11-19-no-photo-twice.md) | #1093 |
| 2026-11-19 | [Odd one out: a Lab prototype, three of a unit and one intruder, untimed, no effect on progress](2026-11-19-odd-one-out-lab.md) | #1253 |
| 2026-11-19 | [One answer recorder for every game: the photo quiz and the live game record through quiz.js recordAnswer](2026-11-19-one-answer-recorder.md) | #1213 |
| 2026-11-19 | [One engine, step 2: replay's features named, the one-tap question and the notices the engine's](2026-11-19-one-engine-named-fields.md) | #1226 |
| 2026-11-19 | [Rule P1 for the corals: no photo placed, ordered or weighted for who took it](2026-11-19-p1-corals-no-source-boost.md) | #1195 |
| 2026-11-19 | [Per-player exam reserve, every subject; the corals keep theirs; the photos it takes read their qualities only](2026-11-19-per-player-reserve.md) | #1099 |
| 2026-11-19 | [The measured block: photo values computed once from the pixels, in measured.json](2026-11-19-photo-measured-block.md) | #1229 |
| 2026-11-19 | [Pikachu: a nickname shared by Thecacera pikachu and T. pacifica, T. picta mentioned as locally so called](2026-11-19-pikachu-nickname.md) | #1190 |
| 2026-11-19 | [The privacy page: a short notice, the points the law asks for, no internal detail](2026-11-19-privacy-short.md) | #1095 |
| 2026-11-19 | [The ROADMAP holds every decision: the backlog recount applied, the row details back in the rows, the check reads ROADMAP items](2026-11-19-roadmap-holds-every-decision.md) | #1264 |
| 2026-11-19 | [Rule 0: Pierre's day starts with his first message after 04:00](2026-11-19-rule0-first-message.md) | #1191 |
| 2026-11-19 | [The rules core: AGENTS.md cut to what every task holds, the index to docs/rules/, S1 and L6 merged](2026-11-19-rules-core.md) | #1217 |
| 2026-11-19 | [Rules, step 1: AGENTS.md loaded with CLAUDE.md; merge, never rebase or force-push; one PR per agent](2026-11-19-rules-step1.md) | #1198 |
| 2026-11-19 | [Rules tooling: a search before any question, the answers ledger checked, the decisions index generated](2026-11-19-rules-tooling.md) | #1199 |
| 2026-11-19 | [The rules core trial's harness, and a guard on agent launches: model and effort set, every launch logged](2026-11-19-rules-trial-harness.md) | #1209 |
| 2026-11-19 | [The 2026-11-19 rule wordings: one shared engine, code comments, the slow tier, L11 over LEARNING](2026-11-19-rules-wordings.md) | #1190 |
| 2026-11-19 | [Same or different?: a Lab prototype, declared pairs only, untimed, no effect on progress](2026-11-19-same-or-different-lab.md) | #1241 |
| 2026-11-19 | [Sea slug literature scan follow-up: two sourced species pairs recorded, judging hints in the rubric](2026-11-19-seaslug-literature-followup.md) | #1164 |
| 2026-11-19 | [Sea slug ID marks for the genera in `none`: two revisions the sources study did not list, Ardeadoris and Caloria left](2026-11-19-seaslug-marks-circle1.md) | #1176 |
| 2026-11-19 | [Sea slug ID marks for every circle-2 genus](2026-11-19-seaslug-marks-circle2.md) | #1238 |
| 2026-11-19 | [Sea slug ID marks for circle 3: 30 of 32 genera, a line from one game species written "as X. y"](2026-11-19-seaslug-marks-circle3.md) | #1236 |
| 2026-11-19 | [Sea slug species sheets: sourced ID marks, shown as drafts until Pierre validates them](2026-11-19-seaslug-species-marks.md) | #1263 |
| 2026-11-19 | [The slow test tag: eight statistical tests out of the pre-push fast tier](2026-11-19-slow-test-tag.md) | #1239 |
| 2026-11-19 | [Species by scientific name in the app: one set for both subjects, one gate, the kind beside the rank](2026-11-19-species-sci-app.md) | #1273 |
| 2026-11-19 | [Merulina, Cyphastrea and Halomitra get ID tips from the Coral Finder, under their own heading](2026-11-19-starred-genera-tips.md) | #1242 |
| 2026-11-19 | [The tell-apart pairs left without a line: four more written, five kept with their reason](2026-11-19-tellapart-none-pairs.md) | #1245 |
| 2026-11-19 | [The fish build reports the genera a circle edit brings into circle 1 with no name root](2026-11-19-tree-tab-step.md) | #1181 |
| 2026-11-19 | [Your tricky pairs on My progress: the player's own mix-ups, shown, with no weight change](2026-11-19-tricky-pairs.md) | #1210 |
| 2026-11-18 | [ARCHITECTURE as a map: each part's spec in docs/spec/, its cited names kept as stubs](2026-11-18-architecture-as-a-map.md) | #1134 |
| 2026-11-18 | [Architecture steps 3 and 4: the tree engine named tree*, the flat subject a capability; the core.js split waits](2026-11-18-architecture-steps-3-4.md) | #1146 |
| 2026-11-18 | [The coral calibration set: 50 photos drawn a little more often until each has 20 answers](2026-11-18-coral-calibration-set.md) | #1130 |
| 2026-11-18 | [Decisions from the admin's code comments: kept here when the comments were cleaned](2026-11-18-decisions-from-admin-comments.md) | #1132 |
| 2026-11-18 | [Decisions from the app's code comments: kept here when the comments were cleaned](2026-11-18-decisions-from-app-comments.md) | #1124 |
| 2026-11-18 | [Decisions kept from code comments: Pierre's words that were only in core.js and Code.gs](2026-11-18-decisions-from-code-comments.md) | #1121 |
| 2026-11-18 | [Decisions kept from the front-end comments: Pierre's words that only the code held](2026-11-18-decisions-from-comments-3.md) | #1126 |
| 2026-11-18 | [Decisions found in the comments of tests/ (second pass)](2026-11-18-decisions-from-comments-tests-2.md) | #1128 |
| 2026-11-18 | [Decisions found in the comments of tests/ (third pass)](2026-11-18-decisions-from-comments-tests-3.md) | #1131 |
| 2026-11-18 | [Decisions found in the comments of tools/ and tests/](2026-11-18-decisions-from-comments-tools-tests.md) | #1127 |
| 2026-11-18 | [Decisions found in the comments of the tools/ scripts](2026-11-18-decisions-from-comments-tools.md) | #1142 |
| 2026-11-18 | [The short feedback sheet: the verdict, one line, the rest behind More](2026-11-18-feedback-sheet.md) | #1110 |
| 2026-11-18 | [Guards rather than prose: what players see, the Bash guard, the night report](2026-11-18-guards-not-prose.md) | #1117 |
| 2026-11-18 | [Infrastructure health: an hourly check and the numbers to watch before the free tiers run out](2026-11-18-infrastructure-health.md) | #1101 |
| 2026-11-18 | [Live mode after version 1: a QR code of our own on the lobby screen](2026-11-18-live-after-v1.md) | #1114 |
| 2026-11-18 | [Player groups: no "apart" setting; group changes show at once](2026-11-18-no-apart-groups.md) | #1113 |
| 2026-11-18 | [The sheet script installs from a release branch only the merge train moves](2026-11-18-release-branch.md) | #1102 |
| 2026-11-18 | [The 2026-11-18 rule wordings](2026-11-18-rules-wordings.md) | #1086 |
| 2026-11-18 | [Sea slug achievements: the % ladder beyond 50%](2026-11-18-seaslug-achievements-high.md) | #1112 |
| 2026-11-18 | [Species by scientific name on the sheet: the sci: key, smaller faults by kind](2026-11-18-species-sci-sheet.md) | #1249 |
| 2026-11-18 | [The coral and sea-slug pairs' tell-apart lines: ours, in `ap` / `apsrc`, never in IMR's `lk`](2026-11-18-tellapart-lines.md) | #1119 |
| 2026-11-18 | [Typed answers, the rest: typed mix-ups in the pooled pairs, the typed text in admin Pairs](2026-11-18-typed-answers-rest.md) | #1116 |
| 2026-11-18 | [The mimicry class: look-alike species come in once their model is met, with a card](2026-11-18-variant-classes.md) | #1133 |
| 2026-11-18 | [The names choice on the What I learn card: Common names and Scientific names rows, each on or off](2026-11-18-what-i-learn-names-rows.md) | #1301 |
| 2026-11-04 | [Fish basics: the fish twin of Coral basics, on the same engine, from the IMR fish presentation](2026-11-04-fish-basics.md) | #1108 |

Older decisions are still in the notebook's "Decision log"
([docs/archive/learning-notebook.md](../archive/learning-notebook.md); LEARNING.md "Decision log" points there), the
rules' *Source* lines, ROADMAP source cells and the PRs; they move here when the docs that hold them are cut to what the code does now (the docs restructuring of 2026-11-18,
[docs/reviews/2026-11-18-docs-audit.md](../reviews/2026-11-18-docs-audit.md) section 6).
