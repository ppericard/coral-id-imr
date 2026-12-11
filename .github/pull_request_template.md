<!-- AGENTS.md "Working mode": the integrator merges only when "Choices I made" is None and every check is green;
tools/train.py checks the two sections below "Choices I made" and "Players see". -->

## What and why

Linear: <!-- REE-N, the issue this PR carries out, or "none" (rule W19; the integrator moves it: In Review, then Done at merge) -->

## Decisions (where each choice in this PR was decided)

<!-- One line per choice: a standing rule (AGENTS.md), a linked Linear issue (or a ROADMAP row not transferred yet) with the decision that permits it, Pierre's words quoted with their date, a decided process, or "integrator's call" for a choice without impact. -->

## Choices I made (need Pierre)

<!-- Choices with impact that Pierre has not made (what players see or feel, game rules, content, anything costly to undo or that commits later work). "None" if there are none. -->

None

## Players see or play differently?

<!-- "No", or "Yes:" then one item per change players will see, each in one sentence with its source (AGENTS.md
"Working mode", "Easy to correct"; tools/train.py refuses an item without a source):
- Pierre's words, quoted verbatim and dated: "(Pierre, 2026-11-18: «Je pensais qu'on gardait des photos pour la fin»)";
  a paraphrase is not a source; or
- "integrator's call, easy to correct" (a layout, a wording, a default).
If none of his decisions says it and it is not easy to correct, ask him one question before building it.
Pierre is told in one line after the merge. -->

## Tests

<!-- What you ran and how (fast tier, smoke part), what you looked at. Screenshots go to Pierre as files in the chat. -->

Which failure would have survived the old tests? <!-- One line (rule W12); "already caught by …" is a full answer for a refactor. -->

## Sheet script

<!-- "none", or: Code.gs changes, its entry in tools/sync/changes/<branch>.md, VERSION and the header line left alone
(assigned at merge, rule D3); the app's gates waiting for it (X_SHEET, written as main's VERSION + 1, set at merge;
rule D4). -->

## Docs

<!-- Docs updated in this PR, or "Docs: none needed". -->
