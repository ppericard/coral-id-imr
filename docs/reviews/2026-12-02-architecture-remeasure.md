# Architecture audits of 2026-11-27, re-measured on main of 2026-12-02 (REE-284)

**Status: mechanical re-measure, docs only (REE-284).** It answers Pierre, 2026-12-02 15:15 Manila, on the two frozen
audits: «Même s'il a été lancé, ce n'est probablement plus vraiment à jour». It measures which findings still hold. It
does not redesign or recommend architecture: that stays with the auditors if a fresh audit is commissioned.

- **Then:** `7cbd5460` (#1621), the commit both audits read.
- **Now:** `origin/main` at `7b2082ac` (#1708), fetched 2026-12-02 about 15:20 Manila. Between them: 106 commits, 82 of
  them squashed PRs (`git log 7cbd546..origin/main`).
- **Inputs read:** the Linear documents "Audit d'architecture REE-284 · rapport F27 · original figé" (F27) and "… rapport
  A27 · original figé" (A27); the integrator's reconciliation on REE-284 (2026-11-27 06:50 Manila) and its correction of
  2026-12-02 15:15; [the first Claude pass](2026-11-27-architecture-audit.md) (#1623); [the fictional edition probe](2026-11-27-fictional-edition.md) (#1637).
- **Labels (rule W11):** **measured** is counted at both commits by the method stated; **code** is read in the source or
  a commit, not run; **inference** is my reading of the two.

## Method

Two worktrees, one per commit, every count run the same way on both.

1. **The dependency map:** #1623's script `docs/reviews/2026-11-27-architecture-audit/depmap.js` (acorn 8.14.0,
   eslint-scope 8.2.0 installed in a temporary folder), unchanged, on both trees. Its page lists are the ones of
   `7cbd5460`. The player page's scripts are the same on main (`index.html`, compared). The admin page gained five
   (`reviews.js`, `checks.js`, `idin.js`, `admin-reviews.js`, `admin-checks.js`), so the admin page was also run on main
   with main's list (marked "main's list").
2. **The test map:** #1623's `testmap.js` and `corepart_tests.js`, unchanged, on both trees.
3. **`block()` users:** the ratchet's own pattern (`tests/blockratchet.test.js`, `require('./block')` or
   `require('./block.js')` in any `tests/*.js` but `block.test.js` and `blockratchet.test.js`), and #1623's form (unit
   `*.test.js` only).
4. **`inSubject` and `treeWith`:** lines matching `\binSubject\(` (or `\btreeWith\(`) in the root and `proto/` scripts,
   the definition and comment lines left out.
5. **Version gates:** the gates test's pattern (`const X_SHEET = N;`, `SHEET_FLOOR` excluded) over the root and
   `proto/` scripts.
6. **F27's lexical counts** where his scripts are not in the repository: the plainest grep that reproduces his figure at
   `7cbd5460` (stated per row). Where no grep reproduces it, the row says so.

F27's own counts were lexical (±10% by his note); #1623's are parsed. The two disagree on some totals (for example
1,950 against 2,045 top-level names). Each row compares like with like: then and now by the same method.

## 1. Findings, then and now

### 1.1 Ambient state and the player page's coupling (F27 F1, A27 §1, #1623 §3.1)

| Finding | Then (7cbd546) | Now (main) | Moved by | Verdict |
| --- | --- | --- | --- | --- |
| Top-level names in the player page's one scope (measured, depmap) | 2,045 (F27, lexical: about 1,950) | 2,085 | none aimed at it | **Still true** (+40) |
| Top-level `let`/`var` on the player page (measured, depmap; F27 counted 103 `let` in seven files lexically) | 168 in 10 files | 169 in 10 files | none | **Still true** |
| The cycle: player scripts in one strongly connected set (measured, depmap) | 12 of 17 | 12 of 17, the same 12 | none | **Still true** |
| Writes into another file's variables, player page (measured, depmap) | 17 (`P`, `SYNC`, `PMEM`, `PFMT`, `NEXTQ`, …) | 17, the same names; `sync.js` writes `P` at `sync.js:831` (was `:689`) | none | **Still true** |
| The same, admin page (measured, depmap) | 4 | 4 with the audit's list; **7** with main's list (`admin-reviews.js` writes `ptFlush`, `admin-checks.js` writes `QUIET`, `HIST`) | #1659 (REE-252), #1692 (REE-194), #1672 (`idin.js`) | **Changed: grew** |
| Admin page cycle (measured, depmap) | 11 files | 11 with the audit's list; 13 with main's list | same | **Changed: grew** |
| `model.js` reads names of `app.js` (measured, depmap) | 46 | 47 | #1701 (REE-373) among others | **Still true** |
| `quiz.js` reads names of `model.js` / `app.js` (measured, depmap; F27 lexical: 108 / 101) | 110 / 109 | 111 / 111 | #1701 (`reachPick`) among others | **Still true** |
| `inSubject` call sites (measured, method 4) | 14 in `live.js` 3, `progress.js` 6, `quiz.js` 1, `sync.js` 4; 15 with `proto/lab.js`; 16 with `proto/fishkey.js` | identical, line for line | none | **Still true** |
| `treeWith` call sites (measured) | 4, all in `sync.js` | 4, all in `sync.js` | none | **Still true** |
| The swap itself (code) | `app.js:1932-1956` | `app.js:1903-1927`, same body | none | **Still true** |
| `typeof` guards, #1623's regex (measured): `app` / `model` / `sync` / `quiz` | 72 / 66 / 39 / 28 | 68 / 66 / 38 / 28 | not traced (inference: #1686's removed branches) | **Still true** |

Note on "14 or 15 call sites": F27 wrote 14 in five files; the reconciliation 15. Both are the same lines: 14 in the four
main scripts, the 15th in `proto/lab.js` (tier 5 of the player page), and a 16th in `proto/fishkey.js`, a prototype
page (measured, method 4).

### 1.2 Where the reusable engine stops (F27 F2, A27 §1, #1623 §3.3)

| Finding | Then | Now | Moved by | Verdict |
| --- | --- | --- | --- | --- |
| The score-input assembly lives in `quiz.js` `recordAnswer`, before `scoreAnswer(P, q)` (code) | `quiz.js:770-807`, `recordAnswer` at `:731` | `quiz.js:880-919`, `recordAnswer` at `:836`; one input added (`fx`, a Find the X tap) | #1663 (REE-26 11a, REE-338, REE-343) | **Still true** |
| `scoreIn` exists in core and is called from page code (code) | `core/ability.js:356`; `quiz.js:770` | `core/ability.js:364`; `quiz.js:880` | none | **Still true** |
| A second copy of the assembly in the Node world (code) | `tools/ratedworld.js:575`, `:717` | `tools/ratedworld.js:610`, `:752` | none | **Still true** |
| The prerequisite for moving it (REE-338/343, reconciliation item 1) | open | #1663 merged on their lines; both issues still **In Progress** in Linear (read 2026-12-02) | #1663 | **Unclear**: whether the lane is free is the integrator's reading |
| `core.js` exports (measured, depmap's export list) | 421 | 435 | #1636, #1644, #1663, #1669, #1671, #1679, #1686 (REE-256 ids) | **Changed: grew** |
| Exports read by the player / admin / `Code.gs` (measured, depmap; `Code.gs` by `CORE_.name`) | 209 / 108 / 60 | 207 / 111 / 75 | REE-256 (`idForm`, `idStats`, `idReplay` …), #1644 (`ctxRec`, `offerRec`) | **Changed: the sheet reads more of core** |
| Exports read by all three (measured) | 17 | 17, the same | none | **Still true** |
| Parts the sheet embeds but never reads (measured) | `routes`, `pages`, `achievements`, `pulse`, `stats` | the same five | none | **Still true** |
| `Code.gs` size, its own lines / whole (measured, depmap; `wc -c`) | 4,456 / 12,704 lines; core 456,221 of 806,992 bytes | 5,162 / 13,820 lines; core 477,291 of 888,281 bytes | 14 PRs, among them #1644, #1662, #1671, #1689, #1693, #1703 | **Changed: grew** |
| Page-file size, `wc -l`: `app` / `quiz` / `model` / `sync` | 4,666 / 3,615 / 2,737 / 2,319 | 4,664 / 3,773 / 2,864 / 2,563 | many | **Still true** (none split) |

Inference: the selector and planner F27 wanted behind engine calls gained logic in page code since (REE-373's
"within reach" in `model.js`, #1701; REE-245's one-draw switch, #1690). REE-376 (#1706), which moves the opening hold's
prediction on the device and in the sheet, was open and not on main at this measure.

### 1.3 Tests bound to source text (F27 F3, A27 §1, #1623 §3.6)

| Finding | Then | Now | Moved by | Verdict |
| --- | --- | --- | --- | --- |
| Files requiring `block`, the ratchet's method (measured) | 171 | 173 = the ratchet's ceiling `BLOCK_USERS = 173` | #1641 set the ceiling; #1626 (`sheetoff.test.js`) and #1632 (`answercontract.test.js`) added two users before it | **Capped, not reduced** |
| Unit `*.test.js` requiring `./block.js` / `./block` (measured, #1623's form; A27 counted the first) | 153 / 15 (168 files) | 155 / 17 (171 files, one with both) | same | **Still true** |
| F27's "172 of 336" (lexical; not reproduced exactly by either grep) | 172 of 336 | 173 by the ratchet's method, of 361 unit files | same | **Still true** |
| Test files that read a page file as text: `app` / `quiz` / `model` / `sync` (measured, testmap) | 105 / 63 / 55 / 36 | 109 / 71 / 54 / 41 | new tests | **Still true** (grew) |
| Unit files that only `require()` modules (measured, testmap) | 50 | 58 | #1632, #1641, #1669 … | **Changed: grew** |
| Unit files requiring `core.js` (measured, testmap) | 162 | 173 | many | Context |

No test was moved from `block()` to an import since the ratchet (measured: the list at `7cbd5460` is a subset of the
list on main). Reconciliation item 4 ("imports in place of `block()` cuts, in the PR that creates each seam") has had no
seam to ride on yet (inference).

### 1.4 The app-backend contract (F27 F4, A27 §2, #1623 §3.7)

| Finding | Then | Now | Moved by | Verdict |
| --- | --- | --- | --- | --- |
| Live version gates above the floor (measured, method 5) | 28, versions 141 to 232; `SHEET_FLOOR = 131`; `VERSION = 236` | 2: `LOADPOST_SHEET = 249`, `CARDS_SHEET = 250`; `SHEET_FLOOR = 245`; `VERSION = 250` | #1686 (REE-256) removed 30 gates at or below 245; #1693 and #1703 added two | **Done** for the 28; new gates keep coming (by design, rule D4) |
| Requests told apart by the fields they carry (code) | `Code.gs:287-316` | still: e.g. `if (p.ld) return loadPost_(p)` (`Code.gs:363`) for the new load by POST | #1693 | **Still true** |
| The script lock (measured, `lock_(` occurrences minus the definition) | 17 call sites | 18 | one new writer | **Still true** |
| One written, tested contract for an answer (reconciliation item 2) | none | `docs/spec/answer.md`, `tests/answercontract.test.js` | #1632 | **Done** |
| The contract's gaps (code: GAP tests in `tests/answercontract.test.js`) | 5 pinned by #1632 | 2 left: the 2,000-entry queue drops its oldest unsent (`answercontract.test.js:665`), and the `anslog.js` fixture's "I don't know" (`:831`) | #1636 fixed three (replay counts an id once, only logged ids acknowledged, no save trimmed for want of a version) | **Changed: mostly done** |
| The signed-in queue keeps the last 2,000 (code) | `quiz.js:1355` `.slice(-2000)` | `quiz.js:1491`, unchanged | none; it waits for Pierre's offline guarantee | **Still true** |
| Replay counts a duplicated id twice (A27 probe 2) | yes | no: one id counted once in `replayProgress` | #1636 | **Done** (code: commit and its test; the probe was not re-run) |
| Version facts per release (A27 "five"; #1623 "four") | `VERSION`, `*_SHEET` + floor, rules versions, `cv`, `av` | the same plus the answer's record format `ANS_FMT = 1` and its Context (`b` build, `r` rules version, `f` format; `core/rules.js:280-300`) | #1644 | **Changed**: more signals, now written in `docs/spec/answer.md` |

### 1.5 A deployment's identity and the second edition (F27 F5, F7, A27 §3)

| Finding | Then | Now | Moved by | Verdict |
| --- | --- | --- | --- | --- |
| Hard-wired constants (code): `SYNC_URL`, `PHOTO_BASE` on `r2.dev`, `REPO`, `SALT` | `app.js:3407`, `core/photos.js:181`, `admin.js:11`, `Code.gs:8` | `app.js:3391`, `core/photos.js:181`, `admin.js:11`, `Code.gs:8`; same values | none | **Still true** |
| IMR words in page code (measured, `grep -c IMR`, reproduces F27 exactly): `app` / `learn` / `quiz` | 64 / 36 / 23 | 64 / 36 / 23 | none | **Still true** |
| Lines naming Dauin in the player scripts and core parts (measured, `grep -c`, reproduces F27's 39) | 39 | 39 | none | **Still true** |
| Two editions on one origin: `sw.js` activate drops the other's shell (code) | `sw.js:129-151` filters by prefix and version | `sw.js:139-151`, the same filter | none | **Still true** |
| A fictional second edition on localhost (reconciliation item 5) | none | probe and findings in `tools/studies/ree284/`, seams S1 to S7 | #1637 | **Done** |
| Its seam S1 (the install fails without IMR's fish files) (code) | the install failed | the fish datasets are best-effort, one failing never fails the install | #1639 (REE-339) | **Done** |
| Its seams S2 to S7 (code) | proposed | not built: `PHOTO_BASE` is still a constant, no `tools/edition.py` | none | **Still open** |
| The sheet off for other origins and local copies (code) | partly | local, review and test copies kept off the production sheet, reads included | #1626 (REE-341), #1640 (REE-348) | **Changed** |

### 1.6 Credentials, platform and process (F27 F6, F8, F9, F10)

| Finding | Then | Now | Moved by | Verdict |
| --- | --- | --- | --- | --- |
| The learner's code in a GET URL (code) | `Code.gs:134` | a POST body from `LOADPOST_SHEET` 249 (`sync.js:271`, `Code.gs:282`); the GET stays for an older script | #1693 (REE-371), #1691 (REE-336) | **Changed**: done in code; whether the live script is at 249 or above was not checked |
| Four digits with a constant salt; 5 wrong tries lock a name for a while, by anyone (code) | `Code.gs:8`, `:105-108` | `Code.gs:8`, `:121-122`, unchanged | none | **Still true** |
| Privileged endpoints on the admin's GitHub token; a real credential for accounts with rights (code) | token only | token only; rights moved one step (one audited write, seat guards) | #1662 (REE-31 step 1) | **Still true** |
| Build tools installed without a lockfile (code) | `pages.yml:84` | `pages.yml:84`, unchanged; no `package-lock.json` | none | **Still true** |
| Pages deploy "Found 0 artifact(s)" (code; measured run outcomes) | the workflow's REE-279 comment | the same comment and the second attempt; on main since 2026-11-27, 56 successful and 4 cancelled of 60 Pages runs (Actions API). A first attempt that failed and was retried counts as a success there | none | **Unknown**: the run outcome hides the first attempt |
| Photos on `r2.dev` (code) | yes | yes | none | **Still true** |
| Content on `main`, Publish commits `curation.json`, the sheet reads `main` (code) | yes | yes | none | **Still true** |
| Churn on sensitive files (measured, commits touching each since `7cbd5460`) | F27: 2-day sample | `admin.js` 15, `Code.gs` 14, `quiz.js` 8, `sync.js` 7, `core.js` 7, `app.js` 5, `model.js` 5, of 106 commits | — | **Still true**: the shared files set the pace |
| W27 lanes on the core (process) | `core.js` one lane | each `core/*.js` part its own lane (Pierre, 2026-12-02 15:12); the parts list is data, `core/parts.txt` | #1699 (REE-365) | **Changed** (process, not a code boundary) |

## 2. What merged since `7cbd5460` that bears on the architecture

Each line names what it changed for the findings above (code, from the commits; measured where §1 says so).

- **#1623**: #1623's map itself, at `7cbd5460`. The scripts reused here.
- **#1632, #1636 (REE-284, REE-351)**: the answer contract written and tested; three of its five gaps fixed.
- **#1644 (REE-311, REE-26 11b)**: the Answers' Context and Offered columns, `ANS_FMT`; a written record format.
- **#1637 (REE-284)**: the fictional edition probe; **#1639 (REE-339)** built its seam S1.
- **#1626, #1640 (REE-341, REE-348)**: copies other than the deployed site stay off the production sheet.
- **#1641 (REE-352)**: the `block()` ratchet, ceiling 173, never lowered since.
- **REE-256, the one id scheme**: #1666 (the note), #1667 and #1668 (app and admin read every unit through its record),
  #1669 (the id contract and unit registry), #1670 to #1672 (sheet, admin, tools read both forms), #1679 (coral
  addresses), #1686 (floor 245, 30 gates removed). The sheet now reads 14 exports of `core/tree.js`, against 3 before
  (measured, depmap): the unit id became a contract the sheet shares (inference).
- **#1699 (REE-365)**: `core/parts.txt` lists the 23 parts; `core.js` is still one closure (`tools/sync_core.py:17`).
- **#1701 (REE-373)**: "within reach" adds selection logic (`reachPick`) to `model.js`, read by `quiz.js`.
- **#1703 (REE-41)**: a cards-seen log in the sheet, a new gate (`CARDS_SHEET` 250).
- **#1693, #1691 (REE-371, REE-336)**: the learner's code off URLs and pending reports.
- **#1662 (REE-31)**: rights 2a step 1 (an audited write, seat guards).
- **#1664 (REE-335)**: devices keep confirmed answers for a while and send them again to a restored sheet.
- **#1630, #1689 (REE-342, REE-349)**: the sheet's self-update checked against a digest and a local harness.
- **#1627, #1634, #1642 (REE-121)**: CI per change: smokes once per train, a one-PR train reuses its CI, CodeQL setup.
- **#1680, #1683, #1685 (REE-265)**: answer cost re-measured; no explicit session context yet (REE-265 In Progress).
- **Open, not on main:** #1706 (REE-376, the opening hold's prediction), #1704 (REE-378 part 1).

## 3. The reconciliation's order, where each item stands

| Item (reconciliation, 2026-11-27) | Now |
| --- | --- |
| 1. The score-input builder out of `quiz.js` | Not started; the block is at `quiz.js:880-919` (code) |
| 2. The answer contract | Done, #1632 and #1636 |
| 3. The explicit context in place of the `inSubject` swap, with REE-265 | Not started; the same 15 call sites (measured) |
| 4. Imports in place of `block()` cuts, seam by seam | Capped by #1641; none converted (measured) |
| 5. The fictional edition | Done, #1637; S1 built by #1639 |
| 6. Admin Publish behind a content-store interface | Not started (code: `admin.js` Publish unchanged in kind) |
| 7. Keep the PWA, the sheet, no framework | Held (code) |

## 4. Verdict

**The 11-27 diagnosis still holds (measured).** Every count behind F27's F1 to F3 and #1623's map is unchanged or larger:
one scope of 2,085 names, the same 12-script cycle, the same 17 cross-file writes on the player page (and 7, not 4, on
the admin page), the same 15 `inSubject` call sites, the score inputs still assembled in `quiz.js`, 173 test files
cutting source text, the deployment's identity hard-wired. Nothing merged since targeted the ambient state.

**What did move:** the two "contract" items of the reconciliation are done (the answer contract, the fictional edition),
the 28 old gate paths are gone, the learner's code left URLs, the `block()` count is capped, and the core's parts are
listed as data. These are the "contracts first" half of both audits; the "context" half has not started.

**Where a fresh audit would add something that this count cannot (inference):**

1. **The wire contract and its versions** (F27 F4, A27 §2). The facts changed under the findings: floor 245, new
   operations (`ld`, cards), `ANS_FMT` and the Context, the shared unit id of REE-256. "28 double paths" and "five
   version facts" no longer describe it.
2. **Where the engine stops** (F27 F2, A27 §1). Question selection is being redesigned (REE-373 merged; REE-374, REE-377,
   REE-376 in study or open). The boundary F27 drew around the selector and planner should be read against that design,
   not the code of 11-27.
3. **Credentials** (F27 F8). The URL finding is fixed in code and rights moved one step (REE-31); the remaining risk
   needs a fresh reading against the rights model, not a recount.

The rest (F1, F3, F5 to F7, F9, F10, A27 §3) needs no fresh audit: the measures above show it unchanged, and the
scripts reproduce it.

## 5. What I did not verify

- No app, smoke or simulation run; no live service read (rules D1, D2). Whether the live sheet script is at 249 or above
  (the load by POST) was not checked.
- A27's three probes were not re-run; their outcome is read from the code and #1636's tests.
- F27's own lexical scripts are not in the repository. His core-internal count (9 mutual pairs of 231 part pairs) and
  his 134,586 test lines were not re-measured. Where a grep did not reproduce his figure at `7cbd5460`, §1 says so.
- A27's count of functions in `SUBJECTS` (5, 6 and 5) was not re-measured.
- The Pages first-attempt failure rate needs the job logs, not the run outcomes; not read.

## Reproduce

From each tree (`git worktree add <dir> 7cbd546`, and one on `origin/main`), with acorn 8.14.0 and eslint-scope 8.2.0
in a temporary folder:

```
NODE_PATH=<temporary folder>/node_modules node docs/reviews/2026-11-27-architecture-audit/depmap.js <tree>
node docs/reviews/2026-11-27-architecture-audit/testmap.js <tree>
node docs/reviews/2026-11-27-architecture-audit/corepart_tests.js <tree>
grep -nE "\binSubject\(" *.js proto/*.js
grep -ohE "\bconst [A-Z][A-Z0-9_]*_SHEET = [0-9]+;" *.js proto/*.js
grep -lE "require\(\s*['\"]\./block(\.js)?['\"]\s*\)" tests/*.js
```

For main's admin list, add `reviews.js`, `checks.js`, `idin.js` before `analysis.js` and `admin-reviews.js`,
`admin-checks.js` at the end of `ADMIN` in a copy of `depmap.js`.
