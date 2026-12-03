# Devices keep confirmed answers about 14 days and send them again to a restored sheet

Date: 2026-11-27. PR: #1664. Rules or docs touched: docs/spec/sync.md "Confirmed answers kept", docs/spec/answer.md
"The acknowledgement", docs/BACKUP.md "Restore" (step 5, gap 8).

## Context

A restore from the sheet's backup brings back the sheet as it was at that backup, up to 7 days old, and a device drops an
answer from its queue once the sheet confirms it: every answer confirmed after the backup was lost for good (restore
rehearsal gap 8, REE-337; both studies of REE-311 found the same). REE-335 asked for the attempts the UI called recorded
to survive.

## Decision

Pierre, 2026-11-27 ~08:43 Manila, to devices keeping their acknowledged answers for about 14 days and resending them
on a restore signal: «ok» (docs/ANSWERS.md, REE-335 and REE-337).

Integrator's calls (2026-11-30), easy to correct (device-only, no stored format on the sheet):

- **The restore signal is a new sheet address.** A restored sheet is a new spreadsheet with a new script, at a new
  `/exec` address that the app then names (BACKUP.md "Restore", step 5); a device whose kept answers were confirmed at
  another address sends them again, once. No script change and no gate (rule D4): the sheet already logs an id once.
- **14 days from the confirmation**, at most 2,000 answers (the budget of `LOG0`), the newer half kept when the storage
  is full; sent again 500 a save beside the queue, never past the 2,000 one send logs; held 6 hours after a `busy`.
- Not signed in, `LOG0` already keeps the answers until sign-in: on a new address, those of the last 14 days are queued
  again.
- While answers wait to be sent again, Sign out asks the second click it asks for unsaved answers.
- Progress recovery after the resend is cut to REE-364 (rule W27: Codex findings came back on it three rounds running).
  Built there (integrator's call, 2026-12-04, easy to correct, device-only): the restore signal, read before the load,
  marks each subject the sheet replays in `reefid-acked` (`p`, lapsing after 14 days); a marked subject asks for and
  adopts the replay of its whole log, and its mark goes when it adopts one from a request that left nothing to send
  again; the saves that follow an adoption have their own allowance, so a 2,000-answer resend ends with a progress save.

Out of scope: the 2,000-answer queue cap (the offline guarantee is a question waiting for Pierre, REE-284), two tabs
writing over each other's queue and a failed browser write (REE-335's other findings), the backup's schedule (REE-337).

## Consequences

- `sync.js` keeps `reefid-acked` per account (dropped at sign-out, rule D7) and `reefid-anon-url`; nothing changes for
  the players, on screen or in play. An Events line says when a device sends answers again.
- The resend brings the log back; the progress catches up with the replay of the restored log right after it (REE-364,
  cut from this PR by the integrator, 2026-11-30, rule W27; built in its own PR). A restore that keeps the old address
  gives no signal; a restore epoch said by the sheet is a later option (a script change and a gate, rule D4).
- Gap 8 narrows to answers on devices not opened again, older than 14 days, or a restore that keeps the old address.
- Tested by `tests/acked.test.js`, on synthetic players and the in-memory sheet (rule D1).
