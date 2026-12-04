# IMR layer, round 3 follow-up: what IMR content is still in the shared files

Design note, docs only (REE-294). Written 2026-12-04 on `origin/main` 16ef1127. Every `file:line` below is on that
commit. Nothing is moved or changed here.

**Why a second note.** The first round-3 note ([2026-11-25-imr-layer-round-3.md](2026-11-25-imr-layer-round-3.md),
#1577) and its four PRs are merged:
- #1578: the PDF's species fields and `deploy.key`;
- #1580: the fish entries' IMR names, `fam` and `pdf`;
- #1582: the lecture's photo references in `tools/instances/imr/course.json`, and the slate declared;
- #1594: the Lab's course words from `ORG`.

Pierre has answered three of the first note's four questions (`docs/ANSWERS.md`:2329-2341, 2026-11-26):
- (a) the slate declared and checked: «ok». It is built (#1582).
- (b) the lecture photos' references in their own file in the IMR layer, traced photos included: «ok» (16:59). That
  answer came after «La difficulté d'une refont ne doit jamais être un argument à ce stade du développement» (rule W3).
  It is not built yet.
- (c) C8 (3) read as "the instance's reference list": «oui». `docs/rules/content.md:92` still says "the IMR reference
  list".
- (d), the Lab's lecture sentences, has no answer. Its recommendation in the first note was partly an effort argument
  ("a new data format for a prototype area"), which W3 now rules out.

This note takes a fresh inventory of what is left after those PRs. It adds the places the first note did not read:
`forms.json`, the developer tools, `judging/`, the docs, and the Lab's fish pages. It then asks again only what is
still open.

**Labels (rule W11).**
- **[measured]**: counted on 16ef1127 by the method below.
- **[sourced]**: read in a rule, a decision record, a file's own header, or Pierre's dated words.
- **[inference]**: my reading. It is not checked.

**Read for it:**
- REE-294, with all its comments to 2026-11-27;
- the first note, and the decision records of #1578, #1580 and #1582;
- `docs/spec/data.md` "The instance's layer" (:466-567);
- `tools/instance.py` and `tools/instance.json`;
- `tests/orgwords.test.js`;
- rules C1, C2, C5, C8, S1, W3, W11 and D2.

**Not verified.** REE-37 (a second edition), REE-93, REE-171 and REE-247 were read only for their titles. Linear was
searched for "IMR layer" (the 20 most recently updated issues only). That search found no issue for building (b).

## Method

- **Reading `tests/orgwords.test.js`.** The guard counts the word "IMR" outside comments in served code: `*.js` at the
  root, `proto/*.js`, `core/*.js` and `tools/sync/Code.gs`' own code. Its `LEFT` is empty (:70). Its `KEEP` (:72-105)
  lists 22 lines, each with a reason. What it cannot see:
  - lecture content that never writes the word "IMR";
  - a citation that reads `ORG`;
  - data files, `tools/`, `judging/` and the docs.
- **The code: `git grep` / ripgrep.**
  - The searches: `\bIMR\b`, `Lecture \d`, `[Ss]lides? \d`, `EventMeasure`, `fish presentation`, `ORG\.(fishPres|lecture|lectureRef)`.
  - The lecture photo ids, `imrl?-p\d+_i\d+`.
  - Every hit outside comments was read.
- **The JSON data.** One-off, read-only scripts in the session scratchpad, not committed. They walk every tracked
  `*.json` outside `tests/` and `judging/{cand,out,fish,seaslug}/`.
  - The first counts the string values that hold the whole word "IMR", by field path.
  - The second, for `data.json` `gen` and `x.gen`, counts them per field, and splits `apsrc` and `traits` into "IMR
    only" and "IMR and another source". A value counts as "another source" when it names the Coral Finder, Corals of
    the World, Veron, WoRMS, Wikipedia, FishBase or "book".
  - The third finds the lecture photo ids in each file, by top-level key.
- **The layer as the baseline.** A field `tools/instance.py` already lays (`FISH_NODE`, `FISH_SPECIES`, `CORAL_AFTER`,
  `COURSE_KEYS`, :76-96) counts as moved. `data.json` and `fish.json` carry it as a copy. Only what no layer file holds
  is listed below.
- **Limit [inference].** A sentence taken from the lecture with no citation and no "IMR" in it can escape every search
  above. This note found one such kind, `tips` (`data.json:83`), only through `docs/spec/data.md:129`.

## Summary

- **27 items are left [measured].** Each is listed in section 1 with its kind:

  | Kind | Items | Size |
  | --- | --- | --- |
  | IMR's own words in shared data | 3 | 20 values |
  | IMR's own words in served code | 4 | 44 lines |
  | Our lines that cite IMR | 6 | 136 strings |
  | Lecture photo references outside `course.json` | 3 | |
  | IMR's words or inputs in the developer tools | 4 | |
  | A built copy | 1 | |
  | IMR's spelling and structure | 2 | |
  | The docs and the judging briefs | 4 | |

  A further 11 kinds of things were read and left out, because they are ours, wording, or Pierre's (section 2).
- **Most of what is left is already decided or needs no move.**
  - Our own lines stay. Their citation is the C2 source, and it stays true in any edition.
  - The lecture photos' leftovers follow (b), which Pierre has answered.
  - C8 (3) waits only for its rewording to be applied.
  - The slate is done.
- **Two kinds still need a decision on design (W3).**
  - IMR's words in the shared data and tool inputs: 9 glossary definitions, the 4 observation questions, the 7 growth
    forms' definitions, one family spelling, and four tool inputs.
  - IMR's words in the Lab's code: 19 coral lines in `KEEP`, and 23 fish lines the guard cannot see.
- **A finding the first note did not make [measured, effect inference].** `proto/fishbasics.js` quotes the IMR fish
  presentation verbatim in 23 lines. They are cited through `ORG.fishPres` (`DECK`, :242). Another edition with its
  own `ORG` would credit IMR's sentences to its own presentation, which is the C2 risk the first note meant to avoid.
  The guard does not see these lines, because they never write "IMR".
- **Three questions for Pierre**, (d) again, (e) and (f) (section 4). Players see nothing from this note.

## 1. The inventory

Each row gives the place, what it holds, how it was found, its label, and where it belongs.

### 1.1 IMR's own words in shared data

| # | Place | What | Found by | Where it belongs |
| --- | --- | --- | --- | --- |
| 1 | `data.json:82` `terms` | 9 of 25 glossary entries define a term in the lecture's words, source "IMR Lecture 6, slide 13/14": Septa, Costae, Wall, Coenosteum, Septo-costae, Mouth, Axial corallite, Verrucae, Hooded corallites [measured]. The other 16 cite other sources, the Corals of the World glossary among them (`docs/spec/data.md:131-136`) [sourced]. | the `IMR` value count | The coral layer, laid back into `data.json` (question (e)). |
| 2 | `data.json:83` `tips` | The lecture's 4 observation questions, such as "Read the wall structure: shared, separate, or indistinguishable." No citation sits in the value (`docs/spec/data.md:129`: "the lecture's observation questions") [measured, sourced]. `proto/basics.js:555` cites the second one as "IMR Lecture 6". | the spec; no grep catches it | The coral layer, laid back (e). |
| 3 | `forms.json:2` `forms` | The 7 growth forms, each with a lecture `slide` (4-10) and a `def`. The defs are the lecture's, the names are the AIMS lifeforms (`tools/apply_imr_forms.py:1-2`: "the 7 IMR Lecture 6 growth forms (slides 3-10; the classic AIMS lifeforms, English, Wilkinson & Baker 1997)") [sourced]. Readers: `proto/basics.js:401-402` and :821 (cited as `ORG.lectureRef`), `admin.js:4829`, `judging/manifest.json` [measured]. | `Lecture \d`; the tool's header | `slide` and `def` go into the coral layer, laid into `forms.json`. The letters and names stay shared, as a public classification (e). |

### 1.2 IMR's own words in served code (the Lab)

| # | Place | What | Found by | Where it belongs |
| --- | --- | --- | --- | --- |
| 4 | `proto/anatomy.js` :273-275, :292-294, :357, :359, :404, :451, :461, :493 (12 lines); `proto/basics.js` :435, :537, :555, :568-571 (7 lines) | The coral lecture's sentences, each with its citation. They are kept as literals by the guard's `KEEP` (`tests/orgwords.test.js:86-104`, reason `CITE`, :68) [measured]. | the guard as a reader | Question (d). |
| 5 | `proto/fishbasics.js:624-638` `OFFICIAL` (13 lines); the step sources :254, :351, :359, :367, :453, :470, :487, :496, :504, :558 (10 lines) | The fish presentation's lines, verbatim ("The IMR presentation's own lines (verbatim)", :623), cited through `DECK` = `` `${ORG.fishPres} (Lecture 10)` `` (:242) [measured]. The guard does not see them. | `ORG.fishPres`, then `DECK` | Question (d). Under any option, the citation should name IMR's presentation, never `ORG`'s [inference: C2]. |
| 6 | `proto/idkey.js:90` | "The 11 corallite groups of Lecture 6." The guard does not see it [measured]. | `Lecture \d` | It follows the lecture groups (`imrg`, already in the layer). The line could cite `ORG.lectureRef`, since its content travels with the layer (integrator's call, wording). |
| 7 | `admin.js:4829` | The growth forms help: "(Lecture 6, slides 3-10)" and the 7 names written literally [measured]. | `Lecture \d` | Could read `forms.json` (item 3), so the citation follows the data (integrator's call, admin wording). |

### 1.3 Our lines that cite IMR (they stay)

| # | Place | What [measured] | Where it belongs |
| --- | --- | --- | --- |
| 8 | `data.json:3-41` `gen[].apsrc` | 98 sources of our tell-apart lines cite the lecture. 56 cite only IMR, 42 name another source too. Written by `tools/apply_coral_apart.py` from `tools/coral_apart.json` (`src.imr`, :4). | They stay (C2: the line is ours, the citation is its source). |
| 9 | `data.json:153-179` `x.gen[].apsrc` | 14 sources (5 IMR only, 9 with another source). | They stay. |
| 10 | `data.json:45` `traits` | 3 clues (`size`, `wall`, `feat`). 20 of their strings cite IMR (8 IMR only, 12 with another source), for example "IMR Lecture 6, slide 14: neighbouring corallites do not share a common wall". | They stay. Where a clue repeats the lecture word for word, it is IMR's words with a citation, like item 4 [inference]. |
| 11 | `data.json:20`, :35 (Leptoria, Goniastrea `lsrc`) | 1 pair cited "IMR Lecture 6 and Coral Finder p. 18", on both sides. | In `data.json` by design: the book names it too (`docs/spec/data.md:513-514`) [sourced]. |
| 12 | `data.json:30` (Herpolitha `info`) | 1 "Other sources" note naming the lecture's grouping. | It stays. |
| 13 | `tools/fish_lookalikes.json:10`, :36 | 1 pair statement quotes the presentation ("Scalpel on the tail base (caudal peduncle) (IMR)"), source `imr-surgeonfish`. | It stays (C2: the quote of what was read). |

### 1.4 Lecture photo references outside `course.json`

| # | Place | What [measured] | Where it belongs |
| --- | --- | --- | --- |
| 14 | `data/excluded.json` | 2 archived course records. | They follow (b): the IMR course file. |
| 15 | `proto/basics.js:328-391` `FORMS7` | 9 lecture photo ids as growth-form examples. The code already shows only photos still in `data.json` (:326) [sourced]. | Under (b), the Lab reads them where the course file is served. |
| 16 | `tools/course_views.txt` (26 ids), `tools/lecture_more.tsv` (117 lines), `tools/lecture_cmp.tsv` (1 record), `tools/imr_frames.json` (82 ids) | Inputs about the lecture photos alone. | `tools/instances/imr/`, as `imr_sources.json` moved in #1582. This applies (b). |

### 1.5 IMR's words or inputs in the developer tools (not served)

| # | Place | What | Where it belongs |
| --- | --- | --- | --- |
| 17 | `tools/id_tips.txt` (46 lines) | The ID tips "condensed from the IMR Lecture 6 cues" (:1). It is the input of `qt`, which is already a layer field [sourced]. | `tools/instances/imr/` (e). |
| 18 | `tools/apply_review_slides.py:11` `REVIEW` | The review slides' text, verbatim [measured]. | The layer has the result (`imr`). The script and its text go with the layer's tools (e). |
| 19 | `tools/apply_imr_forms.py:16-24` `FORMS` | The 7 defs of item 3 [measured]. | It follows item 3 (e). |
| 20 | `tools/apply_imr_corrections.py:1-25` | The approved corrections, which quote the lecture's wording [measured]. | It goes with the layer's tools (e). |

### 1.6 A built copy

| # | Place | What [measured] | Where it belongs |
| --- | --- | --- | --- |
| 21 | `judging/manifest.json` | It holds: `imr_cues` for 39 genera (a copy of `gen[].imr`, a layer field, `tools/judging_manifest.py:1-3`); the forms' defs; 98 lecture photo ids. | It is rebuilt from the composed data and stays. An edition without the layer builds it without IMR's cues [inference]. |

### 1.7 IMR's spelling and structure

| # | Place | What | Where it belongs |
| --- | --- | --- | --- |
| 22 | `data.json:184` `spell`, and Diploastrea's `fam` | "Diploastreidae", the IMR spelling, is shown first; WoRMS has "Diploastraeidae" [measured]. Rule C1 keeps IMR spellings [sourced]. | Like the fish entries' `fam` (#1580): the layer gives the genus its IMR family spelling, and the base keeps WoRMS's (e). |
| 23 | `core/photos.js:9` `BENTHIC` | Millepora on the slate. | Done: declared in the layer and checked, as (a) decided (#1582). `BONUS` (:10) is ours. |

### 1.8 The docs and the judging briefs

| # | Place | What | Where it belongs |
| --- | --- | --- | --- |
| 24 | `docs/rules/content.md:92` (C8 (3)) | "the IMR reference list (fish: the EventMeasure PDF)" [measured]. Pierre answered «oui» to "the instance's reference list" (`docs/ANSWERS.md:2333`) [sourced]. | Apply the answer. That is the integrator's call, as an answer already given. |
| 25 | `docs/reference/genus-overview-2026-10-31.md` (147 lines) | Pierre's first study doc (2026-10-31). It carries the IMR slate list (:7-60), the lecture groups (:86-103), the instructor's notes (:114-125) and the anatomy terms (:126-140) [measured]. It is a dated record, outside `tools/rename_app.py`'s reach (its docstring, :13-14) [sourced]. | It stays as a record. Question (f) asks whether IMR's material should leave the public repository at all. |
| 26 | The other docs | The word "IMR" is in 2,070 lines of 231 tracked files out of 528 [measured]. They name the organisation, the course or its rules (C1, C2, C5, S2, the L rules on the slate). A search for quoted lecture text found none outside items 24 and 25 [measured, with the limit above]. | They stay. The names follow `ORG` through `tools/rename_app.py`. The rules' IMR wording is the IMR edition's, for REE-37 to generalise. |
| 27 | `judging/BRIEF.md` (20 lines), `PROMPT.md` (2), `FISH.md` (1), `schema.json:102`, `game-forms.json:1` and :220, `skeletons.json:1` | Instructions to outside judging agents that name the IMR course and its forms [measured]. | They stay. They are the IMR edition's working briefs, not IMR's content [inference]. |

## 2. Read and left out (ours, wording, or Pierre's)

| What | Where | Why it is not IMR content |
| --- | --- | --- |
| Our measurements and judgements keyed by a lecture photo id | `forms.json` `gf` (101 ids), `quality.json` (102), `data/measured.json` (99), `data/metrics.json` (100), `calibration-set.json` (4), `data/photo-checks.json` (1), `judging/game-forms.json` (4), `tools/multi.txt` (2) [measured] | Ours, keyed by id. An edition without the photos simply has none to look up [inference]. |
| Pierre's choices naming lecture photos | `curation.json` (13 ids) [measured] | His curation (rule A1), not touched. Every reader skips an id it does not know (`tests/coursecuration.test.js`) [sourced]. |
| Questions to IMR trainers | `data/points.json` (25 `src`, 12 `q`, 21 `ctx` naming IMR) [measured] | Our worklist (rule C5). |
| "No IMR group" | `data/coral-tree.json:53`, written by `tools/tree_section.py:361` [measured] | Wording. It could read `ORG` (integrator's call). |
| EventMeasure | `app.js:2796`, :2797, :3012; `core/achievements.js:131`, copied into `core.js:5598` and `tools/sync/Code.gs:10823` [measured] | The deployment's survey software, not IMR's content. An `ORG` field would be wording, but `core/*.js` is a sheet-script file, so it needs a sheet version (D3) [inference]. |
| `ORG` itself | `core/keys.js:12-24` [measured] | The instance's words, in the place decided in `docs/decisions/2026-11-25-org-course-words.md` [sourced]. |
| The guard's other `KEEP` lines | `tools/sync/Code.gs` `PARENT: 'IMR'` (the backup folder); 2 `core/rules.js` `RVS` records [measured] | A place outside the repository, and dated records. |
| Citations through `ORG` of content the layer holds | `app.js:899-923`, `learn.js:580`, :698, `admin.js:4444`, `core.js:1514` [measured] | The content (course records, fish look lines) travels with the layer, so its citation can follow the edition [inference]. |
| Our words naming IMR's entries | `tools/fish_source.json` `teach[].why`, `juv.note` (2); `tools/fish_genus_marks.json` `none` (7) [measured] | Ours. |
| Built fish strings | `fish.json` `families[].imr`, `genera[].csrc` (10, from `build_fish.py` `genus_csrc`, :1240) [measured] | Built from the layer and our sources. |
| Sea slugs | `seaslug.json`, `tools/seaslug_*.json`: 0 hits [measured] | Nothing from IMR. |

## 3. Options and the cost to undo, by kind

Cost to undo is judged for players and their records, and for formats other code follows. The effort of the change is
never an argument (rule W3).

| Kind | Options | Cost to undo | Recommended |
| --- | --- | --- | --- |
| IMR's words in shared data and tool inputs (items 1-3, 17-20, 22) | **A.** They stay. **B.** Into the coral layer, laid back into `data.json` and `forms.json` by the one writer (the #1309 and #1328 pattern). **C.** Into the separately served IMR file of (b). | A: none. B: low. The built files stay byte for byte the same and nothing players see changes; undoing means laying the fields back in the base. C: high. The glossary, the Lab, the admin and `judging/` then read a new served file, a format other code follows, and an edition without it has no lecture definitions or form defs. | **B** (e). |
| IMR's words in the Lab's code (items 4-5) | **A.** Literals guarded as citations. The guard learns to see `Lecture \d` and the `DECK` quotes, and `DECK` names IMR's presentation instead of `ORG`'s. **B.** Data in the layers: coral sentences in the coral layer, laid into `data.json`; fish lines in the fish layer, laid into `fish.json`. The Lab reads them and leaves a line out when it is absent. | A: none for IMR's text, which is unchanged. B: medium. A new key the Lab pages read is a format other code follows; undoing means writing the literals back. IMR's players see the same text. | **B** (d). |
| Our lines citing IMR (8-13) | **A.** They stay. **B.** The 69 lines whose only source is IMR (56 + 5 + 8) move to the layer. | B: medium. `tools/coral_apart.json`, the source `apply_coral_apart.py` reads, changes format. | **A**. Nothing to ask unless Pierre wants B. |
| Lecture photo references (14-16) | Covered by (b). | | Apply (b). The build's scope includes these three. |
| A built copy (21) | It stays, rebuilt. | | |
| `BENTHIC` (23), C8 (3) (24) | Done, or apply the answer. | | |
| The docs (25-27) | They stay, except under question (f). | | |

**For the integrator, not Pierre** (wording, tests, an answer already given):
- items 6 and 7, and the "No IMR group" label;
- applying C8 (3)'s answer;
- (b)'s build scope (items 14-16);
- teaching the guard to see `Lecture \d` and the `DECK` quotes.

## 4. What needs Pierre

Lettered after the first note's (a)-(c); the integrator numbers them. None blocks (b)'s build.

The earlier rounds took byte-identical moves (#1309, #1328, #1578-#1582) as the integrator's call. This task's brief
asks that every move of IMR content wait for Pierre, so (e) is put to him. The integrator may decide the brief's
stricter line does not apply to (e).

- **(d), asked again on design alone (rule W3).** IMR's own sentences written in the Lab's code.
  - Context: 19 coral lecture lines (`proto/anatomy.js`, `proto/basics.js`) and 23 fish presentation lines
    (`proto/fishbasics.js`). They are IMR's words. Today the fish lines are cited through `ORG`, so in another edition
    they would be credited to that edition's presentation.
  - Options:
    - **A.** They stay in the code as guarded citations, each naming IMR's source whatever the edition.
    - **B.** They move into the IMR layer as data the Lab reads: coral into `data.json`, fish into `fish.json`, both
      laid from the layer. An edition without the layer shows the Lab without those lines.
  - **Recommended: B.** It is the issue's outcome ("the core app can ship without it"). It is the same design as the
    other lecture text already in the layer (`imr`, `qt`, `mn`). The Lab reads data instead of literals. Players see
    the same text.
- **(e) The lecture's words still in the shared data and tool inputs.**
  - Context: 9 glossary definitions, the 4 observation questions, the 7 growth forms' definitions and slides, and the
    Diploastreidae spelling. Also the tools' copies of IMR's text: `id_tips.txt`, the review slides,
    `apply_imr_forms.py`'s forms and `apply_imr_corrections.py`.
  - Options:
    - **A.** They stay.
    - **B.** They move into the IMR coral layer and tool folder, and are laid back so `data.json` and `forms.json`
      stay byte for byte the same.
    - **C.** They move into the separately served IMR file of (b).
  - **Recommended: B.** Nothing changes for players or for the formats other code follows.
- **(f) IMR's material in a public repository.**
  - Context: the repository is public [measured: the GitHub API, `visibility: public`]. The IMR layer
    (`tools/instances/imr/`) and the record in item 25 are as public as the shared files. The layer makes IMR's content
    separable, not private. Pierre's direction is that the rights are his, with the option to license an IMR edition to
    IMR (2026-11-08, #737).
  - Options:
    - **A.** Separable is enough for now.
    - **B.** The IMR layer leaves the public repository (a private repository or the project's Drive) when an edition is
      licensed (REE-37, REE-171).
  - **Recommended: A now, and B with the licence.** Publication so far cannot be undone, and moving the layer out
    later changes only where the build reads it [inference].

## 5. Next PRs (after the answers)

1. **(b)'s build**, already decided: the course file served apart, with items 14-16. Tools, data and the core's
   readers. If a `core/*.js` reader changes, that is a sheet-script file and needs a sheet version (D3) [inference].
2. **(e) B, if answered so.** Tools only, byte for byte the same, like #1582.
3. **(d) B, if answered so.** The Lab and the layers, after 2, because both touch `tools/instance.py`.
4. **The integrator's calls.** C8 (3)'s wording, items 6 and 7, the coral-tree label, and the guard's new reach. One
   small PR.
