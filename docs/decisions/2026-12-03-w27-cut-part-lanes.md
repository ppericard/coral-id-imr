# Rule W27: a sheet script part is a lane once cut; a player file's part only once it takes its subject explicitly and a test with several subjects covers it

Date: 2026-12-03. PR: #1748. Rules or docs touched: rule W27 (docs/rules/ship.md), docs/ANSWERS.md.

## Context

REE-380 plans to cut the sheet script's own code and the player files (`model.js`, `quiz.js`, `app.js`, `sync.js`) into
parts, as the shared core already is. Two studies agreed on the plan and differed on one point: when a newly cut part
becomes its own W27 lane. Study A (#1713): right after the cut. Study B (outside review): once a test with several
subjects covers its boundary, as the coupling between parts is the subject swap, not the file size. The integrator's
comparison (REE-380, comment of 2026-12-03 08:35 Manila) asked it as Q1 and recommended the server's parts at once, the
player files' parts only once such a test covers them.

## Decision

Pierre, 2026-12-03 08:34 Manila: «ok» to Q1 as recommended (REE-380, comment of 08:34). The decision, as that comment
records it:

- (a) the parts of the sheet script's own code are each a W27 lane as soon as their byte-identical cut merges;
- (b) a part of `model.js`, `quiz.js`, `app.js` or `sync.js` becomes its own lane only once it takes its subject
  explicitly and a test with several subjects covers its boundary; until then, those files keep one lane each.

The wording in W27 is the integrator's, along his answer.

## Consequences

- W27 says when a cut part becomes a lane; the shared core's parts (2026-12-02, [2026-12-02-w27-by-part.md](2026-12-02-w27-by-part.md)) are
  unchanged.
- Until a player file's part meets (b), two PRs on that file still wait for each other, whatever part they touch.
- No tooling changes here: the cuts themselves, and any queue support for the new lanes, are REE-380's later PRs.
