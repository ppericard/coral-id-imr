# Codex comparison 08: AI systems and agent-assisted development

Linear: REE-328. Translated into English from the French Linear document "Comparaison indépendante Codex · REE-328 · AI systems and agent-assisted development".

**Independent reading by Codex.** [R5C](<https://docs.google.com/document/d/10PRziGcNOBPpW_lLKtDletWsFJTb3iO6NC0An4I8GL4/edit>) and [T6Y](<https://docs.google.com/document/d/1mZXUo4ezwy-M7S3kv1v9ed3gYJ_5sALmLN-AwXy_Vqk/edit>) concern [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). The mentions of trials, sample sizes and observations below refer to the conditions described by their authors.

### What the pair changes for the integrator

Keep a Claude integrator who decides and delivers, a single writer for the merge queue, and verification of the tree actually delivered. Neither report justifies entrusting a second model with the daily supervision of the first. Their common difficulty lies elsewhere: the contributor, the PR form and the integrator do not always interpret the same authorisation in the same way.

R5C tests the validator on three synthetic descriptions. A decision coming from an approved specification can be rejected while a well-formed quotation passes. T6Y independently observes that the guard mostly checks a form, and notes a high volume of entries in the decision register. These entries measure neither the number of real interruptions of Pierre nor the quality of the decisions. An automatic citation index, proposed by T6Y, can retrieve a source; only an examination of its scope says whether it really applies. I keep R5C's routing: a reversible decision to the right integrator, a decision reserved to Pierre, an earlier decision linked to its source and scope. Any change to the existing merge contract requires an explicit arbitration.

### Priority trial

On a documentation change, then on the first real substantive PR, have a new or compacted integrator take up a decision already made, a waiting PR and a really blocked piece of work. Observe the next move, the already-resolved questions asked again to Pierre, the waiting time in review and the unnecessary restarts. If the queue blocks for lack of available attention, handle the PR to unblock before occupying another agent. If the wait is external and the next work independent, parallelism remains useful. The trials on coding agents cited by R5C give variable results on context files; they justify neither a universal text quota nor a fixed restart cadence.

T6Y brings a second independent axis: the effective permissions of a reader, an author and the integrator alone deserve a defensive check on fictional data. The visibility of a command in a session does not prove its effective authorisation. Reduce superfluous privileges and isolate incoming data without imposing a routine approval on Pierre. Examine separately any new human approval proposed for sensitive deployments and its real cost.

**Follow-up.** [REE-297](<https://linear.app/reef-id/issue/REE-297>), [REE-314](<https://linear.app/reef-id/issue/REE-314>) and [REE-315](<https://linear.app/reef-id/issue/REE-315>) carry continuity and decisions. [REE-121](<https://linear.app/reef-id/issue/REE-121>) carries the throughput and waiting trial. [REE-229](<https://linear.app/reef-id/issue/REE-229>) makes it possible to test handover outside the chat.
