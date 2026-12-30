// ABOUTME: Run with node --test lab/mobius/projective.test.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const {through, ratio, distance, separation} = require('./projective.js');
const R = x => [x,0];
const base = [R(0),R(1),null];
const close = (a,b) => assert.ok(distance(a,b)<1e-10, JSON.stringify([a,b]));
test('identity and reciprocal on the extended plane', () => {
  const id = through(base,base);
  const inv = through(base,base.slice().reverse());
  for (const z of [...base,[2,-1]]) close(id(z),z);
  close(inv(R(2)),R(.5));
  close(inv(null),R(0));
  close(inv(R(0)),null);
  close(inv([1,1]),[.5,-.5]);
  assert.notEqual(inv(R(1e-12)),null);
});
test('independent cross-ratio convention, including infinity', () => {
  close(ratio([0,1,2,3].map(R)),R(4/3));
  close(ratio([...base,R(2)]),R(.5));
  assert.equal(ratio([...base,R(0)]),null);
  assert.equal(ratio([R(1),R(1),R(1),null]),undefined);
});
test('complex triples preserve cross-ratio and round-trip', () => {
  const s = [[-1,1],[.3,2],[1,-1]], t = [[.1,-.4],null,[-2,0]];
  const f = through(s,t), g = through(t,s);
  for (const z of [null,[1,0],[-.4,.6],[3,7]]) {
    close(g(f(z)),z);
    close(ratio([...s,z]),ratio([...t,f(z)]));
  }
});
test('singular triples reject, nearby points remain distinguishable', () => {
  assert.throws(()=>through(base,[null,null,R(1)]));
  assert.ok(separation([R(0),R(1e-8),null])<1e-6);
  close(through(base,base)(R(2)),R(2));
});
