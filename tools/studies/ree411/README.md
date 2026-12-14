# REE-411: the admin's Activity tab, first load on a phone

`activity-first-load.js` measures the time from the address to the first draw of Players › Activity (Recent sessions on
screen) on an emulated phone, for a checkout of the repository.

```
node tests/slot.js --name ree411 -- node tools/studies/ree411/activity-first-load.js <checkout root> [runs] [instant|modeled]
```

- **Phone**: 390 px, CPU x4 (Chromium's throttling), every request through one shared 1.6 Mbps line with 150 ms of
  latency (fair share between the requests in flight; `KBIT=`, `CPU=` change them). The site's files are served from the
  checkout and gzipped for the line; the GitHub API answers the token check and `curation.json` the way it does (the
  contents API sends the sha, the blob comes in its raw type: 0.54 MB gzipped).
- **Sheet**: `tests/gas.js` with made-up players only (rule D1): about 12,000 answers, 20 devices (16 accounts, 4 never
  signed in), 3 subjects. Replies are computed once before the run, so the node process does no work during it.
  `instant`: the sheet answers at once, only the transfer counts. `modeled`: the Apps Script times of the Timings tab
  (REE-411 comment, 2026-12-08: the answer log 5.9 s at its median) are added to each call; the player list and the photo
  ratings have no measured time and are guessed (4 s, 3 s). The short first answer of the log (part e, `readAnswers` with
  `short: 1`) has no measured time either: a model of 1.6 s, the tab read of the Timings (2.3 s of the 5.9 s) at 7 of its
  27 columns (0.6 s) plus about 1 s of fixed work (`SHORT_MS=` changes it). The Timings tab will give the real one
  (`admin answers short`, `read Answers short`).
- **Output**: per run the first draw, the time after the last byte of `curation.json` (the page's biggest wait), and the
  main thread's long tasks before the draw. `INSTR=1 CONSOLE=1` also logs `status()` and `memoReset` calls (it patches the
  served `admin.js` in memory, never the file).
- **Limits**: the made-up log is 54 kB gzipped where the real one is about 0.33 MB, so the transfer of the log, and
  what leaving the ratings and the player list off the first draw saves, are understated; the machine is shared, runs vary
  by about a second. Nothing here reaches the real sheet.
