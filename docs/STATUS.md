# Status

Mode: auto (Pierre, 2026-12-01 13:48 Manila: «on repasse en mode auto»; [INTEGRATOR "Work modes"][modes]): decided
Linear issues launched toward about 4 agents at work, the check-in and sweep every 90 minutes
([tools/checkin.md](../tools/checkin.md)). His priorities stay 1 working methods, 2 foundations, 3 features.

The next session's summary, rewritten at each stop by the integrator only; subagents report their updates to it.
Linear holds the truth (work, state, questions, who waits on what): [Project Home][home]. This file only summarises and
may be incomplete. `python3 tools/brief.py --short` gives live GitHub and sheet version signals; check-ins follow
[tools/checkin.md](../tools/checkin.md). [ANSWERS.md](ANSWERS.md) holds Pierre's answers; git and PRs hold what shipped.

Last checked: reports and events: 2026-12-02 ~05:40 Manila (cohort day 1, REE-191; one crash, fixed by #1695). PRs,
checks and Linear re-read at 2026-12-02 ~22:10 Manila (check-in, sweep and board check).

Night report: last sent 2026-12-02 (~16:30 Manila, the evening summary)

## Now

Snapshot of 2026-12-02 ~22:10 Manila.

- **A new RA cohort plays corals since 2026-12-01** (fish early next week). The engine work Pierre decided at 07:28
  for it has merged: REE-373 within reach (#1701), REE-376 the hold reads the full prediction (#1706), REE-378's two
  cut parts (#1704 real-log replay, #1717 mimicry reach). REE-377 step 1, the two selectors in shadow on the device
  with nothing logged, is #1720, green and in the queue.
- **Also merged today:** #1703 (REE-41 Cards log, sheet v250), #1705 (REE-272 fish wave 2: 308 judged, 250 sure
  adds), #1707 (sea slug species achievements, two rungs), #1710 (REE-284 audits re-measured), #1711 and #1712 (W27
  counted per part: each `core/*.js` part is its own lane; `core.js` and Code.gs's copy are regenerated, never a
  lane), #1714 (REE-256 step 6a, sea slugs on the id scheme), #1715 and #1719 (smoke fixes after train failures,
  each with its cause), #1716 (REE-284 seam 1, `scoreInputs`), #1718 (REE-27 step 1, the species' hidden checklist).
  The sheet script is v255 on main and live.
- **Agents at work (22:10):** REE-256 step 6b; REE-41 the Learning view; REE-272 judging the 183 new fish candidates
  (Pierre's P7 OK of 12:30); REE-356 a readable Publish summary, as a `needs-pierre` proposal; REE-191 the broader
  beginner-to-expert study (Fable; Astra's prompt goes to Pierre). REE-380 (restructuring the JS and GS files):
  Fable's study is #1713, held unmerged until Astra's phase 1 is saved, then compared blind.
- **Board:** the 22:00 board check (REE-302) closed 34 issues whose evidence had merged and set the rest to their
  real state; REE-52 was reopened because its three phase questions for Pierre are still open.
- **Lessons of today, for the next integrator:** never take `git checkout --theirs core.js` on a conflict (it wipes
  the part edits): resolve with `--ours` and `tools/sync_core.py --fix`. A part cut under W27 restarts from a short
  design note, never as a case-by-case fix (REE-379). A design or architecture choice goes to Fable plus Astra, not
  to an Opus plan. Pierre's passing comments stay in their context (REE-375); his questions are not decisions
  (REE-353).

## Next

The start order as of 2026-12-02 ~22:10 Manila. One line per step: the issues, then the reason after the dash.

1. REE-377: #1720 through the queue — Pierre's «3 ok», «5 ok», 07:28; step 2 (other routes, the sheet record) next.
2. REE-27 step 2, then REE-300 — both on `model.js`, free once #1720 merges; REE-27 is blocked by REE-377 until then.
3. REE-256: step 6b, then 6c, 7-12 — in the plan's order, each once the one before has merged.
4. REE-380 — compare Fable (#1713) and Astra blind once Astra's phase 1 is saved; then Pierre decides.
5. REE-284 — four open points for Pierre (rights credential, offline guarantee, CI lockfile, pack format).
6. REE-272 — the next fish judging batches as the refill brings them, under the same P7 OK.
7. REE-100, REE-234 — Todo: the review reports' repo copies (W8); D3's wording for comment-only Code.gs changes.

## Questions for Pierre

Linear's [Decisions for Pierre](https://linear.app/reef-id/view/cc08634e-681a-4f23-bad9-44505f52118d) view holds them,
not this file. For the morning summary: REE-284's four open points; REE-52's three phase points (a *Petroscirtes*
egg guard, yellow *Ostracion* without `j`, *Monotaxis* that may be snappers); REE-356's Publish summary layout;
REE-115 (a date, or close it); REE-229's P2a day-7 report (due 2026-12-03); the REE-191 Astra prompt. The integrator
still owes its REE-26 recommendation.

Last question number: Q458

## Pierre's hands

Apply and Publish the admin's Photo checks (REE-194). Load the new fish suggestions in the admin (REE-272, REE-52).
The 2 unused R2 files in the Cloudflare dashboard, if he wants them gone (REE-6). Astra's phase 1 for REE-380. From
the view: REE-275, REE-282, REE-72, REE-74.

## Parked after hours

The questions above, in Linear.

## Last stop

2026-12-02 ~22:10 Manila, mid-session refresh by the integrator (mode auto).

[home]: https://linear.app/reef-id/document/project-home-reef-id-d5a0fef1ecbc
[modes]: INTEGRATOR.md#work-modes-auto-and-pilote
