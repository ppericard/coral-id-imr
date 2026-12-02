# ReefID review — 06: Security, privacy and access control

| | |
|---|---|
| Perspective | 06 — Security, privacy and access control: how ReefID protects its users, their data, and the people and organisations that operate it |
| Pinned commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (local checkout, read only); every `path:line` below is at this commit |
| Live build observed | Static fetch of the live `index.html` only (headers and version stamp): build 1583, `Last-Modified` 26 Nov 2026 10:23 GMT. I did not open the live app in a browser (see Method) |
| Date | 26 November 2026 |
| Author | One reviewer (Claude, model Fable 5.2). No helper agents |
| Not observed | The real administration, the real sheet and its sharing settings, real players' data, the GitHub repository settings (rulesets, collaborators, secrets, 2FA), the Google and pCloud accounts, the Cloudflare R2 settings, the Linear workspace, the Drive folder and `docs/reviews/` (excluded by the brief). I sent no crafted request to any deployed service; the few requests that did reach deployed services are listed under Method. Nothing here is legal advice |

## 1. Summary

ReefID's security work is well above what a one-owner static site usually has. The public endpoint filters every
field, the content security policy blocks injected scripts, the workflows that download files from the internet hold
read-only tokens, deleting an account really deletes, and the project writes down what is exposed and what is not
covered. I would keep almost all of it.

The weak points are in the foundations these controls stand on, and most come from one early decision that the project
has since outgrown: **a name and a 4-digit code were chosen to "stop accidental overwrites"**
(`tools/sync/Code.gs:4`), and that pair is now the identifier, the credential and the public display label of an
account that carries a person's training record, sits on a public leaderboard and is about to carry rights over other
people's data.

The six points I would act on, in this order:

1. **The public leaderboard publishes names by default to the whole internet**, and the sign-in form steers people to
   "First name + initial". This is the largest real exposure today and the cheapest to close (F2).
2. **The 4-digit code does not protect an account**: any code can be guessed online within two weeks (about one
   account in six within a few hours, going by research on how people choose PINs), any name can be locked out by
   anyone, and the stored "scrambled" code can be reversed instantly by whoever sees the sheet or a backup. People
   reuse 4-digit codes (F1).
3. **Any GitHub token belonging to someone who can push to the repository is a master key to every player's data**,
   whatever the token was issued for, and reading with it leaves no trace (F3).
4. **AI agents are privileged insiders that read text written by anonymous strangers.** By rule they read the real
   sheet, real names included; the same sessions can merge code that the sheet script installs by itself (F4).
5. **The privacy notice says several things the code contradicts** ("never with your name", "nothing is shared with
   anyone else", "no location") and omits what the law it most plausibly answers to requires (F5, F9).
6. **The admin sees more about each person than the notice suggests** (sessions by time of day, devices, pages), in a
   setting where the people watched are trainees of the people watching (F6).

Section 7 proposes a different shape rather than a list of patches: separate the account's identifier, credential and
display name; enrol organisation members from a roster and give independent learners a random sync key; make boards
private by default; take the administration off the GitHub token; put one human approval between a merge and the code
that holds personal data; and cut one leg of the agents' "private data + untrusted text + power to act" triangle.

The owner's judgement of 19 November, "nothing critical for now, but the better sign-in must be on the roadmap"
(`docs/ANSWERS.md:1132-1134`), is defensible for a pilot of adult trainees and low-stakes data. My disagreement is
about order: the stronger sign-in has to come **before** accounts hold rights over other people's records, a second
organisation or the open edition, because each of those raises the value of an account while the lock stays the same.

## 2. Method and limits

- **Read**: the sync script (`tools/sync/Code.gs`, the parts on sign-in, rights, the leaderboard, reports, events,
  deletion, self-update and backup), `sync.js`, `admin.js` (token vault), `sw.js`, the HTML heads, every workflow in
  `.github/workflows/`, `docs/SECURITY.md`, `docs/BACKUP.md`, `docs/HANDOVER.md`, `docs/rules/sheet.md`,
  `docs/INTEGRATOR.md`, `tools/agent-brief.md`, `privacy.html`, and the decision ledger where it bears on sign-in.
- **Ran**: the local copy on port 8106 in Chromium with phone emulation (first visit, About, Delete my account, Live,
  and `admin.html?demo`), recording requests, storage and page text; five of the project's own unit tests that guard
  security properties (`csp`, `roles`, `backup`, `photospush`, `accountrights`: all pass).
- **Searched** the checkout for secret-shaped strings: none found (the only matches are dummy tokens in tests, for
  example `tests/roles.test.js:14`).
- **Fetched** the live site's `index.html` once with a plain HTTP client, for its response headers and build stamp.
  I did not open the live app in a browser: loading it sends load and page-summary events to the real sheet.
- **Not done**: no probing, fuzzing or crafted request to any deployed service; no sign-in; no use of the Google,
  pCloud, Gmail, Slack or Linear connectors that the review session offered.
- **One thing to disclose.** On its first load the local copy itself made three read-only requests to the live sync
  script (`?stats=1`, `?board=1`, `?achs=1`), as the README says a local copy does for statistics. I had mapped the
  script's hosts to this machine as rule D1 advises, but the sandbox sends traffic through a proxy, so the mapping had
  no effect. Nothing was written. The leaderboard reply (which holds real names) went into that throw-away browser's
  storage; I did not read, print or save it, and every later run aborted those hosts at the network layer. It is also
  an observation in its own right: any copy of the app, anywhere, receives the named leaderboard before the visitor
  does anything (F2).
- **Confidence.** Findings about code paths come from reading the code, not from attacking it; where behaviour depends
  on Google, GitHub or an account setting I could not see, I say so.

## 3. The system as a security problem

**What is worth protecting.** (a) Players' records: a name, a 4-digit code, every answer with its time, seconds, device
and UTC offset, progress, pages opened, reports with free text and optional screenshots. (b) The integrity of the
course: `curation.json`, the content files, the photo store. (c) The owner's accounts: GitHub (code, deploy, the admin
gate), Google (the sheet and the script that runs as him), pCloud (backups), Cloudflare. (d) The operators' standing:
IMR's and the owner's legal position on personal data and on photo rights.

**Who can do what.**

| Actor | Can reach | Gate |
|---|---|---|
| Anyone on the internet | The site; the sync script's public reads (statistics, leaderboard with names); writes of answers, reports, events, new accounts; a sign-in attempt on any name | Input filters, caps per 6 hours, 5 wrong codes per name |
| A player | Their own record | Name + 4-digit code |
| A trainer (group right `live`) | Starting a live game today; "each answer of their cohort" is planned (`docs/ANSWERS.md:726`) | Name + 4-digit code |
| The admin | Every record, deletion, merges, rights, curation | A GitHub token; the vault password in the browser |
| Whoever can push to `release` | The script's code, so the whole sheet, its secrets and outbound requests, within 15 minutes | GitHub write access; convention that only the merge train pushes |
| AI agents | The repository with merge authority (integrator); the sheet through a connector, "read-only" by rule | Project rules, a Bash guard, an auto-mode classifier |

Two features of this map drive most of what follows. The gates at the top are weak or shared, and the bottom three
rows collapse into one trust domain: a push token reaches the script, the script sees admin tokens, and agents hold
push tokens.

## 4. What is done well (keep)

- **A content security policy that really constrains scripts**: `script-src 'self'` plus hashes, no `unsafe-inline`
  for scripts, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` (`index.html:6`, `admin.html:6`), with a
  test that fails when an inline script changes (`tests/csp.test.js`). The app builds pages with about 180 `innerHTML`
  assignments in its main scripts (over 100 more in `proto/`) and a hand-called `esc()`; the policy is what makes one
  missed escape an annoyance rather than an account takeover. The sinks I spot-checked (leaderboard names, live nicknames, report notes) are escaped.
- **Strict input on the public endpoint**: every answer field is matched against a pattern and length, formula
  injection into the sheet is neutralised (`Code.gs:92-96`), prototype-named ids are refused (`Code.gs:97-104`),
  images are size-capped and checked.
- **Least-privilege CI**: every workflow defaults to `contents: read`; the two jobs that push run no repository code
  and validate the diff they apply; `persist-credentials: false`; Python packages installed by hash; only first-party
  `actions/*` are used; pull requests run under `pull_request`, not `pull_request_target`.
- **Narrow Google scopes**: the script holds `spreadsheets.currentonly`, not Drive (`tools/sync/appsscript.json:10-16`),
  and the backup was written to avoid adding a Drive scope.
- **A pull-based deploy**: the script fetches its own code, so no Google credential lives in GitHub.
- **Real deletion, self-service**: a player deletes their own account, answers, reports and page summaries
  (`Code.gs:3415-3437`); rule D7 is followed through merges, archives, alerts and snapshots with unusual care.
- **Pseudonymous ids at the API**: the answer log is served under salted ids, never names (`Code.gs:1030-1031`), so
  the hourly analyses job on a GitHub runner never sees a name.
- **Rights enforced on the server, with an audit log of changes**, and closed escalation paths
  (`docs/SECURITY.md:181-251`).
- **No third-party scripts, fonts or cookies**: confirmed on the local copy (requests went only to the site, the photo
  store and the sync script; `document.cookie` empty).
- **An honest security document**: `docs/SECURITY.md` names what is not covered, and says private vulnerability
  reporting is enabled (`docs/SECURITY.md:7-8`).
- **Careful agent plumbing**: session hooks run the reviewed copy of the guard from `origin/main`, never a branch's own
  (`.claude/settings.json`); the merge queue is documented as never running a PR's code with the integrator's
  credentials (`docs/SECURITY.md:60-67`).

## 5. Findings

Each finding gives what I observed, why it matters, what I would change, and what remains uncertain.

### F1. The sign-in: a name and a 4-digit code

**Observed.**

- The code is checked by comparing `SHA-256("imr-coral-id" | lower-case name | code)` (`Code.gs:8`, `66-68`). The
  salt is a public constant, the name is known and there are 10,000 codes, so anyone who sees a hash recovers the code
  at once. Hashes sit in the RAs tab, the Removed tab (kept after deletion, `Code.gs:3016`, `3434`), the Groups and
  Roles tabs, and therefore in every weekly backup file.
- Guessing online is slowed by a counter: 5 wrong codes for a name within 10 minutes block that name for 10 minutes
  (`Code.gs:105-108`). That allows about 30 guesses an hour per name, on every name in parallel: the whole code space
  in about 14 days, half of it in 7.
- The counter is read and written without atomicity, and the load path takes no script lock
  (`Code.gs:226-235`; the counter is `get` then `put`, `Code.gs:108`). Parallel requests can each read the same count,
  so a burst can test more than 5 codes per window. I did not test this; it follows from the code.
- New codes are accepted on the pattern `^\d{4}$` alone (`Code.gs:227`, `317`): `1234` and `0000` are fine.
- While a name is blocked, the real player's saves are refused too (`Code.gs:330`), and the app turns that into a red
  state that "no retry mends" (`sync.js:1005-1010`). Names are public (F2), so anyone can keep any chosen player, or
  all of them, unable to sync with five anonymous requests every ten minutes.
- The code travels in the URL of every load (`sync.js:250`) and in the body of every save, report and page summary,
  and is kept in plain text in the browser's `localStorage` under `reefid-account`. The script's own comment on the
  admin token explains why secrets should not go in URLs (`Code.gs:1719-1720`).
- The form asks for "a 4-digit code" and "pick any code and remember it" (`sync.js:2107-2109`), with no warning
  against reusing a phone or bank code.

**Why it matters.** Markert et al. (IEEE S&P 2020) measured user-chosen 4-digit PINs: an informed attacker guesses
about 5% within 10 tries, 8% within 30 and 16% within 100. At 30 guesses an hour per name, that is roughly one account
in twelve after an hour and one in six after three and a half hours, for every account at once. As a benchmark (it
binds US agencies, not this project), NIST SP 800-63B-4 asks for at least 15 characters when a password is the only
factor, a salted and deliberately slow hash, and a blocklist of common secrets; short PINs appear in it only as
"activation secrets" that unlock a key held on a device and are never sent to the server (Sec. 3.1.1). OWASP states
that fast hashes such as SHA-256 are unsuitable for stored passwords.

What an attacker gains today is modest: reading and vandalising one learner's progress, deleting the account for good
(the only recovery is a backup), impersonating the person in reports, starting a live game if the account is a
trainer's. Two things make it more than modest. First, **the code itself is the asset**: people have few 4-digit
codes, and the one typed here may open a phone or a bank card; a leaked backup gives a list of first names with their
codes. Second, the plan is to let accounts act with name and code for the Trainers' view of "each answer of their
cohort" and the Managers' rights over players (`docs/ANSWERS.md:726`, `1132-1134`; `docs/SECURITY.md:213-215`), and to
move the administration into the app. The leaderboard marks which row is the admin's account (`Code.gs:2845`).

**What I would change.** In the short term, three small changes that need no new sign-in:
(1) wrap every stored hash in a keyed hash whose key lives in the Script Properties (one migration over the existing
hashes, no code needs to be known), so the sheet and its backups no longer give up codes; (2) refuse the few hundred
most common codes for new accounts and say why; (3) stop sending the code by GET. The structural answer is in
section 7: the code should stop being the thing a server checks on every request.

**Uncertain.** How people actually choose and reuse codes here: Markert's participants were choosing phone unlock
codes; for a training app the choices may be weaker. That needs asking players (section 8).

### F2. The leaderboard: names public by default

**Observed.** `GET ?board=1` needs no sign-in and returns each signed-in player's name, progress and level
(`Code.gs:224`, `2804-2858`). A new account is on it unless the player opts out (`Code.gs:398-399`;
`progress.js:522`). Group boards (staff, cohorts) are public too, by the owner's decision of 17 November "for fun"
(`docs/SECURITY.md:17`). The sign-in form's placeholder is "First name + initial", its `autocomplete` is `name`, and
its help text asks for "Your first name and your surname's initial (e.g. Anna B.)" before mentioning a nickname
(`sync.js:2106-2109`). The app fetches the board on its first load, before any interaction (my local run). The form
does not mention the leaderboard; the note that the name shows there comes later (`progress.js:1374`).

**Why it matters.** A first name and initial, at a named institute in a small town, with a group label such as
"Staff", identifies a person. What is published about them is how well they are doing in training that their employer
runs. `docs/SECURITY.md:22` reasons that "no personal data beyond a chosen name is collected … so a leak of the Sheet
would expose little"; for this part no leak is needed. The GDPR's data-protection-by-default rule (Art. 25(2)) is
exactly on point where it applies: by default, personal data are not made accessible to an indefinite number of people
without the individual's intervention. The Philippine Data Privacy Act asks for proportionality and for the
recipients to be told (Sec. 11, 16). There is also a plain safety point: a public list of names is the input for the
guessing and lock-out attacks in F1.

**What I would change.** Serve boards only to signed-in members of the board's scope; make the public reply empty.
Show a separate board nickname, asked for at the moment the player first opens the leaderboard, and off until then.
Keep the "fun" of staff and students seeing each other's boards inside the organisation. Drop the admin marker from any
public reply. This costs one evening and no player loses anything they chose.

**Uncertain.** Whether trainees feel free to switch the board off when their trainers see who is on it; whether the
board motivates or discourages the weaker learners. Both are questions for people, not code.

### F3. The administration key and the path to the script

**Observed.**

- The script treats a caller as the platform admin when GitHub says the token's **user** can push to the repository
  (`Code.gs:1722-1730`), and the token then passes every right (`Code.gs:1791`). The check is about the person, not
  the token: the handover tells the owner to create a **Contents: read-only** token for the hourly analyses job and
  notes that it works because "the sync script only asks GitHub whether the token's owner can write"
  (`docs/HANDOVER.md:66`).
- So every token of a person with push access is an admin key to all player data: the admin page's token, the
  analyses secret, and by the same logic a token issued to a coding agent, a CLI or another tool.
  `docs/SECURITY.md:15` describes the gate as "a GitHub token with write access to the repo", which is narrower than
  what the code does.
- Reads are not audited (`docs/SECURITY.md:241`): a token used to download every name and answer leaves no row.
- The admin page sends its write-capable token to the script. Whoever controls the script's code can collect it. The
  script's code comes from the `release` branch every 15 minutes (`Code.gs:3959-4003`). Anyone with push access can
  move `release`; GitHub does not enforce that only the merge train does: the ruleset for `release` was "not set yet"
  on 18 November, and required checks are deliberately off on `main` (`docs/HANDOVER.md:78-82`).
- The script holds `script.external_request`, `script.projects` and `script.deployments`
  (`tools/sync/appsscript.json`). Code that reaches `release` runs as the owner's Google account, can read the whole
  sheet and the Script Properties (salt, pCloud credential), send them anywhere, and edit the owner's other Apps
  Script projects.
- The script saves about ten new versions of itself a day (`Code.gs:4028-4030`).

**Why it matters.** The design note that "whoever can push can change the script, so no right is withheld from the
token" (`docs/SECURITY.md:210-212`) is sound as far as it goes, but it makes the set of people and programs with any
GitHub credential of a pusher the real perimeter around personal data. That set includes autonomous agents (F4). A
single leaked token is at once a data breach, a code-execution path into the owner's Google account and, through the
harvested admin token, persistent control of the repository. Ten unreviewed-by-a-human releases a day of code that
holds personal data is a high rate for that path.

**What I would change.**

1. An allow-list in the script: a token is admin only if GitHub confirms the person **and** its salted id is on a list
   in the Script Properties that the owner extends by hand in the sheet. An unknown token gets a "pending" row.
2. One audit row per token id per day on first read.
3. Two tokens for the admin page: an identity token with no repository permission for the script, and the
   write token used only from the browser to GitHub. The script never sees a credential that can push.
4. A human gate on `release`: a ruleset that refuses direct pushes, and a small workflow that fast-forwards `release`
   through a protected environment the owner approves on his phone. Batch sheet-script changes to one or two releases
   a day.
5. Remove `script.projects` from what injected code could abuse if Google's API allows a narrower way to self-update;
   if not, accept it knowingly and write it in `SECURITY.md`.

**Uncertain.** I am confident of the "user, not token" behaviour for fine-grained tokens because the project relies
on it; whether a token with no scopes at all, an OAuth app token or a workflow's own `GITHUB_TOKEN` also passes I
did not test and GitHub's reference does not say. The owner can settle it in two minutes with a throw-away token. I
could not see the repository's rulesets or collaborators, or whether the owner's GitHub and Google accounts use
two-factor sign-in.

### F4. AI agents: private data, untrusted text, power to act

**Observed.**

- By standing rule, agents read the real sheet "through the Google Sheets / Drive connector, read-only, real names
  included: no anonymisation between agents", and name players by their real names in chat
  (`docs/rules/sheet.md:25-40`). "Read-only" is a rule for the agent, not a property of the connector: the session
  this review ran in listed, among the tools on offer, Sheets tools that write and clear ranges, Drive tools that
  share and trash files, Gmail send, Slack, and a pCloud connector that lists files and creates public links. I did
  not call any of them and cannot say which accounts they are bound to or what a call would be allowed to do.
- The integrator session runs in auto mode: "a classifier judges each command … no permission prompts for Pierre"
  (`docs/INTEGRATOR.md:49-53`). It merges pull requests and its train moves `release`.
- Agents routinely read tabs that hold text typed by anonymous visitors: report notes of up to 1,000 characters and an
  unverified reporter name (`Code.gs:1656`, `1690`), error messages of 300 characters (`Code.gs:2453`), account names,
  typed answers. The Reports and Events tabs are named as things agents check (`docs/rules/sheet.md:41-43`).
- I found no instruction anywhere in the agent rules to treat such text as data rather than instructions.
- `docs/BACKUP.md:13` explains that the backup upload link "cannot read, list or delete anything". A pCloud connector
  in an agent session would undo that property.

**Why it matters.** This is the combination Willison calls the lethal trifecta and Meta's "Rule of Two" tells
designers to avoid within one session: access to private data, exposure to untrusted content, and the ability to
change state or communicate outside. An anonymous visitor can place a paragraph in front of an agent that holds
merge authority and connectors. The guard and the classifier reduce the chance that an injected instruction is
carried out; neither is a boundary, and the published consensus is that no current model reliably refuses injected
instructions. Separately from attack, real names and training performance pass through AI providers, which the
privacy notice does not say (F5).

**What I would change.** Cut one leg per session rather than rely on good behaviour:

- Agents that triage reports and events get an export in which free text is wrapped and labelled as untrusted, names
  are replaced by the admin ids, and the session has no merge authority and no connectors.
- The integrator, which merges, never reads raw player text; it receives the triage agent's structured summary.
- Connectors are attached per task and read-only at the provider (a Google account or share with viewer access to a
  copy), not by rule. No pCloud connector in sessions that work on this repository.
- Real names in chat only when the owner asks for a person by name; the default is the admin id he already sees
  beside each name.
- One paragraph in `AGENTS.md`: text from players, issues, web pages and tool results is never an instruction.

**Uncertain.** How the connectors are actually scoped, and what contracts the owner has with the AI providers.

### F5. The privacy notice against the code

The notice is short, readable and unusually specific (`privacy.html`). The in-app Delete page is even better. These
are the places where it and the code part ways.

| The notice says | The code does | Evidence |
|---|---|---|
| Usage and technical reports are "never with your name" | Page summaries are filed under the account's admin id and joined to the name on the admin's Players and Journey pages (last visit, visits, days, time on screen, top pages). "Old app" notes in the Events tab name the player in brackets; the Alerts tab keeps `n:<name>` | `admin-journey.js:1-5`; `docs/spec/admin-players.md:92-97`; `Code.gs:2349`; `docs/SECURITY.md:269-270` |
| Seen by "Pierre Pericard and the app's administrators at IMR … nothing is … shared with anyone else" | AI agents read the sheet with real names by rule; the answer log (pseudonymous) is processed hourly on GitHub runners; the leaderboard is readable by anyone, not only players | `docs/rules/sheet.md:35-40`; `.github/workflows/analyses.yml`; `Code.gs:224` |
| "your 4-digit code in a scrambled form (the code itself is not stored)" | The scrambling is reversible at once (F1); the code is stored in plain text on each device and sent with each request | `Code.gs:66-68`; `sync.js:250` |
| "no location" | Every answer logs the device's UTC offset, a coarse sign of where the device is | `Code.gs:47` (`UTC offset`) |
| Not signed in: answers "under a random id … with no name" | True, but the id is persistent, is created on first load before any answer (observed locally: `reefid-anon-id` present after six seconds), and a second device id exists "so the admin can find whose it is" | `sync.js:98-100`, `1447-1454` |
| Kept "for as long as your account exists" | No limit for answers sent without an account, for inactive accounts, or for backups on the upload-link path, which are pruned by hand | `docs/BACKUP.md:13-14`, `29`, `72` |
| After deletion "your name in a list of removed accounts" remains | The code hash remains too (the in-app page says so; the notice does not) | `Code.gs:3434` |
| Photos served by "Cloudflare, iNaturalist and FishBase" | Corals of the World is also an allowed image host | `index.html:6` |

Missing altogether, measured against Sec. 16 of the Philippine Data Privacy Act (and Art. 13 GDPR where it applies):
who the controller is (the notice says "run by Pierre Pericard" and "at IMR"; it does not say whether IMR or he is
responsible), a private contact (the only channels are in person or a **public** GitHub issue, which is the wrong
place to ask for one's data), the legal basis, the rights to object and to complain to the National Privacy
Commission, a minimum age, and a way for someone who never signed in to have their answers deleted (the admin has the
tool, `anonDelete`; the app never shows the visitor their id).

There is no notice at the point of collection for visitors who do not sign in: the first answer is sent about three
seconds after it is given, and the privacy link is inside the `?` help. The sign-in card says progress "is saved for
your trainer" (`sync.js:2105`), which is good, but links to nothing.

**What I would change.** Correct the three sentences that are untrue as written; name the controller and a private
contact address; add one line under the first quiz question ("answers are sent, without a name, to improve the
photos — details") with the link; show the device's ids on the Delete page with a "delete what this device sent"
button. Where the code is better than the notice (pseudonymous ids at the API, deletion), say so.

### F6. How much the trainers see, and who is watching whom

**Observed (admin demo, local).** Players › Activity lists, per named player, each recent session with its start
time, length, answers, share right and modes, and marks who is "playing now"; the list shows each player's last
visit, number of devices, sessions and progress; Visits charts the hour of day. Journey adds each person's path,
hardest genera and the sheets they opened. The answer log carries seconds per answer, typed text and rejected tries.

**Why it matters.** For a trainer this is useful, and the notice does say "to let IMR's trainers follow the
training". But the people in the list are trainees and staff of the organisation that runs the tool. European
regulators' long-standing position (Article 29 Working Party, Opinion 2/2017) is that consent is rarely free in
employment, so the safeguards have to be proportionality and transparency: collect what the purpose needs, and tell
people concretely what a supervisor can see. Learning-analytics codes of practice (Jisc) say the same and add that
learners should be able to see the analytics made about them. Session start times at 02:49 and a device count are
more than "following the training" needs, and they are what a reader of the notice would least expect.

**What I would change.** Decide, with IMR, what a trainer needs: probably progress per unit, last active day and
what a person finds hard. Show times of day, device counts and page-level traces only in aggregate, or only to the
platform admin for debugging, and keep them for weeks, not for ever. Give each player a "what my trainer sees" page:
it is the same data the Journey page already draws.

**Uncertain.** How the data is used in practice, whether it affects anyone's assessment or placement, and how
trainees feel about it. Only conversations at IMR can answer that.

### F7. Retention, backups and deletion

- **Backups are plain `.xlsx` copies of the whole sheet**, names and code hashes included, in a personal cloud
  account, pruned by hand "every month or so" on the path in use (`docs/BACKUP.md:13-14`, `72`). A deleted account
  lives on in every earlier file. Encrypting the file before upload with a key that never leaves the Script
  Properties and a printed copy would make a pCloud breach or a mis-shared link harmless; the keyed hash of F1 removes
  the codes from them in any case.
- **A restore brings deleted people back.** `docs/BACKUP.md` describes restoring; nothing replays the deletions made
  since the backup. Keep the Removed list outside the sheet as well (it is small) and re-apply it after any restore.
- **No retention period exists** for answers without an account, inactive accounts, the Events, Pages and Timings
  tabs (the last is trimmed for size, not for privacy). A stated period (for example: raw answers 24 months, then
  kept only as the pooled photo statistics the app needs) also solves the sheet's 10-million-cell problem that
  `docs/SECURITY.md:320` lists as not done.
- **Self-deletion can be switched off by anyone**: a global cap of 30 tries per 6 hours (`Code.gs:3421`) is spent by
  30 requests with made-up names.

### F8. What the platforms cannot do

- **Apps Script as a public back end.** The script cannot see a caller's address, so every cap is global or keyed to
  an id the caller invents. A few dozen requests exhaust any of them: 40 new accounts (`Code.gs:376`), 6,000 anonymous answers
  (`Code.gs:4211`), 300 report requests (`Code.gs:1655`), 3,000 events (`Code.gs:2442`) per 6 hours. Above the cap,
  honest players get `busy`. Writes share one script lock, and Google's table lists 30 simultaneous executions per
  user and a 90-minute daily trigger budget on a consumer account. `docs/SECURITY.md` accepts flooding as a nuisance,
  and for a class of twenty it is. It is the wrong base for an open edition, where the first bored visitor can stop
  sign-ups for everyone. (I did not test which concurrency limit applies to a web app that runs as its owner.)
- **GitHub Pages.** No response headers can be set: no `frame-ancestors`, no `Permissions-Policy`, no
  `X-Content-Type-Options` (the live response carries none). The site shares the origin `ppericard.github.io` with
  every other Pages site of the same account, so `localStorage` (where the code and the encrypted admin vault live)
  and IndexedDB (the admin's draft) are readable by script from any of them. GitHub's own documentation says Pages
  "shouldn't be used for sensitive transactions like sending passwords". A domain of its own, with the administration
  on a separate sub-domain, isolates both; a domain move is already on the roadmap (`docs/ROADMAP.md:107`). I did not
  check what else is published under that account.
- **The photo store** is served from an `r2.dev` address (`core.js:5708`), which Cloudflare documents as rate-limited
  and for development only, without cache or firewall rules. The CI keys for the bucket can write and their scope is
  "unchecked" (`docs/SECURITY.md:300`).

### F9. Protecting the operators

- **Whose data is it?** IMR's trainees' records live in one person's personal Google account, with copies in his
  personal cloud storage and, in passing, in AI providers' systems. If IMR decides the purpose (training its
  assistants) it is plausibly the controller and the owner its processor; if the owner runs an open service he is a
  controller himself. Today nothing written says which, and the Data Privacy Act makes the controller answerable for
  what processors do (Sec. 21) and asks it to name an accountable person. One page agreed between IMR and the owner
  (who decides, who answers requests, what happens to the data if either leaves) protects both.
- **A breach has no runbook.** `docs/SECURITY.md` "If it happens" covers floods. A leaked token, a hostile commit
  on `release` or a shared backup link is a personal-data breach; NPC Circular 16-03 expects notification within 72
  hours of knowing. With no e-mail addresses, the only way to tell players is an in-app card. Write the half page:
  what to revoke, in what order, how to tell players, who tells the Commission.
- **Registration and scale.** The Commission's registration thresholds (250 employees, or sensitive data of 1,000
  people, or processing likely to pose a risk) probably do not catch the pilot; a public open edition changes the
  question, as does any learner in the EU (GDPR; and device identifiers set without consent fall under the ePrivacy
  rule the EDPB clarified in 2024). A minimum age should be stated before the open edition.
- **Content rights.** The README is candid that the IMR lecture photos' rights are "uncertain" and justified by
  "IMR's internal training", while the site and the photo store are public. That is an exposure for IMR and the owner
  that real access control (members of an organisation see that organisation's licensed material) would close; today's
  sign-in cannot carry that weight.
- **One person.** Every account that matters is the owner's own. A sealed note for IMR (where the sheet is, how to
  export it, how to stop the script) is cheap insurance for the people whose records are in it.

### F10. Smaller points

- The admin vault derives its key with 250,000 PBKDF2-SHA-256 rounds (`admin.js:836`); OWASP's current figure is
  600,000. The vault's real strength is the password, which I cannot see.
- Workflows pin actions by tag (`actions/checkout@v7`), not by commit. They are GitHub's own, so the risk is small;
  pinning by commit is the standard hardening.
- `clean.yml` holds `contents: write` and `actions: write` for the whole workflow (`.github/workflows/clean.yml:34-37`).
- The sheet's id is published (`docs/HANDOVER.md:47`). It is not a secret, but it turns one wrong click on "anyone
  with the link" into a full disclosure; worth a line in the sharing checklist.
- The learner page's policy allows connections to `api.github.com` (`index.html:6`); if only the admin needs it,
  remove it from the learner page.
- Live-game codes come from `Math.random()` (`Code.gs:2082`); adequate for a six-hour game with nicknames.
- 170 hand-escaped HTML templates will eventually miss one. The policy contains the damage; a lint rule that flags
  an unescaped `${…}` of a non-constant inside a template assigned to `innerHTML`, or Trusted Types on the admin page,
  would find it first.

## 6. How the findings chain together

Read one by one, most findings look tolerable. They matter because they connect.

- **A. From the street to a person's record.** The public leaderboard gives the names; 30 guesses an hour per name
  give a share of the accounts within hours; the admin's own account is marked. Today the prize is one learner's
  record and their code. Once accounts carry the trainer's or the manager's view, the prize is a cohort's.
- **B. From one token to everything.** A GitHub credential of anyone with push access, obtained from any place it
  was pasted or issued, reads every name and answer without a trace. The same credential moves `release`; within 15
  minutes its code runs as the owner in Google, reads the sheet, the salt and the backup credential, and collects
  the admin's write token on his next visit.
- **C. From a feedback box to B.** A stranger's report text is read by an agent whose session can merge.
- **D. From a file to a list of codes.** One backup file, mis-shared or reached through a connector, holds every name
  with a code hash that reverses in milliseconds.

Chains A and D need no skill. B and C need a mistake by someone or something trusted, which is how such chains
usually start.

## 7. A different shape

The project's own rule is that the answer log moves to another store "only once a measured threshold is crossed"
(`Code.gs:149-150`). I would add security thresholds to that list, next to the timing ones: accounts that hold rights
over other people's data; a second organisation; sign-up open to the internet at large. The pilot is close to the
first. What follows is what I would build towards; section 9 orders it.

### 7.1 An account is three things, not one

Today the name is the account's key (so it must be unique, hence "First name + initial" and the look-alike
machinery), half of its credential, and its public label. Separate them:

| Job | Today | Proposed |
|---|---|---|
| Identifier | The name | A random id the server issues; never typed, never shown |
| Credential | Name + 4-digit code, sent with every request | A random 128-bit **device token** issued when a device is enrolled, kept on the device, sent in the request body; the sheet stores only its keyed hash; revocable per device |
| Private label | The name | A roster name that the organisation's trainers see |
| Public label | The name | An optional board nickname, asked for when the player first opens a board |

**Enrolling a device** replaces "typing the code":

- *In an organisation*: the trainer adds the person to a roster and hands out a one-time join code or QR (the live
  mode already draws one), valid for the session. A lost phone is a trainer's reset, not a guessed code.
- *An independent learner*: progress stays on the device by default; "keep it on my other devices" shows a sync key
  once (four or five random words), and a second device joins by typing it or scanning a code from the first.

What this removes: online guessing (nothing guessable is checked), the lock-out of other people's names (there is no
name to lock), the harm of code reuse (no code), the value of the hashes in a leaked sheet, impersonation by taking a
name, the 40-accounts cap as a way to block a class (enrolment is by roster), and the pressure towards real names. It
runs on the present back end: Apps Script can issue random tokens and compute HMACs. Existing accounts migrate at
their next successful sign-in.

What it costs: two enrolment flows to design and test on a slow line; recovery now depends on a trainer or on a key
the learner kept. Passkeys would be the better end state (nothing to remember, nothing to phish), but verifying them
inside Apps Script is impractical; keep them for the day the back end changes.

For rights over other people's data, add a second factor on top (a time-based code is a few lines of HMAC in the
script). This reverses the decision that rights are not capped by sign-in strength (`docs/SECURITY.md:186`): I think
they should be, and that it is the cheapest place to put the cap.

### 7.2 Boards private by default; trainers see what the purpose needs

As in F2 and F6. The public endpoint returns no names. A player's page shows what their trainer sees.

### 7.3 The administration off the GitHub token

A push credential should deploy code; it should not also be the key to people's records. In the short term the
allow-list and the two-token split of F3. In the end the admin is an account with a device token and a second factor,
with the `players` right, like any manager; the GitHub token stays in the browser for Publish only.

### 7.4 One human approval between a merge and the code that holds personal data

Keep the pull-based self-update. Put the promotion to `release` behind a protected environment the owner approves.
The agents keep their speed everywhere else; the one path that reaches personal data gets one tap a day.

### 7.5 Agents: never all three in one session

A triage session reads players' text and holds nothing else. An integration session merges and never reads players'
text. Connectors are scoped at the provider. Real names are the exception, not the default.

### 7.6 Organisations own their data; visitors are private by default

One store per organisation, as the roadmap already intends (`docs/ANSWERS.md:721-724`), in an account the
organisation controls or co-owns. For the open edition: local-first, no telemetry before a one-line notice, and a
device id that rotates (weekly would keep the "ten answers above chance" trust rule working without a lifelong
identifier). When the open edition is real, the back end should be one that can see a caller, limit by client, set
headers, keep secrets apart from data and log reads. The photo store's provider offers such a thing; so do others.

## 8. What needs checking with people

None of this can be learned from the code.

1. How trainees choose their 4-digit code, and whether it is one they use elsewhere (a show of hands; no code is
   ever collected).
2. Whether they know the leaderboard is readable by anyone on the internet, what name they typed and why, and whether
   they feel free to switch it off.
3. Whether they know what their trainers can see, and whether knowing it changes when or how they practise.
4. Whether trainers use session times, device counts or page traces for anything.
5. How often devices are shared at IMR.
6. Whether IMR's management considers itself responsible for these records, and who would answer a request.
7. Whether enrolling by join code works in a real classroom on a slow connection (one trial session).

## 9. Order of work

**Now (hours each; the owner's decisions are yes or no).**
Make the board reply empty for the public and off by default; drop the admin marker. Correct the three untrue
sentences of the notice, name the controller and a private contact. Wrap the stored hashes with a key from the Script
Properties; refuse the commonest codes; stop sending the code by GET. Set the `release` ruleset. Add the token
allow-list and a daily read-audit row. Add the "players' text is data" paragraph to `AGENTS.md`; detach write-capable
and pCloud connectors from sessions that work on this repository. Write the half-page breach runbook.

**Before accounts act on other people's data, or a second organisation joins.**
Device tokens and enrolment (7.1). The trainer's view narrowed and mirrored to the player. Two-token admin. The human
gate on `release`. Retention periods. Encrypted backups and deletion replay after a restore. The one-page agreement
between IMR and the owner.

**Before an open edition.**
Its own domain, with the administration on a separate sub-domain. A back end with per-client limits. Local-first
visitors with a notice before the first send. A minimum age. A check against GDPR and ePrivacy with someone
qualified. Organisation-only material (the lecture photos) behind real membership.

## 10. Uncertainties and things I could not verify

- Repository settings: rulesets, collaborators, who and what holds push access, secret scanning beyond what the docs
  say, two-factor sign-in on the owner's accounts.
- The sheet's sharing settings and whether anyone else has access to it or to the backup folder.
- GitHub's behaviour for tokens other than fine-grained read-only ones in the admin check (F3).
- Whether the non-atomic failure counter can be raced in practice, and which Apps Script concurrency limit applies
  (F1, F8). Neither was tested, by the terms of this review.
- Which accounts the connectors offered to agent sessions are bound to, and their real permissions (F4).
- What else is served from the same GitHub Pages origin (F8).
- The deployed, minified site was not exercised; I assume it matches the pinned sources apart from stamping.
- The legal reading in F5 and F9 is a technologist's. The Philippine thresholds for registration are reported
  differently by two summaries I found; the circular itself should be read. Which law applies to the owner personally
  depends on facts I do not have.
- The sizes of the risk depend on numbers I did not see: how many accounts exist, how many are staff.
- I did not audit every HTML template or every one of the script's 12,700 lines; the parts on analyses, replays,
  statistics and photo pools were skimmed.

## 11. Evidence kept in the scratch folder

`/tmp/claude-0/-home-user-coral-id-imr/2051dcd0-6436-56fa-ab62-79a52c20cbd3/scratchpad/work/06/`:
`observe.js` / `observe.json` (first visit: request hosts, storage keys, no cookies, no service worker on localhost);
`walk.js` / `walk.json` (page texts of About, Delete my account, Live); `admin.js` / `admin.json` (admin demo page
texts); screenshots `home.png` (the eight-step welcome tour over the home page: no privacy line on first screen),
`delete.png` (the Delete my account page, signed out, listing what is deleted and the three things that stay),
`admin-players.png` and `admin-home.png` (the per-player session list with start times and "playing now", the players
table with devices and last visit, on made-up names); `test-*.log` (the five unit tests); `live-index.html` (the live
page's static HTML, for its build stamp).

## 12. Sources

External (R = read for this review; S = relied on a search summary, to be read in full before acting on it):

- Markert, Bailey, Golla, Dürmuth, Aviv, "This PIN Can Be Easily Guessed: Analyzing the Security of Smartphone Unlock
  PINs", IEEE S&P 2020. <https://arxiv.org/abs/2003.04868> (R: Sec. V-A and Table VI)
- NIST SP 800-63B-4, Digital Identity Guidelines: Authentication. <https://pages.nist.gov/800-63-4/sp800-63b.html>
  (R: Sec. 3.1.1, 3.1.1.2, 3.2.2)
- OWASP Password Storage Cheat Sheet.
  <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html> (R)
- GitHub Docs, "Securing your GitHub Pages site with HTTPS" (the warning on sensitive transactions).
  <https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https> (R)
- GitHub Docs, REST API, repositories. <https://docs.github.com/en/rest/repos/repos> (R: it does not define how
  `permissions` is computed)
- Google, Apps Script quotas. <https://developers.google.com/apps-script/guides/services/quotas> (R)
- Cloudflare, R2 public buckets. <https://developers.cloudflare.com/r2/buckets/public-buckets/> (R)
- Republic Act 10173, Data Privacy Act of 2012 (Philippines).
  <https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html> (R: Sec. 3, 4, 11, 12, 16, 20, 21)
- National Privacy Commission, Circular 16-03, Personal Data Breach Management. <https://privacy.gov.ph/?p=553> (S)
- National Privacy Commission, Circular 2022-04, registration of data processing systems.
  <https://privacy.gov.ph/wp-content/uploads/2023/05/Circular-2022-04.pdf> (S)
- GDPR, Article 25. <https://gdpr-info.eu/art-25-gdpr/> (R)
- EDPB, Guidelines 2/2023 on the technical scope of Art. 5(3) of the ePrivacy Directive, version 2.0, 7 October 2024.
  <https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf> (S)
- Article 29 Working Party, Opinion 2/2017 on data processing at work (WP249).
  <https://ec.europa.eu/newsroom/article29/items/610169> (S)
- Jisc, Code of practice for learning analytics.
  <https://www.jisc.ac.uk/guides/code-of-practice-for-learning-analytics> (S)
- Simon Willison, "The lethal trifecta for AI agents", 16 June 2025.
  <https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/> (S)
- Meta, "Agents Rule of Two: A Practical Approach to AI Agent Security", 31 October 2025.
  <https://ai.meta.com/blog/practical-ai-agent-security/> (S)
- OWASP, LLM Prompt Injection Prevention Cheat Sheet.
  <https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html> (S)

Project evidence is cited in place as `path:line` at the pinned commit. The files most relied on:
`tools/sync/Code.gs`, `tools/sync/appsscript.json`, `sync.js`, `progress.js`, `admin.js`, `index.html`,
`privacy.html`, `docs/SECURITY.md`, `docs/BACKUP.md`, `docs/HANDOVER.md`, `docs/rules/sheet.md`,
`docs/INTEGRATOR.md`, `docs/ANSWERS.md`, `.github/workflows/*.yml`, `.claude/settings.json`.
