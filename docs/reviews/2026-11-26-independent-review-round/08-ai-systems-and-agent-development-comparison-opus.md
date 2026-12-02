# Comparison 08: AI systems and agent-assisted development

| | |
| --- | --- |
| Perspective | 08, AI systems and agent-assisted development |
| Linear issue | REE-328 |
| Reports | **R5C**: <https://docs.google.com/document/d/10PRziGcNOBPpW_lLKtDletWsFJTb3iO6NC0An4I8GL4/edit> · **T6Y**: <https://docs.google.com/document/d/1mZXUo4ezwy-M7S3kv1v9ed3gYJ_5sALmLN-AwXy_Vqk/edit> (read from its local Markdown copy) |
| Commit | `7cbd5460db89b42e5d711f56ca8b098a4241440c` (checkout verified at that hash) |
| Date | 2026-11-26 |
| Not read or not checked | No Linear documents, Drive files other than R5C, `docs/reviews/`, agent transcripts or GitHub settings. I could not check GitHub rulesets, the actual tool lists of integrator sessions, CI history or quota. Linear searches were rate-limited after a few calls, so issue matches below are incomplete. |

## What I checked myself

- `.claude/settings.json`: `permissions` has only `allow` entries, no `deny`; `.claude/` holds only `settings.json`.
  The hook wrappers block when `origin/main` is missing (`onFailure: block`), but `tools/guard_bash.py:13-15` states
  that any error inside the script lets the command through.
- `tools/train.py:52-96`: I ran `body_problems()` offline on four synthetic PR bodies (script in
  `scratchpad/work/cmp08/body_probe.py`). A "Players see" change citing an agreed spec was **rejected**. One marked
  "integrator's call" was **accepted**. An invented dated quotation and an "ok" quoted for an unrelated, wider change
  were both **accepted**. `train.py` never reads a PR's changed-file list (no match for `files` or `curation`).
- `AGENTS.md:39-43` lets the integrator cite "a standing rule, an issue or remaining ROADMAP row with its decision, an
  agreed spec, his dated words, or the agreed process". `tools/agent-brief.md:13` tells a contributor to "Stop and
  report when Pierre's dated words do not settle what players see."
- `AGENTS.md:3-4` describes only the IMR deployment. `README.md:3-4` says "and for anyone learning reef
  identification". `docs/ROADMAP.md:193-194` holds "a generic product licensed to organisations" (REE-173) and
  "Training for survey organisations" (REE-174). `docs/ANSWERS.md:858` (Q381) already contains an answer that
  separates IMR from "everyone outside IMR".
- `docs/SECURITY.md` and every Markdown file: no mention of prompt injection or untrusted text read by agents (the one
  "untrusted" hit is about statistics). `docs/INTEGRATOR.md:12-13` has the integrator read Reports and Events at
  session start. `docs/spec/player-reports.md` confirms reports carry a free-text note and an optional image.
- `tools/judging_fish.py:597-613`: an unrecognised argument falls through to `cmd_import`, as both the manual's
  warning (`docs/INTEGRATOR.md:82-83`) and T6Y say.
- `docs/ANSWERS.md`: 666 entries, maximum 95 a day (2026-11-08). Its header says entries before 2026-11-19 were
  **rebuilt** from STATUS and PRs. From 2026-11-19 to 11-26 there are 280 entries over 8 days (94, 50, 39, 1, 34, 27,
  4, 31).
- `tools/checkin.md:13-20`: every open issue without one of five reasons gets an agent "as far as the machine slots
  allow"; "a held lane is no reason to idle". `docs/STATUS.md:23-24`: Pierre's wrap-up stop of 2026-11-26 was read as
  applying to that session only.

## Reading the two reports together

The two reports look at different layers of the same system and rarely contradict each other. T6Y asks **what
stops a damaging action** and **who pays for the pace**. It measures (CI history, commit classes, ledger counts, a
guard probe) and maps the hard limits against their enforcement. R5C asks **whether an agent can work out what it is
authorised to do and for whom**. It traces a contribution through the brief, the template and the merge check, probes
the PR-body checker, and proposes evaluating the instructions as behaviour. T6Y misses R5C's authority contradiction
and audience problem. R5C says nothing about deny rules, untrusted input or independent audit. Together they show
that **ReefID's checks verify form well and authority poorly, at both ends**: hard limits rely on prose, while the soft check on visible changes is too strict
for legitimate sources and too lenient for invented or misapplied ones.

### Agreement, and how much evidence stands behind it

- **Keep the merge train, the tested-tree equality, the `release` gating and the reviewed-copy guards.** Both
  defend them from the code (T6Y §"What makes it effective" 1 and 4; R5C "Evidence that survives a change of
  operator"). This is the strongest agreement.
- **Keep the domain constraints as executable checks.** R5C names the subject-neutral test and the learning-evidence
  rules. T6Y names the tested documentation and the "guards not prose" principle. These are different checks, so they
  give independent support to one design choice.
- **The PR-body checker verifies form, not substance.** Both say so (T6Y fragile §1; R5C §1). It is one piece of code,
  but each probed it from a different side, and my probe reproduces both: false acceptances and a false rejection.
- **The dispatch rule pushes work regardless of downstream capacity.** Both quote the same check-in routine and the
  same W27 episode, which is **one source**. They differ on how strongly that source supports the conclusion (see
  below).
- **Small core of instructions.** Both cite Gloaguen et al. (arXiv:2602.11988): one external source. R5C adds Lulla et
  al. (arXiv:2601.20404), which points the other way on cost. T6Y's inference that the small core is right therefore
  rests on weaker external support than its text suggests. ReefID's own reason for the core (its instruction log
  showed some agents load no `CLAUDE.md`) is local and stronger.

### Discoveries present in only one report

**Only in T6Y, verified or largely verified:**

1. **The hard limits have no mechanism** (T6Y fragile §1). Verified: no deny rules, no restricted agent types, no
   changed-file check in the train, and fail-open guard scripts. The `release` ruleset was "not set yet" on 2026-11-18
   (`docs/HANDOVER.md:78`). I could not check whether it has been set since, or what tools an integrator session holds.
   Prose rules are already broken in practice on low-stakes points (REE-276: an iNaturalist read outside its tool and
   a worktree outside its folder; REE-266: a launch effort that differed from the table), so compliance cannot be
   assumed for high-stakes ones. This is the most consequential gap in either report. R5C's advice to "retain the
   current release protections" assumes protections that partly do not exist.
2. **Untrusted text reaches the agent that merges** (T6Y fragile §2). Verified from the docs: anyone can submit a
   report with a note and an image, the integrator reads them at session start, and nothing treats this text as
   hostile. T6Y's likelihood estimate (low) is a judgement. The proposed fix (a read-only subagent summarises
   reports, one line in the agent brief, a SECURITY section) is cheap and does not depend on that estimate. No
   Linear issue matched "injection".
3. **Lore instead of fixes** (T6Y fragile §4). The `judging_fish.py` hazard is real at the pin and is a one-line fix by
   the project's own principle.
4. **No independent audit of merged claims** (T6Y fragile §5). This follows from what the code checks. It is an
   absence and has no measured cost yet.
5. **Continuity now depends on Linear** (T6Y fragile §6). The manual itself says the session "cannot resume" without
   the Linear tools (`docs/INTEGRATOR.md:14-15`). REE-230 (Done) records an actual loss of the Linear and Drive
   framework after compaction. REE-277 records gold set 2 lost because it lived only in a scratchpad. REE-314 records
   handover dossiers left in a scratchpad for about 10 hours, the third such case. The failure mode T6Y predicts has
   already happened, though more often as state outside any durable store than as a Linear outage.

**Only in R5C, verified:**

1. **Authority changes shape between decision and merge** (R5C §1). Verified three ways: AGENTS.md accepts an agreed
   spec, the train rejects one, and the brief says to stop unless Pierre's dated words settle the matter. An honest
   agent therefore has two bad options: wait (idle work, or a question that Rule 0 or the integrator should have
   filtered) or relabel a spec-backed change as "integrator's call" to pass the check. The second option weakens the
   provenance record that T6Y praises (§"Decisions keep their provenance").
2. **The always-loaded mission is narrower than the product** (R5C §3). Verified: the core says IMR only, while
   README, ROADMAP (REE-173, REE-174) and Q381 say otherwise. This matters for the open edition and other
   organisations, not for IMR today. It is still a cheap edit with a wide effect, because every agent reads it.
   REE-294 (the IMR content still in shared files) tackles the same boundary in content. It does not cover the
   instruction that every agent reads first.
3. **Evaluate the instructions as behaviour** (R5C §4). R5C proposes scripted scenarios with a blind scorer instead of
   cuts based on size. This is new compared with T6Y, which proposes size caps and one-in-one-out.
4. **The effort estimator measures elapsed time to green** (R5C §2, `tools/effort.py:2-16`). It ignores investigation,
   abandoned attempts, quota and Pierre's attention, so it cannot judge the dispatch question. Verified against the
   docstring ("first commit to the head commit's checks going green", last ~300 merged PRs only).

### Disagreements with concrete consequences

**1. How to make the "Players see" claim trustworthy.** T6Y wants the train to look up each quote in the ledger.
R5C says more quote-pattern checks would "leave that question untouched" and proposes routing by authority instead.
My probe shows both are partly right. A ledger lookup would catch the invented quotation. It would not catch a real
"ok" applied to a wider change than the one it answered, which is the scope problem R5C names and the "answers as
evidence" decision anticipates. Neither proposal fixes the false rejection of an agreed spec. **Consequence:** do
three things, not one. (a) Accept a citation that resolves to a spec section or decision record in the tree, which
aligns the checker with AGENTS.md. (b) Add the cheap ledger existence check for quotes. (c) Leave scope to the
integrator and measure it with the random audit T6Y proposes. Point (a) changes the merge contract's evidence rule,
so by R5C's own note it needs Pierre's agreement.

**2. Is the owner, or the queue, the bottleneck?** T6Y asserts that Pierre is the bottleneck and the workflow
"optimises for busy agents". R5C says the W27 episode "does not establish that the current queue is congested". They
measure different things. R5C looks at integrator and reviewer capacity. T6Y looks at Pierre's decisions (ledger
volume, 83 bare approvals, process debugging in his answers). On T6Y's ground, the evidence is real but weaker than
its headline suggests: the 95-a-day peak falls in the rebuilt part of the ledger, so it is not a live count. The live
period still averages about 35 recorded answers a day. **Consequence:** both propose a comparative trial (R5C: idle
slots when downstream attention is full; T6Y: two weeks of one product lane plus bulk workers). They should be one
experiment with T6Y's outcome measures (Pierre's minutes, questions per day, fix-forward merges) and R5C's (time from
authorisation to accepted result, rework, abandoned work counted as a possible success). What would decide it: live
counts of questions put to Pierre per day and of fix-forward merges, which neither report measured.

**3. What to do with the size of the instructions.** T6Y would make size marks hard limits and start a fresh
integrator each day. R5C says "size alone gives no reason to delete a rule" and would test behaviour first. The
external evidence is mixed (Gloaguen vs Lulla), so R5C's caution is better supported for the rule corpus. T6Y's
"fix the tool, delete the lesson" does not depend on that debate and can go first. The daily fresh session is
supported by ReefID's own history (REE-230) more than by the cited context-rot studies.

**4. How much of Pierre to spend on release safety.** T6Y proposes an approval tap for trains that change
`Code.gs`. This conflicts with the standing "never ask him to click" (`docs/INTEGRATOR.md:195`, quoted by T6Y).
R5C insists Pierre should not review routine code. This is not a direct contradiction, because T6Y limits the tap to
the few changes that can damage records. It is still a change to a standing rule and costly to get wrong either way,
so it is Pierre's decision. The cheaper first step needs no tap: deny rules, a subagent merge block and a
changed-file check in the train.

## What this should change for ReefID

In order of value for effort:

1. **Mechanise the "never" rules** (T6Y, verified). Add deny entries for sheet-write and outbound-message tools,
   force-push and direct pushes to `main` or `release`. Block merges by subagents. Make the train refuse
   `curation.json` and other owner-only files. Make these hooks fail closed. This holds for any deployment.
2. **Fix the authority routing and the checker together** (R5C, verified, with points a–c above). One decision
   section, referenced by the brief and the template, with three routes: reversible choices go to the integrator,
   reserved choices to Pierre, settled ones to their source.
3. **Treat player, web and iNaturalist text as data** (T6Y). Add a summarising subagent, one line in the brief and a
   section in SECURITY.
4. **Rewrite the first sentence of the core** to state the identification-training purpose, then IMR as the first
   deployment (R5C). This is wording, so it is the integrator's call under AGENTS.md. It is needed before REE-173 or
   REE-174 work rather than for IMR now.
5. **Run one dispatch experiment and one instruction evaluation** with the combined measures above, instead of
   rewriting either the dispatch rule or the handbook on judgement.
6. **Fix `judging_fish.py`'s fallback** and audit the other "what bites" lines the same way.

## What remains open, and what needs real people

- Whether any agent has ever called a sheet-write or merge tool against the rules. Session logs would show it. If
  none has, item 1 is insurance; if one has, it is urgent.
- Whether a ledger quotation has ever been misapplied in scope. A random audit of about ten merged PRs (T6Y §6) would
  give the first rate.
- **Pierre**: minutes per day spent on agent management, and whether his short "ok" approvals hold when the same
  decisions are shown to him again weeks later (T6Y). Ask under Rule 0 and the batching rules.
- **Trainees**: whether frequent visible changes disturb their learning (T6Y). R5C's warning that CI success is not
  transferable identification applies to every "Players see" claim. Neither has been checked with IMR's Research
  Assistants.
- **Another organisation or an open learner**: R5C's two fictional acceptance examples are a design test, not
  evidence about real users. Nothing is established for them.

## For the synthesis

1. **Hard limits are prose, not mechanism**: no deny rules, train blind to changed files, fail-open guards, `release`
   ruleset unconfirmed. *Established* at the pin (T6Y, re-checked). Applies widely. No direct issue found;
   REE-276 and REE-297 hold prose rules already broken in practice.
2. **The visible-change checker rejects an agreed spec that AGENTS.md accepts, and accepts invented or out-of-scope
   quotes**. Fix the routing and the checker together, and keep scope as an audited integrator judgement.
   *Established* by an offline probe (R5C + T6Y, reproduced). Applies widely. Changing the evidence rule needs
   Pierre.
3. **Untrusted player text reaches the merging agent with no stated defence.** *Established* as an absence;
   exploitation risk is *plausible*, not measured. Applies widely. No issue matched "injection".
4. **Push dispatch versus owner and integrator capacity**: run one combined experiment. *Plausible*: about 35
   ledger answers a day live, but congestion is unmeasured. IMR now. Related: REE-244, REE-121, REE-292, REE-297.
5. **The core's mission sentence is IMR-only.** *Established* as a wording gap. It matters for REE-173 and REE-174
   more than for IMR today (content side: REE-294).
