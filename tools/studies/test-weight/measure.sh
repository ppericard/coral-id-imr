#!/usr/bin/env bash
# The whole timing of the test-weight review (REE-425), in one slot session (rule W24):
#   node tests/slot.js --name test-weight -- bash tools/studies/test-weight/measure.sh OUTDIR
# 1. every tests/*.test.js alone, one after another (time_files.js);
# 2. the fast tier as `node tests/run.js` runs it (node --test's default concurrency), its wall time.
set -u
out=${1:?OUTDIR}
cd "$(dirname "$0")/../../.."
mkdir -p "$out"
node tools/studies/test-weight/time_files.js "$out" > "$out/per-file.txt" 2>&1
echo "per-file timing done: $(tail -1 "$out/per-file.txt")"
start=$(date +%s.%N)
CI= node tests/run.js > "$out/fast-tier.txt" 2>&1
code=$?
end=$(date +%s.%N)
echo "fast tier (node tests/run.js, parallel): exit $code, $(echo "$end - $start" | bc) s wall" | tee -a "$out/fast-tier.txt"
