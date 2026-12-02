# R2 unused files: the list for REE-6 (2026-12-02)

Study, read-only, docs only (Linear REE-6). **Nothing was deleted or written anywhere.** The list is 2 objects, 35,908 bytes.

**Labels (rule W11).** [measured]: counted by a script. [read]: read in a file or an issue today. [inference]: my reasoning.

**Read:** REE-6's description and all four comments (the latest: Pierre, 2026-11-26 16:55 Manila, «ok» to deleting the 2 unused objects
and nothing else), AGENTS.md, `docs/reviews/2026-11-24-photo-capacity.md`, `tools/r2_list.sh`, `tools/r2_unused.py`,
`tools/photos.py`, `.github/workflows/r2-unused.yml` (header only). **Not done:** a new listing (see section 1).

## 1. Where the list comes from

- **The listing [measured].** Agents hold no R2 keys, so I did not list the bucket. I used the existing read-only
  route: GitHub Actions run 44893917673 ("R2 unused files", 2026-11-21 10:21 UTC, main@bca4422, `tools/r2_list.sh` then
  `tools/r2_unused.py`). I downloaded its artifact `r2-unused` (id 14702947475, still valid, expires 2026-12-05) and
  re-ran `tools/r2_unused.py` offline on that run's `listing.json` against today's `origin/main` (08ff3336). The comparison
  reads the listing and the repository only; it has no delete code.
- **The listing is from 2026-11-21, so it is stale.** 121,597 objects, 6,955.6 MiB. Objects uploaded since (13,452 files that `main` now wants
  are absent from it) are not covered. A fresh run needs a `workflow_dispatch` of "R2 unused files" with the R2 secrets,
  which the integrator does; I did not dispatch it. Because nothing deletes from the bucket today (`tools/r2_sync.sh`
  only copies), the 2 objects below cannot have been recreated or changed by anything but a new tile upload, which the
  fresh run would show.
- **Against today's `main` the result did not move:** unused is still exactly the same 2 objects (11-21 report: the same 2).
  What did move is the kept-off set (section 4), because `main` gained records.

## 2. The list: 2 objects [measured]

| Object | Bytes | Subject | Kind | Reason |
|---|---|---|---|---|
| `img/fish-s590-cand-383262929-x.webp` | 17,304 | fish | tile (-x) | stale-tile |
| `img/fish-s598-cand-104330983-x.webp` | 18,604 | fish | tile (-x) | stale-tile |

The full list is [2026-12-02-r2-unused-list.tsv](2026-12-02-r2-unused-list.tsv) (key, bytes, reason).

Per subject and kind:

| Subject | Kind | Objects | Bytes |
|---|---|---|---|
| fish | tile (-x) | 2 | 35,908 (35.1 kB) |
| coral | any | 0 | 0 |
| sea slug | any | 0 | 0 |
| **All** | | **2** | **35,908** |

So the unused total is 0.00003 GB, against the 0.15 to 0.26 GB the capacity study named as an upper bound (section 5).

## 3. Why each counts as unused [measured, then read by hand]

A fish photo has four files (`.webp`, `-m`, `-s`, `-t`) and, when the game cut a square tile around the fish, a fifth, `-x`.
The app asks for `-x` only when the photo's record carries `xc` (`app.js` `tileSrc`: `p.xc && !p.r`; `quiz.js` `tile = p => !!p.xc`).
The tool's rule "stale-tile" is: the photo is live (a record in the game data exists, so its four files are kept) but no
record of it has `xc`, so no code can ask for the `-x` file.

For both objects I read `fish-game.json` on `main` today:

- `fish-s590-cand-383262929` (*Acanthurus triostegus*, species s590): its record is `{"f":"fish-s590-cand-383262929", ... "e":4,
  "jt":"p1g0sl1j", "ph":"juvenile", "ar":1.0}` with **no `xc`** (and no `xn`). The tile was made once, then the
  record lost it (the box in `judging/fish/s590.json` was re-drawn: `bb` [0.25, 0.3, 0.7, 0.6]; I did not trace which run dropped it).
- `fish-s598-cand-104330983` (*Plectorhinchus lessonii*, species s598): record with **no `xc`**, box `bb` [0.05, 0.25, 0.85, 0.85]
  in `judging/fish/s598.json`. Same reading.
- The other four files of both photos are not on the list: they are used. Only the `-x` file is.
- Nothing names the `-x` objects themselves: the strings `fish-s590-cand-383262929-x` and `fish-s598-cand-104330983-x`
  appear in no tracked file (checked with `git grep -F`). The photos' names appear in game, candidate, judging, curation and measured
  files, and those name the photo, not the tile file.

[inference] If a later run of `tools/fish_game.py` gave these two photos a new tile, it would write a new `-x` file with its own
`xc`; deleting the old one first loses nothing, since the file is rewritten from the original on that run.

## 4. What stays, and was kept off the list on purpose [measured]

Against today's `main`, on the 11-21 listing. Not part of the proposed deletion.

| Why kept | Subject | Objects | Bytes | Meaning |
|---|---|---|---|---|
| named-docs | fish | 918 | 38.5 MiB | the photo's name is in `tools/fish_judge.json` or `tools/fish_refs.json` (the reference-photo records) |
| named-judging | fish | 875 | 34.0 MiB | the photo's name is in a judging file |
| restorable-excluded | coral | 144 | 8.8 MiB | the photo is in `data/excluded.json`: the admin's Restore puts the record back and expects the files |
| named-data | fish | 44 | 2.4 MiB | named in `data/measured.json` and the reference files |
| named-curation | fish | 4 | 0.3 MiB | named in `curation.json` (one photo, `fi489211132`) |
| **All kept off** | | **1,985** | **84.0 MiB** | |

The full list is [2026-12-02-r2-kept-off-list.tsv](2026-12-02-r2-kept-off-list.tsv) (key, bytes, reason, naming files).
On the 11-21 report the counts were 2,417 objects, 109.3 MiB, with 132 restorable-excluded (7.6 MiB); `main` has since added
records to `data/excluded.json` (144 objects against 132) and tied other names to data files, so the classes shifted. Pierre's 2026-11-26 answer
is «ok» to the 2 only: **the kept-off objects stay.** (The excluded photos are all coral; the sea slug and the other coral
kinds show none.)

## 5. Against the capacity study's 0.15 to 0.26 GB

The study's range ([2026-11-24-photo-capacity.md](2026-11-24-photo-capacity.md), option C) added "the doubtful and
out-of-play files". This list shows what can be named: the verifiable unused set is 36 kB, the kept-off set 84 MiB (0.088
GB). The rest of that range, about 615 photos named only as candidates (study section 2.3), is **not unused by this
list's definition**: candidate and judging records name them, and the tool counts a downloaded record as used. Deleting
those would cut candidates the pipeline still holds, a different decision, not asked here.

## 6. Sample of 20 checked by hand [measured, read]

Seeded draw (`random.seed(20261202)`): both unused objects, then 4 named-judging, 4 named-docs, 4 restorable-excluded,
3 named-curation, 3 named-data of the kept-off list. For each, `git grep -F` of the photo's name in the tracked files
(not `img/`), then I read the record where one exists. The check: the unused two are named only as the photo; the
eighteen kept-off ones are rightly not on the list.

| # | Object | List | Photo named in | Verdict |
|---|---|---|---|---|
| 1 | `fish-s590-cand-383262929-x` | unused | game, candidates, curation, measured, suggest, judging s590; **no `xc`** in its record; the `-x` name itself nowhere | unused, agrees |
| 2 | `fish-s598-cand-104330983-x` | unused | same set, judging s598; **no `xc`**; the `-x` name nowhere | unused, agrees |
| 3 | `fish-s008-cand-680457203-m` | kept (judging) | `data/fish-cand.json`, `curation.json`, `data/suggest.json`, `judging/fish/s008.json` | kept, agrees |
| 4 | `fish-s400-cand-583575081-s` | kept (judging) | `data/fish-cand.json`, `data/suggest.json`, `judging/fish/s400.json` | kept, agrees |
| 5 | `fish-s152-cand-213161864` | kept (judging) | candidates, curation, suggest, `judging/fish/s152.json` | kept, agrees |
| 6 | `fbBrcro_u0` | kept (judging) | `judging/fish-light-q308.json`, `tools/fish_judge.json`, `tools/fish_refs.json` | kept, agrees |
| 7 | `fi5812842-t` | kept (docs) | `tools/fish_judge.json`, `tools/fish_refs.json` | kept, agrees |
| 8 | `fi92349666` | kept (docs) | `tools/fish_judge.json` | kept, agrees |
| 9 | `fbNeori_u2-s` | kept (docs) | `tools/fish_judge.json`, `tools/fish_refs.json` | kept, agrees |
| 10 | `fi258977777-t` | kept (docs) | `tools/fish_judge.json`, `tools/fish_refs.json` | kept, agrees |
| 11 | `anacropora-wide-687041230-m` | kept (excluded) | `data/excluded.json`, `curation.json`, `data/metrics.json`, `forms.json` | kept, agrees |
| 12 | `turbinaria-cand-409781688` | kept (excluded) | `data/excluded.json`, `curation.json`, metrics, suggest | kept, agrees |
| 13 | `acropora-cand-269471136-t` | kept (excluded) | `data/excluded.json` (record shown there), `data/dups.json`, measured, `curation.json` | kept, agrees |
| 14 | `cyphastrea-macro-92102920-s` | kept (excluded) | `data/excluded.json`, `curation.json`, metrics, `forms.json` | kept, agrees |
| 15 | `fi489211132` | kept (curation) | `curation.json`, `tools/fish_judge.json`, `tools/fish_refs.json` | kept, agrees |
| 16 | `fi489211132-t` | kept (curation) | same | kept, agrees |
| 17 | `fi489211132-m` | kept (curation) | same | kept, agrees |
| 18 | `fi328676074-s` | kept (data) | `data/measured.json`, reference files | kept, agrees |
| 19 | `fi64214218-s` | kept (data) | `data/measured.json`, reference files | kept, agrees |
| 20 | `fi245931841-s` | kept (data) | `data/measured.json`, reference files | kept, agrees |

**20 of 20 agree.** Limits: the sample is small and the kept-off rows only show the tool's "keep" side is not wrong; they cannot
show a missed unused object. That side rests on the tool's own sanity check (every file the repository wants is in the
listing) and on the rule that anything a tracked file names is kept. The 18 rows 3 to 20 are
also not the objects most likely to be wrongly kept: that would be an object that is named only by an old doc, which the list keeps on purpose.

## 7. The question for Pierre

**Delete exactly these 2 objects (35.1 kB) from R2?** Pierre already answered «ok» for them on 2026-11-26 16:55 Manila
(REE-6 comment), for these 2 and nothing else, to run in the next session. This list is the same 2 that he saw, rechecked on
today's `main`, so no new answer is needed unless he wants one after seeing the reasons above. Recommended: delete the 2,
keep the 1,985 kept-off objects, and re-run the listing workflow first so the deletion acts on a current listing
(the integrator holds the keys). Not proposed: deleting the 144 restorable excluded photos (Restore would break for them) or the
candidate-only photos of section 5.

**After his go (integrator, not this PR):** dispatch "R2 unused files" for a fresh listing; confirm `unused.tsv` still
holds exactly these keys; delete only those with the keys held in Actions; run `tools/r2_sync.sh` checks; record in REE-6.

## Sources

- Linear REE-6 (description and comments of 2026-11-21 to 2026-11-26).
- GitHub Actions run 44893917673, artifact `r2-unused` (id 14702947475).
- `tools/r2_list.sh`, `tools/r2_unused.py`, `tools/photos.py`, `app.js` `tileSrc`, `quiz.js`, `fish-game.json`, `judging/fish/s590.json`,
  `judging/fish/s598.json`, `data/excluded.json`, on `origin/main` 08ff3336.
- [2026-11-24-photo-capacity.md](2026-11-24-photo-capacity.md).
