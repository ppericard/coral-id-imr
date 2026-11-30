  // Unit ids, one spelling for every subject: <subject>:<rank>:<Key> (docs/reviews/2026-11-23-one-id-scheme.md §2.1;
  // docs/spec/data.md "Unit ids and the registry"). The subject is a SUBJECTS id, the rank one of ID_RANKS' words, the Key
  // the unit's own key as it was minted, frozen: two colons, at most 64 characters (12 + 10 + 40 + 2), and no two ids equal
  // but for case (tests/idcontract.test.js). Code reads an id's subject and rank through idParts, never its Key: names and
  // taxa come from the content and the registry (data/units.json, tools/units.js). Nothing calls these yet: the ids in use
  // are still the old ones, and each subject switches in its own step of the plan.
  const ID_RE = /^([a-z][a-z0-9]{0,11}):([a-z][a-z0-9]{0,9}):([A-Za-z][A-Za-z0-9]{0,39})$/;
  // The rank word an id carries for each LEVELS key: a species named by its common name is `species`, by its scientific
  // name `sciname`, so the two units of one species stay apart in one word.
  const ID_RANKS = {family: 'family', genus: 'genus', cn: 'species', sci: 'sciname'};
  // The longest of a table's prefixes that starts an old id, null when none does.
  const idPrefix = (rules, old) =>
    Object.keys(rules).reduce((a, p) => (old.startsWith(p) && (a === null || p.length > a.length) ? p : a), null);
  // The alias table of each subject (its id to {rules, names}), append-only, over the ids in use before the scheme: rules
  // maps an old id's prefix to its rank word (a flat subject's keys are bare names: the prefix ''; a tree subject's are
  // LEVELS' prefixes), names the old ids whose key is not letters and digits, each to the id it takes (SUBJECTS idKeys:
  // the old id to its Key). Over today's ids the map is one to one, so idDown is its inverse.
  const ID_ALIASES = Object.fromEntries(
    SUBJECTS.map(S => {
      const rules = Object.fromEntries(S.flat ? [['', S.rank]] : Object.entries(LEVELS).map(([k, L]) => [L.pre, ID_RANKS[k]])),
        names = Object.fromEntries(
          Object.entries(S.idKeys || {}).map(([old, key]) => [old, `${S.id}:${rules[idPrefix(rules, old)]}:${key}`])
        );
      return [S.id, {rules, names}];
    })
  );
  const idAliasesOf = subject => (Object.prototype.hasOwnProperty.call(ID_ALIASES, subject) ? ID_ALIASES[subject] : null);
  // An id of the scheme as {subject, rank, key}: its shape, a subject of SUBJECTS and a rank word of ID_RANKS; else null.
  function idParts(id) {
    const m = typeof id === 'string' ? ID_RE.exec(id) : null;
    return m && idAliasesOf(m[1]) && Object.values(ID_RANKS).includes(m[2]) ? {subject: m[1], rank: m[2], key: m[3]} : null;
  }
  // The id of the scheme for an id in use before it, read with its subject (blank: the subject of an unlabelled row, as the
  // sheet reads a row); an id already of the scheme passes unchanged, so it is idempotent. What no rule or name makes an id
  // of (a key that is not letters and digits, an old id that names no level of the subject, `~level`, a feat, '') passes
  // unchanged too: apply it to a unit's slot, never to a key that may name no unit. An old id the rule would spell as a
  // named one's id stays itself, so no two old ids share a new one.
  function idUp(id, subject) {
    const s = String(id == null ? '' : id),
      sub = subject || replaySubject(),
      A = idAliasesOf(sub);
    if (idParts(s) || !A) return s;
    if (Object.prototype.hasOwnProperty.call(A.names, s)) return A.names[s];
    const pre = idPrefix(A.rules, s),
      out = pre === null ? '' : `${sub}:${A.rules[pre]}:${s.slice(pre.length)}`;
    return ID_RE.test(out) && !Object.values(A.names).includes(out) ? out : s;
  }
  // The inverse of idUp over the ids in use before the scheme, for the window while both spellings are read: an id of the
  // scheme to the old id it came from; anything else, and an id with no old form (a rank its subject had no level for),
  // unchanged.
  function idDown(id) {
    const p = idParts(id),
      A = p && idAliasesOf(p.subject);
    if (!A) return id;
    const named = Object.keys(A.names).find(old => A.names[old] === id);
    if (named !== undefined) return named;
    const pre = Object.keys(A.rules).find(q => A.rules[q] === p.rank);
    return pre === undefined ? id : pre + p.key;
  }
