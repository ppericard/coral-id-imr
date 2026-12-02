# Codex comparison 06: security, privacy and access control

Linear: REE-326. Translated into English from the French Linear document "Comparaison indépendante Codex · REE-326 · Security, privacy and access control".

**Independent reading by Codex.** [N8V](<https://docs.google.com/document/d/1OaKbQ_ekU202dLa4pgiV16vXX2CG9p2f3s32uLtUUvk/edit>) and [U8G](<https://docs.google.com/document/d/1zElSsjNiy3odJTj-uVhANLjCU2F_0861ry9oYB5sZ7Q/edit>) concern [commit 7cbd546](<https://github.com/ppericard/coral-id-imr/tree/7cbd5460db89b42e5d711f56ca8b098a4241440c>). The mentions of trials, sample sizes and observations below refer to the conditions described by their authors.

### One account performs several functions with different consequences

Both reports find that the current implementation closely ties durable identity, the name shown to the group, authentication and access to other people's data. They also find that the technical GitHub publishing authority can carry very broad application rights. Keep the existing revocation protections, server validation and the role separation already under way. The inspection shows neither intrusion nor misuse in production.

N8V brings out the real audience of the leaderboards and the extra stake when a trainer's account opens a group's data. U8G follows the path of a piece of data: visits can be linked to a learner, earlier practice on a shared device can be attributed to the wrong person, and an ordinary sign-out can leave a reusable secret in a pending report. Their difference on deletion is important: cleaning the registration by name ensures neither the invalidation of all derived analyses nor the preservation of a deletion after a restore. Treat these layers separately.

**Proposed actions.** Clean the secrets from the report queues, including inherited records; refuse to display stale derived individual data; bring the information shown to the learner into line with the uses actually permitted. Exercise, on fictional accounts, a sign-out with a pending report, a shared device, a deletion followed by an interrupted resumption, and a restore. Examine with Pierre and the organisation who should see named activity, the scope of leaderboards and the retention expected. These choices affect the experience of existing members.

**Underlying decision, linked to [REE-31](<https://linear.app/reef-id/issue/REE-31>).** Isolate identity, authentication of privileged roles and publishing authority before extending rights to new audiences. The finding does not authorise merging the rights PR that is waiting for agreement. The proposal of a human click for every sensitive deployment must be compared with a restricted operational identity and automated controls, given the priority of reducing Pierre's supervision.
