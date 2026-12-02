# Comparison 06: Security, privacy and access control

| | |
|---|---|
| Perspective | 06, Security, privacy and access control |
| Linear issue | REE-326 |
| Reports | **U8G**: <https://docs.google.com/document/d/1zElSsjNiy3odJTj-uVhANLjCU2F_0861ry9oYB5sZ7Q/edit> · **N8V**: <https://docs.google.com/document/d/1OaKbQ_ekU202dLa4pgiV16vXX2CG9p2f3s32uLtUUvk/edit> (I read it from the local copy) |
| Commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checked in `/home/user/reefid-review-7cbd546`) |
| Date | 26 November 2026 |
| Not read or checked | No deployed service was contacted. I could not see repository rulesets, collaborators, connector bindings, the sheet's sharing settings or the backup folder. Some Linear searches were rate-limited, so the issue list below may be incomplete. I ran no code. Every check below is a reading of the source at the commit. |

## 1. What the two readings add up to

Both reports reach the same diagnosis. The 4-digit code was designed only to "stop accidental overwrites"
(`Code.gs:4`). It now serves as identifier, credential and public label. Separately, one GitHub token passes every
right. Both reports would keep the content security policy, the input filters, the narrow Google scopes, the pull-based
deploy and real self-deletion. They differ more in **where they looked** than in what they concluded:

- **N8V looks at the attack surface.** It covers outside attackers (guessing, lock-out, flooding), the platform
  (GitHub Pages origin, Apps Script without caller addresses) and the AI-agent development model.
- **U8G looks at lifecycle and state.** It covers what stays on a device after sign-out, whose practice ends up in which
  account, whether erasure survives a failure, a restore or a derived report, and the integrity of the self-update.

The unique findings of each report are the most valuable part of this pair. I could reproduce almost all of them from
the code (sections 3 and 4). The two reports genuinely disagree on two things: the public leaderboard, and whether the
owner's 19 November decision on sign-in strength should be reopened now.

Where both reports cite the same lines (`hash_` at `Code.gs:66-68`, the code in the load URL at `sync.js:250`,
`isAdmin_` at `Code.gs:1722-1730`, the restore runbook), they agree on **one** body of evidence, not two. I re-read each
of those lines, and they say what both reports claim.

## 2. Shared findings (one evidence base, confirmed)

| Point | U8G | N8V | My check |
|---|---|---|---|
| The verifier is SHA-256 of a public constant, the name and the code, so it reverses at once | §2 | F1 | `Code.gs:8`, `66-68` |
| The name and code travel in every load URL and sit in `localStorage` | §2 | F1 | `sync.js:250` |
| A GitHub token that "can push" passes every right, and reads are not audited | §3 | F3 | `Code.gs:1727`, `1791`; `SECURITY.md:241` |
| The board is public and opt-out | §1 | F2 | `Code.gs:224`, `398-399`; `SECURITY.md:17` |
| A restore brings back accounts deleted after the backup, and backups are pruned by hand | §4 | F7 | `BACKUP.md:117-142`: no replay step. The runbook also pastes `Code.gs` from `main`, not `release` |
| The notice gives no private contact (only IMR in person or a public GitHub issue) and does not say who the controller is | §3 | F5, F9 | `privacy.html` "Contact" |
| Per-person visit traces are joined to names in the admin, while the notice says "never with your name" | §1 | F5, F6 | Both cite the admin's visits and journey views. I did not re-trace the join |

## 3. Found only by U8G (reproduced)

1. **A signed-out device can still hold the previous player's code.** The report form copies `SYNC.pin` into each queued
   report (`sync.js:1407`, `rp`). The queue lives in `localStorage`. An ordinary sign-out
   (`signOutClear()` with no argument, `sync.js:2086`) drops queued reports only when `all` is set or the account was
   removed or archived (`sync.js:1978`). A report queued offline, or one whose send failed silently (`.catch(() => {})`,
   `sync.js:1224`), therefore keeps the plain code on a shared field phone after sign-out. Yet the notice says that
   signing out "clears the app from your device". This credential leak is concrete and cheap to fix. The fix is to
   drop `rp` from queued records, or clear them on every sign-out. N8V noted the plain code in `reefid-account`, but
   sign-out clears that key. The residue lives in the report queue.
2. **Anonymous practice moves into whichever account signs in next.** `signIn` moves `LOG0`, the anonymous id and its
   queued page summaries into the account (`sync.js:1838-1852`). The comment at `sync.js:2069-2070` says this is
   intended. On a loaned phone, one person's anonymous practice then joins another person's trainer-visible record
   without being offered. I found no recorded decision on the shared-phone case in `ANSWERS.md` (grep for "anon"). This
   is an attribution and accuracy risk more than a security one, and it matters exactly where a trainer reads the
   record.
3. **A stale per-player Analyses report is still served.** `analysesDo_` sets `stale` but still returns `report`
   (`Code.gs:2301-2302`). `anLoad` never reads `stale` (`admin-analyses.js:37-57`; `stale` does not occur in any
   `admin-analyses` code). The refit runs hourly, or never if the `ANALYSES_ADMIN_TOKEN` secret is missing or expired
   (`HANDOVER.md:66`). The exposure is limited to the admin and keyed by pseudonymous id (my reading, not verified
   end to end), but it is a gap against rule D7.
4. **Erasure is not resumable.** `deleteAccount_` drops the RAs row (`Code.gs:3393`) before it cleans rights, groups
   and roles, and before `selfDelete_` writes the Removed tombstone (`Code.gs:3434`). If execution stops in between,
   a retry finds neither record and answers `user`. The documented lost-reply case only covers a finished deletion.
   This only happens on a platform failure. Nobody has observed it, but a long, many-tab write on a growing sheet makes
   it plausible.
5. **The self-update reads a moving branch, in two fetches, with a fallback.** `autoUpdate_` fetches `Code.gs` and
   `appsscript.json` separately from `raw.githubusercontent.com/<repo>/release/…`, not from one commit. On a 404 it
   switches to `main` (`Code.gs:3984-3985`). Put this together with N8V's observation (F3, from `HANDOVER.md:78`) that
   the `release` ruleset was "not set yet" and so did not restrict deletion. Deleting `release` would then make the
   script install from `main`, which receives the admin's Publish and the photo bot's pushes. Neither report draws
   that line. It is my inference from the two together. REE-72 ("add a release ruleset") covers half of the fix. U8G's
   other half: pin both files to one reviewed commit and stop rather than fall back.

U8G also proposes fresh authentication before permanent deletion, and guidance on third parties visible in report
screenshots. Both are reasonable, and both are smaller.

## 4. Found only by N8V (reproduced or bounded)

1. **Anyone can lock out any named player.** Five wrong codes block a name for 10 minutes (`Code.gs:105-108`). The
   block also refuses the real player's saves (`Code.gs:330`), and the app shows `wait` as a red state that "no retry
   mends" (`sync.js:1005-1010`). The names come from the public board. I confirmed every link in this chain in the code.
   U8G lists the wait only as a useful control.
2. **Online guessing has a quantified rate.** About 30 guesses an hour per name run in parallel on every name. With
   Markert et al.'s PIN distribution, N8V estimates about one account in six within a few hours. The arithmetic follows
   from `Code.gs:105-108`. The guess distribution comes from phone-unlock PINs, as N8V itself notes. The claim that the
   counter is not atomic (`get` then `put`, `Code.gs:108`) is right as code. Whether a burst actually beats it was not
   tested.
3. **The admin check is about the person, not the token.** `isAdmin_` accepts any token for which GitHub reports
   `push|maintain|admin` on the repository. `HANDOVER.md:66` relies on a **Contents: read-only** token passing that
   check, because the owner can push. Every credential of anyone with push access is therefore an admin key, including
   agent credentials: the train pushes `release` "with the integrator's own credentials" (`HANDOVER.md:78`). U8G
   describes the gate as accepting a "repository-write credential", which understates it. N8V says the behaviour of
   GitHub App or `GITHUB_TOKEN` credentials is untested. That remains open.
4. **AI agents combine private data, untrusted text and the power to act.** `docs/rules/sheet.md:35-43` has agents
   read the real sheet with real names, Reports and Events included, and anonymous visitors write free text into those
   tabs. I grepped `AGENTS.md`, `docs/rules/`, `docs/INTEGRATOR.md` and `tools/agent-brief.md` for any rule treating
   such text as data ("untrusted", "prompt injection", "never an instruction") and found none. N8V says that
   "read-only" is a rule for the agent, not a property of the connector. I can corroborate that independently: this
   comparison session was also offered Sheets write and clear tools, Drive share and trash, Gmail send and pCloud
   public-link tools. I called none of them and do not know which accounts they are bound to. U8G does not discuss
   agents at all. For a project built "largely by AI agents" with an auto-mode integrator that merges, this is the
   biggest gap in U8G.
5. **Smaller points I confirmed.** Each answer row logs a `UTC offset` (`Code.gs:47`), which the notice's "no location"
   does not mention. The public board marks the admin's row (`Code.gs:2845`: `r[6] === adm`). The sign-in form steers
   towards real names ("First name + initial", `autocomplete="name"`, `sync.js:2106-2109`). Anyone can spend the global
   self-delete cap with made-up names (`over_('selfdel', 30)` runs before the name lookup, `Code.gs:3421`). The learner
   page's CSP allows `api.github.com`. There is no `CNAME` file, so the app shares the `ppericard.github.io` origin
   with any other Pages site of that account (whether there are any is unverified). The vault uses 250,000 PBKDF2 rounds
   (`admin.js:836`).
6. **Method disclosure that matters for rule D1.** N8V reports that a local copy fetched `?stats`, `?board` and `?achs`
   from the live script on first load, despite host mapping, because the sandbox proxies traffic. It read none of the
   reply. This is a process finding: agent test sessions can receive the real named board.

## 5. Disagreements with consequences

**a. The public leaderboard.** N8V ranks it first: serve boards only to signed-in members, nickname opt-in, and drop
the admin marker. U8G calls the public board "an intended feature": document its scope now, and change the default
only for an open edition or where an institution asks. The record backs U8G on intent. Public group boards are Pierre's
choice of 17 November ("ça serait rigolo que les étudiants voient le leaderboard du staff et inversement",
`SECURITY.md:17`), and the notice discloses the board. But the words he chose are about students and staff seeing each
other. They do not mention the internet. An empty public reply plus a members-only board would keep that intent. So
the evidence supports two tiers. Dropping the admin marker and adding a "this board is public" line to the sign-in form
are easy to correct, and are therefore the integrator's call. Making boards members-only or opt-in is a player-facing
choice that narrows a dated decision, so it needs Pierre's answer (AGENTS.md, "Ask first"). The observation that would
settle it is whether trainees know the board is world-readable and what name they typed (N8V §8, items 2 and 5).

**b. Reopening Q423 before delegated rights.** On 19 November Pierre decided that name plus code is enough for the
Trainers' and Managers' rights, with "no cap on rights by sign-in strength" (`SECURITY.md:184-186`, `ANSWERS.md:1132`).
N8V explicitly proposes reversing this (§7.1): a second factor for rights over others, and device tokens before
accounts act on other people's data. U8G reaches the same position without citing the decision: managed identity or
passkeys "for institutional or delegated access", and fresh authentication for deletion. Two independent readings
agree, and the planned Trainer view of "each answer of their cohort" (Q344) raises the stakes for every finding in
sections 3 and 4. That makes this a strong case to put back to Pierre before REE-31/REE-37 give accounts rights over
others. Only he can reopen it.

**c. What the stronger sign-in should be.** N8V proposes server-issued device tokens, roster join codes and a word-based
sync key for independent learners, and calls passkeys impractical inside Apps Script. U8G proposes a managed identity
or passkey with revocable sessions. The binding constraint is in `SECURITY.md:16`: the script "must accept RAs without
Google accounts", which rules out the obvious managed identity, Google sign-in, for this population. Apps Script offers
HMAC (`Utilities.computeHmacSha256Signature`) but, as far as I know, no ECDSA verification. This is a guess from memory
that I did not check against Google's reference. If it holds, passkeys would need a pure-JS verifier. So N8V's design
fits the present back end, while U8G's fits an institutional customer with its own identity provider (REE-173). They are
sequential, not rival, options.

**d. The short-term hash fix.** N8V proposes a keyed hash with the key in Script Properties. U8G says "a stronger hash
alone" does not fix code reuse. Both are right. The keyed hash closes the backup and sheet-leak route (chain D in N8V)
in one migration and needs no user action, but it does nothing about the code in URLs or in the report queue. Do both.

## 6. Existing choices the reports defend

Both reports would keep the controls listed in section 1, plus least-privilege CI and pseudonymous ids at the API.
N8V adds that `SECURITY.md` is honest about what is not covered. U8G singles out two models to keep: the in-memory,
resized report image, and the nameless operation timings (`Code.gs:149-166`) as the template for product measurement.

## 7. IMR now versus other organisations and an open edition

**Established for IMR now:**
- the reversible verifier;
- the code in URLs and in the report queue;
- the lock-out chain;
- the admin token as master key;
- agents reading named text with no untrusted-text rule;
- notice inaccuracies;
- erasure gaps on stale reports and on restore.

All of these hold at today's scale. N8V's "40 accounts / 6,000 answers per 6 h" caps exhausted by strangers are a
nuisance for a cohort of twenty but disqualifying for an open edition. **To check before a second organisation:** one
sheet and deployer per organisation (`INSTANCE_ = 'imr'` is hard-coded, `Code.gs:1748`), which organisation is the
controller, and a breach runbook. **To check before an open edition:**
- a back end that can see callers;
- its own origin (REE-110);
- local-first practice with a notice before the first send;
- a minimum age;
- GDPR and ePrivacy review.

U8G's question of whether practice history should transfer at all fits the open edition most.

## 8. What needs checking with real people

Neither report can settle these from code:
- whether trainees reuse their 4-digit code elsewhere (N8V; ask by show of hands, never collect codes);
- whether they know the board is public and feel free to leave it;
- what they expect a trainer sees, and whether that changes when they practise;
- how often phones are shared, which decides how much items 1 and 2 of section 3 matter;
- whether trainers use session times or device counts at all;
- whether a join-code enrolment works on a slow classroom connection.

U8G adds a two-person shared-phone walkthrough with an IMR training lead. It is the cheapest test of section 3 item 2.

## Issues found

REE-72 (release ruleset), REE-75 (admin token renewal), REE-31 and REE-37 (rights), REE-81 (professionalise, parked),
REE-110 (domain), REE-119 (archive old answers), REE-173 (product for organisations). I found no issue for the report
queue's credential, anonymous-practice transfer, stale Analyses reads, resumable erasure, deletion replay after restore,
the untrusted-text rule for agents, or the notice corrections.

## For the synthesis

1. **Credentials outlive their context.** The plain code sits in queued reports after sign-out, the code goes in GET
   URLs, and the verifier reverses at once. Fixes: drop `rp` from the queue, POST-only, keyed hash. *Established* (code).
   Holds widely. No issue.
2. **One GitHub credential is the key to all personal data and to the script.** The person-not-token admin check, no
   read audit, no `release` ruleset as of 18 November, and a fallback to `main`. Fixes: the ruleset, an allow-list, pinning to one commit
   with no fallback. *Established* for the code; who holds tokens is *open*. Holds widely. REE-72 partly.
3. **Agents read anonymous strangers' text with names, connectors and merge authority**, with no untrusted-text rule.
   Only N8V raises it. *Established* (rules plus this session's tool list); exploitability is *plausible*. Holds for the
   development model. No issue.
4. **Reopen Q423 before accounts gain rights over others.** Both reviewers agree independently. The device-token design
   fits Apps Script now. *Plausible*, a decision for Pierre. Holds for IMR and beyond. REE-31, REE-37.
5. **Make privacy claims true and erasure durable.** Correct the notice; add a private contact; refuse stale Analyses
   reads; journal deletions across restores; resumable erasure. Keep the public board pending Pierre's answer, but drop
   the admin marker now. *Established* for the gaps. Holds for IMR. No issue.
