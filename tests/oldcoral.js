// data.json (and the instance's course layer) in the spelling of before the id scheme (bare genus names), for the tests that
// check the readers of that spelling, which the app, the sheet and the admin keep until the switch is done (REE-256 Z1): made
// from the files in the scheme by tools/apply_coral_ids.py old(), the inverse of what moved them. Never a file of the repository.
const path = require('path'),
  {spawnSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
let cache = null;
function oldFiles() {
  if (cache) return cache;
  const r = spawnSync(
    'python3',
    [
      '-c',
      "import sys, json; sys.path.insert(0, 'tools')\nimport apply_coral_ids as A\n" +
        "print(json.dumps({k: A.old(A._read(p), k) for k, p in A.files() if k in ('data', 'course', 'layer')}))"
    ],
    {cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28}
  );
  if (r.status !== 0) throw new Error(r.stderr);
  return (cache = JSON.parse(r.stdout));
}
const oldData = () => JSON.parse(JSON.stringify(oldFiles().data));
// data/coral-tree.json with each genus node's id and genus as the name (the spelling of before): the tree section is written
// by tools/tree_section.py from data.json, so its nodes follow data.json's spelling.
function oldTree() {
  const t = JSON.parse(require('fs').readFileSync(path.join(ROOT, 'data/coral-tree.json'), 'utf8')),
    name = u => (/^coral:genus:/.test(u) ? u.slice('coral:genus:'.length) : u);
  Object.values(t.views).forEach(v =>
    (v.nodes || []).forEach(n => {
      if (n.rank === 'genus' && n.it) {
        n.id = name(n.id);
        n.genus = name(n.genus);
      }
      if (Array.isArray(n.genera)) n.genera = n.genera.map(name);
    })
  );
  return t;
}
const oldCourse = () => JSON.parse(JSON.stringify(oldFiles().course));
module.exports = {oldData, oldCourse, oldTree};
