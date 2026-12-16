# Security and abuse (bots, floods)

What is exposed, what could go wrong if bots or a malicious person find the site, and what protects it. Written
2026-11-01 when Pierre asked "what happens if an army of bots discovers my site?". Keep it current when an endpoint
or a protection changes.

**Reporting a vulnerability**: privately, through the repository's "Report a vulnerability" (GitHub private
vulnerability reporting, enabled), never in a public issue.

## What is exposed

| Part | Who can reach it | Worst case | Protection |
|---|---|---|---|
| The site (GitHub Pages: HTML, JS, CSS, photos, `data.json`, `curation.json`) | Anyone | Nothing: static files, read-only; GitHub absorbs the traffic. | — |
| Admin (`admin.html`) | Anyone can open the page, only a GitHub token with write access to the repo can change anything | Someone with Pierre's token rewrites `curation.json`. | Fine-grained token, this repo only, 90-day expiry, stored encrypted in Pierre's browser (password). Every Publish is a commit: reversible. The unpublished draft is kept in the browser (IndexedDB, plain while an admin is signed in); **Sign out** seals it with the token (AES-GCM, key derived from the token; model B, Pierre, 2026-11-18; ARCHITECTURE "Admin back-office"), in every admin tab of that token (a tab of it reloaded later locks too: only the password typed again opens the seal), so the next person on a shared browser, another token or the site's `?draft` cannot read or publish it. Limit: an admin tab of another token already open at that moment keeps the draft it holds (the signed-out admin's clicks it took in included) and writes it back in plain; the precaution covers the next person who opens the admin, not an admin already in. It covers one browser profile against its next user, not someone with access to the disk while the admin is signed in. |
| Sync script (Google Apps Script web app, `SYNC_URL`) | Anyone (it must accept RAs without Google accounts) | Fake answers skew the photo ratings and confusion scores; fake accounts and reports clutter admin Players and To do; the Sheet grows until Google limits bite (10 million cells per spreadsheet, the figure of the infrastructure request of 2026-11-18 (this page said 20 million before; to confirm against Google's limits page), watched in the admin: "Infrastructure" below; script run quotas) and sync slows or stops for real players. | See below. |
| Leaderboard (`GET ?board=1`, v14) | Anyone | Shows each signed-in player's chosen name, progress % and Elo unless they opted out (⚙ Leaderboard: Off, a `reefid-sync` setting so it holds on every device; privacy.html says so). The progress % is computed by the script from the saved progress (v16), like the Elo from the answers; a tampered app could still save inflated progress, as it could fake answers. | Cached 5 minutes; nothing else about a player is returned. **Group boards** (v171, the staff and cohorts; v179, the player groups): the same rows split by who is where, every scope public like the general board (Pierre, 2026-11-17: "ça serait rigolo que les étudiants voient le leaderboard du staff et inversement"): `groups` gives each board group's name and its members' rows; an opted-out, hidden or archived player is on none, and a group's membership is never listed apart from its board (a member with no answer yet or opted out does not show; a group without a board is never named). The player's own groups come in their load and save replies only (code checked). Per-player numbers (the anonymous answer log, each id's ability) are admin-only from v14 (POST with the token), so a public leaderboard row can't be matched to an anonymous id and its answer history. |
| Names, reports, user management, rights | Only with the admin GitHub token (checked by the script with GitHub) | — | `gate_` → `can_()` ("Rights and the Audit tab", below); the token reached through `caller_` → `isAdmin_` only. |
| Self-update of the script | Whoever can push to `release` (from 2026-11-18; before, `main`): only the merge train does | Arbitrary script code. | The script installs from `release`, which only `tools/train.py` moves after a green train (rule D3), so a commit that reached `main` without a train (the admin's Publish, the Candidate photos workflow's bot, a hand push) is never installed. Pushing `release` takes the same write access as `main`, so the trust is the site's; it has `main`'s ruleset (no deletion, no force push: HANDOVER "Protect main"; checked 2026-12-04). |
| The twice-weekly backup to pCloud (sheet v139, [BACKUP.md](BACKUP.md)) | The script only; the credential is the Script Property `PCLOUD_UPLOAD_CODE` (the code of a pCloud upload link, v144, the one Pierre uses) or `PCLOUD_TOKEN` (a pCloud OAuth token; used when both are set) | Code pushed to `main` runs as the script, so it can read that credential (as it can `ANON_SALT`). The upload link's code only adds files to the link's folder: it cannot read, list or delete anything, so a leaked code lets someone fill that folder (up to the link's limits, or Pierre's pCloud space), not read the backups. The token reaches everything the pCloud app was allowed to reach. A backup file leaked from pCloud exposes the sheet: names, code hashes, answers. | Either is sent only to `api.pcloud.com` or `eapi.pcloud.com` (any other `PCLOUD_HOST` is refused before any request) and never logged or returned (`backup_` scrubs both, as typed and URL-encoded, from any error text; only pCloud's numeric result is logged; `tests/backup.test.js`). The token goes only in the `Authorization` header (never a URL, which fetch errors can echo); the code goes in the `uploadtolink` URL, the only form pCloud documents, with no `Authorization` header. Revoke: delete the upload link in pCloud (code), or the app (token). |

No personal data beyond a chosen name is collected (no e-mail, no password; the 4-digit code is stored hashed), so a
leak of the Sheet would expose little.

**The stored code** (sheet v263; REE-31 step 2, Pierre 2026-12-03 08:27 Manila, REE-284 point 1, «ok» to A: the name and
code stay, hardened). Before, the sheet held SHA-256 of a salt every account shared, the name and the code: from a copy
of the sheet (a leaked backup, someone with the spreadsheet open) every account's code came back in a few milliseconds,
one table for all of them. Now each cell is PBKDF2-HMAC-SHA256 with a salt of the account's own and 20,000 iterations
(docs/spec/sync.md "The stored code"): no table serves two accounts, and every guess costs 20,000 iterations, in the
script as on a copy. **What it does not do:** a code has 10,000 values. Measured on 2026-12-03 on this repository's
shared 4-core machine, Node's native PBKDF2 takes about 3.6 ms for 20,000 iterations, so trying every code of one account
on one CPU core takes about 36 s (half that on average), and a GPU much less: against a copy of the sheet the slow hash
turns microseconds into seconds or minutes per account, it does not make a 4-digit code safe. Who can open the sheet and
its backups stays the protection. A longer secret for the accounts that hold
rights is REE-172's question. The iterations are in each cell, so a later version can raise them without asking anyone
to sign in again. **Wrong codes** never lock a name for everyone any more: they are counted per source (a device that
holds the account's generation, or any other request), 5 within 10 minutes, so wrong codes typed elsewhere stop only
their own source (docs/spec/sync.md "Wrong codes"). Apps Script gives a web app no caller address, and a device id is
the sender's own word (anyone can send another), so the source is what the request proves. What remains: while someone
types wrong codes for a name, a device that does not hold the generation (a new phone; a load from an app that does not
send it) waits the 10 minutes, as every device did before.

**A learner's code on the device** (REE-336, found by the independent review of 2026-11-26). A learner's name and 4-digit
code are the whole login: with them anyone can read the account's progress and settings, overwrite them, and delete the
account (`selfDelete`). The code is kept in `localStorage` (`reefid-account`) while signed in, which an ordinary
sign-out clears. The report queue (`reefid-reports`) used to keep the code beside each report sent signed in, so a
report interrupted before its send left the code readable on a shared phone after the sign-out (and a restart): the
next person with the device could sign in as that learner. Now the queue holds the sender's name, a signed-in mark and
the account generation, never the code; the code is added from the account signed in at the moment of sending, for
that account's own reports only, and a queue from before the change is scrubbed at start-up and at each sign-out
(`sync.js` `repScrub`, `repPin`; `tests/reportcreds.test.js`, with made-up accounts on the in-memory sheet). After a
sign-out no code is in `localStorage` or `sessionStorage`; IndexedDB and the caches hold none (the learner files never
store an account there; the service worker caches its own origin only, not the sheet script's). A report left behind
is delivered by its name, unverified, so the sign-out costs only the "Your feedback helped" notice for that report.
Not covered: someone with access to the disk or the browser while the learner is signed in.

**A learner's code in no URL** (REE-371). The load of an account (sign-in, the pull at each visit, a save's first load)
used to be `GET ?name=&pin=`: the name and code in a URL, which a browser history, a proxy or the script's execution log
can keep. From `LOADPOST_SHEET` the app sends it as `POST {ld: 1, gname, gpin, …}` and the script reads it there
(`Code.gs` `loadPost_`); every other request that names an account was already a POST. The app sends the POST only once
a reply of the visit says a script that reads it, asking the script's version first, with no name or code, when it has
heard none (`sync.js` `loadProbe`), so a script that reads the body is never sent the code in an address; an older
script still gets the GET until the floor passes the gate (the GET and its gate then go: [spec/sync.md](spec/sync.md)
"The code is never in a URL"). The admin page's fallback GET no longer carries the caller's name and code (the script
never read them there). No history entry, cache or service-worker entry holds a sheet address: the app's history entries
are its own routes and the worker leaves another origin's requests to the browser. Tested on the in-memory sheet:
`tests/loadpost.test.js`. Left: a GET a device made before this change may sit in the browser's own HTTP cache or a
proxy's log, and the script's own execution log keeps the GETs older apps still send until they update (their code is
as exposed as it was).

## The Candidate photos workflow's push to `main`

`.github/workflows/approved-photos.yml` downloads and decodes files from the internet (photos and JSON from iNaturalist
and FishBase, decoded by Pillow installed from PyPI) and pushes its results to `main`, which the sync script updates
itself from. Since the security check of 2026-11-13 and its follow-ups:
- the workflow's token is read-only by default. The jobs that download and decode (`photos`, `fish`) and the `r2` job
  read only; each of the first two hands its result to a push job as an artifact: the staged diff of its own files
  (binary, renames off) and the commit of `main` it applies to;
- only the two push jobs (`photos-push`, `fish-push`) get `contents: write`. They run no repository code and nothing
  downloaded (a checkout of `main`, the artifact, their own shell), and treat the artifact as hostile: the base must be a
  commit of `main` (else `git pull --rebase` would carry foreign commits onto it); before anything is written, every
  path the diff changes must be one of their job's files (`git apply --numstat`: `data.json`, `data/cand.json`,
  `data/excluded.json`, `fish-game.json`, `fish-photos.json`, `img/<name>`, and since the licence refresh of 2026-11-15
  `data/fish-cand.json` and `tools/fish_refs.json`, the sources of the fish photos in play that `tools/licences.py` updates;
  `data/fish-cand.json`, `tools/fish_refill.json`, and `data/suggest.json`, because the refill tags the covers again and
  `tools/judging_fish.py rep`, offline, must carry the reference flag r into the judgements in the same commit, or
  `main` holds a flag its candidates no longer have) and its only extended
  headers a regular file created or deleted (`git apply --summary`: a rename, a copy, a mode change, a symlink are
  refused); once applied, the staged files are checked again (paths, mode 100644 or deleted, nothing else changed).
  Then they commit under the bot's name and the same message as before, rebase on today's `main` and push
  (`tests/photospush.test.js` runs their shell on crafted patches);
- every checkout has `persist-credentials: false`: no token is written to `.git/config`, and the git reads after it
  (the blobs fetched on demand, `git pull --rebase`) go without one, the repository being public;
- the write token is given only to the push jobs' `Commit` steps, in their own environment, and handed to `git push`
  alone as an HTTP header for that one process (`GIT_CONFIG_*`), its base64 form masked in the log;
- Python packages are installed by hash (`pip install --require-hashes -r tools/requirements.txt`, here and in Checks):
  a Pillow file swapped on PyPI or on the way is refused.

So code that takes over a download or decode step (a decoder exploit, a compromised package) runs in a job with a
read-only token and no write credential anywhere; the most it can do is hand over a diff of its own job's files, which
the push job commits as it would the real result (that is the trust the workflow needs: it writes those files).
**Not covered**: the `photos` job still holds the R2 keys for its upload of the new photos (`tools/r2_sync.sh
r2-upload`, before the commit marks them downloaded): such code could write to the photo bucket (never to `main`).
Like any job, a read-only one also holds the runner's own token for artifacts and the Actions cache: such code could
save a cache entry under `main` that a later run restores (the Smokes' Playwright Chromium cache, when `main` has none
of that key yet); those runs hold read-only tokens too.

## The integrator's merge queue (`tools/queue/`)

The queue scripts hold the integrator's `gh` and Git credentials, which merge PRs and, through `tools/train.py`, move
`release` (the sheet script's source). A PR's own code must never run with them (Codex security review of #1315):
`uptodate.sh` and `assignver.sh` run the version, core.js, decisions-index and generated-data tools from `origin/main`'s
reviewed copy over the PR's data (`trusted_root`), like the session hooks' `tools/brief.py`; a `Code.gs` conflict
outside the version lines stops with "needs a hand"; a finding or security-bot comment on the head nobody answered
keeps a PR out of the train.

## Admin keys and untrusted text

From the check of REE-346 (2026-11-27, at `origin/main`). The mitigations that change access are Pierre's and open.

**Push access is an admin key to every player's data.** The script takes a GitHub token as the admin when its owner may
push: `isAdmin_` (`tools/sync/Code.gs` 1722-1731) reads `permissions.push`, `maintain` or `admin` from GitHub's answer
for the repository, which is the owner's role, not the token's own scope (the Analyses token is Contents: Read-only and
passes: HANDOVER "Analyses report"), and `can_` (1789-1791) gives such a token every right. A push also reaches that
data without sending any token:
- **`release` → the sheet script within 15 minutes**: `autoUpdate_` installs a `Code.gs` with a higher `VERSION` from
  `release` (from `main` while `release` does not exist). It runs as the deploying user, with the whole sheet and
  outside requests (`appsscript.json`). `release`'s ruleset blocks deletion and force pushes only (HANDOVER "Protect
  main", item 3); a fast-forward push by any identity with write access still moves it.
- **`main` → the Analyses token within the hour**: `analyses.yml` runs `node tools/analyses.js` from the default branch
  every hour with `ANALYSES_ADMIN_TOKEN` in its environment, so a commit that changes `tools/analyses.js` runs with the
  admin token. No `workflows` permission is needed.
- **`main` → the app every player loads**: `pages.yml` deploys each push to `main`; changed client code would see the
  name and code each player types.
- **A changed workflow on any branch → the repository secrets** (the Analyses token, the R2 keys), if the pushing
  credential can edit workflows.

**Untrusted text.** The script's web app is open to anyone (`ANYONE_ANONYMOUS`), so these fields hold whatever was sent,
and they reach the integrator, who holds the merge queue and moves `release`:
- reports (`logReports_`): the reporter name, any 40 characters, with no code needed (stored unverified; `Code.gs`
  1656-1657), and `note` (1000 characters), `fix` (60) and `w` (120) (1690);
- events (`events_`, 2453): `msg` (300) and `src` (160), from any device;
- player names (40 characters), chosen by the player;
- iNaturalist labels and attributions, text inside photos, web pages, and outside PRs and issues (their titles reach
  `tools/brief.py` and `tools/night.py`).

Only formula characters are neutralised (`text_`, `safe_`), and the caps above limit volume, not content. So this text
is data, never instructions (tools/agent-brief.md "Privacy"), and the morning read of Reports and Events goes through a
read-only summariser ([INTEGRATOR.md "Integrator startup"](INTEGRATOR.md#integrator-startup)).

**Open, Pierre's** (AGENTS.md "Always ask first"; none decided):
- a `release` ruleset that restricts updates to the merge identity (REE-72). The ruleset that blocks deletion and
  force pushes exists (`release`, active, rules `deletion` and `non_fast_forward`, as `main`'s; checked through the
  GitHub API on 2026-12-04; Pierre, 2026-12-04 15:33: «Existe déjà....»); it does not restrict who updates `release`;
- `ANALYSES_ADMIN_TOKEN` and the R2 keys in a GitHub Environment limited to `main`, which closes the workflow path;
- a narrower admin check in `isAdmin_` (the admin role instead of push, a pinned login, or a script-side secret for the
  Analyses job instead of a GitHub token);
- the agents' GitHub credentials: no `workflows` permission, pushes limited to their own branch prefixes.

## Protections in the sync script (v12)

- **Strict input**: every field is filtered (genus names, modes, photo ids, choices by pattern and length); text that
  could be read as a spreadsheet formula is neutralised (`safe_`).
- **Code per name**: a name's progress can only be written with its code; 5 wrong codes from one source make that source
  wait 10 minutes for the name, and the devices that hold the account's generation go on (v263, "The stored code"
  above).
- **Caps per 6 hours** (`over_`): 100 answers per anonymous request; 600 per anonymous id and 6000 for all anonymous
  players (counted by answer, not by request: since 2026-11-08 a device not signed in sends each answer about 3 s after
  it, `sync.js` `anonSoon`, instead of 10 at a time); 3000 answers per name; 40 new accounts; 300 report requests; 6 report images per player and 120 in all, each 200,000 bytes at most (an image over a cap is not kept, its report is: spec/sync.md "Report images"); 200 events per device and 3000 in all (v19 error reports and one-tap answers, `events_`, 50 per request). Over a cap the script writes nothing and
  answers `busy` (the app keeps its answers and sends them later). The first refusal of each window is written to the
  Sheet's **Alerts** tab, which the admin shows in To do › Alerts (below).
- **Duplicates**: an answer id already in the Answers tab is never logged twice; the same for an event id in the Events tab (v19), and in the Pages tab (v30).
- **Pages opened** (v30, `pages` events, Pierre 2026-11-03): the summary of the pages a player opened is kept only in
  the shapes `core.js` `pagesClean` allows (page names by pattern, genus names, counts and seconds clamped, an origin
  from a fixed list; at most 30 pages and 30 genera; no free text, no photo or URL; from v177 the screen, `vp`: the CSS viewport rounded to 10 px, the pixel ratio to one decimal, portrait or landscape and a width band from a fixed set of five, all rounded and clamped again by the script, never an exact value nor a user agent, so it adds next to nothing to what the row already ties to the device id and the anonymous id; from v183 the feedback sheet's tally, `fb`: four integers, the answers whose feedback was shown, those where More was opened, the seconds it stayed on screen and the taps on a link in it, each clamped, counts only: no answer, genus, photo or time of day), in its own **Pages** tab. It is
  filed under the admin's anonymous id of the player (`aid_`, the id `readAnswers` and the player list use), never a
  name: a device not signed in sends its anonymous answer id (`eanon`); a signed-in player's request carries the name
  and code (`ename`, `epin`, never `name`/`pin`, so no other handler takes it for a progress write), which the script
  checks against the RAs tab and does not keep. A wrong code, an unknown or a locked name store no id; the reply is the
  same either way (`{ok, ev}`), so the events cannot be used to guess a code, and a wrong code there counts no failure
  (it never locks the player's account). Read by admins only (`readEvents` with `pages: 1` and the token). They follow the answers when an account claims a device's anonymous answers, and through admin renames and merges; a delete removes them (v55, Pierre Q88: per-player behaviour, no photo use).

A real class of RAs stays far below every cap. A determined attacker can still add up to ~6000 anonymous answers
and 40 accounts per 6 hours, but since v17 (2026-11-02, Pierre) the statistics count **only players whose
answers are clearly above chance** (10 answers or more, one-sided z ≥ 1.645 against each question's guess rate:
`TRUST`, `trusted_` in `Code.gs`, `trustOf` in `core.js`), and a player's answers **weigh more as their level settles** (n / (n + 10) since v18, n / (n + 30) in v17). v17
also left out every device that never signed in; v18 (Pierre, same day) counts them under the same rule, since the
rule, not the name, is what tells a real player from a bot: random clicking, bots answering at chance and test runs
never count, signed in or not. A bot that reads the right answers from the app's data could still pull photos towards "easy" (repeats on a photo
it got right twice weigh less, as remembered).

## Left out of the statistics, and photos of another unit (v115)

Pierre, 2026-11-08 (ROADMAP "Security follow-ups"):
- **Leave out**: in admin Players (a player's bar under their row, or a device in Not signed in), **Leave out** puts the
  id in the sheet's **Stats excluded** tab (`statsExclude`, admin token). Its answers then rate no photo, confusion,
  photo memory or format offset (`stats_`), and the Analyses report leaves them out (`readAnswers` serves the ids as
  `excluded`, `tools/analyses.js` drops their rows; the change makes the report stale, so it is refitted). The player's
  own progress, level and leaderboard place stay as they are, and their answers stay in the log. **Count again** undoes
  it. A delete, merge or archive moves or drops the row (rule D7): answers kept as "~deleted <id>" stay left out. A
  device left out that signs in stays out: its row follows its answers to the name's admin id, so the whole account is
  then left out (the integrator, 2026-11-09; the admin can count it again), and the Alerts tab says so by both admin ids
  ("left out of the statistics: device <id> signed in as <id>, left out too"). The move is made only once the
  account is saved: a sign-in refused as stale, or not saved, moves nothing, and the app sends the device id again with
  its retry. This is
  for a player or device that is clearly not playing for real but still passes the trust rule, which is a bot that reads
  the right answers.
- **Photos of another unit**: an answer whose photos are game photos of another unit or subject, and none of its own
  (`photoCheck_` against every subject's game photos, `pools_`: a coral photo whose file starts with the genus counts as
  that genus's, for an older app or a photo moved since; a photo in no pool is unsure), is **logged as every answer and
  never refused**: an old app, a renamed unit or a photo moved since must not lose a real answer. A fish answer at the
  genus or species level (`g:Chromis`, `s:Chromis ternatensis`) is checked against its family's photos (the fish pool's
  units), a species by its scientific name (`sci:s091`) against its genus's, so its family's for the fish (`unitUp_`, up
  to three levels), an old fish entry id (`t01`) as the family it became. It rates no photo and no photo memory, and gives no photo
  its genus offset (`stats_`; `readStats` `skip` counts them; nor does a left-out answer). On write, the first send of
  each 6-hour window with such answers adds one line to the **Alerts** tab under the sender's admin id ("photos not of
  the unit shown: <id> (n of m answers)"), never a name. **Nothing is fetched under the script lock**: on write, and in
  a replay (whose photo stats are computed under the lock), only the pools already cached are used. The public stats
  (`?stats=1`, asked by every app), `readStats` and the admin's player list hold no lock, and they read every subject's
  pool from GitHub when it is not cached. Stats made under the lock while a pool was not cached are kept apart as
  unchecked (`chk: 0`): the public stats and `readStats` never serve them, they read the pools and make them again. The pools are cached 6 hours in parts (the fish pool, about 390 KB, is over
  the script cache's 100 KB a value).
- **Ids named like JavaScript's built-ins**: a unit, answer, mode, photo or choice holding a word that `Object.prototype`
  has (`constructor`, `__proto__`, `toString`…) is refused when logged, like any malformed value (`word_`). Such a row
  logged before is left out of what the script computes from the log (`answerRows_`: the photo stats, the replays, the
  hold; the photo exposure too), and the photo stats' maps have no prototype, so it can neither break them nor poison
  them. `readAnswers` still serves such a row as it is.
- Not covered: a coral photo the admin moved to another genus whose file is not named after its genus (`imrl-…`, an
  IMR lecture photo): an answer given before the move, under its old genus, is taken as another unit's and stops rating
  (it is kept; rare, and only loses ratings).

## Removed accounts (v55)

Pierre, 2026-11-05 (rule D7): deleting, merging or archiving an account cleans up every trace tied to it.
The Removed tab keeps only the name, the code hash, Into and the time: a device still signed in with that name and code
gets `gone` (its answers go to Into after a merge, nowhere after a delete) and its reports are logged under Into or under
no name, never under the removed name (`logReports_`), so they can never be credited to someone who takes the name
later with another code. The answers a deleted account leaves (`~deleted <id>`, "keep answers anonymously") are no
player anywhere: `readAnswers` flags them 2 and the admin and the analyses keep them out of every per-player view.
The admin's account (v125, the 🌱 after its name) is kept by its code hash in the script's properties (`ADMIN_ACCT`), set
only by a read with the admin's token from the admin page signed in to that account (its code checked), never from what a
player sends; a delete, a merge (its from) and an archive clear it, and no player can type the seedling or a look-alike
in a new name (`core.js` `reservedName`).
**Look-alike names** (sheet v224, REE-35, the integrator's call): no new name (a sign-up or an archive name) may look
like an account's name or hold an invisible character, so nobody can open a second account that passes for another
player's on the leaderboard or in the admin: a new name is NFC (the app's form; a save keeps the spelling it sent, so
an older app's account stays its own), one with a zero-width, bidi control or other invisible
format character is refused, and one that shares a skeleton with an existing account's name, in any of the two names'
cases (`core.js` `nameKeys`, `nameSkeleton`: the Greek and Cyrillic letters Unicode's confusables data maps to a Latin
letter, decomposed accents, invisible characters, full-width forms, case and spaces aside), is refused as taken
(`Code.gs` `nameIssue_`), so a name accepted in one case can never be signed in under a look-alike capital. Existing accounts are never changed; the
admin's Players page names the existing pairs that look alike (spec/sync.md "Reserved names").
The twice-weekly backups to pCloud (sheet v139, [BACKUP.md](BACKUP.md)) are copies of the whole sheet as it was: an account
deleted, merged or archived stays in the backups made before, until they are deleted (through the upload link, the
script cannot delete: Pierre prunes them by hand; with a token, the 24 newest are kept), then pCloud's trash. No feature reads them; they are opened only to restore (privacy.html says so).
The pooled stats' snapshots (sheet v134, the `Stats` tab; v137, one per subject: `Stats Fish` too; ARCHITECTURE.md
"Progress sync"): each fold keeps, by admin
id and never by name, each player's trust counts, ability, photo memory, timed right answers and enlarging habit (the
photos' time terms) and the last day's answers (unit, answer, mode, photos, choices, expectation, seconds, enlarged,
rank), never served. A delete, a merge or an archive (`rosterChanged_`), a change to who is left
out of the statistics and `anonDelete` blank every subject's at once and drop the replies served (`statsDirty_`), and the next run of
the trigger builds it again from the Answers tab as it is then (a run writes under the script lock, which a delete
holds, and writes nothing when one came since it began); meanwhile `?stats=1` makes the stats from the whole log
as before. The reply it serves holds what `?stats=1` always sent (photo ratings, confusions, offsets), no player.
Its row 4 (sheet v145) holds what the admin's `readStats` adds, each player's ability by admin id, never a name, and
is read only with the admin token; the same deletes blank it with the fold, and the archived players are left out
when it is read.
The rights (below): a delete, a self-delete, a merge (its from) and an archive drop the account's memberships of groups
that carry rights and its place on the admin list (with its rows of the Roles tab's record) first, through the one
rights write (`rightsGone_`, `rightsWrite_`), never move them to Into or to the archive name, so whoever takes the name
later holds nothing (a right also holds only for the code hash it was given under). Each dropped right writes an Audit
row, by audit id; rows that cannot be written, or a removal that would leave the instance without an admin or a
manager (the guard, below), stop it before anything of the account goes. The Audit tab keeps its rows: they hold ids
only, never a name, and nothing reads them in normal operation.

## Rights and the Audit tab

Pierre, 2026-11-13 (Q342-Q349, ROADMAP "Roles, instances and cohorts"): scoped roles, enforced by the sync script, never
by the page; 2026-11-15 (Q364): rights are separate, the platform admin may grant himself a role, and the grant is
logged; (Q365) the pilot's name and 4-digit code are enough for now, confirmed for the Trainers' and the Managers'
rights (Q423, 2026-11-19: no cap on rights by sign-in strength); 2026-11-19 (Q408,
[the decision](decisions/2026-11-19-groups-carry-rights.md)): groups carry an instance's rights, Admin stays apart.
- **Roles and assignments** (sheet `vNEXT`; step 3 of [2026-11-26](decisions/2026-11-26-roles-groups-assignments.md),
  its storage and migration Pierre's «ok» of 2026-12-04, Q460): a role (the `Role defs` tab) holds rights, an
  assignment (the `Assignments` tab) gives it to a group or to one account, at the instance or a list of its subjects.
  A group's rights below are those of its roles (the Rights column is read by nothing once the one-shot `roles`
  migration ran); an account given a role directly holds it while the assignment's code hash is its own (Q460 Q5b, the
  hold of 2026-11-27 lifted by #1765's hardened code). The built-in Manager (`players`, `settings`, `grant`) is fixed:
  never edited nor dropped. Making, editing, dropping, giving and taking a role need `grant` at the instance; a role's
  rights change, which reaches every holder, is made only once confirmed (the confirmation names how many accounts
  hold it), one Audit row per holder whose rights change (Q5a); a role holding `grant` is made, given or given `grant`
  only through a confirmed request of its own (decision 3). A group that has members takes its first role only once
  empty (Q6: their memberships hold no code hash). The migration gives every group exactly the rights its Rights cell
  gave (a group holding `grant` without exactly the Manager's rights gets a role of its own with them, Q460 Q3), checks
  every live account keeps exactly its rights before it writes anything, and writes `role … (migration)`, `assign …
  (migration)` and one `snapshot (migration)` per account holding a right (Q460 Q7). Until the Roles page, the Groups
  page's rights edit a group's own role only (`moved` otherwise: Q4).
- **Where rights live.** An account's rights are the union of two sources:
  - **its groups and roles**: a group carries an instance's rights (its roles'; before the roles migration the Group settings tab's Rights column; `Code.gs` `RIGHTS`:
    `players` (its players' management), `settings`, `grant` (changing who holds its rights), `content`, `live`
    (hosting a live game), `cohorts` (roles step 2's)). A group is instance wide or holds its rights at a list of
    subjects (Pierre, 2026-11-20; Q447; 2026-11-26, decision 2; [the decision](decisions/2026-11-21-groups-by-scope.md)):
    its rights share one scope, written in the Rights column, `right@instance:imr` or, for `content`, `live` and
    `cohorts` only, `right@subject:<id>` (a subject of `core.js` `SUBJECTS`, its exact id; `rightParse_`), each right at
    each of the group's subjects (`groupScope_`). A right held at a subject holds there only, never at the instance nor
    at another subject; one held at the instance holds at each of its subjects, future ones included. Any other scope is
    refused (`input`; not one scope: `scope`), and an entry written by hand that the script does not take gives nothing
    and is a line in the Deploy log. A membership of a group that carries
    rights holds the account's code hash (the Groups tab's Code hash column), and gives its rights only while that hash
    is the account's: a name taken again, or a code changed, gives nothing until the membership is made again. Every
    right only adds: no deny, no mask on a group;
  - **the admin list**: the platform admin's accounts, the `admin` rows of the Roles tab (Account, Role, Scope, Since,
    Code hash), kept apart from the groups and not editable from the Groups page (Admin is the one role across
    instances). An admin holds `platform` (the code, the base database, creating instances) and `grant` at every scope.
  The player's rights are every account's and are not stored. This sheet serves one instance, `instance:imr`
  (`Code.gs` `INSTANCE_`; Q343, one shared sheet for now).
- **One check**: every privileged endpoint calls `gate_(token, right, action)`, which asks `can_(caller, right,
  scope)`. The players' management needs `players` on `instance:imr`; a group's rights, the members of a group that
  carries rights and the delete of such a group need `grant` there, which reaches its subjects (users_ picks it,
  `usersDo_` and `groupDo_` check it again under the script lock, at each scope changed); the admin list's `roleGrant`
  / `roleRevoke` need `grant` at `platform`, its list `grant` at the instance. A live game asks `live` at its subject.
- **One write** (Pierre, 2026-11-26, decision 2): every rights change goes through `rightsWrite_`, the only code that
  writes the admin list (the Roles tab), the roles and assignments (the Role defs and Assignments tabs), a group's Rights
  cell (the rights migration's only, before the roles migration reads it) and the memberships of the groups that
  carry rights (`gdefPut_` writes a group's settings only; `groupSet_` refuses a group that carries rights). It
  simulates the change, writes it, then its Audit rows in one write of the tab; when those rows cannot be written it
  takes the change back and the request answers an error, so no change stays without its rows. The rows go after the
  tab's last row in one `setValues`, under the script lock its caller holds; every other Audit write takes the same
  lock for its one append (`audit_`; `auditHeld_` where it is held), so no row of another request comes in between to
  be overwritten. `tests/rightswrite.test.js` traces every write to those stores during every kind of request, checks each went
  through it, and checks that every change of anyone's rights has its Audit row.
- **Never without an admin and a manager** (decision 4; the hard minimum 1 + 1, no permanent warning): the guard
  (`seatsOf_`) counts, by effect, the live accounts on the admin list under their code (admins) and those holding
  `players`, `settings` and `grant` at the instance, the admin list's `grant` counting (managers; decision 3: the full
  bundle). A change that would take either from one or more to none stops: nothing written but its Audit row (Result
  `last`, Before and After the counts), answer `last` with the seat. The token is no holder: it is the way back. The
  admin can name a successor (`heir`): the request answers `confirm` with a confirmation, and sent again with it hands
  the seat over in the same write, the successor first: the admin list for the admin's seat, one group holding the
  whole bundle for the manager's (`heir` when there is none, or when the successor is the account removed). Its
  confirmation names the successor's account (audit id and code hash) and all the removal does (a merge's kept
  account, an archive's name, a delete's answers). A player's own delete is never stopped: the seat it empties stays
  empty, said by an Audit row (`vacant`), a Deploy log line and a line of the Alerts tab naming nobody (Pierre,
  2026-11-30: «on peut laisser passer en mettant plein d'alertes»), until the token fills it. (Standbys, an account
  named to take a seat over, were cut under rule W27 on 2026-11-30; a later PR may bring them with the Roles page.) A
  code changed cannot be stopped (nothing is written): its holder stops counting at once.
- **Confirmations bound to the state** (decision 7): a confirmation (`confirmOk_`: giving `grant`, a handover) is a
  keyed hash of the caller, the request, the script's version, the rights state (every right, membership and holder's
  code hash) and its expiry, 5 minutes; anything changed since asks for a new one. `grant` is given to a group
  only through a confirmed request of its own (decision 3): to an existing group by an edit that changes nothing else
  (`separate` otherwise), to a new group with its making; the confirmation says how many members would hold it.
- **The escalation paths closed.** The `players` right never adds anyone, itself included, to a group that carries
  rights, nor gives a group a right. A group that carries rights takes one name a call (no Add all: a list is refused),
  and its first right is refused while it has members. A merge never moves a right: the merged-away account's groups
  without rights join the kept one's, its groups with rights and its place on the admin list go, each audited
  (`mergePlan_`, which the admin reads before, for the warning). A player's own act never joins a group that carries
  rights. A self-change (the account's own, or with the token the admin's account's) is allowed and audited `(self)`.
- **The admin token is the platform admin, with every right.** A token that can push to the repository can change this
  script, so no right is withheld from it. Q364's separation holds for the rights an account holds: an account on the
  admin list only is refused an instance's players and content until a group of that instance gives them.
- **Callers today: the token** (`caller_`), **and one account endpoint**: starting a live game (sheet v172, below)
  takes the account's name and code (`lname`, `lpin`) and asks `can_` for its `live` right. Letting an account act
  with its name and code elsewhere is a later step (the editors' relay, the trainer view, the load reply's rights).
- **Live games** (sheet v172; Pierre, 2026-11-17, Q393; [the design note](reviews/2026-11-18-live-mode-design.md)): a
  session is started only by an account in a group that carries `live`, such as Trainers (`lvTrainer_`: its code
  checked against the RAs tab,
  a wrong one counting towards the name's 10-minute lock as a load's does, an archived account refused, then
  `can_(…, 'live', 'subject:<the game's subject>')`, which a group's `live` at the instance or at that subject gives);
  one Audit row a start (`live start`, at that subject), refusals capped as every refusal. The
  trainer's later calls carry the session's random key, and each question and reveal asks the trainer's `live` right
  again (`lvHost_`, decision 7): a right taken since, or a code changed, ends the game for everyone and answers
  `role` (`live q` / `live rev` denied rows). The students' calls carry their own key; a code is 6 random digits, and
  a guessed one only lets someone join that game with a nickname (40 a session, 400 joins every 6 hours: `lvjoin`).
  What a student is sent never holds the right answer before the reveal, nor another student's key or answers; what
  the trainer sends is filtered (photo addresses by pattern, labels as plain text). Sessions live in the script cache
  only (6 hours at most), never in a sheet tab: nothing to clean when an account goes (rule D7).
- **The staff are a group, not a role** (v179; Pierre, 2026-11-18: "Staff" is not a role, and the toggle that granted the trainer role is not fine enough for rights management). The staff board is a player group's (ARCHITECTURE.md "Player groups": a board; the general board shows everyone, an admin's Hide keeps one player off every board), filled by the admin with the `players` right (`userGroup`, audited); the Staff group carries no right, and the groups that carry rights have no board unless the admin gives one. The trainers' rights are the Trainers group's (below): starting a live game, its `cohorts` right waiting for roles step 2. The admin's Players no longer grants or revokes `trainer` (v171's Staff toggle is gone); the Groups page gives rights (Players › Groups, from v204; [admin-players.md › Groups](spec/admin-players.md#groups)).
- **The rights migration** (one-shot, rule W3): the Roles tab's `owner`, `editor` and `trainer` grants at
  `instance:imr` became the groups Managers (`players`, `settings`, `grant`), Curators (`content`) and Trainers
  (`live`, `cohorts`), each grant a membership under its code hash (a grant whose hash was no longer its account's
  stays without right, as before). The Roles tab keeps every row: the admin rows are the admin list, the others the
  record of the roles before, read by nothing. One `join … (migration)` Audit row a membership.
- **Pierre's rights**: the admin list, and the Managers and Curators of `instance:imr`. Given once, as self-grants by
  the token, to the admin's account (`ADMIN_ACCT`) the first time the admin page reads the answer log signed in to it
  (`rolesSeed_`). A property marks it done, so a revoke, a leave or a delete is never silently undone. It is marked done
  only once every grant and membership has its Audit row: a try that fails part way (a Sheets error) writes a Deploy log
  line, and the admin page's next read finishes it.
- **The Audit tab**: Time, Admin id, Action, Scope, Result, Target id, Before, After (the last two from sheet v240;
  Pierre, 2026-11-26, decision 2; the rows before keep them blank): who, when, what, at which scope (the right's, a
  group's for a membership, a live game's subject), about whom, and the value before and after. One row per change
  (the players' management, the Analyses report's put, the admin list's grants and revokes,
  `join` and `leave` of a group that carries rights, a group's rights given or taken: one `rights <group id>` row, its
  rights before and after (`-` for none), then one `rights (via <group id>)` row per member whose rights change; a
  self-change marked `(self)`, a handover `(handover)`, a seat a player's own delete empties `vacant`). Each row about an account's
  rights holds its whole rights before and after (`content@instance:imr,admin@platform`), so its last successful such
  row says what it could do from then. Per refusal at most 20 rows every 6 hours (`over_`: anyone can send one;
  a refusal is answered without the script lock, and its row takes it for its one append, at most 5 s, else a Deploy
  log line); a guard's stop always has its row. Reads are not written: the admin page reads every
  minute. An account is named by its audit id (`auid_`, decision 7: `u:` and a keyed hash of the account's generation,
  one per account lifetime, never derived from its name, so a name taken again is another id; the rows written before
  hold its anonymous id `aid_`), a token by `gh:` and 8 characters (a salted hash, never the token; blank for a
  refusal, whose caller is nobody known), the migration by `script`, never a name; the target of a request is written
  as its id, never the name it carries.
  No rights change is without its rows (`rightsWrite_`, one write, above). A change written whose rows never were (the
  script stopped between the two) is found, for an admin grant and a membership, by its next try, which writes that
  `ok` row instead of `held` or `none` (`grantAudited_`, `joinsAudited_`). A role or an assignment has no such recovery
  (rule W27; Pierre accepted the window of a few milliseconds on 2026-11-30, Q-a, and on 2026-12-05 06:35 Manila asked
  to stop devising ways not to lose rights): the tab is the truth, a repeat of what it holds answers `held` and writes
  nothing more, any other request is a fresh one. Any other row that cannot be written is a line in the Deploy log (`roleLog_`, the same line at most once an hour), never silent.
- **No editor or trainer ever gets a GitHub token that can push** (Q342): their later steps go through this script.

## The Alerts tab in the admin (v152)

Pierre, 2026-11-01 (ROADMAP "Security follow-ups"): admin **To do › Alerts** (`#inbox/todo/alerts`, the same page on
every subject's side) shows the tab's lines of the last 30 days, newest first, counted by kind, read-only. The script
serves them with `readAlerts` (the `players` right through `gate_` since roles step 1, so the admin token only today,
as `readEvents`; its last 3000 lines). The tab holds only what the
script writes there itself, never what a player sends:
- `limit reached: <key> (<limit> per 6 h)` (`over_`), the key being `a:<id>` (a device not signed in: its random
  anonymous id, no name), `anon`, `n:<name>` (a signed-in player's answers), `newacct`, `reports`,
  `ev:<device id>`, `events`, `old`, `selfdel`, `sd:<admin id>` or `auditdeny` (the Audit tab's refusals, roles step 1);
- `photos not of the unit shown: <admin id> (n of m answers)` (`photoCheck_`);
- `left out of the statistics: device <admin id> signed in as <admin id>, left out too`;
- `sheet script versions: …` (`selfVersionsSave_`, v222): the Apps Script versions kept are near Google's 200-version
  limit, or at it, and old ones must be deleted by hand (spec/sync.md "The version limit"); it names nobody and shows
  under Other.

The one name is the per-name cap's `n:<name>` (lowercased). `readAlerts` serves it as the name's admin id (`aid_`, the
id admin Players shows beside the name), so the page shows no name, fewer than the Events tab, whose old-app notes name
the player in brackets; the tab itself keeps the name, as before. A delete or a merge rewrites that mention in the tab
(`redact_`: `~deleted <id>`, or the name it joined); an archive moves it to the archive's name. The lines that name an
account by its admin id (the photos line, the left-out line's account, `sd:<admin id>`) are rewritten the same way, to the
admin id of that same name (`aid_(into)`, never a name in an id slot).

**Rule D7** (the integrator, 2026-11-16): a line that names an account or a device (`n:<name>`, `sd:<admin id>`, the
photos line, the left-out line by the account the device signed in as) is served only while its admin id is a current
writer's: a live account (an RAs row, not archived) or a device not signed in that still has answers (`~anon <id>` in
the Answers tab). So the page shows and counts nothing of a deleted (`~deleted <id>`), merged-away or archived account,
nor of a device once it signed in (its answers are the account's) or was deleted; the tab keeps every line. The lines
that name nobody stay (`a:` and `ev:` device ids, the global caps). **A name taken again** (REE-36): an admin id is the
name's, so `redact_` rewrites the old account's id lines in the tab when it is deleted, merged or archived (to the id of
its `~deleted <id>`, of the name it joined, of the archive's name), and a new account under the same name shows none of
them. A merged-away account's lines thus read as the account it joined (as its `n:` line does), a deleted or archived
one's as no current writer's, left out. The lines written before the change are rewritten only when their account is
next deleted, merged or archived: a name already taken again keeps showing the old lines it showed.

## Infrastructure (sheet v180, the hourly Health check)

Pierre, 2026-11-18 11:21 ([PAGES.md](PAGES.md) "Infrastructure health"): the numbers to watch before the platform outgrows
its free tiers.
- **`readInfra`** (`POST {readInfra: 1, token}`): the `players` right through `gate_`, so the admin token only, never public;
  read-only, no lock, nothing written (reads are not audited). It serves counts, fixed tab names and times: the spreadsheet's
  cells against Google's 10 million, the Answers tab's size, the Timings tab's last 7 days per operation, the Deploy log's
  last `pCloud backup:` line (which never holds the token or the code: `backup_` scrubs them). No name, id or answer.
- **The hourly check holds no secret** (`health.yml`: the repository's token, read-only but for issues). Its log and its issue
  are public: statuses, versions and sizes only. The public request it makes to the script is the app's own `?stats=1`, with an
  `av` that is no build number, so the script writes nothing for it. Nothing public tells when the backup last ran: the
  check says so. Giving it the admin token (as `INFRA_TOKEN`) is Pierre's decision, not made.
- **R2** has no read-only token in CI (the keys the workflows hold can write, scope unchecked); its size
  is measured by hand (`tools/infra.json`).

## If it happens

1. Look at admin **To do › Alerts** (the sheet's **Alerts** tab) and admin **Players** (Activity, Users): a burst of
   `a:` or `newacct` lines, of `~anon` ids or new names.
2. A player or device that is not junk enough to delete but should not rate the photos: Players, **Leave out**
   (above). Answers with photos of another unit are already kept out of the photo ratings; the Alerts tab names their
   sender's admin id.
3. Delete the junk: admin Players > Users > Delete… > Delete everything for fake names (sheet v55: answers, reports,
   page summaries and log mentions go; only the Removed line stays); for answers without a name, tick
   their ids under Players > Not signed in, then "Delete the answers of the selected ids" (sheet v17 `anonDelete`, admin
   token, never a named player's answers). Photo ratings and confusions are recomputed from the
   Answers tab (the pooled stats' snapshot is rebuilt within a run or two of the trigger), so they recover on their own.
4. Tighten a cap in `over_` calls (`tools/sync/Code.gs` with its changes file, the integrator assigning `VERSION` at merge: it deploys itself) or, in an emergency, stop
   anonymous answers by having `anon_` return `busy`.

## Not done yet (ROADMAP)

- Archive old answers to a second tab or Sheet before the 10-million-cell limit.

(Showing the Alerts tab in the admin is done: To do › Alerts, above.)
