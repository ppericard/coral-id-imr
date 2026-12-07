# One integrator per module, or one for everything? (REE-408, Claude-side study, 2026-12-08)

**Status: a study, docs only (REE-408). It decides nothing: Pierre decides.** It changes no rule, no tool and no
process. Astra runs the same question in parallel, blind to this study; the integrator compares the two.

- **Question (Pierre, 2026-12-08 06:59 Manila, REE-408):** «Si on déploie … ce modèle modulaire avec des blocs … est-ce
  que ça pourrait être pertinent d'avoir, au lieu d'avoir un seul intégrateur qui … gère toutes les parties en même
  temps … un intégrateur par partie? … ce qui permettrait d'avoir un contexte un peu plus focalisé, et finalement
  d'éviter de s'éparpiller à chaque fois qu'on change de sujet … là, on est en train de travailler sur le moteur et que
  sur le moteur. Et je pense que c'est une bonne chose … Ce qui ne veut pas dire que les règles ne pourraient pas être
  partagées … il faudrait se renseigner, pour regarder ce que font les autres, les recommandations.»
- **Scope kept:** the blocks he names (engine, interface, content base) talking through interfaces and APIs; one
  integrator per block against one for all; shared rules; what others do. This study does not reopen the architecture
  (REE-284, REE-380) or the engine rewrite (REE-395).
- **Base:** `origin/main` at `6dfbc275` (#1831), Linear read on 2026-12-08 from about 07:00 Manila.
- **Labels (rule W11).** **[measured]**: counted by a method given in the appendix. **[read]**: read in the named
  source during this study, with how far. **[recalled]**: a source I know but did not reopen today. **[hypothesis]**:
  my reasoning, to test. « » marks Pierre's words only.

## Summary (two minutes)

**What would change.** Today one integrator talks to Pierre, holds every module's state, launches every agent and runs
the one merge queue. Pierre asks whether one integrator per block would keep each conversation focused, as the engine
phase has been since 2026-12-04.

**What the evidence says.**

1. **The focus he likes is real, and it comes from the work, not from the number of integrators.** Since 2026-12-04,
   11 of the 17 PRs merged were engine work (REE-395, REE-374, REE-248, REE-265) [measured]. One integrator already
   works "on the engine and only on the engine" because the priority says so.
2. **The modules are not separate yet.** Of the 178 PRs since 2026-11-23 that touched product code, 98 (55%) touched
   two or more of engine, interface, content, sheet and admin; engine with interface is the commonest pair
   [measured, rough classification]. REE-380 found 283 top-level units naming a global that `inSubject` swaps: two
   changes in different files can still change each other's behaviour [read]. Per-module integrators today would spend
   much of their time negotiating cross-module PRs.
3. **The integrator's recorded failures are mostly not about breadth.** Of the ten process issues read, eight are of a kind
   a split does not remove: discipline with rules and Pierre's words (W27 kept in mind partially, a question read as a
   decision, an invented distinction, a board left stale, state kept outside Linear) or shared resources (the queue and
   the quota after a container change, REE-312). A split would not remove them; with several
   integrators each one could happen in each session. Two (compaction, REE-315; idle nights, REE-244) could ease with
   a smaller context [hypothesis].
4. **Three resources are single and stay single:** the merge queue and `main` (one train at a time, one sheet VERSION),
   the account's usage quota (2026-12-04 21:25: every agent stopped on the 5-hour limit), and Pierre's attention.
   Several integrators share all three.
5. **Outside practice agrees on the shape.** Multi-agent LLM systems gain on parallel, separable work and lose on
   coupled, sequential work (Google, 2026: +80.9% and −39% to −70%); they cost far more tokens (Anthropic); Claude
   Code's own guide says "for sequential tasks, same-file edits, or work with many dependencies, a single session …
   [is] more effective". Human teams split by module only where interfaces are stable (Conway; Team Topologies), and
   the largest module-owned project, the Linux kernel, still has "exactly one person who can merge" into mainline.

**Options.** (A) one integrator for everything, as before; (B) one integrator per module, peers; (C) one integrator per
module under a lead who alone talks to Pierre and runs the queue; (D) one integrator with explicit focus phases, as now
on the engine, with a fresh context at each phase change.

**Recommendation (integrator-side reading, Pierre decides):** **D now, prepared so that C can be trialled later**, with
one module integrator beside the lead, once a module has a written contract and its own tests (after REE-380's player
lanes and the engine rewrite's switch-on). B is not recommended: it multiplies the voices Pierre hears and has no one to
arbitrate the queue and cross-module work. A is what D replaces: Pierre's own words prefer focus.

## 1. The situation today

### 1.1 What the integrator does

The integrator's manual (`docs/INTEGRATOR.md`, 722 lines) gives it these jobs [read, whole file]:

- **Pierre's single interlocutor:** questions, the morning and evening summaries, Rule 0, the work mode (auto or
  pilote), answers recorded in Linear and `docs/ANSWERS.md`.
- **Dispatcher:** chooses and launches agents from Linear, with the model table; resumes them on findings (the hand-back
  at PR open, Q459).
- **Checker and merger:** PR state, Codex, security reviews, the merge train (one at a time, W26/W27), the sheet VERSION
  at merge (D3), the queue in `tools/queue/` (waves in arrival order, `queued` labels, `resume.sh`).
- **Book-keeper:** Linear states, the handover issue (REE-312), `docs/STATUS.md`.
- **Study comparer:** Fable and Astra blind to each other, the authors hidden from it.

Its manual already says to keep its context for integrating, and to delegate any task that would pour raw material
into it ("Working with Pierre"). So its context holds rules, Linear, PR states and Pierre's words, more than code.

### 1.2 The modules that exist

| Block | What exists today [read, measured on `6dfbc275`] | Its own lane under W27? |
| --- | --- | --- |
| Engine | `core/` in 23 parts joined into `core.js`; `model.js` (3,623 lines); the rewrite's state in the core, switched off (#1831) | Each core part is a lane; `model.js` is one lane |
| Interface | `app.js` (4,860), `quiz.js` (4,113), the page scripts and CSS | One lane per file; a part becomes a lane only once it takes its subject explicitly and a test with several subjects covers it (Q1 (b), 2026-12-03) |
| Content | `data/`, the game JSON files, judging, curation by Pierre's admin, the photo pipelines | Not sensitive files; the generated JSON are rebuilt, never hand-merged |
| Sheet (server) | `tools/sync/src/` in 22 parts joined into `Code.gs` | Each part a lane since #1762 |
| Admin | `admin.js` (13,926) and 19 `admin-*.js` | Not listed as sensitive |

So the blocks Pierre names exist as **folders and lanes**, not yet as **modules with contracts**: REE-284 asks for
"cohesive modules with explicit responsibilities and contracts", and REE-380's study measured that the ambient state
(`SUBJ`, `P`, `Q`, the tree, swapped by `inSubject`) still couples them [read: REE-284 and REE-380 descriptions and
comments; `docs/reviews/2026-12-02-restructure-study-fable.md` summary]. The 2026-11-26 review round (perspective 02)
says the same from outside: both reviewers keep the one shared scorer and name "state held implicitly in a single
global scope" as the weakness [read: `02-software-architecture-comparison-opus.md` §1-2].

Linear's nine projects are outcomes, not modules: P-REE-2 is the engine, but content is split by subject (P-REE-3 fish,
P-REE-4 sea slugs, P-REE-5 corals), and P-REE-8 and P-REE-9 hold the platform and the working method [read].

### 1.3 How much work crosses the blocks

[measured; method in the appendix] PR commits on `main` from 2026-11-23 to 2026-12-08, placed by the files they touch
(tests and generated files ignored):

| | Count |
| --- | --- |
| PR commits (pipeline commits left out) | 296 |
| Touching no product area (process, docs, tools only) | 118 |
| Touching one product area | 80 |
| Touching two or more | 98 (55% of the 178 that touch product code) |
| Commonest pairs | engine + interface (21), engine + interface + sheet (17), content + interface (12) |

Caveat: the classification is by path and rough (a spec file counts for the interface; `quiz.js` holds both game logic
and presentation, so an engine change often lands there). It shows the order of size, not exact figures.

Since 2026-12-04, the engine phase: 17 PRs, 11 of them engine work; the others were rights (REE-31), species notes
(REE-397), the Reports pass and iNaturalist v2 (REE-122).

### 1.4 What went wrong with one integrator

From the process issues named in the brief [read: each description; comments of REE-312 and REE-380]:

| Issue | What happened | Would a per-module split help? [hypothesis] |
| --- | --- | --- |
| REE-244 | Nights driven by the integrator's own short list, not the rule | Partly: a module integrator has a shorter list, but each needs its own check-in; the cause (the rule not in what wakes it) is the same |
| REE-302 | 36 issues In Progress with few agents | No: more writers to Linear, more drift, unless each owns its project |
| REE-312 | Handovers; 12 green PRs unmerged after a container change; agents stopped on the 5-hour limit | No: the queue and the quota are shared |
| REE-314 | Dossiers only in the scratchpad | No |
| REE-315 | After compaction, answered from the summary | Yes, possibly: a narrower context compacts less often |
| REE-353 | A question read as a decision | No: the same reading in each session |
| REE-360 | An invented distinction offered as a remedy | No |
| REE-379 | Cut parts relaunched as case-by-case fixes | No: W27 discipline |
| REE-389 | Hand-written state files beside Linear | No: more integrators, more such files unless forbidden |
| REE-399 | W27 applied as "delete the part" | No: W27 discipline |

The 2026-11-26 review round (perspective 08, Fable) reads the volume as the root: "The owner is the bottleneck, and the
workflow optimises for busy agents", and "past some size, adding a rule lowers the chance that any given" rule is
followed (perspective 02, Fable, §4.10) [read: those sections]. Both point at Pierre's attention and the rules' size,
which a split does not shrink.

## 2. What others do and recommend

### 2.1 Multi-agent LLM systems

- **Anthropic, "How we built our multi-agent research system" (2025)** [read: the passages on cost, fit and the
  orchestrator-worker pattern]. An orchestrator-worker design: "a lead agent coordinates the process while delegating
  to specialized subagents that operate in parallel", each with "their own context windows" and "separation of
  concerns". Cost: "multi-agent systems use about 15× more tokens than chats". Fit: "domains that require all agents to
  share the same context … are not a good fit for multi-agent systems today", and "most coding tasks involve fewer
  truly parallelizable tasks than research".
  <https://www.anthropic.com/engineering/multi-agent-research-system>
- **Anthropic, "Effective context engineering for AI agents" (2025)** [read: context rot, sub-agents, compaction]. As
  tokens grow, "the model's ability to accurately recall information from that context decreases"; context is "a
  finite resource with diminishing marginal returns". Sub-agents with "clean context windows" return "a condensed,
  distilled summary … (often 1,000-2,000 tokens)". This is Pierre's focus argument, in Anthropic's terms.
  <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- **Claude Code, "Orchestrate teams of Claude Code sessions"** [read: whole page]. One lead, teammates in their own
  context, a shared task list. "For sequential tasks, same-file edits, or work with many dependencies, a single session
  or subagents are more effective"; "Agent teams use significantly more tokens"; "Two teammates editing the same file
  leads to overwrites. Break the work so each teammate owns a different set of files." Limits that matter here: the
  feature is experimental; "No nested teams: teammates cannot spawn their own teammates"; an in-process teammate's
  subagents run in the foreground; teammates are not restored after a session resume. So a module integrator that
  launches its own background agents and queue waits cannot be a teammate: it must be a separate session.
  <https://code.claude.com/docs/en/agent-teams>
- **Kim et al., "Towards a Science of Scaling Agent Systems" (Google Research, 2025-12; blog 2026-01-28)** [read: the
  blog; the paper's abstract through a search summary]. 180 configurations. Centralised coordination "improved
  performance by 80.9% over a single agent" on a parallelisable task; on strict sequential planning "every multi-agent
  variant we tested degraded performance by 39-70%". Independent agents "amplified errors by 17.2x", centralised ones
  "4.4x". <https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/>,
  <https://arxiv.org/abs/2512.08296>
- **Cemri et al., "Why Do Multi-Agent LLM Systems Fail?" (NeurIPS 2025)** [read: abstract through a search summary]. 14
  failure modes in three groups: system design, **inter-agent misalignment**, task verification.
  <https://arxiv.org/abs/2503.13657>
- **Yan (Cognition), "Don't Build Multi-Agents" (2025-06-12)** [read: the two principles and the example]. "Share
  context, and share full agent traces"; "Actions carry implicit decisions, and conflicting decisions carry bad
  results". Two agents building halves of one game without shared context produced parts that do not fit.
  <https://cognition.com/blog/dont-build-multi-agents>
- **Role-specialised teams (MetaGPT, ChatDev, 2023)** [recalled]: fixed roles (product manager, architect, engineer)
  passing structured documents. They split by **role in one pipeline**, not by module; the hand-offs are written
  artefacts, as this project's PRs and Linear issues already are.

**What this gives for ReefID [hypothesis]:** separate contexts pay where the work is separable and each result can be
summarised for a coordinator; they cost where decisions are shared. Integration (merge order, cross-module changes,
Pierre's decisions) is the shared, sequential part; module work (a study, a PR inside a lane) is the separable part,
and it is already delegated to subagents today.

### 2.2 Human teams

- **Conway's law and the inverse manoeuvre** (Fowler, 2022) [read: whole page]. A system's design is "a copy of the
  organization's communication structure"; the inverse Conway manoeuvre is to "change the communication patterns of the
  designers to encourage the desired software architecture". Pierre's idea is that manoeuvre: one integrator per block
  would push the code toward blocks. The page also warns that teams that cannot talk easily need "a well-defined and
  limited interaction". <https://martinfowler.com/bliki/ConwaysLaw.html>
- **Team Topologies (Skelton and Pais; Fowler's summary, 2023)** [read: the summary]. Stream-aligned teams own "a
  single business capability"; platform, enabling and complicated-subsystem teams exist to "reduce the cognitive load of
  the stream-aligned teams"; three interaction modes (collaboration, X-as-a-Service, facilitating).
  <https://martinfowler.com/bliki/TeamTopologies.html> [hypothesis] Mapped here: the engine is a complicated subsystem;
  the merge queue, CI and rules are a platform; a stream-aligned "team" would follow a subject or a player journey
  (fish, corals), which cuts across engine, interface and content.
- **Code ownership** (Bird et al., "Don't Touch My Code!", ESEC/FSE 2011; Test of Time 2021) [read: abstract and
  summaries]: stronger ownership went with fewer failures in Windows; a replication on open source (Foucault et al.)
  found the link weaker. <https://www.microsoft.com/en-us/research/?p=161465>
- **Coordination needs** (Cataldo, Herbsleb et al., 2006-2008) [read: abstracts]: when coordination matched the
  dependencies, changes were resolved faster and failed less; a 2021 longitudinal study found the effect smaller than
  first reported. <https://arxiv.org/pdf/2105.08198>
- **The Linux kernel** (kernel.org, "How the development process works") [read: the maintainer section]. Subsystem
  maintainers are "the gatekeepers … for the portion of the kernel they manage" and keep their own trees; yet "There is
  exactly one person who can merge patches into the mainline kernel repository"; linux-next integrates the trees
  before the merge window. <https://www.kernel.org/doc/html/latest/process/2.Process.html>
- **Brooks's law** (The Mythical Man-Month, 1975) [recalled]: communication paths grow as n(n−1)/2; adding people to
  coupled work slows it.
- **Contracts between modules** (consumer-driven contract tests, e.g. Pact) [recalled]: each consumer states what it
  needs from a provider as a test the provider runs; it is what lets two owners change their sides without meeting.
  REE-284 asks for the same ("independently executable unit/contract tests").

**What this gives for ReefID [hypothesis]:** ownership by module works when the module has a stable contract and
tests that guard it, and when a single integration point stays (one merger, one `main`). Splitting before the
contracts exist moves the coupling from the code into conversations between owners.

## 3. Gains and costs here

Each item: what one integrator per module would gain, and what it would cost.

**Context focus.**
- Gain: each integrator holds one module's issues, PRs and Pierre's words on that module; fewer topic switches; fewer
  compactions, so fewer REE-315-type losses [hypothesis]. Anthropic's context-rot finding supports it [read].
- Cost: the integrator's context is mostly rules and process, which every module integrator needs in full: AGENTS.md,
  the merge mechanics, Linear, Rule 0, W27. Focus on the module saves the module's issues, not the rules. And 55% of
  product PRs cross modules today [measured]: each of those needs a second integrator's context, or a coordinator's.

**Parallel progress.**
- Gain: two modules can advance with their own launches and reviews, instead of the integrator's one queue of
  attention.
- Cost: the bottleneck is not the integrator's launches. It is the merge queue (one train at a time), the machine slots
  (W24: two test-running agents on the 4-core machine), the quota, and Pierre's answers. Parallel integrators fill the
  same queue faster; it does not drain faster. W27's lanes already let agents work in parallel inside one integrator.

**The usage quota.**
- Cost: one account, one quota. Every integrator keeps a large context that is re-sent at each turn; two integrators
  roughly double that base cost before any agent runs [hypothesis]. Anthropic measures multi-agent systems at "about
  15×" the tokens of a chat, and Claude Code says teams use "significantly more tokens" [read]. The project's own record:
  "about 125 PRs in two days, about 60% of an Ultra quota" (INTEGRATOR "Quota") and the 2026-12-04 stop on the 5-hour
  limit (REE-312). A later burst of eleven agents resumed at once (2026-12-05) is in the integrator's notes, not yet in
  Linear.
- Gain: a focused integrator has a smaller context, so each of its turns costs less. Whether two small contexts cost
  less than one large one is unmeasured [hypothesis]; it depends on how much of the context is shared rules.

**Cross-module changes.**
- Cost: the commonest change shape today. The engine rewrite itself (#1825, #1828, #1831) touches the core, `Code.gs`
  through the joined core, studies and tests; switching its state on will touch the interface. Each such PR needs one
  owner who answers its Codex findings and decides its merge order; with several integrators it needs an arbitration
  rule. Cognition's warning applies: "conflicting decisions carry bad results" [read].
- Gain: none until contracts exist; after, a change inside a module stays inside it.

**Duplicated rules.**
- The rules are already organised by topic, close to the modules: content (C), photos, learning (L), UI, admin (A),
  subjects (S), sheet (D), ship (W) ("Read on demand" in AGENTS.md). Shared rules need no copy: every session loads
  AGENTS.md through CLAUDE.md. What would need a split is `docs/INTEGRATOR.md`, which mixes shared mechanics (merge
  train, Linear, Pierre) with what one session does (summaries, mode). A copy per module would drift: REE-389 already
  records hand-written state drifting beside Linear [read].
- Risk: a rule decided with one integrator must reach the others at once. With one rules core on `main` that holds,
  provided every integrator starts from a fresh `origin/main` (the session hook already does).

**Pierre's attention.**
- Cost: with peers (option B), two to four integrators each send a morning and an evening summary and each asks its
  three most blocking questions; Rule 0 must hold across all of them. The 2026-11-26 review already names Pierre as the
  bottleneck (ledger days of 80 to 95 entries) [read]. A coordinator (option C) keeps one voice; then Pierre talks to
  one integrator again, and the focus gain is the lead's, not his.
- Gain: in option C he may still open a module integrator's session to dig into its subject, as Claude Code lets a user
  "talk to any teammate directly" [read]. Then he chooses the focus, not the structure.

## 4. A coordination model, if several integrators run

What any multi-integrator option needs [hypothesis, built from §2 and the project's tools]:

- **Shared, one copy:** AGENTS.md and `docs/rules/`; `docs/ANSWERS.md` and `docs/decisions/` (append-only, already
  merged with `merge=union`); Linear; the Drive folder; the model table.
- **One merge-queue owner.** `tools/queue/` assumes one main checkout, one `$QUEUE_DIR`, one `flock` and one train at a
  time; `queued.py` counts only labels put on by the queue's account. Two queues on two machines would race on `main`
  (`train.py` stops on "main moved": safe, but each stop costs a round). So one session runs the queue; the others
  label their PRs ready and hand them over. The sheet VERSION (D3) stays with that owner.
- **Lanes by module.** W27's lanes become each integrator's territory: an integrator launches agents only on its lanes;
  a PR on another's lane is a request to that integrator. Shared files (`core/exports.js`, `head.gs`, `quiz.js` while
  it is one lane) need a named owner or stay with the lead.
- **Linear.** One label group "Module" (engine, interface, content, sheet, admin, platform), each issue in one module;
  each integrator moves only its issues; the views filter by module; Decisions for Pierre stays one view. A
  cross-module issue belongs to the lead.
- **Who arbitrates cross-module work:** the lead, never by negotiation between peers: it orders the PRs, names the
  owner of each cross-module PR, and asks Pierre when the choice is his. This is the Linux pattern: maintainers own
  trees, one person merges.
- **Talking to Pierre:** only the lead, in mode auto and pilote alike; module integrators put their questions on Linear
  issues (Decision for Pierre) and the lead batches them into the summaries. Rule 0 is then held in one place.
- **How sessions talk:** Claude Code agent teams do not fit (no nested teams, no background agents for in-process
  teammates, experimental) [read]. Separate cloud sessions with cross-session messages do; a message from another
  session is data, not Pierre's instruction, so a module integrator cannot take approvals from the lead [read: the
  Claude Code page above, "Messages between agents"].
- **Quota rule:** a quota budget per integrator, and launches staggered (W25); the lead may pause a module integrator.

## 5. Preconditions: modules now and after REE-284 and REE-380

| Precondition | Today | After |
| --- | --- | --- |
| Modules with explicit context instead of ambient globals | No: 283 units name a swapped global (REE-380) | REE-380 steps 3-4 (exports per part, explicit context) |
| A contract and tests per boundary | One: the logged answer (#1632); a subject-swap test (#1745) | REE-284 B: domain contract and fixtures |
| Lanes per part in the player files | No: `model.js`, `quiz.js`, `app.js`, `sync.js` one lane each | Q1 (b): once a part takes its subject explicitly and a multi-subject test covers it |
| The engine as one module | In progress: the rewrite's state in the core, switched off (#1831) | REE-395's switch-on, which crosses into the interface |
| Linear by module | No: projects are outcomes | A "Module" label (no cost to add) |
| The integrator's manual split shared vs. per session | No | A docs PR |

**So the split cannot pay before REE-380's player lanes and a contract per boundary exist** [hypothesis, from §1.3 and
§2]. It does not need to wait for them to be prepared: the Linear label, the manual's split and a "phase" line in the
handover issue cost little and serve option D at once.

## 6. Options

### A. One integrator for everything (as before the engine phase)
- For: one context for cross-module work; one voice for Pierre; one queue; no new process.
- Against: the topic switching Pierre names; the largest context, so more compactions (REE-315).
- Risk: what he described: «s'éparpiller à chaque fois qu'on change de sujet».

### B. One integrator per module, peers
- For: maximum focus per conversation; parallel launches.
- Against: several voices to Pierre; cross-module work (55% of product PRs) without an arbiter; two queues or a queue
  owned by no one; the quota shared with no one to stop a burst; every process failure in §1.4 possible in each session.
- Risk: what the outside sources name: "inter-agent misalignment" (Cemri), "conflicting decisions" (Cognition), error
  amplification without a centre (17.2× against 4.4×, Google).

### C. One integrator per module under a lead
- For: focus for module work; one voice and one queue; the lead arbitrates; the Linux shape.
- Against: the lead holds the cross-module context again, so most of today's integrator; more tokens; module
  integrators idle while their module waits on Pierre or on another module; more handovers (each session can lose its
  container, REE-312).
- Risk: the lead becomes today's integrator with extra messages to read. Worth it only where a module's work is long
  and separable.

### D. One integrator with explicit focus phases (now: the engine)
- For: the focus Pierre likes, already observed (11 of 17 PRs since 2026-12-04); one voice; one queue; no new
  coordination. A phase change can start from a fresh session with a short module brief, which gives the clean context
  of option C without running two at once.
- Against: modules not in focus advance only through maintenance (incidents, open PRs, Codex answers, as the work modes
  already allow); a second urgent stream (a new cohort's fish content, say) must wait or break the phase.
- Risk: a phase that never ends starves the others; the handover issue should name the phase and its end condition.

## 7. Recommendation (to be challenged; Pierre decides)

**D now; prepare for a trial of C with two integrators once one module has a contract.** Reasons:

1. **The gain Pierre names is real, and D already gives it** without adding a second voice, a second queue or a second
   quota consumer.
2. **The modules are not separate yet.** With most product PRs crossing blocks, per-module integrators today would
   coordinate more than they build; the outside evidence (Google's sequential-task losses, Claude Code's own guidance,
   Conway's "well-defined and limited interaction") says to split after the boundaries, not before.
3. **The single resources stay single:** the queue, `main`, the quota and Pierre's attention. Any split needs a lead for
   them; the lead is the integrator of option D.
4. **The recorded failures are about discipline, not breadth** (§1.4); several sessions would each be able to repeat
   them.

**What D would take, if Pierre agrees (each a small, reversible change; not started):**

- The handover issue names the current phase, its module, and the condition that ends it.
- A phase change starts a fresh integrator session with that module's brief (its issues, its rules, its open PRs), the
  previous one handing over on Linear.
- A "Module" label in Linear, so views and summaries can be read by module.
- `docs/INTEGRATOR.md` split into shared mechanics and the session's own jobs, so a second integrator could later load
  the first without the second.

**When to try C** [hypothesis, a trial with figures, not a rule]: when a second long stream must run beside the phase,
and its module has its own lanes and a contract test. One module integrator beside the lead, for two weeks, judged on:
the PRs merged per module, the quota spent, the questions Pierre received, and the cross-module PRs and who settled
them.

## Appendix: method

- **Commit classification [measured]:** `git log --since 2026-11-23 --no-merges --name-only origin/main` at
  `6dfbc275`; each changed file placed by its path, first match: ignored (`core.js`, `tools/sync/Code.gs`,
  `tools/sync/HISTORY.md`, `tools/sync/src/head.gs`, `tools/sync/changes/`, `tests/`, `docs/reviews/`); process
  (AGENTS, CLAUDE, `docs/rules/`, INTEGRATOR, STATUS, ANSWERS, decisions, `tools/queue/`, the integrator's tools,
  `.claude/`, `.github/`); engine (`core/`, `model.js`, `tools/studies/ree395`, learnsim, ratedworld, the model and
  reserve specs, LEARNING, `lit-*` references, `replay.gs`); sheet (`tools/sync/`, `sync.js`, `progress.js`, the sync
  spec); admin (`admin*`, `analysis.js`, `autosort.js`, the admin spec); content (`data/`, `judging/`, `img/`,
  `instances/`, root JSON files, the judging and build tools, the data and subjects specs); interface (other root
  `.js`, `.css`, `.html`, `proto/`, other specs); anything else "other". Commits titled "Candidate photos" or "Photo
  curation" (the photo pipeline and Pierre's Publish) left out. The script stayed in the session scratchpad; this
  paragraph is its full rule set.
- **Engine phase count:** the 17 PR merges since 2026-12-04 read by title; engine work = REE-395, REE-374, REE-248,
  REE-265.
- **Not read:** the Astra study of REE-408 (blind); Linear comments of the process issues beyond their descriptions,
  except REE-312's last four and REE-380's; the Drive comparisons of REE-284 and REE-380 (their Linear summaries only).
