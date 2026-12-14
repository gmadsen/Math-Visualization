// ABOUTME: The curvature-heatmap widget (differential-geometry w-khm) on Three.js: a vertex-coloured mesh rotated
// ABOUTME: with OrbitControls, wrapped in MVTeach.commit (find where K < 0 on a grey surface, then reveal the colours).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const { SURF, sample } = window.KH;
const host = document.getElementById('kh-view');
const pick = document.getElementById('kh-pick');
const out = document.getElementById('kh-out');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
// The canvas is transparent: the figure's background is the host's CSS
// var(--inset), so it follows the theme without a redraw.
renderer.setClearColor(0x000000, 0);
host.prepend(renderer.domElement);
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', 'Gaussian curvature heatmap; Shift and the arrow keys rotate it, Enter picks the point under the centre cross');
renderer.domElement.tabIndex = 0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 100);
// z is up in the widget's parametrisations.
camera.up.set(0, 0, 1);
const HOME = new THREE.Vector3(5.2, -4.0, 3.4);
camera.position.copy(HOME);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.enableZoom = false;
controls.enableDamping = false;
// Shift + arrow keys rotate (plain arrows pan, which is switched off).
controls.listenToKeyEvents(renderer.domElement);
controls.keyRotateSpeed = 2;

const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const grey = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const wireMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 });
let mesh = null, wire = null, Kabs = 1, current = null;

function curvColor(K, c) {
  // The original's diverging scale (js/page-helpers-3d.js curvColor): pink, white, green.
  const k = Math.max(-1, Math.min(1, K)), t = Math.abs(k);
  const [r, g, b] = k >= 0 ? [131, 193, 103] : [224, 122, 95];
  c.setRGB((255 * (1 - t) + r * t) / 255, (255 * (1 - t) + g * t) / 255, (255 * (1 - t) + b * t) / 255, THREE.SRGBColorSpace);
}

function build() {
  const key = pick.value, NU = 48, NV = 72;
  const s = sample(key, NU, NV);
  Kabs = s.Kabs;
  const pos = new Float32Array(s.verts.length * 3), col = new Float32Array(s.verts.length * 3), c = new THREE.Color();
  s.verts.forEach((v, i) => { pos.set(v.P, 3 * i); curvColor(v.K / Kabs, c); col.set([c.r, c.g, c.b], 3 * i); });
  const idx = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  if (mesh) { scene.remove(mesh, wire); mesh.geometry.dispose(); wire.geometry.dispose(); }
  mesh = new THREE.Mesh(geo, current && !current.revealed ? grey : material);
  mesh.userData.verts = s.verts;
  // A coarser grid of lines, as the original draws its quads' edges.
  const lines = [];
  const at = (i, j) => s.verts[i * (NV + 1) + j].P;
  for (let i = 0; i <= NU; i += 2) for (let j = 0; j < NV; j += 2) lines.push(...at(i, j), ...at(i, j + 2 > NV ? NV : j + 2));
  for (let j = 0; j <= NV; j += 2) for (let i = 0; i < NU; i += 2) lines.push(...at(i, j), ...at(i + 2 > NU ? NU : i + 2, j));
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  wire = new THREE.LineSegments(lg, wireMat);
  scene.add(mesh, wire);
  // Frame the surface: keep the camera's direction, set its distance from the bounding sphere.
  const r = geo.boundingSphere.radius, ctr = geo.boundingSphere.center;
  controls.target.copy(ctr);
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(ctr).addScaledVector(dir, r / Math.sin(THREE.MathUtils.degToRad(15)) * 1.05);
  controls.update();
  readout();
}

function theme() {
  wireMat.color.set(window.Lab.color('--line'));
  marker.material.color.set(window.Lab.color('--yellow'));
  grey.color.set(window.Lab.color('--panel2'));
  render();
}

function readout() {
  const S = SURF[pick.value];
  out.textContent = `${S.label}\nmax |K| on the mesh: ${Kabs.toFixed(4)}`;
}

function resize() {
  const w = host.clientWidth, h = Math.round(w * 0.75);
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  render();
}
function render() { renderer.render(scene, camera); }

// The surface point under a screen point (normalised device coordinates; the centre cross is (0, 0)).
const ray = new THREE.Raycaster();
let chosen = null;
function aimed(ndc) {
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(mesh)[0];
  if (!hit) return null;
  const vs = mesh.userData.verts, f = hit.face;
  const d = (v) => hit.point.distanceTo(new THREE.Vector3(...v.P));
  return [f.a, f.b, f.c].map((i) => vs[i]).sort((p, q) => d(p) - d(q))[0];
}

controls.addEventListener('change', render);
// The answer is a point on the surface: a click or tap that did not rotate picks it; Enter picks the point under
// the centre cross (the keyboard path, after Shift + arrows).
function choosePoint(ndc) {
  const v = aimed(ndc);
  if (!v || !current || current.revealed) return;
  chosen = v;
  marker.position.set(...v.P); marker.visible = true; render();
  current.commit(v);
}
const marker = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial());
marker.visible = false;
scene.add(marker);
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
  const r = renderer.domElement.getBoundingClientRect();
  choosePoint(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1));
});
renderer.domElement.addEventListener('keydown', (e) => { if (e.key === 'Enter') choosePoint(new THREE.Vector2(0, 0)); });
pick.addEventListener('change', () => { build(); if (current) current.reset(); render(); });
window.Lab.onTheme(theme);
new ResizeObserver(resize).observe(host);

// Teaching hook. Reads the figure (camera + raycast), hears it (the
// controls' 'end' event) and sets it (camera home and grey material on
// "ask again"); OrbitControls needed nothing patched.
current = window.MVTeach.commit('#kh-teach', {
  prompt: 'The colours are hidden. Pick a point where you think K < 0, then check.',
  commitHint: 'Drag to rotate; click or tap the surface to pick a point (keyboard: Shift + arrows rotate, Enter picks the point under the cross).',
  describe: (v) => `You chose the point (u, v) = (${v.u.toFixed(2)}, ${v.v.toFixed(2)}).`,
  // The answer is K at the reader's point, evaluated from the surface's curvature function when revealed.
  answer: () => chosen && { ...chosen, K: SURF[pick.value].K(chosen.u, chosen.v) },
  same: (a, mine) => !!a && a.K < 0 && mine && mine.K < 0,
  explain: (a) => a ? `At your point K = ${a.K.toFixed(3)} (${a.K < 0 ? 'negative' : a.K > 0 ? 'positive' : 'zero'}). The colours now show the sign everywhere: pink K < 0, white K = 0, green K > 0.`
    : 'That point is no longer on the surface in this view: pick again.',
  onReveal: () => { mesh.material = material; render(); },
  onHide: () => { mesh.material = grey; marker.visible = false; chosen = null; camera.position.copy(HOME); build(); render(); },
});
build();
theme();
resize();
