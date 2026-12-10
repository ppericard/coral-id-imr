# Test rules that let the suite shrink: findings triaged before a test, a removed path takes its tests, test smells

Date: 2026-12-10. PR: #1888. Rules or docs touched: W12, W23; AGENTS.md "Review guidelines";
.github/pull_request_template.md; docs/ANSWERS.md; REE-466, REE-467, REE-468.

## Context

Pierre found the test suite far too heavy. On 2026-12-10 it had about 144,000 lines of unit tests against about 91,000
lines of app, and a full unit run took about 11 minutes (REE-466). Two studies were written blind and compared with
their authors hidden: study A (#1886, docs/reviews/2026-12-10-testing-practice.md) and study B (Drive, "REE-466
testing practice — study B").

The studies agreed on most points. One was that rule W23, a test for every review finding, feeds the suite with tests
of cases that never happen: 176 test titles name a Codex review. Another was that the suite only grows. They differed
on the seven "same as the code before" replays (36% of CI unit time). The comparison (REE-466 comment of 19:36) put
three points to Pierre.

## Decision

Pierre, 2026-12-10 19:40 Manila (REE-466): «1 (b), 2 oui, 3 oui».

1. **The seven "code before" replays: (b).** They run weekly, and before merge on any change to progression or caches.
   Short threshold-crossing cases are written first, each failing when its threshold moves. A long replay is retired
   once those cases catch the same faults. Carried out in REE-468, not here.
2. **W23 and W12 reworded.** A review finding gets a failing-first test only when the case can happen and has a
   consequence; otherwise it is answered in review. A removed path takes its tests with it. Each PR says in one line
   which failure would have survived the old tests ("already caught by …" is a full answer for a refactor).
3. **A test-smell line in AGENTS.md's review guidelines:** source pinning, one-off vm contexts, duplicate cases.

Both studies set no ratio target and no deletion quota, and none is written. Placing W12's "shape of a test" (the same
three smells, stated for the test's author) is the integrator's wording of point 3 (REE-467).

## Consequences

- W23: a test that fails first only when the case can happen in the app and has a consequence (data lost, wrong
  teaching, a player blocked). A real defect keeps the discipline: its test fails on the parent revision and passes on
  the fix, or the reply cites the existing test that already reproduces it. Any other finding is answered in review
  with that reason.
- W12: a removed path takes its tests with it. Each PR's body has the line on the failure that would have survived,
  which the PR template now asks for in Tests. A test checks public behaviour, shares its setup through the one shared
  loader (REE-425), and pins source text only when the text itself is the contract.
- AGENTS.md "Review guidelines" names the three smells a reviewer flags.
- Nothing changes for players. The replays (point 1) change in REE-468.
