// ABOUTME: Normalized homogeneous points on the complex projective line.
// ABOUTME: The lab uses null for infinity in affine coordinates and pairs for finite points.
const Projective = (() => {
  const one = [1, 0], zero = [0, 0];
  const mul = ([a,b], [c,d]) => [a*c-b*d, a*d+b*c];
  const sub = ([a,b], [c,d]) => [a-c,b-d];
  const det = ([a,b], [c,d]) => sub(mul(a,d), mul(b,c));
  const abs = z => Math.hypot(...z);
  const neg = ([a,b]) => [-a,-b];
  function point(z) {
    if (z === null) return [one,zero];
    const n = Math.hypot(...z,1);
    return [[z[0]/n,z[1]/n],[1/n,0]];
  }
  function affine([x,y]) {
    const n = abs(y);
    if (!n && !abs(x)) throw Error('Undefined projective point');
    if (!n) return null;
    return mul(x,[y[0]/n,-y[1]/n]).map(v => v/n);
  }
  const distance = (z,w) => abs(det(point(z), point(w)));
  const separation = ([a,b,c]) => Math.min(distance(a,b),distance(a,c),distance(b,c));

  // Rows represent the linear forms [x,a][b,c] and [x,c][b,a].
  function frame(triple) {
    const [a,b,c] = triple.map(point);
    const row = ([x,y],k) => [mul(y,k),neg(mul(x,k))];
    return [row(a,det(b,c)),row(c,det(b,a))];
  }
  function apply(rows,x) {
    return rows.map(([a,b]) => sub(mul(a,x[0]),neg(mul(b,x[1]))));
  }
  function through(source,target) {
    if (!separation(source) || !separation(target)) throw Error('Repeated anchor');
    const forward = frame(source);
    const [[a,b],[c,d]] = frame(target);
    const inverse = [[d,neg(b)],[neg(c),a]];
    return z => {
      const i = source.findIndex(s => distance(s,z) === 0);
      if (i >= 0) return target[i];
      return affine(apply(inverse,apply(forward,point(z))));
    };
  }
  // Independent of the frame construction. Coincident pairs can give 0/0.
  function ratio(points) {
    const [a,b,c,d] = points.map(point);
    const p = mul(det(a,c),det(b,d)), q = mul(det(a,d),det(b,c));
    return abs(p) || abs(q) ? affine([p,q]) : undefined;
  }
  return {through, ratio, distance, separation};
})();
if (typeof module !== 'undefined') module.exports = Projective;
