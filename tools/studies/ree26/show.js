// count.js's aggregates as plain lines (bar points in percent points), for the issue's comment and the PR.
//
//   node tools/studies/ree26/show.js <out.json>
'use strict';
const fs = require('fs');
const O = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const p = x => (x === null || x === undefined ? '-' : (Math.round(x * 1000) / 10).toFixed(1));
const line = v => `n ${v.n}, moved ${v.moved}, median ${p(v.median)}, p90 ${p(v.p90)}, max ${p(v.max)}, sum ${p(v.sum)}`;
for (const [sid, S] of Object.entries(O.subjects)) {
  const F = S.falseAlarms;
  console.log(`\n== ${sid}: ${S.rows} answers replayed, ${S.players} players, ${S.wrongNamed} wrong names, Find the X ${S.findX.rows} (wrong ${S.findX.wrongTaps})`);
  console.log(`false alarms ${F.rows} (${F.players} players, ${F.units} player-units); by format ${JSON.stringify(F.byFormat)}`);
  console.log(`forced (2 plausible) ${F.forced} = ${p(F.forcedShare)}%; typed ${F.typed}; without e ${F.withoutExpected}; given not a unit ${F.givenNotAUnit}`);
  console.log(`on a first offer ${JSON.stringify(S.firstOffer)}; unit never asked before ${JSON.stringify(S.neverAskedBefore)}`);
  for (const [e, D] of Object.entries(S.dropAtTheRow)) {
    console.log(`  drop at the row, ${e}:`);
    for (const [k, v] of Object.entries(D)) console.log(`    ${k.padEnd(12)} ${line(v)}`);
  }
  for (const [e, v] of Object.entries(S.examEntryClosed))
    console.log(`  exam entry (85%) closed, ${e.padEnd(8)}: by a false alarm ${v.byFA} (forced ${v.byFAforced}), by an own miss ${v.byMiss}; learned mark lost by a false alarm ${S.learnedMarkLostByFalseAlarm[e]}, by an own miss ${S.learnedMarkLostByOwnMiss[e]}`);
  console.log(`  exams ${JSON.stringify(S.exams)}`);
  const E = S.endOfLog;
  console.log(`  end of log: records with a false alarm ${E.recordsWithFalseAlarm}, under 16 offers ${JSON.stringify(E.under16Offers)}`);
  for (const [e, v] of Object.entries(E.cost)) console.log(`    lasting cost, ${e.padEnd(8)} ${line(v)}`);
  if (E.costWithoutFalseAlarm)
    for (const [e, v] of Object.entries(E.costWithoutFalseAlarm))
      if (v.moved) console.log(`    cost on records with no false alarm, ${e.padEnd(8)} ${line(v)}`);
  if (S.ebPrior)
    for (const [k, f] of Object.entries(S.ebPrior))
      if (f) console.log(`  ${k === 'fa' ? 'EB ' : 'GEB'} prior: mu ${f.mu.toFixed(4)}, M ${f.M.toFixed(2)} offers, from ${f.records} records${f.edge ? ' (on a search bound)' : ''}`);
  if (S.ownAnswersRightLessExpected)
    for (const [e, v] of Object.entries(S.ownAnswersRightLessExpected))
      console.log(`  own answers, right - expected, ${e.padEnd(8)}: flagged n ${v.flagged.n} mean ${v.flagged.mean}; clear n ${v.clear.n} mean ${v.clear.mean}; rate-weighted ${v.rateWeighted}`);
  console.log(`    of the false alarms made before the unit was asked: ${line(E.costOfThoseBeforeTheUnitWasAsked)}`);
  console.log(`    of the false alarms made on a first offer:         ${line(E.costOfThoseOnAFirstOffer)}`);
  if (S.fishCrossFamily) console.log(`  fish, wrong picks across families ${JSON.stringify(S.fishCrossFamily)}`);
  console.log(`  bars checked against core.js barOf: ${S.barsChecked}`);
}
