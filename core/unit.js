  // What a photo's rating is at one unit (REE-430, REE-421 area 3): the one rule the game (model.js photoDiff) and the admin's
  // photo pages (admin.js ownMerge) both read. o: a rating as the sheet serves it (eloOf: [difficulty, weighed answers,
  // weighed right, answers, the unit whose offset is in the difficulty]); G: the unit offsets as it serves them (genusOffsetsOf:
  // {unit: [offset, weighed answers]}); n: the unit asked. A photo's difficulty is its unit's offset plus its own residual,
  // so it is taken from the unit it was rated at to the unit asked by swapping the offsets; a unit with no offset (not
  // rated yet, or none served) has an offset of 0, on either side; a rating that names no unit (a reply of an older
  // script) is as served.
  function offsetAt(G, n) {
    return ((G || {})[n] || [0])[0] || 0;
  }
  function ratingAt(o, n, G) {
    return o[4] && o[4] !== n ? o[0] - offsetAt(G, o[4]) + offsetAt(G, n) : o[0];
  }
  // A unit's label, one for every subject and every reader (the game, the admin's pages, its reports and answer log): {text,
  // plain}. rec: the unit's record (its `name`, its `rank` where it has one, its `sci` where it is asked by a common name
  // with its scientific name beside it: a fish species), or none for a unit no record names; id: the unit's id; named: whether
  // the subject's units have names of their own (SUBJECTS sheets: the tree subjects' entries; a coral genus's key is its
  // name). text: the record's name, else the id as it is (the game's form: no prefix is taken off a unit no record names).
  // plain: the label is a common name, to be set upright (a fish family, a fish species asked by its common name); a
  // scientific name (a coral genus, a fish or sea slug genus, a species asked by its scientific name) is set in italics, and
  // so is the id of a unit no record names.
  function unitLabel(rec, id, named) {
    const name = rec && rec.name;
    return {text: name ? String(name) : id == null ? '' : String(id), plain: !!named && !!name && (!rec.rank || !!rec.sci)};
  }
  // A label's text as HTML h (escaped by the caller): italic unless the label is plain (unitLabel).
  const unitLabelIn = (label, h) => (label.plain ? h : `<i>${h}</i>`);
  // A unit's name inside a sentence, one for every subject and every format ("Find the Puffer", "Yes, it's a Puffer"): the
  // label of unitLabel with `how`: 'name' for a unit whose name needs no change (a coral genus, a species), 'one' with the
  // record's singular as text (a fish family's label is a plural: its `sing`, fish.json), 'many' for a plural label with no
  // singular (rec.sing null: Tunas & Mackerels), whose sentence is worded around it ("one of the Tunas & Mackerels").
  function unitSay(rec, id, named) {
    const label = unitLabel(rec, id, named);
    if (!rec || rec.sing === undefined) return {...label, how: 'name'};
    return typeof rec.sing === 'string' && rec.sing ? {...label, text: rec.sing, how: 'one'} : {...label, how: 'many'};
  }
  // The words before a name that unitSay says in a sentence: "a ", "an ", "one of the " or none.
  const unitSayArt = say => (say.how === 'one' ? (/^[aeiou]/i.test(say.text) ? 'an ' : 'a ') : say.how === 'many' ? 'one of the ' : '');
