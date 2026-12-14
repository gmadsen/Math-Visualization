// ABOUTME: The mathematics and goals of the build-a-category widget (category-theory w-cat), lifted from its script
// ABOUTME: so each rebuild only draws: the arrow set, the tap-to-toggle gesture, the composite check, MVTeach.targets.
//
// Thin categories: at most one arrow between two objects, so a composite is
// forced and "is this a category?" is "is the arrow relation transitive?"
// (identities are always present and drawn as loops).
window.catModel = function (host, redraw) {
  const OB = ['A', 'B', 'C', 'D'];
  const NAMES = { 'A>B': 'f', 'B>C': 'g' };
  const st = { arrows: new Set(), held: null, bad: null };
  const key = (x, y) => x + '>' + y;
  const has = (x, y) => st.arrows.has(key(x, y));
  function name(x, y) { return NAMES[key(x, y)] ? '$' + NAMES[key(x, y)] + '\\colon ' + x + '\\to ' + y + '$' : '$' + x + '\\to ' + y + '$'; }
  // First composable pair x→y→z (x ≠ z) whose composite x→z is missing.
  function missing() {
    for (const x of OB) for (const y of OB) for (const z of OB) {
      if (x === y || y === z || x === z) continue;
      if (has(x, y) && has(y, z) && !has(x, z)) return [x, y, z];
    }
    return null;
  }
  function isCategory() {
    const m = missing();
    st.bad = m;
    return m ? 'the arrows ' + name(m[0], m[1]) + ' and ' + name(m[1], m[2]) + ' compose, but there is no arrow ' + name(m[0], m[2]) + ' for the composite.' : true;
  }
  // An arrow is drawn pink when it is half of the failing composable pair.
  function isBad(x, y) { const b = st.bad; return !!b && ((x === b[0] && y === b[1]) || (x === b[1] && y === b[2])); }
  function tap(o) {
    if (st.held === null) st.held = o;
    else if (st.held === o) st.held = null;
    else { const k = key(st.held, o); st.arrows.has(k) ? st.arrows.delete(k) : st.arrows.add(k); st.held = null; }
    goals.update(); redraw();
  }
  function cancel() { st.held = null; redraw(); }
  function start(list) { st.arrows = new Set(list); st.held = null; }
  const goals = MVTeach.targets(host, {
    state: () => st.arrows,
    targets: [
      { goal: 'Add arrows until this is a category.',
        setup: () => start(['A>B', 'B>C', 'C>D']),
        check: () => isCategory(),
        why: 'Every composable pair now has its composite. With at most one arrow between two objects there was never a choice to make: this category is the order $A\\le B\\le C\\le D$.' },
      { goal: 'Make $A$ and $D$ isomorphic, keeping it a category.',
        setup: () => start(['A>B', 'B>C', 'C>D', 'A>C', 'B>D', 'A>D']),
        check: () => { const c = isCategory(); if (c !== true) return c; if (!has('D', 'A')) return 'there is no arrow $D\\to A$ yet.'; if (!has('A', 'D')) return 'there is no arrow $A\\to D$.'; return true; },
        why: 'With $D\\to A$ every object reaches every other, so all four are isomorphic. Each round trip $A\\to D\\to A$ is $\\mathrm{id}_A$, because only one arrow goes from $A$ to itself.' },
      { goal: 'Keep $f\\colon A\\to B$ and $g\\colon B\\to C$, delete the arrow $A\\to C$, and still have a category.',
        setup: () => start(['A>B', 'B>C', 'A>C']),
        impossible: true,
        check: () => { st.bad = null; if (!has('A', 'B') || !has('B', 'C')) return 'keep $f$ and $g$.'; if (has('A', 'C')) return 'the arrow $A\\to C$ is still there.'; return isCategory(); },
        why: 'Composition is part of the data of a category: once $f$ and $g$ are there, $g\\circ f\\colon A\\to C$ must be too. Deleting it does not give a smaller category; it gives no category.' },
    ],
    onSelect: () => redraw(),
  });
  return {
    OB, NAMES, st, has, isBad, tap, cancel,
    restart: () => { goals.select(goals.index); redraw(); },
    arrows: () => [...st.arrows].map((k) => k.split('>')),
  };
};
