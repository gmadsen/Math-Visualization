// ABOUTME: The three-dimensional half of a figure, on Three.js: draws the curves, faces, points and sphere a figure's
// ABOUTME: layout gives, with HTML labels, and lets the reader turn the camera and nothing else.
// @ts-check
//
// Drag, or Shift + arrow keys once the picture has the focus, turns the view
// (Three.js OrbitControls). What the picture shows is the figure's own state,
// changed by its other controls, so looking never changes the mathematics.
// It draws only when something changed. Colours are the page's tokens, read
// again when the theme or colour scheme changes. Labels are HTML over the
// canvas: text the browser sets, readable by the contrast check.
// Three.js is large, so it is fetched, and the picture made, only when the
// reader comes near the figure.

import { accentText } from './board.mjs';

/** @typedef {[number, number, number]} V3  x and y in the plane, t up */
/**
 * @typedef {object} Solid
 * @property {{ id: string, points: V3[], color: string, width: number }[]} curves  width as a radius, in the figure's units
 * @property {{ id: string, corners: V3[], color: string, opacity: number }[]} faces  convex, corners in order
 * @property {{ id: string, p: V3, color: string, text?: string, r?: number }[]} dots  r: the radius, in the figure's units
 */

/** Whether this browser can draw in 3D at all. */
export function canDraw3D() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

/** How far below or above the window a picture is made ready. */
const NEAR = '800px';

/**
 * Starts the picture in `host`, once it is nearly in view, and returns `draw()`, to call after a change
 * of state, and `look(az, el)`, which puts the camera at an azimuth and
 * elevation in degrees. Throws when WebGL is missing, and calls `failed` when
 * Three.js cannot be loaded or started later: the caller keeps its flat view.
 * @param {HTMLElement} host
 * @param {Figure & { failed: (err: unknown) => void }} figure
 *   `reach`: how far from the middle the picture must show; `sphere`: the radius of the see-through sphere at the middle
 */
export function startStage(host, { failed, ...figure }) {
  if (!canDraw3D()) throw new Error('this browser has no WebGL 2');
  /** @type {ReturnType<typeof makeStage> | null} */
  let stage = null;
  let view = figure.view;
  // Until the first picture is drawn the empty frame says it is not ready.
  host.setAttribute('aria-busy', 'true');
  const ready = () => host.removeAttribute('aria-busy');
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    import('../../vendor/three/three.mjs').then((Three) => {
      stage = makeStage(Three, host, { ...figure, view });
      requestAnimationFrame(() => requestAnimationFrame(ready));
    }).catch((err) => { ready(); failed(err); });
  }, { rootMargin: NEAR });
  seen.observe(host);
  return {
    draw: () => stage?.draw(),
    look: (/** @type {number} */ az, /** @type {number} */ el) => { view = [az, el]; stage?.look(az, el); },
  };
}
/** @typedef {{ label: string, solid: () => Solid, view: [number, number], reach: number, sphere?: number }} Figure */
/** @param {any} T  Three.js @param {HTMLElement} host @param {Figure} figure */
function makeStage(T, host, { label, solid, view, reach, sphere = 1 }) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = /** @type {HTMLCanvasElement} */ (renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${label} Shift and the arrow keys turn it.`);
  canvas.tabIndex = 0;
  host.replaceChildren(canvas);
  const names = document.createElement('div');
  names.className = 'mv-stage-names';
  host.append(names);

  const world = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100), content = new T.Group();
  camera.up.set(0, 0, 1);
  world.add(content, new T.AmbientLight(0xffffff, 2.2));
  const lamp = new T.DirectionalLight(0xffffff, 1.4);
  world.add(lamp);
  const controls = new T.OrbitControls(camera, canvas);
  controls.enablePan = controls.enableZoom = false;
  controls.listenToKeyEvents(canvas);
  controls.keyRotateSpeed = 3;
  // A finger on the picture turns it whichever way it goes, and never scrolls the page.
  canvas.style.touchAction = 'none';

  let w = 0, h = 0, waiting = false;
  /** @type {Solid} */ let cur;
  const probe = host.appendChild(document.createElement('i'));
  probe.hidden = true;
  /** A token as a colour Three.js reads: the browser resolves var() and color-mix(). @param {string} token */
  function paint(token) {
    probe.style.color = `var(--${token})`;
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!c) return new T.Color(0x888888);
    c.fillStyle = getComputedStyle(probe).color;
    c.fillRect(0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    return new T.Color(`rgb(${r},${g},${b})`);
  }
  const at = (/** @type {V3} */ p) => new T.Vector3(...p);

  function clear() {
    content.traverse((/** @type {any} */ o) => { o.geometry?.dispose(); o.material?.dispose(); });
    content.clear();
  }
  function build() {
    clear();
    /** @type {Map<string, any>} */
    const paints = new Map();
    const color = (/** @type {string} */ t) => { if (!paints.has(t)) paints.set(t, paint(t)); return paints.get(t); };
    // See-through things are drawn after the rest and hide nothing behind them.
    const ball = new T.Mesh(new T.SphereGeometry(sphere, 48, 32), new T.MeshLambertMaterial({ color: color('blue'), transparent: true, opacity: 0.2, depthWrite: false }));
    ball.renderOrder = 2;
    content.add(ball);
    for (const f of cur.faces) {
      const g = new T.BufferGeometry(), v = f.corners.slice(1, -1).flatMap((c, i) => [f.corners[0], c, f.corners[i + 2]]);
      g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: color(f.color), transparent: true, opacity: f.opacity, side: T.DoubleSide, depthWrite: false }));
      m.renderOrder = 1;
      content.add(m);
    }
    for (const c of cur.curves) {
      if (c.points.length < 2) continue;
      const path = new T.CatmullRomCurve3(c.points.map(at));
      content.add(new T.Mesh(new T.TubeGeometry(path, c.points.length === 2 ? 1 : 2 * c.points.length, c.width, 8), new T.MeshBasicMaterial({ color: color(c.color) })));
    }
    for (const d of cur.dots) {
      const m = new T.Mesh(new T.SphereGeometry(d.r ?? reach * 0.028, 16, 12), new T.MeshBasicMaterial({ color: color(d.color) }));
      m.position.copy(at(d.p));
      content.add(m);
    }
    names.replaceChildren(...cur.dots.filter((d) => d.text).map((d) => {
      const el = document.createElement('div');
      el.className = 'JXGtext mv-point';
      el.textContent = d.text ?? '';
      el.style.color = accentText(d.color);
      el.dataset.dot = d.id;
      return el;
    }));
  }
  /** Names beside their points, off one another and off the curves where there is room, and kept in the picture. */
  function placeNames() {
    /** @type {{ x: number, y: number, w: number, h: number }[]} */
    const taken = [];
    const spots = cur.dots.map((d) => { const v = at(d.p).project(camera); return { d, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }; });
    const px = (/** @type {V3} */ p) => { const v = at(p).project(camera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; };
    const drawn = cur.curves.filter((c) => c.width > 0.01 && c.points.length > 1).flatMap((c) => (c.points.length > 2 ? c.points.map(px) : Array.from({ length: 13 }, (_, i) => px(/** @type {V3} */ (c.points[0].map((v, k) => v + (i / 12) * (c.points[1][k] - v)))))));
    for (const { d, x, y } of spots) {
      const el = /** @type {HTMLElement | null} */ (names.querySelector(`[data-dot="${d.id}"]`));
      if (!el) continue;
      const lw = el.offsetWidth, lh = el.offsetHeight, away = 9;
      const tries = [[away + lw / 2, 0], [-away - lw / 2, 0], [0, -away - lh / 2], [0, away + lh / 2], [away + lw / 2, -lh], [-away - lw / 2, -lh], [away + lw / 2, lh], [-away - lw / 2, lh]].map(([a, b]) => ({ x: x + a, y: y + b, w: lw, h: lh }));
      const hits = (/** @type {typeof tries[0]} */ r) => taken.filter((o) => Math.abs(o.x - r.x) < (o.w + r.w) / 2 && Math.abs(o.y - r.y) < (o.h + r.h) / 2).length * 10
        + spots.filter((s) => Math.abs(s.x - r.x) < r.w / 2 + 5 && Math.abs(s.y - r.y) < r.h / 2 + 5).length
        // A name nearer to another point than to its own reads as that point's.
        + spots.filter((s) => Math.hypot(s.x - x, s.y - y) > 1 && s.d.text && Math.hypot(s.x - r.x, s.y - r.y) < Math.hypot(x - r.x, y - r.y)).length * 3
        + Math.min(3, drawn.filter(([a, b]) => Math.abs(a - r.x) < r.w / 2 + 2 && Math.abs(b - r.y) < r.h / 2 + 2).length) * 0.5
        + (r.x - r.w / 2 < 0 || r.x + r.w / 2 > w || r.y - r.h / 2 < 0 || r.y + r.h / 2 > h ? 100 : 0);
      const best = tries.reduce((a, b) => (hits(b) < hits(a) ? b : a));
      taken.push(best);
      el.style.left = `${best.x}px`;
      el.style.top = `${best.y}px`;
    }
  }
  function render() {
    waiting = false;
    if (!w || !h) return;
    lamp.position.copy(camera.position);
    renderer.render(world, camera);
    placeNames();
  }
  const later = () => { if (!waiting) { waiting = true; requestAnimationFrame(render); } };
  function fit() {
    w = host.clientWidth; h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const k = Math.min(w, h);
    camera.left = (-reach * w) / k; camera.right = (reach * w) / k;
    camera.top = (reach * h) / k; camera.bottom = (-reach * h) / k;
    camera.updateProjectionMatrix();
    later();
  }
  function draw() { cur = solid(); build(); later(); }
  /** @param {number} az @param {number} el */
  function look(az, el) {
    const a = (az * Math.PI) / 180, e = (Math.min(89.9, Math.max(-89.9, el)) * Math.PI) / 180;
    camera.position.set(20 * Math.cos(e) * Math.cos(a), 20 * Math.cos(e) * Math.sin(a), 20 * Math.sin(e));
    controls.update();
    later();
  }
  controls.addEventListener('change', later);
  new ResizeObserver(fit).observe(host);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });
  document.fonts?.ready.then(later);
  look(...view);
  draw();
  fit();
  return { draw, look };
}
