// curation.json as the content files and the tests that still pin their spelling hold their units: read back to the spelling
// of before the scheme (Acropora, f:Damselfishes, s091) through the registry (tools/curation_respell.js respellBack).
// REE-256 lane F4: the file is respelt (subject:rank:Key), and each test below read it with the engine on content files that
// are still in the old spelling (data.json, fish.json, the game files). Each moves to the scheme with its file (F1, F2) and
// stops calling this; the helper is deleted with the last of them (Z1). Reads the file in the repository, never writes it.
const fs = require('fs'),
  path = require('path');
const {respellBack, backTable, dump} = require('../tools/curation_respell.js');

const FILE = path.join(__dirname, '..', 'curation.json');

const curationOld = () => respellBack(JSON.parse(fs.readFileSync(FILE, 'utf8')), backTable());
// the same, as the file's text (what a mock of the sheet serves as main's copy)
module.exports = {curationOld, curationOldText: () => dump(curationOld())};
