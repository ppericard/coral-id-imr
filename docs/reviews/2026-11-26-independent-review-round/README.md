# Independent review round of 2026-11-26 (REE-100)

Repository copies, under rule W8, of the first whole-project round of independent reviews run with the method in
[independent-reviews.md](../../reference/independent-reviews.md). Linear holds the round's timing and state (REE-100,
children REE-321 to REE-334, one per perspective); this folder holds the texts, so they outlive the Drive folder and the
Linear documents.

- **Reviewed revision:** `7cbd5460db89b42e5d711f56ca8b098a4241440c`, for all 28 first-pass reports.
- **Two families, 14 perspectives each:** Claude Fable 5.2 (effort high) coordinated by a Claude Code Opus session, and
  GPT-6.2 Astra High coordinated by Codex. The family of each report is the one the issue text and the report header
  give; the report codes (E8W, Q7M…) are the neutral names the reviewers' reports carry.
- **Reports are unedited first passes.** Read them before the comparisons: the method keeps reviewers' conclusions out
  of each other's first pass. The Opus comparison was written by an Opus agent that read both reports of a pair and
  checked contested points in the code at the pinned commit. The Codex comparison is Codex's own independent reading of
  the same pair (translated from French). The two families' comparisons did not consult each other.
- **Where each text came from:** the Fable reports and the Opus comparisons are the byte-exact Markdown originals in the
  Drive campaign folder. The Astra reports are the Google Docs of their authors, exported to Markdown by the Drive
  connector (read-only), so tables and code spans may differ in form from the Doc. The Codex comparisons are Linear
  documents, translated into English (the French text is not kept in the repository). No Drive document or Linear issue was changed.
- **Names (rule D2):** the texts were scanned for player and staff names; none was found, so nothing was replaced. The
  owner's name appears where the reports quote the app's own privacy notice and footer, as it does in the app. Authors
  of cited papers and books are public citations. Paths such as `/home/user/reefid-review-7cbd546` are the reviewers'
  scratch checkouts, not locations in this repository.
- **Not copied here:** the two frozen syntheses (the Opus synthesis, a Google Doc, and the Codex synthesis, a Linear
  document), the dispatch logs and the integrator's reconciliation, which is the comment of 2026-11-27 06:35 on REE-100.
  The completion evidence of REE-100 asks for the reports and the comparisons.
- **Open items:** the findings were routed to issues in that reconciliation (REE-335 to REE-343 and the older issues it
  names); this folder is the evidence, not the tracker.

| # | Perspective | Issue | Astra report | Fable report | Opus comparison | Codex comparison |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | Algorithms and data structures | REE-321 | [E8W](01-algorithms-and-data-structures-astra-E8W.md) | [Q7M](01-algorithms-and-data-structures-fable-Q7M.md) | [Opus](01-algorithms-and-data-structures-comparison-opus.md) | [Codex](01-algorithms-and-data-structures-comparison-codex.md) |
| 02 | Software architecture and maintainability | REE-322 | [P6D](02-software-architecture-astra-P6D.md) | [H3T](02-software-architecture-fable-H3T.md) | [Opus](02-software-architecture-comparison-opus.md) | [Codex](02-software-architecture-comparison-codex.md) |
| 03 | Data engineering and modelling | REE-323 | [J4N](03-data-engineering-and-modelling-astra-J4N.md) | [W9K](03-data-engineering-and-modelling-fable-W9K.md) | [Opus](03-data-engineering-and-modelling-comparison-opus.md) | [Codex](03-data-engineering-and-modelling-comparison-codex.md) |
| 04 | Browser, mobile web and performance | REE-324 | [Y7L](04-browser-mobile-web-and-performance-astra-Y7L.md) | [R2D](04-browser-mobile-web-and-performance-fable-R2D.md) | [Opus](04-browser-mobile-web-and-performance-comparison-opus.md) | [Codex](04-browser-mobile-web-and-performance-comparison-codex.md) |
| 05 | Distributed state and offline synchronisation | REE-325 | [B3V](05-distributed-state-and-offline-sync-astra-B3V.md) | [X4P](05-distributed-state-and-offline-sync-fable-X4P.md) | [Opus](05-distributed-state-and-offline-sync-comparison-opus.md) | [Codex](05-distributed-state-and-offline-sync-comparison-codex.md) |
| 06 | Security, privacy and access control | REE-326 | [U8G](06-security-privacy-and-access-control-astra-U8G.md) | [N8V](06-security-privacy-and-access-control-fable-N8V.md) | [Opus](06-security-privacy-and-access-control-comparison-opus.md) | [Codex](06-security-privacy-and-access-control-comparison-codex.md) |
| 07 | Quality engineering, delivery and operations | REE-327 | [A9N](07-quality-engineering-and-operations-astra-A9N.md) | [J5C](07-quality-engineering-and-operations-fable-J5C.md) | [Opus](07-quality-engineering-and-operations-comparison-opus.md) | [Codex](07-quality-engineering-and-operations-comparison-codex.md) |
| 08 | AI systems and agent-assisted development | REE-328 | [R5C](08-ai-systems-and-agent-development-astra-R5C.md) | [T6Y](08-ai-systems-and-agent-development-fable-T6Y.md) | [Opus](08-ai-systems-and-agent-development-comparison-opus.md) | [Codex](08-ai-systems-and-agent-development-comparison-codex.md) |
| 09 | User interface design, interaction and accessibility | REE-329 | [K2Z](09-interface-design-and-accessibility-astra-K2Z.md) | [B3W](09-interface-design-and-accessibility-fable-B3W.md) | [Opus](09-interface-design-and-accessibility-comparison-opus.md) | [Codex](09-interface-design-and-accessibility-comparison-codex.md) |
| 10 | Perceptual learning and instructional design | REE-330 | [V6H](10-perceptual-learning-and-instruction-astra-V6H.md) | [F7R](10-perceptual-learning-and-instruction-fable-F7R.md) | [Opus](10-perceptual-learning-and-instruction-comparison-opus.md) | [Codex](10-perceptual-learning-and-instruction-comparison-codex.md) |
| 11 | Psychometrics and measurement | REE-331 | [G3P](11-psychometrics-and-measurement-astra-G3P.md) | [L2Q](11-psychometrics-and-measurement-fable-L2Q.md) | [Opus](11-psychometrics-and-measurement-comparison-opus.md) | [Codex](11-psychometrics-and-measurement-comparison-codex.md) |
| 12 | Field identification, taxonomy and scientific curation | REE-332 | [D9Y](12-field-identification-and-curation-astra-D9Y.md) | [K9H](12-field-identification-and-curation-fable-K9H.md) | [Opus](12-field-identification-and-curation-comparison-opus.md) | [Codex](12-field-identification-and-curation-comparison-codex.md) |
| 13 | Independent learners and organisational practice | REE-333 | [N7J](13-independent-learners-and-organisations-astra-N7J.md) | [V4N](13-independent-learners-and-organisations-fable-V4N.md) | [Opus](13-independent-learners-and-organisations-comparison-opus.md) | [Codex](13-independent-learners-and-organisations-comparison-codex.md) |
| 14 | Product strategy, economics and adoption | REE-334 | [F4W](14-product-strategy-and-adoption-astra-F4W.md) | [Z6G](14-product-strategy-and-adoption-fable-Z6G.md) | [Opus](14-product-strategy-and-adoption-comparison-opus.md) | [Codex](14-product-strategy-and-adoption-comparison-codex.md) |
