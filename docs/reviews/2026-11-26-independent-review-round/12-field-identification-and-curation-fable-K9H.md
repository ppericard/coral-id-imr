# ReefID review, perspective 12: field identification, taxonomy and scientific curation

| | |
|---|---|
| **Perspective** | 12. Field identification, taxonomy and scientific curation |
| **Mandate** | Assess the scientific quality and fitness for use of the knowledge and material through which ReefID teaches identification |
| **Pinned commit** | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, served on port 8112) |
| **Live site** | Not observed. Nothing in this report relies on it |
| **Date** | 2026-11-26 (external lookups on WoRMS and iNaturalist made that day) |
| **Not observed** | Real players, real administration, the IMR lecture slides and reference PDF themselves (only the lists derived from them are in the repository), the Coral Finder and the fish and sea slug field guides (cited by the project, not available to me), the project's Linear, Drive and `docs/reviews/` |
| **Helpers** | None. All checks and conclusions are mine |

## 1. Summary

1. **The curation process is unusually disciplined.** Every cue carries a source, the taxonomy is checked against
   WoRMS by a tool, presence is decided by one written rule, disagreements between sources go to a ledger instead of
   being settled silently, and agent-written text is labelled as a draft. I would keep all of this.
2. **The corals, the core subject, rest on the thinnest evidence.** The coral game holds 278 field photos from 148
   colonies (a median of 4 colonies per genus) plus 118 lecture photos, against 25,287 fish photos. Some of the most
   variable genera are taught from two or three colonies. Their identifications depend largely on one outside
   identifier.
3. **Photo identity is taken as given everywhere.** In samples I drew, 60 to 70% of observations behind game photos
   have exactly one person confirming the observer. I found no wrong photo in a small visual sample, but the project
   has no measured error rate and no step that could produce one.
4. **762 species-level ID marks are agent drafts awaiting one reviewer.** My spot check of 110 found no factual
   error. The weaker point is fitness: some marks do not separate the taxa a learner confuses, and some sea slug
   genus "ID marks" are diet or behaviour, which a photo cannot show.
5. **Two rules have side effects on scientific quality.** "Never invent" (C2) limits marks to what a web page
   happens to say. "Keep the IMR wording" (C1) leaves the app showing, for example, sister genera in two different
   families.
6. **The app teaches identification on ideal photos, while the stated use is labelling ReefCloud survey photos.**
   The project declares this limit itself. It is the largest gap between the material and its use, and several coral
   genera on the slate are separated by characters that survey photos rarely show.

## 2. What I examined and how

- **Rules and specifications:** `docs/rules/content.md`, `photos.md`, `subjects.md`, `learning.md`; `docs/spec/fish.md`,
  `seaslugs.md`, `photos.md`; `docs/DATA.md`; `judging/BRIEF.md`, `judging/FISH.md`; the two decision records on
  species marks; `data/points.json`.
- **Content data:** all 39 coral genus records (`data.json`), the 27 extra genera, every fish family record, a random
  70 of 597 fish species marks, all 78 sea slug genus records and a random 40 of 165 sea slug species marks. Scripts
  are in the scratch folder (`corals.py`, `fishstats.py`, `fishsample.py`, `slug.py`, `coralobs.py`).
- **Taxonomy:** 39 + 27 coral genera and 24 other names looked up on the WoRMS REST service, one request per second.
- **Photo identity:** the 148 iNaturalist observations behind the coral game photos, and random samples of 240 fish
  and 240 sea slug observations, read from the iNaturalist API in batches of 30 (`inat_coral.py`, `inat_sample.py`).
- **Visual check:** contact sheets at 480 px of 36 random fish photos, 24 random sea slug photos and every photo of
  three mushroom coral genera, read against their labels.
- **The app:** coral, fish and sea slug sheets, the Coral ID Key and a comparison page on the local copy, in phone
  emulation (text and screenshots in `work/12/shots/`).
- **Literature:** five searches of peer-reviewed work and one web search (section 6).

## 3. What the project does well

These are the practices I would protect in any redesign.

- **Sourced cues, by rule.** Rule C2 forbids invented categories and requires a source on every clue, label and pair
  (`docs/rules/content.md:20`). The coral records carry a source per look-alike and per tell-apart line (`lsrc`,
  `apsrc`, for example `data.json:22`).
- **A disagreement ledger.** `data/points.json` holds 76 open points (36 between sources, 17 on names, 13 for IMR
  trainers, 10 on content). It already contains most taxonomic problems I would have raised: the family of
  Plerogyra, paliform lobes in Favites, the Naso tail plates, eight sea slug species complexes, the Chromodoris
  dianae and C. alcalai confusion, and the Phyllidia ovata photos filed under other names.
- **One presence rule.** A species enters only when confirmed in the Philippines or near Dauin by counted,
  independent observers, the owner counted as one observer like any other (`docs/rules/content.md:85`).
- **Local evidence only.** Cues may not be doubted with species from other oceans (C6, `docs/rules/content.md:66`).
- **A taxonomy reference that reports and never renames** (`tools/taxonomy.py:1-17`). My WoRMS lookups agreed with it
  almost everywhere (section 4.2).
- **Honest labels.** Agent-written marks show "Draft, not yet reviewed" (`learn.js:1224`). Species that sources
  cannot separate by appearance are left without marks, with the reason recorded
  (`docs/decisions/2026-11-19-seaslug-species-marks.md`).
- **Sea slugs at the genus.** For a group full of undescribed and cryptic species this is the scientifically
  defensible unit. Layton et al. (2018) found only 5 of 39 Chromodoris taxa with a stable colour pattern [S6].

## 4. Findings

### 4.1 Corals: little material under the core subject

**How much material.** Counted from `data.json` at the pinned commit (`coralobs.py`):

| Measure | Corals | Fish | Sea slugs |
|---|---|---|---|
| Units taught | 39 genera | 67 families, 670 species | 78 genera, 206 species |
| Photos in play | 278 field + 118 lecture | 25,287 | 5,088 |
| Distinct observations | 148 | 24,185 | 5,088 |
| Median per unit | 8 photos, 4 colonies per genus | 36 photos per species | 20 photos per species |
| Candidates waiting | 807 | not counted | not counted |

Per genus, the field photos come from very few colonies: Anacropora none (4 lecture photos only), Alveopora and
Cyphastrea one colony each, Montipora, Lithophyllon, Danafungia and Goniastrea two, Porites three, Acropora five.
Montipora, Porites and Acropora are the three most species-rich and variable genera on the slate. 193 of the 278
field photos are the owner's own.

**Species and growth-form coverage inside a genus is narrow.** All 7 Goniastrea photos are labelled *G. pectinata*,
a species with short valleys, while the lecture cue teaches "shared walls, sub-angular corallites"
(`data.json:35`). Echinopora is 5 *E. horrida* and 3 *E. pacifica*, with no plating form. Pachyseris is 7 *P. rugosa*
and 1 *P. speciosa*. Tubastraea is 7 *T. micranthus* and 2 *T. coccinea*. A learner can score well here by
recognising a handful of colonies and still fail on the next colony of the same genus. The research on this is
mixed: broad sets of examples improved transfer when novices learned rock categories [S10] and variability
generally supports generalisation [S11], but coherent, typical examples helped more in other designs [S12]. What is
not in doubt is that 2 to 4 colonies cannot represent Montipora or Porites.

**Whose identification.** Rule P1 accepts a coral observation in the Philippines when one named iNaturalist
identifier agrees at the genus (`docs/rules/photos.md:56`). The 148 observations, read on 2026-11-26:

| Measure | Count of 148 |
|---|---|
| Research Grade / Needs ID | 85 / 63 |
| Identified to species / genus | 116 / 32 |
| Other identifiers besides the observer: 0 / 1 / 2 / 3 | 3 / 99 / 41 / 5 |
| Observations in which the same single identifier took part | 119 |
| Observations where that person is the only other identifier | 79 |

So the genus of most coral game photos rests on the observer plus one person. That person may be excellent, but it
is a single point of failure, and nothing in the repository measures agreement with a second specialist. Genus-level
agreement among trained annotators is reported as high for distinctive genera on survey images [S1, S2], and family
level was the most reliable in Ninio et al. (91% ± 7) [S2]. The molecular revisions the project cites also report
misidentified specimens inside morphologically complex genera such as Platygyra and Acropora [S4].

**Species labels on coral photos overstate what a photo can show.** The sheets caption photos with species names
(*Favites colemani*, *Dipsastraea lizardensis*, *Mycedium robokaki*). Coral species are defined on skeletal
characters, many at sub-corallite scale [S3, S5], and 63 of these observations are not Research Grade. The game asks
only the genus, so the harm is small, but the caption reads as fact. One label is also misspelt: "Echinopora
pacificus" (WoRMS: *E. pacifica*).

**Separating some slate genera needs characters photos seldom show.** The slate has five free-living mushroom
genera (Fungia, Lithophyllon, Danafungia, Lobactis, Ctenactis) and Pleuractis is off the slate. The cues that
separate the first three are septal tooth size around 1 mm and a domed centre (`data.json:25`). On the contact
sheets I could not tell the Fungia photos from the Lithophyllon photos by those cues at 480 px, and each genus is
shown through two or three individuals. The same holds for Favites, Dipsastraea, Astrea and Goniastrea, where the
project's own notes record that walls, budding and paliform lobes each fail for some Philippine species
(`data.json:35`, points `paliform-lobes-separator`, `favites-budding`). The app has no way to teach "this photo
cannot be taken below family", which is a normal and correct outcome in survey labelling.

**Displayed families.** 36 of 39 slate families match WoRMS. Three differ by the C1 choice to keep IMR's wording:
Plerogyra (Euphylliidae; WoRMS Plerogyridae), Pachyseris (Agariciidae; WoRMS Pachyseridae [S4]) and the spelling
Diploastreidae. Each has a sourced note in the data and a point in the ledger; on the Plerogyra sheet I captured, the
note does not appear before "More details". All 27 extra genera match WoRMS.
The result is an inconsistency inside the app: Plerogyra's sheet is headed "EUPHYLLIIDAE" while its nearest
relative Physogyra is filed under Plerogyridae (`data.json:22`, `data.json:165`).

**Fit with the stated use.** The subject is introduced as "The coral genera of the IMR slate, as on ReefCloud
photos", but rule L15 sets the goal as "ID on ideal photos" and parks survey-like images
(`docs/rules/learning.md:279`). The ledger still asks which corals IMR labels "Astrea" in ReefCloud (point
`astrea-reefcloud`) and how to label Paragoniastrea, Coelastrea and Paramontastraea. Until a table maps each slate
label to a taxon concept and a fallback label, a learner can master the app and still label inconsistently.

### 4.2 Fish

**Names and classification are handled well.** The game shows the name the IMR reference list uses, with "now X in
WoRMS" beside it for 27 species, and accepts both when typed (`docs/spec/fish.md`, "Names"). Families follow the
regional guide's 20 groups with WoRMS families recorded beside them. My lookups agreed with the tool's output for
Pycnochromis, *Pteropterus antennatus*, *Stegastes lacrymatus*, *Siganus fuscescens*, Epinephelidae and others.

**One note has gone stale, which shows the notes need a date.** The sheet for *Diproctacanthus xanthurus* says "now
Labropsis xanthura in WoRMS" (`fish.json:673`; `tools/taxonomy.json:760`, WoRMS record dated 2025-10-27). On
2026-11-26 the WoRMS service returned *Diproctacanthus xanthurus* as accepted and *Labropsis xanthura* as a
superseded combination. The same sheet's genus marks tell Diproctacanthus from Labropsis. A reference that moves in
both directions cannot be quoted without a date and a refresh interval.

**Species marks: accurate in my sample, uneven in usefulness.** All 597 species marks are drafts written by agents
in one pass from Reef Life Survey (314 citations), FishBase (298) and Fishes of Australia (113), each quote checked
by script against the page (`docs/decisions/2026-11-19-fish-species-marks.md`). In 70 random species I found no
statement I know to be wrong. Three limits remain:

- *Sources are global compilations with an Australian weight.* Colour in several reef fish varies by region, and 77%
  of fish photos in play come from outside the Philippines (19,365 of 25,287). Rule C6 asks for local evidence for
  cues; the marks and photos do not yet meet its spirit at species level. At family level, where the main game is
  played, this matters little.
- *Some marks do not discriminate.* Soldierfishes and Squirrelfishes carry identical family marks ("Large, very
  rough scales; spiny edge to the gill cover", "Forked tail") although they are a declared look-alike pair
  (`fish.json:117`, `fish.json:119`). The standard field character, the long cheek spine of squirrelfishes, is absent,
  presumably because no page read stated it in a quotable sentence.
- *Some marks cannot be seen on a photo.* "Dorsal fin with 10 spines and 9-10 soft rays" (Emperors) and "Each pelvic
  fin has a spine at both ends, with 3 soft rays between" (Rabbitfishes) are correct key characters for a specimen
  in hand, not for a learner on a survey video.

**Family cues from IMR that the ledger already questions** (wrasses with "no visible teeth", the angelfish spine
"on the gill cover", two scalpels on every unicornfish) stay on screen unchanged while their points wait.

### 4.3 Sea slugs

**The classification is current, perhaps ahead of its users.** Families and genera follow WoRMS as read in November
2026 (Bermudella, Cabangus, Tomoberthella, Pelagella, Myrrhinidae, Samlidae). The standard regional guide of 2018
uses older names for several of these. The species sheet for *Bermudella brunneomaculata* shows the English name
"Brown-blotched okenia" but, before "More details", no line saying "formerly Okenia", which a learner holding the
book needs (the former name appears only inside a source citation).

**Species marks.** In 40 random species I found none I know to be wrong, and they read as careful colour-pattern
descriptions. One I could not reconcile with my own memory of the animal (a "broad yellow mantle rim" on
*Chromodoris dianae*); a fetch of the cited page returned that wording, so the mark is faithful to its source. That
is the general limit of the method: a script proves the quote exists, not that the page is right or that it
describes Philippine animals.

**Genus "ID marks" that are not visual.** Six of 78 genera have only diet, habitat or behaviour as their mark:
Nembrotha ("Often seen feeding on sea squirts"), Tambja, Gymnodoris ("A hunter that eats other sea slugs"), Elysia,
Phestilla and Tenellia (`seaslug.json:941` for Nembrotha). Two genera, Ardeadoris and Verconia, have none. These are the units the game asks.
Nembrotha is a well-characterised genus on sight; the marks are thin because rule C2 allows only what a read source
states, in a sentence that can be quoted.

**Look-alikes derived from very few events.** A "data look-alike" is created from iNaturalist identifications where
one genus was taken for the other: Nembrotha and Chromodoris on "2 in the Philippines, 4 worldwide", Nembrotha and
Hypselodoris on "1 in the Philippines, 9 worldwide". Some such pairs are real resemblances; counts this small cannot
separate a resemblance from a mis-click. The design lets players' answers drop a pair later, which is a sound
safety net once there are answers.

### 4.4 Photo identity, across subjects

The fish rubric states the position plainly: "The species is the iNaturalist identification by human experts
(Research Grade, or Pierre's own), taken as given: no field says whether a photo shows the right species"
(`judging/FISH.md:427`). The judging agent rates how the animal is shown, never what it is.

| Sample (2026-11-26) | Research Grade | One other identifier only | Two or more |
|---|---|---|---|
| Fish, 240 random observations | 240 | 169 (70%) | 71 |
| Sea slugs, 240 random observations | 207 (33 genus-level, Needs ID) | 145 (60%) | 95 |
| Corals, all 148 | 85 | 99 (67%) | 46 |

iNaturalist's own experiments estimate Research Grade accuracy at about 95% overall [S13], and expert reviews give
92 to 97% in well-known plant floras [S8]. Accuracy varies by group and is poor where identification needs
characters a photo lacks [S9]; one marine study found the quality grade an inadequate proxy for accuracy [S7].
Applied to 25,287 fish photos, a 3 to 5% error rate would mean roughly 760 to 1,260 wrongly labelled photos. That
range is an extrapolation from other groups, not a measurement of these photos. Most
errors fall within a family, so the family-level game is barely affected. The species sets, the look-alike duels
and the species achievements are affected in proportion.

My visual sample found no clear error in 36 fish and 24 sea slug photos, with three or four I could not judge at
480 px. With 60 photos that only bounds the error rate below about 5%. It is not a measurement.

### 4.5 Rules and governance

- **C2 protects against invention and also blocks expertise.** An experienced identifier's diagnostic sentence
  cannot be written unless a page says it. The outcome is visible in the non-discriminating and non-visual marks
  above. The rule's purpose is traceability; a signed, dated expert statement is also traceable.
- **C1 is a social rule with a scientific cost.** It is reasonable not to embarrass trainers. But learners see the
  questioned cue in the highlighted box and the correction behind "More details", and 13 trainer questions and 36
  source conflicts are open at once.
- **One reviewer.** 762 draft species marks, 76 open points and 807 coral candidates all wait for the same person.
  The agents produce sourced material far faster than one curator can validate it. Without a second reviewer the
  "draft" label will become permanent, and learners will stop noticing it.

## 5. What I would keep and what I would change

**Keep:** the source on every line, the ledger, the presence rule, the taxonomy tool, draft labels, the sea slug
game at the genus, the refusal to describe species that sources call inseparable.

**Change, in order of value for the stated use:**

1. **Widen the coral base before adding anything else to the corals.** Set a floor per genus in *colonies*, not
   photos (I would start at 12 to 15, more for Montipora, Porites and Acropora), and track a small coverage table
   per genus: growth forms present at Dauin against colonies in play. The 807 waiting candidates are the obvious
   source. This is a better use of review time than polishing fish species marks.
2. **Give each photo an identity grade and measure the error rate.** Three levels are enough: community consensus
   of three or more, observer plus one, checked by a named specialist for this project. Then have a second
   specialist blind-check a random 200 photos per subject, and all coral photos. That yields the number the project
   lacks and tells whether the single-identifier dependence matters.
3. **Write the label crosswalk for corals.** One table: slate label, WoRMS concept, species recorded at Dauin under
   it, former names, what to label when the genus cannot be read, and the family fallback. It settles several ledger
   points together and is the document a second deployment would need first.
4. **Teach the limit of a photo.** Add questions whose right answer is the coarser rank ("mushroom coral, genus
   not readable", "faviid-like Merulinidae"). Calibrated restraint is part of identification skill, and it matches
   how survey labels are used.
5. **Admit a second kind of source under C2: a named reviewer.** Let a specialist add or correct a mark with name
   and date, stored like any source. Recruit one outside reviewer per subject for a bounded pass, starting with
   the marks of declared look-alike pairs, where a non-discriminating mark costs most.
6. **Mark non-visual marks as such.** Label diet, behaviour and count characters "habit" or "in hand", and require
   at least one mark visible on a photo for every unit the game asks.
7. **Date the taxonomy notes and set a refresh interval.** "Now X in WoRMS (read 2025-10)" is honest; an undated
   note that WoRMS has since reversed is not. Add "formerly" lines on sea slug sheets for names newer than the 2018
   guide.
8. **Caption coral photos by genus,** with the species as "identified as" in the enlarged view only.
9. **Raise the threshold for data look-alikes,** or show them as "sometimes confused on iNaturalist" until players'
   answers confirm them.

A larger reframing worth considering: the project's scarce resource is not content but **verification**. Agents
can source text and fetch photos without limit. A design organised around verification would show, for every photo
and cue, who checked it and how, and would spend the owner's time on sampling and adjudication instead of line by
line approval.

## 6. What must be checked with people

- Whether RAs trained on these close, well-lit photos label ReefCloud points more accurately and more consistently
  with each other. Only paired labelling of the same survey images before and after training can show it.
- Agreement between two coral specialists on the genus of the 396 coral game photos, and on which slate genera are
  readable at survey resolution.
- Whether learners read the "Other sources" notes and the draft labels at all.
- Whether species marks drawn from Australian sources fit the animals RAs see at Dauin, judged by someone who dives
  there.
- Which answers the IMR trainers give to the 13 trainer points; several change what the app should teach.

## 7. Limits and uncertainties

- My visual checks used 480 px images and small samples. I did not verify any coral photo to genus; I only looked
  at what the photos can show.
- Counts of identifiers come from iNaturalist on one day and change as people add identifications. `data.json`
  carries no non-Research-Grade flag on the coral photos, so the 63 Needs ID observations may have changed grade
  since they were fetched, or be accepted under the trusted-identifier clause.
- My judgement of marks rests on my own knowledge of these animals, not on the field guides, which I could not
  open. "No error found" in 110 marks does not rule out an error rate of a few percent.
- I did not read the IMR slides or the reference PDF, so I cannot say how faithful the IMR cues are to them.
- The WoRMS discrepancy for *Diproctacanthus* rests on the REST service's answer that day; I did not read the
  editors' note behind the change.
- The local server could not be started in the form the brief gives (a session permission check refused it twice);
  binding it to 127.0.0.1 with `--directory` worked. The project's shell guard also refuses inline scripts, so every
  script was written to the scratch folder and run by name.

## 8. Sources

Project evidence is cited in the text as `path:line` at the pinned commit. External sources:

- [S1] Beijbom et al. 2015, [Towards Automated Annotation of Benthic Survey Images: Variability of Human Experts and Operational Modes of Automation](https://consensus.app/papers/details/w:7f10b761-811f-44a2-adec-fb628fc9581f/?utm_source=claude_desktop), PLoS ONE.
- [S2] Ninio et al. 2003, [Estimating cover of benthic organisms from underwater video images: variability associated with multiple observers](https://consensus.app/papers/details/w:40f49859-47c1-4eef-bc4c-40b9a70c81ca/?utm_source=claude_desktop), Marine Ecology Progress Series.
- [S3] Huang et al. 2014, [Taxonomic classification of the reef coral families Merulinidae, Montastraeidae, and Diploastraeidae](https://consensus.app/papers/details/w:c558f4ef-aad3-4752-8201-88bb11ff4a3c/?utm_source=claude_desktop), Zoological Journal of the Linnean Society.
- [S4] Quek et al. 2023, [A hybrid-capture approach to reconstruct the phylogeny of Scleractinia](https://consensus.app/papers/details/w:802aea9e-d324-40f9-9aa9-33f7866c03e8/?utm_source=claude_desktop), Molecular Phylogenetics and Evolution.
- [S5] Kitahara et al. 2016, [The New Systematics of Scleractinia: Integrating Molecular and Morphological Evidence](https://consensus.app/papers/details/w:37e665b7-6fc8-408d-af0e-beab300007a3/?utm_source=claude_desktop), Springer.
- [S6] Layton et al. 2018, [Flexible colour patterns obscure identification and mimicry in Indo-Pacific Chromodoris nudibranchs](https://consensus.app/papers/details/w:e2b2fde0-d249-4fe0-a4c1-f296f049df0d/?utm_source=claude_desktop), Molecular Phylogenetics and Evolution. See also Papu et al. 2022, [Phyllidiidae: an integrative taxonomic approach including chemical analyses](https://consensus.app/papers/details/w:dcdcbc7a-420d-4249-b05a-6dc55e5240be/?utm_source=claude_desktop), Organisms Diversity & Evolution.
- [S7] Ackland et al. 2024, [A Method for Conveying Confidence in iNaturalist Observations: A Case Study Using Non-Native Marine Species](https://consensus.app/papers/details/w:7d2ae10b-5027-4748-91b1-d0d91bea2d25/?utm_source=claude_desktop), Ecology and Evolution.
- [S8] Mesaglio et al. 2025, [Expert identification blitz](https://consensus.app/papers/details/w:dfaf306d-05eb-477e-9ab7-0c456fc247f1/?utm_source=claude_desktop), Plants People Planet.
- [S9] Allen et al. 2022, [Assessing Identification Accuracy of Research Grade iNaturalist Observations in Lichens and other Taxonomically Difficult Organisms](https://consensus.app/papers/details/w:10570253-ddcc-4a9d-a4c2-77e13615bd0c/?utm_source=claude_desktop), Biodiversity Information Science and Standards. See also Campbell et al. 2023, [Identifying the identifiers](https://consensus.app/papers/details/w:b1475ec0-e276-4727-93bf-5589f46d8ce3/?utm_source=claude_desktop), BioScience.
- [S10] Nosofsky et al. 2018, [Model-guided search for optimal natural-science-category training exemplars](https://consensus.app/papers/details/w:9be29fae-7a17-429f-b9cc-c0575516ffae/?utm_source=claude_desktop), Psychonomic Bulletin & Review.
- [S11] Raviv et al. 2022, [How variability shapes learning and generalization](https://consensus.app/papers/details/w:b5f9df60-a8a2-470b-809e-7a6aa6af62a5/?utm_source=claude_desktop), Trends in Cognitive Sciences.
- [S12] Bowman et al. 2020, [Training set coherence and set size effects on concept generalization and recognition](https://consensus.app/papers/details/w:8ee15226-0542-4564-b482-6d890a958b5d/?utm_source=claude_desktop), Journal of Experimental Psychology: Learning, Memory, and Cognition.
- [S13] iNaturalist, observation accuracy experiments, 2024: [first estimate, 95% for Research Grade](https://inaturalist.ala.org.au/posts/89255-we-estimate-the-accuracy-of-research-grade-observations-to-be-95-correct), [second experiment](https://www.inaturalist.org/blog/90263), [larger experiment](https://inaturalist.ala.org.au/posts/91400-a-larger-experiment-to-learn-about-the-accuracy-of-inaturalist-observations).
- World Register of Marine Species, REST service `https://www.marinespecies.org/rest/AphiaRecordsByName/`, read 2026-11-26 (results kept in `work/12/worms_*.json`).
- iNaturalist API `https://api.inaturalist.org/v1/observations`, read 2026-11-26 (results kept in `work/12/inat_*.json`).
- SEASLUG.WORLD, [Chromodoris dianae](https://en.seaslug.world/species/chromodoris_dianae), read through a fetch tool's summary, 2026-11-26.

Upgrade to Consensus Pro to include more data like study design and key takeaways for every result.: https://consensus.app/pricing/?utm_source=claude_desktop
