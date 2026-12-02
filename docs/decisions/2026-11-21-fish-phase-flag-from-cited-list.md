# The fish phase flag comes from the cited phase list too, and the phase card names the list's sources

Date: 2026-11-21. PR: #1395. Rules or docs touched: judging/FISH.md "Tags", "The phase flag caps nothing"; docs/FISH_PATH.md
"Juveniles and colour phases"; tools/fish_phases.json `_doc`

## Context

The phase flag `p` marks every photo of a species whose sexes or colour phases look different. Until now the tool added
it only to the entries marked `dimorph` in `tools/fish_source.json`, where the IMR presentation's phase lines say so:
the Parrotfishes and the Anthias, 30 species. The flag decides one thing in the game: a photo judged male, female or
in a colour phase brings the sex or colour phase card ("Careful: this species' males and females can look very
different") only when it carries the flag (`core.js` `phaseKind`).

The cited phase list `tools/fish_phases.json` (#1342) records, for each species in play, whether a solid source
documents its sex or colour phases. It was read by no tool.

## Decision

- **The flag comes from either source.** A species' photos carry `p` when its entry is marked `dimorph`, or when the
  list's `sex` or `ip_tp` verdict is `yes` (`tools/fish_judge.py` `phase_flag`). Pierre, 2026-11-04 (the "Fish photo
  judging, next" row): species-level sex and colour-phase flags from a cited source, with explanation cards for
  juveniles and phases. Pierre, 2026-11-20 19:28: «la parole d'IMR, c'est pas la vérité absolue. C'est une source
  solide parmi d'autres sources solides».
  - A sub-adult alone (`sub` yes, no sex or initial and terminal phases) adds no flag. Such a photo keeps the juvenile
    card's "Sub-adult" (`quiz.js` `juvCard`).
  - A `conflict` adds no flag. It stays a point for Pierre (rule C5).
  - The two IMR `dimorph` species the list does not flag (*Calotomus spinidens*, *Pseudanthias cheirospilos*: both
    `unknown`, no source found) keep the flag from IMR.
- **The tool adds it everywhere the photo's tags are built.**
  - The judged candidates (`tools/judging_fish.py` `entry`; `data/suggest.json` re-applied with `judging_fish.py rep`:
    4,221 tags gained `p`, nothing else changed).
  - The reference photos (`tools/fish_game.py` `ref_play`).
  - Pierre's own tags at the build (`tools/fish_game.py` `phased`). The flag is the tool's, never typed, so a photo he
    tagged before the list flagged its species gets it too. Nothing in `curation.json` changes (rule A1).
- **The card names its source** (rule C2). `tools/build_fish.py` `phase_sources` writes the list's sources into
  `fish.json` species `phs` {k, src}.
  - The card shows them under the photos ("Source: Reef Life Survey").
  - It keeps the IMR lines on sexes or phases. An IMR family line on juveniles (the Angelfishes) is not shown on a sex
    card.
  - A species whose list verdict is the initial and terminal phases only (`k` `phase`: six wrasses) gets the title
    "this species' colour phases can look very different" (integrator's call, easy to correct).

Integrator's call, easy to correct: the card's source line and its wording; the `phs` field's format.

**Counts on the build of 2026-11-21** (`fish-game.json`):
- 97 species flagged by the list (89 sex, 8 initial and terminal phases only); 69 of them were not flagged before.
- 3,176 photos in play gain `p`; 543 of them (54 species) are judged or annotated male or female, so they can now
  bring the card.
- The card shows once per subject and player (`quiz.js` `phaseSeen`), so a player who has seen it sees nothing new.

## The photos re-judged for phases, measured first

The judging process and rubric are agreed (judging/FISH.md, `phase`); the judge is Opus 5.5 high. Only the reading
configuration was measured (docs/INTEGRATOR.md "A large judging or boxing pass is measured first").

- **Bench**: the 99 adult photos in play of flagged species on which Pierre set a phase in the admin (his phase is the
  gold), read blind (the sheets name the species and the list's quotes, never his phase, the observer's annotation or
  the photo's current phase). Threshold written before: precision 95% or more, coverage 70% or more.
  - 30 tiles of 260 px per sheet (the cheapest): precision 95.9% (70 of 73 tags), coverage 70.7%.
  - 12 tiles of 480 px (the usual fish sheet): precision 98.8% (79 of 80), coverage 79.8%. Read second, after the
    first reading's error list had been seen, so it is an upper bound.
  - The three errors of the cheap reading are subtle phases: two plain red *Paracheilinus carpenteri* Pierre calls
    male, one brownish *Halichoeres argus*.
  - The cheapest configuration passes, so it does the bulk.
- **The judge's rule**: a phase only where the species' quote lets the photo be read. Otherwise no tag, never `unsure`,
  which would take a photo in play out of the game.
  - No tag for species whose quote names no colour (*Genicanthus lamarck*: "different colors in mature adults only";
    *Amphiprion frenatus*), or whose differences do not tell one photo (*Epibulus brevis*).
  - No tag where the difference is too fine for a tile (*Parapercis clathrata*'s gill spot), or a matter of degree
    (*Thalassoma lunare*, "similar but more blue"; *T. hardwicke*, "similar with growth").
  - No tag on a *Rhinomuraena quaesita* with a yellow head on a blue body: between male and female, and its
    transitional stage is a point for Pierre (`data/points.json`, rule C5).
  - The species left untagged and why: `judging/fish-phase-rejudge.json` `untagged`.
  - Where both the sex and the initial and terminal phases are sourced, female and male; but for *Halichoeres
    hortulanus* the chequered initial phase is tagged `intermediate`. The observers call 7 of these photos male, and
    the initial phase covers both sexes.
- **Batch 1** (2026-11-21): the newly flagged species with the most photos first. Of the first 900 photos of the bulk
  list (30 sheets), 690 were read (23 sheets); 7 sheets (210 photos) were left unopened because their species get no tag
  from a tile (above), 18 of them photos of *Stethojulis strigiventer* and *Oxycheilinus bimaculatus*, still to read.
  - 314 phases written in 16 judging files (female 127, male 155, intermediate 24, terminal 8), then
    `judging_fish.py codes` (only `ph` changed in `data/suggest.json`) and `one`.
  - Every photo read, with its tag or none: `judging/fish-phase-rejudge.json`, so the next batch starts where this
    one stopped.
  - Drift: 5% of the tags (16 photos) re-read on 480 px tiles by the same reader soon after, all 16 the same (weak
    evidence).
  - Against the observers' iNaturalist sex annotations where they name one: 143 of 145 sex tags agree. 9 more are
    initial-phase tags where the observer wrote male.
  - Every unit these species belong to (species, genus, family) already had a sex or colour phase photo in play, from
    the observers' annotations. So no unit gains a new variant group, and no "Learned" mark can be taken by this batch.
- **The bulk list from batch 2 on** skips every photo the ledger lists and every species its `untagged` names: 2,432
  photos. A species whose unit (the species, its genus or its family) had no sex or colour phase photo in play would
  gain a new variant group with its first tag, so its photos come last and their tags wait for the integrator (25
  species, 654 photos; Q391 b: "Learned" asks a right answer on each group).
- **Batch 2**: the 927 photos of the other newly flagged species, mostly wrasses (31 sheets).
  - The first reading (2026-11-21, 252 tags) failed its drift check: 4 to 5 of 53 sampled tags wrong at 1024 px (7.5
    to 9.4%, above the 5% the reading was accepted on), so none was written (#1421).
  - **Re-read** (2026-11-22, written): the same reading, blind to the first, one effort level up (AGENTS.md: a miss of
    thoroughness). The re-read takes a tag only where the tile shows a mark the quote names; where a quote describes
    one side only, only that side is tagged (*Thalassoma amblycephalum*: the initial phase's stripe; *Synchiropus
    morrisoni*: the male's striped fin). 184 tags read; the 9 *Iniistius pentadactylus* tags dropped (below); **175
    phases written** in 19 judging files (male 99, female 49, intermediate 17, subadult 7, terminal 3). Then
    `judging_fish.py codes` (only `ph` changed in `data/suggest.json`, for 175 photos), `one` and `rep`.
  - Drift, the rule written before each sample was drawn: 20 tags (10%, so that 5% is a whole tag) re-read on 12
    tiles of 480 px a few minutes later, then 20 more about 1 h 45 min later, never a photo seen otherwise: 38 the same,
    0 different, 2 abstentions, both settled at 1024 px as the bulk's tag. 0 of 40 wrong.
  - Against the observers' sex annotations: 53 of 56 agree. The 3 others are female where the observer wrote male
    (*Coris gaimard*, *Hologymnosus doliatus*, *Halichoeres biocellatus*); at 1024 px each shows the quote's female
    marks. 3 more are initial-phase tags where the observer wrote a sex.
  - Against the first reading: 156 of the 175 the same, 18 tagged by the re-read only, 1 different (a *Labroides
    bicolor* the first called intermediate: at 1024 px its head and front are deep blue, the quote's male).
  - The nine species the first reading found untaggable from a tile were looked at again: still none. *Iniistius
    pentadactylus* joins them: its photos with the female's white patch with red scale margins also show a row of
    small spots along the lateral line, which the quote says females lack (plain on 4 of the 5 looked at at 1024 px).
  - Every unit of these 19 species already had a sex or colour phase photo in play: no new variant group.
  - The ledger's batch 2 is the re-read (the first reading stays in #1421).
- **Batch 3** (2026-11-21): the IMR `dimorph` entries' photos (Parrotfishes, Anthias) with no phase judged, then the
  18 photos of batch 1's unopened sheets: 806 photos (27 sheets), 430 phases written in 27 judging files (terminal
  253, female 166, male 11), in the words those files already use (`terminal` and `female` for the parrotfishes,
  `male` and `female` for the Anthias). Then `judging_fish.py codes` (only `ph` changed in `data/suggest.json`, for
  430 photos) and `one`.
  - Drift: 44 tags (10%, so that 5% is more than one photo) re-read on 480 px tiles after a gap: 40 the same, 1
    different, 3 abstentions. Settled at 1024 px, the bulk was right on 3 and undecided on 1 (a *Scarus niger*), whose
    tag was dropped: 0 of 44 wrong.
  - Against the observers' sex annotations: 163 of 167 agree.
  - Every unit of these 27 species already had a sex or colour phase photo in play: no new variant group.
- **Batch 4** (2026-12-02): the 25 species held because a first tag gives a unit a new variant group, and *Ostracion
  cubicus* and *Antennarius striatus* (#1402). Pierre, 2026-12-01 20:05 Manila, on writing their tags: «pour la
  question 3, je vais suivre ta recommandation, donc écrire les marques»; 2026-12-02 05:39, the reading pass (rule P7):
  «l'accord pour la passe de lecture, écrire les marques, oui»; 06:42: «tu peux aussi lancer les étapes de jugement
  dont on a parlé, que j'ai déjà validées».
  - Recounted first: 671 photos in play with a candidate judgement, no juvenile flag and no phase (625 of the 25
    species, 46 of the two others; *Iniistius dea* has none, its 13 photos in play are juveniles). The batches before
    read the same set: in play, no juvenile flag.
  - The same reading (30 tiles of 260 px, read species by species with its quotes), 30 sheets; 44 close calls settled
    on the 960 px files (640 px each). **83 phases written** in 15 judging files (male 62, subadult 12, female 9), then
    `judging_fish.py codes` (only `ph` changed in `data/suggest.json`, for 83 photos, the pass of 15 species dated),
    `one` and `rep` (nothing to change).
  - Drift, the rule written before the draw: 20 tags (21%, so that 5% is one whole tag), drawn at random among the tags
    never looked at at 960 px, re-read blind on 12 tiles of 480 px after a gap; accepted at 1 wrong tag or fewer. The
    first sample: 16 the same, 4 abstentions; settled at 960 px, 1 wrong (a *Thalassoma jansenii* read female: yellow
    bands behind its white one, the quote's male) and 3 undecided. So every tag of the classes behind them was looked
    at at 960 px: the other *T. jansenii* females (one more male, two undecided), the *Petroscirtes variabilis* females
    (one undecided: yellow-olive, not the quote's sea-green) and the *Naso annulatus* subadults (all five have the long
    horn the tiles hid: the striped tail does not tell a subadult, and the species joins `untagged`). Undecided tags
    were dropped, wrong ones corrected. A second sample of 20, never a photo seen before: 20 the same. Pooled after the
    fixes: 1 of 40 wrong.
  - Against the observers' sex annotations: 2 of 2 agree (few of these photos carry one).
  - Untagged from a tile, and why: `judging/fish-phase-rejudge.json` `untagged` (9 species added: *Naso annulatus*,
    *N. brevirostris*, *Oplopomus oplopomus*, *Caranx sexfasciatus*, *Coris batuensis*, *Parapercis cylindrica*,
    *P. xanthozona*, *Vanderhorstia ambanoro*, *Antennarius striatus*). *Monotaxis grandoculis* and *Plectorhinchus
    vittatus* were read and got no tag: no photo showed the quote's stage clearly. *Ostracion cubicus* gets subadults
    only: its sex quote names no colour.
  - New variant groups (Q391 b): 21 units gain their first sex or colour phase group: 14 species, 6 genera (*Labropsis*,
    *Novaculoides*, *Petroscirtes*, *Platax*, *Plectorhinchus*, *Pomacanthus*) and one family (Spadefishes). The
    family-level units of the 2026-11-21 list (Emperors, Surgeonfishes) gain none, their species' photos having no tag.
  - "Learned" marks that move: none. Read from the sync sheet (read-only) on 2026-12-02: no player holds a fish
    Learned mark (the saved progress's `mx`, Progress data; the RAs tab's Learned column is 0 for every player), so the
    replay takes none away. In the Answers tab, 7 of the 9 players with fish answers answered on these units (72
    answers on the Spadefishes, 2 on *Pomacanthus*): the new groups will ask them a right answer on a variant before
    a mark there.
- **Left**: the 384 reference photos with no candidate copy have no phase field in `tools/fish_judge.json`, so a
  judged phase cannot be written for them yet.

## Consequences

- The draw, the ease and "Learned" do not read the flag. They read the photo's phase (`core.js` `varKindOf`), which
  this change leaves as it is. The re-judge adds phases; check each batch's units for a new variant group first.
- With batch 4, the bulk list of 2026-11-21 is read (REE-52). Photos that came into play since, on species read
  before, were not checked here; the reference photos with no candidate copy are left (above).
- `core.js` `phaseKind`'s comment and `Code.gs`'s copy still name only the dimorph entries. `core.js` was held by
  another PR; the comment is corrected with its next change.
- The admin's Phase row still shows only for an entry with IMR phase lines or `dimorph` (`admin-fish.js`, `admin.js`
  Photo review).
