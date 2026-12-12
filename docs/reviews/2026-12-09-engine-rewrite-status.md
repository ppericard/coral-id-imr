# The engine rewrite: where it stands, what changed, what is left (REE-395, 2026-12-09)

**Status: a status review (docs only, Part of REE-395).** It changes no code, no sheet tab and no rule, reads no answer
log and decides nothing. Pierre asked for it on 2026-12-09 at 20:53 Manila: «la priorité pour moi en ce moment, ça
reste la refonte du moteur … refaire un point global … en repartant de la méta-étude, des décisions qu'on a prises …
qu'est-ce qu'on a fait jusqu'à présent, qu'est-ce qui reste à faire, est-ce qu'il y a des choses qui ont changé dans la
stratégie … être sûr qu'on est bien sur des bons rails, qu'on n'a pas zappé des trucs, qu'on ne s'est pas retrouvé à
couper des choses qui n'auraient pas dû être coupées». Written on 2026-12-09 from about 21:00 Manila against
`origin/main` at `97555134`. No player is named (rule D2).

**Labels (rule W11).** [Pierre, date time]: his words as a REE comment, a decision record or a PR body quotes them, in
Manila time; this review did not read the chat. [measured, #N]: a figure of that PR's own real-log run, quoted, not
re-run. [code]: read here in the repository at `97555134`. [inferred]: this review's reasoning. [not verified]: said
so. Section 8 lists what was not read.

## Summary (two minutes)

1. **The build is on the rails of the model, and half-way.** Both syntheses agreed on the model, and Pierre answered
   seven of the eight questions of their comparison between 2026-12-07 and 2026-12-09 (the eighth, the feedback for
   an atypical species, for *Heliofungia* only). The ordered list has fifteen items, of which he approved 1 to 10:
   items 1 to 7 are built, item 8 is open (#1857), and 9 to 15 are not started.
2. **What changed for players so far is the scoring, not yet the choice of questions.** The player state has scored
   every subject since 2026-12-09 11:21 (#1846). The bracket has served the photo quiz since 2026-12-08 (#1825), as a
   temporary rule. The unit is still drawn first, by yesterday's draw.
3. **The real log supports the state.** Held-out players, next-answer log-loss, state against the old scorer: corals
   0.4835 against 0.4896 (8 of 10 players better), fish 0.3808 against 0.4097 (8 of 9) [measured, #1846]. Sea slugs
   cannot be judged yet.
4. **Built and off, by the data:** the computed guess (passes on corals, not yet on fish, #1851), every response-time
   link (#1840), fish species, every WoRMS rank above the unit, every photo tag, the observer and the Find the X node
   (#1828, #1855). Each is re-read at a refit.
5. **The largest drift: the game now aims with one prediction and scores with another.** The served bracket still
   reads yesterday's formula (`plannedP`), while the answer is scored by the state [code]. Nobody has read on the log
   how far the two are apart. Pierre's own complaint (success rates off the aim) depends on it (section 6, D1).
6. **Four parts of the decided model fell out of the build list without a carrier:** the photo's and the specimen's
   own difficulty; the hand-made groupings in the fit; the steps tested beside the sum; the bracket's real-log
   reading. A fifth, the bracket's running balance, has its issue (REE-400) and no design note yet (section 4).
7. **Nine things changed since the plan, all on Pierre's words** (section 3). Seven are built or carried. Two are
   only in comments: the regular re-evaluation of confirmed taxa, and "learned" as a build item.
8. **The reference is not written down in one place.** The synthesis (#1820) is still open and in conflict with
   `main`. Most of his answers of 2026-12-07 to 12-09 are in REE-395's comments only, not in `docs/ANSWERS.md`. The
   ordered list has not been updated since 2026-12-07 20:44, and REE-395's description still describes the study.
9. **Nothing that was cut should stay cut.** One cut was wrong (the running balance, deleted under rule W27). The
   others are deferrals for lack of data, which is the model's own rule; they need a line in the plan, not a rebuild
   today.
10. **Seven questions for Pierre** (section 7). The three that block most: the order of the next steps, how often a
    refit may move players' levels, and switching the guess on for the corals.

## 1. The plan as decided

### 1.1 The reference model, in short

Both syntheses (study A: #1820; study B: Drive) and their comparison (#1822) agree on this [#1822, section 3]:

- **The objective** is that a player names, later and unaided, a specimen never seen, at any depth of the tree, on
  good photos and on poor ones that can still be identified. The level, the bar and the exam are proxies.
- **One tree per subject, of any depth,** extended below the taxa by the specimen and the photo. No formula reads a
  named rank. A level with no evidence is inert and predicts its parent.
- **Every part is a mean and a variance.** One answer gives one surprise, shared by how uncertain each part is, on
  the player's side and the pooled side. No step size is set by hand.
- **The guess is computed** from the alternatives actually shown.
- **One draw over complete questions:** the unit, the specimen, the photos, the alternatives and the format are all
  in the offer, none chosen first. Routes (Again, duel, typed, Find the X) become offers.
- **The prediction asks, the proof awards.** "Learned" is a claim on unseen specimens, not a fixed exam.
- **Every number** follows from the model, is estimated with shrinkage, or is declared by Pierre.
- **The order of evidence:** read-only readings, then replay, then shadow, then served.

### 1.2 Pierre's decisions, with their dates

Each row quotes his words; "Decides" keeps their scope. "Where" says where the answer is recorded today.

| When (Manila) | On | His words | Decides | Where |
| --- | --- | --- | --- | --- |
| 12-04 21:04 | The standing rules | «il faut pouvoir tout casser en fait … les agents ont le droit de tout remettre en jeu» | Every rule may be challenged by the studies. Nothing changes in the app until he decides | REE-395 |
| 12-05 06:25 | Forks during the study | «tu me forces à prendre des décisions alors qu'on est dans une phase d'étude» | No fork settled before the synthesis | REE-395 |
| 12-05 06:27 | The missed-photo weight | «pour plafonner le poids des photos ratées, oui, on peut faire ça de suite» | A photo already shown never weighs more than with no memory | decision record, #1816 |
| 12-05 19:12 | The reserve | «La réserve ne doit jamais impacter le jeu. Si on n'a pas assez de photos, au moment de l'examen, on prendra des photos qui ont été peu vues» | Per player, never at the game's expense | ANSWERS |
| 12-07 14:09 | Q1, the objective | «pas de plancher sur le plaisir. De toute façon on ne saura pas l'estimer» | No floor on reported experience; measured and watched only | REE-395 only |
| 12-07 14:09 | Priority | «Cette refonte du moteur devrait être une priorité maintenant, parce que j'ai des RAs qui jouent tout les jours … leurs taux de réussite moyen ne sont pas ceux qu'on attend du moteur» | The rewrite first | REE-395, #1825 |
| 12-07 14:16 | Q3, a part with no data | «l'a priori des paramètres est basé sur les informations qu'on a. Si on a pas d'info pour estimer un paramètre, alors on l'évalue à zéro/aléatoire … un processus bayesien» | The coarser fallback: a part with no data is zero relative to its parent, with its uncertainty | REE-395 only (the decision records give it in the integrator's words) |
| 12-07 14:16 | Q8, the selection | «ok» to "test both rules in shadow; given the urgency, serve study B's bracket as soon as the diagnosis supports it" | Shadow first; the bracket as the interim rule | decision record (bracket) |
| 12-07 14:16 | Again and duels | «les "Again" et les duels doivent être aussi tirés avec le même moteur global in fine non?» | A question, built as its reading; he then confirmed the bracket | decision record (bracket) |
| 12-07 14:42, 14:43 | Levels above the unit | «groupes taxonomiques basés sur une référence unique à jour»; «Les groupes "à la main" sont aussi utiles et doivent être modélisés puisque utiles pour l'app» | The WoRMS lineage as inert levels; hand-made groups modelled beside it | decision record (lineage) |
| 12-07 20:41 | The bracket | «c'est une solution temporaire … en attendant que le moteur soit complètement réécrit» | Serve it; it is temporary | decision record (bracket) |
| 12-07 20:46 | Reading 1 | «c'est un exemple parmi d'autres et ça a bloqué une personne, un joueur» | Atypical species in every unit and subject, not *Heliofungia* alone | REE-395, #1826 |
| 12-07 20:49 | The ordered list | «je valide le fait que tu travailles sur l'ensemble des PR jusqu'à la 10 … les passer une par une, les unes après les autres» | PRs 1 to 10 are decided work, one at a time, in order | decision records |
| 12-08 05:17 | The fit's correction | «ok pour max-T, relance l'ajustement» | Step-down max-T in place of Holm | ANSWERS, #1832 |
| 12-08 05:21 | The switch-on | «ok, construis la mémoire photo puis active les deux» | The photo memory, then corals and fish on | decision records |
| 12-08 05:28 | Sea slugs | «J'ai du mal à voir qu'est-ce qui justifierait de ne pas utiliser le nouveau moteur pour les limaces de mer» | Sea slugs on too | decision record (served) |
| 12-08 05:28, 05:33 | Response time | «est-ce qu'on a perdu ça complètement dans l'étude sur le moteur?»; then «une vraie dimension dans le modèle mathématique … même si par défaut on ne l'active pas forcément pour tout le monde» | It becomes a part of the state, switched on only where the data support it (REE-406) | REE-395, REE-406 |
| 12-08 05:28 | First-launch start | «si le moteur s'ajuste vite, dans ce cas là on peut très bien faire démarrer justement à des niveaux différents, toujours avec une grande incertitude» | A prior per first-launch answer, estimated, wide | decision record (served) |
| 12-08 05:30 | The W27 audit | «Et suite à l'audit sur la règle W27, je valide ce que tu proposes» | REE-400 to REE-405 opened | REE-399 |
| 12-08 05:40 | Q2, the tree | «les deux hypothèses se valent … écrire les deux, c'est-à-dire la somme et les étapes cachées, de livrer en premier la somme … mais de comparer en arrière-plan au modèle proposé par Claude» | Both written; the sum served; the steps compared in the background | REE-395 only |
| 12-08 05:40 | Q5, poor conditions | «je vais suivre la recommandation A» | Descriptors predict, and say which conditions the measure and the exam cover | REE-395 only |
| 12-08 05:40 | Q7, the path | «oui, ce que tu proposes, c'est ce que j'aimerais qu'on ait in fine … il faudra quand même se poser la question d'un parcours pédagogique et de parfois forcer l'ouverture de certaines choses … défini du coup par un expert humain» | The prediction opens, the proof awards, as the target. Three conditions kept (section 5, step 8) | REE-395 only |
| 12-08 07:39 | The corals' memory | «Ok pour b» | The unshrunk photo-memory part for the corals | decision record (served) |
| 12-08 | REE-406 Q1 | «ok» | The state on with time observed, every link at 0; a link on only at a refit where its test passes | decision record (time), REE-409 |
| 12-08 17:28 | "Learned", 1 to 3 | «ok pour ta recommandation du seuil à 0,90, ok pour ta recommandation d'une certitude égale au seuil, et non, une unité ne peut pas être apprise si le joueur n'a aucune réponse sur elle» | Bar 0.90; 90% sure of it; never without the player's own answers | REE-407 only |
| 12-09 08:27 | Switch-on; the rest | «ok go»; «let's go» for PRs 3, 7, 8 and 9 | #1846 merged; the list goes on | REE-395 |
| 12-09 08:27, 12:52, 13:18 | A taxon counts when confirmed | «Tu es en train de faire une exception pour l'espèce. Ca devrait être la règle pour n'importe quel niveau taxonomique» | One rule at every rank | ANSWERS, decision record |
| 12-09 08:50 | Exceptions | «je veux justement que le moteur soit entièrement automatique et mathématique, en éliminant le maximum d'exceptions et de paramètres en durs» | No observer balance in the draw; the model answers instead | REE-412 |
| 12-09 13:09, 13:11 | Formats with photos | «le moteur ne devrait pas partir du principe qu'on cherche à trouver des noms à partir de photos»; «Pas exactement.... C'est pas forcément les mêmes mécanismes» | One response model for every format; how far a format departs is estimated | decision record (guess), LEARNING |
| 12-09 13:25, 13:56 | "Learned", 4 to 6 | «ok»; «ok pour ta reco»; «d'accord avec toi»; a silent check: «ok» | Poor conditions through the check, then the model; no second-visit rule for now; no time condition; no announced exam | REE-407 only |
| 12-09 20:38 | PR 8's cost | «3 petits i, si la vérification confirme que c'est reproductible, sinon revenir à 8 propositions et pas à 5. Je suis pas d'accord pour perdre en précision» | Offers offline if exactly reproducible; else 8 on the phone | REE-395 only |

**Not decided, recorded as his view:** whether a right but slow answer may lower the level («Je suis pas sûr … une
question juste reste une question juste, sauf si on est dans un mode time attack», REE-406 Q2); retiring today's
mastery exam («Eventuellement oui. A confirmer une fois notre "appris" éprouvé», REE-407); strengthening observer
variety at intake (REE-412, 12-09 13:16).

### 1.3 The build path

The integrator's ordered list (REE-395, 2026-12-07 20:44), from the synthesis's section 11 and the comparison's
section 7. He approved items 1 to 10 at 20:49; items 11 to 15 waited for his answers to the comparison's questions.
Status as of this review:

| # | Item | Status |
| --- | --- | --- |
| 1 | Four read-only readings | Done, #1826 (open, queued with the study batch) |
| 2 | The full selection record | Done, #1830, #1839 |
| 3 | Today's scorer and selectors frozen | Done, #1848 |
| 4 | The full tree, all levels inert; hand-made groupings as estimated groupings | Tree done, #1827. **The groupings were not put in the fit** |
| 5 | The offline fit, coarse first | Done, #1828, #1832, #1840, #1855. **No part for the specimen or the photo** |
| 6 | The player state | Done and on: #1831, #1834, #1837, #1841 to #1846 |
| 7 | The computed guess | Built, off: #1851 |
| 8 | Complete offers over the whole tree | Open, #1857, being reworked on his 20:38 decision |
| 9 | The corrected value draw in shadow | Not started |
| 10 | Served, by blocks | Not started; gated on 8 and 9 |
| 11 | The path asks on the prediction | Not started. Listed as "waiting for Pierre's answers"; he answered on 12-08 |
| 12 | "Learned" | Decided on 12-08 and 12-09; not built |
| 13 | Player-level comparison with protected probes | Not started (REE-253, Backlog) |
| 14 | The steps, with the first multi-step format | Not started. Decided on 12-08: compared in the background |
| 15 | Atypical-species feedback | *Heliofungia*'s sheet done (#1823); the rest not started |

## 2. Done

### 2.1 Step by step

| Step | PR | What it did | What the real log showed |
| --- | --- | --- | --- |
| The missed-photo cap | #1816 | A photo already shown never weighs more than with no memory, every subject | Corals, the same photo back within 200 answers: 25.5% after a miss against 14.0% after a right answer before; 14.3% against 10.7% under the cap, on 2 devices only [measured, #1826] |
| The admin's expected line | #1824 | The dashed line is the full prediction | None needed |
| The bracket served | #1825 | Up to three offers on other observations of the same unit; the one served holds the aim. The Again and the duel go through it. `SERVE` 0 turns it back | **Not read yet.** Simulation only: the Again 0.107 under the aim before, 0.017 after (corals) [#1825] |
| Readings | #1826 | Atypical species, the guess, the return after a miss, stock and burst | Corals: species spread 0.57 logits; three atypical species (*Pocillopora acuta* 65% missed against 18% for its genus; *Heliofungia fralinae* 28% against 4%; *Acropora echinata* 40% against 9%). After 2 new genera in the last 20 answers: −5.0 points against +3.7 (7 of 8 devices). Poor-quality photos missing in 19 genera. Fish: no species spread, no burst |
| The tree | #1827 | The WoRMS lineage to each subject's root (corals: Cnidaria, 8 levels; fish 14; sea slugs 10), all inert | Nothing to judge |
| The fit | #1828, #1832 | Each level on only if held-out players are predicted better beyond chance, max-T within a family | Corals: units on, species on (10 of 10 players, p 0.001); ranks and tags off. Fish: units on (p 0.012); species off (p 0.16, about 5 answers per species); ranks and tags off. Sea slugs: cannot tell |
| The selection record | #1830, #1839 | Each offer, its sampling and serving chance, its memory, the calibration mark | Nothing to judge |
| The state | #1831 | A mean and a variance per part; one shared surprise; one recall lapse | Corals 0.4833 against 0.4896 today; fish 0.3787 against 0.4097 (9 of 9) |
| The photo memory | #1834 | One more player part per observation | The declared bar was missed on corals (4 of 7 players gain). Unshrunk: the gap after a miss goes from −5.0 to −0.5 points, a tie overall, calibration 0.021 against 0.015 |
| Plumbing | #1837, #1841, #1845 | The sheet serves the model; every reader through one map; priors; light saves; replays read what the game gave | First-launch answers differ less than their noise: every answer starts at the pooled mean |
| Response time | #1836 (study), #1840, #1842, #1843, #1844 | The seconds and the enlarging mark as second observations; every link an estimated part | The unit's time intensity is on (corals 10 of 10, fish 9 of 9). **Every link to the ability is off.** The closest: a slow unit counted as harder (max-T p 0.13 in both). The slowest third stays 5.4 points (corals) and 6.5 points (fish) under the prediction |
| Baselines | #1848 | The engine before the switch-on frozen as v1 | Nothing to judge |
| The switch-on | #1846 | The state on for the three subjects (`RVS` 19, `FISH_RVS` 12, `SEASLUG_RVS` 9) | Corals 0.4835 against 0.4896, 8 of 10, p 0.041; fish 0.3808 against 0.4097, 8 of 9, p 0.008. Levels shown: corals 7 devices, median −32 points, from −71 to +73; fish 3 devices, median +16, from −90 to +67 |
| Confirmed taxon | #1850 | A photo counts down to the deepest taxon confirmed on its observation (`RVS` 20) | Read less deep: 13 coral, 80 fish, 5 sea slug photos. 16 fish and 2 sea slug photos are not confirmed at their unit |
| The guess | #1851 | The guess from what the player could not rule out, by pair, class and format; off | Corals 0.4766 against 0.4835, 8 of 10, p 0.017: **passes**. Fish 0.3719 against 0.3797, 7 of 9, p 0.068: does not pass. The Again is over-predicted on corals (78.8% expected, 74.5% right). The likeliest wrong name is the one given in 71% of coral misses |
| Find the X and the observer in the fit | #1855 | Two more inert levels | Find the X node off (fish: 30 answers, 29 right). Observer off: corals lean (8 of 10, p 0.16, max-T 0.43), fish at 0 |

### 2.2 What players have today, per subject

| | Corals | Fish | Sea slugs |
| --- | --- | --- | --- |
| Scoring | The state, on | The state, on | The state, on, from the corals' and the fish's pooled spreads |
| Pooled levels read | Formats, units, species (131 nodes) | Units (76 nodes) | None of their own: every unit starts at the pooled spread |
| Photo memory | On, unshrunk (Pierre, 12-08 07:39) | None (3 returns after a miss) | None |
| Response time | Observed; weighs nothing | Observed; weighs nothing | Not observed (no block) |
| The guess | 1 / plausible choices, as before | As before | As before |
| The draw | Unit first, as before; missed photo capped | Same | Same |
| The rule that serves | The bracket, on yesterday's prediction | Same | Same |
| The level shown | Elo-type from the state; from 200 answers | Same | Nobody at 200 answers yet |
| Progress %, bars, exams | Unchanged | Unchanged | Unchanged |

The custom quiz, a comeback and the Duel tab keep the baseline rule. Cards, exams and Find the X are set by their
route [#1825].

- **Cost so far:** the nine merged build PRs of the rewrite took a median of 4.2 h of agent time each, from 39 min
  (#1834) to 16.6 h (#1846); the others are #1825, #1828, #1830, #1831, #1837, #1851 and #1855 (`tools/effort.py`).

## 3. Changed since the plan, and why

### 3.1 Pierre's later decisions

| Change | His words | Built | In the remaining plan? |
| --- | --- | --- | --- |
| Response time as a model dimension | 12-08 05:33: «une vraie dimension dans le modèle mathématique … même si par défaut on ne l'active pas forcément pour tout le monde … seulement si on a suffisamment d'informations et si ça apporte une meilleure précision» | Yes: observed, links at 0 (#1840 to #1845) | Yes, REE-409 (four gates, four conditions). Not in the ordered list |
| "Learned" | 12-08 05:40: «appris, ça devrait presque émerger du modèle mathématique du moteur»; 05:44: «80% c'est pas appris»; then the six answers of section 1.2 | No. The study is #1838 | **Half.** Item 12 still reads "a declared claim … waiting". No build issue. The check's size is not decided (question 4) |
| Find the X as an offer | 12-09 13:09 | Yes: in the guess (#1851), in the fit (#1855), a stratum of PR 8's offers | Yes |
| Formats as hierarchical parts | 12-09 13:11: «C'est pas forcément les mêmes mécanismes d'apprentissages et de reconnaissances» | Yes, in the guess: a shared rate, a factor per format, a deviation per pair and format, a direction. All off: the spread comes out at 0 | Yes for the guess. Not written for the other parts (time, memory) |
| The confirmed taxon | 12-09 12:52 | Yes (#1850) | **Half.** 14:00: «ok» to listing the unconfirmed photos in the admin: approved, not built. 13:25: «Il faudra probablement refaire des passes régulièrement pour mettre à jour» is a tentative observation, not an approval: recurring checks of confirmed taxa are a proposal awaiting his confirmation, and nothing is scheduled. No issue carries either |
| The observer level | 12-09 08:51: «Oui, ça ça peut être une bonne idée» | Yes, in the fit, off (#1855) | Yes: re-read at each refit |
| His own photos as a bonus | 12-09 08:48: «Oui»; 13:17: «J'y suis favorable en effet»; 20:31: «tout fusionner» | #1852, open, in conflict with `main` | Yes (REE-412). For the engine: 683 fish photos enter with no answer on them |
| The auto-sort never switched off | 11-30 09:41: «ok» to "flag only"; 12-09 20:46: «c'est pas normal en fait qu'il y ait des trucs qui bloquent comme ça» | Being fixed (REE-357) | Outside the engine. Kept here for its lesson: decided, left to "later PRs", never applied |
| PR 8's offers offline | 12-09 20:38 | In progress (#1857) | Yes. PR 9 then compares its selectors offline too; the list still says "in shadow" |

### 3.2 What the builds taught

- **The guess passes on corals and not on fish.** Reading 1 had it the other way round (fish supported, corals a
  tie). The pair prior by class (look-alike, shared form, far) is what turned the corals [measured, #1851].
- **No time link earns its place.** A slow answer is more often wrong, for every player, but once the answer is
  known its seconds do not predict the next ones [measured, #1836, #1840].
- **The tree above the unit carries nothing measurable yet**, in either subject. The species level does, on corals
  only.
- **The photo memory did not pass its own bar.** It is served for the corals by Pierre's choice of 12-08 07:39, to be
  "watched per player under L12 once on". No issue carries that watch.
- **The burst after new units is real on corals and no prediction holds it**: −1.5 points after 2 new units, −3.8
  after 3 or more, for the state [measured, #1831].
- **The state has no part for a photo's own difficulty.** On the corals' harder quarter of photos, players are 6.0
  points under the estimate (8 of 10 players, p 0.07, as the review of #1838 reads its results file; the mean was
  checked here in that file). The figure of 11 points given to Pierre on REE-407 is the contrast between harder
  and other photos, not the shortfall.
- **The phone's budget is a real limit.** Four PRs raised an answer-cost ceiling (#1825, #1839, #1846, #1857). PR 8's
  first form added 27% to 38% calls per answer; hence his 20:38 decision.
- **The sheet's replay is a second implementation that drifts.** #1845 fixed two such defects before the switch-on.
  REE-413 holds a third, which matters at the first refit that serves a fish species level.

## 4. Cut, deferred or forgotten

"Carried" means an open issue or PR names it. A line in a merged PR's text or in a REE-395 comment is not a carrier:
the W27 audit found that parts left in PR text were the ones lost (REE-399).

### 4.1 From the plan and from his decisions

| # | Item | Called for by | State | Carried? | Should it have been cut? | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The specimen's and the photo's own difficulty | Q316 (2026-11-09), kept by the synthesis (section 6.3); the comparison's step 4, "then specimen against photo" | Not fitted. The state reads none. The draw still reads the old photo ratings | No. Named in the limits of #1828 and #1831 | No. It dropped between the comparison and the ordered list | **High.** "Learned" needs it for poor conditions; a fair level needs it; it is half of D1 |
| 2 | The bracket's real-log reading | #1825, rule L12: gate at about 1,500 answers under `SEL_V` 4, "the integrator opens it with the gate" | No Data issue | No | No | **High.** A served rule nobody has judged on real players, and the switch-on changed the scorer inside its window |
| 3 | The bracket's running balance | Study B's bracket; the comparison's question 8 | Deleted under W27 on 12-07; `tb` no longer logged | REE-400, Backlog, no design note | No: the audit says so, and he validated the rebuild | Medium. The simulated drift without it is small; the log has not been read. PR 9's comparator is "the bracket with its running balance" |
| 4 | The steps beside the sum | Pierre, 12-08 05:40 | Not built. Still listed as waiting | No | Deferring is right: 173 answers below the unit rank, none on one photo at two depths. Dropping the line is not | Low now. It returns with the first format that has several steps |
| 5 | Hand-made groupings as estimated groupings | Pierre, 12-07 14:43; item 4 of the list | Kept as views. Not in the fit, except growth form as a pair class of the guess | No | No | Low to medium. Cheap to add: `levelfit.py inert` tests a grouping as it tested the observer |
| 6 | The corrected value | The comparison, section 4.4: value the predictions V is made of; a fallback when no offer is on one side of the aim; no negative weight | Item 9 names "the corrected value draw" | By the list only | Not cut | Medium: PR 9's brief must hold all three, and the findings of 4.2 |
| 7 | A share of reference questions, with its purpose | Synthesis, fork M; rule L3's 30% | The calibration mark is logged (`g`). The share and its purpose were never put to him | No | Deferred with question 8's short form | Medium, before PR 10: it is the measure the draw cannot bias |
| 8 | Protected delayed probes | The comparison, 4.5; item 13 | Not started | REE-253, as a concept | Deferred rightly (17 devices) | Low now. It is the only test of "teaches more" |
| 9 | Experience watched | Q1, his 12-07 14:09 answer | No reading defined; the pulse comes late in a visit | No | No | Low |
| 10 | The path: his three conditions | 12-08 05:40: watch the engine staying in one part of the tree; a teacher's course can force openings; questions harder than the level | In a REE-395 comment | No | Not cut | Medium at item 11 |
| 11 | The burst after new units | Reading 4; the comparison's question 7 (b) | Measured twice, handled nowhere | No | No | Medium: today's opening rules cause it, on corals |
| 12 | "Learned", the build | REE-407's six answers | Not built | REE-407 is the study's issue | Not cut | Medium. No coral unit would hold it today; 17 fish units of 398 [measured, #1838] |
| 13 | Rule L15's wording | Q5 (a): clear photos first, the final claim widened to poor but identifiable photos | The rule still reads "ID on ideal photos" | No | No: applying an answer is the integrator's job | Low |
| 14 | The stock per node and condition band | Q5 (a): "counted first" | Corals only (19 genera lack poor photos); it left out *Millepora* and the five bonus genera | No | No | Medium for "learned" |
| 15 | Atypical-species feedback | Item 15; REE-397's answers of 12-07 14:05 | *Heliofungia*: the sheet's box (#1823); the feedback line and the card are not built. *P. acuta* and *A. echinata*: nothing | REE-397, *Heliofungia* only | No | **High for players**: *P. acuta* is missed 65% of the time (question 5) |
| 16 | A player's own rule-out record | Synthesis 6.4; #1851, "a later part" | Not built | REE-395 comment only | Deferred | Low to medium: the Again's over-prediction |
| 17 | A reported photo held from its reporter | Study S4, question 3; "asked with the PR that would need it" | Never asked | No | No | Medium: it is the loop of the 12-04 18:35 report (question 7) |
| 18 | The short-lived memory curve | Study S4; the synthesis's K7 | Not built: 5 of 871 returns come within 10 answers | No | Deferring is right | Low. The hand-set gaps stay meanwhile |
| 19 | A smaller fault's size in the level | Q394 (2026-11-17) | Left out of the state by the integrator's call (#1837) | No | It was not his decision (question 6) | Low: typed answers are few |
| 20 | The admin's list of unconfirmed photos (his 14:00 «ok»); the regular re-evaluation of confirmed taxa is only a proposal, from his 13:25 «probablement», awaiting his confirmation | Pierre, 12-09 14:00 (the list); 13:25 (the proposal) | List: approved, not built; re-evaluation: not decided, not scheduled | No | No | Low to medium |
| 21 | The watch after the switch-on | REE-395, 12-09 11:21 (Reports and Events tabs); the corals' memory per player | Not set up | No | No | Medium: the first visible Elo move for 10 players |
| 22 | The other questions "asked with their PR" | Synthesis 12.1: a coarser name typed; Find the X's false alarm; a level's group per parent; the weights between depths and bands; the name form as a state; the compound formats' shares | None asked | No | Deferred by design | Low each. The weights are needed by PR 9 |

### 4.2 Codex findings forwarded under option B

Pierre, 2026-12-05 19:06: «b». A finding on a study PR is answered as forwarded and does not block the merge. REE-395
lists three of them (12-09 19:03 and 20:17). The threads hold eleven:

| PR | Finding | Listed on REE-395? | Bears on |
| --- | --- | --- | --- |
| #1820 | No tilt exists when every offer is on one side of the aim | No (the comparison has it) | PR 9 |
| #1820 | The repeat's discount does not put a new specimen first: memory also changes the information | No | PR 9 |
| #1820 | A per-step update omits the cross-step terms of the parts every step shares | No | Item 14 |
| #1820 | The ceiling and the difficulty must come from the same photo | Yes | The photo part (row 1) |
| #1820 | The rule-out terms are never updated | Yes | Row 16 |
| #1822 | The index row says the eight questions still wait | No | Housekeeping |
| #1826 | The coral stock leaves out six game genera | No | Row 14 |
| #1826 | Removing the confusion term must apply the logged slope | No | Reading 2 only; PR 7's tools do not use it [code] |
| #1826 | The split fish families are resolved from a species id | Yes | Reading 4's fish figures |
| #1836 | Beyond 16 players the study tool divides sampled sign flips by 2^n | No | The study only; the fit's tools use `maxt` [code]. It matters once a subject has more than 16 test players |
| #1838 | The 11-point shortfall on hard coral photos is a contrast; the residual is 6.0 points, p 0.07 | No | **A figure given to Pierre** on REE-407 |

### 4.3 The W27 cuts on the rewrite

| Cut | Where | Rebuilt? |
| --- | --- | --- |
| The running balance | #1825 | No: REE-400, Backlog |
| The preflight of an Again or a duel | #1825 | Replaced: the gate reads the built offers (`bracketServes`). Nothing lost but one photo draw |
| `--check` re-applying the rule | #1828 | Yes: #1832, extended by #1840 and #1855 |
| Find the X in the fit | #1851, "another lane" | Yes: #1855 |

REE-399's two guards are still to do: the full W27 text in the Codex-round checklist, and a queue check that asks for
the follow-up issue when a PR body cites W27. REE-401 to REE-405 are outside the engine and were read by title only.

### 4.4 REE-409 and REE-413

- **REE-409** carries the response-time gates and four conditions. It is in Backlog with no comment. Its first
  condition, repeated looks, is not special to time: every part that is off is re-tested at every refit and switched
  on at its first pass (species, ranks, tags, observer, the fish's guess). The same rule is needed for all of them
  (D8).
- **REE-413** is in Backlog, "not verified by the integrator yet". It must be fixed before a refit serves a fish or
  sea slug species level or photo memory; otherwise a device adopts a wrong replay.

## 5. Still to do, in order

The order below is the approved list, with three insertions (steps 1 to 3) that question 1 puts to Pierre.

| Step | What | It needs | What judges it |
| --- | --- | --- | --- |
| 1 | **Read the bracket on the real log** (row 2), and with it the planned prediction against the scored one since the switch-on | Nothing: `pp`, `pd`, `t`, `of`, `bf` are logged. A Data issue | Per player, never pooled: `pd` within 0.03 of `t` where an offer was in the band; the right rate; `pp` against `pd` after 12-09 11:21 |
| 2 | **The served rule reads the state's prediction** (D1) | PR 8's `statePredict`; a new `SEL_V` | Regression on a seed; then step 1's reading again |
| 3 | **The photo's and the specimen's own part in the fit**, with the hand-made groupings (rows 1 and 5), on the rows logged since row 11748 | The fit's tools; the two #1820 findings on photos | The fit's acceptance test, held-out players |
| 4 | **PR 8**, the offers (#1857) | The reproducibility check of his 20:38 decision | Regression: the same served sequence with and without; the cost inside its ceilings |
| 5 | **PR 9**, the corrected value draw beside the bracket and today's rule | Steps 2 and 4; the three corrections of row 6; the weights between units and bands as a labelled starting value | Per player: distance to the aim, its spread, the share on new specimens and on missed photos, the nodes never chosen (his "one part of the tree" watch) |
| 6 | **Refits and switch-ons** | A rule for repeated looks (D8); REE-413 before any fish species or memory; REE-409 before any time link; his answer to questions 2 and 3 | Each part's acceptance test; a rules version per subject; the levels players see, as #1846 gave them |
| 7 | **PR 10**, served by blocks | Step 5's reading at rule L11's gate; routes as limits or declared exceptions (D5); REE-400 settled; the reference share (row 7); his OK, as #1846 had | Short outcomes only: the realised rate against the aim, its tails, the stops. Not which rule teaches more |
| 8 | **The path** (item 11) | His three conditions written as requirements; a limit on unsettled nodes as the fallback for the burst | At a player's first answers on a newly reached unit: right minus expected |
| 9 | **"Learned"** (item 12) | Question 4; the stock per node and band for every subject; step 3 for poor conditions in the estimate | Awards per player; false awards in the model's world; today's mastery exam kept beside it |
| 10 | **The steps** (item 14) | A format with several steps (REE-26's fix, a typed species, Down the tree); the cross-step finding | The step form against the sum on the same answers, per player |
| 11 | **Atypical-species feedback** (item 15) | Question 5; IMR-owned content (rules A1, C1) | Per player: the miss rate on those species before and after |
| 12 | **Probes** (item 13) | His approval of protected probes (REE-253) | The only test of what teaches more |
| 13 | **The Elo shown** (REE-414) | Study A (#1859) and study B are in; eight questions to put to him | His decision; then the levels shown |

**Housekeeping that should not wait:** merge the open study PRs (#1820 has a conflict; #1822, #1826, #1836 and #1838
are clean), which he approved as one batch on 12-09 13:25; one decision record and the ledger entries for his answers
of section 1.2 marked "only"; the ordered list rewritten and put in REE-395's description; rule L15's wording; REE-399's
two guards.

## 6. Off the rails?

Overall, no: the model built is the model decided, and each part enters by the same acceptance test. These are the
places where the build has drifted or stands on something he did not decide.

- **D1. The game aims with one prediction and scores with another.** Since #1846 the answer is scored by the state:
  formats, units, species, photo memory. The bracket still picks its offer on `plannedP`: the old formula with the
  old photo ratings, the old mix-up cost and the plausible choices, fed with the state's ability on a mapped scale
  [code: `model.js` `plannedP`, `quiz.js` `selPP`]. #1837 declared it ("the draw has no photo part in the state
  yet"). Its size on real answers is not measured. It will grow when the guess is switched on.
- **D2. The unit is still drawn first.** Known and accepted as temporary (Pierre, 12-07 20:41). It is why a unit out
  of reach is still served under the aim. It stays until PR 10, which is several steps away.
- **D3. A part of the decided model is missing from the list** (row 1): the difficulty of a photo and of a specimen.
  Today's scorer had it; the state does not.
- **D4. Hand-set numbers still in what serves.** The bracket's band (0.10) and its offers (2 beside the draw's own);
  the Again's and the duel's proposal rule (`CONTRAST`: 2 questions after the miss, one duel in ten, a queue of 3);
  the aim's two points; everything of yesterday's draw (`OPEN`, `RARE`, `REACH`, `TYPED`, `FORMAT`). In the new
  parts: the sea slugs' borrowed spreads (corals and fish pooled with equal weight); the Elo display's 174 points
  per logit; the guess's prior weight (2 expected picks) and floor (0.01); the acceptance level (one-sided 5%); the
  spread floor (0.02). PR 8 adds five strata drawn uniformly, one offer each. Each is labelled in its PR; none has a
  date to go.
- **D5. Routes treated apart.** The custom quiz, a comeback and the Duel tab keep the baseline rule. PR 8 leaves out
  the custom quiz, the ultimate exam, cards, exams, the mimicry pairs, the reserve's take-back and the session's
  photo window. In the model a mode is a limit on the one draw. These exceptions are written in PR text, not in the
  test that lists exceptions (rule S1).
- **D6. Subjects treated apart: none found in the rewrite's code path.** The differences are data, as the model wants:
  the corals read species, formats and a memory; the fish read units; the sea slugs borrow. One exception to the
  model's own rule: the corals' memory is served although it missed its declared bar. It is his decision; its watch
  is not set up. Outside the rewrite, the corals are still coded apart from the tree subjects (REE-416, opened
  tonight on his words «les coraux, c'est aussi un sujet en arbre»). This review did not audit the code line by line.
- **D7. A decided rule changed without his words.** Under the state, a smaller fault (Q394) moves the level like a
  full miss. The note for the switch-on asked it as question 4; his 05:28 answer covered the seconds, not this
  (#1837 says so). Question 6.
- **D8. Re-testing at every refit, switching on at the first pass.** REE-409 names the risk for time links only. No
  refit has a rhythm, an owner or a procedure, and each one moves every player's level silently.
- **D9. The record.** The reference document is not on `main`. Eight rows of section 1.2 are in Linear comments
  only, against "record each answer in the affected document and the ledger". Two things are recorded wider than
  his words: LEARNING.md gives his question on the Elo format («est-ce qu'on utilise toujours le format des Elo …
  je suis ouvert à des modifications») as the source of the display, which the integrator chose; and items 11, 12
  and 14 still read "waiting for Pierre's answers" after he answered.
- **D10. One figure given to him was wrong** (the 11 points of section 4.2). It does not change his answer on REE-407.

## 7. Questions for Pierre

They wait for his next session (Rule 0). The three most blocking come first.

1. **The order of the next steps.** You approved the list «une par une et dans l'ordre». This review finds three
   things the list lacks: the bracket was never read on the real log; the served rule and the scorer use two
   predictions; the photo's own difficulty is not in the model.
   - (a) Insert steps 1 to 3 of section 5 before PR 9. PR 8 goes on meanwhile.
   - (b) Keep the list as it is; these come after PR 10.
   - **Recommended: (a).** Step 1 is read-only and answers your own question of 12-07 14:09. Step 2 is small and
     reversible. Without step 3 the value draw of PR 9 compares questions with half of their difficulty missing.
2. **How often may a refit move players' levels?** Every part that switches on, and every refit, is a rules version:
   each player's Elo is recalculated once, silently. The first one moved the corals by a median of −32 points.
   - (a) Refits are grouped: at most one recalculation per subject per refit, every switch-on of that subject
     in it, and you get the levels before and after each time.
   - (b) Each part switches on as soon as it passes.
   - (c) Players are told with a card when their level is recalculated.
   - **Recommended: (a).** The statistical rule for repeated looks (a later cohort that confirms, or a sequential
     rule) is the agents' job and comes with it.
3. **The computed guess on for the corals?** It passes its test (8 of 10 players, p 0.017) and repairs the
   2-choice questions. It does not pass on fish yet.
   - (a) On for the corals at the next refit, with the class rates only (a few KB; most of the gain).
   - (b) The same with every pair's own rate (50 KB a reply).
   - (c) Wait until the fish pass too.
   - **Recommended: (a), after step 2.** Otherwise the gap of D1 widens.
4. **The silent check of "learned": how long is it?** You decided the bar (0.90), the certainty (90%) and the silent
   check. Its size is not decided. The study proposes today's exam size (5 questions, all right) "until real passes
   can judge it".
   - (a) Five, all right, as a starting value.
   - (b) No fixed size: the check goes on until the estimate from the player's own answers on unseen photos of the
     unit is 90% sure to be at or above 0.90, or clearly under it. It uses the two numbers you already set.
   - **Recommended: (b).** It is closer to your «ça devrait presque émerger du modèle».
5. **Atypical species beyond *Heliofungia*.** The log flags *Pocillopora acuta* (missed 65% of the time, taken for
   *Stylophora*) and *Acropora echinata* (40%, taken for *Anacropora*). The content below the genus is IMR's.
   - (a) The same treatment as *Heliofungia* for these two: a line and a photo on the genus sheet, a warning on the
     feedback. You validate the cue.
   - (b) A list in the admin of every species the fit flags, and you decide each.
   - (c) Nothing shown; the model alone.
   - **Recommended: (a) now and (b) as the standing form.**
6. **A smaller fault in the level.** Q394 (2026-11-17): a common name or the genus alone typed for a scientific name
   is a smaller fault. Under the state it now moves the level like a full miss; it still weighs the bar as before.
   - (a) Put the two weights back on the state's step until the steps exist. They are hand-set, and yours.
   - (b) Leave it as a full miss until the steps replace it.
   - **Recommended: (a).** The room exists (a weight on the answer); few answers are concerned.
7. **A photo a player has reported.** Should it be held from that player until the report is handled? Study S4
   recommended yes; it was never asked. It is the loop of 2026-12-04 18:35: a player sure of being right meets the
   same photo again.
   - **Recommended: yes.**

Not asked, because settled: the aim stays declared (question 8, 12-07 14:16); PR 10 comes back to you with its shadow
reading before it serves, as the switch-on did; REE-400 is rebuilt from a design note (12-08 05:30).

## 8. Limits of this review

- **Not read:** study B's documents in Drive (read through the comparison and REE-395's comments); the chat; the
  answer log and every sheet tab (by instruction; every figure is a PR's own).
- **Read in part:** the sub-studies S1 to S7 (their summaries and section lists; S1's evidence table) and the
  surveys A to C (through REE-395's summaries). The synthesis and the comparison were read in full, on their
  branches. The studies #1836, #1838 and #1859 were read through their PR bodies, their Linear summaries and, for
  #1838, its options section.
- **Linear:** REE-395's description and its 56 comments; REE-399, REE-400, REE-406, REE-407, REE-409, REE-412,
  REE-413 and REE-414 with their comments; REE-416 and the latest comment of REE-357. REE-401 to REE-405 by title.
- **PRs:** the descriptions of #1816 to #1860 that touch the engine (32 of them), the review threads of the six open
  study PRs, and #1857's comments. Review threads on merged PRs were not re-read.
- **Code:** `model.js` `plannedP` and the draw's constants, `quiz.js` `selPP`, the rules versions, the head of the
  served model, the fit's sign-flip code. D1 rests on that reading; its size on real answers is not measured.
- **"Carried nowhere"** means: no open Linear issue created since 2026-12-04 and no open PR names it. An older issue
  may hold a part of it.

## 9. 2026-12-11

Facts from `main` and Linear on 2026-12-11 (about 11:45 Manila). Nothing above is rewritten; where this section differs
from a status above, this section is the later one.

- **Step 2 is merged:** the bracket picks on the state's prediction, `SEL_V` 5 (REE-436, #1896).
- **The coral format double count is fixed:** the hold and `pd` count the format once under the player state (REE-472,
  #1904, merged).
- **The learning study is merged:** why the player state misses learning, the noise floor, the start and the photo
  difficulty served (REE-474, #1905).
- **PR 9, the corrected value draw on the whole-tree offers, in shadow beside the bracket (REE-479, #1907):** the PR is
  open and the issue In Progress.
- **The refit (REE-478):** the coral specimen level, the coral computed guess (class rates only) and the served noise
  estimated again, one PR, one rules version. Pierre said «ok» on 2026-12-11 09:51 to launching it with PR 9; Linear
  shows the issue in Backlog at the time of writing.
- **The player-link fix:** REE-481 (In Progress; #1908, open) makes the study prep link answers by player and keep the
  rows before the Device column; REE-482 (Backlog) is the one sheet-data extraction tool for every study.
