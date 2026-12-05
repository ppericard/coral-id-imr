# Heliofungia has two species: where the app says it, and what it says (REE-397)

Design proposal (docs only, Linear REE-397), 2026-12-05. It changes no data, no builder and no app code: Pierre asked to
think it through first (2026-12-05 06:48 Manila). Labels (rule W11): **[sourced]** read at the source named, **[repo]**
read in this repository's code or data, **[inference]** my reading, which can be wrong. Screenshots: section 8.

## 0. Why, and what Pierre asked

A verified coral player missed photos of *Heliofungia fralinae* several times on 2026-12-04 and argued, in the reports,
that a *Heliofungia* has "long tentacles and white tips" (REE-397: reports `mx8qr5wj5ovz`, `mx8quuy0j4l6`,
`mx8r5wavmxdh`). Those words are the game's own cues, which describe *H. actiniformis* only [repo].

Pierre's request, kept within its scope (REE-397 comment of 06:48, in French): on the **genus sheet**, the history
(monotypic until 2011; two species since, with the paper and its reasons: molecular phylogeny, skeletal
microstructure, other criteria hard to see by eye; every source accepts it except Corals of the World); in the **ID
tips**, "only two species, both at Dauin" where the tips are Dauin's, and in the general tips "two species: the first
known with its features, the second with different ones"; on the **feedback after a miss**, a clear warning that this
species is a *Heliofungia* too, that the two look quite different, probably with a link to the sheet. Short in each
place, but a strong warning, "because many people learned *Heliofungia* on the first species only".

## 1. Sources

| Source | How far read |
| --- | --- |
| Gittenberger A., Reijnen B.T., Hoeksema B.W. (2011) A molecularly based phylogeny reconstruction of mushroom corals (Scleractinia: Fungiidae)… *Contributions to Zoology* 80(2): 107-132 ([Naturalis PDF](https://repository.naturalis.nl/pub/376596/CtZ80-02_107-132_Gittenberg.pdf)) | **[sourced]** p. 125 (the *Heliofungia* paragraph), the fig. 10 caption, the results paragraph on *H. fralinae*'s position (ITS and COI trees); the rest not read for this note |
| Corals of the World (Veron et al.), factsheets [*Fungia fralinae*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/fungia-fralinae/) and [*Heliofungia actiniformis*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/heliofungia-actiniformis/) | **[sourced]** Characters, Colour, Similar species, Abundance and the taxonomic note, read at the page on 2026-12-05 |
| WoRMS (AphiaID 206539), GBIF backbone, iNaturalist | **[sourced] by the integrator** on 2026-12-05 06:32-06:40 (REE-397 comment): both species accepted, *Fungia fralinae* a superseded combination; not re-read here. [Wikipedia, *Heliofungia*](https://en.wikipedia.org/wiki/Heliofungia) lists the same two (read at the page) |
| Presence near Dauin (rule C8, Research Grade within 40 km, at least 2 observers) | **by the integrator**, same comment: *H. actiniformis* 9 observations by 7 observers, *H. fralinae* 5 by 2 (exactly at the threshold); not re-run here (rule C7). `data/presence.json` also confirms both for the Philippines by test (2) [repo] |
| The game's photos | **[repo]** `data.json`, `data/cand.json`, `curation.json`; three *H. fralinae* photos and one *H. actiniformis* photo looked at (section 3.6) |

## 2. Where a player meets *Heliofungia* text today

Corals have no species level in the game: the unit is the genus, and a photo's species only shows as a name (UNITS
coral `species: () => ''`) [repo]. Owner: **IMR** = the IMR instance's layer (`tools/instances/imr/coral.json`, rule
C1); **sources** = a cited book or site; **app** = our own words, each with sources.

| # | Place | What it shows today | Field (`data.json gen.Heliofungia` unless said) | Written by | Owner |
| --- | --- | --- | --- | --- | --- |
| 1 | Genus sheet, under the photo; first-meeting card (`quiz.js` `introShow`) | "Looks like a sea anemone: a loose disc hidden under long tentacles, out during the day, their tips white or pink." | `plain` | `tools/apply_plain_sheets.py` (`tools/plain_sources.json`: Corals of the World and Wikipedia on *H. actiniformis*) | app |
| 2 | "ID tips (IMR)" box: genus sheet, Genera › ID tips card (`idtips.js` `listCard`), first-meeting card, feedback's More, Lab games' tips, look-alikes hub and Compare (`tipsText`) | "Long anemone-like tentacles by day" · "White or pink tentacle tips" | `qt` | `tools/id_tips.txt` → `tools/apply_id_tips.py` → instance layer → `tools/datajson.py` | IMR ("white or pink": Pierre's correction after Corals of the World, 2026-11-03) |
| 3 | Genus sheet, "IMR Lecture 6 notes" | "Long, anemone-like tentacles out by day, white or pink tips." · "Disc-like skeleton underneath." · the review slide | `imr`, `sl` (55), `rsl` (57) | instance layer; `tools/apply_imr_corrections.py`, `tools/apply_review_slides.py` | IMR, verbatim |
| 4 | Genus sheet, More details › Coral ID Key criteria; feedback's More; Coral ID Key | "…long tentacles extended by day, hiding the disc." · "Heavy, round skeleton with **large** septal teeth." · "Looks like an anemone (or Catalaphyllia)." | `crit`, `pages` | the Coral Finder's text, cited by page | sources |
| 5 | Feedback's More, first line of "Coral ID Key criteria" | "Free-living disc hidden by long anemone-like tentacles with white or pink tips, extended by day." | `sum` | `tools/summaries.txt` (first build); `tools/apply_imr_corrections.py` | app |
| 6 | Feedback's decisive line (rule C3) on Quiz, Duels and Custom quiz (`quiz.js` `fbLine`), and on the Lab photo games (`proto/lab.js` `labSheet`) | a declared pair: "Heliofungia: long anemone-like tentacles with white or pink tips, out by day" (Fungia), "…one free-living disc with long tentacles, white or pink tips" (Goniopora), "…long tentacles with white or pink tips" (Plerogyra); any other answer: the first ID tip, "Heliofungia: Long anemone-like tentacles by day" | `ap`/`apsrc` on the other genus's record; `qt[0]` | `tools/coral_apart.json` → `tools/apply_coral_apart.py` | app (citing IMR slide 55, Coral Finder p. 71-74) |
| 7 | Feedback, under the verdict | "✗ No, it's *Heliofungia*": the name **is already a link to the genus sheet** (`quiz.js` `fbBody` `named`); then "This photo: *Heliofungia fralinae*" when the photo's species is sure (Research Grade or Pierre's own: `app.js` `coralTaxon`, `taxonLine`) | photo `t` | iNaturalist label at fetch | iNaturalist |
| 8 | Genus sheet photo strips, lightbox, credits | each photo's species in its caption | photo `t` | as 7 | iNaturalist |
| 9 | Genus sheet, More details › Other sources | nothing for *Heliofungia*; *Fungia*'s note already cites the 2011 revision | `info` | `tools/apply_*.py` scripts | app |
| 10 | Lecture photo, credit link | the Corals of the World *H. actiniformis* page | `instances/imr/course.json` `pg` | `tools/apply_imr_sources.py` | IMR |

Nothing else names the genus: no "Did you know?" tip, no Memory text, no About line [repo: `grep` over `*.js`].

**What the reported player saw** [inference from the code, row 6]: *Lithophyllon* and *Heliofungia* are not a declared
pair, so the misses on the *H. fralinae* photos showed the fallback line "Heliofungia: Long anemone-like tentacles by
day", the cue of the species the photo was not (section 8, `now-feedback-miss.png`).

**A side observation** [repo, seen in the screenshots]: the genus sheet's Colony row and the Compare page's Colony
column both open on an *H. fralinae* photo (`heliofungia-medium-746237165`), right beside tips that describe *H.
actiniformis* (section 8, `now-sheet-tips.png`, `now-compare-fungia.png`). Which photos are featured is Pierre's
curation (rule A1); the note only says what a player sees there.

## 3. What goes where: the draft texts

One idea per place, with the warning strongest where the player is wrong. Lengths: rule C3 (a tip is short) and the
plain sentence's limit (at most 30 words, `tests/plain.test.js`).

| Place | What goes there | Draft text (English, as shown) | Strength |
| --- | --- | --- | --- |
| Genus sheet: a new box right under the ID tips box, open, not behind More | the history, the reasons, both species, where the sources stand | **Two species that look different.** Until 2011, *Heliofungia* was thought to hold one species, *H. actiniformis*. That year a DNA study of the mushroom corals moved a second species into it, *H. fralinae*, until then *Fungia fralinae*. Their similar skeletal microstructure, knobbed tentacle tips, inflatable polyps and budding support the move; the DNA and the microstructure cannot be seen on a dive. **Both are found at Dauin.** · *H. actiniformis*, the first known: very long anemone-like tentacles with white or pink tips, hiding the disc. · *H. fralinae*: shorter tentacles with tiny violet tips; tall, thin septa with fine teeth. WoRMS, GBIF and iNaturalist follow the 2011 study; Corals of the World still files it as *Fungia fralinae*, finding it has little in common with *H. actiniformis*. *Sources: Gittenberger, Reijnen & Hoeksema 2011, p. 125 and fig. 10; WoRMS; Corals of the World factsheets.* | strong: a boxed, titled block above the lecture notes |
| ID tips (IMR) box, everywhere it shows (row 2): the IMR tips kept verbatim, one line added under them | Dauin's line: two species, both here, and that the tips above are the first's | **Careful: two species at Dauin, and they look different.** The tips above describe *H. actiniformis*; *H. fralinae* has shorter tentacles with tiny violet tips and tall, thin septa. *(Gittenberger et al. 2011; Corals of the World)* | strong, short |
| Plain sentence (general, for everyone; also the first-meeting card) | two species, the first's look, the second's | Two species: the common one looks like a sea anemone, its disc hidden under very long white- or pink-tipped tentacles; the other has shorter tentacles with tiny violet tips. (29 words) | neutral |
| `sum` (feedback's More) | the same, compact | Free-living disc with tentacles out by day: very long with white or pink tips (*H. actiniformis*), or shorter with tiny violet tips (*H. fralinae*). | neutral |
| Feedback's decisive line, on a photo whose sure species is *H. fralinae*, after a miss or "I don't know" (replaces the line of row 6) | the warning and the link | **Careful: *Heliofungia* has two species that look different.** This is *H. fralinae*: shorter tentacles with tiny violet tips, tall thin septa. **See both on its sheet ›** (a link to the box) | strongest |
| Same line, after a right answer on such a photo | the same facts without the alarm (the pair line of row 6 would describe the other species) | *H. fralinae*, the second *Heliofungia*: shorter tentacles with tiny violet tips, tall thin septa. | neutral |
| Compare and feedback pair line *Fungia* · *Heliofungia* (the pair where *H. fralinae* matters: it was a *Fungia*) | both species on *Heliofungia*'s side | Heliofungia: tentacles out by day, very long with white or pink tips, or shorter with violet tips (*H. fralinae*) | neutral |

### 3.1 Sources of each new line

- History and reasons: Gittenberger et al. 2011, p. 125 [sourced]: «*Heliofungia* Wells, 1966, which previously was
  considered monotypic, now consists of two species», «supported by morphological and life-history traits, since both
  *Heliofungia* species show similar skeletal micro structures (Fig. 11A-B), relatively long tentacles with
  acrospheres, inflatable polyps, consequently a well-developed mobility, and the capacity to reproduce asexually by
  budding»; the transfer rests on the molecular trees (figs 2-7). "Knobbed tentacle tips" is the plain word for
  acrospheres. "Cannot be seen on a dive" is said only of the DNA and the microstructure (Pierre's point).
- *H. actiniformis*: fig. 10A «very long tentacles showing white acrospheres»; Corals of the World «white or pink
  tips», «Common»; IMR slide 55 (row 3) [sourced; repo].
- *H. fralinae*: fig. 10B-C «long tentacles», «violet acrospheres»; Corals of the World «tiny but conspicuous violet
  tentacle tips», «Septa are in two distinct orders, those of the first order being very exsert, straight and thin»,
  «All septa have fine teeth», «Uncommon» [sourced]. "Shorter" is fig. 10's "long" against "very long"; "tall" is
  "exsert". "The common one" rests on the two Abundance lines and on the counts near Dauin (9 against 5 observations).
- Where the sources stand: WoRMS, GBIF, iNaturalist (the integrator's check); Corals of the World's taxonomic note
  [sourced]: «Called *Heliofungia fralinae* by Gittenberger, Reijnen and Hoeksema (2011) from molecular data, but this
  species has little in common with *Heliofungia actiniformis*. *Heliofungia* is distinctively monospecific.»

### 3.2 How Pierre's view of Corals of the World is treated

Pierre adds that Corals of the World is conservative and identifies by hand. That is his opinion, not a source, so the
app does not say it. The draft gives Corals of the World's own stated reason instead, from its factsheet, in neutral
words, and says only who follows which placement. The note does not judge either side (rules C1, C2, C5).

### 3.3 What stays as it is

- **The IMR lecture notes and tips** (rows 2-3) stay verbatim (rule C1): the new line under the tips and the sheet's
  box complement them, and never say the lecture is wrong; "the tips above describe *H. actiniformis*" is a fact
  about the species, not a correction.
- **The Coral ID Key criteria** (row 4) are the Coral Finder's text, cited by page: not edited. Their "large septal
  teeth" fits *H. actiniformis*; the sheet's box gives *H. fralinae*'s fine teeth beside them.
- **The Goniopora and Plerogyra pair lines** (row 6): those look-alikes are confused with the anemone look of *H.
  actiniformis*, and an *H. fralinae* photo gets its own line instead (table above), so they stay.
- **The link to the sheet**: it already exists in the verdict (row 7); the warning adds a second, explicit one.

### 3.4 Instance and general

Pierre separates "Dauin's ID tips" from "general ID tips". In the app today [repo]: the "ID tips (IMR)" box is the
IMR instance's layer, so "both at Dauin" belongs there (another organisation's edition would say its own place or
nothing); the plain sentence, `sum` and the sheet's box (apart from its Dauin sentence) are the sources' layer, true
everywhere. This reading is mine: question (d).

### 3.5 An optional stronger step, not recommended now

The fish already have a card at the next break for a photo that looks unlike its unit: the juvenile and colour-phase
card (`quiz.js` `phaseArm`, `phaseShow`: once per account, the photo beside a typical one, rule U11) [repo]. The same
card could show an *H. fralinae* photo beside an *H. actiniformis* one the first time a player misses one. It is the
most visual warning, and also the biggest build (question (c)). I suggest measuring first whether the feedback line
lowers the misses on *H. fralinae* (25% against 4% for *H. actiniformis*, REE-397).

### 3.6 What the photos show [inference]

I looked at three *H. fralinae* photos in play or in the reports (`heliofungia-cand-269732506`,
`heliofungia-medium-746237165`, `heliofungia-macro-746237143`) and one *H. actiniformis* cover. On the *H. fralinae*
photos the tall septa are what the eye meets first, with short tentacles between them; no violet tip is visible on
these three. So the drafts put "shorter tentacles" and "tall, thin septa" in every line, not the violet tips alone.
That choice rests on four photos and my eye, not on a source.

## 4. How it is stored

The genus sheet's box and the tips line could be hand-written into existing fields, but the feedback cannot: it must
know that the photo's species is the one that looks different, and code must not name a genus (rule S1, one engine).

| Option | What | For | Against |
| --- | --- | --- | --- |
| **A. Existing fields only** | the history in `info` (behind More details), the species in `plain` and `sum`, the tips line written into `qt` through `tools/id_tips.txt` | no new format | no feedback warning at all; `info` is folded, not a warning; a non-IMR line under the "ID tips (IMR)" label is attributed to IMR (rule C2) |
| **B. One new optional genus field, recommended** | `spp` on the genus: a heading line, the history with its sources, and per species a line with its sources and a flag for the species that looks different (in the line format of `tools/coral_apart.json`: text, then `[source, where]` pairs); plus one instance-layer line for "both at Dauin" in `tools/instances/imr/coral.json`. Written by a new `tools/apply_species_notes.py` from `tools/species_notes.json` with `--check`. The sheet draws the box, `tipsList` the line, `fbLine` the species line when the photo's sure species carries the flag | every place from one record, sources kept per line, IMR's own tips untouched, works for any genus and any subject | a new data format other code will follow: costly to undo |
| C. A flag on each photo | `odd: 1` on every *H. fralinae* photo record | the feedback is exact per photo | photos come and go through Publish and the candidate workflow; every builder must keep the flag; the history still needs a place |

**Recommendation: B**, names provisional. It is a data format, so **Pierre's call** (question (a)). The field names
and the box's place are the build's call once he agrees.

## 5. Other genera with the same pattern (a question, not a decision)

Only what the repository's own data shows [repo: `tools/taxonomy.json` species moved between genera, crossed with the
photos in `data.json`; `trs`; `info`]:

| Genus | What the data shows | Photos in `data.json` |
| --- | --- | --- |
| *Lobophyllia* | *Symphyllia* merged into it in 2016 (its `info` note); *L. agaricia* (once *Symphyllia*) in play | 1 |
| *Favites* | *F. colemani* (once *Montastrea* / *Phymastrea*); paliform lobes in some species only (`trs: pali`); the genus "under revision" (its `info`) | 10 |
| *Goniastrea* | *G. stelligera* (once *Favia*); paliform lobes in some species only (`trs: plo`) | 1 |

Whether these species look unlike their genus's tips is not shown by the data, and *Favites* and *Goniastrea* already
carry their "some species" notes. Measuring the misses per species from the answer log, as REE-397 did for
*Heliofungia*, would show whether any needs the same treatment (question (e)).

## 6. The build, if Pierre agrees

- **Data**: `tools/species_notes.json` (the lines and their sources), `tools/apply_species_notes.py` (writes `spp`, the
  instance line, `plain`, `sum`; `--check`), `tools/coral_apart.json` (the *Fungia* · *Heliofungia* line), then
  `python3 tools/datajson.py`.
- **App**: `learn.js` `viewGenus` (the box), `idtips.js` `tipsList` (the line), `quiz.js` `fbLine` and its callers
  (the photo's taxon passed in; `fbBody`, `proto/lab.js` `labSheet`), `app.css` (the box, from the existing `.warn`
  and tip-box tokens). No version number touched (rule W15).
- **Tests**: a unit test that every `spp` line has a source, names a species `tools/taxonomy.json` accepts in the
  genus and, for the instance line, is present near the centre by rule C8; `tests/plain.test.js` (the 30-word limit);
  `tests/tellapart.test.js`; `tests/fbsheet.test.js` (the species line replaces the decisive line on a flagged photo,
  only there); `tests/pages.smoke.js` parts `main` (the sheet's box) and the quiz feedback, at 390 and 1280 px, light
  and dark (rule W17).
- **Docs**: `docs/spec/data.md` and `docs/DATA.md` (the field), `docs/rules/content.md` C3's feedback line if Pierre
  keeps the species line as the decisive line, a decision record.
- **Estimate**: two PRs. The data and its tool, about 30 min of agent time, comparable to #1524, #1552, #1559, #1735,
  #1784 (median 30 min, range 21 min-1.8 h). The app part (sheet, tips, feedback, smoke), about 1.5 h, comparable to
  #1531, #1568, #1604, #1717, #1726 (median 87 min, range 49 min-2.8 h). Codex rounds included in both.
  The break card of section 3.5 would be a third PR of the second size.

## 7. Questions for Pierre

- **(a) Storage.** A: existing fields only (no feedback warning); B: one new optional genus field for the two-species
  text, with one Dauin line in the IMR layer; C: a flag on each photo. Recommendation: **B**.
- **(b) The ID tips box.** T1: keep IMR's two tips verbatim and add the "Careful: two species at Dauin" line under
  them, with its own sources; T2: rewrite the tips per species in `tools/id_tips.txt`, as the 2026-11-03 correction
  did. Recommendation: **T1** (rule C1 keeps IMR's wording, rule C2 keeps each line's source).
- **(c) The feedback.** C3 allows one decisive line. Options: the warning **replaces** the decisive line on *H.
  fralinae* photos (after a miss, and a calm version after a right answer); or it is **added** as a second line on
  misses only; or both plus the once-per-account break card with the two species side by side (section 3.5).
  Recommendation: **replace**, misses and right answers, no card until the misses are measured again.
- **(d) "Dauin's tips" and "general tips".** I read them as the ID tips (IMR) box and the plain sentence, `sum` and
  the sheet's box. Confirm, or say where you see them.
- **(e) Other genera.** Measure the per-species misses for *Lobophyllia*, *Favites* and *Goniastrea* (and every genus)
  from the log first, or none for now. Recommendation: **measure first**, no build.

Wording of each draft (section 3) is open to his corrections; the neutral Corals of the World sentence is section 3.2.

## 8. Screenshots

Phone, 390 × 800 px at device scale 2, light unless marked; taken with Playwright (Chromium) on `origin/main` at `c7c11b16`.
The "proposed" shots are mock-ups: the draft text put into the page by script, styled with existing classes, not a
build. The feedback shots are a real question answered wrong, then the photo set to `heliofungia-cand-269732506` (*H.
fralinae*), its answer label set to *Lithophyllon*, and the sheet drawn by the app's own `fbBody` for *Heliofungia*
shown and *Lithophyllon* answered; they are cropped to the sheet and the photo above it.

| Now | Proposed |
| --- | --- |
| ![Genus sheet top](2026-12-05-heliofungia-two-species/now-sheet-top.png) | ![Plain sentence and tips line](2026-12-05-heliofungia-two-species/proposed-sheet-tips.png) |
| ![Genus sheet, ID tips and lecture notes](2026-12-05-heliofungia-two-species/now-sheet-tips.png) | ![The two-species box](2026-12-05-heliofungia-two-species/proposed-sheet-box.png) |
| ![Genera, ID tips view](2026-12-05-heliofungia-two-species/now-tips-list.png) | ![ID tips view with the line](2026-12-05-heliofungia-two-species/proposed-tips-list.png) |
| ![Feedback after a miss on H. fralinae](2026-12-05-heliofungia-two-species/now-feedback-miss.png) | ![Feedback with the warning](2026-12-05-heliofungia-two-species/proposed-feedback-miss.png) |
| ![Compare Fungia and Heliofungia](2026-12-05-heliofungia-two-species/now-compare-fungia.png) | ![Feedback with the warning, dark](2026-12-05-heliofungia-two-species/proposed-feedback-miss-dark.png) |

## 9. Not checked

- Hoeksema (1989)'s and later species accounts of *H. fralinae* were not read; its look rests on fig. 10 and Corals of
  the World.
- iNaturalist's own photos of *H. fralinae* were not browsed (rule C7); four of the game's photos were looked at.
- The answer log was not read: the miss rates are REE-397's.
- The Australian Faunal Directory was unreachable for the integrator (HTTP 405).
