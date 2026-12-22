  // A unit id built from its three parts, and its path form (docs/spec/data.md "Unit ids and the registry"): the one place
  // that writes <subject>:<rank>:<Key>, so no code or tool spells an id or a prefix by hand. The grammar (ID_RE, ID_RANKS)
  // and its reader idParts sit beside LEVELS in tree.js; idOf is idParts' inverse and refuses what idParts would not read:
  // a subject SUBJECTS lacks, a rank word ID_RANKS lacks, a Key that breaks the grammar. It throws, never returns null, so
  // a writer cannot mint a wrong id quietly. Not in CORE yet (exports.js is held by other open changes, rule W27): the
  // tests reach these through tests/load.js, and tools/unitids.py checks what it joins with idParts until they are.
  function idOf(subject, rank, key) {
    const bad = what => {
      throw new RangeError(`idOf: ${what} breaks the id grammar: ${JSON.stringify([subject, rank, key])}`);
    };
    if (typeof subject !== 'string' || !SUBJECTS.some(S => S.id === subject)) bad('the subject');
    if (typeof rank !== 'string' || !Object.values(ID_RANKS).includes(rank)) bad('the rank');
    const id = `${subject}:${rank}:${key}`;
    if (typeof key !== 'string' || !idParts(id)) bad('the Key');
    return id;
  }
  // The path form: the same three parts joined by '/', for a file path and an address, where a colon is not safe
  // (judging/fish/species/s091.json, #fish/learn/family/Damselfishes). idPath gives it for an id of the scheme, null for
  // anything else; idOfPath reads it back, the three parts alone (the caller takes off a folder before them or an extension
  // after), and gives null for anything that is not one id's path.
  const idPath = id => {
    const p = idParts(id);
    return p ? `${p.subject}/${p.rank}/${p.key}` : null;
  };
  function idOfPath(path) {
    const L = typeof path === 'string' ? path.split('/') : [],
      id = L.join(':');
    return L.length === 3 && idParts(id) ? id : null;
  }
