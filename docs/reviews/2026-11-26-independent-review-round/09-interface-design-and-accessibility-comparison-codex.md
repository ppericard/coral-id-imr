# Codex comparison 09: user interface design, interaction and accessibility

Linear: REE-329. Translated into English from the French Linear document "Comparaison indépendante Codex · REE-329 · User interface design, interaction and accessibility".

**Independent reading by Codex.** [B3W](<https://docs.google.com/document/d/1tYG2vLHtZteCZ6qO2hI7eQFqH2dy7SN4J-OMViJ48_A/edit>) and [K2Z](<https://docs.google.com/document/d/1i2Jkh9jXxj-MqJiBfzZuquhqxr8ky9KBKtxEviMLJTI/edit>) concern [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). The mentions of trials, sample sizes and observations below refer to the conditions described by their authors.

### Preserve the best screen and repair the interruptions

B3W finds the visual comparison after an error particularly successful; K2Z shows why the polyp lesson works: an annotated photo, a schematic section and a question ask for three complementary observations. Their agreement concerns a precise use: making it possible to see a character, compare it and find it again. This gives a better design criterion than a mere graphic refresh.

**Defects established on the paths tried.** B3W finds a guided-tour step whose controls leave the screen in landscape and a double tap that can immediately skip the teaching feedback. K2Z finds an Escape meant for settings that clears the key selection, and a zoom control that is hard to use by keyboard. Both note focus leaks. The good result from axe on the colours of the learner path and the contrast difficulties in the admin coexist: they are different surfaces and different checks.

**Acceptance test for a grouped fix.** In a short, wide window, leave the tour without rotating or signing in; after an error, read the feedback even if the interface receives two taps; in a key with two cues, open then close the settings without losing the cues; in the viewer, reach the zoom by keyboard, keep focus inside the dialog and restore it on closing. In the admin demo, make the page name and its selector readable at 320 px. These cases can use fictional content and become targeted regressions. Chromium or axe results do not replace a pass with a screen reader or a real phone.

**Decision to try with people.** Give a first direct access to the requested photo or activity, then offer orientation at the useful moment. Test time to first identification and understanding of the explanation with a newcomer. A complete rework of first launch requires checking that the advantage of the guided path for a cohort is kept. See also [REE-333](<https://linear.app/reef-id/issue/REE-333>).
