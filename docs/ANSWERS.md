# Pierre's answers: the ledger

Append-only. Every answer Pierre gives (numbered or not) gets one entry here, in the PR that applies it to the
document it changes ([AGENTS.md, Working with Pierre](../AGENTS.md#working-with-pierre)). Before asking Pierre
anything, search this file, the rules (`docs/rules/`) and the decision records (`docs/decisions/`). STATUS only
cites entries; it never holds an answer alone.

This ledger is historical evidence: an entry keeps what was said and how it was read then, and a later entry may amend
an earlier one. A match is not by itself a current instruction: before applying it, check its scope, the later entries
and the subject's current home (its Linear issue or subject note, the rule or doc it was applied to); a decision that
settles the point is applied, never asked again.

An entry: the date and Manila time, the question number if any, his words as written (French kept), what it decides in
one line, and where it is applied (the doc or the PR). A later answer that changes an earlier one is a new entry naming
the earlier; nothing here is edited or removed.

The entries before 2026-11-19 were rebuilt on 2026-11-19 from STATUS's history and the PRs. A quote there is
Pierre's words only when the source attributes it to him (an English quote may be the PR's translation); any other
entry is a paraphrase and says so. A few early answers were given only in the chat and are not here.

## 2026-11-03

- **Photo memory.** (paraphrase) In a thin genus players learn the photos, not the genus: more photos first for the
  genera with the fewest. Applied: rules/learning.md L1; ROADMAP Photo memory that fades with time (#573).

## 2026-11-04

- **The fish path and the global score.** (paraphrase) The global fish score reaches 100% only with the common and
  scientific names of every species; the path is a tree; a right genus is partial credit. Applied: FISH_PATH.md Levels;
  ROADMAP Fish: the path as a tree (#689, #705). Changed by 2026-11-18 ~09:17 (two independent trees).

## 2026-11-05

- **Q3.** (paraphrase; the governance round's numbering, which may be that PR's own) A choice presented with a
  recommendation is never merged on silence; decided game changes still merge without waiting (Pierre, 2026-11-05; the
  PR says clarified). Applied: #558. Changed by 2026-11-14 (ship what is easy to correct).
- **Q5.** (paraphrase; same caveat) Screenshots go to him as files in the chat. Applied: #558; AGENTS.md Questions to
  Pierre.
- **Q83.** (paraphrase) Withdrawn: the progress is too generous beyond the look-alikes; the number of genera in mind
  matters. Replaced by the study of progress against the number of genera (Q101-Q113). Applied: STATUS (#594);
  LEARNING.md; rules/learning.md L11.
- **Fish public by Sunday 2026-11-08** (evening; paraphrase): the photos' step 3, the fish sheets at three levels and
  the new app icon very short term. Applied: STATUS (#594); done 2026-11-06.
- **Launch decided work at once.** (paraphrase) No queue held back; `tests/slot.js` protects the machine. Applied:
  AGENTS.md Working mode (#573).
- **Q19.** (paraphrase) The photo's difficulty is shown as the share of starting players (level 0, Elo 1000) who
  recognise it without guessing, 1 / (1 + e^d), worded recognised-by-N%, in one shared admin helper (admin.js
  recognised, recPct) for the follow-up PR on the rest of the admin. Applied: #557, #601, #566, #1132.
- **Q20.** (paraphrase) The four test tiers are now stated in the rules (then numbered 14f and 14g): Pierre answered Q20
  yes; tier 3 runs routinely through the Sheets connector. Applied: #561.
- **Q21, Q22, Q24, Q25, Q27-Q34, Q37-Q43.** (paraphrase) Answered together on 2026-11-05 with the rest of Q20-Q43,
  answered and closed (the data access bullet, the reports-and-events routine, the four test tiers); no words recorded,
  no separate content; see #561. Q20, Q23, Q26, Q35 and Q36 have their own entries. Applied: #561.
- **Q23, Q26.** (paraphrase) Yes to the whole proposal for the difficulty reading (Q19, Q23, Q26): the formula, the five
  bands and colours (colour-blind too), Elo ± margin for players, raw values in a tooltip; built in #566. Applied: #601,
  #566, #561, #1132.
- **Q35.** No share-alike for corals; waiting share-alike candidates leave the queue, never one he added: Pierre,
  2026-11-05 (Q35; ROADMAP row). (paraphrase). Applied: #568, #561.
- **Q36.** (paraphrase) The cap on fish candidates: Q36 (Pierre, 2026-11-05), unchanged; the fetcher rules unchanged
  (rules P1, C7, C8, S2; ARCHITECTURE, Fish candidates). Applied: #666, #599, #574, #715, #561, rules/ship.md W20.
- **Q45, Q47.** The Astrea question for a trainer with the study's photos, Q47 noted on it: Pierre, 2026-11-05, Q45 (the
  admin to-do screen to show it is a separate PR). (paraphrase). Applied: #570, #571.
- **Q46, Q48.** IMR survey records parked: Pierre, 2026-11-05, Q46. Pachyseridae: nothing to do, Q48. (paraphrase).
  Applied: #570.
- **Q49.** (paraphrase) The fish section and its readers (ROADMAP, Taxonomy reference, step d): Pierre expects it
  (2026-11-05); the readers already take a subject; build time only. Applied: #959, #570, #597, #906, #1132,
  decisions/2026-11-18-decisions-from-comments-tests-3.md.
- **Q50.** *Plesiastrea versipora* → *P. peroni* in the checklist, data only, with a test: Pierre, 2026-11-05, Q50.
  (paraphrase). Applied: #570.
- **Q51.** (paraphrase) The watch list (Favites revision and *F. irregularis*; the unnamed genus within *Fungia
  fungites*; Tubipora lineages; *Cyphastrea agassizi*), reported by the tool, never changing the app: Pierre,
  2026-11-05, Q51 (AGENTS.md, its first standing rule then). Applied: #570.
- **Q53-Q56.** (paraphrase) Decided together within the URL refonte, app and admin: #section/page and #group/tab/view in
  English, filters after ?, the subject prefix everywhere; no words recorded; see #573. Applied: #610, #612, #655, #675,
  #1132, rules/admin.md A4.
- **Q60.** (paraphrase) The list of dropped rules in the rules rewrite: approved by Pierre (Q60, 2026-11-05). Applied:
  #572.
- **Q61.** (paraphrase) The Why lines of the rules that were marked as inferred: Pierre gave or confirmed the reasons
  (2026-11-05); C3, P1, A1 and S2 rewritten as he said (changed.md 10). Applied: #572.
- **Q62.** (paraphrase) Where some rules landed in the rules rewrite: approved by Pierre (Q62, 2026-11-05). Applied:
  #572.
- **Q63.** Give the three stretched pictures back their true proportions: "the stretch was only for the slides: give
  them back their true proportions" (Pierre, 2026-11-05, as relayed by the integrator in the PR). Applied: #578.
- **Q65.** A separate family, Contributions, never counting in progress or the leaderboard; three tiers 1st / 5th /
  10th, each shown right after the report; counting rules (every report, signed in or not, one per photo, Other only
  with a note); synced with the achievements (paraphrase; Pierre, 2026-11-05, as #579 records it). Applied: #579, #785.
- **Q66.** When a player's report is handled, the player who sent it is thanked at their next visit, without being
  thanked over and over (Pierre, Q66 and 2026-11-05). (paraphrase). Applied: #581, #579, #665.
- **Q67.** "je vais suivre ta recommandation" (Pierre, 2026-11-05, to the integrator's recommendation): the old rule on
  ReefRecall (his separate app; numbered 28, later C9) is dropped as a rule for one context line in AGENTS.md, The
  project in five lines; the ID C9 stays unused. Applied: #572.
- **Q69.** Pierre's decision of 2026-11-05 (Q69: yes), from the statistical methods study
  (docs/reviews/2026-11-05-stats-methods-study.md on claude/stats-methods-study, §0, §2, §5.3, §6.3): the admin's
  Analyses now correct for multiple testing. (paraphrase). Applied: #588, #746, #830, #829.
- **Q70.** a map with a stability line, no named types until about 30 players. (paraphrase). Applied: #604, #589, #590,
  #829, #830.
- **Q71.** last 300 answers, count shown, rows under 100 greyed. (paraphrase). Applied: #604, #590, #589, #829, #830.
- **Q72.** (paraphrase) Left to the integrator's call, as recorded in #604: use the study's 8, each net of what the app
  decided; easy to change later. Applied: #604, #830, #589, #590, #829.
- **Q73.** admin only, anonymous ids in the report, counts only in the Action log, made-up players in tests and the
  demo. (paraphrase). Applied: #604, #589, #590, #829, #830.
- **Q74.** a real phone form (biplot with ~8 labelled points). (paraphrase). Applied: #620, #604, #589, #590, #829.
- **Q75.** in the milestone report; Recompute here bumps AV. (paraphrase). Applied: #620, #604, #589, #590, #829.
- **Q76.** a player × genus effect in the Learning model comes later. This PR does not add one: the residuals are
  computed after the current model. (paraphrase). Applied: #620, #589, #590, #829, #830.
- **Q77.** behaviour PCA, not raw answers. (paraphrase). Applied: #604, #620, #589, #590, #829.
- **Q78.** (paraphrase) Pierre's answers of 2026-11-05 to Q70-Q81 (the recommendation was yes): photos served from a
  domain of his own instead of `r2.dev` (development-only, rate-limited), together with the domain rename planned before
  December (Q78, already planned: added to that row); player learning trajectories from first answer to now as a later
  analysis level (Q71 follow-up). Applied: #590, #589.
- **Q79.** Titles *First feedback* / *Helping hand* / *Co-author*, the descriptions as written, icon 💬: Pierre,
  2026-11-05 (Q79, A). (paraphrase). Applied: #579, #589, #590.
- **Q80.** (paraphrase) Title Your feedback helped, the text saying that a report he sent was looked at and handled
  (handled is not fixed: never promise a fix), icon 🙌: Pierre, 2026-11-05 (Q80, A). Applied: #581, #589, #590.
- **Q81.** Reports already marked done are thanked once at release: Pierre, 2026-11-05 (Q81). (paraphrase). Applied:
  #581, #589, #590.
- **Q82.** The run achievements and Sharp eye must be earned "only in the normal Quiz", never in the Custom quiz (there
  the player picks the genera and the choices come from them, so runs and a photo most players miss come easier):
  Pierre, 2026-11-05 (Q82). The Met achievements stay as they were. Applied: #593.
- **Q84-Q91 (deleted accounts).** (paraphrase) Pierre, 2026-11-05: an archived account is Board -2 with no new column
  (Q84); delete everything erases the player's reports, keep answers anonymises answers and reports, and open reports
  read as from a removed account, never thanked (Q85); anonymised answers count in pooled fits only (Q86); page
  summaries are erased on delete (Q87, Q88); an archived account's device shows an account-archived message asking to
  sign out to start fresh, instead of re-creating the account (Q88); two named buttons with no default (Q89); the
  privacy wording says exactly what is done (Q90); yes to a one-shot logged cleanup run by the self-update (Q91).
  Self-service deletion: signed in, confirmed with the code in two steps, the device signed out and cleared, a discreet
  page, rate-limited. Applied: #592, #600, #603, #594, #1128, #1132, rules/sheet.md D7.
- **Q101.** 100% = tells the genus from every unit of the slate; unmet units untested; bonus genera out of the field.
  (paraphrase). Applied: #611 (closed, not merged), #596.
- **Q102.** a continuous per-player discrimination level per pair, built from the existing pair records, shrunk toward
  the pooled confusion; coverage = the pooled-weighted mean. (paraphrase). Applied: #611 (closed, not merged), #596.
- **Q103.** first genera capping around 54-62% is expected. (paraphrase). Applied: #611 (closed, not merged), #596.
- **Q104.** two-tone bar fully built, with a switch, default on unless Pierre says otherwise from the screenshots.
  (paraphrase). Applied: #611 (closed, not merged), #596.
- **Q106.** the typed vocabulary is the genera unlocked (the selection in the Custom quiz), as a similarity-weighted
  effective set size, for both the guess rate and the evidence. (paraphrase). Applied: #611 (closed, not merged), #596.
- **Q107.** one rule everywhere, no Custom-quiz cap. Q108: no decay, fixed denominator. (paraphrase). Applied: #611
  (closed, not merged), #596.
- **Q108.** Q107 yes: one rule everywhere, no Custom-quiz cap. Q108: no decay, fixed denominator. (paraphrase). Applied:
  #611 (closed, not merged), #596.
- **Q109.** rules-version replay, learned marks kept only where today's replayed state meets the exam entry, only
  ACH_LEARN revoked, an apology card whose PS names a player from a non-committed source. (paraphrase). Applied: #611
  (closed, not merged), #646, #596.
- **Q110.** the code is subject-agnostic, applied to corals only. (paraphrase). Applied: #611 (closed, not merged),
  #596.

## 2026-11-06

- **Q140.** Writing the study: Pierre's request of 2026-11-06 (relayed by the integrator), his clarifications at 07:18
  and 07:25, and Q140, which he approved as a simulation. (paraphrase). Applied: #641, #646.
- **07:30, Q138.** Q138 (approved by Pierre on 2026-11-06 as Q146; review
  docs/reviews/2026-11-06-engine-algorithms-review.md §3, §5, §10). The expectation's guess model, 1/k + (1 − 1/k) σ(θ −
  d), gets the formats wrong. On the real log, questions showing 4 choices of which 2 are plausible are right 87% of the
  time where the app expects 74%; with 3 plausible, 90% vs 71%; typed, 76% vs 82%; each over-credited answer inflates
  the ability and the level. (paraphrase) Pierre approved #638 as presented: per-format offsets from the data, served by
  the sheet, used in the expectation and the photo aim, guess rates kept at 1/k. Applied: #638, #646, #637 (closed, not
  merged).
- **07:30, Q144.** "merge now" (Pierre, Q144, 2026-11-06 07:30, #612): merge now, ahead of the fish flip plus 48 hours
  that the fish release plan had set. Applied: #612.
- **13:19, Q158.** Open fish to everyone now, keeping the beta label: Pierre, Q158 (2026-11-06 13:19). (paraphrase).
  Applied: #650, #598, #706, #737, #753.
- **14:57, Q175.** "fish is in beta, accepted" (Pierre, Q175, 2026-11-06, #669, on the fish % dropping once for every
  fish player, with no announcement). Every fish family in the game counts in progress, circles 2 and 3 included
  (replacing the old rule that circles 2 and 3 never count); the circles open after the IMR families. Applied: #669,
  #703, #730; FISH_PATH.md; rules/ui.md U7.
- **15:14, Q178.** Reference photos in play once judged at the reference level: #660 (Pierre, 2026-11-06; Q178/Q179).
  (paraphrase). Applied: #663, #667, #672, #679, #681.
- **15:14, Q179.** Fish calibration ref = 3, early = 1.5: Pierre, 2026-11-06 15:14 (Q179, yes). (paraphrase). Applied:
  #660, #663, #667, #672, #679.
- **15:16, Q180.** (paraphrase) One notion of in play, for every route: Pierre, 2026-11-06, Q180 and Q199 (the game
  already plays it; the admin now shows it). Applied: #716, #674, #599, #602, #687, rules/photos.md P1.
- **15:26, Q181.** Open all = circle 1 only; the later circles keep their automatic thresholds (cards for later circles
  maybe later, not in this PR): Pierre, 2026-11-06 15:26 (Q181). (paraphrase). Applied: #669, #689.
- **15:26, Q182.** (paraphrase) Help text (the My progress ? and the quiz ?): every fish family counts in your progress,
  you start with the families of the IMR survey and more open as you go. No SVS-videos jargon in player-facing text:
  Pierre, 2026-11-06 15:26 (Q182). Applied: #669, #689.
- **15:26, Q183.** (paraphrase) Rule U7 gains the fish SVS-video-extras and Beyond-IMR opt-ins in its list of settings
  removed on purpose: Pierre, 2026-11-06 15:26 (Q183). Applied: #669, #689.
- **15:33, Q186.** The draw keeps favouring the easy photos in the big pools: Pierre, 2026-11-06 15:33 (Q186), #678.
  (paraphrase). Applied: #674, #678, #685, #689.
- **15:35, Q191.** "add Seen % (photos the player has seen out of those in the units they had met at the time) and
  Spread % (when the unit still had colonies or photos the player hadn't seen, how often they got one; computed in time
  order) to the admin's player list. Computed in the sheet (Code.gs, as other per-player stats are), shown in admin."
  (Pierre, 2026-11-06 15:35 Manila, Q191, #680). The column names were left to the integrator; Seen % is headed Photos,
  Spread keeps the study's word. Applied: #680, #1132, #689.
- **15:35, Q192.** "aim for 3-5 answers per photo, and flag photos far harder than their unit (genus) in the admin
  (where photo stats live), with a clear threshold based on the study. Show answers-per-photo coverage (the share of
  photos with at least 3 answers, per unit)." (Pierre, 2026-11-06 15:35 Manila, Q192, #682). Applied: #682, #1132, #689.
- **15:36, Q189.** Fish too, with the observation as the fish's colony, no fish cap, and Q189 named as coral-only:
  Pierre, 2026-11-06 15:36 (via the integrator). (paraphrase). Applied: #685, #689, rules/learning.md L3.
- **15:41, Q195.** Pierre, 2026-11-06 15:41 (Q195): (1) two segments, each with an icon and a count, rather than the
  app's chip with a menu; (2) on phones the logo steps aside while the switch shows. (paraphrase). Applied: #633, #689.
- **15:43, Q197.** None: Pierre chose A on 2026-11-06 15:43 (Q197), with the card text and the six photos as shown.
  (paraphrase). Applied: #676, #689.
- **16:17, Q198.** (paraphrase) None. The Opened-for-me view follows Pierre's Q198 answer (A, 2026-11-06 16:17),
  recorded in #675. Applied: #677, #684, #675, #689.
- **16:20, Q199.** The same path as his adds, every fish photo on R2, the reference photos too: Pierre, 2026-11-06 16:20
  (Q199). (paraphrase). Applied: #674, #716, #687, #994, #797, rules/photos.md P1.
- **17:02, Q201.** Rule L3 wording (Photo exposure): Pierre, 2026-11-06 17:02 (Q201, yes). (paraphrase). Applied: #685,
  #689.
- **Save the quota** (paraphrase): flagged at 7%; stopped agents' work kept on branches. Applied: rules/ship.md W25;
  INTEGRATOR.md Quota (#705).
- **Q92.** (paraphrase) No answer recorded. Asked: everyone sees fish, signed-out players included (fish release plan
  (a); rec. yes). Left STATUS's open list on 2026-11-06 (#689) as fish opened to every player in beta (Q158). Applied:
  #650.
- **Q93.** (paraphrase) No answer recorded. Asked: keep the beta label (rec. yes). Left the open list on 2026-11-06
  (#689); the label stayed until 2026-11-17. Applied: core.js SUBJECTS.
- **Q94.** (paraphrase) No answer recorded under this number. Asked: a Fish-is-here card (rec. yes); built in #598 (see
  Q118, Q152). Applied: #598.
- **Q95.** (paraphrase) No answer recorded. Asked: PR C's copy edits (rec. yes); #598 merged. Applied: #598.
- **Q96.** (paraphrase) No answer recorded. Asked: fish level 1 on today's photos (rec. yes). Left the open list on
  2026-11-06 (#689).
- **Q97.** (paraphrase) No answer recorded. Asked: no fish answer logging for a week (rec. yes); overtaken the same day:
  fish answers logged from the very first second (Pierre, 2026-11-06; ROADMAP, Admin for every subject). Applied: #630.
- **Q98.** (paraphrase) No answer recorded. Asked: the smoke tests and a bug sweep as release checks (rec. yes). Left
  the open list on 2026-11-06 (#689).
- **Q99.** (paraphrase) No answer recorded. Asked: new players start on Corals (rec. yes). Left the open list on
  2026-11-06 (#689).
- **Q100.** (paraphrase) No answer recorded. Asked: the flip on Saturday ~10:00 Manila, Sunday morning in reserve (rec.
  yes); fish opened on 2026-11-06 instead (Q158). Applied: #650.
- **Q105.** (paraphrase) Not decided (#611, closed unmerged: Q105 not decided; a personalised exam behind a switch).
  Overtaken by the species exams (Q395) and the per-player reserve (#1099). Applied: none.
- **Q111.** (paraphrase) No answer recorded. Asked: another-genus answers later (the progress study). Left STATUS on
  2026-11-06 (#621) with #611's trade-off rejected. Applied: none.
- **Q112.** (paraphrase) No answer recorded. Asked: simulation first (the progress study). Left STATUS on 2026-11-06
  (#621). Applied: none.
- **Q113.** (paraphrase) Not decided (left open in #611); rule L11 has been reworded since (L11 validated 2026-11-08;
  Q405 2026-11-18): moot. Applied: rules/learning.md L11.
- **Q114.** (paraphrase) No answer recorded. Asked (#616): one retype on a close misspelling, grading unchanged, the raw
  typed text and a retyped flag logged (rec. yes). #616 merged. Applied: #616.
- **Q115.** (paraphrase) No answer recorded. Asked (#618): the one-tap Getting boring? question only after 15 answers
  and 5 minutes (rec. yes). Applied: #618.
- **Q116.** (paraphrase) No answer recorded. Asked (#603): the archive message and the self-delete page wording.
  Applied: #603.
- **Q117.** (paraphrase) No answer recorded. Asked (#579, #581): the four feedback cards (see Q65, Q66). Applied: #579,
  #581.
- **Q118.** (paraphrase) No answer recorded. Asked (#598): fish copy edits 1-7 and the Fish-is-here card (kicker,
  target, once per device, 10-answer minimum); #598 merged. Applied: #598.
- **Q119.** (paraphrase) No answer recorded. Asked: the fish admin screens of #599 and #602 (the Choices-I-made section
  of each). Applied: #599, #602.
- **Q120.** (paraphrase) No answer recorded. Asked (#614): keep the per-entry minimum rule; leave the 25 pre-flag-ease
  photos (rec. yes to both). Applied: #614.
- **Q125.** (paraphrase) The fish sheets study's 13 questions answered; the answers are quoted in the study's §9
  (Pierre, 2026-11-06, Q1-Q13, #631). Applied: reviews/2026-11-05-fish-sheets-study.md §9; ROADMAP Fish sheets at three
  levels.
- **Q139, Q141-Q143.** (paraphrase) Answered in the batch Q132-Q143, as answered (#646): Q139, exam photos at a fixed
  hard quantile (exam part 3); Q143, an exam over two visits; Q141 and Q142, content not recorded (the PR notes that
  nothing was tuned). Later, Pierre, 2026-11-18: no to both exam items (inventory L8). Applied: #646.
- **The morning report before 05:00** (paraphrase; he wakes about 05:00). Applied: STATUS (#621). Changed by 2026-11-18
  (D7 closed: no morning report).
- **The progress bar is right for every profile** (morning; paraphrase): he rejected #611's trade-off: the bar must be
  right for every profile, experts above all early. Applied: LEARNING.md; rules/learning.md L11 (#621).
- **Q122.** (paraphrase) The icon itself, C1 (straight handle): Pierre, 2026-11-06 (his answer to the app-icon question,
  Q122 in STATUS; ROADMAP, Rethink the app icon, Pierre 2026-11-04). Applied: #623, #621.
- **Q127, Q128.** (paraphrase) Pierre, 2026-11-06 06:38 Manila, on the research note (section 6 a and b, #622): Q127
  yes, 100% means naming right every photo of the genus, alone and without choices, over the theoretical distribution of
  all its possible photos, easy to hard (ours are a sample of it, so adding photos moves no bar); Q128 yes, the bar uses
  only the player's own answers on that genus (the global level serves everything else, not the bar). Part 2 (Q135,
  #646) built it as the posterior expected domain score. Applied: #646, #624, #622, rules/learning.md L9.
- **Q129.** pair coverage at the exam's entry: the exam needs the genus to have been asked beside its look-alikes.
  (paraphrase). Applied: #646, #624, #622, rules/learning.md L9.
- **Q130, Q131.** (paraphrase) Pierre, 2026-11-06 06:38 Manila, on the research note (section 6 d and e, #622,
  docs/reviews/2026-11-06-progress-metric-research.md): Q130 yes, replace the yardstick "overclaim vs pOpen" with the
  signed error against the true domain score plus time-to-credit, before any further tuning; Q131 yes, hold #611's bar
  change until that comparison has run on it and on the domain-score bar (its typed-vocabulary part does not depend on
  the bar). Applied: #624 (the judge), #622, #646.
- **Q132.** (paraphrase) One scorer, d0 and R logged before the new bar, replayed with one meaning (F6 (c), then (b) not
  needed for logged rows): Pierre, 2026-11-06, Q132 (coherence review decisions 1 and 4). Applied: #632, #643, #638,
  #977, #646.
- **Q133.** Genus difficulty = the sheet's gd, and the confusion term dropped unless the simulation shows the opening
  order needs it: Pierre, 2026-11-06, Q133 (coherence review decision 2). The simulation below shows no need, so the
  term goes. (paraphrase). Applied: #642, #632, #646.
- **Q134.** One level shown, the app's ~level, in the leaderboard and My progress; the sheet's R internal: Pierre,
  2026-11-06, Q134. (paraphrase). Applied: #639, #646.
- **Q135.** the posterior expected domain score from the player's own answers, format-aware, a miss never raising it;
  the old moving average pg removed while learned marks are protected. (paraphrase). Applied: #646, rules/learning.md
  L9.
- **Q137.** (paraphrase) Fix the double count now (§2a), and plan the Kalman/Glicko variance (§2b) with the new bar
  (algorithms review, choice 2): Pierre, 2026-11-06, Q137. Applied: #643, #632, #646.
- **Q145.** yes. (paraphrase). Applied: #637 (closed, not merged).
- **Q146.** the per-format offsets go into the bar, through #638's q.df. (paraphrase). Applied: #646, #638.
- **Q147.** no global slope. q.S stays at 1 (the overconfidence is a method issue for a later variance model).
  (paraphrase). Applied: #646, #651, #638.
- **Q148.** "every photo of his that is compatible ... must be included" (Pierre, Q148, 2026-11-06 13:14, in his words
  in #635; quoted again in #1017). Pierre's own photos are never ordered first. Applied: #614, #742, #1019, #635, #1017,
  rules/photos.md P1.
- **Q152.** (paraphrase) The Fish-is-here card becomes an invitation to test the fish beta (Pierre, 2026-11-06, Q152).
  Applied: #598.
- **Q155.** "I prefer progress that doesn't move fast enough, even if we speed it up later, rather than too fast,
  because every time we lower it people feel they go backwards." (Pierre, 2026-11-06, as quoted in #646). He approved
  tuning with an asymmetric target: over-claim at most +3 points, then the least under-claim. Applied: #646.
- **Q159.** The old ids keep mapping while old apps play: Pierre, 13:39 (Q159). (paraphrase). Applied: #656, #654.
- **Q163, Q174.** (paraphrase) Rule L2 in the bar becomes the signal-detection false-alarm correction, Pr = H − FA
  (Snodgrass & Corwin 1988), replacing the full miss, because a score of 0 would say you know nothing, which is not
  true; the ability is untouched (Pierre, 2026-11-06, Q163 at 14:05 and Q174 at 14:34). Applied: #646, rules/learning.md
  L2.
- **Q164.** (paraphrase) The added names: Pierre, 2026-11-06 (Q164, 14:14): all OK; Clownfish and clown accepted as
  right but corrected gently, the feedback saying the usual name is anemonefish, in the same style as the other
  kind-words feedback. Applied: #657, #834.
- **Q165.** Repeats: Pierre, 2026-11-06 (Q165): hold off; the real fix is more photos in the game (#614 and the
  reference photos). (paraphrase). Applied: #657.
- **14:17, no wall.** "No wall: before Open Water a photo under ease 4 may come, but rarely" (Pierre, 2026-11-06 14:17,
  as #729 quotes it). Applied: docs/LEARNING.md, tests/fish.smoke.js, #729; its number is Q252 (2026-11-08, below).
- **Q166.** "merge, once your L2 fix is green" (Pierre, 2026-11-06 14:24, via the integrator; #661). Applied: #661.
- **Q167.** "YES, it applies to fish too, i.e. no photo with several fish species. Make the rule subject-neutral."
  (Pierre, 2026-11-06 14:24, via the integrator; #661). Rule P3 now reads in terms of several organisms to identify
  (several corals; fish, several species); U14's report reason and the AGENTS.md index line follow. Applied: #661, #839,
  rules/photos.md P3.
- **Q168.** "obviously the same rule for fish. The normal quiz is never split by a course group or a book shape group;
  only the Custom quiz picks groups. Make it subject-neutral." (Pierre, 2026-11-06 14:26, via the integrator; #661).
  Rule L3 now says so for every subject. Applied: #661, rules/learning.md L3.
- **Q169.** "YES. The point is a development good practice: avoid exceptions in the code. Word it as 'no unit-specific
  code: no special cases for one unit or one subject; the data says it, the engine stays generic'." (Pierre, 2026-11-06,
  via the integrator; #661). Rule L6 now opens with that line for every subject; Millepora and the bonus genera stay
  under the corals' part. Applied: #661, rules/learning.md L6.
- **Q170.** (paraphrase) For fish, an easy first wrong choice is a unit from another shape group of the book, the fish
  equivalent of a coral genus of another growth form (rule L7, 14:26). The seed look-alikes for fish confusions are
  Pierre's declared groups, added to fish.json by another agent. Applied: #661, rules/learning.md L7.
- **Q171.** "no more candidates is no more candidates" (Pierre, Q171, 2026-11-06, #666): when a fish unit runs short of
  candidate photos, the tools fetch more on their own; when none are left, they stop. Applied: #666, rules/ship.md W20.
- **Q172.** (paraphrase) The apology card text as proposed, with the PS from the Notes tab (card.rv8.ps): Pierre,
  2026-11-06 14:44. Applied: #646, #736.
- **Q176.** Corals' bonus genera unchanged: Pierre, Q176. (paraphrase). Applied: #669, #706.
- **Q184, Q185.** (paraphrase) None needed: Pierre approved them on 2026-11-06 15:33 (Q184: placement on the card only,
  the wording with the count in bold, the old N/M met line removed; Q185: the line stays at 40/40). Applied: #671, #689.
- **Q187, Q190.** (paraphrase) Cap 40, exploration share γ = 0.3 on colonies never seen, cov instead of cov²,
  colony-level memory: Pierre, 2026-11-06 15:35 (Q187, Q188, Q189, Q190). Applied: #685, #1132, #689, #1099, #1130,
  rules/learning.md L3.
- **Q188.** "only after simulation; decide nothing the simulation contradicts" (Pierre, 2026-11-06 15:35, Q188, as
  quoted in #685), in the same bullet as Q187, Q189 and Q190 (cap 40, exploration share γ = 0.3, cov instead of cov²,
  colony-level memory). Applied: #685, #689, rules/learning.md L3.
- **Q193.** docs/ARCHITECTURE.md (cap), docs/ROADMAP.md (Q193). (paraphrase). Applied: #685, #689.
- **Q194.** Pierre, 2026-11-06 15:38 (Q194): the screens and choices as shown, merged as is; since Q180 the swiper
  mainly removes or corrects. The choices it covered: in #599, one card with the species' photos in play as small tiles
  under it, an Out of play button on an enlarged photo in play (one click, Undo), an All | Checks segment, Add writing
  the pass's tags, ease, phase and crop, and the order within a species (best, alt, not judged, near-duplicate, then
  the easiest, then a reference photo); in #602, Not this → another species making it that species' candidate, the
  phase row for the 5 entries with phase lines only, "missing phases first" ordering candidates within a species only,
  and phase "none" stored as an empty string. (paraphrase) Applied: #599, #602, #689.
- **15:41, Q196.** "we can merge the new bar now." (Pierre, 2026-11-06 15:41, Q196, #646). #638 merges first, so this PR
  is rules version 9. Applied: #646, #689.
- **Q200.** recalculate fish units under the new bar on the device, silently, keeping learned marks. (paraphrase).
  Applied: #688, #734, #689.
## 2026-11-07

- **08:50, Q177.** (paraphrase) Pierre, 2026-11-07 08:50-08:52: circle-3 fish families were opening one by one by
  themselves at the Q177 threshold (2026-11-06); he wants circle 3 to be an option the player can decline and unlock
  later, notably from My progress. Applied: #703, #669, #706, #1067.
- **08:06, Q203.** "you can validate" (Pierre, 2026-11-07 08:06, Q203, #694): the 14 fish achievements and their names,
  as listed in the PR. Applied: #694, #697.
- **09:03, Q205.** (paraphrase) Open Water instead of Advanced for the scientific genera (rec. A): Pierre, 2026-11-07
  09:03. Changed on 2026-11-08: genera back at Advanced (see that day's entry). Applied: #702, #720, #705, #706, #1067.
- **14:42, Q207.** Rule S1, the general text for anything in beta: Pierre, 2026-11-07 14:42 (Q207, yes). (paraphrase).
  Applied: #706, #707, #733.
- **Expert anchors** (paraphrase): two IMR coral experts and one IMR fish expert (families and genera) anchor the expert
  profiles; he is a fish expert for families only. Applied: INTEGRATOR.md (#705); the names stay out of the repo (rule
  D2).
- **Q202.** docs/STATUS.md for the morning of 2026-11-07 (no automatic morning report: Q202): the evening and night
  merges, Q203. (paraphrase). Applied: #697.
- **Q204.** Circle 3 still counts in the fish % (100% = everything unlocked and known; a player who declines has room
  left): Pierre, Q204, 2026-11-07. (paraphrase). Applied: #703, #706, rules/ui.md U7.
- **Q206.** The handover docs say the last question is Q207 (Q206: the experts in the sheet's Notes tab; Q207: rule S1
  general). (paraphrase). Applied: #707.

## 2026-11-08

- **15:35, Q300.** (paraphrase) The history rewrite all at once, photos and Coral Finder crops, after the queue is
  empty, today. Applied: #754, #848, #804.
- **Genera back at Advanced.** "initialement on avait proposé que ça arrive au niveau Advanced Open Water ... c'est ce
  qu'il faut" (Pierre, 2026-11-08, #720): scientific genera come back at Advanced, for the offer and for a family's
  genera; a genus met stays in. This replaces Q205 (2026-11-07, Open Water). Applied: #720, #721, #1067.
- **Scientific genera: too early.** "too early, too strong" (Pierre, 2026-11-08, on the scientific genera, as #975
  quotes it). Applied: #975.
- **16:20, Q121.** (paraphrase) The history rewrite, all at once (with Q300); no GitHub Support purge (his choice).
  Earlier the same day: not yet a go until he knew whether it needed him and how long the app is down. Applied:
  HANDOVER.md Photos out of the repo, step 3 (#752, #754).
- **16:55, Q305.** "Oui, fusionne cette nuit" (Pierre, 2026-11-08 ~16:55, #757): the rule texts and the four design
  choices (Q305 a, b and d adopted, c not; the version assigned on the PR branch before merge, one Code.gs PR per
  train); the rule wording goes to him before it lands. Applied: #754, #757, #807, #812, #838, rules/sheet.md D3,
  rules/sheet.md D5.
- **The photo's species after every answer** (paraphrase): after a family or genus answer, right or wrong, show the
  photo's species, common and scientific name. Applied: FISH_PATH.md The photo's species after every answer (go
  2026-11-09; #804).
- **Eel-tailed catfishes.** "Eel-tailed Catfish is really a family with its own thumbnail in the book's index" (Pierre,
  2026-11-08 ~20:20, from STATUS, in English there: likely translated). A family of circle 3. Applied: FISH_PATH.md; (a)
  already in place (2026-11-14).
- **Backlog in priority order** (paraphrase): first everything that speeds up development, then the Visits page, the
  fish flash or lamp bias, the install nudge, the reports action bar, the #664 re-check. Applied: ROADMAP Backlog in
  priority order (Pierre, 2026-11-08) (#754).
- **Coral Finder crops out** (midday; paraphrase): the CF book switched off in the admin, the key boxes drawn, then the
  crops removed; book-derived texts checked against the PDF. Applied: ROADMAP Declined; rules/content.md (#738, #748).
- **Keep the integrator's context for integrating.** "it's a good idea to preserve your context as integrator and
  delegate what you can delegate" (Pierre, 2026-11-08, in the chat, translated in #711); then "yes, you can add it" to
  the wording. Bulk reading goes to subagents. Applied: INTEGRATOR.md (#711).
- **Publish without his prior validation.** "tu n'as pas besoin de ma validation avant de publier. On publie. Si tu
  penses que c'est pertinent, tu publies et moi je verrai à l'usage si c'est bon ou pas." (Pierre, 2026-11-08, #773).
  Sourced content lines ship; he corrects them in place. Applied: #773; AGENTS.md decided process (to add).
- **Retired achievements.** "Pour les succès retirés, on le retire au jeu, à tout le monde ... on est en mode bêta, les
  gens le savent." (Pierre, 2026-11-08, #734). A retired achievement is removed from every player. Applied: #734;
  spec/achievements.md (to add).
- **Rule L11's levels approved** (#735; paraphrase). Applied: rules/learning.md L11 (#738).
- **Security bots** (paraphrase): he turned on CodeQL, secret scanning and push protection; their alerts count like
  Codex findings. Applied: rules/ship.md; SECURITY.md (#738).
- **Use the quota with care, never at the cost of the result** (paraphrase). Applied: rules/ship.md W25 (#713).
- **Q209.** "for now we don't need the card… we keep the idea of a card with automatic detection, but not now" (Pierre,
  2026-11-08, Q209, #713). The same day he set Q208 aside ("we set it aside, I need more information"); Q208 was decided
  on 2026-11-09. Applied: #713, #721.
- **Q210.** STATUS: questions Q208 (set aside), Q210, Q212 and Q213 are added; the last number is now Q213.
  (paraphrase). Applied: #713, #721.
- **Q211, Q215, Q222-Q225.** (paraphrase) Answered together on 2026-11-08 ~09:00 within the STATUS block Questions
  Q209-Q228 answered (Q208 set aside), Decided 11-08; no words recorded; see #721. Applied: #721.
- **Q212.** "The reference level stays an estimate by an agent. Those reference photos judged clean but just below
  reference level stay out while a candidate judged the same would enter. No: we bring them in like candidates. And if
  you think they are of a good level, bring them directly into play." (Pierre, 2026-11-08, Q212, translated in #714).
  Applied: #731, #797, #802, #803, #781, rules/photos.md P1.
- **Q213.** Judging these candidates and the order (species with the fewest easy photos in play first): Pierre, Q213,
  2026-11-08. (paraphrase). Applied: #718, #719, #724, #717, #713.
- **Q214.** "What is in the circle are the families, so it includes every species of the family ... it's the family's
  circle. And if that's not the case today, it's a problem" (Pierre, 2026-11-08, Q214, translated in #727): every
  near-Dauin species of the game families comes in (an exhaustive search of every family in play). Applied: #727, #721.
- **Q216.** The families and their circles: Pierre, 2026-11-08 (Q216). Hawkfishes, Blennies, Eel-tailed Catfishes,
  Bigeyes, Tunas, Soles, Cornetfishes, Remoras, Needlefishes, Eagle Rays, Cat Sharks, Dottybacks, Convict Blennies and
  Triplefins in circle 3. Trumpetfishes, Shrimpfishes and Sweepers in circle 2 ("we see them regularly, even in the
  videos", as #727 translates it). Each book label is its own family ("if the book has its own label, it goes under its
  own label", same translation). (paraphrase) Applied: #727, #751, #721.
- **Q217.** Dartfishes on their own key label, circle 3: Pierre, 2026-11-08 (Q217). (paraphrase). Applied: #727, #721.
- **Q218.** Duplicates stay out: the same photo id once only (put); a second photo of an observation already in play
  waits until judged against that observation's photos (Pierre, 2026-11-08, Q218, #715). (paraphrase). Applied: #731,
  #796, #780, #1009, #715.
- **Q219.** each IMR genus opens when its family reaches Open Water (50%), with its first-meeting card (name, photo, IMR
  cues, slide), then follows the normal opening queue and pace. (paraphrase). Applied: #720, #975, #822, #1092, #721.
- **Q220.** (paraphrase) Of the Surgeonfish-versus-Unicornfish options, only Naso enters as a genus (Pierre,
  2026-11-08). On families: "au niveau de la famille, il faut accepter qu'un unicorn fish soit classé dans les poissons
  chirurgiens": a Naso photo asked at family level is right as Surgeonfishes. Applied: #720, #721.
- **Q221.** a photo of another genus of the family (Abudefduf, Chrysiptera, a non-Heniochus butterflyfish,
  Acanthurus...) keeps the family as its right answer. This is unchanged behaviour (ranks never mix: distractors,
  typeMatch); a test pins it. (paraphrase). Applied: #720, #721.
- **Q226.** Judging these candidates and the order (refill top-ups first, then species under target or with the fewest
  easy photos in play, circle 1 first): Pierre, Q213 and Q226, 2026-11-08. (paraphrase). Applied: #724, #715, #721.
- **Q227.** "il faut garder cette information de un jour il a cliqué sur je suis à IMR" (Pierre, 2026-11-08, Q227,
  #720): the IMR exception applies to anyone who ever answered I'm at IMR; imrSaid reads the start record's history
  (kept whole and merged as a union across devices). Applied: #720, #721,
  decisions/2026-11-18-decisions-from-app-comments.md.
- **No level-change proposal on the fish.** "on ne fasse pas les propositions de changement de niveau sur les poissons
  tant qu'on n'a pas mieux calibré" (Pierre, 2026-11-08, #720). The fallback cards are off for the fish. Applied: #720,
  #721.
- **Q228.** no automatic move back to imr in the code. The one player to set back is corrected in the sheet by the
  integrator; the code holds no per-player logic. (paraphrase). Applied: #720, #726, #733, #721, #1132.
- **Q229.** "si on prend juste la toute première ou une, on peut louper des très belles photos" (Pierre, 2026-11-08,
  Q229, #731; "if we take just the very first one, or one, we can miss very beautiful photos"): every photo of the taxon
  page, for every species. They are reference photos: judged like the others (judging/FISH.md, Reference photos).
  Applied: #731, #1070, #738.
- **Q231.** "on ne peut pas les recadrer" (Pierre, 2026-11-08, Q231, #731; "we cannot crop them"): no licence with no
  derivatives, nor all rights reserved, for fish (lic_ok, Pierre, 2026-11-03). Applied: #936, #731, #1070.
- **Q232.** "here, specifically in the Philippines, and notably at Malapascua, it's a shark we see on the reefs"
  (Pierre, 2026-11-08, Q232, translated in #727): the thresher sharks are attached to group 20. Applied: #727,
  rules/subjects.md S3.
- **Q233.** (paraphrase) The back card's wording is OK as written: kicker Scientific names, title Keep the scientific
  genus names?, and a body saying that scientific genus names now come later, once a family is at Advanced, that he can
  close them for now and that his progress on them is kept (Pierre, 2026-11-08, Q233, via the integrator). Applied:
  #720.
- **Q234.** (paraphrase) OK. The IMR genera ignore the Scientific names switch (Off, Not now and Close them turn off
  only the other genera). Applied: #720.
- **Q235.** (paraphrase) OK. Once Chromis is open, a Chromis photo in a family question is right as Damselfishes.
  Applied: #720.
- **Q236.** keep as built for now (the global fish score is being started separately). The IMR genera are not in the
  fish %; they show as genus tiles and count towards the genus achievements. (paraphrase). Applied: #720.
- **Q237.** "c'est essentiel. Et c'est vrai pour tout le jeu, partout." (Pierre, 2026-11-08, Q237, on typed answers,
  #728). A typed IMR common name (Anemonefish, Bannerfish, Unicornfish) does not answer a genus question, under the
  existing rule that a common name never advances a scientific name (app.js fishGenera names, FISH_PATH); kept as is.
  Applied: #720, #728, #778, #834, #833 (closed, not merged).
- **Q238.** yes. The IMR-families-first opening order (model.js openPick) now reads imrSaid (ever answered imr), as the
  genera do. (paraphrase). Applied: #720, #807.
- **Q239.** (paraphrase) OK. The slide on the IMR genus card: ID tips (IMR, Chromis, slide 8); Amphiprion gets Its
  species here (IMR, Anemonefish, slide 22). Applied: #720.
- **Q240.** yes. A player who turns scientific names on by hand (⚙ or My progress) while no family is at Advanced gets a
  family's genera from its Open Water. This is Q.sciH, set by bonusSet and synced with the choice (sync.js mergeSubject,
  the progress reset clears it). The offer and the back card never set it; the My progress toast names the level that
  applies. (paraphrase) Applied: #720, #975, #822, #1071, #1067.
- **Q241, Q243-Q245, Q269, Q272-Q279.** (paraphrase) Answered together on 2026-11-08 ~12:10 within the STATUS block
  Questions Q229-Q280 answered except Q230 (out-of-zone taxon photos, waits for numbers); no words recorded; see #735,
  #738 and #751. Applied: #735, #738, #751.
- **Q242.** Weights by commonness near Dauin, the square-root display, not the circle weights: Pierre, 2026-11-08, Q242.
  (paraphrase). Applied: #730, #975, #1067, #735, #1041.
- **Q246.** (paraphrase) Rule S3's new sentence, OK as written (a label the book does not print is added to a group only
  by Pierre's decision, its note saying so: the thresher sharks in Sharks & Rays, Q232): Pierre, 2026-11-08 (Q246).
  Applied: #727.
- **Q247.** "elles ne participeront pas à la branche nom commun" (Pierre, 2026-11-08, Q247, #730): a species no
  reference names has none and no common-name unit. Applied: #778, #730, #727, #975, #828.
- **Q248.** "we'll do as in the book. We make a single soapfish family ... with the reminder ... with the groupers for
  the IMR course" (Pierre, 2026-11-08, Q248, translated in #727). Their circle is the family's (Q214). Applied: #727.
- **Q249.** "we can do it silently, unless you tell me it raises a real problem" (Pierre, 2026-11-08, Q249, translated
  in #727): no announcement card, and the new families count normally (the Codex D6 finding). The one real effect: until
  the judging pass puts their photos in play, the new families count in the progress % but cannot be asked. Applied:
  #727.
- **Q250.** "OK pour les textes" (Pierre, 2026-11-08, Q250, #728): the two nudge texts. Applied: #728.
- **Q251.** "OK pour rajouter une nouvelle colonne" (Pierre, 2026-11-08, Q251, #728): the new Answers column Rejected
  tries (column X, after Scoring). Applied: #728.
- **Q252.** "0.1" (Pierre, 2026-11-08, Q252, as #729 quotes it; the question was whether 1% is a good compromise for
  still getting never-rated photos rated, since the risk was that unrated photos never came for being thought too
  hard): `RARE.SHARE` = 0.1, so that before a unit reaches Open Water the photos under ease 4 weigh at most
  about 1 in 10 of the draw (the rule of 2026-11-06 14:17 above, now with its number). #1093 applies it to the window:
  before Open Water and for variants not released, the window keeps a full-weight colony rather than force a held-back
  one (the integrator's call, following that rule and the variants' ramp, Q391 a). Applied: #729, #735, #1093.
- **Q253.** Silent: "pour l'instant on le passe en silencieux" (Pierre, 2026-11-08, #730, on how current players learn
  of the new fish score). The ? text on My progress explains the score. Applied: #730.
- **Q254.** the circle-1 Entries component at 55%, OK. (paraphrase). Applied: #730, #1067.
- **Q255.** keep fpct25 / fpct50 as built for now. Pierre wants the whole fish achievement set redesigned around the
  global score: a separate proposal is being prepared, not in this PR. (paraphrase). Applied: #730, #734.
- **Q256.** (paraphrase) The component names Families, Common names and Scientific names, and the new ? text: OK.
  Applied: #730.
- **Q257.** weighted means with the genus half-credit in Scientific names, OK, on Pierre's condition: a player who plays
  genera and never species cannot pass a set level. The formula guarantees it (S = max(own, ½ × genus)) and
  tests/treescore.test.js proves it: genera alone keep Scientific names at 50% or less and the global % at or below the
  "families + every genus" anchor (74%), on any bars. (paraphrase) Applied: #730, #975, #1067.
- **Q258.** credit = S, OK. (paraphrase). Applied: #730, #1041.
- **Q259.** the 10-point ladder; retire fpct25. (paraphrase). Applied: #734, #975,
  decisions/2026-11-18-seaslug-achievements-high.md.
- **Q260.** "Si les succès sont plus bons, on les retire et on les remplace." (Pierre, 2026-11-08, Q260, #734): no
  silent keep. Applied: #734, #975.
- **Q261.** (paraphrase) Dauin's top 20 = circle-1 species for now, another top with circle 3 later; the frequency-based
  achievements (the X most frequent fish, the X least frequent at Dauin) go in the species-level design (Pierre,
  2026-11-08, Q261). Applied: #734, #975.
- **Q262.** a species is named in Latin once its scientific name's bar reaches Advanced, the counter's definition too.
  (paraphrase). Applied: #734, #1041, #975.
- **Q263.** "33 is fine" (Pierre, 2026-11-08, Q263, #734): the proposal of 33 achievements, with its ids and conditions.
  Applied: #734, #975.
- **Q264.** "le retrait il est fait en silence." (Pierre, 2026-11-08, Q264, #734): the removal is silent. Applied: #734,
  #975.
- **Q265.** (paraphrase) Next (short term): activity outside the quiz (the read-only study's findings: visits logged
  since sheet v30 (#423), signed in or not; the admin's Not signed in list counts only answers; next steps B, C1, C2,
  later C3, D); fish progress replayed. Applied: #751.
- **Q266-Q268.** (paraphrase) The LICENSE text, the README outline and the Content and rights draft (Pierre, 2026-11-08,
  Q266, Q267, Q268). Applied: #737.
- **Q270.** "à qualité égale" (Pierre, 2026-11-08, Q270, #742): licence is the last tie-break between equal photos
  (candidate fetching and refill, the auto-sort's ranking of equals, the default cover and featured photos); prefer CC0
  / CC BY and his own photos over CC BY-NC, but "je ne veux pas qu'on se prive des photos CC BY-NC, qui restent
  pleinement utilisables". Applied: #742, #864, #795, rules/photos.md P1.
- **Q271.** "le plafond pour les familles seulement ... c'est là que le débutant a besoin de photos faciles" (Pierre,
  2026-11-08, Q271, #729): the cap applies to the units of the subject's own rank (the fish families); genera are drawn
  as before. Applied: #729.
- **Q280.** STATUS rewritten at midday 2026-11-08: what merged since 09:00, the merge queue with the sheet version each
  PR takes, what is being built, Pierre's hands; last question Q280. (paraphrase). Applied: #738.
- **Q281.** "c'est une correction statistique. Ok, ça marche" (Pierre's OK, 2026-11-08, #735): the error split over the
  progressive looks (Bonferroni: each look at 1 − 0.10/k, two looks 95%), added after a Codex finding. Applied: #735.
- **Q282.** "je suis d'accord avec ce texte pour l'instant" (Pierre's OK, 2026-11-08, #737), with a note that it reads
  as if we were justifying our rights and must evolve soon (a ROADMAP item, in #738). The About and credits, Photos
  wording. Applied: #737.
- **Q283.** (paraphrase) The rule's wording (P1 bullet, Licence the last tie-break): OK as written; only its closing
  parenthesis was updated, to follow Q284 (Pierre, 2026-11-08, Q283). Applied: #742, #864, rules/photos.md P1.
- **Q284.** "je ne veux pas que ça soit au coût de la variété, surtout dans un premier temps. Je préférerais qu'on ait
  plus de variété et qu'on mette moins de poids sur les licences dans un premier temps, quitte à refaire un départage
  plus tard." (Pierre, 2026-11-08, Q284, #742): the fish fetch takes the licence last, after the distance and the
  variety. Applied: #742, #864, rules/photos.md P1.
- **Q285.** "on met dans la roadmap et on laisse toutes les options ouvertes" (Pierre, 2026-11-08, Q285, #746): the
  algorithm options stay in the ROADMAP, all open. Applied: #746.
- **Q286, Q287.** Pierre, 2026-11-08 (#746): the fish Analyses join the short-term fish-admin-at-parity item (Q286);
  slow as a primary effect is right: "Oui, c'est bien" (Q287). Applied: #746.
- **Q288.** "je valide les réécritures [...] je suis ta recommandation de garder les libellés reformulés." (Pierre,
  2026-11-08, Q288, #744): the new wording of the 67 texts and the three reworded Coral ID Key box labels. Applied:
  #744, #751.
- **Q289.** « les couvertures que j'ai choisies [...] ce sont soit ce qu'on mettrait en niveau 5, soit en niveau 4. Donc
  si ce n'est pas le cas, c'est qu'il y a un problème en termes de jugement. Parce que je considère qu'elles sont toutes
  hyper visibles et du niveau d'une référence. » (Pierre, 2026-11-08, Q289, #739): the first-meeting card shows his ★
  Cover too, even where it is not what the automatic choice would take (12 of his 28 picks are below reference level in
  a family that has a reference-level photo). Applied: #739, #1128, #751,
  decisions/2026-11-18-decisions-from-comments-tests-2.md.
- **Q290.** « On peut utiliser ma couverture pour la carte. » (Pierre, 2026-11-08, Q290, #739; "we can use my cover for
  the card"), of the Thresher sharks' surprise card: a wink's card shows its unit's ★ Cover when he picked one, written
  without naming a unit (rule L6). Applied: #739, #955, #1128, #751,
  decisions/2026-11-18-decisions-from-app-comments.md, decisions/2026-11-18-decisions-from-comments-tests-2.md.
- **Q291.** The photo choice: unchanged, tilePhoto (Pierre, 2026-11-08, Q291). (paraphrase). Applied: #770, #909, #739,
  #1128, #751, decisions/2026-11-18-decisions-from-comments-tests-2.md.
- **Q292.** "Si le livre dit autrement, on peut changer [...] On peut suivre la taille dite par le livre." (Pierre,
  2026-11-08, Q292, #744): Cycloseris 3-8 cm, as on its page. Applied: #744, #751.
- **Q293.** "c'est chouette d'avoir des dessins pour toutes les clés [...] deux choix de style, ok [...] pour l'instant,
  je valide les dessins" (Pierre, 2026-11-08, Q293, #747): the 21 box drawings and the two style choices (1 cm bar on
  every close-up, the criterion's part highlighted). Applied: #747, #751.
- **Q294.** "Ok pour la nouvelle formulation de la règle P3 [...] La règle P1, oui, ça me va aussi. La règle P5, oui, ça
  me va aussi" (Pierre, 2026-11-08, Q294, #748): the rules' new wording (the P3, P1 and P5 book clauses). Applied: #748,
  #1086, #751.
- **Q295.** "on peut corriger le texte" (Pierre, 2026-11-08, Q295, #767): reword the device-id sentence. Applied: #767,
  #752, #751.
- **Q296.** "on peut l'ajouter à la page de confidentialité" (Pierre, 2026-11-08, Q296, #767): describe the load event
  on the privacy page. Applied: #767, #752, #751.
- **Q297.** "les questions que tu dois me poser numérotées, c'est des questions dont les réponses sont ensuite
  enregistrées, sur lesquelles on peut revenir pour montrer comment on est arrivé à tel point" (Pierre, 2026-11-08, on
  Q297, #752): a numbered question is only a real development choice whose answer is recorded and changes what gets
  built; never one that anticipates his ROADMAP order (INTEGRATOR, Questions). Applied: #752, #751.
- **Q298, Q310.** (paraphrase) Fish progress replayed from the answer log, today's bar a floor: Pierre, 2026-11-08
  (Q298, Q310; ROADMAP row of that name); #812 makes the decided behaviour work, nothing new. Applied: #812, #779, #776,
  #752, #751, #810, #804.
- **Q299.** STATUS: Q298, measure the gap in the admin on real players first. Q299, the 9 names OK. Q123 and Q124, ask
  again. Q208 set aside again. Q121 is not yet a go: he asked whether it needs him and how long the app is down.
  (paraphrase). Applied: #752, #751.
- **Q301, Q304.** (paraphrase) Practice only (Q302), Without a game by default (Q303), the Tablet class (Q304), one page
  (Q301): Pierre, 2026-11-08, unchanged in #836. Applied: #836, #777, #1132, #754, #804.
- **Q302.** (paraphrase) What counts as a game: Practice pages only (quiz, custom, duels, Memory); Lab visits count as
  without a game: Pierre, 2026-11-08, Q302. Applied: #777, #836, #754, #804.
- **Q303.** (paraphrase) The default filter is Without a game: Pierre, 2026-11-08, Q303. Applied: #777, #836, #754,
  #804.
- **Q306.** #753's look OK; the one-tap flip chip under 380 px signed out OK. (paraphrase). Applied: #754, #753, #804.
- **Q307.** None (Pierre's OK, 2026-11-08 ~16:05 Manila, Q306 and Q307, below). (paraphrase). Applied: #753, #754, #804.
- **Q308.** Rubric 6 (Pierre, 2026-11-08, Q308) for the light tag. (paraphrase). Applied: #780, #781, #759, #796, #797.
- **Q311.** "judge and merge tonight; judged photos enter the game under today's rules" (Pierre, 2026-11-08, Q311,
  #803): judge the new families' next species with their candidates and reference photos, and put the sure ones in play;
  decided process (AGENTS.md merge contract). Applied: #797, #802, #803, #781, #796.
- **Q312.** "Oui, cette nuit" (Pierre, 2026-11-08, Q312, #774): every answer row now says which device sent it, so the
  admin's analyses and the coming Visits page can tell a player's devices apart (not used by any reader in this PR).
  Applied: #774, #804.
- **Q313.** "Publie, je corrige à l'usage" (Pierre, 2026-11-08, Q313, #778): publish without his prior check. Applied:
  #778, #834, #954, #828, #892.

## 2026-11-09

- **14:05, Q325.** (paraphrase) The choices listed in the PRs' Choices-I-made sections until now, each as recommended:
  Pierre, 2026-11-09 14:05 Manila (Q325). Applied: #826, #845.
- **14:05, Q328.** The 🌱 emoji in Pierre's own name, no other player able to use it, instead of a drawn badge: Pierre,
  2026-11-09 14:05 Manila (Q328). (paraphrase). Applied: #835, #841, #845.
- **14:35, Q326.** (paraphrase) The choices listed in the PRs' Choices-I-made sections until now, each as recommended:
  Pierre, 2026-11-09 14:35 Manila (Q326). Applied: #829, #830, #831, #832, #845.
- **14:35, Q327.** (paraphrase) The choices listed in the PRs' Choices-I-made sections until now, each as recommended:
  Pierre, 2026-11-09 14:35 Manila (Q327). Applied: #836, #845.
- **14:45, Q329.** (paraphrase) The choices listed in the PRs' Choices-I-made sections until now, each as recommended:
  Pierre, 2026-11-09 14:45 Manila (Q329). Applied: #837, #842, #845.
- **14:45, Q330.** (paraphrase) With Q332, on #840 (trust the log): no exception, no floor, no card. Applied: #840;
  rules/sheet.md D9.
- **15:40, Q332.** (paraphrase) The learned-mark card is silent too (Pierre, 2026-11-09 ~15:40 Manila, Q332). Applied:
  #840, #953, #845, rules/sheet.md D6.
- **16:10, Q334.** The split: Pierre, 2026-11-09 ~16:10 Manila (Q334: split). Merge the keys and the page titles; move
  Sign out sealing to Parked, on claude/admin-signout-seal. ROADMAP has its Parked row, and the branch has a design
  note. (paraphrase). Applied: #798, #1078, #845.
- **16:25, Q335.** Close #808 without merging, keep what can be merged and the conclusions: Pierre, 2026-11-09 ~16:25
  Manila (Q335: close #808, keep the conclusions). (paraphrase). Applied: #844, #845.
- **16:50, Q336.** Rule P3's new wording (k out, o may play): Pierre, 2026-11-09 ~16:50 Manila (Q336). (paraphrase).
  Applied: #839, #846, #845.
- **PRs on main, one topic at a time.** "on fait des PR sur main" (Pierre, 2026-11-09, rule W27, as INTEGRATOR.md quotes
  it); close the open PRs one by one before a new topic. Applied: rules/ship.md W27 (#843, #845).
- **Rule 0, read right** (paraphrase): from 16:30 open nothing new; questions that close a topic under way are fine
  until 17:30. Applied: AGENTS.md Rule 0 (#845). Changed by 2026-11-15 (one sentence).
- **Q136.** reopened for rework on the current multi-level engine: check whether the per-genus player ability can be
  assumed centred on zero across players on our data (literature warning), more literature if needed; folded with Q316's
  work. (paraphrase). Applied: #806, #637 (closed, not merged), #789, #804, #646.
- **Q208.** (paraphrase) Decided by Pierre on 2026-11-09 (option A, families met first): once a player has accepted the
  Scientific names offer, no new scientific-genus card opens while a family in play is still not met. (On 2026-11-08 he
  had set it aside.) Applied: #822, #713, #1067, #752, #751.
- **Q309.** The same tools on a reported photo as on its page: Pierre, 2026-11-09 (quoted above); Q309, 2026-11-08 (one
  action bar for every report). (paraphrase). Applied: #823, #785, #934, #1132, #804.
- **Q314.** Codex's limit lifted with credits. (paraphrase). Applied: #806, #804.
- **Q315.** option (2), a time intensity per photo in the prior part of photoDiff (fades as the photo's own answers come
  in); option (1) only as the declared comparison, never stacked; two variants tested, time intensity from all answers
  vs right answers only (with rapid-guess cut-offs), the one that predicts better kept (declared before); option (3),
  enlarging, waits for data; keep logging the time. Validation: L11 level 2 (real-log replay primary, players as the
  unit; corals primary, fish exploratory). (paraphrase, Pierre 2026-11-09, as #806 records it) Applied: #806, #808
  (closed, not merged), #844, #804, #1150.
- **Q316.** a componential difficulty model as an evolution of the current Elo engine: one difficulty per question =
  rank offset + family + genus + species + photo components, each shrunk toward its parent while it has few answers; the
  online update splits the surprise among the components by their uncertainty (a TrueSkill / simplified Kalman rule);
  with only genus + photo it must reproduce today's v31 ratings within rounding; the genus and species parts count also
  at family rank (his "yes"); order: an offline fit first (read-only), then the sheet, then the app; validated by L11.
  The same day Q136 was reopened on this engine: check whether the per-genus player ability can be assumed centred on
  zero across players on our data. (paraphrase, Pierre 2026-11-09, as #806 records it) Applied: #806, #809, #1165.
- **Q317.** keep #790's conservative prior for fish; later a memory model = a lasting per-outcome value + a boost
  decaying with the time since the photo was last shown, decay shape fixed from the literature, one fitted weight;
  L11/L12 validation steps (the read-only table first). It adds a photo-memory exception to rule L1. (paraphrase,
  Pierre 2026-11-09, as #806 records it) Applied: #806, #944, rules/learning.md L1.
- **Q318.** Pierre chose Q318 (a) on 2026-11-09: re-measure option (1) with z net of the player's right-answer speed.
  The real-log replay with z against the median of the player's own earlier right answers keeps a clear gain on corals:
  −1.03 × 10⁻³ per answer [−1.71, −0.34], 10 of 14 players better, p 0.0015, k 1.5 the commonest choice (the curve flat
  from 1 to 3); fish showed nothing clear. (paraphrase; the figures are the replay's, from the LEARNING notebook)
  Applied: #808 (closed, not merged), #845.
- **Q319.** (paraphrase) A name two game species share is dropped from the one that does not own it; a PDF name shared
  stays. This replaces Q319's earlier rule that a typed name is right whenever the photo's family is among the owners:
  Pierre, 2026-11-09 ~15:45 Manila (Q331 texts OK; Q333 strict). Applied: #834, #954, #833 (closed, not merged), #969,
  #1037.
- **Q320.** (paraphrase) dart stays the Dartfishes' own short form, so a jack's Smallspotted dart typed is not a Jacks
  answer: the rule as it stands (the short forms of Pierre's 2026-11-06 rule). Only one species carries it, below Q320's
  threshold. Integrator's call. Applied: #833 (closed, not merged), #834, #845.
- **Q321.** Find the X first, then Matrix; the photo pipeline first (this PR): Pierre, 2026-11-09, Q321 D1, and the
  order he set. (paraphrase). Applied: #826, #885, #875, #877, #878.
- **Q322.** the answer log is the only reference for progress. (paraphrase). Applied: #840, #1054, #846, #845,
  rules/sheet.md D9.
- **Q323.** The split, both routes on one rule, legacy m as confusion-possible until sorted, the re-judge by eye, the
  classification in the agent-writable judging files, the doubtful ones as Points: Pierre, 2026-11-09, Q323 (the
  integrator's brief). (paraphrase). Applied: #839, #1132, #845, rules/photos.md P3.
- **Q324.** The knowledge-gap term (−0.22) in the simulated times: Pierre, 2026-11-09 (Q324 (b)). (paraphrase). Applied:
  #844, #808 (closed, not merged), #845.
- **Q331, Q333.** (paraphrase) None. The feedback wording in #834 was OK'd by Pierre (Q331, 2026-11-09 ~15:45 Manila),
  plus the not-this-one form his Q333 example gives. Applied: #834, #845.

## 2026-11-12

- **17:19, Q338.** "option b, B10 au-dessus d'un niveau Elo" (Pierre, 2026-11-12, Q338 (b), #855); "le niveau Elo n'est
  pas stable avant un paquet de réponses" (hence the floor). Applied: #855, #852, #857, #856, #853.
- **Auto mode kept** (paraphrase); `.claude/settings.json` allows resolving review threads. Applied: INTEGRATOR.md
  (#854, #856).
- **Cards and EventMeasure** (paraphrase): the custom quiz reminder and the every-family-met card's wording (#850,
  #851); EventMeasure shown to IMR players only (#854). Applied: spec/cards.md (#856).
- **Never ask the order of work.** "pourquoi tu me demandes mon avis pour un ordre alors que tu peux tout lancer en
  parallèle ?" (Pierre, 2026-11-12, as INTEGRATOR.md records it). Independent work runs in parallel. Applied: AGENTS.md
  Working mode; INTEGRATOR.md (#856).
- **No GitHub chores for him.** "c'est quoi ce micromanagement forcé ?" (Pierre, 2026-11-12, as INTEGRATOR.md records
  it). Resolving threads, labels and branch updates are the integrator's. Applied: INTEGRATOR.md Habits (#856).
- **Q337.** "Q337, moi je pense qu'on va la supprimer. Donc option A." (Pierre, 2026-11-12, Q337 (a), #852): removing
  the offer card, keeping Open all, keeping the back card and reading old records. Applied: #852, #995.

## 2026-11-13

- **Q340.** (paraphrase) The Tree tab: any depth, two views (Key, WoRMS), groups as tags. Applied: ROADMAP The Tree tab;
  spec/admin-tree.md (#859).
- **Covers subject-neutral.** Pierre, 2026-11-13, said it must work for "coraux, nudibranches ou plantes" (#906): genus
  and species covers by ids and ranks, for any subject. Applied: rules/subjects.md; spec/admin-tree.md (#859).
- **Q339.** "Il faudra rendre générique la localisation centrale de l'instance, si jamais on propose d'autres instances
  à d'autres organisations plus tard." (Pierre, #864). Default cover on a node with no pick: the rule of Q339 (b)
  (Pierre, 2026-11-13), as on the Key's nodes. Applied: #887, #864, #870, #859, #880, rules/photos.md P1.
- **Q341.** (paraphrase) The overlay itself, its place in curation.json and its base shape {field: {v, src, was}}:
  Pierre, 2026-11-13, Q341 (a) (ROADMAP, The Tree tab). Applied: #903, #945, #859, #918, #921.
- **Q342, Q346.** (paraphrase) Content editor and platform admin rights; A1 reworded to the instance's content right;
  Q348 the relay; Q349 the pilot sign-in (ROADMAP, Roles, instances and cohorts). Applied: #945, #981, #859, #903,
  #1098.
- **Q343, Q348, Q349.** (paraphrase) Q343: one shared sheet now, one per organisation in the medium term (reopened by a
  second organisation). Q348: content editors (Curators) publish through a relay in the sheet script (reopened by
  editors outside IMR or a content repository). Q349: sign-in stays name + 4-digit code during the pilot (a stronger
  sign-in is the roles row's later step; confirmed by Q423, 2026-11-19). As `docs/reviews/2026-11-14-professionalise-study.md`
  §6 records them. Applied: #886, #859, #945, #981, #1098.
- **Q344.** The roles plan makes this sharper: trainers will see each answer of their cohort (Q344). (paraphrase).
  Applied: #859, #981, #1098.
- **Q345.** Cohorts for now = named groups the admin makes on Players, in the existing Groups tab, marked by a name
  prefix (cohort:); free-text display name chosen at creation; to be replaced by roles step 2's cohorts (Q345); the
  board depends only on membership. (paraphrase). Applied: #1050, #859, #981, #1098.
- **Q347.** Images or questions a trainer writes themself: the page builds questions from the database only. A trainer's
  own content would be content the instance owns (Q347) and goes through the editors' relay (Q348). (paraphrase).
  Applied: #859, #903, #981, #1098.

## 2026-11-14

- **16:48, Q355.** "ok pour B" (Pierre, 2026-11-14 16:48, Q355, #871): variant B for every subject, for the corals'
  start-of-path cost. After B' (the fish as first built) was shown, see Q356 (2026-11-15). Applied: #871, #872, #881.
- **Fill the agent slots.** "Tu ne te limites pas. Tu lances tout ce que tu peux lancer, en respectant le nombre d'agent
  en parallèle" (Pierre, 2026-11-14, #872). Four agents at a time, balanced by weight. Applied: rules/ship.md W27 (#862,
  #872).
- **Light and cover proposals as admin views** (paraphrase): the 152 light proposals (a) an admin view; PFMT already
  fixed (#809); *N. argenteus* corrected. Applied: spec/admin-photos.md (#862, #872).
- **Ship what is easy to correct.** "Tu pushe la mise en page. Au pire je corrigerais après. Il faut que tu pushes tout
  ce qui est facile à corriger à posteriori" and "ça c'est du micro management… je ne devrais pas à choisir" (Pierre,
  2026-11-14, #872). Applied: AGENTS.md Working mode (#872).
- **Q123.** (paraphrase) Option j first (pooled stats built incrementally, per subject): Pierre, 2026-11-14. Applied:
  #940, #882, #971, #1013, #1024, decisions/2026-11-18-decisions-from-comments-3.md.
- **Q124.** "Je suis tes recommandations pour tout" (Pierre, 2026-11-14, answering Q124, #901). The study's (d): sourced
  root meanings on the genus sheets, the transparent ones first. ROADMAP, Name roots, named the fish genera as next,
  with The ETYFish Project as the likely source. Applied: #901, #891, #873, #862, #752,
  decisions/2026-11-18-decisions-from-app-comments.md.
- **Q230.** "ok" to building nothing for now (Pierre, 2026-11-14): Q230 moves to Declined in the ROADMAP; rows deleted
  or re-statused by ROADMAP's own rule (a shipped row is deleted). Applied: #1104, #872, #862, #731, #866.
- **Q350.** "oui à tout" (Pierre, 2026-11-14, Q350, every choice a-j, #871); f changed: "je pense qu'il faut quand même
  forcer les paires déclarées. Si elles sont déclarées par des enseignants, c'est qu'il y a un intérêt à les voir
  ensemble, même s'ils sont faciles à distinguer". The ROADMAP row records it as: a declared pair always stays grouped,
  the data never remove it, and a declared pair split by the cap still pulls its partner next. Applied: #871, #862.
- **Q351.** (paraphrase) An uncertainty model (Glicko / Kalman-like) measured on the log first (#651's choices, decided
  by Pierre on 2026-11-14); the study docs/reviews/2026-11-14-q351-step2.md replays the real coral answer log under
  today's rules and under three uncertainty arms. Applied: #883, #862, #904, #1165.
- **Q352.** "ok" to D1 on a measured threshold (Pierre, 2026-11-14, Q352): the measurement itself, the storage study's
  step 1. Applied: #867, #886, #872.
- **Q353.** (paraphrase) The study, its scope and its constraints: the ROADMAP row Professionalise the platform (Pierre,
  2026-11-08), Q352 and Q353 (Pierre, 2026-11-14). Applied: #886, #945, #872.
- **Q354.** Q354 (a sourced check of three IMR fish species; Pierre's answer 2026-11-14). (paraphrase). Applied: #869,
  #959, #875, #872, #1132.

## 2026-11-15

- **16:08, Q377.** "oui à tout" (Pierre, 2026-11-15, Q377, #990): circle 1 has 45 species (circle 2 the next 60 by
  commonness, circle 3 the next 100); photo target start 6, game cap 12, 20 candidates per species, +5 where a
  different-looking juvenile is documented, 30 at most. Applied: #973, #1048, #985, #990, #950.
- **16:18, Q378.** "Celle là" (Pierre, 2026-11-15 16:18, Q378, #951), on option D (deliver, then measure again when
  players come back after several weeks): ship as built, measure again once players come back after weeks. Applied:
  #951, #967.
- **Q368.** (paraphrase) The engine unchanged; Q351's step 2 and the refit measured again at about 20 players (no game
  change now). Applied: STATUS (#949); ROADMAP The expectation's slope (to update).
- **Not now.** "trop compliquée pour l'instant" (Pierre, in STATUS, 2026-11-15, on the domain; the name not found yet);
  also not now: the accounts, the IMR agreement, a second person (STATUS brief points 1, 2, 6, 8). Applied: ROADMAP
  Domain and repository rename, Professionalise the platform (to update) (#941, #949).
- **Rule 0 in one sentence.** "ok pour cette phrase" (Pierre, 2026-11-15 16:25, #965): after 17:30 Manila the integrator
  asks him nothing. Applied: AGENTS.md Rule 0 (#965, #967).
- **Spanish dancer.** "No, those are the egg ribbons. Search online." (Pierre, 2026-11-15 16:49 Manila, translated, as
  docs/reviews/2026-11-15-seaslug-sources.md records it), answering the observation that *H. lacer* has the most
  "juvenile" annotations (43), so the Spanish dancer probably has a different juvenile form. The remark is about those
  annotations and a request to investigate, not a claim about juvenile animals: the investigation (§1.2) found that all
  of the 43 juvenile-annotated observations show the animal itself (small Spanish dancers in their juvenile colours),
  none an egg ribbon or an egg mass; the egg ribbons sit in the photo supply, annotated "Egg", not "Juvenile" (§1.3).
  The decision it led to (§1.4, Pierre, 2026-11-15): egg ribbons and egg masses are never candidate photos
  (`tools/seaslug_source.json` `photos.exclude`); genuine juvenile photos are not excluded. The same day he asked for
  online reference sources on nudibranchs, for facts and for photos (same document, §2). Applied: the sea slug
  photos (#967), docs/reviews/2026-11-15-seaslug-sources.md.
- **Q356.** "j'aurais préféré qu'on fasse la même chose pour les poissons et les coraux ... quelque chose qui soit
  cohérent entre tous les modes de jeu" (Pierre, 2026-11-15, #871, after B' was shown): variant B for every subject; the
  B' commit is reverted. Applied: #941.
- **Q357.** (paraphrase) Pierre, 2026-11-15, accepted the design: numbers over all the data, stored, never simplified
  (the per-player state kept in the Stats tab, as in #882). Applied: #971, #941.
- **Q358.** "Oui il doit y avoir un seul jugement par photo. Mes jugements jusqu'ici n'étaient pas forcément basés sur
  toutes les photos qu'on a en jeu donc n'hésite pas à les remettre en question et à faire de meilleures propositions.
  Donc refait un seul jugement." (Pierre, 2026-11-15, #942; "Yes, there must be a single judgement per photo. My
  judgements so far were not necessarily based on all the photos we have in play, so don't hesitate to question them and
  make better proposals. So, redo a single judgement."): one judgement per photo, re-judged by an agent; he accepted the
  integrator's recommendation (C). Applied: #941, #942.
- **Q359.** (Pierre, 2026-11-15; translated, his words in quotes in docs/reviews/2026-11-14-sheet-overlay-design.md;
  #977, #988) Circles and look-alike pairs are per-instance content, set by the organisation's content editor. Circles:
  "Circles will necessarily be per instance … defined according to what IMR decided … it's the person in the
  organisation responsible for the content." Look-alike pairs, likely yes: "It will depend on how people teach them."
  Applied: #977, #945, #983, #988, #952.
- **Q360.** #925: credit the lecture photos now (#939), no request to Corals of the World yet; permission or
  replacements (STATUS; paraphrase except quoted words). Applied: #941.
- **Q361.** (paraphrase) Licence refresh: weekly for the other photographers only, since he does not change his own
  photos every week (STATUS, 2026-11-15). Applied: #941.
- **Q362.** one progress unit per species. Key s:s091, as #963 sized the tree for. (paraphrase). Applied: #975, #963,
  #954, #947, #983.
- **Q363.** when a content editor changes circles or pairs, everyone's progress is recalculated from the answer log,
  silently (rules D5, D6, D8, D9). Built as the stamp replay, with no card. (paraphrase). Applied: #977, #957, #988,
  #983, #952.
- **Q364.** (paraphrase) Option B of the sheet overlay note's question (j): rights are separate in theory; the platform
  admin may grant himself a role, and the grant is logged (Pierre, 2026-11-15). Recorded at (j) and in the ROADMAP row,
  since neither held it yet. Applied: #981, #957, #1049, #952, #1098.
- **Q365.** (paraphrase) Option A of the note's question (k): the pilot sign-in (a name and a 4-digit code) is enough
  for now (Pierre, 2026-11-15). Recorded at (k) and in the ROADMAP row. Applied: #981, #957, #952, #1098, #949.
- **Q366.** the stored format of the note's section 6 is OK: (paraphrase). Applied: #977, #952, #988, #957, #986.
- **Q367.** "ok pour A" (Pierre, 2026-11-15, Q367, #951): the tolerance on the comeback's sum (0.1 an answer) added to
  the opening hold, the rest of the comeback kept; points (b), (c) and (f) stay unchanged and are re-measured. Applied:
  #951, #1165, #949.
- **Q369.** sea slugs are one subject; its area is the whole Philippines; scientific names only. → circle-1 species from
  tools/seaslugs.json, the Philippines as the first source, records carry the scientific name. (paraphrase). Applied:
  #973, #950, #987, #1035, #1019.
- **Q370.** AVIF parked. (STATUS; paraphrase except quoted words). Applied: #949.
- **Q371.** "ok pour A" (Pierre, 2026-11-15, Q371, #958): log the photo tapped, and through it its species, for every
  Find the X answer; the sheet field that #885 raised for FISH_PATH's species-to-family view. Applied: #958, #949.
- **Q372.** (paraphrase) The two surprise-only sharks keep 5 photos in the game data too (Pierre, 2026-11-15; STATUS).
  Before that, Pierre, 2026-11-08 (ROADMAP, Surprise-only species): "4-5 really good reference photos". Applied: #955,
  #949, decisions/2026-11-18-decisions-from-comments-tools-tests.md.
- **Q373.** (paraphrase) A watermark tag for fish photos; Home skips them, the games unchanged (Pierre, 2026-11-15;
  STATUS). Applied: #972, #956, #961, #993, #974.
- **Q374.** no covers above coral genera for now. (STATUS; paraphrase except quoted words). Applied: #949.
- **Q375.** the tree in chunks. Species open only once the sheet reports TREE_SHEET (treeOn()), and stay out of
  fishScoreTree below it. (paraphrase). Applied: #975, #963, #967.
- **Q376.** (paraphrase; the options' wording is as #954 and #975 record it) Pierre, 2026-11-15, on the common-name
  sources study (docs/reviews/2026-11-15-common-name-sources-study.md), which found that no reference ranks names by
  usage. (a) B: the main name is iNaturalist's default English name (FishBase's main English name where iNaturalist has
  none), shown first to every player except a player at IMR (who answered "I'm at IMR"), who sees the IMR name first;
  both are always listed and accepted. (b) A: the main name fills the species' one progress unit (Q362), and any other
  listed name is accepted and credits the same unit (this replaces "needs all its listed names"). (c) yes: regional
  standard names (the Australian AS 5300 / Fishes of Australia ones, e.g. "Swallowtail puller", "Headband humbug") are
  accepted when typed and never shown first (FISH_PATH now says never shown). (d) a genus with no reference name gets a name inferred from its species'
  names, flagged as inferred (as already done for Tobies and Rabbitfishes), while Centropyge, Dendrochirus and Dascyllus
  take the names iNaturalist or FishBase give them. #954's departure from (a) for a main name that is another species'
  IMR name was replaced by Q381 (2026-11-15: two species may share a name). Applied: docs/FISH_PATH.md Common names,
  #975, #954, #969, #1165, #967.
- **Q379.** "Perhaps we should also avoid them for covers" (Pierre, 2026-11-15, on his watermarked ★ covers, #993). This
  is why the default card photo moves for 3 families, and why his ★ Scorpionfishes cover gets the Keep / Choose another
  question in the admin. Applied: #993, #972, #968, #1132, #967.
- **Q380.** pCloud by upload link (STATUS; paraphrase except quoted words). Applied: #967.
- **Q381.** "the base name is the right one for everyone outside IMR" (Pierre, 2026-11-15, as
  docs/decisions/2026-11-18-decisions-from-comments-tests-2.md records it): shared names allowed. A multiple-choice
  question never shows two choices with the same label, and a typed shared name credits the asked species. Applied:
  #975, #1037, #969, #1128, #967, decisions/2026-11-18-decisions-from-comments-tests-2.md.

## 2026-11-16

- **15:05, Q382.** "Alors, question 382, je ne suis pas forcément d'accord pour qu'il y en ait une à la fois. Par
  contre, je suis plus ouvert à l'idée de limiter le nombre le pourcentage de questions tant que les autres niveaux, on
  va dire, ne sont pas maîtrisés." (Pierre, 2026-11-16 ~15:05 Manila, #975). The integrator's reading, confirmed to
  Pierre in the chat: one rule for every rank step; a finer rank may open, but its share of the questions is set by the
  mastery of the rank(s) above it. Applied: #975, #1033, #1067, #1041, #1025.
- **15:10, Q383.** "Question 383, pour l'instant tu m'implémentes ça et puis je vais tester ce que ça donne en réalité."
  (Pierre, 2026-11-16 ~15:10 Manila, option A, as built, #981; "For now, implement that for me, and then I'll test what
  it does in practice"): the admin audit as built: changes, grants, revokes and refusals audited, reads not. Applied:
  #981; SECURITY.md Roles and the Audit tab.
- **15:10, Q384.** "Pour moi, c'est un peu la même question que pour l'histoire de l'avancement des niveaux famille,
  genre, espèce. C'est-à-dire qu'en fait, il faudrait que les juvéniles et les phases de couleur arrivent
  progressivement à partir d'une certaine maîtrise de niveau précédent [...]" (Pierre, 2026-11-16 ~15:10 Manila, on
  #953, context for this mechanism; #975). Applied: #975, #1033, #1041, #1004, #1014.
- **15:10, Q385.** "Question 385, oui, on avait dit que ça serait bien d'avoir un lot de jamais montré. … je te laisse y
  réfléchir." (Pierre, 2026-11-16 ~15:10 Manila, answering the design note's (a)-(e), #1057). Never his own nor the
  reference photos; held-out questions counted like the others and slipped in unannounced; a file of their own. Applied:
  #1057, #1023, #1099, #1165, #1004.
- **15:10, Q386.** "les photos peuvent passer comme celles des autres" (Pierre, 2026-11-16, Q386, #1019): his photos
  judged exactly as anyone's, never boosted, as #1017 brought them in. Rule P1's wording: "ok" (Pierre, 2026-11-17,
  #1039). Applied: #1039, #1019, #1017, #1032, #1004, rules/photos.md P1.
- **15:10, Q387.** "Question 387, oui, ok, passons déjà pour côté R2, même si on arrive assez vite quand même. Là on est
  à plus de, si on est entre 6 et 7 gigas hein, pour l'instant de stockage, donc le maximum c'est 10 gigas, donc mais
  oui, faisons ça." (Pierre, 2026-11-16 ~15:10 Manila, #1016). The fix of a test made stale by Q387: integrator's call,
  easy to correct. Applied: #1018, #1016, #1019, #1014, #1021.
- **Sea slug units and Learn page.** "parfait !" (Pierre, 2026-11-16 15:00-15:45, on his grouping, STATUS, #1021):
  genera, not families, as units (15:00); Learn grouped by family and taxonomic group, Nudibranchia (Doridina,
  Cladobranchia) first (15:43-15:45). Applied: spec/seaslugs.md (#1021).
- **Every PR through a train, even alone** (paraphrase; #1001, his own PR). Applied: rules/ship.md W26 (#1004).

## 2026-11-17

- **06:26, Q388.** (paraphrase) Withdrawn: he wants one mechanism for every level; replaced by Q391. Applied: STATUS
  (#1036).
- **Research uses every source.** "Sauf que ça me va pas. Parce que je m'attends à ce que tu utilises toutes les sources
  possibles et du coup tu te limites" (Pierre, 2026-11-17 ~06:33-06:34 Manila, after "Ben oui! Pourquoi t'as besoin de
  mon autorisation?", #1027); the project's data never leaves. Applied: AGENTS.md Research uses every useful source
  (#1027, #1036).
- **06:46, Q389.** (paraphrase) Yes to both points of the question (the PR quotes the question as asked, not his words):
  (1) well-identified genus-level observations (2 agreeing identifications) become photos of the game's genera (+2,700
  photos); (2) at species level, Goniobranchus sp. 5 first, with a separate presence rule (3 observers with the label),
  since these species cannot reach Research Grade (Pierre, 2026-11-17 06:46-06:49 Manila, #1032). Rule C8's wording:
  "ok" (Pierre, 2026-11-17, #1039). On the 2018 guide, the same morning: "D'autant plus que je sais que le livre de 2018
  est déjà largement en retard par rapport aux connaissances actuelles." Applied: #1039, #1047, #1031, #1053, #1035,
  rules/content.md C8.
- **One judgement per photo; reference read from the photo.** "ok" to A on #942, one judgement per photo, no reference
  ease point (Pierre, 2026-11-17 about 17:40 Manila, #1045; see also Q358); "En vrai 'référence' devrait être déduit des
  caractéristiques de la photo, pas un tag" (Pierre, 2026-11-17, #1045). Applied: #1045; rules/photos.md P1.
- **Easy-to-undo choices are the integrator's.** "Fais les choix tout seul si ils sont facile à revenir dessus" (Pierre,
  2026-11-17, #1050). Applied: AGENTS.md Working mode (#1063).
- **Beta flags** (paraphrase): fish out of beta, sea slugs open to every player in beta, Remove all. Applied:
  rules/subjects.md S1; core.js SUBJECTS (#1051, #1063).
- **Q391.** "Q391 a oui, b oui" (Pierre, 2026-11-17 10:52 Manila, #975): (a) variant photos ride on their own unit's
  mastery, one model of levels; (b) the Learned mark asks a right answer on each variant group. Applied: #953, #975;
  LEARNING.md; rules/learning.md L9.
- **Q392.** (paraphrase) a, b (evening), with #953: variant photos on their unit's mastery, the Learned mark asking each
  variant group (sheet v162); the option texts are in #953. Applied: #953; LEARNING.md Juveniles and colour phases on
  their unit's mastery.
- **Q393.** (paraphrase) Live mode (evening): on the sheet, a speed bonus, counts, the trainer role to host, a nickname
  with an invitation to sign in. Applied: live.js (#1049); ROADMAP Live mode, after version 1; SECURITY.md Live games.
- **Q399.** "Le staff aurait un leaderboard permanent, et chaque nouvelle cohorte aurait un leaderboard indépendant"
  (Pierre, 2026-11-17 evening, Manila, #1050); other cohorts' boards: "Eventuellement mais pas forcément en priorité ou
  mis en avant"; "Techniquement le staff aurait les droits de 'trainer' dans l'app". Changed 2026-11-18: the staff is a
  group, not a role. Applied: #1050; SECURITY.md.
- **Pikachu, and licences** (evening; paraphrase): the Pikachu nickname is shared by several species; the licence change
  not now. Applied: STATUS (#1063); Q417 (2026-11-19).
- **Simulation length.** "6h de calcul ne devrait JAMAIS arriver" (Pierre, 2026-11-17, #1060, #1042; he also questioned
  simulating a subject with no data). Applied: rules/learning.md L11 (the 40-minute cap, 2026-11-18) (#1063).
- **Q390.** Species pairs recorded as literature sets, the format the build already ignores safely before the species
  level: Q390 D (Pierre, 2026-11-17). (paraphrase). Applied: #1164, #1060, #1042, #1165, #1075,
  decisions/2026-11-19-seaslug-literature-followup.md.
- **Q394.** "A" (Pierre, 2026-11-17 evening): a common name or the genus alone typed for a scientific name are smaller
  faults, never a gain. Applied: #1041, #1063, #1068.
- **Q398.** "C'est un détail d'implémentation" (Pierre, #1041): left to the integrator's call: key sci:<species id> and
  one central levels table in core.js. Applied: #1041, #1063, #1068.

## 2026-11-18

- **06:32, Q397.** "lance" (Pierre, 2026-11-18 ~06:32 Manila): add the scientific genera of circles 2-3; built and
  merged in #1067, their content in #1074. Applied: #1041, #1063, #1068.
- **06:02, Exam reserve: exam only.** "J'avais pas compris qu'on faisait ça. Je pensais qu'on gardait des photos pour la
  fin." (Pierre, 2026-11-18 ~06:02 Manila, on #1057's practice probe, #1057, #1099); and "Pour moi ce qui doit se passer
  au début c'est ce qu'on a déjà implémenté c'est d'introduire des photos pas ou peu notées." Exam only, no practice
  probe (Q385). Applied: #1057, #1099.
- **Levels per subject.** "il faudrait pouvoir controler les niveaux de jeux par mode (coraux, poissons, limaces, ...).
  On ne peut pas continuer à empiler des settings dans le menu déroulant" (Pierre, 2026-11-18, #1071); he approved the
  direction at 06:33 Manila: a What I learn card per subject, ⚙ for general settings only. Applied: #1071; Q400-Q404.
- **Two teaching trees.** "Ce sont 2 arbres pédagogiques indépendants" (Pierre, 2026-11-18 ~09:17, #1041): common names
  (families → species) and scientific names (genera → species), each its own progress and switch. Applied:
  reviews/2026-11-18-species-step2-plan.md; FISH_PATH.md (to update).
- **Handovers** (paraphrase): STATUS refreshed about every 90 minutes of work. Applied: STATUS (#1088); INTEGRATOR.md
  (to add).
- **Privacy page.** (paraphrase) Ok to bring privacy.html up to date with what the app collects and keeps; the text read
  by him before it is published. Applied: #1095.
- **Role names and one app.** Trainer, Curator (was content editor), Manager (was instance owner), Admin; "Idéalement il
  faudrait rester dans l'app. D'ailleurs pour l'admin aussi idéalement il faudrait arriver à rester dans l'app."
  (Pierre, 2026-11-18 ~11:47 Manila, #1098). Applied: #1098; ROADMAP (to update).
- **The exam reserve per player.** "En fait la réserve elle doit être définie par joueur. Il n'y a pas d'intérêt d'avoir
  une réserve globale" (Pierre, 2026-11-18 ~12:05 Manila, #1099; replaces #1057's one global set), then "oui, lance".
  Applied: #1099.
- **Fish basics content** (paraphrase): he converted the fish decks to Google Slides; their picture slides confirm the
  six tails, the six markings and the seven body shapes. Applied: decisions/2026-11-04-fish-basics.md (#1111).
- **Comment cleanup.** "ok, lance le nettoyage cette nuit" (Pierre, 2026-11-18, #1121): history out of the comments,
  code token-for-token the same. Applied: decisions/2026-11-18-decisions-from-*comments*.md; #1121.
- **Q400.** (paraphrase) D: the What I learn card lives on My progress, and a Home line opens it. Applied:
  reviews/2026-11-18-species-step2-plan.md §3 (Q396); #1071.
- **Q401.** (paraphrase) A: a row turned on means allowed; each part comes as its parent reaches the usual threshold
  (C0), never sooner. Applied: species-step2 plan §3; #1071.
- **Q402.** (paraphrase) A: a row turned off is kept: the level stops being asked, its units keep their bars, the score
  keeps one scale. Applied: FISH_PATH.md My progress (fish); species-step2 plan §3.
- **Q403.** (paraphrase) No switch for juveniles and colour phases: variants are required, only delayed. Applied:
  species-step2 plan §3; #1071.
- **Q404.** (paraphrase) A: every names row of the What I learn card can be turned off, a families-only player allowed;
  the two trees are independent. Applied: reviews/2026-11-18-species-step2-plan.md §3; FISH_PATH.md (#1092).
- **Q405.** (paraphrase) Rule L11 approved as worded: a hard 40-minute cap per check at every level; level 2 only the
  worlds the change touches; level 3 never on this machine, only with his go on GitHub runners; an unclear result is
  reported, never escalated. Applied: rules/learning.md L11 (#1086).
- **Q406.** (paraphrase) The corals move onto the tree engine, their ids unchanged: the principle agreed, a detailed
  plan to him first. Applied: decisions/2026-11-18-architecture-steps-3-4.md; STATUS (#1068).
- **#1045 aligns down.** "ok" (Pierre, 2026-11-18 morning, #1045, on which way A aligns): the 423 photos judged both
  ways align down, no reference ease point on any route. Applied: #1045.
- **Admin draft, model B** (paraphrase): the draft in one IndexedDB store, every write one transaction. Applied: #1078;
  ROADMAP Sign out keeps the draft.
- **Agents that count.** "C'est des agents en lecture seule", "ça évite aussi de trop charger la machine lors des tests"
  (Pierre, 2026-11-18, as STATUS quotes him): at most four agents that write code or run tests; read-only studies on
  top. Applied: rules/ship.md W27; AGENTS.md (#1068, #1086).
- **Content version on each answer** (paraphrase): built now, quickly, because the content evolves fast. Applied:
  ROADMAP Content versions and duplicate-safe answers (#1083).
- **Docs audit (a)-(d)** (paraphrase): the docs plan with a new W19; the licence kept all rights reserved for now (A);
  GitHub private vulnerability reporting enabled; the privacy update a separate PR. Applied:
  reviews/2026-11-18-docs-audit.md; rules/ship.md W19 (#1086).
- **Estimates in agent time** (paraphrase): never human days or weeks. Applied: AGENTS.md Working mode (#1068, #1086).
- **Feedback sheet (a)-(f)** (paraphrase): as recommended: layout A, the look-alike cue when right, the first tip when
  no pair line, the lines to write, rule C3's new wording, the More counter. Applied:
  reviews/2026-11-18-feedback-sheet-study.md; decisions/2026-11-18-feedback-sheet.md.
- **Files only through Write and Edit.** "Pourquoi je me retrouve avec ces demandes alors que tu es en mode 'Accept
  edits'? Comment je suis sensé évaluer la pertinence de ça???" (Pierre, ~11:32 on 2026-11-18, shown a permission prompt
  from an agent's shell command, #1086). Applied: AGENTS.md No permission prompts; #1117.
- **Frames, multi-photo** (paraphrase): (a) coral grids played too, no restriction set in advance but the size floor;
  (b) frames (subject, feature, context) for every subject, agent-proposed, valid by default, fixed in the admin; (c)
  the header and tab bar kept. Applied: reviews/2026-11-18-multi-photo-study.md.
- **Game modes** (paraphrase): the seven modes are built, the most useful first (Same or different?, Odd one out, Down
  the tree, Life stages matched, then Sort them, Virtual dive). Applied: STATUS queue (#1068); ROADMAP Game modes (to
  update).
- **Guards rather than prose.** «ok, lance les quatre» (Pierre, 2026-11-18, #1117): the PR template's Players-see item,
  the Bash guard, the night report, the rules audit. Applied: #1117.
- **Inventory items L8, L14** (paraphrase): L8 (exam photos at a hard quantile, an exam over two visits) no; L14
  (calibrated medium-size photo sets) no, packs later. Applied: STATUS (#1088); ROADMAP (to update for L14).
- **Lecture photos** (paraphrase, inventory C12 A+D): never upscaled; the 86 Corals of the World captures replaced by
  their originals with exact credit. Applied: STATUS queue (#1068).
- **Lighter models by measurement.** "A valider en comparant avec un modèle fort sur un échantillon" (Pierre ~11:02 on
  2026-11-18, #1086). Applied: AGENTS.md Model choice by measurement.
- **Live prep (a)-(e)** (paraphrase; content not recorded beyond the queue line: familiar live-quiz conventions, our own
  palette; live answers count without unlocking). Applied: STATUS (#1088); rules/learning.md.
- **Mimicry class** (paraphrase, inventory F28 and the pairs study (a)-(d)): M1-M7 enter play as declared pairs, C1-C12
  with species step 2. Applied: decisions/2026-11-18-variant-classes.md.
- **Model and effort per task.** "C'est une bonne idée, et qui doit être bien documenté dans les règles hautes données
  aux agents (et notamment à l'intégrateur)" (Pierre ~11:03 on 2026-11-18); "ok, applique ce tableau" (~11:12), on the
  named models (#1086, #1100). Applied: AGENTS.md; INTEGRATOR.md table (#1086, #1100).
- **No apart groups** (evening; paraphrase): Apart removed (#1113). Applied: decisions/2026-11-18-no-apart-groups.md.
- **No morning report** (paraphrase, inventory D7 closed). Applied: STATUS (#1068); INTEGRATOR.md (to update).
- **No source priority at all** (paraphrase, inventory C1): no photo boosted for who took it, IMR's and his own
  included. Applied: rules/photos.md P1 (#1086); the corals' code (to do).
- **Placement** (paraphrase, inventory L19): no hidden test; a coral calibration set first, then an explicit opt-in
  adaptive test. Applied: reviews/2026-11-18-placement-test-check.md (#1080); #1130.
- **Rules audit** (evening; paraphrase): its decisions 1-5 and 8 ok, 6 and 7 dropped (the docs describe a coherent model
  in our words; no new manual step for him), 9 parked. Applied: STATUS (#1122); #1117's study (to record).
- **Sea slug achievements** (paraphrase): the list ok, plus a ladder from 60 to 100%. Applied:
  decisions/2026-11-18-seaslug-achievements-high.md.
- **Staff is a group** (paraphrase, SECURITY.md): Staff is not a role, and the toggle that granted the trainer role is
  not fine enough for rights management; groups generalised. Applied: SECURITY.md; #1091.
- **The domain waits.** It becomes urgent "quand l'infrastructure qu'on utilise ne suivra plus" (Pierre, 2026-11-18, as
  STATUS quotes him); no December deadline; Professionalise has no deadline now. Applied: STATUS (#1068); ROADMAP (to
  update).
- **The night ends at 05:00.** «Ma journée elle démarre généralement à 5h du mat» (Pierre, 2026-11-18, #1117,
  tools/night.py). Applied: #1117 (`tools/night.py`).
- **What a reference photo is.** "La source ne devrait pas être le critère principal de 'référence' même si ça peut être
  un fort indice. L'ensemble des photos de référence doit avoir des qualités intrinsèques, basées sur des critères
  objectifs" (Pierre, 2026-11-18 morning, #1045). Applied: rules/photos.md P1 (#1086).
- **Work from the whole queue.** "On a une liste de 80+ taches en attente" (Pierre, 2026-11-18 afternoon, as
  INTEGRATOR.md records it). Applied: INTEGRATOR.md Habits (#1111).
- **Q395.** species exams (Pierre, 2026-11-17 evening and 2026-11-18 morning): a family exam at species level kept by a
  hidden checklist (a box ticked in ordinary play by a right answer on a first-seen photo at Advanced; the hidden exam
  asks only the remaining boxes, at least 3 questions; a miss unticks it, then 2 right in a row; no threshold: "bonne
  idée"), and an ultimate exam (100-200 questions, 95% to pass, hard but recognisable photos, the only way from 99% to
  100%: "oui"); exams may reuse seen photos when needed (as #1041 records it). (paraphrase) Applied: #1041, #1063, #1068.
- **Q396.** "il faudra que ça soit facilement visible et accessible pour les joueurs" (Pierre, 2026-11-18, #1071,
  #1041): a per-subject What I learn card instead of ⚙ settings; the card's study (#1071) answered: Q400 D, Q401 A, Q402
  A, Q403 no switch (variants are required, only delayed), Q404 A. Applied: #1041, #1063, #1068.

## 2026-11-19

- **05:13, Q412.** Merge #1130 as is. Applied: #1130's Decisions.
- **05:13, Q413.** Merge #1148, no simulation. Applied: #1148's Decisions.
- **05:13, Q418.** (b): the fish genus page's "Don't confuse with" lists sourced pairs only; the others later, from the
  players' data. Applied: #1171 (to redo).
- **05:15.** The app's engine is one engine for every subject, with only small per-subject parameters. Applied: the
  audit `docs/reviews/2026-11-19-one-engine-audit.md` (#1185); rule S1's wording (entry of 06:58).
- **06:26.** The invisible "Thank you / Your feedback helped" card on fish/progress: "Probablement moi, mais à corriger
  du coup". Applied: a fix (ROADMAP short term).
- **06:26.** "Commence par essayer de merger toutes les PR encore ouvertes que tu peux, en autonomie."
- **06:37.** "Par du principe que les intégrateurs tournent en mode auto": no allowlist PR for read-only commands; a
  narrow allow rule only for a routine command the classifier refuses.
- **06:50, Q407.** OK: Hide (Players › List) keeps a player off every leaderboard, their groups' boards included.
- **06:50, Q408 (groups carry rights, `docs/reviews/2026-11-18-groups-carry-rights-study.md` §6).** Questions 1-4, 7
  and 8: OK. On 7 he adds: "Une fusion de groupe devrait générer un warning, avec les modifications que ça entraine en
  pratique sur les réglages et les droits." On 5: "je suis pas fan de devoir créer un nouveau groupe de trainer chaque
  mois"; at 06:52 he accepted the alternative: one "Trainers" group gives the capacity, each cohort group carries its
  own list of trainers (members of "Trainers"), a trainer follows and invites only the cohorts that list them, and only
  an account with `grant` edits that list. On 6, his doubt ("admin … c'est le seul rôle inter-instances"); at 06:58 he
  accepted: groups carry only an instance's rights (Managers, Curators, Trainers); Admin stays outside the groups (the
  token plus a short list of admin accounts kept apart, not editable from the Groups page, shown in the Audit).
- **06:50, Q409.** OK to the comment rule: "A code comment says what the code does and why, in the present tense, in a
  few lines; a decision links its record in docs/decisions/; no version tags, dates, quotes or Q-numbers."
- **06:50, Q410.** OK: the five sea slug achievement names stay (Gill and frill, Muck magnet, Slug savant, Nudibranch
  nerd, Every last slug).
- **06:50, Q411.** Not answered: "J'ai pas assez de contexte." At 06:58, after the context: "Je ne comprends pas pourquoi
  le moteur n'est pas homogène… Pourquoi on a des exceptions en fonction des modes de jeux????" (the integrator then
  proposed a level-2 check and a merge unless it confirms a loss, and an audit of the differences between game modes).
- **06:50, Q414.** OK: a `slow` test tag takes the slow statistical tests out of the pre-push tier (CI and the train keep
  them); rule W14's wording follows.
- **06:50, Q415.** OK to the recommendation: rule L11 prevails on points 1, 3 and 4 (the tool aligned to the 40-minute
  cap and Pierre's go for level 3); LEARNING's figures are the minimum for point 2; L12 says "the subject's default
  profiles" for point 5.
- **06:50 and 06:58, Q416 (#1162's follow-ups).** (a) the reverse trap: later, when players' species-level data shows
  the error ("ok"); (b) the pair's sourced marks after a mix-up between the two: "oui", next; (c) Find the X on the pair:
  "ok. Du coup à mettre dans la suite des trucs à faire" (after the species units); (d) the duels stay at ×2: "ok".
- **06:50, Q417 (Pikachu).** "On en a déjà parlé. En pratique les plongeurs utilisent Pikachu pour plus qu'une seule
  espèce." (already answered 2026-11-17: shared, several species). At 06:58, on *Thecacera picta*: "ici c'est celle que
  les plongeurs ont tendance à appeler Pikachu. Donc il faut au moins le mentionner, même si on indique que ce n'est pas
  forcément approprié." Applied: the nickname counts for *T. pikachu* and *T. pacifica*; *T. picta* is mentioned as
  locally called so, with that note.
- **06:50, rule S1's wording.** The first wording ("only by its data and a few named parameters in `SUBJECTS`") refused:
  "On pourrait envisager des bouts de codes spécifiques (des 'patch') ou des features activées seulement pour une
  matière. J'ai peur que la formulation soit trop conservatrice". At 06:58, OK to: "Every subject runs on one shared
  engine. A difference between subjects is declared and named in one place, whatever its form (data, a parameter, a
  feature switched on for some subjects, or a patch), and never hidden in the shared code as a test on the subject."
- **06:50, the source weight of the corals' photos (`tiers` ×1.3).** "J'ai déjà répondu plein de fois à cette
  question!!!! On avait déjà fait des choix." The answer is rule P1 (no source priority anywhere, Pierre's and IMR's
  photos included; 2026-11-18) and #942 A ("référence … déduit des caractéristiques de la photo, pas un tag"): remove
  every source boost in the corals' code, add no tag.
- **06:59.** The rename: already answered 2026-11-18 ("Not now: the domain, the accounts, the IMR agreement, a second
  person"; the domain becomes urgent "quand l'infrastructure qu'on utilise ne suivra plus"). And: "J'aimerais que tu
  fasses une passe globale sur la base de toutes mes décisions d'hier aujourd'hui ou avant, et met à jour la doc
  proprement en conséquence!"
- **07:05.** OK to this ledger and its rule (AGENTS.md "Every answer reaches its doc, and the answers ledger").
- **07:59, Q418 applied.** #1171 reworked to (b) and merged.
- **08:05.** On #773 («tu n'as pas besoin de ma validation avant de publier»): «Cette règle a été largement remplacée
  par des règles plus récentes sur quand merger tout seul» (the merge contract's "easy to correct" rule, 2026-11-14).
  Applied: #1190.
- **Applied in #1190:** S1's wording, Q409 (rule W19), Q414 (rule W14), Q415 (rules L11, L12); the Pikachu and Q408
  records.
- **08:07 and 08:09, Rule 0.** On ending the quiet hours at 05:00: "non. La journée démarre à partir de mon premier
  message après 4h du mat"; then "ok pour cette phrase" to: "After 17:30 (Manila time, read from the hook's line), the
  integrator asks Pierre nothing until his first message after 04:00; everything else goes on as normal, agents
  included." Applied: AGENTS.md Rule 0, `tools/brief.py` (#1191).
- **08:18.** On README's credit line for the Coral Finder 2022 ("no photo of the book is used. It stays a cited
  source…"): "Je suis pas sur que c'est une bonne chose de mettre ça en avant. Maintenant c'est juste une source comme les
  autres". Applied: the line is gone from README's credits; the book is cited where it is used, like any source.
- **08:53, Q420 (#1099, the per-player exam reserve on the corals).** A, keep it as built: "ok. Il n'y a aucune raison
  que ça influence les résultats...". Applied: #1099.
- **08:53, Q421 (#1045, the fish reference photos' level-1 margin).** A, merge with no further simulation: "ok".
  Applied: #1045.
- **08:53, the pCloud backups (#1095's privacy page).** "On a commencé hier": the weekly backups started 2026-11-18;
  the page states that and no deletion delay. Applied: #1095.
- **08:53 and 08:54, Q422 (#1098 b, Curators sorting photos).** "Pourquoi plus tard?"; then "ok" to building it with
  the Curators' relay, with a log and Undo; and "C'est toi qui est responsable de l'ordre du développement. Fait juste
  au mieux." Applied: ROADMAP "Roles, instances and cohorts".
- **08:53, Q423 (#1098 c, d, the pilot's name + 4-digit code).** B, both a Trainer's view of their cohorts and a
  Manager's rights with name + code: "Pour l'instant on n'a pas besoin de grosse sécurité. Ya rien de critique. Mais
  oui, la meilleure connection doit être prévue dans la roadmap". Applied: ROADMAP "Roles, instances and cohorts".
- **08:53, Q424 (#1098 e, the GitHub token).** A: in the app's Admin section, as the very last step, once the pages are
  protected (admin.html goes): "ok".
- **08:53, Q425 (#1197, how far to edit the rules).** B: apply what is decided, then a short core always loaded, topic
  files and guards, step by step after a trial: "ok". First step: CLAUDE.md imports AGENTS.md (#1198).
- **08:53, the answers ledger as checked data** (#1197 b3: a test that each answer reached its doc): "ok".
- **08:53, two contradicting rules** (#1197): merge `origin/main`, never rebase or force-push (rules W18, AGENTS.md
  checklist); one open PR per agent (rule W22): "ok". Applied: #1198.
- **08:57, the order of work.** "Mon seul input c'est quand j'ai besoin de mettre des choses en priorité": the
  integrator sets the order of development and never asks Pierre "now or later"; Pierre steps in only to raise a
  priority (AGENTS.md "Questions to Pierre": never the order).
- **09:09, Q426 (#1093, no photo twice: the strong RA's shown score lags at 1,000 answers).** A, keep the fix and accept
  the transient lag: «ok». Applied: #1093.
- **09:04, priority.** On the rules overhaul (Q425 B: the AGENTS.md loading, the rest of the approved audit, the search
  before any question and the ledger check, a short core with topic files and guards, fewer index conflicts): «ça c'est
  une priorité. Parce qu'en attendant on continue de développer avec les anciennes règles». Applied: the integrator's
  order of work (#1198, #1117, #1199, the core proposal).
- **Applied in #1188:** 07:05, OK to this ledger: AGENTS.md "Every answer reaches its doc, and the answers ledger" and
  this file.
- **Applied in #1190:** 06:50, rule S1's wording: rule S1 in `docs/rules/subjects.md` and AGENTS.md.
- **Applied in #1198:** Q425, its first step: CLAUDE.md loads AGENTS.md (decision record `2026-11-19-rules-step1`).
- **Applied in #1199:** 08:53, the answers ledger as checked data (tools/answers_check.py, in the docs test).
- **10:05, Q427 (#1195, rule P1 on the corals: no source boost; level 2 left one breach, the strong RA's shown score
  at 1,000 answers).** A, merge: «ok». Applied: #1195.
- **10:56-10:58, the privacy page.** "Arrête d'être plus catholique que le pape... C'est des trucs internes ça...";
  what stays after a deletion: "ok"; "ok, fais la version courte" (a half-page notice on the points the law asks for).
  Applied: #1095 (docs/decisions/2026-11-19-privacy-short.md).
- **09:46, a review of the rules' substance.** "Est-ce que les règles ne méritent pas d'être revues globalement? Ya
  aucune optimisation/amélioration possible?". Applied: the substance review (#1206); its answers go in with the
  rules core.
- **10:32-10:34, one code for every subject (the admin's Genera beside Tree).** 10:32: "A nouveau, le but est d'avoir
  un code commun entre les matières, pas des codes pour chaque matière..."; 10:33: "Il faut juste identifier les
  spécificités de chaque matières et voir comment les implémenter, soit avec des paramètres, soit avec des bouts de
  codes spécialisés"; 10:34, on a brief that quoted 10:32 as a new order: "Ne prend pas mon message comme parole
  d'évangile et seule règle. C'est déjà ce qu'on a écrit plein de fois et ya pleins de décisions qui vont dans ce
  sens" (briefs cite rule S1 and the decisions, not his latest message). Applied: the admin and Learn study
  (docs/reviews/2026-11-19-admin-one-engine.md), Genera folded into Tree.
- **10:36, a gold set of fish photos for Pierre.** "Oui, tu peux me préparer un petit set de photos représentatives
  que tu me demandes d'évaluer pour voir si je suis d'accord avec les pré-selection. Essaye de maximiser l'info que tu
  peux en tirer". Applied: a review page in preparation; his answers score the judges (#1211).
- **10:49, the order of merges.** "Il faut arrêter de lancer de nouvelles PR tant que t'as pas résolu celles qui sont
  bloqués depuis des plombes...". Applied: no new PR until the open ones merge; this one only records answers.
- **11:14, the old Genera addresses.** "Pourquoi? C'est quoi le use case que t'imagines?" (on keeping redirects): none,
  rule W3 holds. Applied: #1214 keeps no redirect.
- **11:28-11:43, the gold set of 30 fish photos, reviewed.** His verdicts per photo, dictated (kept in the
  integrator's scratchpad with the scores). On the observer's life stage, 11:43: "Il peut émettre un avis, mais son
  avis pèse beaucoup moins qu'un observateur humain, sauf s'il a des preuves solides". Applied: the judging rubric's
  wording, in the next judging PR; Q429-Q431 (contrast field, crops, the juvenile ease) wait for him.
- **10:08, the models measured.** "Du coup il faut peut-être monter dans les efforts ou les modèles et faire de
  nouveaux tests au lieu de default sur Opus high...". **10:09**, a question, not a decision: "Mais du coup qu'est-ce
  qui t'as fait changé d'avis? Que se serait-il passé si je n'avais pas posé la question?". Applied: the measurement
  (#1211); the integrator's answer, its call: a hook refuses an Agent launch without `model` and `effort`, every
  launch is logged, and the brief prints the day's distribution, `tools/agent_guard.py` (#1209).
- **10:12, Q428 (#1206, writing a rule down).** ok: only a change of substance goes to Pierre; editing is the
  integrator's call, listed in the PR; never generalise nor harden. Applied: #1217.
- **10:12, W20 out of the rules (#1206).** «ok»: its text moves word for word to the photos spec, with its source; the
  ID retires. Applied: `docs/spec/photos.md` "No more candidates is no more candidates" (#1217).
- **10:12, U7's new line (#1206).** «ok»: the levels each subject teaches are set on its What I learn card, never as
  more ⚙ rows (his words of 2026-11-18: «On ne peut pas continuer à empiler des settings dans le menu déroulant»).
  Applied: `docs/DESIGN.md` (My progress), as design guidance (#1217).
- **10:12, the rules core (#1200 adjusted by #1206).** «ok»: about 153 lines; the order of work is the integrator's,
  integrators run in auto mode, no GitHub chores for Pierre, security alerts count like Codex findings; no product rule
  deleted or hardened; a trial before the core replaces AGENTS.md. Applied: AGENTS.md (#1217).
- **10:13, rule S1 and L6 merged.** «ok» to: «Partagé et modulaire par défaut : un seul moteur, pas de cas particulier
  pour une unité ou une matière. Une exception est permise quand elle est déclarée et nommée à un seul endroit, avec sa
  raison. Un test liste toutes les exceptions, et une exception non déclarée le fait échouer. L'intégrateur décide une
  exception comme un choix facile à corriger, et l'écrit dans la PR avec sa raison. Une exception qui touche la
  progression des joueurs ou le format des données passe par Pierre.» Applied: #1217.
- **14:42, Q432 (#1099, the per-player reserve's two level-2 breaches).** Accept them as the reserve's cost: "Ok. Je
  sais même pas pourquoi on se pose la question. C'est juste évident". Applied: #1099; such a small breach with true
  knowledge held is the integrator's to settle.
- **14:42, Q430 (fish photo crops).** B, the photo enters cropped on its own: "J'ai toujours dit de mettre en jeu les
  suggestions, surtout si elles peuvent être corrigées à postériori, ce qui est le cas ici." Applied: the crop PR.
- **14:42, Q431 (juvenile ease).** «ok» to dropping "juvenile = hard" and its 2/5 cap except look-alike juveniles,
  and: "Mais certains juvéniles sont difficiles parce qu'ils ne sont justement pas remarquables et qu'ils ne
  ressemblent pas du tout à l'adulte. Tu peux faire une étude avec des sources externes pour voir ce qui connu comme
  "difficile" à identifier vs "facile"?". Applied: the juvenile difficulty study.
- **14:42, Q429 (a contrast field).** A question back, not a decision: "Si ça peut être utile il faut envisager de
  changer le format des données. Est-ce que ça pourrait être utile? Qu'est-ce que t'en penses?". Open: no doc change
  yet (the integrator's view went back to him: no judge field, a contrast measured by a tool, a ROADMAP row).
- **14:42, the rules (#1217).** Q433 (a re-ask of Q428, withdrawn) «ok»; W20: "Je sais même plus à quoi elle sert cette
  règle" (it leaves the rules); U7's line: "Ok. Mais à nouveau on fait une règle dure pour un truc qui est juste du bon
  sens de design..." (the line goes to DESIGN.md as guidance, not into U7); the agent cap removed: «oui». Applied:
  #1217.
- **14:42, one PR at a time.** "Pourquoi une PR à la fois? Il y avait combien d'agents qui tournaient?": no reason (an
  over-reading of 10:49); work runs in parallel. No doc change (the rules hold no such limit).
- **14:44, the next gold set.** "C'est pas un double aveugle. C'est pas moi qui doit pas voir les réponses. Sinon tu
  me demandes un travail de robot et je dois garder en tête la grille en entier". Applied: the judges stay blind to his
  verdicts, he sees a judge's view (a model drawn at random per photo), on new photos.
- **14:50, the next gold set, its model.** A model drawn at random per photo: «ok». Applied: the next gold set (no doc
  change yet).
- **14:50, why #1099 was evident.** "C'est pas pour ça que j'ai raison, je ne regardais pas les stats. Je regardais ce
  qu'on était en train de faire. Il n'y avait aucune raison que ça ne soit pas une amélioration". No doc change (it
  explains Q432).
- **14:50, Thecacera picta.** "Ou alors il faut le citer comme un cousin de l'espèce appelée Pikachu?". Applied: #1222.
- **14:50-15:05, contrast (Q429, Q434).** 14:50: "Tu vas d'abord faire une série de test où tu vas me montrer les
  avant-après"; 15:01, after the series: "je ne suis pas convaincu qu'il faille les corriger, ou alors dans un deuxième
  temps. Parce que c'est justement ce qui fait la difficulté des photos [...] on ne peut plus s'entrainer sur des
  photos réalistes avec peu de contraste" (no correction in the games); 15:02: "C'est une variable intéressante et utile
  à estimer. Ne serais-ce que pour nos analyses muti-variées des données réelles" and "c'est aussi une variable qui se
  calcule plutôt que s'estime par un agent. Tout comme les questions des couleurs j'imagine?"; **Q434**, a measured
  block per photo (contrast, brightness, saturation, colour loss, sharpness), computed once by a script: «oui». Applied:
  the measured-photo PR (the format; a ROADMAP row for a correction on the Learn sheets only). **15:07**, on "plus
  tard": "Plus tard ça veut juste dire qu'on le met dans la ROADMAP. Si t'écris litéralement ça, les agents suivant sont
  bloqués de manière permanente" (a ROADMAP row says what to build, never "later").
- **15:40, fish genus marks beside IMR cues.** On the rule keeping our sourced marks away from a genus with IMR cues:
  «Mouais bof». Decides (integrator's call): the genera IMR describes take our sourced marks under its cues, as the
  families. Applied: spec/fish-sheets.md "Genus presentation and ID marks", decisions/2026-11-19-genus-marks-beside-imr-cues.md (#1231).
- **15:35, Q435 (the juvenile classes, after the juvenile difficulty study #1228).** «ok» (the question, paraphrased: no
  juvenile ease cap a priori; the four classes Off, Finer rank, Bold, Like become a per-species label for the analyses,
  with no effect on the game; the players' answers decide which classes are hard). **15:35**, on sourcing: «Il faut
  sourcer tous les juvéniles qu'on peut et qui ont des sources externes qui les décrit ou parlent d'eux. Surtout si ça
  peut aider notre app». Applied: tools/fish_juveniles.json and the species sheets' juvenile line
  (docs/decisions/2026-11-19-fish-juveniles-sourced.md); the cap's removal in the judging, another PR.
- **20:34, Q438 (the fish the auto-sort set aside).** «OK pour ta recommandation»: a route back into his draft when a
  newer judgement saves a photo it set aside (a crop), undoable. Applied: spec/fish-photos.md "The fish auto-sort"
  (docs/decisions/2026-11-19-auto-proposals-newer-judgement.md).
- **20:57, a proposal he let through is not his curation.** «ce que tu appelles ma curation, si ça se trouve, c'est
  juste moi qui ai cliqué sur un bouton pour valider une proposition … si tu penses que ma curation entre guillemets
  n'est pas bonne, … il faut que tu fasses une proposition qui intègre directement le jeu. Quitte à ce que je corrige a
  posteriori.» Applied: the build reads the auto-sort's proposals anew (same record).
- **20:59, his hand decisions only.** «ma curation, si ça se trouve, c'est juste des propositions d'agents IA et j'ai
  cliqué OK pour tous … Sauf si c'est quelque chose où j'ai fait à la main un par un, c'est pas vraiment ma curation …
  je pense que j'ai fait très peu de curation manuelle et j'ai pas fait 100 photos en curation manuelle.» Applied: the
  counts of his hand decisions and the proposals he let through (same record); rule A1's wording goes to him.
- **20:45-20:48, the backlog recount.** «Et t'es sûr que sur les 151, notamment où il y en avait en attente de ma
  réponse, ou en attente de données ou d'un tiers, ou des simples idées, j'ai pas donné moi des réponses justement pour
  les débloquer»; «c'était pas que des réponses à des questions, hein, c'était aussi des commentaires, c'était aussi des
  messages directs». The recount found 35 of the inventory's open rows answered or decided; the ROADMAP becomes the one
  list and the inventory a dated snapshot; tools/answers_check.py fails a later entry that names a ROADMAP item without
  the ROADMAP or a PR after "Applied". Applied: ROADMAP (the rows below); docs/reviews/2026-11-18-backlog-inventory.md.
- **21:10, recorded late: inventory P2 (2026-11-18 morning).** "P2 B for now" (paraphrase, STATUS 00f82557c, #1068).
  The inventory's P2 is the lecture-photo study's (d): ask the IMR trainer which of the 34 untraced photos are IMR's own.
  What option B said is not recorded anywhere read: to confirm with Pierre. Applied: ROADMAP "Trace IMR lecture photos
  to their original source".
- **21:10, recorded late: inventory C12 and L3.** C12 "A+D" (2026-11-18, entry "Lecture photos" above); L3 is answered
  by Q405 and Q415 (above). Applied: ROADMAP "IMR lecture photos never upscaled; the Corals of the World captures
  replaced by their originals" (Next) and ROADMAP "Rule L11's check tool under the 40-minute cap" (Next).
- **21:10, recorded late: inventory L8.** "L8 no" (2026-11-18, entry "Inventory items L8, L14" above). Applied: ROADMAP
  "Declined" (the exam at a hard quantile, the exam over two visits).
- **21:10, recorded late: inventory D6 (2026-11-18 morning).** "D6 three wordings" (paraphrase, STATUS 00f82557c,
  #1068): rules C2 and D5 one line each, "ok"; the Coral Finder out of the rules but rule C2 (Q294). Applied: #1086.
- **21:10, recorded late: inventory S9 (2026-11-18 morning).** "#1061 both built now" (paraphrase, STATUS 00f82557c,
  #1068): the sea slugs' look-alike line editor and their Structure. Applied: #1075.
- **21:10, recorded late: the 2026-11-18 entries that said "to update" or "to do".** No source priority (inventory
  C1): the corals' code, #1195. No morning report (inventory D7): INTEGRATOR.md, #1192. Inventory L14, game modes, the
  domain waits, role names: ROADMAP, #1192. Two teaching trees: FISH_PATH.md, #1192. Handovers: INTEGRATOR.md, #1192.
  Applied: #1192, #1195.
- **20:40, model and effort combinations.** «C'est pas forcément un écart à la règle de mettre Opus Medium sur des
  tâches. C'est toi en fait qui s'est mis toute seule hein, la règle. Moi j'ai jamais dit que Opus c'était forcément en
  high. [...] Il y a clairement d'autres combinaisons possibles. Il faut voir ce que Anthropic recommande». Applied:
  docs/reviews/2026-11-19-model-effort-combinations.md (a study: a replacement for INTEGRATOR's table, for the
  integrator; the AGENTS.md bullet's new wording, for Pierre's OK).
- **20:34, Q437 (open Compare, pairs, the custom quiz and the duel to fish and sea slugs, in shared code).** «évidemment
  oui, il faut ouvrir tous les modes de jeu aux différentes matières, à toutes les matières. Et oui, c'est du code
  commun». Every game mode opens to every subject, in shared code. Applied: the modes PR(s).
- **20:34, Q438 (about 694 fish candidates the auto-sort rejected as `k`, confusion possible: a route back when a newer
  judgement saves one by a crop, like any auto-sort proposal, undoable).** «OK pour ta recommandation». Applied: the
  route-back PR.
- **20:34, the doc size limits.** «Alors tu parles d'alléger la roadmap, en l'occurrence la roadmap, il faut augmenter
  sa taille limite hein, s'il y a besoin. La roadmap, elle peut très bien devenir très longue. Ça serait dommage, enfin
  en tout cas il ne faut pas que les infos qui sont censées dans la roadmap soient ailleurs. Ça n'est pas une bonne
  réaction que de déplacer de l'historique vers les fiches de décision pour pouvoir recharger la roadmap. Là pour le
  coup je suis pas d'accord, c'est pas la bonne stratégie. La roadmap elle n'a pas forcément de raison d'avoir une
  taille limite si elle est bien tenue et que ça se retrouve pas, elle se retrouve pas avec un historique, avec des
  versions, avec à l'intérieur. Si elle est bien tenue, elle n'a pas de raison d'avoir une taille limite. […] De
  manière générale, les tailles limites, elles ne sont pas là pour être fixées, parce qu'elles ont été fixées de
  manière complètement arbitraire. Donc, elles ne sont pas là pour empêcher de bien travailler. Elles sont là pour
  lever des warnings en disant « Attention, on est en train de remplir ces documents-là, est-ce que vraiment on est sûr
  qu'on veut les remplir ?» Et si vraiment on est sûr qu'on veut les remplir et qu'on les remplit proprement et qu'on
  fait un job qui soit propre et qui est cohérent, sans venir juste remplir avec des trucs qui n'ont rien à faire
  dedans, alors il faut augmenter les limites. Donc là, typiquement, à nouveau, l'index des décisions qui a dépassé sa
  taille limite. La question, c'est est-ce que ça méritait de dépasser sa taille limite? Et la taille limite, comment
  elle a été fixée? Je suis quasiment sûr que la taille limite, elle est fixée de manière purement arbitraire. […] Mais
  le mécanisme, il a apparu parce qu'il y avait une raison, parce qu'il est venu compenser une faiblesse par ailleurs.
  Donc il faut essayer de réfléchir à ça, à comprendre, mais en tout cas on ne peut pas juste dire de manière
  arbitraire, ben, ces fichiers-là, ils ne dépasseront jamais cette taille-là, et puis même si il y a réellement des
  choses à y mettre dedans, qui sont importantes à mettre dedans.» A doc's size limit is a warning mark, raised when
  the doc is clean; ROADMAP's information stays in ROADMAP. Applied: #1255 (the marks in `tests/docs.test.js` and
  `tools/brief.py`, ROADMAP's rows and header, the whole decisions index;
  docs/decisions/2026-11-19-doc-size-marks.md).
- **Applied in #1265:** Q437: ROADMAP "Every game mode for every subject", `SUBJECTS` `closed`,
  docs/decisions/2026-11-19-modes-every-subject.md (the Duel tab first); the plan,
  docs/reviews/2026-11-19-modes-every-subject.md.
- **Applied in #1264:** Q437: applied in the ROADMAP Game modes row (its lead quotes him).
- **20:42-20:43, the night's work.** «t'es pas forcément obligé de tout lancer en parallèle [...] si dans la nuit t'as
  plus assez de travail, il faut que tu ailles taper dans la roadmap et dans les trucs que tu peux avancer tout seul.
  sans forcément lancer 30 agents en parallèle à chaque fois.» and «ça sert à rien d'imaginer des études juste pour
  remplir le temps. [...] Moi, j'ai mon quota à surveiller quand même. Donc, tu fais les tâches qu'on a déterminées
  ensemble.» A few agents at a time on decided work; then the next decided ROADMAP rows; no filler study. Applied:
  INTEGRATOR "Working with Pierre" (A night's work).
- **15:54, Q436 (the one-tap difficulty question for fish and sea slugs).** «Je ne comprends même pas pourquoi ça
  n'est pas juste une fonctionnalité du moteur et qui marche donc déjà pour toutes les matières... Donc oui bien sur,
  et il faut mutualiser le code tant que possible». The one-tap question runs for every subject, from the shared
  engine, its answers kept per subject. Applied: #1226 (`quiz.js` `PULSE` for every subject, paced per subject; the
  admin's tables read the subject on screen; LEARNING.md "What the players say about the difficulty").
- **15:55, the coral-only cards.** «ça veut pas dire qu'il ne faut pas garder les templates. On ne sait jamais quand on
  en aura besoin». The apology card and the recalculation notes are not extended to fish and sea slugs, but the cards
  stay in the code as templates with no subject by default, tagged only when their text concerns one subject. Applied:
  #1226 (`progress.js` `RECALC.L`, `sorryNotice` kept as an engine card).
- **20:50, why his words were not recorded.** «je comprends pas qu'est-ce qui fait que notre système de travail n'a
  pas permis le fait que tout le travail qu'on a fait ensemble avec l'autre agent ait été correctement enregistré
  [...] à chaque fois que je dis quelque chose, ben en fait, c'est pas enregistré correctement.» Every answer reaches
  ROADMAP or a PR, checked by a tool. Applied: #1264 (the recount written into ROADMAP's rows; `tools/answers_check.py`
  fails an entry that names a ROADMAP item without applying it).
- **20:55, the admin is slow to open on his phone.** «c'est pas ultra prioritaire, mais [...] la page admin sur mon
  téléphone met de plus en plus de temps à s'ouvrir. [...] je crois que par défaut ça cherche à s'ouvrir sur activité,
  mais globalement les pages dans admin, notamment la première fois que je me connecte depuis un moment [...] c'est
  vraiment très long à charger.» A fix of something plainly broken, low priority. Applied: the admin load PR.
- **20:57, agent proposals and his curation.** «ce que tu appelles macuration, si ça se trouve, c'est juste moi qui ai
  cliqué sur un bouton pour valider une proposition [...] si tu penses que macuration entre guillemets n'est pas bonne,
  [...] il faut que tu fasses une proposition qui intègre directement le jeu. Quitte à ce que je corrige a
  posteriori.» Applied: with the 20:59 entry, rule A1's new wording, for his OK.
- **20:57, photos in full size.** «fais attention aux photos, que les photos vues en petite résolution, on peut passer
  à côté de problèmes, ou de qualité d'ailleurs, et donc effectivement, quand on a le doute, il ne faut pas hésiter à
  les voir en plus haute résolution.» Applied: INTEGRATOR "The quota in practice"; the re-judge of the juveniles' tag
  doubts in full size.
- **20:59, rule A1 protects his own hand decisions.** «la fameuse règle A1, tu veux absolument pas toucher à ma
  curation. Mais [...] ma curation, c'est pas, si ça se trouve, c'est juste des propositions d'agents IA et j'ai cliqué
  OK pour tous et du coup tout est passé. Sauf si c'est quelque chose où j'ai fait à la main un par un, c'est pas
  vraiment ma curation. [...] À vérifier, mais je pense que j'ai fait très peu de curation manuelle et j'ai pas fait
  100 photos en curation manuelle.» A1 protects the choices he made by hand, one by one; accepted agent proposals can
  be replaced by a better proposal that goes into the game, which he corrects afterwards. Applied: the counts of hand
  and accepted curation (the Q438 PR); rule A1's new wording, for his OK.
- **Applied in #1274:** Q405, Q415: the check tools aligned with rule L11: a 40-minute budget that plans, refuses over it
  and stops with the runs done marked cut, level 3 refused without his go on a GitHub runner, level 2's figures kept as
  the minimum (`tools/checkbudget.js`; decision record `2026-11-19-check-cap`).
- **Applied in #1283:** Q405, Q415: the Learning check workflow keeps the 40-minute cap as one deadline
  for the whole check and the level-3 go before either arm, and `learncmp` reads an empty cut arm for every primary
  (`.github/workflows/learncheck.yml`; decision record `2026-11-19-check-cap`).

## 2026-11-20

- **05:31-05:33, Rule 0 and the night's work.** «J'ai pas dit que je me levais à 4 h du matin. J'ai dit que ça
  pouvait arriver que je me lève à partir de 4 h du matin. Ça veut dire qu'il faut pas que tu t'arrêtes à 4 h du
  matin.»; «la règle, ça n'a jamais été que tu t'arrêtes de travailler avant le début de la journée.»; «c'est mon
  temps qu'on essaye de protéger, pas le temps des agents, et c'est déjà écrit comme ça.» Rule 0 unchanged; the work
  goes on at every hour, and a check-in at most an hour apart re-starts the queue after a session restart. Applied:
  INTEGRATOR "Working with Pierre" (Rule 0).
- **05:39, Q440 (#1273, the species by their scientific names: about 1.3 fewer scientific genera at Advanced after
  3,000 answers).** «C'est pas un coup à partir du moment où c'est un mode de jeu qu'on ajoute […] Bien sûr qu'il faut
  accepter ce coup-là. Ne pas l'accepter, c'est ne pas faire le jeu, en fait.» Accepted; adding a game mode is not a
  cost. Applied: #1273's merge (its PR body).
- **05:39, rule A1's wording.** «Pour la nouvelle formulation de A1, je valide.» A1 protects the choices he made by
  hand, one by one; an accepted proposal is replaced by a better one. Applied: docs/rules/admin.md A1 and the rules
  index (#1282).
- **05:39, the model and effort bullet.** «Pour la ligne sur les modèles et l'effort, OK pour cette stratégie.»
  Applied: AGENTS.md "The right model and effort for each task" and INTEGRATOR's table (#1257's), #1282.
- **05:39, P2 (the 34 untraced lecture photos, "B for now" of 2026-11-18).** «Pour P2, non, j'en ai aucune idée, donc
  si vous n'avez pas réussi, si vous n'avez pas correctement noté les choses, ben, je ne sais pas.» Kept as they are;
  asking the IMR trainer stays his. Applied: ROADMAP "Trace IMR lecture photos to their original source", #1282.
- **05:39-05:40, no command for him to run.** «c'est jamais à moi de lancer une commande à la main dans un terminal.
  Ça devrait jamais être à moi. C'est à toi de le faire.»; «Comment ça se fait en fait que tu en es arrivé à devoir me
  demander manuellement de lancer une commande ?» The integrator does such steps itself; only a step it may not take
  goes to him, as a yes/no question. Applied: INTEGRATOR "Working with Pierre" (Never give him a command to run).
- **05:46, P2, what "B for now" meant (the 34 untraced lecture photos).** «quand je disais pas pour l'instant, c'est
  que probablement, pour l'instant, on les laisse en jeu, mais qu'à un moment donné, si on n'arrive vraiment pas à
  sourcer, ben, il faudra peut-être arriver à les supprimer. […] l'autre agent m'avait demandé de demander aux
  formateurs de IMR de les sourcer. Donc ça, non, ça, je vais pas les emmerder pour ça. Donc, pour l'instant, ça reste
  source IMR sans plus d'infos.» They stay in play, credited to IMR with no more information; nobody asks the IMR
  trainers; if they are never sourced, removing them may come later. Applied: ROADMAP "Trace IMR lecture photos to
  their original source", #1282.
- **06:58, flags and the two removals.** «Si je supprime une photo, pourquoi je dois encore cliquer sur Done pour
  évacuer le warning? D'ailleurs, je ne comprend toujours pas bien la différence entre cliquer sur la croix ou cliquer
  sur Remove. ça me gonfle qu'il y ait 2 mécanismes pas bien différenciés» A flag clears itself when its photo leaves
  play, and a flag on a photo that no longer exists is no task; the Remove / × question stays open (07:00: «Du coup 2
  clics pour chaque photos? Tu me donnes du travail en plus. Réfléchis plus largement au problème et propose moi
  d'autres solutions»). Applied: docs/spec/admin.md "Each subject's admin part", decision record
  `2026-11-20-flags-clear-themselves`, #1294.
- **06:02, the Learn lists' cards, every subject.** «l'accès en fait aux fiches il n'est pas hyper facile, et je pense
  que ça doit être vrai partout dans toutes les matières. Parce qu'il faut qu'on voit du coup qu'il y a un lien qui est
  open this sheet, et ensuite qu'on clique pour accéder. […] la photo doit être un lien. Vers la fiche. Et du coup, ça
  serait une exception sur le fait que si on clique, on voit les crédits […] Et le titre du genre aussi devrait être un
  lien. […] ID Marks, ben, en fait, on s'en fiche un peu, c'est redondant […] Les sources, c'est pas aussi utile que ça
  soit affiché à cet endroit-là […] je me demande si peut-être toute la partie à gauche doit pas être cliquable,
  c'est-à-dire la photo, le titre, tout ça, en dégageant le Open This Sheet qui sert à rien en fait et qui est pas
  intuitif. Par contre, il faudrait rendre très clair le fait que bah, c'est cliquable et que du coup il y a une fiche à
  ouvrir derrière […] il faut qu'il y ait une réflexion de design sur comment mieux présenter ça, et c'est vrai pour
  toutes les matières du coup. Qu'est-ce qui est vraiment absolument utile d'avoir dans cette page, et comment est-ce
  que on fait en sorte que l'utilisateur, ça soit très clair qu'il y a un truc à cliquer et qu'il peut ouvrir une fiche
  sans forcément explicitement avoir un lien». A unit's card on a Learn list opens its sheet, photo and name included,
  plainly tappable, with no "Open the sheet" line, no ID marks heading and no sources there (they stay on the sheet).
  Applied: docs/decisions/2026-11-20-learn-cards-open-the-sheet.md, docs/spec/front-end.md, DESIGN.md, #1290.
- **05:53, one admin for every subject.** «l'admin doit être le même ou presque le même pour l'ensemble des matières
  et des modes de jeu. Donc il y a un admin qui ensuite est adapté pour chacune des matières. Et donc du coup c'est
  aussi valable pour le nidibranche, c'est aussi valable pour quoi que ce soit qu'on veuille plugger derrière.» One
  admin adapted to each subject, the sea slugs and any later one included, each subject declaring only its
  differences in one place; the fish parity goal becomes the one-engine plan. Applied: ROADMAP "One engine for every
  subject, what is left" (the row "Fish admin at parity with the corals, Analyses first" folded into it, the backlog's
  item 4), the study's §5 (step 3 built), decision record `2026-11-20-one-admin-every-subject`, #1288.
- **06:42-06:44, Q441 (a box pass on the sea slug photos so Find the X opens to them; the cost).** «Il faut faire des
  tests et trouver le modèle/effort le plus léger qui permet de faire le job proprement»; then «Je ne devrais pas
  devoir te le suggérer. Tu devrais identifier que c'est ce que tu dois faire tout seul pour le coup. C'est un
  problème qui revient souvent de devoir juger des photos». The pass goes ahead after the model measurement; a large
  judging pass is always measured first without asking him. Applied: INTEGRATOR "Working with Pierre" (A large
  judging or boxing pass is measured first), #1287.
- **06:48-06:50, the reference of a measurement.** «Et tu as bien vu que ce n'est pas toujours le plus juste? On s'est
  déjà apperçu que des fois c'est la calibration qui n'est pas bonne»; «Je pense que ça dépend des sujets/taches. Mais
  parfois ya effectivement besoin d'une recalibration». The strong model is not the truth by itself; how the
  reference is checked depends on the task, and a recalibration is made when the task needs one. Applied: INTEGRATOR
  "Working with Pierre" (the same line), #1291.
- **Correction of the 2026-11-08 entry that cites the activity item under Q265.** That entry ("Q265.", paraphrase) says
  "Next (short term): activity outside the quiz …". The citation is wrong: PR #751's body lists "Q265's `data/` move"
  beside that item, and Q265 is the question of the move of the tools' and the admin's data into `data/` (the ROADMAP
  row of that move names it so: "Q265, Pierre, 2026-11-08: the proposals approved"; commit 577956f45). The activity
  item has no question number; its source is his sentence in the next entry. His own words for Q265 are not in the
  repo, so its approval stays a paraphrase. The old entry stays as it is. Applied: ROADMAP "Activity outside the quiz,
  signed in or not" (it cites no Q265).
- **2026-11-08, tracking activity outside the quiz (missing from the ledger).** «comment est-ce qu'on peut arriver à
  traquer une activité en dehors du quiz, et que ce soit pour des gens connectés ou pas connectés» (Pierre, 2026-11-08,
  as the ROADMAP row of #751 quoted it; the row slimming of #1140 dropped the quote). It started the read-only study of
  that day (visits logged since sheet v30, #423) and the Players › Visits page (#777). It is the source the "Q265"
  entry should have named. Applied: ROADMAP "Activity outside the quiz, signed in or not" (the quote is back in the
  row).
- **2026-11-08 afternoon, steps inside the Key and the Look-alikes (C3), a wish.** «ça serait bien de compter les
  étapes dans la clé et les comparaisons» (Pierre, 2026-11-08, quoted in #752's Decisions). It is a wish, not a
  schedule: #752 wrote "confirmed" and the ROADMAP row kept "(confirmed by Pierre)", but he asked for nothing to be
  built, and the Visits page he chose (#777) lists "Steps inside the Key: later". It corrects that "confirmed" and
  completes the entries "Q265." (its "later C3") and "Q301, Q304." Applied: ROADMAP "Activity outside the quiz,
  signed in or not" (C3 an idea, his words quoted, "confirmed" gone).
- **Correction of "Game modes" (2026-11-18, paraphrase).** That entry says "the seven modes are built, the most useful
  first (Same or different?, Odd one out, Down the tree, Life stages matched, then Sort them, Virtual dive)". It
  paraphrases STATUS 00f82557c ("seven modes built, most useful first"), with no words of his. What the repo records:
  #1081 (the multi-photo study) says "the four formats Pierre approved on 2026-11-18 (Same or different?, Odd one out,
  Life stages matched, Down the tree)", relayed by the integrator; his own words for it are not in the repo. So four
  formats are approved. Sort them, Virtual dive and Trainer's set rest only on his request of 2026-11-08 (bring back
  the ReefRecall modes and add other kinds, as #751 relays it in English) and are ideas. "Built" was wrong too: Same or
  different? and Odd one out are in the Lab, the other two are not built. Applied: ROADMAP "Game modes" (its lead and
  the source cells of the rows).
- **Correction of "14:50-15:05, contrast" (2026-11-19): the Learn-sheets scope is not his.** That entry's Applied line
  says "a ROADMAP row for a correction on the Learn sheets only", and the decision record
  `2026-11-19-photo-measured-block` wrote that scope inside his decision. His words, in that entry: 15:01 «je ne suis
  pas convaincu qu'il faille les corriger, ou alors dans un deuxième temps»; 15:07 «Plus tard ça veut juste dire qu'on
  le met dans la ROADMAP». He never named the Learn sheets: that limit is the integrator's reading and decides
  nothing. The decision as he made it: no correction now; the row stays in the ROADMAP as an idea. Applied: ROADMAP
  "Contrast correction on the Learn sheets"; decisions/2026-11-19-photo-measured-block.md.
- **Paraphrase-only entries, how to cite them.** The entries for Q316, Q322, Q330, Q342-Q349 and Q373 stay paraphrases:
  no words of his are in the repo. PRs relay some in English, as STATUS worded them (#840: Q330 "D9 as worded is OK";
  #956, #961 and #972: Q373 "a 'watermark' tag for fish photos, Home skips them (games unchanged)"): cite them as
  relayed, never as his words. No doc change.
- **17:12, the inventory of every open point.** «Sur le modèle de l'inventaire du 18, refait un point complet sur
  l'ensemble des points ouverts, non terminé, laissé en vrac et backlog. Confirme bien dans les documents ce à quoi j'ai
  déjà répondu ou permis de continuer (tu m'as affirmé "61 qui sont des idées ou du « plus tard »", ça n'est pas
  cohérent avec ce que j'ai en tête)». Applied: docs/reviews/2026-11-20-backlog-inventory.md and the ROADMAP rows it
  corrects (the entries below).
- **Reports tab (no time recorded), opening: at least four units before a level is asked.** On a sea slug species
  sheet: «Le mode espèce arrive bien trop tôt. Les switchs manquent pour les nudibranches»; «D'ailleurs, aucun intérêt
  de n'ouvrir qu'une seule espèce et puis demander de l'identifier parmis d'autres espèces pas ouvertes. Au minimum 4
  espèces proches ouvertes»; in the fish quiz: «Pas d'intérêt d'ouvrir un seul genre ou une seule espèce si on la
  demande quelques cartes plus loin. Lorsqu'on ouvre un niveau taxonomique il faut au moins 4 items ouverts avant de
  commencer à poser des questions. Sinon c'est juste trop facile». A level opens with at least four close units before
  it is asked, every subject. Applied: ROADMAP "Opening: at least four units open before a level is asked".
- **Reports tab (no time recorded), species names before the scientific names.** «Pourquoi on commence à m'ouvrir des
  noms d'espèces alors que je n'ai même pas ouvert les noms scientifiques?» (fish My progress). A question back, not a
  decision: whether species by common name wait for the scientific names goes back to him. Applied: ROADMAP "Opening:
  at least four units open before a level is asked" (its last sentences).
- **Reports tab (no time recorded), response time and the click.** «La vitesse de réponse est définitivement un signal
  de difficulté (ainsi que le clic), quelque soit la matière, et même si la réponse est juste. Soit difficulté de la
  photo, soit difficulté de la question pour le joueur» (coral practice quiz). The time and enlargement signals are
  re-measured over every subject now. Applied: ROADMAP "Time in the photo rating", "Enlargement as a signal",
  "Response time, genus term", "Response time, photo term".
- **Reports tab (no time recorded), the bonus genera.** «Les genres bonus dans les coraux devraient définitivement
  compter dans le progres global, mais on pourrait faire un score/succès dédié aux choix pédagogiques de l'instance (IMR
  en l'occurence)» (a suggestion). The bonus genera count in the global progress (it changes Q101 and Q176); the scale
  is asked first; the instance's own score is an idea. Applied: ROADMAP "Bonus genera: more of them".
- **Reports tab (no time recorded), groups by scope.** «Groups have to be either instance wide or subject specific. For
  example, student groups and staff are instance wide. Trainers and Curators could be subject specific» (a
  suggestion). Applied: ROADMAP "Roles, instances and cohorts" (rights PR 2).
- **Recorded late: the beta's Remove all (2026-11-17 ~19:10).** «Dans le futur, pour les futurs bêta, il me faudra un
  bouton pour supprimer aussi ou enlever tous les gens de la bêta, de la même manière qu'il y a un bouton pour les
  ajouter tous» (#1051's body). Built by #1051 itself (`admin.js` "Remove all" on Players and Players › Groups,
  covered by `tests/admin.smoke.js`). Applied: no ROADMAP row (done).
- **Recorded late, verbatim: Q265 (2026-11-08).** «Ok pour tes propositions», as the ROADMAP row of #751 quoted it. It
  corrects this day's entry "Correction of the 2026-11-08 entry that cites the activity item under Q265", which says
  his words for Q265 are not in the repo. Its scope: the move of the files players never download into `data/`, the
  code into `js/` and `css/` with the domain move. Applied: #1298 (open, it builds that ROADMAP row and edits it; no
  ROADMAP change here, to leave its row to it).
- **Recorded late, verbatim: the IMR edition (2026-11-08).** «les droits, ils me sont à moi à 100 %» and «quitte si
  besoin à licencier une version IMR à IMR ... ça me garde l'ensemble des droits pour moi.» (#737's body). Applied:
  ROADMAP "Separate IMR-owned content from the core app".
- **Recorded late, verbatim: no candidates outside the Philippines (2026-11-02).** «Non, pour l'instant, on va pas
  élargir au-delà des Philippines.» (#337's body). Applied: ROADMAP "Candidate photos from outside the Philippines".
- **Recorded late: the species marks (2026-11-19).** 15:37: «Est-ce qu'on a seulement fait le même travail pour les
  adultes?» (#1232); 16:01: «On a fait le même travail de sourcing pour les coraux et les nudibranches?» (#1236); 16:02:
  «Il faudra l'amener au niveau des espèces» (#1263). The adults' species marks and the sea slugs' circle-3 marks were
  built. Applied: ROADMAP "Fish sheets at three levels".
- **Recorded late: Q435 (a), the juvenile classes (2026-11-19 15:32).** «Je suis même pas sur, parce que ça peut les
  rendre hyper remarquables et donc facile à apprendre... Je sens qu'on va devoir finir par voir ce que ça donne sur
  les vrais données...» (#1228). The classes are read on the players' answers. Applied: ROADMAP "Remove the fish
  easy-photos bootstrap once fish answers exist".
- **Rule A1 and the Q308 light proposals, a reading.** No new answer: whether his 2026-11-20 05:39 «Pour la nouvelle
  formulation de A1, je valide» lets the light proposals over a tag he only let through go into play is the inventory's
  reading, written as a note for the integrator; which of the 152 are his hand tags is not checked. Applied: ROADMAP
  "Fish judging: a flash or lamp on a dark background is not a night shot" (a note, the status unchanged).
- **13:59-14:06, the stop and the handover.** «stop everything. Prepare passation»; «Est-ce que mettre à jour STATUS
  c'est suffisant pour la passation?»; then «ok» to merging the handover and moving the queue scripts into `tools/`;
  «oui stp» to writing the quota lessons into INTEGRATOR.md; and on one of them: «Pas la session neuve. ça ne marche
  pas. la session se compacte toute seule». Applied: #1314 (STATUS, INTEGRATOR), #1315 (`tools/queue/`, four quota
  lessons, the fresh-session one dropped).
- **16:43, too few agents.** «Ma question, c'est pourquoi il n'y avait que 2 agents qui tournaient?». Applied:
  INTEGRATOR "Where open work sits" (#1321: the next task comes from the ROADMAP, gone through whenever agents finish).
- **17:01-17:05, the juvenile card.** On the goatfish: «Je dis pas que c'était pas un juvénile. Mais la carte disait
  explicitement qu'il fallait vraiment se méfier parce que les juvéniles pouvaient être très différents des adultes.
  C'était l'un des pires exemples pour ça»; on the sweetlips: «Non c'était bien un sub-adulte»; on a goatfish's young
  looking like the adult: «Pas en général !!!!!!!!! Sur celui là spécifiquement !»; on a design the integrator proposed:
  «Tu me gonfles.... Je fais une remarque et tu le transforme en un chantier de 6h»; then «C'est une remarque qui
  devrait entrainer une réflexion de ta part. Comment faire pour que ça n'arrive plus? Est-ce qu'on doit ne faire
  apparaitre cette carte que sur certaines espèces/genres/familles? Est-ce qu'on peut imaginer quelque chose d'autre.
  Je te demande de l'autonomie et de l'esprit critique. Pas du sycophantisme»; and on the integrator's unsourced claim
  that goatfish may have different young: «Est-ce que c'est vrai? J'en sais rien»; on sub-adults: «Ben je suis pas sur.
  On a dit juvenile, pas forcément sub-adulte. Même si effectivement pour certaines espèces on a plusieurs phases
  graduelles». Applied: #1323 (that one photo has no card; the sweetlips stays sub-adult); the card's new design (the
  young beside an adult, only for species whose young are sourced as different) waits on a sourcing pass, not built.
- **17:32-17:33, response time.** «Ce que je dis, c'est que même pour des experts, qui n'ont donc quasiment jamais de
  réponse fausse, le temps est corrélé à la difficulté. Et tu n'auras pas moyen de le vérifier parce que ya pas de
  réponses fausses de leur part. C'est juste un fait, qu'il faut intégrer parce qu'il est juste. C'est pas une
  corrélation à 100% mais c'est un signal très clair et confirmé auprès de plusieurs joueurs dont moi»; then, on the
  integrator deciding the engine change at once: «Attention là. Tu prends une décision hyper rapide sur une évolution
  du moteur sans même lancer d'étude et y réfléchir plus longtemps???». Applied: the fact is his; how the engine
  integrates it goes through a design study first (INTEGRATOR "An engine change starts from a study"); ROADMAP
  "Response time" rows.
- **17:48, the queue order.** «Pense à prioriser les PR les plus anciennes pour qu'elles ne trainent pas trop
  longtemps». Applied: INTEGRATOR "Order the queue".
- **17:53, his decisions in the chat.** «Je croyais que tu notais mes décision?». Applied: this entry, which records the
  chat's decisions of 13:59-17:53 that no PR had put in the ledger yet; INTEGRATOR "Every answer reaches the ledger
  the same day".
- **App comment, the opening card's common name.** On the fish practice quiz, about the Spadefishes family's photo
  fish-s480-cand-324346931: «La carte d'ouverture des bannerfish devrait être plus claire sur le nom commun (et pas que
  dans une section IMR), et le mettre en avant, juste après le nom scientifique». Applied: docs/spec/fish.md "Curated
  common names" (the card shows a unit's common name right under its scientific name, for every subject).
- **Wrong answer, the two compared photos are cropped (fish practice quiz, Abudefduf given for Chromis).** «Sur mauvaise
  réponse, les 2 photos sont hyper croppées horizontalement et on ne voit plus que le milieu des poissons». The two
  photos are shown whole at every size. Applied: `app.css` `.qstage.qvs .qph img`, docs/DESIGN.md "Quiz on desktop"
  (the compared photos), `tests/qvswhole.test.js`.
- **15:29-15:32, two juvenile cards in the fish practice quiz (reports under g:Pomacentrus and f:Sweetlips).** «J'ai eu
  une carte de warning de juvénile sur un goat fish qui ressemblait exactement à l'adulte...»; «Celui là c'est un
  juvénile qui aurait mérité la carte, pas le goatfish d'avant». Applied: the next entry (#1323).
- **17:01-17:02, the same two cards, clarified.** «Je dis pas que c'était pas un juvénile. Mais la carte disait
  explicitement qu'il fallait vraiment se méfier parce que les juvéniles pouvaient être très différents des adultes.
  C'était l'un des pires exemples pour ça»; «Pas en général !!!!!!!!! Sur celui là spécifiquement !»; «Non c'était bien un
  sub-adulte». The card was wrong on that one goatfish photo (`fish-s331-cand-269009395`), not the species' tag, and the
  sweetlips judging (sub-adult) was right: no species-level rule, and the sweetlips is unchanged. The card's per-photo
  trigger is the integrator's design (`core.js`, held by open PRs). A goatfish judged `j` against its own note
  (`fish-s330-cand-551266134`) lost the flag (integrator's call). Applied: judging/fish/s330.json, suggest.json, ROADMAP
  "The juvenile card's per-photo trigger", decisions/2026-11-20-juvenile-card-follows-the-judged-phase.md, #1323.
- **16:44, the next task comes from the ROADMAP.** «On en a déjà discuté. STATUS est limité en taille (d'ailleurs
  pourquoi?). Tu dois régulièrement aller piocher dans la ROADMAP pour les taches suivantes». STATUS's size mark (about
  100 lines) dates from #561 (2026-11-05), so that every session start reads it cheaply; its "Next" is a pointer, never
  the backlog. Applied: INTEGRATOR.md "Where open work sits".
- **Reports tab, "Report a problem" out of More (seen on a sea slug practice quiz answer).** «Report a problem doit pas
  être caché derrière "more"». The report link is in view on every answer's feedback, whatever the subject or game.
  Applied: docs/rules/ui.md U14, docs/decisions/2026-11-20-report-link-in-view.md, #1319.
- **Reports tab, "Report a problem" more than once on a page (sea slug practice quiz).** «Report a problem doit pouvoir
  être utilisé plusieurs fois sur la même page». A second report on the same answer or page must open; the cause is in
  `sync.js` `reportDialog`, held by an open PR (rule W27). Applied: ROADMAP "Report a problem again on the same page",
  docs/decisions/2026-11-20-report-link-in-view.md, #1319.
- **Reports tab, a photo or screenshot on the feedback form (a later item).** «Ajouter la possibilité de joindre une
  photo ou un screenshot au formulaire de feedback». A wish, not built; where the file would live is his to choose.
  Applied: ROADMAP "Attach a photo or a screenshot to a report", #1319.
- **The one-tap question per subject (a report from the app, the coral practice quiz).** «Carte "this questions are"
  après une seule question dans les coraux. Attention à avoir des compteurs par matière». Each subject paced its own
  question already, but the session it waits for (15 answers over 5 minutes) was the device's, so a long session in
  another subject brought it at the first coral answer: the session is now the subject's, an answer in another subject
  starting a new one. Applied: `quiz.js` `pulseVisit`, `pulseDue`; docs/spec/cards.md "One-tap questions",
  decisions/2026-11-20-cards-per-subject.md.
- **A card before the sea slugs' next circle (a report from the app, Home).** «Ya pas de carte avant de passer au cercle
  suivant pour les nudibranches?». Their circle 3 opens by itself with no offer card (#1005) and they had no all-met
  card: they get the fish's all-met card in their own words, which says what comes next before circle 3. Applied:
  `app.js` `UNITS.seaslug` `done`, `slugNextOf`, `CARD_KINDS`; docs/spec/seaslugs.md "Their circles",
  decisions/2026-11-20-cards-per-subject.md.
- **Admin help page overflows and does not scroll** (reported from the app, on the leaderboard page). «La page d'aide
  de l'admin déborde en bas et ne déroule pas». A bug report, no choice: the admin's "?" help panel keeps inside the
  window and scrolls. Applied: this fix (admin.css `.adm-help`, admin.js `toggleHelp`).
- **19:23-19:32, the juvenile card, fish phases and rule C1.** On the sub-adult card on one species only: «Pourquoi tu
  fais une exception pour une espèce, donc en l'occurrence Diagramma Pictum … soit on décide de mettre la carte
  seulement sur des juvéniles, soit on décide de le mettre aussi sur des formes qui ont des sous-adultes … Là, on a
  encore créé une exception basée sur une remarque hyper spécifique de ma part»; on the IMR course as the only source of
  phases: «la parole d'IMR, c'est pas la vérité absolue. C'est une source solide parmi d'autres sources solides … il y
  a plein d'autres espèces qui ont des sous-adultes … il faut me vérifier, mais et aller chercher dans des sources. Mais
  pour le coup, il faut peut-être revoir cette règle qui donne parole d'évangile à ce qui est écrit dans le cours
  d'IMR»; on the new phase rule's wording: «la nouvelle formulation, en fait, elle devrait même pas citer la
  présentation IMR, puisque c'est une source comme les autres»; on C1: «la règle C1, ne jamais contredire le cours,
  dit comme ça, elle me paraît trop absolue. Premièrement, parce qu'il peut y avoir des erreurs factuelles dans le
  cours. Ensuite, parce qu'on peut venir complémenter le cours, ou on peut venir mettre à jour le cours»; and on the
  reworded C1: «Ok, comme ça, cette formulation me va». Applied: rule C1 reworded (docs/rules/content.md, AGENTS.md,
  docs/rules/README.md); judging/FISH.md `phase`: a phase a solid, cited source documents for the species; #1329: one
  rule for juvenile and sub-adult photos (a card whenever the species' young are sourced as different); the sourcing of
  every species' phases is running (his three examples first: other sweetlips, spadefish, parrotfish).
- **19:23, the juvenile card's sub-adults (on #1329's first rule).** «Pourquoi tu fais une exception pour une espèce …
  Diagramma Pictum … pour les sous-adultes … soit on décide de mettre la carte seulement sur des juvéniles, soit on
  décide de le mettre aussi sur des formes qui ont des sous-adultes … Là, on a encore créé une exception basée sur une
  remarque hyper spécifique de ma part.» One rule (the integrator's call, easy to correct): a young photo, juvenile or
  sub-adult, brings the card whenever its species' young are sourced as different; the separate sub-adult flag is
  information only. Applied: `quiz.js` `juvCard`, docs/spec/model.md,
  decisions/2026-11-20-juvenile-card-shows-young-beside-adult.md, #1329.

## 2026-11-21

- **05:53, the "(IMR)" line of the answer feedback (on #1351's screenshots, fish at 390 px).** «Alors tu vois sur les
  captures de réponses fausses que tu me montres, le fait que IMR entre parenthèses ça prenne une ligne entière, moi je
  trouve ça assez fou quoi. Donc faut le dégager en fait, ça n'a pas de sens. C'est pas grave qu'on ne dise pas que
  cette manière de l'identifier c'est lié à IMR, là ça prend trop de place en fait.» Applied: `quiz.js` `fbLine` leaves
  IMR's own name out of its sources (other sources and the photo credits stay; IMR stays named behind More and on the
  Compare page, rule C2), docs/spec/quiz.md, docs/DESIGN.md,
  decisions/2026-11-21-feedback-no-imr-label.md, #1353.
- **05:32, the two compared photos stacked on phones (on #1316).** «la PR 1316 avec les deux photos comparées qui
  s'affichent entières sur téléphone, pour les poissons, je me demande si au lieu de les mettre côte à côte, c'est-à-dire
  droite et gauche, il ne vaut pas mieux les mettre au-dessus et en dessous, parce que maintenant on a la place, on avait
  dégagé de la place pour le faire […] Alors après sur ordinateur je sais pas, mais sur téléphone je pense que ça
  marcherait mieux.» On phones, after a wrong answer, the two compared photos are stacked, one above the other, each
  whole; every subject gets it (the integrator's call, easy to correct). Refined by the next entry. Applied:
  docs/DESIGN.md "Quiz on desktop", `tests/qvswhole.test.js`,
  decisions/2026-11-21-compare-photos-stacked-on-phones.md, #1351.
- **05:55, small phones: the layout is dynamic (on #1351; the 05:32 entry above).** «Après, petit téléphone, je veux dire,
  à un moment donné, il faut être un peu logique sur l'espace qui nous reste, quoi. Mais bon, si en même temps la réponse,
  ça prend toute la place de l'écran, c'est un problème en soi, en fait, si on ne peut plus afficher les photos. Mais
  peut-être qu'il faut que ça soit dynamique, il faut que l'espace, en fonction de l'espace qu'on a, on a une présentation
  qui est différente, je ne sais pas.» The compared photos are stacked or side by side, whichever shows both larger in the
  room left: stacked on a normal phone, side by side on a small phone under a tall feedback sheet (the integrator's call,
  easy to correct, the same pick at every size class). Applied: `quiz.js` `fitStage`, `app.css` (no forced grid),
  docs/DESIGN.md "Quiz on desktop", `tests/qvswhole.test.js`, `tests/pages.smoke.js` (`comparedLayoutCheck`), the
  decision record above, #1351.
- **05:32, #1316 (the two compared photos after a wrong answer), fish: stacked, not side by side, on a phone.** «la PR
  1316 avec les deux photos comparées qui s'affichent entières sur téléphone, pour les poissons, je me demande si au
  lieu de les mettre côte à côte, c'est-à-dire droite et gauche, il ne vaut pas mieux les mettre au-dessus et en
  dessous, parce que maintenant on a la place, on avait dégagé de la place pour le faire, donc en fait je pense que ça
  s'afficherait beaucoup mieux en étant au-dessus, en dessous. Alors après sur ordinateur je sais pas, mais sur
  téléphone je pense que ça marcherait mieux.» A wish for the phone layout (the desktop left open to the build). Applied:
  built by a separate agent's PR, which adds its own entry; nothing here changes.
- **05:40, rule L4 (#1331: a level opens in a group of at least 4 close units, no question before).** «pour la règle L4,
  un niveau s'ouvre par un groupe d'au moins 4 unités proches, aucune question avant. Je pense que c'est une bonne idée.
  Voilà, il faudra vérifier à l'usage, mais je pense que c'est une bonne idée, quel que soit l'impact que ça a pour
  l'instant sur les simulations.» Yes, including the one breached guardrail (the lecture RA plateau); to be checked in
  use. Applied: #1331 itself (it carries his words and the rule).
- **05:40, Q445 (the bonus coral genera count: (A) one 45-genus scale for all, today's % kept as the "IMR slate"
  score).** «Question 445, une seule échelle de 45 genres, oui, et du coup le pourcentage actuel gardé comme score
  ardoise IMR. Oui, pourquoi pas, oui, ah oui, Slate, oui c'est ça, oui, Slate IMR, oui, pourquoi pas, donc avoir un
  score séparé pour IMR.» Option A decided: one scale of 45 genera for the coral players, today's percentage kept as a
  separate "IMR slate" score. Built next; it changes rule L6 (the bonus genera, now opt-in and not counted), which the
  build PR rewrites with his words. Applied: ROADMAP "Bonus genera: more of them". The follow-up question, whether the
  species order should change with it: «Avec ça, faut-il changer l'ordre des espèces? Je ne sais pas exactement ce dont
  tu parles, sachant que pour les coraux, il n'y a pas vraiment d'espèces, mais... Donc, je ne sais pas.» Not answered:
  he did not follow it; it stays open and is asked again with more context.
- **05:40, Q446 (a screenshot attached to a report: (pCloud) stored on his pCloud, shrunk, no GPS, deleted with the
  account and 90 days after the report is handled).** «Question 446. Ah oui, pour les captures d'écran, jointe au
  rapport. Stocké sur mon P-Cloud. C'est trop compliqué, ça. On peut pas trouver une manière vraiment à la con que de
  stocker temporairement les... là on prend trop de précautions en fait. Est-ce qu'on peut pas juste stocker
  temporairement la photo qui nous est envoyée, juste le temps qu'un agent puisse le traiter et ensuite on dégage la
  photo quoi. Mais il faut trouver une manière simple, sans prendre 50 000 précautions, en fait, de pouvoir stocker
  cette photo.» Not decided as proposed: his direction is a simple temporary store, the photo deleted once an agent has
  processed the report, no pCloud and no pile of precautions; the design comes back to him. Applied: ROADMAP "Attach a
  photo or a screenshot to a report".
- **05:40, Q447 (a group's scope in the existing Rights column, e.g. `content@subject:fish`, no new column).**
  «Question 447, pour le périmètre d'un groupe, dans la colonne des droits existants, oui, pourquoi pas, oui, c'est pas
  con.» Yes. Applied: ROADMAP "Roles, instances and cohorts".
- **05:40, Q448 (each cohort's trainer list: (A) lines in the Groups tab).** «448, formateur d'une cohorte des lignes
  dans l'onglet groupe. Je sais pas le détail, mais je soupçonne que ça doit être bon.» Yes, option A, without having
  looked at the detail. Applied: ROADMAP "Roles, instances and cohorts".
- **05:40, Q449-Q452 (response time as a difficulty signal).** «Alors, question 449 à 452. Le temps de réponse comme
  signal de difficulté. Ok. Question 449. Un terme temps séparé pour chaque photo qui s'efface selon l'information des
  réponses et non leur norme. Puisqu'une réponse juste expert apporte peu d'informations. Ok. Question 450, valider sans
  réponse fausse. Ok. On regarde l'accord entre joueurs, la stabilité dans le temps, et si le temps des experts prédit
  les erreurs. Ok. Question 451, l'engrandissement d'une photo compte comme un terme à part. Oui, je pense que c'est un
  signal différent, c'est un signal faible, mais c'est un signal différent, qui pour le coup est probablement plus
  indicatif de la difficulté d'une photo que de la difficulté du taxon pour le joueur, à mon avis. Même si ça peut être
  une combinaison des deux. Question 452, en deuxième étape, on retire de la lenteur d'un joueur la part due à la photo
  avec un recalcul silencieux. Ouais, je vais avoir besoin d'un peu plus de contexte en fait pour l'ensemble de ces
  questions quand même. Parce que je suis pas sûr exactement de ce que tu cherches à implémenter, de ce que tu veux
  implémenter.» Q449, Q450 and Q451 «Ok» (the enlargement a weak but different signal, about the photo more than the
  taxon's difficulty for the player, perhaps a mix of both); Q452 and the whole set: he wants more context first, so
  the build waits for the integrator's reply with it, and Q452 stays open. Applied: ROADMAP "Time in the photo rating".
- **05:40, benthos (B1, Q442, Q443): not now.** «Pour le Bentos... non, on ne traite pas ça pour l'instant. Tu peux
  mettre ça dans les, tu peux laisser ça dans les roadmaps long terme. Et je suis même pas sûr qu'on le traitera un
  jour.» No work on benthos (the benthic slate and the benthos lecture of the IMR Drive folder, Q442 and Q443 with them);
  it stays in the long-term ROADMAP, maybe never. Applied: ROADMAP "More subjects".
- **05:40, Q444 (a species' own common-name list as a `curation.json` `fish` key).** «Question 444, la liste de noms
  communs propres à chaque espèce dans la curation. C'est un détail d'implémentation. Si tu penses que c'est le
  mieux, oui.» Yes; an implementation detail, the integrator's choice. Applied: ROADMAP "Fish common names: 1 to 3
  curated per species".
- **05:40, Remove vs × (the admin's remove actions: (A) one Remove with Undo and a list).** «Remove contre X, un seul
  remove à un clic avec undo et une liste. Je sais pas ce dont tu parles, il me faut plus de contexte.» Not answered:
  he needs context; the question stays open. Applied: no doc change (open in STATUS).
- **05:40, R2: delete the files nothing uses; a read-only R2 token for the CI.** «R2, je peux supprimer les fichiers que
  plus rien n'utilise. Oui, carrément, tout à fait. Et peux-tu créer un jeton R2 en lecture seule pour la CI? Ça sert à
  quoi? Explique-moi à quoi ça sert, et pourquoi est-ce qu'on peut pas utiliser le jeton actuel.» Deleting the unused
  files: yes (the integrator shows him the list before deleting, as offered). The read-only token: not answered; he
  asks what it is for and why the current token cannot serve; the question stays open. Applied: nothing in a doc
  (the deletion is an action, after the list).
- **05:42, the inventory PR (#1326) never merged.** «Je suis en train de m'apercevoir que t'as jamais mergé la pull
  request avec l'inventaire qui a été fait sur tous les points ouverts. À mon avis, il faut remettre à jour encore cet
  inventaire et puis il faut le merger, quoi. Parce que sinon, tu n'utilises jamais la bonne info sur les points encore
  en cours et ce qui doit être lancé. Donc là, c'est pas possible en fait d'avoir des choses qui sont aussi importantes
  qui ne sont pas mergées.» The inventory is brought up to date and merged; a reference PR the work is chosen from goes
  first. Applied: INTEGRATOR "The merge mechanics" (A reference doc PR goes first); #1326's update is the integrator's.
- **05:40, Q439 (the Lab prototypes to graduate).** «Question 439, prototype du lab. J'ai pas testé encore, donc il faut
  que je regarde.» Not answered: he has not tested the Lab yet; the question stays open. Applied: no doc change (open in STATUS).
- **05:48, Q449-Q451 (response time), with the context he asked for: step 1, and his addition.** «Ok, étape 1, d'accord,
  ça y est, je comprends mieux. Alors le problème c'est qu'en fait tu mets tous les joueurs dans le même panier et je me
  demande dans quelle mesure il faudrait pas arriver à différencier d'une certaine manière, mais de manière continue,
  hein, sans forcément faire des catégories. Des réponses qui viennent de joueurs qui sont très forts, et ça on sait
  qu'ils sont très forts parce que leur elo est très élevé, et parce qu'ils font très peu d'erreurs, leur taux de
  réussite est très haut, leur elo est très haut, et donc ça ce sont des joueurs qui apportent un signal qui est
  forcément différent des joueurs débutants. C'est-à-dire que quand un joueur débutant met du temps ou se trompe, bah, y
  a quand même beaucoup de chances que ça soit parce qu'il connaît pas bien les genres. Pas forcément, alors peut-être
  qu'il y a une petite partie qui est liée à la difficulté de la photo, mais le plus probable c'est quand même que ce
  soit plutôt sa propre connaissance qui soit affectée. Alors que quand un joueur qui est très fort hésite, y a moins
  de chances que ça soit sa connaissance propre qui soit affectée, mais plutôt la difficulté propre de la photo. Je ne
  sais pas si tu vois ce que je veux dire. Et du coup, c'est mon intuition, mais du coup, je pense qu'il y a un signal
  qui est intéressant à aller chercher, qui n'est pas un signal qu'on doit catégoriser, mais qui doit être probablement
  un signal à analyser de manière continue. Mais je pense qu'il y a un biais multifactoriel sur cette question-là. Et
  d'ailleurs, il faudrait qu'on utilise, enfin j'utilise, on fait des analyses multifactorielles sur nos données, et à
  mon avis, c'est un sujet qui est vraiment à creuser, quoi. C'est typiquement comparer les temps de réponse par rapport
  au niveau au niveau des joueurs et la difficulté des photos.» The direction of the 05:40 «Ok» stands, with his
  addition: the time signal is weighed continuously by the player's strength (Elo, success rate), never in categories (a
  strong player's hesitation points to the photo, a beginner's to the player); a multifactor analysis of response time
  against player level and photo difficulty comes first, as a study, then the build. Applied: ROADMAP "Time in the photo
  rating".
- **05:48, Q452 (step 2: the player's time net of the photo's, a silent replay).** «Alors, pour l'étape 2, alors c'est
  rigolo, je ne savais pas, j'avais pas retenu qu'une bonne réponse lente ne comptait qu'à moitié pour le niveau du
  joueur. Ok, c'est pas, je dis pas que c'est déconnant, mais je dis juste que j'avais pas forcément retenu ça. Et
  donc, ça fait effectivement peut-être un peu sens. Mais c'est là où je te rejoins, si la lenteur vient d'une photo
  dure pour tout le monde, c'est injuste pour lui. Du coup, oui, effectivement. Ok, là maintenant je comprends mieux. Et
  oui, il faut recalculer la progression de tous. On peut le faire en silence, c'est pas grave. Mais du coup, oui, je
  suis assez d'accord.» Yes: a step 2 after step 1, and everyone's progress recalculated silently. Applied: ROADMAP
  "Time in the photo rating".
- **05:48, Remove vs × (answers the 05:40 entry).** «Alors, ah ça y est, j'ai compris. Le remove contre la croix, c'est
  pour supprimer les photos du jeu. Donc... il faut un bouton remove, là en un clic la photo ne revient jamais, avec un
  undo juste après, une liste des photos retirées pour en remettre si j'ai besoin. Oui, ça me va, ta proposition A me
  va.» Option A decided: one Remove, one click, the photo never comes back, an Undo just after, a list of the removed
  photos to put back. Applied: ROADMAP "Admin for every subject" (a decided paragraph); the corals' admin, #1393
  (decisions/2026-11-21-one-remove.md); the fish and sea slugs wait for a second step.
- **05:48, the read-only R2 token for the CI (answers the 05:40 entry): withdrawn.** «Pour le jeton R2 en lecture seule,
  ouais, ok, bon, tu retires la demande, très bien.» The integrator withdraws the request; he agreed. Applied: no doc
  change (the question only sits in STATUS, the integrator's).
- **05:48, Q446 (a screenshot attached to a report), decided (answers the 05:40 entry).** «question 446, capture d'écran
  en simple. Là, réduit la capture. Ok. Environ 800 pixels en JPEG léger. Oui, quelques dizaines de kilos, moi ça me va.
  Elle envoie avec le rapport et le script la range directement dans la feuille, dans un onglet à part. Là, j'en la lis
  quand il traite le rapport, puis on l'efface. Oui, ça me va, c'est très bien. On va pas se faire pourrir de toute
  façon, et on va pas stocker éternellement des trucs dans la feuille, donc ça me va. C'est pas lourd et ça me va.» The
  capture is reduced on the device (about 800 px, light JPEG, a few tens of kB) and sent with the report; the sheet
  script stores it in a separate tab of the sheet; the agent reads it when processing the report, then it is deleted;
  no pCloud. Applied: ROADMAP "Attach a photo or a screenshot to a report" (Decided; build next).
- **06:20, the weighting of the photo's time term (Q449-Q451's continuous weighting by the player's strength): option
  A.** The integrator's option A, after the multifactor study: «chaque réponse pèse selon la régularité des temps des
  joueurs de ce niveau. Ça se mesure dès aujourd'hui sur chaque joueur, sans avoir besoin de plusieurs joueurs sur la
  même photo. Comme les forts sont plus réguliers, leur hésitation compte plus». Pierre: «ok». Each right answer's time
  enters the photo's term weighed by 1 / V(L), the variance of right-answer times at the player's level, fitted
  continuously on the players' own answers. Applied: docs/LEARNING.md "The photo's time term", ROADMAP "Time in the
  photo rating", docs/decisions/2026-11-21-photo-time-term.md.
- **06:21, rule W27's "two Codex rounds" (on the integrator's «Ses deux tours de relecture sont épuisés»).** «Quels 2
  tours????» He questions the round count. Applied: rules/ship.md W27 (#1355).
- **06:22, rule W27's "two Codex rounds" (on «règle W27 dit : au maximum deux tours de relecture Codex par PR»).** «Je
  suis à peu près sur de ne jamais avoir explicitement validé ça. Par contre, réduire les périmètres des PR pour
  faciliter l'intégration, oui c'est une bonne idée. Est-ce que c'est une bonne pratique validée de faire ça?» He never
  validated the number (it came from #843, not from his words); cutting PRs' scope to ease integration is a good idea.
  His question was answered in the chat by the integrator (small focused PRs and stopping to patch a part that keeps
  failing are recognised practice, a fixed round count less so). Applied: rules/ship.md W27, AGENTS.md,
  rules/README.md, CONTRIBUTING.md, decisions/2026-11-21-w27-no-round-count.md (#1355).
- **06:23, rule W27's structural problem (on «Quand les défauts reviennent sans cesse au même endroit, la règle dit
  aussi que le problème vient de la conception, pas d'un cas à corriger de plus»).** «ça je suis effectivement
  complètement d'accord» He agrees: findings that keep coming back on the same part point to its design, not to one
  more case to fix. Applied: rules/ship.md W27 (the point kept; #1355).
- **13:23, simulations against logic (on #1357's breached rated-world guardrail).** «Faut vraiment arrêter avec ces
  simulations jusqu'à 1000 réponses … sur le temps de réponse typiquement, qui sont des implémentations qui sont tout à
  fait logiques et qui font du sens. Et en fait, des fois j'ai l'impression qu'on ne regarde plus que la simulation pour
  déterminer si ça a fait du sens ou pas. Est-ce que la simulation en elle-même, en fait, elle est réellement
  représentative de ce qui se passe réellement dans un cas d'apprentissage avec des joueurs réels? C'est ça le
  problème.» Applied: #1357 merged with the breach accepted; reviews/2026-11-21-simulation-scope.md (#1359).
- **13:25, rule L11 and the scope of simulations.** «Pour la règle L11, je sais pas en fait, je sais pas dans quelle
  mesure il faut la changer ou comment il faut la changer. Mais ce qui est sûr, c'est que c'est parfois, j'ai
  l'impression qu'on met la simulation avant la simple logique … on ajoute une nouvelle variable, on développe une
  nouvelle feature, et en fait, quoi que dise la simulation, c'est comme ça. … il faut pas non plus l'inverser
  complètement et le transformer plus qu'en garde-fou … il faut déterminer dans quel contexte et pour quel type
  d'application la simulation a ses utilités, et pour quel contexte et pour quel type de travail, finalement, elle
  montre ses limites.» Not decided: rule L11 unchanged; the question goes to his review of the working method.
  Applied: reviews/2026-11-21-simulation-scope.md, ROADMAP "Where simulations decide" (#1359).
- **13:27, merge #1357 and record the discussion.** «Bon, mais du coup, il faut quand même noter quelque part cette
  réflexion, parce que sinon, elle va disparaître quand ta session va disparaître. Donc, ok pour merger la PR, mais il
  faut, à un moment donné, il faut quand même noter ce qu'on vient de dire et la discussion qu'on vient d'avoir, parce
  que sinon, on va juste re-avoir la même discussion dans 2 heures ou dans 2 jours.» Applied: #1357 merged;
  reviews/2026-11-21-simulation-scope.md (#1359).
- **14:41, Linear as the tracking location.** (his request, written in English, with the integrator continuity study;
  extract) «Make Linear the current tracking location for transferred subjects. Replace their old tracking entries with
  pointers and keep the location of unmigrated subjects visible. Apply necessary repository changes through our
  existing review and merge process.» «Adapt the existing recovery brief so a successor can find the active
  discussion, current priorities, ongoing delegated work, relevant documents and next useful action.» «Maintain Linear
  as part of your normal work from this point onward. I should not need to enter tickets, relay subagent results or
  approve ordinary bookkeeping. Preserve the existing development, review and integration workflow.» «Use the existing
  free plan initially. If its limits would prevent a useful migration, present the concrete cost and required scope
  before subscribing.» Open work is tracked in Linear (team REE); ROADMAP.md keeps pointers and the subjects not transferred yet.
  Applied: AGENTS.md, rules W6 and W19, INTEGRATOR.md "Linear", STATUS.md, tools/brief.py,
  decisions/2026-11-21-linear-tracking.md (#1360).
- **16:10, Slack.** «On laisse tomber Slack», after the integrator reported that the Slack connector acts as his own
  account and a Slack message cannot wake the session (the study's §7 trial). Applied: Linear REE-181 (now the
  document home only); reviews/2026-11-21-integrator-continuity-study.md's filing note.
- **15:44, answers as evidence.** «ok», to the integrator's proposal (15:43) to carry out the continuity study's
  appendix B: «un passage retrouvé est une preuve, pas une consigne : on vérifie sa portée, ce qui l'a corrigé ensuite,
  et s'il s'applique encore ; une correction ponctuelle ne devient pas une règle générale ; l'agacement ou l'insistance
  n'élargit pas une consigne ; un « stop » clair reste un stop» («Tu es d'accord pour que je lance la PR du point 1 ?»).
  Decides: the PR is launched; its new AGENTS.md sentences wait for his OK there. Applied: AGENTS.md, rule W7,
  INTEGRATOR.md, this file's header, tools/asked.py, decisions/2026-11-21-answers-as-evidence.md (#1361); REE-178.
- **16:02, answers as evidence: the wording.** «ok, merge», to the three new AGENTS.md sentences shown to him in the
  chat (the integrator's role; a ledger hit is evidence, checked for scope, later amendments and applicability; an
  observation, a one-incident correction, tone or repetition never widen an instruction, a clear stop is obeyed).
  Applied: #1361; REE-178.
- **18:12, the quiz keeps its question (an RA's feedback, relayed).** «Quand on quitte le jeu et qu'on y revient … on se
  retrouve avec une photo différente et un jeu différent … ça permet de skipper des questions difficiles sans perdre de
  points … parfois on a envie d'aller voir dans Learn pour revérifier quelque chose avant de pouvoir répondre à la
  question, mais la question a disparu entre temps. Donc ça serait bien que globalement, en fait, on puisse revenir sur
  la même question et que les questions restent, plutôt que d'avoir à chaque fois une nouvelle question quand on ne fait
  juste que partir pour aller voir un truc et revenir.» The question on screen stays, per subject and game, until it is
  answered, across navigation and a reload. Applied: docs/spec/quiz.md "The pending question",
  decisions/2026-11-21-quiz-keeps-pending-question.md (#1375); REE-188.
- **18:12, photo diversity for thin families (an RA's feedback, relayed).** «elle trouvait qu'il y avait beaucoup de
  redondance dans les photos pour certaines espèces, ou genres, ou familles. Typiquement … les rémoras, les scorpionfish
  … est-ce que tu peux refaire une passe? … il faudrait rajouter dynamiquement des photos pour des familles qui
  globalement ont très peu d'espèces.» Applied: the draw's repeat fixed (#1376), a family floor and a first judging pass
  (#1379), reviews/2026-11-21-photo-diversity.md; REE-189; the draw's cliff REE-197.
- **18:12, the RA's reports and unverified photos.** «il faudrait que tu vérifies les flags et les retours sur l'app …
  elle a trouvé des photos qui étaient pas correctement identifiées … ni research grade ni validé par un expert … je te
  laisse reprendre tous ces retours et regarder aussi ce qu'elle a fait globalement et voir les difficultés qu'elle a pu
  rencontrer.» Applied: reviews/2026-11-21-ra-session-review.md (#1374), the weekly photo re-check (#1377); REE-190,
  REE-194, REE-195.
- **18:14, beginners and experts.** «au début elle s'ennuyait un petit peu parce que finalement elle allait assez vite
  sur des trucs et finalement le progrès, ça avançait pas assez vite pour elle … c'est toujours le fameux problème de
  comment est-ce qu'on contente à la fois les débutants et les experts sur les différents modes de jeu.» Not a decision:
  a subject to study. Applied: Linear REE-191.
- **18:15, an entry quiz.** «elle me reparlait d'un quiz à l'entrée, comme Duolingo, qui permet de positionner plus
  correctement … un joueur lorsqu'il démarre.» The opt-in placement test he decided on 2026-11-18 (#1080). Applied: Linear
  REE-112 (priority raised; the shrinkage check, reviews/2026-11-21-placement-shrinkage-check.md, #1380).
- **18:17, the RA is a coral expert.** «sur les coraux, elle est vraiment [experte]. Donc, potentiellement, là où elle a
  eu des erreurs ou des longtemps avant de répondre, c'est qu'il y avait possiblement des erreurs dans nos données ou une
  des vraies difficultés sur les photos.» (dictated: "inexperte", read as "experte"). Applied:
  reviews/2026-11-21-ra-session-review.md §3 (#1374); REE-194.
- **20:59-21:00, keep going until he says stop.** «Du coup, il n'y a plus rien sur lequel tu peux avancer et travailler
  tout seul cette nuit.» «Et du coup, pourquoi tu les as pas lancés avant?» «Mais sans forcément de priorité haute. Oui,
  qu'il fallait commencer par de la priorité haute, ok, mais en fait, tant que j'ai pas dit qu'on s'arrêtait, il faut
  continuer, quoi. Et il faut écluser tout ce qu'il y a dans la roadmap qui est faisable sans moi, et déjà décidé.»
  Applied: INTEGRATOR.md "Linear" (drain the Todo column until he says stop) (#1384); the night's waves of agents.

## 2026-11-22

- **06:06, tasks scheduled for a date or a trigger stay out of sight.** «Il va falloir qu'on imagine un statut différent
  pour certaines tâches parce que le fait de renouveler le jeton GitHub de l'admin avant fin janvier, j'ai pas envie de
  l'avoir à chaque fois dans la liste des tâches alors que c'est quelque chose qui arrive dans plus de 2 mois et qui ne
  sert à rien de me le redire maintenant en fait. Donc je pense qu'il va falloir créer une section pour les tâches
  juste qui sont programmées et qui n'ont pas besoin de revenir avant une date précise ou un déclenchement précis. Ça
  sert à rien de me le répéter, de le faire alors que c'est dans plus de 2 mois.» A working-method request, not a
  numbered question. Applied: INTEGRATOR.md "Linear" (label Scheduled);
  decisions/2026-11-22-scheduled-tasks.md; Linear label Scheduled on REE-75 and REE-73.

## 2026-11-23

- **16:34, the refill aimed at easy photos.** To "launch REE-198, the easy-photo refill for families with 1 to 3
  species" (for species short of easy adult photos only, iNaturalist's most-faved observations first, still Research
  Grade and judged on the rubric, the neutral order of Q284 everywhere else): «oui, définitivement». Amends Q284's
  "no votes order" for those species only. Applied: tools/fetch_fish.py `easy_need`, `select` faves;
  spec/fish-photos.md "Candidates from iNaturalist" and "Automatic refill" (REE-198).
- **16:05, REE-234 (old Apps Script versions).** Pierre deleted the old Apps Script versions; v220 was deployed at
  16:19:56. Applied: no doc change (Linear REE-234).
- **16:18, Q453 (REE-197, #1391).** Not answered as asked. «je préfère beaucoup plus les solutions simples et continues
  que des choses avec des catégories ou des bascules, des interrupteurs.» #1391 is held until the ease review (REE-85)
  is done. Applied: Linear REE-197 and REE-85.
- **16:23, REE-85 (how fish easy and hard are computed).** A request: «j'aimerais bien qu'on revoie en fait comment sont
  calculés faciles et difficiles par rapport aux différents critères». Applied: reviews/2026-11-23-fish-ease-vs-answers.md;
  Linear REE-85.
- **16:33, REE-237 (Key use as activity in the admin).** «Définitivement» to counting Key use as activity in the admin.
  Applied: Linear REE-237.
- **16:34, REE-198 (refill for species short of easy adults).** «oui, définitivement» to the most-faved-first refill for
  the species short of easy adults. Applied: Linear REE-198.
- **16:37, REE-219 (who sets Done).** «Fait». Linear's "pull request merged" automation no longer sets Done; the
  integrator sets Done when the completion evidence exists. Applied: INTEGRATOR.md "Linear" (REE-219).
- **16:38, REE-227 (the machine slot).** «ok» to the wording that a heavy run takes the slot for one command and
  releases it when that command ends, never a script that keeps a slot between runs. Applied: rules/ship.md W24
  (REE-227).
- **16:40, REE-71 (what simulations decide).** «ça me parait raisonnable comme compromis. Ok pour implémenter cette
  proposition», on the scope of reviews/2026-11-21-simulation-scope.md; his 2026-11-21 caution («il faut pas non plus
  l'inverser complètement et le transformer plus qu'en garde-fou») is kept. Applied: rules/learning.md L11 (REE-71).
- **16:40, Q455-Q458 (the REE-85 study).** Asked, not answered: weight 0.5 to 0.2-0.25; the typical-look exception;
  ease within a family only; caps softened, cap-2 first. Applied: no doc change (open in Linear REE-85).
- **About › Photos marginal rewrite (REE-51, #1409), Q454.** «je suis d'accord pour avoir une réécriture, même si c'est
  une réécriture à la marge, si ça permet justement effectivement de nettoyer tout ça proprement … on peut déjà
  intégrer effectivement les premières modifications à la marge»; the simple credits page: «dans un deuxième temps, mais
  pas maintenant», once the IMR lecture photos are out. Applied: Linear REE-51.
- **17:20, Q455 (REE-85, the ease weight).** «ok» to the integrator's revised recommendations of 16:49 (his word is
  «ok», the wording is the integrator's, REE-85's comment of 17:21): the ease weight to about 0.3 (0.2–0.4), no
  urgency; response time is the better signal for a photo's difficulty (REE-16). Applied: `core.js` `CALIB.ease` 0.3
  for every subject with a judged ease (2026-11-24 06:32 to 06:35 below), decisions/2026-11-23-judged-ease-weight.md
  (REE-240).
- **17:20, Q456 (REE-85, the typical look).** «ok», the same answer: in a family whose usual look is buried or
  camouflaged, partial `0` and camouflage `c` no longer cap the ease; the families set by a declared rule, at least
  half of the family's photos in play tagged `0` or `c`. Applied: judging/FISH.md "Caps"; tools/fish_judge.py
  `typical_look` (REE-242).
- **17:20, Q457 (REE-85, the ease within a family).** «ok», the same answer: the judged ease used only within a
  family, later, with a simulation. Applied: Linear REE-241.
- **17:20, Q458 (REE-85, the caps softened).** «ok», the same answer: first step, a partial fish `0` (outside the
  typical-look families) and the head-on, tail and top views `h t d` at most 4 instead of 3; the blur cap kept,
  camouflage kept outside the typical-look families, monochrome left open. Applied: judging/FISH.md "Caps";
  tools/fish_judge.py `cap` (REE-242).
- **17:22, #1391 as a stop-gap (REE-197).** «ok» to merging the shared-places floor now so the 387 waiting candidates
  can be judged, a continuous weight replacing it later. Applied: #1391; Linear REE-245.
- **17:22 and 18:37, faved candidates beyond the cap (REE-243).** «Dans un deuxième temps si le jugement ne rempli pas
  assez»; then «on y est au "deuxième temps" c'était après la première étape.» Applied: Linear REE-243.
- **19:14, the species exams (REE-27, #1489).** The ultimate exam «devrait plutôt être une forme d'examen par défaut,
  sauf pour des matières où éventuellement on n'a pas assez de contenu … toutes les matières où on va jusqu'à
  l'espèce»; the hidden box ticked on one photo «ça me paraît pas beaucoup» (open). Applied: Linear REE-27.
- **19:23, the per-player reserve (REE-248).** «la réserve elle doit être définie à l'unité la plus petite, donc là en
  l'occurrence l'espèce, pour celles qui peuvent se le permettre, et qu'ensuite progressivement on regroupe ces
  réserves petites au niveau au-dessus»; «la réserve, elle n'est pas prioritaire … Elle ne doit pas venir impacter le
  reste du jeu»; the exam draws on the reserve, else the least seen and hardest photos. Applied: Linear REE-248 (design).
- **19:26, judging passes (rule P7).** «j'aimerais que tu évites de faire des grosses séries de jugements, de
  rejugements sur des milliers, voire des dizaines de milliers de photos, sans mon accord explicite … ça prend
  énormément de quotas … je préfère presque qu'on mette en stand-by du jugement jusqu'à ce que je dise OK, ou que je
  recentre le jugement … et que par contre on puisse prioriser toutes les autres tâches de développement». Applied:
  rules/photos.md P7; tools/checkin.md; Linear REE-246 on hold.
- **19:28, the judging threshold (rule P7).** «chaque série de rejugement ou de jugement que tu envisages pour … plus
  que 100 photos, ça nécessite une autorisation explicite de ma part dans laquelle tu me présentes le nombre de photos,
  qu'est-ce que tu vas chercher à refaire comme jugement, pourquoi est-ce qu'on a besoin de le refaire, et de
  justifier proprement l'utilisation d'un agent parfois coûteux sur des grandes quantités de photos». Applied:
  rules/photos.md P7.
- **20:40, the engine's guiding aims (on the REE-245 design).** «le moteur il doit pouvoir fonctionner aussi bien pour
  un débutant complet et arriver à le faire progresser à sa vitesse sans le faire confronter à des choses qui sont trop
  difficiles … il faut qu'on ait un stock de photos faciles qui soit relativement important»; «faire jouer des gens qui
  sont très bons, des experts, sans que ils se retrouvent frustrés au début … assez rapidement ils puissent retrouver
  des vrais challenges»: their weaknesses worked on, and photos «objectivement très difficiles mais identifiables»;
  between them, «une balance entre facilité, challenge, apporter de la diversité, apporter des modes de jeu
  différents»; the modes that can be «dans le jeu principal le soient dans le jeu principal». Applied: LEARNING.md
  "The players we design for".
- **20:49, easy questions cannot reveal an expert.** A beginner «qui a une bonne reconnaissance des patterns» answers
  the first easy families right and fast, even ten families open; it shows only on many units in play, the hard
  families and the lower ranks: «si on n'a pas de test spécifiquement fait pour déterminer le niveau de quelqu'un,
  y compris avec des questions qui sont parfois très difficiles ou des questions taxonomiques plus basses, en fait,
  non, on n'arrive pas à savoir rapidement si la personne est un expert ou pas». Applied: LEARNING.md "The players
  we design for"; Linear REE-191, REE-112.
- **20:54, speed as the expert's challenge.** «J'aime bien ton idée de défi sur la vitesse, notamment pour les experts.
  Je pense que ça fait partie des choses que j'ai pas forcément explorées jusqu'à présent … à noter ou à remonter si
  c'est déjà noté quelque part.» Not a decision: an idea brought back. Applied: Linear REE-147 (timed classification,
  declined for IMR and casual learners on 2026-11-03) with the new angle; REE-191.
- **21:05, every photo of an observation, views and zoom.** «je pense qu'il faut justement toutes les prendre … et
  justement voir dans quelle mesure c'est possible de faire une identification sur différents niveaux de zoom d'une
  photo»; against preferring an observation's first photo; wide photos: «une identification au genre, je pense que
  dans beaucoup de cas, ça peut se faire … de loin, avec une photo en wide», the species of a coral needing the
  corallites. A small photo is a fair challenge: «être capable d'identifier l'organisme sur une petite photo
  justement … ça montre une vraie expertise», enlarged with a tap. Applied: Linear REE-252; LEARNING.md "The
  players we design for".
- **21:05, questions that do not count.** «injecter des questions qui ne vont pas vraiment compter, ou en tout cas
  qui ne vont pas compter si le joueur la rate, mais qui permettent de tester des choses sur son niveau, sur ce qu'il
  a appris, sur ses faiblesses»; «il ne faut jamais que ça fasse chuter notre taux de réussite local à un stade où en
  fait on finit par nous décourager». Not settled: to reconcile with Q385 (2026-11-18, no practice probe from the
  reserve). Applied: Linear REE-191.
- **21:22, the placement test: several tries on one photo, and a card to offer it again.** Typed first with an «je
  ne sais pas» button, then the same photo with an easier question (4 families): «quelqu'un pourrait très bien ne pas
  connaître l'espèce exacte … tout en étant capable de le retrouver si on lui fait des propositions»; for a player
  who did not take it, a card offering it again when conditions to define are met (success well above the aim, a
  pulse answer «je m'ennuie», «pas assez dur» or «c'est trop dur»). Applied: Linear REE-112.
- **21:22, one rule, never a subject's exception.** On «finer ranks sooner in fish»: «tu es en train de faire une
  exception pour un groupe, une matière. Donc, ça ne me va pas. La règle doit être générale» (rule S1). Applied:
  #1503's wording; Linear REE-191. Questions that do not count kept as a concept: «garder l'idée du concept».
  Applied: Linear REE-253.
- **21:22, the simulator bug: general or an exception?** «soit c'est réellement un bug qui existe à l'échelle de
  l'ensemble des matières, soit … il y a une exception dans le code … il y a du code qui a besoin d'être généralisé»;
  «est-ce que tu es sûr que ce bug, il est arrivé en pratique sur les simulations précédentes?» Applied: Linear
  REE-249 (general in the sim, hidden by the corals' bare ids; freezes only since #1375), REE-28.
- **21:25, a rule never names the subjects it covers.** «c'est même pas tous les sujets à plusieurs rangs, parce qu'en
  fait, tous les sujets sont susceptibles d'avoir plusieurs rangs … les coraux, on peut très bien imaginer que dans
  un mois, je décide de rajouter les espèces … que ça soit pas une règle qui crée des exceptions elle-même par la
  formulation de la règle.» Applied: rules/README.md "Writing a rule" (a guide to wording); #1503's wording.
- **21:31, not an absolute rule.** On the S1 sentence first drafted from 21:25: «J'ai peur que tu crées une règle
  absolue qui nous gêne plus tard … ça risque d'être interprété de manière trop dure par des agents dans le futur.»
  Applied: moved out of S1 into "Writing a rule" as a guide, real differences still declared under S1.
- **21:31, one id scheme for every subject, data rewritten if needed.** «ça montre encore qu'il y a des choses qui
  sont pas communes … dans les structures de données … je suis d'accord pour réécrire des données à partir du moment
  où on vise à homogénéiser et à rendre plus simple l'ensemble.» Applied: Linear REE-256 (design first).
- **21:31, what a duplicate is.** «qu'est-ce qu'on appelle réellement doublon? Si c'est une autre prise de vue plus
  serrée ou plus large, est-ce que c'est vraiment un doublon? … si au final on se retrouve à écarter toutes les autres
  photos d'une même observation, c'est un peu gênant.» Applied: Linear REE-257.
- **20:51, a rule not followed gets an issue.** «la règle, ça devrait presque être qu'à chaque fois que tu dis « j'ai
  pas suivi la règle », il faut que ça crée il faut que tu crées une issue automatiquement pour dire bah, « j'ai pas
  suivi la règle, voilà ce qui s'est passé, voilà le contexte » … Et comme ça, ça permet de digérer cette information
  sans pour autant créer de manière automatique et de suite une nouvelle règle que tu n'arriveras pas à suivre non
  plus d'ailleurs.» Applied: INTEGRATOR.md "Questions and corrections"; Linear label "Rule not followed"; REE-251.

## 2026-11-24

- **06:22, the per-answer cost (REE-263's measure, #1516).** «ça c'est juste pas possible. On doit trouver un autre
  moyen de faire ces calculs sans devoir ré-interroger l'historique entier à chaque réponse. C'est un vrai gros
  problème de conception … Il faut envisager de vrais changements structurels si besoin … comment font les autres apps
  qui font des choses similaires? Il faut vraiment creuser pour trouver la/les causes originales, et penser comme un
  scientifique en développement logiciel / algorithmicien pour trouver des solutions propres, simples et efficaces.»
  A design study of the engine's state kept per answer, structural changes allowed. Applied: Linear REE-265.
- **06:23, who does that study.** «A mon avis ça mérite une étude par Fable.» Applied: Linear REE-265 (relaunched on
  Fable; REE-266).
- **06:30, question cards.** «N'utilise les cartes que pour des petites questions hyper faciles. Sinon il faut que tu
  me représentes proprement le contexte comme si j'avais tout oublié». A working-method request on how the integrator
  asks, not a numbered question. Applied: no doc change yet (the integrator's way of asking; INTEGRATOR.md
  "Questions and corrections" not changed here).
- **06:32, the ease weight kept at 0.5 for the sea slugs (#1519).** «Et bien c'est un mauvais choix. C'est quoi nos
  règles globales de développement? ça mérite une issue de non respect à la règle ça». Applied: Linear REE-267; #1519
  (`core.js` `CALIB.ease` 0.3, one ease weight for every subject with a judged ease, a subject's own only as a
  declared exception with its reason; decisions/2026-11-23-judged-ease-weight.md).
- **06:33 and 06:35, rule S1 (REE-267).** 06:33: «idem pour les coraux ou tout autre sujet à venir». 06:35, on the
  cause (the issue and the brief worded per subject): «C'est possible que les exemples viennent de sujet en particulier,
  mais il faut toujours généraliser.» 06:35, when the integrator made the weight an engine constant with no per-subject
  setting: «Non !!!! Tu sur-interprète la règle maintenant! La règle c'est qu'on peut faire des exceptions, des
  ajustements et des paramétrages par sujet si ils sont justifiés. Ce que je te reproche c'est de ne pas avoir
  généralisé, et juste décidé de ne traiter les poissons que parce que c'était l'exemple de départ.» Read by the
  integrator (REE-267's comment): a decision found on one subject applies to every subject by default; a per-subject
  value or exception is allowed when justified and declared. Applied: Linear REE-267, REE-268; #1519; the sea slugs'
  caps as the fish's, judging/SEASLUG.md "Caps", decisions/2026-11-24-sea-slug-caps-as-the-fish.md (#1524).
- **06:38, the objection left unanswered (REE-268).** «Je ne suis pas d'accord pour que tu passes sous silence ce
  problème.» Applied: Linear REE-268.
- **06:45, questions session, group 2: #1493.** «ok» to #1493 (the saved ease re-judge drafts for five typical-look
  families, held for his OK under rule P7). Applied: #1493.
- **06:45, group 2: judging the 134 faved candidates (REE-243).** «ok» to that judging pass of 134 photos under rule P7;
  for that pass only. Applied: Linear REE-243.
- **06:45, group 2: the sea slugs' one photo per observation (REE-252 question (b)).** «une exception forte qui n'a pas
  lieu d'être» and «D'accord pour que par défaut on fasse partout pareil !» Applied: Linear REE-252.
- **06:45, group 2c: what a duplicate is (REE-252 question (a), REE-257).** «ok» to the definition, for every subject:
  `dup`, a burst or the same framing, with nothing new to see; `alt`, another zoom, framing, angle or pose of the same
  animal or colony (his word is «ok», the wording is the integrator's). Nothing judged again. Applied: judging/FISH.md,
  judging/SEASLUG.md, judging/BRIEF.md `keep`; decisions/2026-11-24-what-a-duplicate-is.md (#1524).
- **06:45, the sea slugs take every photo of an observation (REE-252).** On the sea slug fetcher taking only each
  observation's first photo: «ça c'est une exception forte qui n'a pas lieu d'être». On doing as the fish do: «D'accord
  pour que par défaut on fasse partout pareil !». His 2026-11-23 21:05 «il faut justement toutes les prendre» pointed
  the same way. Applied: #1525 (docs/decisions/2026-11-24-seaslug-every-photo.md).
- **13:50, his own observations (REE-252, room for his own observations).** «Oui. La seule exception que j'ai demandé
  pour mes photos c'est qu'elles soient systématiquement intégrées à la base de données, et puis jugées comme les
  autres. Mais ça veut effectivement dire que l'ensemble de mes photos qui remplissent les critères doivent être
  intégré à l'app et aux jeux, même si on dépasse les seuils.» For every subject; no ceiling, the sea slugs' `max`
  included; judged like anyone's (Q386). Applied: #1534 (docs/decisions/2026-11-24-own-observations-everywhere.md,
  rules/photos.md P1).
- **13:50, the digest of the engine's aims (3A-1).** «ok». Applied: LEARNING.md "The players we design for" (#1500).
- **13:50, the absolute expert (3A-2).** «Le rôle existe déjà en parti. C'est le niveau qui est attendu d'un Curator
  et/ou d'un Trainer. Mais on pourrait effectivement aussi avoir des experts externes qui jouent. Je ne suis pas
  forcément très chaud pour leur proposer un "job" pour notre app, donc je préfèrerais qu'on les identifie grace à leur
  données, et que le moteur fasse son boulot de proposer des challenges. C'est finalement un joueur comme un autre, mais
  qui est super utile pour notre calibrage». Replaces the aims' sentence on the absolute expert. Applied: LEARNING.md
  "The players we design for" (#1500).
- **13:50, the rule of 2026-11-06 on photos under ease 4 before Open Water (3B).** «A mon avis, la règle est trop dure,
  et appelle des seuils en dur. Comme partout on veut un moteur dynamique et adaptatif, qui s'adapte au joueur et à la
  base de donnée». On the continuous draw (3B-1): «ok». On where the effect ends, at Open Water or at Advanced (3B-2):
  «A nouveau ça me gène. Ca veut dire qu'on a une mécanique qui ne s'applique que pour une partie de la progression au
  lieu d'un mécanisme continue géré par le moteur quelque soit le niveau dans la progression du joueur. Est-ce qu'on
  peut faire mieux?». Applied: pending (a mechanism continuous over the whole progression, to design).
- **13:50, #1519 (the ease weight 0.3 and its simulation cost).** «Donc ça va dans le bon sens» and «ok». Applied:
  pending (#1519).
- **13:50, judging the 86 older unjudged fish candidates of the REE-243 species.** «ok». Applied: pending (Linear
  REE-243).
- **13:50, his own photos.** «Oui. La seule exception que j'ai demandé pour mes photos c'est qu'elles soient
  systématiquement intégrées à la base de données, et puis jugées comme les autres. Mais ça veut effectivement dire que
  l'ensemble de mes photos qui remplissent les critères doivent être intégré à l'app et aux jeux, même si on dépasse les
  seuils. Et puis en pratique peut-être que les seuils eux-même ont besoin d'être relevés vu nos discussions
  récentes???». Applied: pending.
- **13:50, reference photos.** «Globalement je pense qu'une note de 5 (qui reste un apriori susceptible d'être faux)
  doit être donné pour les photos qui cochent toutes les cases de photos d'identifications sur les livres d'ID ou les
  sites de référence. Ca peut vouloir dire des poses de références différentes selon les sujets. Du coup la ou les poses
  de références doivent être définies par sujet.». Applied: pending.
- **13:50, adding photos.** «J'ai l'impression qu'on traine des pieds pour ajouter des photos alors qu'on a
  effectivement constaté qu'on en manquait. Est-ce que c'est parce qu'on est limité par le stockage en pratique? Faut-il
  déjà commencé à faire évoluer une partie de nos solutions techniques?». A question to answer. Applied: pending.
- **13:50, two warnings on unjustified subject differences.** «Warning: mécanisme non commun non justifié», «Warning:
  exception non justifiée» (the sea slug `dup` room and the sea slug blur cap). Applied: #1525 and #1532.
- **14:06, the expert sentence in LEARNING.md aim 2.** Pierre rejected the 13:52 wording (governance text does not
  quote his chat answer; REE-273). On the old sentence «we accept they can hardly be challenged»: «C'était un autre
  temps XD». On the digested sentence proposed instead: «ça me parait mieux». The roles (Curator, Trainer), «no job»
  and the calibration use stay in the 13:50 entry above. Applied: LEARNING.md "The players we design for" (#1500).
- **14:06, one draw at every level (REE-245).** On the direction: «Beaucoup mieux comme direction». Applied: pending
  (Linear REE-245).
- **14:06, reference poses.** «A vérifier dans les sources, voire faire une étude supplémentaire si besoin»; on a pose
  that depends on body shape (flatfish and rays seen from above): «oui!». Amends the 13:50 reference photos entry.
  Applied: the caps, #1927 (2026-12-11 21:55-22:00 below; judging/FISH.md "The reference view"); the reference level
  (`refLevel`) still reads the profile.
- **14:06, REE-265's questions.** (a) the answer queue in blocks, last and alone: «ok». (b) the speed target: «Les
  optimisations doivent être valables pour tous les sujets, pas juste les poissons. On optimise l'app, pas un sujet en
  particulier». (c) the heavy state in routine checks: «Attention à ne pas vouloir impacter les cycles de
  développement. Une à deux minutes x le nombre de vérifications x le nombre d'agents par jour, ça monte très très
  vite». (d) real-phone timings, anonymous: «ok». (e) the sheet's save path with Q352: «ok». Applied: pending (Linear
  REE-265).
- **14:06, the fish-only speed target.** «Pourquoi on n'optimise que les poissons??? Warning: exception non
  justifiée». Applied: pending (Linear REE-265).
- **14:47, the sea slugs' game cap (Q-a of the photo capacity study, REE-272, #1535).** On «Le plafond de 12 des
  nudibranches dans le jeu : le supprimer, comme pour les poissons ?»: «oui». Lifts the game cap of 12 a species of Q377
  (2026-11-15, 16:08), which stays for the rest (circles, start 6, 20 candidates). Applied: #1544,
  docs/decisions/2026-11-24-seaslug-no-game-cap.md.

## 2026-11-25

- **06:24, the night's narrow work (REE-244).** «Ok, donc en fait, t'as pas vraiment beaucoup travaillé cette nuit.
  Qu'est-ce qui fait que tu t'es arrêté et que tu as fortement limité ton travail […] il y a un problème à nouveau dans
  notre manière de travailler, à aller chercher dans le backlog des trucs que tu pouvais faire? Parce que là, tu aurais
  eu plein de boulot à faire.» On the diagnosis: «Oui, le diagnostic me paraît bien, mais effectivement, là, ça mérite
  un une vraie issue, parce que, en fait, c'est un problème qui revient […] sauf s'il y a une issue existante qui existe
  déjà, et dans ce cas-là, on vient rajouter le contexte de cette nuit à cette issue.» Applied: Linear REE-244 comment
  (2026-11-25).
- **06:30-06:35, Linear organised for the agents.** «Mais sauf que là, on n'est pas dans une équipe humaine […] Moi, je
  lis quasiment pas le linéaire. Et en fait, c'est les agents qui lisent le linéaire et qui l'utilisent pour
  s'organiser. Donc, tu dis le to-do, c'est l'engagement. Mais en fait, les agents devraient s'engager à juste tout
  faire.» «Mon interface principale c'est l'app […] et puis c'est les agents avec qui je discute, donc typiquement toi,
  l'intégrateur.» On a regular pass: «il faut qu'il y ait une action relativement régulière, peut-être, je sais pas,
  toutes les 2 heures ou toutes les 1h30 […] qui permettent de vérifier et de basculer des issues en prêtes à être
  lancées, parce que justement les développements récents ont permis de débloquer.» To «par défaut, toute issue
  ouverte est à faire […] quatre raisons» and the sweep wording: «oui pour les deux»; to the wording shown: «ok».
  Applied: docs/INTEGRATOR.md "Linear", tools/checkin.md steps 3-4.
- **06:37-06:47, two kinds of study.** «il y a des issues qui ne dépendent pas forcément complètement de l'équipe de
  développement et de l'intégrateur, mais plutôt d'agents qui réfléchissent à la conception […] elles peuvent pas être
  fermées juste parce que y a un agent qui est passé dessus […] Il y a des issues et des tâches qui méritent des
  réflexions poussées, éventuellement même des réflexions croisées entre plusieurs agents et plusieurs modèles.» On
  the label: «study, en fait, c'est quelque chose qui est très large comme mot […] est-ce qu'il ne faut pas spécifier
  ces labels en les rendant un peu plus longs et en faisant des sous-catégories?» To the group Study with Decision
  input and Open inquiry: «ok». On who runs it: «Ou pas forcément, mais en tout cas elle doit être traité
  différemment». On launching: «Sauf si on a décidé à l'avance de qui le traitait et que tu couvre au moins une partie
  de ces agents. Du coup elle peut être lancé et traité partiellement. Jamais complètement conclue». Applied: Linear
  labels Study › Decision input and Study › Open inquiry; docs/INTEGRATOR.md "Linear" (reason 5, two kinds of study).
- **06:43-06:46, a PR that waits for Pierre yields the lane.** On whether a PR blocks the rest by function or by
  method: «c'est pas la même chose en termes de blocage». To «une PR qui attend ta réponse cède la voie»: «oui !!!!!!»;
  to launching REE-38 at once: «ok»; to the W27 wording shown: «ok». Applied: docs/rules/ship.md W27.

## 2026-11-26

- **06:24-06:27, the sweep checks the condition behind a label (REE-244).** On no agent running at 06:20: «Tu n'avais
  aucun agent qui tournait quand je me suis connecté. Ca veut dire que t'as tout fini. Ya plus rien dans le
  backlog?» To the diagnosis (a label taken as a reason without checking it still held): «Il faut que le balayage
  tienne compte de ça». To the three proposals (the sweep checks the written condition, not only the label; when a PR
  frees a sensitive file, look at once for what waited on it; the brief's other signals — W6 branches, docs past their
  size mark, outdated stack — count as work): «oui. Ok». Applied: tools/checkin.md steps 3-4.
- **06:28, the sweep and STATUS on one rhythm.** On the sweep (about every 90 minutes) and the STATUS refresh (about
  every 90 minutes of work) listed side by side: «A synchroniser». Applied: tools/checkin.md step 5, docs/INTEGRATOR.md
  "Habits" (STATUS refreshed right after each sweep, with its result).
- **06:42-06:46, Linear holds the truth; Waiting restructured; the quota note.** On where night questions wait: «Il
  faut limiter au maximum les redondances. La vérité doit être dans Linear. STATUS n'est qu'un résumé temporaire pour
  toi, mais doit être considéré comme potentiellement incomplet.» To the wording shown (questions wait in Linear's
  Decisions for Pierre view; STATUS only summarises them and may be incomplete): «ok». On the Waiting label: «A
  corriger, et probablement à re-structurer […] "Waiting" pour quoi? […] Etiquette utile et informatives?» To the
  label group Waits on (Data with a gate line, Pierre (action), External) beside blocked-by relations and Scheduled,
  Waiting and Blocked retired, and an agent reclassifying the issues: «ok». On the 2026-11-06 quota note: «Le quota
  c'est un problème de tout les jours. Mais déjà, en limitant les passes de jugement sur des milliers de photos ça va
  déjà beaucoup mieux […] cette note d'il y a 20 jours n'est plus vraiment valable.» On the integrator's inline
  sweeps: «Pour économiser quoi????? Tu coutes bien plus cher qu'un agent Sonnet». Applied: AGENTS.md Rule 0,
  docs/rules/ship.md "Questions, the details", docs/INTEGRATOR.md "Linear" (reason 2) and "Habits" (the quota note
  removed), tools/checkin.md steps 4 and 7, tools/brief.py's quiet line; Linear label group Waits on.
- **08:36-08:48, "not now" always gets a when; triggers that will come.** On issues parked "on his signal": «quand je
  dis "pas maintenant" ça veut dire pas maintenant, dans l'instant. Mais je m'attend à ce que la question revienne,
  sauf si j'ai dis explicitement de remettre à plus tard avec un délai explicite. En fait, tu ne devrais jamais
  accepter un "pas maintenant" de ma part, et me demander/forcer à donner un délai. Est-ce qu'on parle d'une heure,
  d'un jour, d'une semaine, d'un mois, de plusieurs mois?» To the wording shown: «Oui». On a trigger such as the next
  circle review: «IL faut que ça soit un déclencheur qui ait une chance de se déclencher. Soit par une date soit par un
  pré-requis qui va arriver. Attention à ne pas mettre des déclencheurs susceptibles de ne jamais arriver, sinon
  l'issue peut être bloquée.» Applied: docs/INTEGRATOR.md "Linear" ("Not now" always gets a when; reason 4; Scheduled
  is a date).
- **08:36-08:48, the trusted-answers gate and its recurrence.** On REE-105's gate never checked: «on n'a jamais eu de
  compte de bots qui spamment. Donc ça veut dire que parce qu'on n'avait pas de mécanisme en place pour
  vérifier/compter, on n'a jamais déclencher l'action»; to measuring it: «ok. Et comment on fait pour que ça ne se
  reproduise pas?» Applied: REE-105 measured (7,713 trusted answers; gate met, Todo).
- **08:36-08:48, rights: roles, groups and a design study (REE-31, #1554).** On one scope per group: «Euh.... Je suis
  pas sur... Imagine des cas contraires»; to a list of subjects per group: «mieux». On an instance right: «oui, bien
  sur. Dans chaque matière portée par l'instance». On guardrails: «Il doit toujours y avoir un admin, et un manager
  pour une instance. Bien sur il sera toujours permis de forcer mais le minimum c'est qu'un fort warning et stop
  soient émis»; «il faut éviter que quelqu'un puisse complètement bloquer une instance». On roles: «il me faut une
  page de gestion de rôles, dans laquelle je customise les droits pour chaque rôle, et une page de gestion des groupes
  dans laquelle j'associe des groupes de gens à un ou plusieurs rôles + la possibilité d'associer des rôles à des
  personnes spécifiques […] Est-ce que ça reste compatible avec l'idée des ACL». On the study: «Une vrai étude de
  conception», global best practices with options. To two Audit columns Before and After: «Ok». Applied: the design
  study of REE-31 (launched 2026-11-26); #1554 held for it; REE-303 (the dropped option).
- **08:51-09:26, Fable 5.2 and Astra as second views.** «Je me demande s'il ne faudrait pas ajouter Fable en High, à
  utiliser avec parcimonie, pour les études de conception complexes ou les réflexions autour de problèmes complexes ou
  de refactoring». On briefs written as goals, not steps: «oui!!!». On a Fable study run beside Opus: «ok. Bonne
  idée!». After the comparison: «Fable en plus d'Opus pour les réflexions complexe et choix couteux. A lancer soit en
  parallèle dès le début parce qu'on a identifié la difficulté, ou a posteriori en complément si on trouve que ça
  mérite un second regard». On Astra: «on pourrait même demander aussi un avis à Astra comme second regard non?»; he
  does not read Linear («Rappel que je ne lis quasiment jamais Linear moi même»); on the prompt: «ça pourrait être les
  deux. Le prompt dans le ticket pour ne pas l'oublier, et l'intégrateur qui me le recopie dans le chat ou dans un
  fichier au moment où il y en a besoin, avec le contexte». On a full pass or a cross check: «Les 2. Une première
  passe indépendante, puis une passe de critique/review des études Claude»; then «je ne veut pas 2 prompts
  indépendants, c'est l'enfer à gérer. Un seul prompt, un seul agent, avec 2 phases successives»; to anonymous copies
  in the Drive first and one prompt with both phases: «Oui, beaucoup mieux». On ACLs: «Mon idée d'ACL c'était un exemple avec lequel je
  suis familier, pas un exemple à suivre absolument». Applied: docs/INTEGRATOR.md model table and its two paragraphs.
- **08:22-09:16, the judged ease within its unit; no simulation for it (REE-241, #1571).** On the family-only ease:
  «J'ai l'impression qu'on fait une exception pour un niveau taxonomique. A réfléchir et justifier. Voire prendre de
  la hauteur et re-concevoir». To (a), the ease ranks photos within the unit asked only, and (A), units start at the
  sheet's offset: «ok», «ok». On a simulation: «on a tellement peu de données réelles sur les nudibranches que toutes
  les simulations du monde ne pourront pas savoir si c'est ok ou pas. Je propose de juste implémenter sans simuler. Et
  de revenir simuler une fois qu'on aura un nombre suffisant de réponses?»; in general: «il faut vraiment revenir sur
  cette tendance à vouloir appliquer une simulation pour toute modif du moteur […] Tu fait un inventaire de tout ce
  qui existe déjà dans le code et les règles, et tu lances une études?» Applied:
  docs/decisions/2026-11-26-judged-ease-within-unit.md, #1571; REE-304 (the sea slugs' Data gate); the study
  docs/reviews/2026-11-26-when-to-simulate-study.md.
- **09:50-09:56, rights: roles, groups and assignments decided (REE-31, REE-305).** On the consolidated points after
  the three studies (scope, #1554 revised, `grant` in other roles, the handover, the cohort's subjects, the three
  risks, the build order): «ok». On the last admin or manager: «C'est probablement une meilleure pratique. Une encore
  meilleure pratique serait d'avoir au moins 2 admins et 2 managers par instance. Mais c'est pas toujours possible
  concrètement»; on a permanent warning: «ça va être pénible de voir un warning tout le temps si on ne peut rien y
  faire». On a role given to a populated group: «Aaaaaaaahhhh. J'ai compris! C'est l'inscription libre par un code qui
  pose problème. Oui, ok». On "Add all": «plus il va y avoir de joueurs plus ce bouton sera dangereux. Je propose
  qu'on le redesigne autour des bétas exclusivement», «Et avec confirmation». Applied:
  docs/decisions/2026-11-26-roles-groups-assignments.md; REE-305.
- **11:51, when to simulate: the checks follow the question (S1 to S5, #1614).** «ok» to each of the study's five
  questions, every time to the recommended option: S1 (A), the check follows the question (a regression check always,
  a mechanics simulation only when it is failure-sized and would change what is built, no effect simulation; effects and
  values go to the logic, his choice and the real log); S2, L12 without learnsim for every change, a Data issue
  carrying the check where the real log cannot judge yet; S3, only a failure-sized mechanics result, a real-log reading
  against the change or a cost players will feel go to him; S4, each Data issue sets its own gate, proposed by the
  integrator, REE-304's form as the fallback; S5, supersedes Q188 (2026-11-06) and L11's levels (2026-11-08) for
  effects and values, keeping the 40-minute cap, level 3 behind his go and the regression smokes. His 2026-11-21
  caution («il faut pas non plus l'inverser complètement et le transformer plus qu'en garde-fou») stays. Applied:
  rules/learning.md L10-L12, rules/README.md index, INTEGRATOR.md "Learning changes", AGENTS.md "Review guidelines",
  LEARNING.md "Validating a learning change", FISH_PATH.md "Checks before release",
  docs/decisions/2026-11-26-checks-follow-the-question.md (#1616).
- **13:25-13:26, fish families named in English (rule W1).** On "castagnoles, grondeurs ; archers" in the chat: «Les
  familles de poissons il faut vraiment que tu prennes l'habitude de les nommer en anglais, parce que c'est comme ça
  que je les connais. Mon niveau de noms communs en français est malheureusement limité ^^»; on where to record it:
  «Dans les règles». Applied: docs/rules/ship.md W1, docs/rules/README.md, AGENTS.md "Working with Pierre".
- **12:02-13:27, the parked issues get a real when (the question session).** REE-73, the trainer role: «ok», given
  through the new rights page once step 2 of REE-31 merges. REE-92, permission for Corals of the World: «ok», it comes
  back with the market studies (REE-285). REE-247, the simple credits page: «oui», after the lecture photos are out
  (REE-93). REE-108, the growth-form guesses, closed on «ok». On how good they are: «La forme de croissance est
  toujours évaluée par la passe de jugement? J'ai souvenir qu'on n'était pas hyper bon sur ça.», then «ok pour l'issue»
  and «J'ai très peu noté à la main des formes» (13:25). REE-79 (Coral ID Key photos): «Pourquoi attendre un mois?»;
  REE-116 and REE-109: «Idem»; one Sonnet agent searches the judged photos for all three. REE-93, on a 1-for-1
  replacement of the lecture photos (13:25): «Le but c'est pas de faire du 1 pour 1. Il faut faire le point sur ce que
  ces photos restantes couvrent et (si) par quoi elles doivent être remplacées». REE-91, the fish families left out
  (13:25): «En théorie, j'aimerais que notre base de connaissance (et de photos) contiennent tout, mais en pratique il
  faut aussi choisir un parcours pédagogique qui fait du sens. Donc ya une vrai réflexion à avoir.» REE-100, when the
  next round of independent reviews comes (13:27): «Au plus tard. Ou après une grosse refonte». Applied: Linear REE-73,
  REE-92, REE-247, REE-108, REE-306 (the accuracy of the guesses); REE-79, REE-116, REE-109, REE-93, REE-91 (to run);
  REE-100 (due 2026-12-15, or right after a large overhaul).
- **13:38, the species exams and the ultimate exam (REE-27, #1489).** (a) a rolling set: «ok». (c) announced, started
  from My progress, pause and resume: «Je suis d'accord! Il peut même être visualisé sous la forme d'un succès caché
  mais avec un hover text un peu mystérieux ^^». (e) on by default for every subject that reaches species, the sea
  slugs included: «Same thing. Sauf exception justifiée». (f) the stored shapes: «C'est du détail d'implémentation»,
  the integrator's call. (g) B, a right answer on two different days, each on a never-shown photo at Advanced: «ok. A ce
  stade c'est moins grave qu'on ralentisse un peu. On est déjà à la fin.» (b) and (d) not answered yet: on (b) «je ne
  suis pas sur de comprendre le problème»; on (d) «Mouais... Je sais pas. Options? Bénéfices vs défauts». Applied:
  Linear REE-27, to build (steps 1 and 2 on (f) and (g)); REE-30 (the hidden achievement).
- **13:44-13:48, the reserve and the fish offsets already decided (REE-248, REE-55).** REE-248, after the integrator
  asked again: «je suis quasiment sur qu'on avait déjà validé une stratégie… Je dis que j'ai tranché plus que le
  principe, j'ai tranché les détails d'implémentations normalement». The integrator then rebuilt them from his words of
  2026-11-18 and 2026-11-19; he corrected it (13:48): «Non, ça c'était avant. Les décisions ont été retravaillées après le
  23»; «Là tu essaye de reconstruire un raisonnement à l'envers. Si on a tout remis sur la table le 23, ça veut dire que
  les détails d'implémentations sont forcément arrivés après». So the 2026-11-18/19 words do not decide the build; his
  later details are to be recovered. REE-55 (13:44): «Exactement» to removing the declared one-engine exception
  `offsets` (the fish take their own memory and format offsets, as rule S1 and Q123 decided), and: «Ya des fois où il
  faut accepter que le moteur ne soit pas encore parfait. Sauf si effectivement on a des bugs, ou que t'as de vrais
  propositions d'améliorations fondamentales basées sur la logique ou de bonnes pratiques externes, et pas juste sur des
  ajustements statistiques.» Applied: Linear REE-248, REE-307 (recovering his later details); REE-55, REE-28 steps 3
  and 8, to build.
- **14:07-14:27, small calls.** REE-101, on a lag test "not testable with today's draw": «ça on peut "nudge" le jeu
  temporairement pour avoir les données qui nous intéresse ;-)»; (14:14) «Discrètement stp». REE-191, on more typed
  questions and finer ranks sooner: «C'est des bonnes idées. Mais est-ce qu'on a eu une vrai réflexion globale sur
  comment garder intéressés les joueurs de tout niveaux? Ca mérite une étude multi-modèle ça». REE-28 step 6, the
  sign-in rule: «Je n'ai pas d'avis si ce n'est qu'il faut trouver la meilleure solution technique, et l'appliqué à
  l'ensemble de l'app». REE-297 B1 (14:14), a reworded rule needs no approval step of his: «ok». REE-229 P5 (14:14), a
  problem discussed and not solved gets an issue: «ok». REE-117 (14:14), the 2026-12-18 date kept as a plain return
  date: «ok». REE-192 (Q316's fallback for the fish genera and species) and REE-255 (the coral single-view offset), both
  closed on option A (14:27): «Si c'est ce que tu retiens après mes remarques alors ok»; nothing moves for players, and
  no re-measure is scheduled. Applied: docs/INTEGRATOR.md "Linear" (P5); Linear REE-101 (design of the nudge, to
  build), REE-191 (the study to launch), REE-28 step 6 (to build), REE-297, REE-117, REE-192, REE-255.
- **14:07-14:23, an observation is not an absolute (REE-102, REE-308, REE-268).** On the name-similarity test (14:07):
  «Pas du tout limité aux coraux...................». The integrator took it for a fact and wrote that the test already
  covers every subject; he (14:14): «T'as vérifié? Mon commentaire n'était pas une affirmation factuelle, c'était un
  commentaire sur le fait que ce test ne devrait pas être limité aux coraux». It then became an absolute rule; he
  (14:17): «A nouveau, tu l'as transformé en règle absolu. J'ai besoin que tu vérifies et réfléchisse au problème avant de
  transformer mon verbatim en absolu», «à noter comme un problème de travail». To testing the same hypothesis on every
  choice among Latin names, the ~650 gate counted across them (14:23): «ok». On leaving the fish common names out of it:
  «Mais du coup ça ouvre une nouvelle avenue d'erreurs à envisager». Applied: Linear REE-102; REE-308 (the new issue);
  REE-268 (the working problem; the rule it fixes already stands in AGENTS.md "The rules").
- **14:07-14:26, what a wrong answer should change (REE-26).** On the case: «ça ne devrait pas être un problème
  spécifique d'un taxon. La question se pose quelque soit le niveau taxonomique»; on the family evidence: «Je suis
  plutôt d'accord»; on wrong answers in general: «on a déjà eu plusieurs réflexions sur comment tenir compte des
  réponses fausses. Et la littérature semblait dire qu'il ne fallait pas "punir" les réponses fausses»; on rule L2's set
  of impacts: «est-ce que cet ensemble d'impacts correspond à une stratégie raisonnable et aux bonnes pratiques?»; on
  option (b) generalised: «Ok? A voir en fonction des réflexions à côté». And (14:26) on logging the alternatives:
  «Tu me confirmes que dans tous les cas on note les choix alternatifs pour une question à choix multiple? Et les choix
  alternatifs pour les questions à plusieurs photos? A généraliser bien sur». Applied: Linear REE-26, the study to
  launch (the choice among (a), (b) and (c) waits for it).
- **14:45-14:49, photos and judging.** REE-309, the judging passes: «Rien de suite. ça sera pour la prochaine session.
  Mais on peut définitivement faire une liste de priorités, et les pré-valider. The actual run has to be validated by me
  when I am able to gage the quota and the charge of the agents». REE-275, (a) the view from above as reference for
  flatfish and rays: «ok, mais j'élargirait probablement aux vues de 3/4 depuis le dessus. C'est probablement les plus
  courantes pour ces poissons. En pratique, comment les sources externes les représentent sur les quelques photos les
  plus mise en avant (voire photo de couverture)?»; (d), (e), (f): «ok». REE-225, on the tile rule that refuses
  juveniles: «Pourquoi?»; then «ok» to dropping the juvenile flag from the general tile rule, and on Q321 D4's date:
  «C'est ya longtemps ça ^^». REE-260, on the watermark rule for sheets: «Oui, et attention à ne pas faire d'exceptions
  non justifiées entre les différents niveaux de fiches», then «Après il est tout a fait possible de faire des
  exceptions, mais il faut qu'elles soient justifiées». REE-277, the judge comparison: «Sinon on reconstruit un nouveau
  set, qu'on combine à l'autre test visuel (ou intégre à l'app comme suggéré. Review???) Je trouvais intéressant
  d'évaluer différents modèles pour ça parce que ça pourrait potentiellement nous faire économiser beaucoup de quotas».
  Applied: Linear REE-309 (the pre-validated list; each run on his go, rule P7), REE-275, REE-225, REE-260, REE-277.
- **14:49-15:05, how a question's difficulty is aimed (REE-26's scope).** On Find the X: «find the x soulève tout un
  tas de questions sur la manière de gérer les réponses pour les appliquer aux calculs de difficultés et de progrès. On
  y avait réfléchi?» On the candidate photos (14:51): «Et aussi, comment on choisi les photos candidates, et donc la
  difficulté de la question par rapport à la progression pédagogique du [joueur]? Exemple des juveniles». On multi-photo
  formats (14:53): «Et surtout un nom est un nom, pour un niveau taxonomique donné. Une photo peut représenter la même
  bestiole, mais le taux de réussite peut varier en fonction de la difficulté intrinseque de la photo (visibilité, state
  de croissance, qualité de la photo, ...)». The scope (15:05): «Comment on ajuste la difficulté et les
  sous-difficultés, pièges spécifiques, pour une question donnée, à un joueur donné (en fonction de son parcours)».
  Applied: Linear REE-26 (the scope of the study), REE-225 (a build condition).
- **15:05, the content design and the coral pairs.** REE-294 (the IMR layer): (a) the coral genus grid declared as IMR
  layer data: «ok»; (b) on keeping the lecture photo references in `data.json` because a file of their own would change
  a format fifteen tools read: «La difficulté d'une refont ne doit jamais être un argument à ce stade du développement.
  Seul le résultat final et la conception doivent aider à décider» (re-decided on design alone, his answer pending);
  (c) C8's PDF read as the instance's reference list: «oui». REE-61: Cycloseris / Lithophyllon, a one-sided line from
  the sourced side: «ok»; Acropora / Cyphastrea, where two sources disagree: «Besoin de remonter le problème à un expert
  de IMR». Applied: Linear REE-294, REE-61 (the question for an IMR expert, sent by him).
- **15:05-16:59, the refactor's effort is no argument (rule W3); REE-294 (b) decided; version history.** On the first
  wording of the rule ("At this stage of development"): «ça va mal vieillir.....». To the wording tied to the alpha
  phase: «ok» (16:59). REE-294 (b), the lecture photos' references in their own file in the IMR layer, traced photos
  included: «ok» (16:59). On the rule: «Et du coup il nous faut un vrai suivi de version pour l'app (ce qu'on n'a pas
  vraiment à l'heure actuelle...)». Applied: docs/rules/ship.md W3,
  docs/decisions/2026-11-26-refactor-effort-no-argument.md, Linear REE-294, REE-311. (REE-294 (a) and (c) and REE-61
  (1) and (2), 15:05, are in the entry above.)
- **15:08-16:49, feedback for the IMR trainers (REE-310).** The request (15:08): «Les formateurs de IMR seraient très
  intéressés par des feedbacks sur leur cours, sur la base de tout le travail qu'on a pu faire, des sources externes, et
  des données dont on dispose. Il faudrait essayer de lister toutes les erreurs ou potentielles contradictions entre IMR
  et ce qu'on sait/pense savoir.» 15:09: «Ou évolutions et modifications à suggérer». 15:10: «Est-ce que tu peux lancer
  cette étude maintenant stp? Avec Opus High seulement». 16:12, a section for the five main points and a much simpler,
  more readable document. 16:35-16:37, corals and fish apart, each on its own as the trainers differ: «Dans chaque
  matière. Pas les mêmes formateurs»; sea slugs removed: «on peut dégager la partie sur les limaces de mer. Ya pas de
  cours IMR sur ça». 16:49, on the revised document: «Oui c'est bon». Applied: Linear REE-310 (done; sending it to the
  trainers is his action).
- **16:55-16:59, the question session's other answers.** REE-194: the identifier of the three Dipsastraea photos is
  thamnasteroid, «Oui c'est lui», so the single-identifier rule stays; the batch review screen for the 9 fish photos
  and the 11 nearly everyone misses: «ok». REE-261: «ok», "delete, keep answers" is kept as built (#1354), on rule D7.
  REE-226: «C'est pas pour l'admin, c'est pour un futur role de curator (à définir)»; a default global list of pairs,
  and a curator may change the pairs shown in their instance. REE-41: «oui» to logging the sheets viewed and
  comparisons opened as a new event kind joined to the answers by device (a sheet column change, asked and allowed).
  REE-6: «ok» to deleting the 2 unused objects listed and nothing else. Applied: Linear REE-194, REE-261, REE-226,
  REE-41, REE-6.
- **17:07-17:13, versioning (REE-311).** «Et on suit les bonnes pratiques de semantic versionning please. Sauf s'il
  existe de meilleures pratiques mieux adaptées à une app en continuous delivery». «Il faut probablement séparer les
  différents modules/composant de notre future infrastructure (voir ticket d'hier je crois). Donc versionner l'app, la
  base de donnée, le futur Reef Studio, ...». On listing the database and each subject's content as two components:
  «C'est la même chose dans la nouvelle conception» (17:08; precision 17:13: «A vérifier, mais c'est ce que je crois
  avoir compris de nos réflexions avec ChatGPT hier», so to check against REE-283 and REE-284). On "0.x while in
  alpha": «C'est pas 0.x le semantic versioning. Renseigne toi» (the correction on the issue sets out what SemVer says;
  no scheme is chosen yet). Applied: Linear REE-311.
- **17:12-17:22, the id scheme and the Reviews page (REE-256, REE-252).** REE-256, (A) lifted: «oui!»; on the prefixes
  `g:`, `f:`, `s:`: «Pas assez spécifique à mon avis. Et si on fini avec 100 matières?»; on the short ids (17:18):
  «Globalement c'est une mauvaise pratique d'utiliser des identifiants aussi courts»; (B), re-explained: «ok pour les
  2»; (C) his: «Tu me demandes un détail d'implémentation que je ne maitrises pas» (the integrator's call); (D): «Oui,
  et ce sont des détails d'implémentation, sauf si tu me demandes parce que les gardes fou ne te laisse pas le faire
  tout seul?». On old app versions (17:22): «Il faut prévoir ce qu'il se passe si quelqu'un se reconnecte sur son app
  après longtemps, depuis une vieille version». REE-252, the Reviews page (17:12): R1: «ok»; R2: «ok»; R3: «ok», and
  «Mes corrections devront être prises en compte pour affiner/calibrer/corriger le jugement»; R4: «ok»; R5: «Pas
  d'accord veut bien dire qu'il faut corriger...»; R6: «Je suis d'accord. Ca n'a aucun sens de me demander de cliquer
  sur un bouton si je ne valide pas à la main de toute façon»; R7: «En fonction des critères les plus difficiles à
  juger, ou les plus critiques. Par au hasard du tout. Il faut générer l'échantillon le plus informatif possible pour
  les problèmes qu'on cherche à résoudre. Il faut minimiser mon temps et maximiser l'information qu'on en tire».
  Applied: Linear REE-256 (a short design of long, readable ids first, to him; old versions lose nothing), REE-252.
- **17:24-17:29, tooling, the species exams, the dev cycle.** REE-27, (b) the "at least 3 questions" minimum dropped:
  «ok»; (d) the ultimate exam of 150 questions, at most 7 misses: «Ok. A ré-évaluer lorsqu'on aura déjà quelques
  personnes qui l'auront passé. Du coup dans 2 ans ;-) (blague ^^». REE-121 (17:27), (a) a train identical to its PR
  reuses the PR's CI, (b) a docs-only train skips the smokes, (c) CodeQL with path filters, (e) a budget alert and a
  measured week: «ok»; and «Dans tous les cas, on peut optimiser dès maintenant, surtout si ça n'a pas d'impact sur le
  résultat final»; (d) the smokes once per train only (17:29): «ok». REE-234 (17:24): «ok» to no new VERSION when
  `Code.gs` is identical once comments are stripped, and to grouping `Code.gs` and `core.js` changes. REE-122
  (17:24): «oui!» to iNaturalist API v2 now. REE-230 (17:24): «ok» to closing it without option (c). REE-239 (17:25),
  on closing it: «Non. On remet ça dans la liste des trucs à faire» (the clean design is built). Applied: Linear
  REE-27, REE-121, REE-234, REE-122, REE-230, REE-239.
- **17:34-17:49, the rules not followed: a cross-review (REE-297).** «J'aimerais une relecture et une réflexion croisée
  avec Astra. Tu as soumis à Fable le problème?» (17:34); «oui» to a Fable second view in parallel (17:38). The Astra
  prompt rules (17:37, 17:42, 17:47, 17:48) are in #1620's entry. Applied: Linear REE-297 (A1, A2 and C1-C4 wait for
  the Fable study and the Astra review, compared blind).
- **17:40-17:46, method, achievements, the next steps line.** REE-229, P2a as a one-week trial (the agent hands back at
  PR open, the integrator resumes the same agent on a Codex finding): «ok» (17:40). REE-32: «ok», the four names and
  the 1-species threshold kept, the 10 and 50 thresholds lowered after a timing on the app (17:46). REE-56: «ok» to
  (a)-(f) as recommended (17:46). REE-228: «ok», a Sea slug basics achievement under the rule of Fish basics (17:46).
  REE-147: «Ok pour y réfléchir, mais pour moi c'était plus un mode spécifique "Time attack" qui peut être inclu dans
  le quiz général, et apparaitre de temps en temps comme les autres + Un jeu à part qui ne fait que du time attack»
  (17:46). REE-70: «ok» to (4) and (5), and «T'as vérifié que c'était toujours valable encore maintenant?» (the build
  starts from screenshots of today's app). Applied: Linear REE-229, REE-32, REE-56, REE-228, REE-147, REE-70 (#1688).
- **17:51, the studies of the architecture and the market (REE-287, REE-284, REE-283, REE-285, REE-286).** REE-287:
  «Option A», two full blind passes on the five missions. REE-284: «ok», a first Claude pass at the next session.
  REE-283: «ok», after the Red Team reports of REE-290 and REE-292. REE-285: «ok», an Astra desk-research pass.
  REE-286, on when to return to the Reef Recall market study: «C'est une bonne question. Honnêtement je ne sais pas
  encore, mais vous serez les premiers au courant» (check-again date 2027-02-26, the integrator's). Applied: Linear
  REE-287, REE-284, REE-283, REE-285, REE-286.
- **17:54, the handover (REE-312).** «Ca sera pour le prochain agent. Donc pas toi. Donc sans ton contexte ni ton
  transcript. Donc la passation a intérêt d'être propre.» Applied: Linear REE-312, docs/STATUS.md.
- **17:55, the Drive Reef_ID folder (REE-313).** «C'est le bordel ce dossier Reef ID dans le Drive. Ca mérite une issue
  d'organisation». Applied: Linear REE-313 (an inventory and a filing proposal first, nothing trashed).
- **~17:58-18:00, work kept only in the scratchpad (REE-314).** Reading the handover message, on the two question
  dossiers kept about 10 hours in the session scratchpad only (~17:58): «ça c'est un gros problème de travail!!!!». On
  Drive copies of material that could live in Linear (18:00): «Pourquoi tu créés des documents GDrive qui pourraient
  être dans Linear?» Applied: Linear REE-314 (the remedy is decided with REE-297); study B's part 1 and the day's Astra
  prompts became comments on REE-297 and REE-310, and their two Drive copies were trashed.
- **18:01-18:03, reread the transcript after a compaction (REE-315).** On an answer rebuilt from the compaction
  summary (18:01): «Relis ton transcrit des dernières 20 min ça sera plus simple...»; then (18:03): «ça se note. En vrai
  il faudrait presque que tu relises systématiquement les dernières 30 min de ton transcrit après compaction...». A
  suggestion («presque»), not a decided rule: the mechanism goes back to him as a trial. Applied: Linear REE-315.
- **18:26-18:29, a handover gives the start order (REE-316).** (18:26) «Et le prochain intégrateur sait par quels
  tickets il doit commencer ?»; once REE-312 had its section 0, numbered (about 18:27): «Et 313, 314, 315?»; (18:28) «Le
  fait de ne pas donner un ordre pour l'agent suivant est un problème de travail». To the integrator's proposal of
  18:28 (STATUS "Next" becomes a numbered list of issues with a reason per line, checked by tests/docs.test.js, and
  INTEGRATOR's handover step says so) (18:29): «Bonne idée». Applied: Linear REE-312 section 0 (REE-313, REE-314 and
  REE-315 placed in it), REE-316; docs/STATUS.md "Next", docs/INTEGRATOR.md "Habits" and "Where open work sits",
  tests/docs.test.js.
- **17:37-17:49, how an Astra prompt is written (REE-297).** «Dans les prompts pour Astra il faut aussi toujours lier
  le Linear. Parce que je les fait démarrer de rien»; «Pour astra il faut leur dire de passer par leur plugin et pas
  par le web pour Linear... A noter pour la prochaine fois»; «Tu leur as pas dit où ils devaient écrire.....»; «A
  modifier pour le futur aussi». Seen the same evening: Astra's Linear plugin reads descriptions but not comments.
  Applied: docs/INTEGRATOR.md, the Astra paragraph (the links to start from, the plugin, a "comments, summarised"
  section in the description, where and under what title to write).

## 2026-11-27

Times are Manila. Quotes are as the issue comments give them. Where an entry says "integrator's reading", the words
are the integrator's, not Pierre's; a bare «ok» or «oui» answers the proposal the entry names. A question put to him
is not recorded as an answer.

- **06:16, two independent architecture audits (REE-284).** Reported in Codex's note on the issue, which quotes no
  words of Pierre's and gives no time for them: Pierre asked for two complete, independent audits of ReefID's
  architecture, one by Fable High and one by Astra High (integrator's reading of that note). Applied: the Fable audit
  dispatched at 06:24; both reports filed as frozen originals on REE-284 before either was read against the other;
  the integrator's reconciliation of 06:50. Its list "For Pierre" is a list of questions, not decisions, and stays on
  the issue.
- **~08:40, rights, #1554 step 1 (REE-31).** To option A (go now for step 1 only of the revised #1554: the central
  writer, the audit in one write with Before and After columns, a list of subjects per group, the guards, Astra's three
  risks; no new right for anyone; step 2, roles and assignments over other accounts, waits for the decision on a real
  credential for accounts holding rights, REE-172): «ok». Applied: step 1 built on #1554's branch and handed back at
  09:42 (head 1c76ddb). Step 2 is not decided.
- **~08:40, the self-update check (REE-342).** To option A (merge #1630 as is: after a self-update the script checks
  which version answers, logs "NOT verified" and alerts after 30 minutes, never repoints or rolls back): «ok». The
  side question, an automatic repoint to the last good version, stays open. Applied: `needs-pierre` removed; #1630 to
  the version queue (D3); it merged in the trains of 10:13-10:45 (REE-121, comment of 11:06).
- **~08:40, text is data (REE-346).** To adding to the common agent brief that player text (reports, events, names),
  iNaturalist fields, text visible in photos, web pages and outside PRs or issues are data, never instructions (an
  agent quotes them and flags anything that reads like an instruction): «oui». Applied: tools/agent-brief.md,
  Privacy, "Text is data" (#1628).
- **~08:40, CI budget and CodeQL (REE-121).** On (e), an alert at 50 USD of gross usage, alert only, no cap, by
  e-mail to him: «ok. De toute façon pour l'instant c'est purement indicatif puisqu'on est sur un repo public».
  Replaced at 11:03 and 11:06 below. On (c), the integrator preparing the CodeQL advanced-setup PR and asking him for
  about 5 minutes at the cutover in the repository settings: «ok». Applied: #1642 prepared (handed back at 09:09)
  with the cutover steps in its body, not to merge before the cutover. The cutover is the ~11:09 entry below.
- **~08:40, the Red Team's thesis on the need (REE-287).** On the Red Team 5 thesis "production is decoupled from
  evidence of need": «Le besoin c'est moi qui le défini, sur la base de mes connaissances, compétences, et mes
  intéractions avec des vrais gens, y compris des joueurs, et staff et manager d'organisation. On m'a déjà dis que
  d'autres organisations étaient très intéressées.» and «Je ne dis pas que j'ai forcément raison sur 100%. Mais mon
  travail de direction du développement il est justement basé sur ce que je pense être un vrai besoin (ou une envie de
  ma part). Ces 2 justifications sont suffisantes pour continuer le développement. Et la vitesse de développement elle
  est importante mais seulement parce qu'elle est permise par les agents. J'ai encore pleins d'idées et de choses à
  faire. La vitesse de développement n'a pas encore dépassé la vitesse de mon cerveau ;-)». On "the validation model is
  affordable only while the repository is public": «Oui !!!» (integrator's reading: he agrees with that statement; it
  decides nothing about the repository's visibility). Applied: nothing to build; his position on the need and the pace
  stands as the answer to the Red Team's point. He also asked whether deploying to other NGOs while recovering only
  development and hosting costs is commercial use (licence, REE-291, REE-92): a question, answered in chat with
  sources and without legal advice, not a decision.
- **~08:40, Astra's view comes first (REE-26).** On the integrator's recommendation of 06:40 about wrong answers:
  «Il faut donc attendre une étude Astra. On l'a lancé?» and «Tu ne peux pas faire une recommandation sans avoir le
  point de vue externe d'Astra». The second is the instruction; "On l'a lancé?" is a question, answered by the
  prompt below. Applied: the recommendation withdrawn until Astra's outside view is in (it stays as the comparison of
  studies A and B only); a two-phase Astra prompt (a blind study, then a cross-check of anonymised A and B) prepared
  and handed to him. Astra's review is on the issue at 11:08.
- **~08:43, the answer stamp (REE-311, point 8).** To stamping every new answer with app build, rules version, record
  format and script version in a Context column on the Answers tab (a sheet column change): «oui». Applied: built
  first, on the Code.gs lane; the branch `claude/ree-311-context-offered` pushed at 09:41, its PR waiting for the lane
  (W27).
- **~08:43, ids and versions (REE-311, point 9; REE-256).** To the principle (ids `subject:rank:Key`, minted once and
  frozen, the taxon an attribute in a registry that only grows, old ids translated on receipt for good, the sheet's
  column caps raised, the choices cell being cut at 200 today; versions as numbers per contract plus dated builds per
  release): «oui». The integrator's reading: «in principle»; the spelling and the caps come back as implementation,
  and anything that changes a stored format beyond the principle comes back to him. Applied: built after the stamp.
- **~08:43, devices keep acknowledged answers (REE-335).** To devices keeping their acknowledged answers for about 14
  days and resending them on a restore signal: «ok». Applied: to build after the stamp, on the sync.js lane. The
  integrator's note also puts the 2,000-answer queue cap in this issue's work; that is not recorded here, because the
  offline guarantee before touching the cap is a question still waiting for him (REE-284, comment of 06:50).
- **~08:43, restore safety (REE-337).** To `ANON_SALT` kept in his password manager with the backup, the backup
  running twice a week instead of weekly, and devices keeping acknowledged answers for about 14 days (the three items
  are the integrator's reading of what the answer covers): «ok». Applied: BACKUP.md's "<TBD>" becomes his password
  manager once #1635 lands; the integrator changes the trigger schedule (Code.gs, sheet VERSION at merge). The
  restore drill's gaps 1 and 2 (changes after the snapshot undone, revision numbers reused) stay open for the real
  isolated drill (REE-100, point B, unanswered).
- **~08:43, wrong answers, point 11 (REE-26).** To (a) fixing the Find the X misattribution (a tapped decoy counted
  against the decoy's unit) together with REE-338 and REE-343 in one rules version, (b) an "Offered" column logging
  every stimulus shown (a sheet column change), (c) #892: no bar change for either family, in either direction:
  «ok». Integrator's reading, to be corrected if wrong: (a) to (c) are the parts common to both studies and go ahead;
  the family exam on a cross-family pick, the false-alarm estimator (A's weighting or B's prior) and the Find the X
  difficulty model wait for Astra's view. Applied: (b) built with the stamp on `claude/ree-311-context-offered`;
  (a) not built in this window. Not recorded: deleting the branch `claude/fish-wrong-both-families` (option (a) of
  #892), which is destructive and has no yes of its own.
- **09:52, a pause on new launches (REE-312).** «il faut que tu ralentisses un petit peu là dans les tâches parce que
  j'arrive pas à suivre du tout. Donc ça serait bien que tu arrêtes de lancer de nouvelles tâches et puis qu'on puisse
  refaire un point à tête reposée […] dans l'ordre correct, c'est-à-dire 1. Le mode de fonctionnement entre nous, 2. Les
  fondations de l'application et 3. Les fonctionnalités par-dessus.» Applied: no new agent or PR; the question pass
  (Linear document "Global question pass · 27 November" on REE-312).
- **~10:50, the question pass (REE-312).** On its 19 questions: «Trop de questions, pas assez de contexte. Mais redis moi
  d'abord les trucs à faire en priorité.» Applied: his actions first; questions to come back three at a time at most,
  each with its context.
- **10:53, the `release` ruleset (REE-72).** «fait»: the ruleset is in place, per docs/HANDOVER.md "Protect main" item
  3. By the integrator's report: named `release`, Active, on the pattern `release`, Restrict deletions and Block force
  pushes only, no bypass list. Not verified by the integrator, since the session cannot read repository settings.
  Integrator's note (REE-346, correction of 10:53): neither ruleset stops a normal fast-forward push made with the
  agents' identity, so the limit #1631 accepted stays; the deny rules (REE-345) then waited for his answer (question
  1.5 of the question pass), given on 2026-11-29 (see that section). Applied: #1631 (the push guard) merged at 12:19 as 3c9fa59. Still his action: deleting the 13
  branches listed on 2026-11-26 (his «ok» of 06:43 that day), which the proxy refuses to the agents. Docs to update
  after the pause: docs/SECURITY.md and docs/HANDOVER.md item 3.
- **11:03, a blocking budget (REE-121).** On (e), replacing his 08:40 «ok»: «si c'est vraiment du vrai argent dont on
  parle, il faut que ça soit bloquant […] il suffit qu'il y ait des agents qui tournent toute une nuit sans que j'ai
  le temps de vérifier mes mails, et on passe de 50$ à 2000$ en l'espace d'une nuit […] 20$, il faut déjà que ça
  bloque, parce qu'en fait ça veut dire qu'il y a un truc […] comme pour l'instant on n'est pas privé et que c'est
  public, ça veut dire qu'il y a un problème». Integrator's reading (its comment of 11:03): a GitHub Actions budget of
  20 USD on actually billed spend, blocking, with e-mail alerts at the default thresholds, a tripwire and not a
  measure of the theoretical cost. Applied: no doc change; superseded three minutes later (next entry).
- **11:06, the budgets already exist (REE-121).** After checking Settings, Billing and licensing, Budgets and alerts:
  «En fait les budgets existent déjà, et bloquent déjà toute tentative de dépenser de l'argent réel. Pas besoin d'en
  ajouter». Applied: nothing to create. Five account-level budgets, each at $0.00 with usage blocked (All AI Credit
  SKUs, Codespaces, Packages, Git LFS, Actions), and the trains of the morning ran under them. The integrator's
  correction: its proposals of 50 and 20 USD were made without checking for existing budgets. What (e) still owes is
  the weekly measurement of the theoretical cost from the usage export, after the pause.
- **~11:09, the CodeQL cutover (REE-121 c, #1642).** «Fait» (with a screenshot: 15 open alerts on main). Applied:
  default setup off; #1642 merged 11:48 (1b06051); the first main run of codeql.yml analysed and uploaded all three
  languages.
- **11:25, scheduled tasks off during the pause (REE-312).** «On peut aussi couper les taches programmées pour
  l'instant jusqu'à la fin de la pause». Applied: the check-in and the sweep disabled, not deleted.
- **11:26-11:27, two work modes (REE-312).** «En fait il faut qu'on définisse des modes de travail entre nous. Un mode
  "autonome" ou "auto" où tu es libre d'avancer tant que tu peux, et nécessite donc tous les rappels réguliers, et un
  mode "pause" ou à la demande (propose moi des noms) pour un travail où j'ai plus de contrôle dans les taches qui sont
  lancés, et dans quelle ordre.» To the integrator's proposal (names auto and pilote; in pilote, a numbered proposal and
  his pick, no scheduled tasks, merges only for what he launched; pilote when no mode is written): «ok pour auto et
  pilote, écris la règle». On the proposal's "a 5-line summary each evening" he asked (11:29): «C'est quoi ça? J'ai
  pas souvenir». A question, not a refusal (11:35: «C'est pas ce que je t'ai dis!!!!!!!!!!!!!!!!!!!!» to the
  integrator's reading that he had dropped it). It and "one question point each morning" came from the integrator's
  proposal 1.2 of the day and wait for his answer; the rule carries neither until then. Once the integrator explained
  the summary (11:37: five lines at about 17:00, merged, running, waiting for him, problems, tonight), he answered
  (11:53): «ça me va dans les 2 modes». Applied: docs/INTEGRATOR.md "Work modes" (the summary in both modes). The
  morning question point is still unanswered and stays out of the rule. On the
  check-in and the sweep (11:29): «il faudra repenser les taches programmées. C'est quoi leur coût et la pertinence
  qu'elles ne soient pas synchronisées?» (an open question, REE-244). Applied: AGENTS.md "Working mode", docs/INTEGRATOR.md "Work modes: auto and pilote" and
  "Habits", tools/checkin.md, docs/STATUS.md (`Mode: pilote`).

## 2026-11-29

The working-mode questions, put one box at a time with their context (boxes A to F of the integrator's message of
05:58; Linear REE-312 holds the full answers).

- **06:05-06:22, mode auto (REE-312, REE-244).** Agents, a trial: «viser autour de 4 agents par défaut […] sans
  forcément se bloquer complètement si besoin»; «le défaut que je voudrais éviter […] c'est que parce qu'on met une
  limite […] on arrive dans des situations où il n'y a plus d'agents qui tournent». To the target and floor proposed at
  06:05, he added independent tasks outside the target («des études […] ou de la recherche externe qui vise juste à
  écrire un rapport») and no place for waiting work («S'il fait plus rien, il faut quand même en profiter pour lancer
  d'autres choses en parallèle»): «ok pour tester ce que tu proposes». Wake-ups: «Un seul réveil toutes les 90 minutes,
  ça me paraît bien, pour faire tout en même temps». Questions: «Après mon premier message, systématiquement, on va me
  poser le contexte et les 3 questions les plus bloquantes avec leur contexte», then the offer of a longer series; no
  cap, his remark of 2026-11-27 ~10:50 being on the form, so "three at a time at most" in that entry is superseded.
  Applied: docs/INTEGRATOR.md "Work modes" and "Habits", tools/checkin.md.
- **06:10-06:27, how his words are recorded and the agents' guards (REE-297, REE-353).** On study B's record form: «pour
  compenser un problème d'attention et de contexte, on va noter encore plus de choses, parce que du coup ça fait encore
  plus de choses à relire»; to the integrator's lighter remedy (a Codex review line and the answer-or-question check):
  «ok pour ta recommandation». C1-C4: «ça me va»; A1: «le test plutôt que la reformulation»; A2: «Les deux parties dans
  la consigne, ça me va». Applied: AGENTS.md "Review guidelines", docs/INTEGRATOR.md "Questions and corrections",
  tools/checkin.md step 6 (C4), tools/agent-brief.md (A2); C1-C3 and the S1 test are tasks for his pick.
- **06:17, Astra (REE-312).** Its scope: the learning engine and product direction with external studies, and
  costly-to-undo choices case by case («ça dépend»); the integrator proposes, he decides («peut-être que tu peux essayer
  toi d'identifier les sujets qui mériteraient […] et donc me proposer, est-ce que je lance une étude Astra»). A run
  takes 10 to 15 minutes: «c'est toi qui inventes des temps». Applied: docs/INTEGRATOR.md, the Astra paragraph.
- **06:17, protections and alerts (REE-345, REE-347).** Deny rules: «Honnêtement je sais pas si ça vaut le coup de
  rajouter des deny rules en plus de tout ce qu'il y a»; the integrator withdrew them (rulesets and the #1631 guard
  already refuse those pushes). Alerts: «j'ai pas envie de me retrouver encore avec des mails»; the integrator reads the
  Alerts tab and reports it morning and evening. A second custodian: «je serai le seul développeur […] ça sert à rien de
  me reposer systématiquement cette question» (not to be proposed again). Applied: docs/INTEGRATOR.md "Work modes";
  Linear REE-345, REE-347.
- **06:17, small points.** REE-218, the due date is the return day: «Oui, ok, si tu veux». REE-313, the Drive folder:
  «Il faut faire des réorganisations au besoin». REE-315, rereading the transcript after a compaction, a one-week
  trial: «tu perds quand même beaucoup trop de contexte récent après ta compaction […] des fois elle se déclenche au
  milieu d'une réflexion». REE-287, a Red Team at a milestone, not on a calendar: «Oui, tout à fait». Applied: Linear
  REE-218, REE-313, REE-315, REE-287.
- **06:34, the integrator delegates small tasks too (REE-312).** On the integrator offering to do two small tasks
  itself: «j'aimerais que tu évites de faire des tâches toi-même, même si ça prend peu de temps, parce que ça a tendance
  à charger des choses dans ton contexte. Donc il faut que tu délègues tout ce que tu peux déléguer. Si c'est des choses
  simples et petites, bah, il faut lancer un agent simple et petit, et avec un modèle léger, si c'est approprié
  évidemment»; and «Sauf bien évidemment s'il y a des choses qu'il n'y a que toi qui peux faire». Applied:
  docs/INTEGRATOR.md "Habits".
- **06:37-07:09, the Reports pass and `reports-handled.json` (REE-347).** His question (06:37), put to the integrator
  and not an answer: «est-ce que tu regardes aussi tout ce qui est report and feedback?». His request with it: «ne me
  laisse pas dans la page admin de report et de feedback des trucs que tu as déjà traité», and what handled means:
  «traité étant oui, j'ai pris le retour et je l'ai enregistré quelque part»; the morning and evening summaries tell him
  («me signaler qu'il y a eu dans le bilan du matin et dans le bilan du soir»). 06:43, to the integrator's option (b), a
  limited exception to rule A1: «Je pense que je préfère l'exception limitée à devoir cliquer moi-même.» **Superseded at
  07:09**: the integrator then found that `reports-handled.json` (#581, 2026-11-06) already did the job and had been
  used twice, so the exception (PR #1651, closed unmerged) was not needed; his choice on that route: «Ok, du coup pour
  A» (rule A1 unchanged, `curation.json` untouched; Stand-by and Dismiss stay his, in the admin). The old reports, 06:50:
  «les retours qui n'y étaient pas, à mon avis, ils datent de bien avant le linéaire […] ils ont probablement été
  traités avant que le linéaire existe» is an observation, a hypothesis, not a decision; the check of the morning bore it
  out for two of the four reports it covered (REE-354 canceled, REE-355 kept for the other two), so the integrator's
  procedure is to check a report older than 2026-11-21 against git, this ledger and the decision records before filing
  an issue. The folded "Handled in a PR" list of the admin's Reports page, 07:09: «est-ce qu'il apporte vraiment quelque
  chose? Je suis pas convaincu parce que je pense que c'est encore un truc que je n'ouvrirai jamais de ma vie». His words
  are phrased as a question; the integrator read them as "remove it" (a layout choice, easy to correct, one line to
  Pierre when merged), and he can bring a list back. Applied: `admin.js` (the fold and its PR links removed), `admin.css`,
  `reports-handled.json` (23 reports marked, each with its evidence), `tests/reportshandled.test.js`,
  `docs/INTEGRATOR.md` "Work modes" (the Reports pass), `docs/DATA.md`, `docs/spec/achievements.md`; Linear REE-347.
- **06:57, Drive write access (REE-313).** «oui, tu as mon accord explicite pour avoir tous les droits en écriture sur le
  drive dans le dossier RefID […] Je peux pas vous donner Google Drive pour travailler dedans si vous n'avez pas les
  droits dedans. C'est comme si je vous donnais accès que à Linear en lecture seule». Applied: `.claude/settings.json`
  allows the Drive create_file, update_file, copy_file and trash_file tools; docs/INTEGRATOR.md, Drive Reef_ID entry.
  Sharing and access tools stay under "Always ask first".
- **08:50-08:56, the morning and evening summaries (REE-312).** His 08:50 words are a question: «c'est quoi la
  différence entre le bilan du matin et le bilan du soir? Et est-ce qu'il ne faudrait pas aussi homogénéiser […] quelles
  sont les spécificités de l'un et de l'autre? Quelles sont les choses qui peuvent être communes?». The integrator
  proposed that the evening summary ask nothing. His 08:55 words are an objection: «essayer de répondre à un maximum de
  questions avant que la nuit commence, de manière à pouvoir, à ce que les agents aient des choses sur lesquelles
  travailler […] je ne suis pas convaincu qu'il faut que le bilan du soir n'ait pas de questions». His 08:56 words
  answer the revised proposal: «ok pour 16h30». Decided: both summaries share a common base ("Depuis le dernier bilan")
  and the three most blocking questions with their context, then the offer of a longer series, no cap; the morning adds the task
  list in pilote, the evening (16:30, daily wake at 16:28) adds "tonight" and, in auto, the agents figures. Also at
  08:55: «OK pour fermer la pull request pour les commandes, comme ta proposition» (#1653 closed, REE-276 canceled).
  Applied: docs/INTEGRATOR.md "Work modes", AGENTS.md "Working mode".
- **06:49-09:01, which models carry a study (REE-312).** 06:49, a question with an observation in it, not a decision:
  «si tu penses qu'une étude ne mérite pas d'être lancée avec Fable, mais que tu la lancerais avec Opus, dans ce
  cas-là, est-ce qu'elle mérite d'être lancée avec Astra? Puisque pour moi, Astra et Fable sont du même niveau. Opus
  est d'un niveau un peu plus en dessous»; he adds that Opus can serve very mechanical studies. 06:53, an objection to
  the rule of 2026-11-26 (an Opus study with Fable and Astra beside it), not an answer: «on met plus de poids sur des
  agents d'Anthropic que sur des agents d'OpenAI, mais en même temps avoir que deux études, ça veut dire n'avoir que
  deux points de vue et c'est compliqué de départager». 09:01, an answer, to the integrator's option B after its
  arguments and counter-arguments of 08:59: «OK pour B du coup». Decided: a structural or design choice gets Fable and
  Astra in parallel, blind to each other; on a disagreement that matters, the integrator checks claims against the code
  and sources with authors hidden, then a short pass (Opus, for example) on that point only; Pierre decides. A
  mechanical study gets Opus or a lighter model, no Astra. Replaces "beside the Opus 5.5 study, never instead of it"
  for these choices. Applied: docs/INTEGRATOR.md, the model table and the paragraphs on models, Fable and Astra.
- **06:17 and 08:47, the Drive folder layout and who writes to it (REE-313).** 06:17, with the small points above:
  «Il faut faire des réorganisations au besoin. Les dossiers, organiser ce drive correctement». The integrator decided
  the layout from it (Studies, Reviews, Handovers, External drafts, Archive, the guide at the root) and the naming rule
  `REE-<id> — <topic> — <kind or neutral alias> — YYYY-MM-DD`: easy to correct. 08:47, on the integrator finding that
  subagents' Drive writes raise a permission prompt for him: «tu peux le faire, oui, à la place d'un sous-agent, et ça
  rentre dans les exceptions», so the main session makes the Drive writes. Also found that day: Claude's connector moves
  only files it created. Applied: docs/INTEGRATOR.md, Drive Reef_ID entry.

## 2026-11-30

- **11:28, a player's own delete that empties the last admin or manager seat (#1554's Q-b, REE-31).** With no standby
  left, the delete goes through: «Oui, c'est ça, le jeton d'admin, de toute façon, il peut toujours retrouver le poste.
  Donc, au pire des cas, la personne qui a les droits d'accès en écriture sur le repo a les droits d'accès. Donc, on
  peut laisser passer en mettant plein d'alertes.» Decided: never trapped wins over never empty; the `vacant` case also
  writes a line in the sheet's Alerts tab, beside its Audit row and Deploy log line, and the integrator reports it in the
  morning and evening summaries. Applied: #1554 (`tools/sync/Code.gs` rightsWrite_, `docs/SECURITY.md`,
  `docs/spec/sync.md`, `docs/decisions/2026-11-21-groups-by-scope.md`).
- **11:29, what "one write" means (#1554's Q-a, REE-31).** At 11:28 he asked first for the arguments («C'est quoi les
  arguments pour A et c'est quoi les arguments pour B?»), given in chat: (a) the minimal scope, already built and
  tested, under the lock, against a window of a few milliseconds if the script is killed between the two writes; (b)
  atomic, against the Sheets advanced service's access to every spreadsheet, a new authorisation and a rewrite. His
  answer: «ok pour (a)». Decided: the compensating write as built (the change, then its Audit rows in one `setValues`,
  the change taken back if the rows fail), keeping `spreadsheets.currentonly`. Applied: #1554
  (`docs/decisions/2026-11-21-groups-by-scope.md`; no code change).
The three blocking questions of the evening summary of 2026-11-29 16:29 on quality control (REE-357), and the build
order. The 09:41 answers are quoted from the REE-357 comment of that time; the 09:43 one from the integrator's brief.

- **09:41, the Reviews set file, the round, a field under its threshold (REE-357).** (1) The set-file format is the
  integrator's call, told to him (proposed at 2026-11-29 14:18, after he asked why it was his decision; the file stores
  each item's lane, weight, kind of check, decision id and judge configuration): «ok». (2) About 20 items a round, mostly
  hard cases chosen to hunt errors, plus a few drawn at random with known weights so an error rate and a drift can be
  estimated: «ok» (the integrator's reading of R7's «Pas au hasard du tout» of 2026-11-26 is that it refuses unweighted
  haphazard picks, not a weighted draw; his «ok» accepts the recommendation that rested on it). (3) When agreement on a
  field falls under its threshold, flag only for now; the coral auto-sort is not switched off: «ok». Applied: #1659 (the
  set-file format, docs/spec/reviews.md); the round's draw and the thresholds go to the later Reviews PRs (REE-357).
- **09:43, the order (REE-357, REE-252).** To the comparison's recommendation, the Reviews page first, opened with «What
  makes a 5» and gold set 2: «ok». Applied: #1659 (docs/decisions/2026-11-30-reviews-page.md).

## 2026-12-01

- **13:15, the app's own move of old ids, kept for good (REE-256, the plan's §5, option 1).** To the one question of the
  one id scheme plan beyond his answers (docs/reviews/2026-11-23-one-id-scheme.md §5: the sheet translates old ids on
  receipt for good, and the app moves the old ids it finds in its own storage at every start, through the same alias
  tables, with no end date; options 2 and 3 were the sheet alone, and the app's move for a set time): «ok» to option 1,
  both for good. Decided then: the named exception to rule W3's "no permanent dual read", for the unit ids of every
  subject switched to the scheme. Replaced at 13:48 by the next entry; the sheet's side of it stands. Applied: the plan's
  §5 (docs/reviews/2026-11-23-one-id-scheme.md), for the sheet's side.
- **13:48, the app's own move of old ids, once (REE-256, the plan's §5; REE-369), replacing the 13:15 entry.** Pierre
  changed his answer to the option that follows rule W3: «oui» to the app moving the ids stored on the device once, at
  start-up, and then no longer reading the old form: a one-time migration like `migrateRoutes` (marked done, never read
  again; no permanent dual read on the device). Decided: the device's move is once per subject switched to the scheme;
  the sheet still translates the old ids it receives, for good (2026-11-27 ~08:43, «oui», unchanged). A phone that has
  not moved its ids and meets the new app moves them at its first start. Applied: the plan's §5 (both entries), the sea
  slugs' switch (REE-256 step 6a: `sync.js` `storesIn`, `app.js` `unitsRenamed`, marked in `reefid-ids-moved`).
- **11:16-11:18, Matrix in the Lab: no answer before the fourth link (REE-67, REE-7).** After trying the prototype:
  «ce qui me gêne, c'est qu'on donne la réponse dès le premier clic. Pour moi il faut attendre que la personne ait fait
  les 4 clics. Donc potentiellement avec 4 couleurs différentes d'ailleurs pour montrer les liens avant de dire si c'est
  bon ou si c'est pas bon, parce que sinon en fait la difficulté diminue au fur et à mesure qu'on répond». Decided: the
  per-pair feedback agreed in Q321 is replaced, in the Lab prototype: each link shows in its own colour, nothing is
  judged until the fourth link, then the round says which links are right and wrong. Applied: #1677
  (docs/decisions/2026-11-30-matrix-four-links.md, which amends 2026-11-19-matrix-lab.md; `proto/matrixgame.js`). The
  main quiz is untouched; Matrix does not graduate (U13).

## 2026-12-01

- **13:36, launching it (REE-67).** To launching the build of the entry above (2026-11-30, 11:16-11:18) now: «ok».
  Applied: #1677.

## 2026-12-01

- **13:42 and 13:45, the corals' addresses take the `coral/` prefix, and no old bare address is read (REE-256).** At
  13:42, on the corals' addresses having no subject prefix when the fish's and the sea slugs' have one: «URLs????».
  At 13:45, on keeping the old bare addresses working beside the new ones: «Non !!!!!!!!!! C'est pas la règle !!!!!!
  Tu veux toujours faire une exception et c'est justement pour ça qu'il y a une règle!!!!!!!!!!! En alpha on s'en fout de
  perdre des anciens liens !!!!!!!!!!!!!!!!!», and on when: «Si, maintenant !». Decided: every subject has its prefix,
  the corals' too (`#coral/practice/quiz`, `#coral/learn/genus/Acropora`, the admin's `#coral/inbox/todo/reports`); an
  old address with no prefix opens no coral page (rule W3: no redirect, no alias, no exception) and lands where any
  unknown address lands, the section's own page, with no error; built now. Amends the "Addresses stay as they are" of
  the one-id-scheme plan (§2.1, 2026-11-23). Applied: REE-256's PR (core `SUBJECTS` `hash`, `routeIn`, the admin's
  address prefix, docs/spec/front-end.md "Addresses and routing", docs/reviews/2026-11-23-one-id-scheme.md §2.1).
- **19:58, rule L8 and answer speed (REE-147).** On why L8 forbids time: «Cette règle, elle était là pour éviter […]
  une situation à la Duolingo où on cherche à faire à valoriser le fait que les gens reviennent. […] pour l'instant, il
  faut qu'effectivement, on puisse reformuler la question, la règle, et permettre ce genre de défi basé sur la vitesse.
  En sachant que, comme ce sont des défis basés sur la vitesse, et des modes de jeu basés sur la vitesse, ils doivent
  forcément être traités de manière un petit peu différente, notamment sur les calculs, la calcul difficulté, et puis
  surtout sur ce qu'on en tire comme conclusion derrière.» Decided: L8 forbids rewarding time spent or days played;
  answer speed is not "time spent", so a speed challenge or speed game mode is allowed, treated apart in the difficulty
  computation and in what is concluded from its answers (kept apart from the response-time signal, REE-16). L1 is
  unchanged. Applied: rules/learning.md L8, REE-147, #1682.
- **19:58, typed answers keyed on each unit's ability (REE-191).** On the studies' first trial: «je suis d'accord avec
  un essai automatique réversible. C'est une bonne idée.» Decided: the typed-answers trial keyed on each unit's ability
  runs automatically and is reversible (option 1a of study B, a2 of study A; not the opt-in first of the outside
  review). Applied: REE-191.
- **19:58, the placement test is built now (REE-112).** On why it waits for 50 calibration photos: «Pourquoi on attend?
  [...] il y a de quoi déjà fabriquer un premier test, même s'il est imparfait, mais il y a de quoi fabriquer un
  premier test, qu'il soit explicite ou caché de toute façon. Donc si tu attends une réponse de ma part, oui, on peut
  abaisser l'objectif à 10 réponses par photo.» Decided: a first, imperfect placement test is built now from the
  difficulty already estimated; the calibration target drops to 10 answers a photo if anything still waits on it.
  Replaces the data gate of 2026-11-18. Applied: REE-112.
Words recovered through REE-307. The archived integrator sessions quoted them from their own transcripts, with the
transcripts' Manila times, in their reports on Linear REE-307 of 2026-11-26. They add his words to earlier entries and
correct those entries' times; they decide nothing new, and the earlier entries stay as written. A player's pseudonym and
his remarks that answer no question are left out (the report keeps them).

- **Recovered words, 2026-11-09 13:54, Q324-Q328.** «Question 325, ok pour tes recommandations. Question 324, ok, pour
  refaire les simulations en ajoutant les faits. Question 326, ok pour toutes tes recommandations. Question 327, ok pour
  toutes tes recommandations. Question 328. En fait, je crois que je préfère juste l'emoji feuille. Avec les deux
  petites feuilles. Du coup, bah, il faut juste que moi je prenne l'emoji avec les petites feuilles et que j'empêche
  tous les autres joueurs d'utiliser la même chose.» One message: the entries of 2026-11-09 "14:05, Q325", "14:05,
  Q328", "14:35, Q326", "14:35, Q327" and "Q324" were all answered at 13:54. Applied: #826, #829, #830, #831, #832,
  #835, #836, #844, #845.
- **Recovered words, 2026-11-09 14:20, Q328 corrected.** «L'emoji, ça fait pas partie de mon nom d'utilisateur. C'est
  pour moi. Tu le rattaches à mon indicatif de joueur en tant qu'admin unique et seul, et tu me rajoutes l'emoji à la
  fin. Me fais pas me reconnecter sur tous mes devices, et de toute façon ne me fais pas devoir rentrer un username avec
  l'emoji […] Donc il faut que ça soit rajouté en plus, pas facilement, automatiquement». Decides: the 🌱 is added to his
  name automatically, tied to his player handle as the only admin; his username is unchanged and he signs in again
  nowhere. Amends "14:05, Q328" of 2026-11-09. Applied: #841, #845.
- **Recovered words, 2026-11-09 14:22-14:26, Q329, Q330.** 14:22: «Question 329, ok pour ta recommandation. Pour la
  question 330, ok, pour la règle D9, l'exception pour les joueurs qui avaient joué avant que la feuille n'enregistre un
  sujet, non. Soit on a réussi à récupérer ce qu'ils avaient écrit, joué, et on l'a enregistré dans la feuille, soit on
  dégage ces réponses qui ne sont pas dans le journal. Donc, Non, les progrès poissons, ils peuvent reculer. […] On
  recalcule. Si les progrès ont besoin d'être recalculés, on les recalcule et on met à jour partout. Et sans prévenir.
  […] il faut juste mettre à jour le calcul et puis basta, on va pas faire un message d'excuse à chaque fois.» 14:26:
  «Oui, on a dit qu'on remettait à jour les progrès sans envoyer de carte d'excuses. On remet à jour tout le monde. Vu
  que de toute façon, maintenant, on se base sur ce qui est dans la feuille comme faisant foi». The entries "14:45,
  Q329" and "14:45, Q330" of 2026-11-09 were answered at 14:22. Applied: #837, #840, #842, #845, rules/sheet.md D9.
- **Recovered words, 2026-11-09 14:57-16:13, Q331, Q332, Q333.** 14:57, Q331: «Sinon, les textes, oui, ok pour les
  textes» (his question on Razorfish in the same message is a question, not an answer). Q332, same message: «c'est pas
  moi qui dit qu'un genre masqué comme appris perd cette marque à cause d'un calcul ne doit jamais disparaître en
  silence. C'est un agent qui a réécrit ça. […] Non, pour l'instant, on va supprimer. On la supprime aussi. Donc on
  supprime tout. Là, on rend tout silencieux pour l'instant.» 14:59, Q333: «Donc, question 333, oui, a priori, c'est ce
  que tu sembles lui proposer, c'est la version stricte.» 15:00: «On va pas pénaliser quelqu'un qui connaît justement le
  nom du genre, voire le nom de l'espèce. Mais par contre, il faut pénaliser les erreurs.» 16:13: «Platax Batavianus, ça
  doit pas être compté juste pour toutes les photos de Spadefish. Si la règle elle est la même partout, ça compte juste
  pour une photo de son espèce ou de son genre.» The entries "15:40, Q332" and the "~15:45" of Q319, Q331 and Q333
  (2026-11-09) were answered at 14:57 and 14:59. Applied: #834, #840, #845, #953, #954, rules/sheet.md D6.
- **Recovered words, 2026-11-09 13:58-14:03, PRs on main.** 13:58: «On fait des PR. On ne change pas une branche par par
  main. Je suis pas d'accord. On fait des PR sur main. Tu te débrouilles, tu fais proprement les choses.» 14:03: «Ne
  crée pas des situations qui vont créer des conflits au moment du merge». Adds his words and time to "PRs on main, one
  topic at a time" of 2026-11-09. Applied: rules/ship.md W27 (#843, #845).
- **Recovered words, 2026-11-09 16:08, Q334.** «Et pour 798, oui, il faut pousser, il faut... Comme tu as mélangé trop
  de choses dans une pull request, ben maintenant c'est le bordel. Donc il faut merger ce qui peut l'être et séparer ce
  qui doit être séparé. Et quitte à avoir une pull request qui est retravaillée derrière, mais de manière séparément.»
  The entry "16:10, Q334" of 2026-11-09 was answered at 16:08. Applied: #798, #1078, #845.
- **Recovered words, 2026-11-09 16:18-16:19, Q335 and Rule 0.** 16:18: «Ok, on va la fermer sans fusionner, mais par
  contre, il faut garder l'idée dans roadmap. Et par contre, il faut fusionner ce qui peut l'être s'il y a eu des
  corrections […] il faut garder une forme de résumé de ce qu'on a fait avec cette PR pour qu'on n'ait pas, qu'on la
  refasse pas à chaque fois.» 16:19, on Rule 0: «La règle à 16h30, c'est on n'ouvre plus de nouveaux trucs. […] si les
  questions elles visent à clôturer des sujets qui sont en cours, tu as le droit de me poser des nouvelles questions.»
  The entry "16:25, Q335" of 2026-11-09 was answered at 16:18; "Rule 0, read right" was changed on 2026-11-15, as that
  entry says. Applied: #844, #845; AGENTS.md Rule 0 (#845).
- **Recovered words, 2026-11-09 16:38, Q336.** «Question 336, OK pour la formulation.» The entry "16:50, Q336" of
  2026-11-09 was answered at 16:38. Applied: #839, #846, #845.
- **Recovered words, 2026-11-19 05:06, #1121's two CodeQL alerts.** «Ok, bah du coup tu notes que on prendra l'option
  1.» Option 1: fix the code (the photo address told by its parsed URL's host, `new URL(u).hostname`) rather than
  dismiss the two "incomplete URL substring sanitization" alerts on `core.js` `photoFallback` and `photoRetry`, as
  #1121's comment of 2026-11-19 05:06 Manila records. Applied: #1187, #1121.
- **Recovered words, 2026-11-19 05:13, Q412.** «Ok, pour la question 412, on peut merger tel quel.» Adds his words to
  "05:13, Q412" of 2026-11-19. Applied: #1130.
- **Recovered words, 2026-11-19 05:17, who writes the handover.** «Non, mets à jour toi le statut, c'est à toi de faire
  la passation, pas à moi.» A no: the integrator updates STATUS and writes the handover, not Pierre. The report gives
  the topic (handovers), not the question it answered. Applied: no doc change (docs/INTEGRATOR.md "Habits", a handover
  about every 90 minutes, already has the integrator refresh STATUS).
- **13:20, a colony identified on iNat is in the game whatever its growth form (REE-366).** On the Colony photos left
  out of the game because their growth form is "form not visible" (`x`) in a genus with several IMR growth forms:
  «Et surtout, si la colonie a été identifiée sur iNat elle devrait être dans notre jeu!!!! La littérature scientifique a
  déjà établie que la forme de croissance était un mauvais indicateur pour un genre. A la limite qu'on ne le mette pas
  dans la clé d'identification ok, mais dans le jeu elles doivent y être. Le (mauvais) jugement de nos agents ne doit
  pas empêcher une observation d'être présente sur ce critère». Every usable colony photo is in the game, `x` included,
  whatever the genus's forms (the single-form exception, no longer needed, goes with the rule); the form still
  illustrates a form where it is shown as one (the Coral ID Key and Coral Finder boxes, the same-form pairing of the
  quiz's mix-up photos: `x` matches nothing). The calibration set (`tools/calibset.js`) is a selection, not presence, and
  keeps excluding `x`. Applied: REE-366 (`model.js` photoSet, photoAny and examPics; `admin.js` `gamePool`;
  `tools/fetch_local.py` `colonies()`; `docs/spec/photos.md`; `docs/LEARNING.md` "Views"; `tests/genera.test.js`).
- **15:47, REE-362's comparison (A = Fable, B = Astra): naming credit only where the player names something.** «ok» to
  (c): on the formats where the player names nothing (Same or different?, Odd one out, Life stages) only the pair is
  credited now; a unit's naming credit comes only if the real log later shows it helps. Odd one out's target unit then
  does not change scoring. Applied: REE-362.
- **15:47, a false alarm needs a name given: exception or general rule?** Pierre asked: «A ton avis? Est-ce que mon ok
  doit s'appliquer comme une exception ou comme un fonctionnement général?» The integrator's answer: general, by L2's
  own definition (a false alarm needs the player to have given B's name, so an answer that names nothing is never one,
  on any unit, in every format, present and future); the integrator's call, applying an existing rule (AGENTS.md "The
  rules"). Applied: rules/learning.md L2 (one clarifying sentence), REE-362, #1678.
- **15:47, REE-362: a Matrix per-link weight below 1.** «ok» to a Matrix per-link weight below 1, about 0.74, as a
  starting value. Applied: REE-362.
- **19:43, REE-362's comparison, decision 7: the log's shape (A = Fable, B = Astra).** «je suis assez d'accord avec
  Fable pour le coup, c'est-à-dire une ligne par réponse avec une identification de groupe commun à la partie. À mon
  avis, ça sera plus simple à analyser.» Decided: (a), one Answers row per response with a group id shared by the round.
  Applied: REE-362, docs/reviews/2026-12-01-compound-formats-plan.md, #1681.
- **19:43, REE-362's comparison, decision 8: an observation phase that counts nothing.** «ok pour une phase observée
  sans compter, il faudra quand même que ça soit pas très long cette phase, donc il faut très rapidement qu'on confronte
  ce qu'on aurait calculé avec la réalité, et donc pour calibrer assez rapidement les jeux, quitte à les mettre en,
  vraiment en activité, en circulation, même pas très bien calibré, mais à un moment donné ça serait quand même bien
  qu'ils puissent contribuer réellement au calcul des progrès, des difficultés et tout ça, mais donc pour l'instant oui,
  on peut observer sans compter. Au maximum, on se donne une semaine.» Decided: a separate observe-only route that moves
  nothing in progress, exams, marks, runs, false-alarm counts or variant groups, one week at most after a format goes
  live; then predicted and real success are compared and the format counts, even roughly calibrated (the integrator's
  reading, REE-362 comment of 19:43). Applied: REE-362, docs/reviews/2026-12-01-compound-formats-plan.md, #1681.
- **19:43, REE-362's comparison, decision 5: when Life stages appears.** «Dans un monde idéal, en fait, j'aimerais juste
  que les questions de Live Stages aient une difficulté calculée et que, en fait, elles commencent à apparaître lorsque la
  difficulté correspond à ce qui est permissible pour le joueur. […] En pratique, oui, il faudra peut-être mettre des
  seuils, surtout au début, mais il ne faut pas que ça soit des seuils qui soient quand même trop contraignants […] je
  préférais que au début on montre le jeu à des joueurs qui sont un peu moins forts, quitte à ce qu'ils se plantent de
  temps en temps […] Parce que si on met des seuils trop hauts, trop contraignants, ben en fait personne ne va jamais
  vraiment y jouer. […] pourquoi pas aussi, pour ce jeu aussi, hein, être plutôt dans une phase de observer sans compter,
  où en fait on les pénalise pas pour des erreurs dans ce mode de jeu, mais au moins on commence à avoir des vrais
  retours.» Decided (the integrator's reading, REE-362 comment of 19:43): neither study's hard gate; Life stages goes
  through the engine's ordinary difficulty targeting (its computed difficulty against the player's level), with at most
  a permissive starting gate, observe-only first like the other formats. Applied: REE-362,
  docs/reviews/2026-12-01-compound-formats-plan.md, #1681.
- **19:49, REE-362's comparison, decision 9: the share of the quiz.** «ok pour l'instant, 5% par mode, un plafond à 30%
  comme valeur de départ.» Decided: each format at 0.05 in the contrast slot, the slot capped at 0.30, both starting
  values. His view on the longer term, recorded as a view, not a rule: «À mon avis, à terme, il faudra que la diversité
  soit plus importante que ça. Ce que tu appelles les questions normales, c'est juste un mode de jeu parmi d'autres, à mon
  sens. Ce qui risque de changer beaucoup, c'est que les difficultés a priori des modes de jeu sont pas forcément les
  mêmes, et donc forcément il y a des modes de jeu qui sont plus faciles que d'autres et donc qui arriveront plus
  rapidement au début que d'autres modes de jeu potentiellement plus difficiles et qui arriveront plus tard.» Applied:
  REE-362, docs/reviews/2026-12-01-compound-formats-plan.md, #1681.
- **19:49, REE-362's comparison, decisions 6 and 10: the prior's form and the starting values.** «je suis d'accord avec
  ta recommandation, c'est-à-dire qu'on applique la méthode de Fable, mais on calcule et on enregistre aussi celle
  d'Astra, et comme ça on verra à l'observation en réalité ce que ça va donner, et laquelle est la plus pertinente. Bonne
  idée.» Decided: Fable's product over the photos decides; Astra's role-weighted mean is computed and logged beside it;
  the observation week compares them on the real log; every value (the Matrix forced miss at half, the Life stages
  gate's threshold, Astra's −ln 2 and role halves, the shares) stays a starting value. Applied: REE-362,
  docs/reviews/2026-12-01-compound-formats-plan.md, #1681.
- **19:49, REE-362's comparison, decision 4: Down the tree (rule U13).** «pour down the tree, je vais suivre ta
  recommandation». Decided (the recommendation he followed, as the REE-362 comment of 19:49 reads it): Down the tree
  graduates into the quiz, with Astra's levels (depth and name form chosen by the engine, each step weighing at most
  1/depth), one Answers row per step, through the observe-only week like the others. Applied: REE-362,
  docs/reviews/2026-12-01-compound-formats-plan.md, #1681.

## 2026-12-02

- **05:35, the gate floor's three days (REE-256).** «il faut changer cette règle sur la vérification de la version du
  script. Ça n'a aucun sens d'attendre 3 jours. Donc oui, tu vas faire ta recommandation.» Decided (the recommendation he
  followed): the floor `SHEET_FLOOR` is a script version confirmed live, meaning the sheet's Deploy log shows its deploy
  and a serving check OK (#1630's check), not one merged three days before; the three days came from an agent (#1076,
  architecture review 2026-11-18 R3), never from Pierre. No test or tool checked the three days. Applied: REE-256,
  `core/rules.js` (the floor's comment), `docs/spec/sync.md`, #1686.
- **07:28, REE-374's comparison, decision 2: the hold reads the full prediction.** «2 oui» (his answer «1 oui, 2 oui, 3
  ok, 4 oui, 5 ok» to the five numbered decisions of the comparison, as the REE-374 comment of 07:28 records them).
  Decided: the opening hold sums each answer's full prediction, the logged `e` with its format offset `o`, on the device
  and in the sheet's `hold_`, now (sheet gate and changes file, rules D3 and D4). Decisions 1, 3, 4 and 5 are other
  issues. Applied: REE-376, `core/elo.js` `holdE`, `model.js` `holdRead`, `tools/sync/Code.gs` `hold_`,
  `docs/LEARNING.md`, `docs/spec/sync.md`.
- **15:12, rule W27 by part (REE-284; on the integrator's proposal of 15:11).** «ok pour la règle W27 par partie, et
  relance le découpage». Decided (the proposal he approved): the shared core counts part by part, each `core/*.js` file
  its own lane; `core.js` and the copy embedded in `Code.gs` are generated, so a conflict on them is resolved by
  regenerating them (`python3 tools/sync_core.py --fix`), not by holding the lane; the sheet script `VERSION` stays one
  at a time, assigned at merge (`tools/queue/seqver.sh`). The second half, the split restarting (`model.js`, `quiz.js`,
  `app.js`), is REE-284's own work, not this entry's. Applied: rules/ship.md W27, tools/queue (`uptodate.sh`,
  `assignver.sh`, `resolve_gs.py`), docs/decisions/2026-12-02-w27-by-part.md, #1711.

## 2026-12-03

- **07:49, the species' group exam and rule L9 (REE-27, step 2).** «ok» to B (REE-27 comment of 07:49). Decided: rule
  L9 is kept for the group exam: a group passes only once at least 2 of its exam answers were typed and right, which
  adds a few questions for some groups (option A, amending L9 for the group exam, is not taken). Applied: REE-27, #1726
  (amended to B); rule L9 unchanged.
- **08:05-08:07, the corals' judged ease (REE-386).** «Du coup ça serait quoi la grille? Les critères de photographie
  sont les même non?», then «ok». Decided (what he said «ok» to, as REE-386's description records it): coral photos get
  the same judged ease 1-5 as fish and sea slugs, with the nine criteria of REE-275's "What makes a 5"; two of them, the
  reference pose and the key characters, follow the subject and the view. The corals' quality 1-3 and the parity
  exception in `tests/subjects_parity.test.js` go. Applied: REE-386 (the rubric PR and the judging pass to come; the
  pass over more than 100 photos still needs his P7 OK with the count).
- **08:07, the Publish summary's layout (REE-356).** «En pratique je ne vais probablement quasiment jamais lire en
  détail. C'est juste en passant que je vais pouvoir identifier des erreurs. Dans tous les cas c'est pas une
  fonctionnalité hyper critique». Decided: #1730's layout goes as built, one line per change, removals first, 8 per kind
  then "and N more"; no per-line opt-out (Cancel and fixing the draft stay the way); the grouping by unit above 8 is not
  built. Applied: REE-356, #1730.
- **08:27, REE-284's open points 1 to 4 (the French dossier).** As the REE-284 comment of 08:27 records them:
  1. The credential for accounts that hold rights: «ok» to A. The name and code stay (Q423), hardened: a salt per
     account, a slow hash, and a wrong code never locks the name for everyone. Applied: REE-284; REE-31 steps 2 and 3.
  2. The offline guarantee: «ok. Normalement tout le monde joue en ligne en pratique», A. The 2,000-answer cap stays;
     the player is warned before it is reached, and nothing is lost silently. Applied: REE-284.
  3. A lockfile for the CI tools: «ok. Il faut pas que ça empêche de les mettre à jour toutefois», A, with his
     condition: the lockfile must not stop the tools from being updated. No bundler now. Applied: rules/ship.md W12
     (the line on `package.json`, for this lockfile only), #1748; the lockfile itself is a later PR.
  4. The content-pack format: «ok», B: wait for a second organisation or a decision that needs it. Applied: REE-284.
- **08:31, REE-284's open point 5.** «oui» to C (REE-284 comment of 08:31): a fork against a hosted service waits until
  an organisation asks. The order of REE-31 and REE-172 is the integrator's call (he asked «Pourquoi tu me demandes en
  mode auto?»): REE-31 now, REE-172 after. Applied: REE-284.
- **08:34, when a cut part becomes a W27 lane (REE-380, Q1 of the comparison of 08:35).** «ok» to Q1 as recommended.
  Decided: (a) the parts of the sheet script's own code are each a lane as soon as their byte-identical cut merges; (b)
  a part of `model.js`, `quiz.js`, `app.js` or `sync.js` becomes its own lane only once it takes its subject explicitly
  and a test with several subjects covers its boundary; until then those files keep one lane each. Applied: rules/ship.md
  W27, docs/decisions/2026-12-03-w27-cut-part-lanes.md, #1748.
- **09:06, the project's state lives in Linear; STATUS keeps only what Linear cannot hold (REE-389).** Asked: «on
  adopte REE-389 avec les ajustements d'Astra ?», the integrator recommending yes. «ok». Decided: REE-389's proposal
  (STATUS keeps the work mode, the link to Project Home and the session's resume notes, with no Now, Next, Questions
  or Hands section and no rewrite at each sweep; the integrator works from the Linear views; nothing meant to last
  lives only in a scratchpad) with Astra's adjustments (its outside view on REE-389, 2026-12-03 08:57): each issue is
  updated when its work changes; a question goes to its issue with the Decision for Pierre label, and his answer is
  recorded there and the label removed; the check-in only looks for gaps between Linear, the agents and the PRs; the
  handover issue holds the order to resume in; both summaries stay, in French, built from the issues, the PRs and the
  agents' actual activity; a local draft is fine while writing, and once a dossier serves a decision or a handover its
  issue links to it; `tools/night.py` and `tools/answers_check.py` follow. The last question number and the dates of
  the last reports and events check and of the last summary stay in STATUS (the integrator's call, said in the
  question). The start order moves from STATUS "Next" to the handover issue (2026-11-26, 18:26-18:29), and STATUS is
  no longer refreshed with each sweep (2026-11-26, 06:28). Closes after a real handover, one week on. Applied:
  AGENTS.md, docs/INTEGRATOR.md, tools/checkin.md, docs/HANDOVER.md, docs/STATUS.md, tools/night.py,
  tools/answers_check.py, docs/decisions/2026-12-03-project-state-in-linear.md, Linear REE-389, #1747.
- **10:43, the corals' judging pass (REE-386; the P7 request for 1,663 photos).** «Oui, plutôt», to the integrator's
  question «je lance la passe de jugement sur les coraux en jeu ?» (as the REE-386 comment of 10:43 records it). Decided
  (the recommendation he followed): a calibration batch of about 150 photos first, compared with his quality 1-3, which
  981 of the photos carry; if it fits, the rest in 3 or 4 batches of at most 400. It runs once the rubric has merged, and
  its agreement with his quality 1-3 is reported to him with the numbers before the other batches start. It adds to the
  08:05-08:07 entry above (the grid), whose rubric it judges on. Applied: REE-386, the rubric PR #1749
  (`judging/GRID.md`, `judging/BRIEF.md` "Ease: 1 to 5", `tools/fish_judge.py` `RUBRICS`,
  `docs/decisions/2026-12-03-coral-ease-grid.md`); the passes are their own PRs under rule P7.

## 2026-12-04

- **15:24, mode pilote (REE-312).** To the new integrator session: «You are the new integrator, in pilot mode for
  now». Decided: the work mode is pilote (docs/INTEGRATOR.md "Work modes"), until Pierre switches it; it replaces the
  mode auto of 2026-12-01 13:48. Applied: the git-ignored `.claude/work-mode` (`tools/mode.py`, the mode's home since
  #1801; no STATUS line), Linear REE-312.
- **15:33, the `release` ruleset (REE-72).** To the integrator's proposal «REE-72 : un ruleset sur la branche release»:
  «Existe déjà....». Checked by the integrator through the GitHub REST API (2026-12-04): a ruleset "release" on
  `refs/heads/release`, active, with the rules `deletion` and `non_fast_forward`, as `main`'s; this is the ruleset he
  reported done on 2026-11-27 10:53 («fait»). Not decided by this answer: the narrower ruleset that would restrict
  updates of `release` to the merge identity, which stays open in docs/SECURITY.md. Applied: docs/SECURITY.md,
  docs/HANDOVER.md "Protect main" item 3, Linear REE-72.
- **15:33, Q459 (REE-229, P2a after its one-week trial: option 2).** «ok» to the integrator's recommendation, option 2
  of the day-7 report (REE-229 comment of 2026-12-03 23:38 UTC). Decided: for agents that open a PR, the agent builds,
  tests, opens a ready PR, asks `@codex review` and hands back at once; the integrator resumes the same agent
  (`SendMessage`) on a finding, a red check or a conflict, and names a replacement from the issue, PR and head only if
  the agent cannot be resumed; subagents still never merge and every merge gate is unchanged. With two additions: (a)
  the queue's skip and a red train are the notice, and the integrator sends each to the author at the same check-in;
  (b) each resume and each replacement gets one line on the issue. It ends the trial of 2026-11-26 17:40 (integrator's
  reading). Applied:
  AGENTS.md "Working mode", docs/INTEGRATOR.md "Habits", tools/agent-brief.md "Push and review" and "Report",
  docs/decisions/2026-12-04-hand-back-at-pr-open.md, Linear REE-229.
- **15:33, Q460 (REE-31 step 3: the storage and the migration of roles and assignments).** «ok» to the recommendations
  of the REE-31 comment of 2026-12-04 02:34 UTC (10:35 Manila). Decided: Q1 (A), two new tabs, `Role defs` (Role id,
  Name, Rights, Added) and `Assignments` (Group or Account, Role, Scope, Since, Code hash), the old Rights column and
  the Roles tab's rows kept and read by nothing; Q2 (A), the admin list stays in the Roles tab, apart from roles; Q3,
  Manager is fixed (not editable or deletable), and a group holding `grant` without exactly Manager's rights is
  migrated to a normal role with its exact rights; Q5b, yes, a role may be given to one person, with Audit rows; Q7,
  the migration writes the Audit rows `role <id> (migration)`, `assign <role> <holder> (migration)` and one
  `snapshot (migration)` per account holding a right. Q4, Q5a and Q6 stay the integrator's calls as that comment
  writes them. Applied: docs/decisions/2026-11-26-roles-groups-assignments.md (amendment), Linear REE-31; the build of
  step 3 is proposed to him in mode pilote before it starts.
- **15:33, Q461 (REE-265, round 2 of the incremental state).** «ok» to (a′) one log with a send cursor instead of two
  copies, inside the blocks move, and (b′) the hold's fold over each save's own rows now, rather than with Q352, kept
  in a new tab (as recommended in #1776's note). Applied: Linear REE-265; the build is proposed to him in mode pilote
  before it starts.
- **15:33, the pilote proposal and the clean-up lists.** To the integrator's numbered pilote proposal of nine tasks:
  «ok». To the 17 branches with no PR: «A faire» (integrator's reading, as the REE-72 comment of 15:36 records it: an
  inventory of them now; a deletion comes back to him with the list). To the three outdated stack items: «A mettre à
  jour». To the docs past their size mark: «Probablement une grosse passe globale de nettoyage / homogénéisation à
  faire», an observation with "probablement", recorded as said and not a decision: no pass is decided or scheduled by
  it. Applied: no doc change (the integrator's launches in mode pilote, Linear REE-312 and REE-72).
- **18:35, wrong answers that keep coming back put the engine rewrite first (REE-374).** Source: REE-374 comment, his
  words on two more player reports. «j'ai eu 2 retours supplémentaires comme quoi les questions en fait sur lesquelles
  les gens se trompaient avaient tendance à revenir, et du coup c'était toujours les mêmes questions / photos qui
  revenaient. Et c'est d'autant plus embêtant quand les gens sont persuadés d'avoir raison» … «Donc ça met la priorité
  sur la refonte du moteur, et notamment ce fameux calcul de comment on choisit de présenter les questions aux joueurs.
  Donc ça serait bien de refaire un point complet sur toutes les issues qui sont liées à ça, et on va essayer de
  reprioriser la refonte du moteur sur ce point là.» Decides: the engine rewrite, and how questions are chosen, comes
  first; a full review of the linked issues. Applied: Linear REE-395 (the engine rewrite and its meta-study), REE-374.
- **21:04, the engine rewrite plan: points 1, 3 and 4, and the iNaturalist API (REE-395).** Source: REE-395 comment, on
  the study plan #1799. Point 1: «ok pour 3+7». Point 2: «je sais pas ce que c'est, mais je suis ta recommandation»
  (withdrawn by his 2026-12-05 06:25 words below). Point 3: «il faut pouvoir tout casser en fait. […] s'il faut élargir,
  on élargit. Il faut pas que les règles en place contraignent la réflexion. […] si on remet vraiment tout en jeu, il
  faut remettre tout en jeu, y compris les règles qui gèrent tout ça. Donc oui, on a le droit, les agents ont le droit
  de tout remettre en jeu.» Point 4: «moi j'ai jamais été fan d'un poids en dur comme ça, mais je vais quand même me
  ranger avec ta recommandation d'attendre la note provisoire de la sous-étude sur la mémoire». The API: «pour l'API de
  Inat, oui, bien sûr, on bascule en V2». Scope: the studies of the engine rewrite may question every rule, those rules
  included; the iNaturalist calls move to API v2. Applied: the study plan (#1799) and its studies (#1802 to #1810);
  the v2 switch (#1811); Linear REE-395.

## 2026-12-05

- **19:12, the per-player reserve never at the game's expense (REE-248, Q463).** «la réserve elle était calculée pour
  chaque joueur. C'est pas une réserve commune … La réserve ne doit jamais impacter le jeu. Si on n'a pas assez de
  photos, au moment de l'examen, on prendra des photos qui ont été peu vues.» A confirmation of the principle of option
  A of docs/reviews/2026-12-04-reserve-from-the-exams.md (chosen by the integrator, 2026-12-04 12:43): the reserve is
  per player, practice takes a species' reserved photos back once it has no other new photo of it, and an exam short of
  them takes the least seen. Q463 was posed but already settled by his words of 2026-11-23 19:23 (amended by none).
  Applied: docs/decisions/2026-12-05-reserve-take-back.md, docs/spec/reserve.md, docs/LEARNING.md "The reserve in the
  game" (the take-back, PR 1 of REE-248); the reserve's size is PR 2.
- **06:25, a study phase decides nothing before its results (REE-395).** Source: REE-395 comment. «tu me forces à
  prendre des décisions alors qu'on est dans une phase d'étude. Et donc, justement, le but, c'est de ne pas prendre de
  décision de suite, mais d'attendre le résultat des études pour prendre des décisions.» On the objective, his input
  and not a decision: «conceptuellement, le plaisir, ou fait plutôt l'apprentissage, il dépend du plaisir. […] il ne
  faut pas le définir de manière arbitraire et en dur comme une variable plaisir». Decides: no fork of the rewrite is
  settled before the synthesis of the studies; his 2026-12-04 21:04 point 2 is withdrawn. Applied: the synthesis
  (#1820); Linear REE-395.
- **06:27, cap the weight of missed photos now (REE-395).** Source: docs/decisions/2026-12-05-missed-photo-weight-cap.md
  (#1816). «pour plafonner le poids des photos ratées, oui, on peut faire ça de suite». Scope: the cap on the weight of
  a missed photo only. Applied: docs/decisions/2026-12-05-missed-photo-weight-cap.md (#1816); Linear REE-395.
- **06:35, stop guarding against losing rights (REE-395).** Source: #1813 and
  docs/decisions/2026-11-26-roles-groups-assignments.md. «Arrête d'anticiper des problèmes sur les droits qui
  n'existent pas. On s'en fout que le manager il désigne un successeur. […] on avait accepté que au pire des cas de
  toute façon il y a la personne ou les personnes qui ont le droit en écriture sur le repo qui peuvent de toute façon
  changer. Donc il faut arrêter de trouver des moyens d'essayer de faire en sorte qu'on ne perde pas les droits.»
  Scope: no successor mechanism for the manager role; anyone with write access to the repository can restore rights.
  Applied: docs/decisions/2026-11-26-roles-groups-assignments.md, docs/SECURITY.md (#1813); Linear REE-395.
- **06:48, a genus of two species, both at Dauin: a short, strong warning, thought first (REE-397).** Source: REE-397
  comment (mostly the integrator's summary; only the words in quotes are his). «attention, ce genre il a que 2
  espèces, et les 2 sont présentes à Dauin»; «sans pour autant le transformer en un papier de 10 000 lignes» … «simple
  et relativement court dans chacun des endroits» … «une sorte de warning assez fort, notamment parce qu'il y a plein
  de gens qui ont appris» … «à reconnaître Heliofungia basé sur la première espèce, et seulement la première espèce.»
  Scope: the Heliofungia warning, short in each place it shows; a reflection before a build. Applied: #1817 (closed),
  superseded by #1823; Linear REE-397.
- **06:51, warn early on genera with few species or a recent change (REE-398).** Source: REE-398 description. «quand on
  intègre des données de genre, des fiches et tout ça, d'avoir typiquement sur le genre, d'avoir le nombre d'espèces
  qui sont dans ce genre. Pour nous, de lever un warning assez tôt quand on identifie qu'il y a un genre qui a très peu
  d'espèces» … «Et encore plus si les espèces ont bougé récemment» … «je ne sais pas à quel moment dans le process» …
  «mais clairement c'est un truc qu'il faudra vraiment vérifier» … «il y a des gens qui ont forcément appris des choses
  qui sont pas complètement à jour, et donc il va y avoir des erreurs et des gens qui vont être frustrés parce qu'ils
  vont pas comprendre pourquoi ils font des erreurs.» Scope: a check to add to data intake; where in the process is
  left open. Applied: the study (#1819); Linear REE-398.
- **19:08, no merging of the studies before their synthesis (REE-395).** Source: REE-395 comment. «je suis même pas
  sûr qu'on doive en fait fusionner avant les synthèses des études» … «on fait une étude, on la fusionne, on fait une
  autre étude, on la fusionne, ensuite on les compare et on fusionne, et à chaque fois on a des trains de fusion et des
  tests» … «tout ça, ça sert à rien». Recorded as his view; the study merges were paused. Applied: the synthesis (#1820,
  #1822); Linear REE-395.

## 2026-12-07

- **14:05, Heliofungia's two species (REE-397, questions (a)-(d) of
  docs/reviews/2026-12-05-heliofungia-two-species.md).** (a) «ok»: storage B, one new optional genus field plus one
  "both at Dauin" line in the IMR instance's layer. (b) «ok»: T1, IMR's ID tips stay verbatim with our sourced line
  under them. (c) «oui!»: the warning replaces the decisive line on the feedback, plus a once-per-account card showing
  both species side by side (PR 2 of REE-397). (d) «oui»: the reading of Dauin's tips and the general tips confirmed.
  On the box: «Oui, et il faut aussi les photos des 2 espèces sur la fiche du coup. Une description en texte c'est pas
  très parlant, des photos c'est mieux»: the genus sheet's box shows one photo of each species beside its line.
  Applied: docs/decisions/2026-12-07-species-notes.md, docs/spec/data.md "Species notes", `tools/species_notes.json`
  (PR 1 of REE-397: the field, its writer, the sheet's box, the line under the tips, the plain sentence, `sum` and the
  Fungia pair line); the feedback and the card are PR 2.
- **14:09, no floor on enjoyment, and the engine rewrite is urgent (REE-395).** Source: REE-395 comment;
  docs/decisions/2026-12-07-bracket-served.md. Point 1: «pas de plancher sur le plaisir. De toute façon on ne saura pas
  l'estimer». The priority: «Cette refonte du moteur devrait être une priorité maintenant, parce que j'ai des RAs qui
  jouent tout les jours en ce moment, et leurs taux de réussite moyen ne sont pas ceux qu'on attend du moteur» …
  «quand je vois des dents de scie comme sur ce graphe, ça dit bien qu'on n'est pas très bon dans le choix des
  questions». Applied: #1825; Linear REE-395, REE-374 (the diagnosis).
- **14:16, both rules in shadow, and priors from what we know (REE-395).** Source: REE-395 comment. Point 8: «ok» to
  testing both rules in shadow and serving study B's bracket once the diagnosis supports it. Point 3: «Oui. De manière
  générale, en terme de conception, l'a priori des paramètres est basé sur les informations qu'on a. Si on a pas d'info
  pour estimer un paramètre, alors on l'évalue à zéro/aléatoire» … «dans ma tête je l'imagine un peu comme un
  processus bayesien, qui utilise des apriori, et dont on affine les paramètres au fur et à mesure qu'on a plus
  d'infos.» A question, not a decision: «Pour moi, les "Again" et les duels doivent être aussi tirés avec le même
  moteur global in fine non?» On the admin line: «On peut la recalculer?» Applied: #1824, #1825,
  docs/decisions/2026-12-07-bracket-served.md; Linear REE-395.
- **20:49, work through the rewrite PRs up to the tenth, in order, overnight (REE-395).** Source: REE-395 comment. «je
  valide le fait que tu travailles sur l'ensemble des PR jusqu'à la 10, du coup. Et probablement en les faisant une par
  une et dans l'ordre» … «les passer une par une, les unes après les autres pour valider et pour essayer d'avancer au
  maximum.» Applied: #1826 and the decision records of the rewrite; Linear REE-395.

## 2026-12-08

- **05:17, the multiple-testing correction of the engine rewrite's offline fit (REE-395, PR 5).** Pierre had raised
  that Holm's correction ignores the dependence between the tests: «les approches très naïves qui tiennent pas compte
  de la dépendance entre les variables … auront tendance à casser complètement les effets». On the integrator's
  proposal (Westfall and Young's step-down max-T over the fit's own sign-flip patterns of the players): «ok pour max-T,
  relance l'ajustement». Decides: within a family of levels (a subject's lineage ranks; its tags) the fit corrects by
  step-down max-T instead of Holm, and is run again. Applied: `tools/studies/ree395/rewrite-pr5/levelfit.py` `RULE`
  and `maxt`, its README, docs/reviews/2026-12-07-engine-rewrite-pr5-fit.md section 2.1 (no verdict changed).
- **05:14 and 05:16, rule W27 cuts a part to integrate it better, not to drop it (REE-399).** Source: REE-399
  description. 05:14: «c'est bien beau de dire qu'on retire des choses, mais normalement, la règle complète, c'est on
  retire pour pouvoir mieux l'intégrer par ailleurs» … «j'ai l'impression que tu t'en sers régulièrement pour justifier
  le fait de ne pas faire des choses» … «les fonctionnalités sont vidées de leur substance». 05:16: «c'est un vrai
  problème de travail et ça mérite une issue parce que c'est une règle qui est hyper importante et qui du coup est mal
  appliquée parce que tu l'avais juste gardée en tête partiellement». Applied: Linear REE-399 and its audit (REE-400 to
  REE-405).
- **05:21, build the photo memory, then switch both on (REE-395).** Source: REE-395 comment;
  docs/decisions/2026-12-08-photo-memory-part.md. «ok, construis la mémoire photo puis active les deux». Applied:
  docs/decisions/2026-12-08-photo-memory-part.md (#1834, #1846); Linear REE-395.
- **05:28, Elo, response time, first launch, sea slugs and four digits (REE-395).** Source: REE-395 comment. Elo, open:
  «est-ce qu'on utilise toujours le format des Elo» … «c'est quelque chose que les gens peuvent comprendre à peu près
  intuitivement» … «je suis ouvert à des modifications». Response time, a question: «je suis persuadé que le temps de
  réponse, c'est une information utile» … «est-ce qu'on a perdu ça complètement dans l'étude sur le moteur?» First
  launch: «si le moteur s'ajuste vite, dans ce cas là on peut très bien faire démarrer justement à des niveaux
  différents, toujours avec une grande incertitude». Sea slugs: «J'ai du mal à voir qu'est-ce qui justifierait de ne
  pas utiliser le nouveau moteur pour les limaces de mer». The selection record: «Pour la précision de l'enregistrement
  de la sélection, oui, on peut passer à 4 chiffres, oui. Je suis d'accord.» … «je suis pour qu'on enregistre autant
  d'informations que nécessaire à partir du moment où ça reste des chiffres significatifs». Applied: the amendment of
  docs/decisions/2026-12-07-selection-record-generator.md (#1839); docs/decisions/2026-12-08-player-state-switched-on.md
  (#1837, #1846); Linear REE-395, REE-406.
- **05:33, response time as a real dimension of the model (REE-406).** Source: REE-406 description. «je suis
  convaincu, absolument convaincu, que le temps de réponse est un signal important sur la capacité d'un joueur à
  reconnaître» … «une réponse où les gens ont mis longtemps ou ont même ouvert la photo par exemple a plus de risques
  d'être erronée» … «une vraie dimension dans le modèle mathématique» … «seulement si on a suffisamment d'informations
  et si ça apporte une meilleure précision». Scope: a dimension of the model, used where the data supports it, not
  switched on for everyone by default. Applied: #1836, #1840; Linear REE-406.
- **05:40, the sum first with hidden steps compared, and the engine deciding the path (REE-395).** Source: REE-395
  comment. Point 2: «les deux hypothèses se valent» … «écrire les deux, c'est-à-dire la somme et les étapes cachées, de
  livrer en premier la somme telle que recommandée par Astra, mais de comparer en arrière-plan au modèle proposé par
  Claude, et ce qui nous permettra de mieux choisir». Point 5: «je vais suivre la recommandation A». Point 6, not
  decided: «Je sais pas, j'ai pas assez d'informations pour décider là.» Point 7: «oui, ce que tu proposes, c'est ce
  que j'aimerais qu'on ait in fine» … «il faudra quand même se poser la question d'un parcours pédagogique et de parfois
  forcer l'ouverture de certaines choses» … «À un moment donné, pour l'apprentissage, il faut aussi être confronté à
  des choses qui sont plus difficiles que notre niveau.» Applied: docs/reviews/2026-12-09-engine-rewrite-status.md;
  Linear REE-395.
- **05:44, "learned" is higher than 80%: an example to source (REE-407).** Source: REE-407 description. «pour moi
  c'est pas appris. 80% c'est pas appris. Appris, c'est plus haut que ça.» … «au moins à 90 voire 95%.» … «à nouveau,
  c'est un exemple que je donne, c'est arbitraire. Ça mérite d'être réfléchi, ça mérite d'être sourcé, ça mérite d'être
  confronté aux données réelles». An example, not a decision. Applied: #1838; Linear REE-407.
- **07:47, the multi-integrator question is closed (REE-522).** Source: REE-522 description. «on peut fermer la
  question». Scope: the multi-integrator study (#1833), closed unmerged. Applied: no doc change (#1833 closed; Linear
  REE-522).
- **17:28, "learned": threshold 0.90, certainty equal to it, never with no answer (REE-407).** Source: REE-407 comment.
  «pour les 3 questions les plus bloquantes sur Appris, ok pour ta recommandation du seuil à 0,90, ok pour ta
  recommandation d'une certitude égale au seuil, et non, une unité ne peut pas être apprise si le joueur n'a aucune
  réponse sur elle. Ça ne ferait aucun sens.» Applied: #1859; Linear REE-407.

## 2026-12-09

- **08:42, the candidate queue's weighting by units (REE-412).** On his 2026-11-01 rule «weigh the genera that really
  lack photos more strongly»: «si la règle parle de "genres" il faut qu'on la fasse évoluer». Decides: the rule speaks
  of units, any subject's, not genera. Applied: `admin.js` `candQueue` comments, `autosort.js` `treeQueue`,
  docs/spec/admin-photos.md, [record](decisions/2026-12-09-own-photos-bonus.md).
- **08:48, his own photos outside the caps (REE-412).** Asked whether his photos should stop counting in the caps, on
  the integrator's argument (taken in Dauin's real conditions; counting them pushes other observers out, while
  diversity helps generalisation; as a bonus, both are kept): «Oui». Decides: none of his photos counts in a list's
  room, target or cap; the other observers fill it as if his were not there, and the admin's queue does not hold his
  back in a full cell. Changes the 2026-11-24 13:50 entry's "they count in the list's room". Applied: rule P1,
  `tools/fetch_local.py`, `tools/fetch_fish.py`, `tools/fetch_seaslugs.py`, `admin.js` `ownBonus`, `autosort.js`
  `treeQueue`, [record](decisions/2026-12-09-own-photos-bonus.md).
- **13:17, his own photos outside the game's caps too (REE-412).** Asked whether his photos also leave the caps in the
  game (a Key-only genus's need `key_need`, the games' cell cap `CELL_MAX` and the auto-sort's targets): «J'y suis
  favorable en effet». Decides: his photos in play count in none of these caps, for every subject; the other observers
  fill each as if his were not there; none limits his; no source priority in the draw. Applied: rule P1, `admin.js`
  `covOf` cap, `cellFull`, `viewRoom`, `autosort.js` `cellRoom`, `treeRun`, `treeQueue`, `tools/fetch_local.py`
  `colonies`, [record](decisions/2026-12-09-own-photos-bonus.md).
- **13:41, how many agents run at once (rule W22).** At 13:31 Pierre wrote of parallel agents: «c'est pas plus mal
  d'éviter des dizaines d'agents en parallèle, parce que ça rend la gestion de projet et l'intégration beaucoup plus
  complexe». To the integrator's proposal of at most 3 agents at once, launched one by one, and at most 2 resumed after
  a usage-limit reset: «ok». Decides: that limit. Applied: docs/rules/ship.md W22.
- **12:53, the coral judging pass: visual criteria only, as for the fish and the sea slugs.** Seeing the coral
  candidate pass's genus suggestions (#1849): «Je croyais qu'on avais banni un jugement biologique de l'agent
  !!!!!!!!». Applies to the corals his rule of 2026-11-04 for the fish (judging/FISH.md "Tags": the judge reads what
  it sees and never the species, taken as given), one rule for every subject (rule S1). Decides: the coral judge never
  suggests another genus, marks no doubt on the genus and sets no photo aside for what its subject is; the checks
  refuse a `genus` field and `"unsure": ["genus"]`, the admin drops any older identity suggestion, and the identity
  judgements already imported are removed. Applied: judging/BRIEF.md "Visual criteria only", judging/schema.json,
  tools/judging_import.py, tools/judging_cand.py, autosort.js `visualOnly`, data/suggest.json and judging/cand.
- **08:27, the species of a photo whose identification is not confirmed (REE-395).** «La règle devrait être la même.
  Soit c'est validé par au moins 2 personnes, soit si c'est l'expert alors on lui fait confiance»; to option (a), the
  species level reads a species only for an observation that is Research Grade or identified by the trusted expert,
  and otherwise reads only the genus: «oui». Decides: the player state reads a photo's species only when it is
  confirmed (Research Grade, two people, or the trusted expert with no disagreement); Pierre's own identification alone
  is one person's. Applied: docs/decisions/2026-12-09-taxon-counts-when-confirmed.md, LEARNING.md "The player state"
  (#1850). Changed by 12:52 (every rank).
- **12:52, the same rule at every rank (REE-395), widening 08:27.** «Tu es en train de faire une exception pour
  l'espèce. Ca devrait être la règle pour n'importe quel niveau taxonomique. Chaque observation devrait être évaluée
  pour savoir jusqu'à quel niveau taxonomique on l'intègre». Decides: each observation is read down to the deepest
  taxon confirmed on it (Research Grade at it, two people at or below it, or the trusted expert with nobody
  disagreeing), at every rank, by one rule shared by the game's acceptance and the player state. Applied:
  docs/decisions/2026-12-09-taxon-counts-when-confirmed.md, LEARNING.md "The player state", DATA.md (#1850).
- **13:18, identifications chosen from iNaturalist's computer-vision suggestion (REE-395).** Asked whether they count:
  «Je ne suis pas forcément d'accord. Je clique souvent sur la proposition de l'IA parce que je suis d'accord avec
  elle»; that such a disagreeing identification does not block the trusted expert: «ça oui»; that a disagreement made
  without it still blocks: «ok». Decides: a vision-based identification counts as its person among two people, and is
  no disagreement against the expert; any other disagreement blocks him. Applied: `tools/fetch_local.py`
  `confirmed_line`, docs/decisions/2026-12-09-taxon-counts-when-confirmed.md (#1850).
- **20:46, what the judging decided goes in by default (REE-357), applying 2026-11-30 09:41 (3).** On the
  corals' automatic add being off (keep agreement 0 of 11, every comparison one of his corrections, none of the 105
  Checks answered; the integrator's brief): «La règle sur laquelle on était arrivé, c'était que par défaut, tout rentrait … une fois que ça
  passait par le jugement, tout rentrait de manière automatique. Si on passe tous les critères qui permettent que ça
  rentre automatiquement. Et que si j'ai le temps, et seulement si j'ai le temps, de vérifier de temps en temps … la
  page review … qui permettrait d'affiner et d'améliorer la calibration de l'agent de jugement. Mais là, c'est pas
  normal en fait qu'il y ait des trucs qui bloquent comme ça.» Decides nothing new: it confirms the 11-30 answer (a field
  under its threshold is flagged, never switched off); with R2 (the Checks stay until the Reviews page feeds the
  agreement), the integrator reads it as also asking that a Check hold nothing back, a part of its own
  (docs/decisions/2026-12-10-check-into-play.md). Applied: `autosort.js` `autoState`, `treeRun`; `admin.js` `autoRun`,
  `autoBlock`; docs/decisions/2026-11-30-reviews-page.md "Applied", docs/spec/admin-photos.md "Thresholds" (#1863).
- **20:31, how many agents run at once, the 13:41 answer revised (rule W22).** After his «ok» at 13:41, the integrator
  found his 2026-11-29 trial for mode auto (about 4 agents at work, waiting work holding no place, studies outside the
  target) and put three options to him. To option (c), one rule keeping the best of both: «je suis assez d'accord avec
  ta proposition C, c'est-à-dire une seule règle qui garde le meilleur des deux. Ça me va». Decides: about 3 agents at
  work in every mode; an agent or a PR waiting for Codex, for him or for its own test runs holds no place; independent
  studies run outside the target; never a burst; after a usage-limit reset at most 2 resumed. Replaces the 13:41 entry's
  "at most 3 at once" and the 11-29 trial's 4. Applied: docs/rules/ship.md W22, docs/INTEGRATOR.md "Agents in mode
  auto", tools/checkin.md step 3.
- **08:15, the Activity plan (REE-411).** Source: REE-411 comment. «ok» to the five-step Activity plan, (a) to (e).
  Applied: step (d) (#1847); Linear REE-411.
- **12:46, the photo calibration line (REE-414).** Source: REE-414 comment, on «Étalonnage des photos : 78 % sur une
  photo moyenne (± 6)»: «Beaucoup mieux ^^». The same day, time not given in the source: «bonne idée» on the rename,
  and «Pourquoi 1000+200x niveau, c'est pas hyper bien normalisé...». Applied: #1860; Linear REE-414.
- **13:25, three "learned" points, and regular passes on the confirmed taxon (REE-407, REE-395).** Source: REE-407
  comment: point 4 «ok», point 5 «ok pour ta reco», point 6 «d'accord avec toi». REE-395 comment, on the evaluation of
  the deepest confirmed taxon (#1850): «Il faudra probablement refaire des passes régulièrement pour mettre à jour».
  Applied: #1850; Linear REE-407, REE-395.
- **13:28, one photo intake rule, exceptions justified (REE-272).** Source: REE-272 comment. «Il faudrait qu'on
  homogénéise les règles, quitte à faire des exceptions si elles sont bien justifiées». An idea, not decided: «peut-être
  qu'il faudra aussi envisager un processus qui cible le type de photos ou d'observations en fonction du besoin du
  moment ("photos de référence", photos "dégradées", ...)». On running the regular passes with the scheduled bot runs
  (REE-419): «parfait». Applied: Linear REE-272, REE-419.
- **13:33, the grid's gaps and a stock of good photos (REE-272).** Source: REE-272 comment. «C'est une décision. Mais
  il faudrait probablement mieux construire nos stats pour identifier les manques dans la grilles. Idéalement on
  aimerait avoir une diversité maximale sur quasiment tous les critères (incluant un stock conséquent de "bonnes"
  photos qui sont celles qui permettent d'avoir des questions faciles pour les débutants)». Applied: Linear REE-272.
- **13:36, the capacity formula (REE-272).** Source: REE-272 comment. «oui, ça me parait bien» to the capacity formula.
  Applied: Linear REE-272, REE-423.
- **13:56, the silent check, and the mastery exam (REE-407).** Source: REE-407 comment. Point (a), the silent check:
  «ok». Retiring the mastery exam, not decided: «Eventuellement oui. A confirmer une fois notre "appris" éprouvé».
  Applied: Linear REE-407.
- **20:54, one level code for all game modes (REE-420).** Source: #1860 (`admin.js` `levelKpis`). «Ça devrait être la
  même chose pour tous les modes de jeu» … «ça devrait être la même chose qui est réutilisée 3 fois. Mais du coup, un
  seul code.» Applied: #1860; Linear REE-420.
- **21:21 and 21:24, genus right but species wrong goes to the tree; common names count only when known (REE-395).**
  Source: REE-395 comment. «ça on peut le traiter avec l'arbre, puisque finalement, c'est juste au niveau du genre et
  raté au niveau de l'espèce». «Dans le parcours en nom commun, l'objectif c'est d'apprendre les noms communs. Et
  quelqu'un qui ne connaîtrait que le nom scientifique et pas le nom commun» … «ça devrait pas compter juste pour le nom
  commun». The integrator's reading was to be confirmed with him. Applied: no doc change (Linear REE-395).

## 2026-12-10

- **06:36, one module for the rule of his own photos (REE-412).** On the sites of #1852 found one by one: «Il n'y aurait
  pas juste moyen d'avoir un module de code qui implémente la règle et qui est appelé par tous ces outils, plutôt que
  d'avoir à changer à chaque fois dans chaque outil.» A question; the integrator took it as the approach (integrator's
  call): the count toward a target lives in one module
  (`autosort.js` `towardTarget` / `towardObs`), which the admin runs and the Python tools call under Node
  (`tools/toward.js`, `tools/toward.py`), with no Python copy. Applied:
  [record](decisions/2026-12-09-own-photos-bonus.md), `tools/fish_game.py`, `tools/fetch_local.py`, `tools/cand_gaps.py`,
  `tests/toward.test.js` (#1852).
- **06:05, the offers' inputs in the log (REE-395), after 2026-12-09 20:38.** Told that the offers over the whole tree
  (PR 8, #1857) cannot be rebuilt offline because the log lacks some of their inputs: «s'il suffit de rajouter les
  versions au journal pour pouvoir recalculer, ben oui, dans ce cas-là, on peut le faire si ça prend pas beaucoup de
  place». Decides: log the versions of those inputs in the Context's selection record, provided it takes little space;
  no new column. Applied: `model.js` `offerMarks`, `core.js` `selCheck` (`ps`, `mt`, `md`, `fl`, `im`; `pl` on every
  record with `o`), docs/spec/answer.md "Context" (the replay tool: REE-462),
  docs/decisions/2026-12-10-offer-inputs-logged.md (#1875). Three inputs have no version (the units met and ready, the
  units in play, the pooled statistics the device held): their marks say which one was read, and keeping them stays
  open there.
- **05:55 and 06:05, explicit buttons in place of the cross (admin).** On the × of a Check card, which he never
  understands: «cette croix, elle me pose toujours des questions. Parce que je me demande toujours ce qu'elle fait … je
  préférerais pas avoir, plutôt que cette croix, avoir des boutons explicites. Typiquement, des boutons qui disent soit
  remove, soit skip … Et ça, c'est vrai partout où cette croix est employée». Then, on the integrator's proposal to
  replace the crosses of the admin with labelled buttons: «moi ça me va … tu m'envoies une capture, mais tu peux
  fusionner directement. Je valide déjà». Decides: every × of the admin becomes a button that says what it does (Remove,
  Close, Dismiss), a final action in the `--bad` fill, the same handlers and keys; the player app is not touched by this
  answer. Applied: docs/rules/admin.md A2, docs/spec/admin-photos.md, docs/spec/admin-players.md, `admin.js`
  `renderCand`, `ugChips`, `renderGroups`, `toggleHelp`; `tests/admin.smoke.js` `crossOnly` (#1868).
- **07:59, one module, one test suite (REE-421 step 0).** A question: «D'ailleurs, tu parles des tests. Est-ce qu'on
  n'a pas le même problème sur les tests? C'est-à-dire qu'en fait, des tests qui sont dupliqués parce que le code est
  dupliqué. Et du coup, ce qui permettrait de réduire les tests en ne testant qu'une seule fois un module, un bout de
  code qui est unique.» The integrator answered yes and put it in the plan (the tests deduplicated with the code, the
  parity tests between copies going with the copies), which Pierre approved in the same message: «Ensuite, oui,
  ok…». Decides: a rule is tested once, at its one home; a parity test between copies goes in
  the PR that removes the copy. Applied: docs/rules/ship.md W12; `tests/onehome.test.js` (REE-425).
- **08:58, the language of one module per rule (REE-421).** On the integrator's options for a rule the Python tools and
  the JS code both apply ((a) the Python tools call the JS module through a Node entry point now; (b) the tools that are
  mostly rule logic ported to Node over time; (c) rules as data, for simple tables only), with (a) then (b) recommended:
  «ok». Decides: (a) now, then (b) over time; a Python tool calls the shared JS rule rather than a Python copy. Applied:
  docs/spec/tools.md `core_cli.js`, `corecall.py`; `tests/onehome.test.js` (REE-425).
- **07:59, a bare cross that only closes or hides is normal (admin; narrows the 05:55 answer).** On #1868's result:
  «tu es allé un peu trop loin … les croix sans texte, pour ce qui est de fermer des panneaux, bah, c'est juste normal.
  Masquer des notes, c'est juste normal … c'est la croix qui est utilisée pour prendre une décision, pour déclencher une
  décision, pour stocker une information, ça c'est un problème». Decides: the help's Close and the Groups note's Dismiss
  are × again (their `aria-label`s kept); Remove stays a labelled button on the photo card, on a group chip (player bar
  and member) and on a right. Rule A2 and the smoke's `crossOnly` cover only crosses that decide or store. Applied:
  docs/rules/admin.md A2, docs/spec/admin-photos.md, `admin.js` `toggleHelp`, `gNoteHtml`, `admin.css` `.adm-help`;
  `tests/admin.smoke.js` `crossOnly`; [the record](decisions/2026-12-10-admin-close-cross.md) (#1880).
- **06:57, the admin's merge of two accounts keeps both accounts' achievements (REE-426).** The audit (REE-421, area 2)
  found that the admin merge (`core.js` `mergeUsers`) kept the achievement record of the account kept whole, so an
  account with a best run of 30, On a roll, Unstoppable and Sharp eye merged into one with a best run of 4 lost them,
  where the devices' merge and a sign-in keep both. His answer: «oui, corrige la fusion pour garder les succès des
  deux». Built under his 06:39 principle (one module per rule, never a copy): one per-key merge table that the three
  paths read. Decides: a merged account keeps both accounts' achievements, with the earliest date and the best run.
  The leaderboard choice following the devices' rule (the newer by its time) in the admin merge too is the
  integrator's call (easy to correct). Applied: `core/merge.js` `SAVED_MERGE`, `savedRule`, `savedJoin`, `mergeUsers`;
  `core/achievements.js` `ACH_V`; `progress.js` `achMerge`; `sync.js` `mergeSavedIn`, `toldMerge`, `signIn`;
  `model.js` `startMerge`; `quiz.js` `winkMerge`; `tests/savedmerge.test.js`.
- **19:40, the testing-practice studies' three points for Pierre (REE-466).** To the three recommendations of the blind
  comparison of studies A and B (REE-466 comment of 19:36): «1 (b), 2 oui, 3 oui».
  1. The seven "code before" replays: (b). They run weekly, and before merge on any change to progression or caches.
     Short threshold-crossing cases are written first, each failing when its threshold moves; a long replay is retired
     once those cases catch the same faults. Applied: REE-468.
  2. W23 and W12 reworded: yes. A review finding gets a failing-first test only when the case can happen and has a
     consequence; otherwise it is answered in review. A removed path takes its tests with it. Each PR says in one line
     which failure would have survived the old tests ("already caught by …" is a full answer for a refactor). No ratio
     target and no deletion quota. Applied: rules/ship.md W23 and W12; the PR template's Tests section (#1888).
  3. A test-smell line in AGENTS.md's review guidelines (source pinning, one-off vm contexts, duplicate cases): yes.
     Applied: AGENTS.md "Review guidelines"; rules/ship.md W12 (the shape of a test) (#1888). The three points'
     record: docs/decisions/2026-12-10-test-rules-shrink.md.
- **06:10, a leaderboard on progress, and good players (REE-414).** Source: REE-414 comment; concerns, not decisions.
  «classer un leaderboard sur un progrès, ça fait pas forcément énormément de sens» … «C'est plus représentatif d'une
  capacité à passer du temps dans le jeu et à grind» … «les bons joueurs, c'est ceux qui finalement jouent quasiment le
  moins» … «Ceux qui jouent le plus, c'est souvent ceux qui en ont le plus besoin» … «il faut que le côté compétitif, il
  entre très tôt dans le jeu». Applied: the study (#1870); Linear REE-414.
- **06:19 to 06:23, the "best" view rethought; one engine, exceptions justified (REE-420).** Source: REE-420
  description, "His words (06:19 and 06:23)" (the times are not split). «Ça, je sens que c'est un vieux truc qui reste
  et qui n'a jamais été corrigé.» «sur les coraux, ça ne fait même pas de sens d'avoir techniquement en fait une vue
  meilleure qu'une autre» … «au minimum une photo large de la colonie plus une photo des corallites. Et idéalement aussi
  une photo intermédiaire.» … «il faut clairement repenser le truc». «on a le droit de faire des exceptions par matière à
  condition qu'elles soient justifiées. Mais il faut que le moteur derrière soit le même». Applied: #1867; Linear
  REE-420.
- **06:46, the refit before PR 9, and corrections in alpha (REE-395).** Source: REE-395 comment. Point 1: «on va suivre
  ta recommandation de les insérer avant la pull request numéro 9». Point 2: «je considère l'app encore en mode alpha,
  donc on corrige. Et on n'a pas forcément besoin d'envoyer des cartes. De toute façon, les gens ne regardent pas
  vraiment ce niveau-là. Ils regardent leur progrès.» Point 3: «ok pour ta recommandation». Applied:
  docs/decisions/2026-12-11-engine-refit.md (#1869, #1891, #1896); Linear REE-395.
- **06:54, light reveals colours and patterns for fish (REE-420).** Source: REE-420 comment, a precision, not a
  decision. «pour les poissons» … «c'est pas la lumière qui est un critère» … «la lumière c'est un critère pour toutes
  les photos. Pour les poissons, c'est le fait que la lumière révèle les couleurs et révèle les patterns.» Applied:
  #1867; Linear REE-420.
- **06:55, every photo of an observation goes in (REE-420).** Source: REE-420 comment. «il me semblait que c'était de
  toute façon toujours ce qu'on avait décidé» … «toutes les photos d'une observation entraient, sauf éventuellement
  celles qui étaient des vrais doublons» … «la règle c'était que toutes les photos d'une observation rentraient».
  Applied: #1867 (coral `alt` follows the same rule); Linear REE-420.
- **09:54, the width gate (REE-441).** Source: REE-441 description. «ok» to option (a): the width gate D = 20 points,
  exit at 1.25·D, with a provisional 25% floor. Applied: Linear REE-441.
- **10:04, Find the X for corals and the "By genus" columns (REE-452).** Source: REE-452 description. E13, Find the X
  for corals: «Ben oui». E16, the "By genus" columns: «oui». Applied: Linear REE-452.
- **11:50 to 11:56, open species later; families of circles 1 and 2 first (REE-455).** Source: REE-455 description,
  on two players' journeys. «Je me demande si on ne se précipite pas un peu trop pour ouvrir les espèces» … «la
  pertinence c'est surtout les familles des cercles 1 et 2, et puis éventuellement le cercle 3 dans un deuxième temps».
  11:55: «ça fait bizarre de recevoir des questions sur toujours les mêmes 4 espèces alors qu'on galère sur les
  familles non?». 11:56, on option b': «ça me parait mieux en effet». Applied: Linear REE-455.
- **16:36, the level graph in Journey, issue 451 next, the measure on the log, and Again (REE-459).** Sources: REE-459
  description: «ça serait bien aussi d'avoir le graphe de l'évolution du niveau du joueur» … «peut-être qu'il faut
  visualiser à la fois le niveau et son incertitude. Je ne sais pas exactement comment est-ce qu'on peut visualiser ça
  sur le graphique». REE-451 comment: «tu peux enchaîner avec l'issue 451 après la PR 1878». #1883: «tu peux
  éventuellement lancer la mesure, hein, puisqu'elle se fait sur le log». REE-395 comment, a question, not a decision:
  «Again, est-ce que c'est vraiment un format séparé? Parce que pour moi, Again, c'était juste un format duel sur une
  erreur récente». Applied: #1882, #1883, #1893; Linear REE-459, REE-451, REE-458.
- **16:40, a single choice format (REE-395).** Source: REE-395 comment. «faire un seul format de choix, oui. Le fait
  que ce soit après une confusion récente, c'est une raison, mais c'est une raison qui ne doit pas être explicite, qui
  doit être juste le moteur a accès à toutes les données et donc il choisit de remonter ça et de proposer cette
  question parce que ça maximise l'apprentissage du joueur». Applied: #1920; Linear REE-492.
- **16:43, points 4 to 7 of the rewrite, and REE-459 to do (REE-395).** Source: REE-395 comment. Point 4: «ok». Point
  5: «Mouais... Du coup c'est quand même pas du même niveau que l'espèce de Heliofungia... On continue de monitorer mais
  ya aucune raison d'agir pour l'instant». Point 6: «ok» (REE-460). Point 7: «ok» (REE-461). REE-459: «a faire».
  Applied: Linear REE-395, REE-407, REE-459, REE-460, REE-461.
- **18:48, stop fearing thresholds (REE-463).** Source: REE-463 description. «Les seuils sur le nombre d'appels par
  question ou par réponse» … «il faut arrêter d'avoir peur absolument des seuils. Les seuils, ils sont là pour dire
  attention, on est en train de grossir, mais peut-être que c'est justifié.» … «On est passé de 200 000 voire plus
  appels à 18 000 en un travail» … «maintenant tu es en train d'essayer d'optimiser pour 4.» Applied: #1875, #1890;
  Linear REE-463, REE-430.
- **18:54 and 18:58, run only the tests of what was touched (REE-465).** Source: REE-465 description. 18:58: «le fait
  qu'un agent ne lancerait que les fichiers de test de ce qu'il a touché, c'était censé être la règle depuis quasiment
  un mois». 18:54: «chaque test complet attend 15 à 30 minutes son tour. C'est impossible». Applied: docs/rules/ship.md
  W14 (#1885); Linear REE-465.

## 2026-12-11

- **15:04, the Flounders in circle 3 (REE-493).** To the integrator's 14:31 proposal (one family "Flounders" in circle 3,
  the key's own label, grouping the families its family page names): «oui pour les flounders». Settles the ROADMAP
  point of 2026-11-04 "Flounders (lefteye flounders only?)": the book's family page (p. 378) groups Bothidae,
  Pleuronectidae and Paralichthyidae under Flounders (Q216's rule: a label of the book is a family of its own).
  Applied: `tools/fish_source.json` (the key's label, teaching node t83), its species confirmed near Dauin (rule C8);
  the soles' eye side, which the book and the FAO guide give differently, waits in the admin's Points (rule C5).
- **21:55-22:00, the reference view by family (REE-493, REE-275).** On the Flounders' low eases (a top view capped at
  4, camouflage at 3): «pour les Flanders, les photos prises de dessus et camouflées, c'est normal. C'est quasiment la
  référence en fait. En dessus, ça c'est sûr. Camouflé, alors ça peut être plus ou moins camouflé, mais donc là, il faut
  que tu reprennes la règle parce que c'est pas une règle générale. La vue de référence, c'est une règle qui dépend des
  genres. On a déjà, ou des familles plutôt, et on a déjà fait le tri. … ces histoires de notes maximales, c'est par
  rapport à une vue de référence, et la vue de référence elle peut être différente de celle que tu as par défaut pour
  les poissons en fonction des familles»; on the difficulty: «la difficulté ça va surtout être de faire la différence
  entre un Flanders et une sole». 22:00: «la vue de référence par famille, on l'a déjà fait. … On s'était basé pas sur
  les images, nos images, on s'était basé sur des images de référence, des sources externes». Applied: #1927, the
  families the reference poses study's sources show from above (flatfish: Soles, Flounders; stingrays: Rays) take the
  top view as their reference view (`tools/fish_judge.py` `TOP_VIEW`; judging/FISH.md "The reference view"); the
  typical look reads a family's judged photos while it has fewer than 20 in play, so the Flounders are typical-look;
  the 119 Flounder photos judged again against that view; record: docs/decisions/2026-12-11-fish-reference-view.md.
- **09:11 to 09:27, removing the first-launch level question (REE-475; study #1902, REE-456).** On the study's choices:
  the fallback check at 40 and 60 answers, «ca on n'a plus besoin du coup»; the first cards' "Had the IMR lecture? Open
  all" box, «ca c'est independant»; the coral mystery tiles for "new" only, «C'est quoi cette exception a la noix?»;
  the basics, «ca peut juste devenir une offre pour tout le monde a la place avec un bouton rigolo du genre "pas besoin,
  je connais deja tout XD"» (the words «Nah, I know it all already 😎» approved 09:23: «parfait!»); the names step, «ca me
  parait un peu tot non? Est-ce qu'elle ne devrait pas venir une fois qu'on a validé un niveau minimum sur les familles.
  si le moteur est bon, pour un expert ca devrait arriver assez vite non?». At 09:23, to «On retire la question de
  niveau dès maintenant, avec ces remplacements, sans attendre REE-474 ?»: «ok». Decides: the level question, the
  fallback check and the inferred answer go; the IMR question stays on its own (REE-456 option a); the basics become an
  offer to every new player with that skip button; the Open all box is independent of any answer; one mystery rule for
  every subject; the fish names step moves out of the welcome. The names step's trigger (first family at Advanced, in
  the place of the Scientific names offer card) is the integrator's proposal of 2026-12-11, not yet confirmed by
  Pierre. Applied: rules/learning.md L10; LEARNING.md "The first-launch question"; spec/cards.md; PR for REE-475;
  record: docs/decisions/2026-12-11-level-question-removed.md.
- **09:43, the fish names step for IMR RAs too (REE-475).** «il faut homogeneiser le code, pas rajouter une nouvelle voie
  dans le code»: shown to IMR RAs too, at the same moment as everyone; no exception of its own, no parallel trigger (it
  is folded into the Scientific names offer's moment). Amends the 09:27 proposal's "skipped for an IMR RA". Applied:
  docs/spec/cards.md "The names step"; record: docs/decisions/2026-12-11-level-question-removed.md.
- **10:46 to 10:48, the names card adds, and the six IMR genera stay (REE-475, #1909).** At 10:46: «On n'a jamais,
  jamais, dit que c'etait l'un ou l'autre...». To «On pourrait plutôt demander « Lesquels veux-tu ajouter ? », en cochant
  l'un, l'autre ou les deux, sans rien éteindre»: «plutot oui». To the six IMR-course genera opening from Open Water for an
  IMR RA whatever the names rows say: «Oui, c'est une exception justifie par le parcours pedagogique»; to «c'etait
  toujours ce qui etait prevu non?»: yes, until #1909 an IMR RA skipped the names step, so their scientific row stayed on.
  Decides: the names card is a tick for Common names and one for Scientific names (either, both or none) and turns
  nothing off, a row already on staying on; the six genera (Chromis, Dascyllus, Pomacentrus, Amphiprion, Heniochus, Naso)
  are a declared subject-path exception (rule S1) that the Scientific names row's Off does not take away. Applied:
  docs/spec/cards.md "The names step"; spec/fish-game.md; FISH_PATH.md "Which names a player learns"; DESIGN.md;
  tests/scigenera.test.js lists the exception; record: docs/decisions/2026-12-11-level-question-removed.md.
- **14:05 to 14:49, the quiz first and central; one Home for every player (REE-488, step 2).** At 14:05 (voice), on a dive
  master who went into Learn and Fish basics and never reached the quiz: «il faut pas que la première étape ça soit learn
  … il faut mettre en avant le quiz, parce que c'est ça l'élément central de l'app. Et la partie learn … elle est là en
  support». At 14:07: «En fait c'est vrai pour tous les joueurs, incluant IMR. On ne va pas faire de page d'accueil
  spécifique pour les RAs de IMR (du moins pas encore)». At 14:49, to the integrator's recommendation of mockup A (#1917):
  «Je suis d'accord avec toi». Decides: Home is one big "Play the quiz" door with Learn, Identify and My progress as small
  tiles one tap away; Quiz first in the tab bar; the eight-step tour replaced by one welcome card that leads into the quiz;
  #1909's basics offer kept; one Home for every player, IMR's Research Assistants included. Changes rule U12 (the two
  doors of 2026-11-03 are replaced). Applied: rules/ui.md U12; DESIGN.md "Home hierarchy", "The welcome card";
  docs/spec/cards.md "The welcome card"; spec/front-end.md; record: docs/decisions/2026-12-11-home-quiz-first.md; PR #1931.
- **22:00, the coral grid by view (REE-386, option 1 of the 2026-12-04 proposal).** To "the rewrite by view, plus one
  line: a mushroom coral close-up with only a few teeth in frame and no landmark is one mild shortfall, because the
  tooth size its cues rest on cannot be read there": «Oui, si tu veux, je suis pas complètement convaincu, mais ok,
  pourquoi pas.» Decides, accepted with his reservation: the coral pose, whole and key-character lines follow the view,
  with no family exception; a close-up asks for the structure its genus is told by (corallites, valleys and ridges, or a
  mushroom coral's septa and teeth); the mushroom-coral line above. Applied: judging/GRID.md, judging/BRIEF.md "Ease: 1
  to 5"; the held genera judged on it (#1934); record: docs/decisions/2026-12-11-coral-grid-by-view.md.
- **05:55, the level question, family as hidden levels, and the rewrite's priority (REE-456, REE-451).** #1902: «je
  suis plutôt d'avis de retirer la question du niveau. Si tu arrives à me montrer que après une vingtaine et peut-être
  au maximum une cinquantaine de questions grâce au nouveau moteur, on arrive vraiment à identifier rapidement le
  niveau réel du joueur» … «Moi, c'est le seul critère finalement.» REE-451 comment: «c'était un exemple que j'ai donné.
  Pour l'instant, on n'a pas déclaré de famille» … «je n'ai pas demandé que ça soit un jeu». #1948: «La refonte du
  moteur, c'est une priorité». Applied: #1902, #1948; Linear REE-456, REE-451, REE-522.
- **06:00 and 06:26, local checks rather than paid GitHub Actions (REE-470).** Source: #1898 (06:00): «le problème de
  GitHub Actions, c'est que si le jour où je bascule sur un repo privé, ça va me coûter des sous» … «Alors que le faire
  tourner localement, ça me coûte rien.» #1946 (06:26): «je suis tes recommandations, hein. A et E tout de suite, D
  ensuite et B comme chantier à part». Applied: #1898, #1901, #1946; Linear REE-470.
- **08:53, the level does not follow learning (REE-474).** Source: REE-474 comment. «oui!!!» to taking REE-474 right
  after step 2. His observation: «Ce que j'observe sur le graphe du ELO du Journey c'est que le "niveau" ne progresse
  pas et que l'incertitude ne diminue pas, meme apres 1000-2000 questions. Ce qui n'est juste pas possible.» (two
  players named, left out here) … «Le moteur ne s'ajuste pas bien au vrai niveau, et ne tient pas compte de
  l'apprentissage». Applied: #1905; Linear REE-474.
- **09:55 to 10:05, use everyone's data, through one extraction tool (REE-480, REE-481, REE-482).** Sources: REE-480
  (09:55): «je comprend pas pourquoi on attend. On a deja eu des debutants sur plus de 1000 questions». REE-481 (09:57):
  «On s'en fout de quel appareils ils ont utilise.... je ne comprend pas la limitation.... On a sauvegarde les donnees
  de tout le monde de puis le debut». #1908 (10:02): «on devrait avoir un outil programmatique qui extrait les donnees
  dont on a besoin de la feuille, sans se pose de questions a chaque fois»; (10:05) «plutot ca». Applied: #1908; Linear
  REE-480, REE-481, REE-482.
- **10:18, the vd key in the log (REE-395).** Source: docs/decisions/2026-12-11-value-draw-shadow.md. «oui» to «J'ajoute
  la clé vd au journal pour que l'ombre puisse être mesurée ?». Applied: docs/decisions/2026-12-11-value-draw-shadow.md
  (#1907, #1913); Linear REE-395.
- **10:29, Elo and uncertainty per subject in a dynamic players table (REE-484).** Source: #1910. «est ce que je peux
  avoir une colonne avec les ELO score et leur incertitude pour chaque matiere, et un tableau dynamique ou je peux
  selectionner les colonnes a afficher, et redimensionner la taille des colonnes?»; 10:30: «et trier sur chaque colonne
  bien sur». Applied: docs/spec/admin-players.md (#1910); Linear REE-484.
- **13:36, the engine works the same everywhere (REE-485).** Source: REE-485 description. «Pourquoi c'est un réglage en
  dur plutôt qu'un paramètre dynamique?» «Non! Le moteur doit fonctionner pareil partout. Du coup je veux qu'on
  comprenne le problème plutôt que de l'accepter comme acquis, et qu'on le règle» «Je suis septique». Applied: #1911;
  Linear REE-485.
- **13:44 and 14:22, the level drift: hypotheses, relayed by the integrator, not verbatim (REE-508).** Source:
  docs/reviews/2026-12-11-level-drift.md, which quotes his words as relayed. 13:44: «C'est pas un niveau qui bouge
  beaucoup, c'est l'ouverture des genres qui a fortement impacté son taux de réussite avant qu'il n'arrive à se
  rattraper.» 14:22: «Le niveau ne devrait pas pouvoir bouger autant sur la base des toutes dernières réponses.» An
  observation and hypotheses to test; its widening was corrected at 21:55 (REE-508). Applied:
  docs/reviews/2026-12-11-level-drift.md; Linear REE-508.
- **14:51, Again goes; the duel stays (REE-492).** Source: #1920. «Si c'est le cas, il ne faut plus les séparer. Le
  Again disparaît et le seul format qui reste c'est le duel». 14:52: «le duel peut servir à cibler des faiblesses, mais
  sans trop appuyer dessus jusqu'à ce que ça fasse mal». Applied: #1920; Linear REE-492.
- **15:06 to 15:08, the photo prior stays in the Bayesian engine (REE-494).** Source: #1911. 15:06: «ça c'est l'a
  priori. Je croyais qu'on avait gardé notre a priori dans notre nouveau moteur bayesien???? C'est passé à la trappe du
  coup?» 15:07: «C'est justement ces photos qui nous permettent d'avoir un meilleur a priori sur chacun des éléments du
  modèle...» 15:08: «oui!». Applied: #1911; Linear REE-494, REE-495.
- **18:08, a one-off exception to rule A1 for one line of curation.json (REE-256).** Source: REE-256 comment. «ok» to
  «Tu m'autorises cette exception ponctuelle à la règle A1 pour cette ligne de curation.json ?». Scope: that one line
  only. Applied: #1921; Linear REE-256.
- **18:17, players with 100 answers, the judging pass, the 20th-answer card, the unicornfish and easy questions
  (REE-485, REE-493, REE-386, REE-487, REE-486).** REE-485: «oui» (players with at least 100 answers). #1927: «ok pour
  jugement». REE-386 comment: «je t'autorise à lancer la passe de jugement». #1924: «Oui» to replacing the 20th-answer
  card, and «Un seul argument pour tous! Je vois ça je zappe». #1915: «Sauf que A montre les scalpels par rapport au
  corps en entier. J'aurais tendance à mettre les deux si possible». #1920: «Le moteur se trompe. J'affirme qu'il y a
  clairement des photos/questions faciles-ish pour un joueur débutant». Applied: #1911, #1915, #1920, #1924, #1927,
  #1930; Linear REE-485, REE-493, REE-386, REE-487, REE-486.
- **18:21, one shared drift, and the fallback (REE-485, REE-501).** REE-485: «Aaaaah. Ok alors» (one shared drift,
  each answer the same weight). REE-501: «Oui, solution de repli, c'est ça». Applied: #1911, #1930, #1948; Linear
  REE-485, REE-501.
- **21:55, the new identifiers everywhere, and the refit (REE-256, REE-395).** Partly recorded above (the reference
  view). REE-256 comment: «il faut que ça soit les nouveaux identifiants partout pareil.» … «C'est on bascule tout vers
  le nouveau format, point.» … «On fait pas de choses à moitié.» … «On modifie tout ce qui touche, y compris du coup
  les outils qui lisent les anciens identifiants.» The refit, relayed by the integrator, not verbatim, in
  docs/decisions/2026-12-11-engine-refit.md: «oui, on met le recalage en jeu à partir du moment où ça marche bien»; «on
  le recalcule depuis le début si on peut»; «la difficulté par photo des poissons, on met tout». Applied: #1928,
  #1949, docs/decisions/2026-12-11-engine-refit.md (#1911); Linear REE-256, REE-395.

## 2026-12-12

- **06:18, the Seamoths' reference view (REE-493, REE-275).** On the Seamoths, left out of the reference view for want
  of an outside source: «Pour les Seamoths, j'avais déjà donné ma réponse. C'est que les Seamoths, elles sont toujours
  surtout de dessus dans nos photos. Donc c'est pareil, c'est soit de dessus ou de 3/4 de dessus. Mais la pose de
  référence, c'est forcément ça. … Les Seamoths, ils sont au sol, ils sont sur le fond de la mer. Donc en fait, on ne
  peut pas les prendre autrement que comme ça.» Applied: #1927, Pegasidae in `tools/fish_judge.py` `TOP_VIEW` with his
  words as the source (judging/FISH.md "The reference view"); record: docs/decisions/2026-12-11-fish-reference-view.md.
- **06:24, no re-judge for the photos from above (REE-512).** «Non, il n'y a pas besoin de rejuger. Le jugement, il y
  est, puisque le jugement, il a déjà établi la pose. Donc là, c'est quelque chose de programmatique … On doit juste …
  recalculer la note sur la base des éléments qu'on a déterminés … En quoi on a besoin d'un agent de jugement pour
  recalculer le score … alors qu'on a déjà tous les éléments de jugement?» Applied: #1927, `tools/judging_fish.py
  refview` (`fish_judge.py` `ref_step`): in the Soles, Rays and Seamoths, each code from above typed under the one-step
  rule gets the step back once, recorded in `judging/fish-refview.json` (judging/FISH.md "The reference view").
- **06:24, the offer replay's two missing inputs (REE-516, REE-517).** To "should the sheet keep each pooled-statistics
  reply it serves, by its stamp?" and "should the answer record add a mark for a comeback's clock?": «si c'est garder
  des infos en plus … pour permettre de reconstruire mieux les questions passées, oui, il faut le faire». Decides: both
  are kept. Applied: the Stats tabs keep each reply served from row 5 (`tools/sync/src/stats.gs` `statsKeepPut_`;
  docs/spec/sync.md "Pooled photo statistics"); the selection record's `ck` (`core.js` `selCheck`; docs/spec/answer.md
  "Context"); record: docs/decisions/2026-12-12-offer-replay-inputs-kept.md.
- **06:54, the model table: Fable is not for writing code (REE-518).** After the integrator ran three engine build agents on Fable (Pierre, 06:52: «Je croyais qu'on implémentait que avec Opus et que fable on l'utilisait seulement pour les questions de conception, donc les études en gros.»), to the proposal to say it in the table's row: «Oui, on peut changer effectivement le tableau pour lever l'incertitude. De manière générale, l'écriture du code, Opus est largement capable de faire ça. Fable, c'est vraiment sur soit des études, soit de la lecture du code pour essayer de comprendre des problèmes complexes, voilà. Mais c'est surtout Fable, c'est surtout sa réflexion qui nous intéresse. Mais l'écriture du code, Opus est plus que capable de faire le boulot. voire Sonnet, hein, comme on avait dit, hein, c'est-à-dire qu'en fait on doit s'adapter à la difficulté.» Decides: the Fable rows say Fable is for studies, design choices and reading code to understand complex problems, never for writing code; writing code follows the code rows (Opus 5.5 for the engine and hard code, Sonnet 5.5 where the change is ordinary or well specified), matched to the difficulty. Applied: docs/INTEGRATOR.md, the model and effort table.
- **06:18, typed questions are harder, the merge queue, flounders and soles, and the custom quiz (REE-515, REE-492).**
  Partly recorded above (the Seamoths). REE-515 comment: «les questions à saisir, je peux te dire que empiriquement, ce
  sont des questions qui sont plus difficiles que le choix sur des choix multiples». #1946: «le bottleneck, c'est le
  fait qu'on n'arrive pas à fusionner nos pull requests.» #1945: «C'est deux poissons plats qui se camouflent pas de la
  même manière, qui sont au sol, ils sont extrêmement proches et du coup extrêmement faciles à confondre.» #1920: «le
  quiz personnalisé il doit aussi tourner sur le nouveau moteur avec les mêmes règles que le quiz normal.» … «la seule
  différence, c'est les unités qu'on choisit de jouer.» Applied: docs/decisions/2026-12-12-flounders-soles-pair.md
  (#1945), #1946, #1920; Linear REE-515, REE-492, REE-121.
- **06:24, curation, the wait for devices, the IDs Rewritten tab, and causality (REE-256, REE-515).** Partly recorded
  above. REE-256 comment: «ok pour ta recommandation sur curation»; «Mais il ne faut pas que ça bloque le reste»;
  «Oui, tu peux ajouter l'onglet IDs Rewritten». REE-515 comment: «Donc, attention à ne pas inverser la relation de
  causalité.» Applied: Linear REE-256, REE-515.
- **06:43, typed is harder for the same player and unit (REE-515).** Source: REE-515 comment. «C'est pas globalement
  les questions tapées sont plus difficiles» … «On parle bien pour le joueur.» Applied: Linear REE-515.
- **06:59, correct the history, one question in 15 unbiased, and a proper handover (REE-520, REE-522).** REE-520
  description: «corriger le calcul sur l'historique, oui, c'est une bonne idée.» … «c'est une exception au moteur» …
  «trouvons un compromis, une question sur 15». REE-522: «j'aimerais que tu arrêtes de lancer quoi que ce soit de
  nouveau et que tu commences à écrire une passation propre». #1948: «Les agents ne se souviennent de rien». Applied:
  #1948; Linear REE-520, REE-522.
- **07:30, the three identifier formats (REE-256).** Source: REE-256 comment. «OK pour les 3 formats» (species in full
  everywhere, `seaslug:sciname:Key`, the tools' tables as ids). Applied: #1949; Linear REE-256.
- **15:39, old PRs are merged, not closed (REE-522).** Source: REE-522 comment. «Pourquoi les anciennes pull requests
  seraient à fermer sans les intégrer? Ça veut dire que tu proposes qu'on perde les études parce que tu ne sais pas
  régler le problème». Scope: #1902 and #1861 are to be merged. Applied: no doc change (Linear REE-522).

## 2026-12-10 (recovered 2026-12-16, REE-440)

- **12:00, IMR membership (REE-456).** In the issue description, «il y a des genres en plus, et des limitations
  en terme de cercles. Quelqu'un qui ne suit pas le programme d'IMR n'a pas forcément besoin des chromis et
  dacylus pour les poissons, ou même d'être limités aux cercles 1 et 2». This explains why the player's context
  matters separately from experience. Applied: Linear REE-456.

## 2026-12-11 (recovered 2026-12-16, REE-440)

- **14:24 and 14:25, the level and its uncertainty (REE-485).** «Stable mais dont l'incertitude diminue avec le
  nombre de réponses, et dont la valeur peut évoluer (plutôt vers le haut) en fonction de l'apprentissage. La seule
  raison qui ferait tomber un niveau réel, c'est le temps entre les moments de pratique pour la personne, en jeu ou
  dans la réalité.» His qualification at 14:25 was «A condition que le moteur modélise les processus correctement.
  C'est une grosse hypothèse et objectif ambitieux». A hypothesis to check, with no guarantee about any particular
  score. Applied: Linear REE-485 comments and docs/reviews/2026-12-11-level-drift.md (#1922).
- **14:47, two timescales of forgetting (REE-485).** «en science de l'apprentissage il y a 2 temporalités pour
  l'oubli. Une pause courte se rattrape vite. On est "rouillé" mais l'information est encore dans notre cerveau.
  Mais plus la pause est longue et plus on a tendance à vraiment oublier des trucs, notamment ceux qu'on connaît
  le moins. Et il faudra donc plus de travail de rattrapage pour revenir au niveau d'avant.» On his fish session,
  «Là c'est juste que j'étais pas échauffé». Test warm-up and longer-term loss separately. Applied: REE-485,
  REE-499 and docs/reviews/2026-12-11-level-drift.md (#1922).

## 2026-12-16

- **~17:10, Q464 (item 8.1), learning and the displayed level (REE-474).** «ok pour ta reco». Include demonstrated
  gains from practice. Review the design independently and compare on real histories before activation. The
  estimator and activation remain open. Applied: Linear REE-474 and REE-510.
- **~17:10, item 8.2, automatic inclusion (REE-422).** «tout doit fonctionner pareil (et utiliser un code commun)
  sauf exception justifiée. Est-ce qu'on a une exception justifiée?» Apply S1. The question asks for evidence
  of an exception. It grants no new permission to publish or change a file format. Applied: Linear REE-422.
- **~17:10, Q465 (item 8.3), Heliofungia (REE-529).** «ok» to the optional `w: 1` field on a `tax.spp` entry for
  the previously agreed warning. Applied: Linear REE-529 for #1957.
- **~17:10, item 9, pilot scope (REE-539).** «Ok pour les 5 points à lancer. Dans le suivi Linear, je suis aussi
  persuadé qu'il y a un paquet d'issues qui sont en doublons ou mériteraient d'être regroupées au sein de la même
  issue.» Start the engine review, ID readers, refit checks, integration continuity and tracking cleanup in that
  order. Check overlaps before consolidating tickets. Applied: Linear REE-539.
- **~17:22, project records (REE-539).** «Linear est LE service interne au coeur de mon projet. S'il y a bien
  un endroit où on doit pouvoir écrire tous les détails c'est dans Linear». Keep the evidence needed to resume
  project work on its Linear issue. Applied: Linear REE-536 and REE-539.

## 2026-12-22

- **~06:59, Q466, learning rates by subject (REE-474).** «avoir un terme d'apprentissage par matière, ça me
  semble juste» and «comparer les trois modes, les trois modèles sur les données historiques». Use one mechanism
  with a starting mean and spread per subject and a personal rate within each subject. Compare with shared
  starting parameters and no growth on real histories. Activation and the fallback for sparse subjects remain open.
  Applied: [learning term design](reviews/2026-12-14-learning-term-design.md) and
  [REE-474](https://linear.app/reef-id/issue/REE-474#comment-aa41ec61-4d16-485b-9584-6b5698c7c0d4).
- **~11:00, integration and handover (REE-539).** «Je t'autorise à publier sur le GitHub de Reef ID les
  développements, tests et documents du projet, à ouvrir et fusionner les PR conformément aux règles du projet,
  et à déposer les études, le code et les fichiers de passation dans mon Drive Reef_ID.» The merge checks and
  data rules still apply. Applied: Linear REE-539 and the REE-474 and REE-256 handover.
- **~16:00, Codex's security review (REE-232).** On why none arrived since his change of plan, «C'est parce que j'ai
  basculé sur un compte Plus depuis mon compte Pro. Du coup on ne peut pas avoir les avis de sécurité». On a
  replacement, «Pas besoin de remplacement. On zappe». A merge no longer waits for that review, and nothing takes its
  place. The checks, CodeQL among them, Codex's code review and the answer to every security alert stay. Changes his
  request of 2026-11-22 17:25 (REE-232). Applied: tools/queue, INTEGRATOR.md "The merge mechanics".
- **16:06, two tasks launched in pilote (REE-529, REE-474).** «Go 1 et 2», on the integrator's list: the fixes left on
  #1957, and the replay of the whole history with the real engine for the learning term, with nothing changed for
  players. No switch is covered. Applied: Linear REE-529 and REE-474.
- **18:55, the value draw merged switched off (REE-492).** «Oui aux deux», to two questions put together; this is the
  first. Merge #1920 switched off, with its two behaviours: when every offer seems too hard, draw among all of them by
  value, not always the easiest duel (the PR's question 2, option (a)); in the custom quiz, the wrong choices come from
  every unlocked unit (question 3, option (a)). He did not decide to switch it on: `SERVE` stays 1, a separate step.
  Applied: [the decision](decisions/2026-12-11-value-draw-served.md) (#1920).
- **18:55, the waiting coral candidates of other observers (REE-537).** The same «Oui aux deux», to the second question:
  OK to judge the 215 waiting coral candidates of other observers, in batches of at most 100 (rule P7). The fish are
  not covered. Applied: Linear REE-537.
