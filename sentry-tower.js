// Sentry Tower product page: pure black hero, scroll story, and a click-driven interactive view.
// One WebGL scene drives both. Rendered from the design model.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// use cases: one item open at a time (works before the 3D model finishes loading).
// On big screens the section pins to the full screen and scrolling walks through the items, one by one.
const usesEl = document.querySelector('.uses');
const useItems = [...document.querySelectorAll('.use')];
const PIN = matchMedia('(min-height: 520px)');
let useCur = 0;
function openUse(i) {
  useCur = i;
  useItems.forEach((x, k) => { x.classList.toggle('open', k === i); x.firstElementChild.setAttribute('aria-expanded', String(k === i)); });
}
function usesSpan() { return usesEl.offsetHeight - innerHeight; }
function usesScroll() {
  if (!PIN.matches) return;
  const p = Math.min(.999, Math.max(0, -usesEl.getBoundingClientRect().top / usesSpan()));
  const i = Math.floor(p * useItems.length);
  if (i !== useCur) openUse(i);
}
function usesMode() { usesEl.classList.toggle('pinned', PIN.matches); usesEl.style.setProperty('--n', useItems.length); usesScroll(); }
useItems.forEach((li, i) => li.firstElementChild.addEventListener('click', () => {
  if (PIN.matches) {
    const top = usesEl.getBoundingClientRect().top + scrollY + (i + .5) / useItems.length * usesSpan();
    scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } else if (li.classList.contains('open')) { li.classList.remove('open'); li.firstElementChild.setAttribute('aria-expanded', 'false'); useCur = -1; }
  else openUse(i);
}));
addEventListener('scroll', usesScroll, { passive: true });
PIN.addEventListener('change', usesMode);
usesMode();

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

// hero buttons: shrink back and fade out over the first part of the scroll, return at the top
const heroCta = document.querySelector('.hero-cta');
function heroCtaFade() {
  if (!heroCta) return;
  const t = Math.min(1, Math.max(0, scrollY / (innerHeight * .28)));
  const cta = heroCta.firstElementChild;
  cta.style.opacity = String(1 - t);
  cta.style.transform = REDUCE ? '' : `translateY(${t * 16}px)`;
  heroCta.classList.toggle('gone', t > .9);
}
addEventListener('scroll', heroCtaFade, { passive: true });
heroCtaFade();
const MOBILE = matchMedia('(max-width: 720px)').matches;
const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ---------- renderer, scene, light ----------
const canvas = document.getElementById('stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  document.body.classList.add('no-webgl');
  document.getElementById('loader').innerHTML = '<p style="max-width:32em;text-align:center;line-height:1.5">The 3D model needs WebGL, which this browser has turned off.</p>';
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

const key = new THREE.DirectionalLight(0xfff3e6, 2.6);
key.position.set(7, 13, 5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 9, bottom: -2, near: 1, far: 40 });
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
scene.add(key);
const rimA = new THREE.DirectionalLight(0xdfe8ff, 3.2); rimA.position.set(-9, 7, -8); scene.add(rimA);
const rimB = new THREE.DirectionalLight(0xffe6d2, 2.0); rimB.position.set(9, 4, -10); scene.add(rimB);
const fill = new THREE.HemisphereLight(0xdfe6ee, 0x0b0c0e, 0.35); scene.add(fill);

// soft floor: shadow catcher + a faint radial pool of light
const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.ShadowMaterial({ opacity: 0.35 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);


// ---------- materials (from marketing/materials.json, proposed finish) ----------
const srgb = (r, g, b) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
const powder = (rgb, rough) => new THREE.MeshPhysicalMaterial({ color: srgb(...rgb), roughness: rough, metalness: 0.15, clearcoat: 0.15, clearcoatRoughness: 0.5 });
const metal = (rgb, rough) => new THREE.MeshPhysicalMaterial({ color: srgb(...rgb), roughness: rough, metalness: 1 });
const plastic = (rgb, rough) => new THREE.MeshPhysicalMaterial({ color: srgb(...rgb), roughness: rough, metalness: 0 });
const MATS = {
  graphite_mast: powder([68, 71, 76], .4), graphite_head: powder([62, 65, 70], .52), graphite_base: powder([48, 50, 54], .55),
  graphite_box: powder([50, 52, 55], .66), graphite_frame: powder([68, 70, 74], .46), graphite_dark: powder([47, 49, 53], .5),
  box_graphite: powder([60, 62, 66], .42), box_warmgrey: powder([196, 192, 184], .45),
  titanium_satin: metal([176, 170, 162], .3), anodised_frame: metal([44, 46, 50], .32),
  signal_orange: powder([210, 210, 206], .4),
  dome_charcoal: powder([40, 42, 46], .5), dome_inner: plastic([20, 21, 23], .6),
  dome_silver: new THREE.MeshPhysicalMaterial({ color: srgb(168, 171, 176), metalness: .55, roughness: .3, clearcoat: .3 }), dome_black: plastic([14, 15, 17], .45), window_black: new THREE.MeshPhysicalMaterial({ color: srgb(4, 4, 6), roughness: .04, clearcoat: 1 }),
  camera_ball: new THREE.MeshPhysicalMaterial({ color: srgb(40, 42, 45), roughness: .35, clearcoat: .4 }),
  smoked_glass: new THREE.MeshPhysicalMaterial({ color: srgb(150, 153, 160), roughness: .03, metalness: 0, transmission: .94, ior: 1.49, thickness: .004, transparent: true, opacity: 1, envMapIntensity: 1.4, specularIntensity: 1 }),
  lens_glass: new THREE.MeshPhysicalMaterial({ color: srgb(6, 9, 20), roughness: .02, iridescence: .8, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 420], clearcoat: 1 }),
  germanium: new THREE.MeshPhysicalMaterial({ color: srgb(34, 28, 34), roughness: .1, metalness: .6, iridescence: .7, iridescenceIOR: 2, iridescenceThicknessRange: [450, 560] }),
  laser_window: new THREE.MeshPhysicalMaterial({ color: srgb(44, 8, 10), roughness: .05, clearcoat: 1 }),
  strobe_lens: new THREE.MeshPhysicalMaterial({ color: srgb(236, 236, 232), roughness: .15, transmission: .5, thickness: .01, emissive: srgb(255, 255, 255), emissiveIntensity: 0.05 }),
  solar_cells: new THREE.MeshPhysicalMaterial({ color: srgb(8, 12, 28), roughness: .22, metalness: .2, clearcoat: 1, clearcoatRoughness: .02 }),
  cell_lines: metal([150, 153, 160], .35), panel_back: plastic([20, 21, 23], .55),
  cable_clean: plastic([24, 25, 27], .42), black_rubber: plastic([17, 17, 18], .78), black_plastic: plastic([22, 23, 25], .48),
};
for (const m of Object.values(MATS)) m.envMapIntensity ??= 1;

// ---------- load the tower ----------
const loaderEl = document.getElementById('loader');
const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); // quantized + meshopt-compressed: about 3 MB instead of 11 MB
const san = n => THREE.PropertyBinding.sanitizeNodeName(n);

const [gltf, JOINTS] = await Promise.all([
  gltfLoader.loadAsync('3d/tower.glb', e => { if (e.total) loaderEl.querySelector('i').style.width = (100 * e.loaded / e.total) + '%'; }),
  fetch('3d/joints.json').then(r => r.json()),
]);
const tower = gltf.scene;
// glTF exporter made it Y-up already; Blender units are metres
tower.traverse(o => {
  if (!o.isMesh) return;
  const name = o.material?.name?.replace(/\.\d+$/, '');
  if (MATS[name]) o.material = MATS[name];
  const glass = name === 'smoked_glass' || name === 'strobe_lens';
  o.castShadow = !glass; o.receiveShadow = !glass;
});
scene.add(tower);
tower.updateMatrixWorld(true);

// ---------- rig from joints.json (Blender Z-up mm -> three Y-up m) ----------
const toThree = v => new THREE.Vector3(v[0], v[2], -v[1]);
const rig = {};
for (const j of JOINTS.joints) {
  const node3d = tower.getObjectByName(san('Drive ' + j.name));
  if (!node3d) continue;
  const pq = new THREE.Quaternion(); node3d.parent.getWorldQuaternion(pq);
  const axis = toThree(j.direction).normalize().applyQuaternion(pq.invert());
  rig[j.name] = { node3d, kind: j.kind, axis, p0: node3d.position.clone(), q0: node3d.quaternion.clone(), range: j.range };
}
const _q = new THREE.Quaternion();
function setJoint(name, v) { // mm or degrees, as in joints.json
  const r = rig[name]; if (!r) return;
  if (r.kind === 'slide') r.node3d.position.copy(r.p0).addScaledVector(r.axis, v / 1000);
  else r.node3d.quaternion.copy(_q.setFromAxisAngle(r.axis, v * D2R)).multiply(r.q0);
}
const strobeMeshes = []; tower.traverse(o => { if (o.isMesh && o.material === MATS.strobe_lens) strobeMeshes.push(o); });
const strobeLight = new THREE.PointLight(0xffffff, 0, 6, 2);
if (strobeMeshes[0]) { const b = new THREE.Box3().setFromObject(strobeMeshes[0]); b.getCenter(strobeLight.position); }
const strobeY0 = strobeLight.position.y; // strobe rides on section 3
scene.add(strobeLight);

// pose: mast 0..1 (1 = up), dome pans in degrees, strobe 0..1
const pose = { mast: 1, pan1: 0, pan2: 0, tilt: 0, strobe: 0 };
function applyPose() {
  const m = clamp(pose.mast, 0, 1);
  setJoint('Mast section 2', (m - 1) * 1380);
  setJoint('Mast section 3', (m - 1) * 2455);
  setJoint('Cable sheave', (m - 1) * 1227.5);
  setJoint('Dome 1 pan', pose.pan1); setJoint('Dome 2 pan', pose.pan2);
  setJoint('Dome 1 tilt', pose.tilt); setJoint('Dome 2 tilt', pose.tilt);
  MATS.strobe_lens.emissiveIntensity = 0.05 + pose.strobe * 6;
  strobeLight.intensity = pose.strobe * 25;
  strobeLight.position.y = strobeY0 + (m - 1) * 2.455;
}
const headY = () => 7.16 + (clamp(pose.mast, 0, 1) - 1) * 2.455;

// world points for hotspots
const centerOf = (match) => { const b = new THREE.Box3(); tower.traverse(o => { if (o.isMesh && match({ name: o.name + ' ' + (o.parent?.name || ''), material: o.material })) b.expandByObject(o); }); return b.isEmpty() ? null : b.getCenter(new THREE.Vector3()); };
const P = {
  solar: centerOf(o => /Solar_panel_1/.test(o.name) || o.material === MATS.solar_cells),
  box: centerOf(o => /Box_shell/.test(o.name)),
  clamp: centerOf(o => o.material === MATS.signal_orange),
  base: centerOf(o => /Tub/.test(o.name)),
};

// ---------- camera: target + spherical (az, el, dist) + horizontal frame shift ----------
const PORTRAIT = () => camera.aspect < 0.8;
function camPos(v) {
  const el = v.el * D2R, az = v.az * D2R;
  return new THREE.Vector3(v.tx + v.d * Math.cos(el) * Math.sin(az), v.ty + v.d * Math.sin(el), v.tz + v.d * Math.cos(el) * Math.cos(az));
}
function frameShift(shift) {
  const w = innerWidth, h = innerHeight;
  if (shift) shift = Math.sign(shift) * Math.max(Math.abs(shift), Math.min(0.3, 250 / w)); // narrower windows push the tower further from the text
  if (shift) camera.setViewOffset(w, h, shift * w, 0, w, h); else camera.clearViewOffset();
}
function placeCamera(v) {
  v = { ...v };
  if (PORTRAIT()) { const wide = v.d >= 12, k = wide ? 1.25 : 1.75; v.d *= k; v.ty -= v.d * (wide ? 0.035 : 0.1); v.shift = 0; } // wide shots sit lower, under the site header
  camera.position.copy(camPos(v));
  camera.lookAt(v.tx, v.ty, v.tz);
  frameShift(v.shift);
}

// ---------- features: one list drives the rings, the interactive panel and the camera stops ----------
const FEATURES = [
  { id: 'sensors', name: 'Day and Thermal Cameras', body: 'Two cameras detect, classify and track people and vehicles across the whole site, day or night.', note: 'Person at 1 km. Vehicle at 3 km.',
    at: () => new THREE.Vector3(0.16, headY() - 0.02, -0.16), view: { ty: 7.0, az: 140, el: 5, d: 4.4 }, act: 'domes' },
  { id: 'deter', name: 'Active Deterrence', body: 'Light, siren and live voice turn an intruder away before a guard has to. Nothing that can harm.', note: 'Every warning is recorded.',
    at: () => strobeLight.position.clone(), view: { ty: 5.9, az: 40, el: 4, d: 5.6 }, act: 'strobe' },
  { id: 'mast', name: 'Elevated Coverage', body: 'The mast raises the cameras seven metres up for a full-circle view over fences and terrain, and lowers again to travel.', note: '',
    at: () => P.clamp && pose.mast > .98 ? new THREE.Vector3(0.12, P.clamp.y, -0.12) : null, view: { ty: 3.9, az: 125, el: 4, d: 18 }, act: 'mast' },
  { id: 'power', name: 'Infrastructure Free', body: 'Solar and battery run it around the clock. No grid, no fuel, no cables to lay.', note: '',
    at: () => P.solar && new THREE.Vector3(0.15, P.solar.y + 0.05, -0.65), view: { ty: 3.5, az: 55, el: 24, d: 6.8 }, act: null },
  { id: 'box', name: 'AI at the Edge', body: 'Detection and tracking run on the tower itself, in real time. Your team gets alerts to act on, not hours of video to watch.', note: '',
    at: () => P.box && new THREE.Vector3(P.box.x - 0.2, P.box.y + 0.05, P.box.z), view: { ty: 3.0, az: 285, el: 8, d: 4.8 }, act: null },
  { id: 'base', name: 'Deployed in Hours', body: 'Arrives on one truck and stands on its own weighted base. No digging, no concrete, and it moves when your operation does.', note: '',
    at: () => P.base && new THREE.Vector3(-1.1, 0.75, -1.1), view: { ty: 1.0, az: 135, el: 13, d: 12 }, act: null },
];
const OVERVIEW = { ty: 3.9, az: 145, el: 5, d: 20 };

// ---------- scroll story ----------
const S = MOBILE ? 0 : 1;
const KF = [
  { ch: 'hero', at: .0, tx: 0, ty: 3.75, az: 145, el: 3, d: 19.5, shift: 0, mast: 1, pan: 0, strobe: 0, rings: 1 },
  { ch: 'hero', at: .6, tx: 0, ty: 3.9, az: 152, el: 4, d: 19.5, shift: 0, mast: 1, pan: 0, strobe: 0, rings: 1 },
  { ch: 'sensors', at: .5, tx: 0, ty: 7.1, az: 150, el: 9, d: 3.9, shift: .17 * S, mast: 1, pan: 1, strobe: 0, rings: 0 },
  { ch: 'deter', at: .5, tx: 0, ty: 6.35, az: 40, el: 4, d: 7, shift: -.17 * S, mast: 1, pan: 0, strobe: 1, rings: 0 },
  { ch: 'mast', at: .2, tx: 0, ty: 3.4, az: 110, el: 3, d: 18, shift: .2 * S, mast: 0, pan: 0, strobe: 0, rings: 0 },
  { ch: 'mast', at: .8, tx: 0, ty: 4.0, az: 125, el: 4, d: 19, shift: .2 * S, mast: 1, pan: 0, strobe: 0, rings: 0 },
  { ch: 'power', at: .5, tx: 0, ty: 3.3, az: 60, el: 22, d: 8.2, shift: -.2 * S, mast: 1, pan: 0, strobe: 0, rings: 0 },
  { ch: 'base', at: .5, tx: 0, ty: .8, az: 160, el: 17, d: 9.5, shift: .21 * S, mast: 1, pan: 0, strobe: 0, rings: 0 },
  { ch: 'outro', at: .6, tx: 0, ty: 1.2, az: 215, el: 5, d: 30, shift: .2 * S, mast: 1, pan: 0, strobe: 0, rings: 0 },
];
const anchorsEl = Object.fromEntries([...document.querySelectorAll('[data-chapter]')].map(el => [el.dataset.chapter, el]));
let anchors = [];
function measure() {
  anchors = KF.map(k => { const el = anchorsEl[k.ch]; return el.getBoundingClientRect().top + scrollY + k.at * el.offsetHeight - (k.ch === 'hero' ? 0 : innerHeight * 0.5); });
  anchors[0] = 0;
}
function storyState(y) {
  let i = 0; while (i < KF.length - 2 && y > anchors[i + 1]) i++;
  const t = clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1);
  const e = smooth(t), a = KF[i], b = KF[i + 1], out = { tz: 0 };
  for (const k of ['tx', 'ty', 'az', 'el', 'd', 'shift', 'mast', 'pan', 'strobe', 'rings']) out[k] = lerp(a[k], b[k], e);
  out.ch = t < .5 ? a.ch : b.ch;
  return out;
}
const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0.35, rootMargin: innerWidth > 760 ? '-18% 0px -18% 0px' : '0px' });
document.querySelectorAll('.card').forEach(c => io.observe(c));

// ---------- rings on the model ----------
const ringsEl = document.getElementById('rings');
FEATURES.forEach((f, i) => {
  const b = document.createElement('button');
  b.className = 'ring'; b.setAttribute('aria-label', f.name);
  const l = document.createElement('span'); l.className = 'lbl'; l.textContent = f.name; b.appendChild(l);
  b.addEventListener('click', () => { if (!ixOpen) openIx(i); else select(i); });
  ringsEl.appendChild(b); f.ring = b;
});
const _r = new THREE.Vector3(), _cd = new THREE.Vector3();
function updateRings(visible) {
  _cd.copy(camera.position).setY(0).normalize();
  for (const f of FEATURES) {
    const p = f.at();
    let hide = !p || visible <= 0.02;
    if (p) {
      _r.copy(p).setY(0);
      if (_r.length() > .25 && _r.normalize().dot(_cd) < -0.2) hide = true; // on the far side of the mast
      const s = p.clone().project(camera);
      if (s.z > 1 || Math.abs(s.x) > 1.02 || Math.abs(s.y) > 1.02) hide = true;
      f.ring.style.transform = `translate(${(s.x + 1) / 2 * innerWidth}px, ${(1 - s.y) / 2 * innerHeight}px)`;
    }
    f.ring.classList.toggle('off', hide);
    f.ring.style.opacity = hide ? '' : visible;
  }
}

// ---------- interactive view ----------
const ix = document.getElementById('ix');
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, {
  enabled: false, enablePan: false, enableDamping: true, dampingFactor: 0.08, rotateSpeed: 0.55, zoomSpeed: 0.8,
  minDistance: 2.8, maxDistance: 26,
  minPolarAngle: 28 * D2R,   // never straight down from above
  maxPolarAngle: 91 * D2R,   // never from underneath: stops at eye level with the ground
  autoRotateSpeed: 0.45,
});
const acc = document.getElementById('acc');
FEATURES.forEach((f, i) => {
  const li = document.createElement('li');
  const h = document.createElement('button'); h.className = 'head'; h.setAttribute('aria-expanded', 'false');
  const n = document.createElement('span'); n.textContent = String(i + 1).padStart(2, '0');
  const t = document.createElement('span'); t.textContent = f.name;
  const pm = document.createElement('span'); pm.className = 'pm'; pm.textContent = '+';
  h.append(n, t, pm);
  const body = document.createElement('div'); body.className = 'body';
  const inner = document.createElement('div'); const p = document.createElement('p'); p.textContent = f.body; inner.appendChild(p);
  if (f.note) { const s = document.createElement('small'); s.textContent = f.note; inner.appendChild(s); }
  body.appendChild(inner);
  li.append(h, body); acc.appendChild(li); f.li = li; f.head = h; f.pm = pm;
  h.addEventListener('click', () => select(cur === i ? -1 : i));
});

let ixOpen = false, cur = -1, lastInput = 0, fly = null;
const IXSHIFT = () => (PORTRAIT() ? 0 : 0.2); // model sits left of the panel
function sphericalNow() {
  const off = camera.position.clone().sub(controls.target);
  const d = off.length();
  return { ty: controls.target.y, d, az: Math.atan2(off.x, off.z) / D2R, el: Math.asin(clamp(off.y / d, -1, 1)) / D2R };
}
function flyTo(v, dur = 1600) {
  const from = sphericalNow();
  let to = { ...v };
  if (PORTRAIT()) { to.d *= 1.6; to.ty -= to.d * 0.085; } // subject in the upper half, above the panel
  let daz = ((to.az - from.az) % 360 + 540) % 360 - 180; // shortest way round
  fly = { t0: performance.now(), dur: REDUCE ? 1 : dur, from, to: { ...to, az: from.az + daz } };
}
const act = { mastTarget: 1, mastBackAt: 0, sweepUntil: 0, sweepStart: 0, strobeUntil: 0 };
function runAction(a) {
  const now = performance.now();
  if (a === 'domes') { act.sweepStart = now + 900; act.sweepUntil = now + 7900; }
  if (a === 'strobe') act.strobeUntil = now + 4200;
  if (a === 'mast') { act.mastTarget = 0; act.mastBackAt = now + 4600; }
}
function select(i) {
  cur = i; lastInput = performance.now();
  FEATURES.forEach((f, k) => {
    const on = k === i;
    f.li.classList.toggle('open', on); f.head.setAttribute('aria-expanded', on); f.pm.textContent = on ? '−' : '+';
    f.ring.classList.toggle('on', on);
  });
  if (i < 0) { flyTo(OVERVIEW); return; }
  flyTo(FEATURES[i].view); runAction(FEATURES[i].act);
  if (PORTRAIT()) FEATURES[i].li.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' });
}
function openIx(i = -1) {
  ixOpen = true; ix.hidden = false; document.body.classList.add('ix-open');
  controls.target.set(view.tx, view.ty, view.tz); controls.enabled = true;
  frameShift(IXSHIFT()); controls.update();
  lastInput = performance.now();
  select(i);
  document.getElementById('ix-close').focus({ preventScroll: true });
}
function closeIx() {
  ixOpen = false; ix.hidden = true; document.body.classList.remove('ix-open');
  controls.enabled = false; controls.autoRotate = false; fly = null;
  FEATURES.forEach(f => f.ring.classList.remove('on'));
  act.mastTarget = 1; act.sweepUntil = 0; act.strobeUntil = 0;
}
document.querySelectorAll('[data-launch]').forEach(b => b.addEventListener('click', () => openIx(-1)));
document.getElementById('ix-close').addEventListener('click', closeIx);
document.getElementById('prev').addEventListener('click', () => select(cur <= 0 ? FEATURES.length - 1 : cur - 1));
document.getElementById('next').addEventListener('click', () => select(cur >= FEATURES.length - 1 ? 0 : cur + 1));
addEventListener('keydown', e => {
  if (!ixOpen) return;
  if (e.key === 'Escape') closeIx();
  if (e.key === 'ArrowRight') document.getElementById('next').click();
  if (e.key === 'ArrowLeft') document.getElementById('prev').click();
});
['pointerdown', 'wheel', 'touchstart'].forEach(ev => canvas.addEventListener(ev, () => {
  lastInput = performance.now(); controls.autoRotate = false; fly = null;
  document.querySelector('.ix-hint').style.opacity = 0;
}, { passive: true }));

// ---------- loop ----------
const view = { tx: 0, ty: 3.9, tz: 0, az: 145, el: 4, d: 19.5, shift: 0 };
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); measure();
  if (ixOpen) frameShift(IXSHIFT());
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
function frame() {
  const now = performance.now(), t = clock.getElapsedTime();
  if (!ixOpen) {
    const s = storyState(scrollY);
    Object.assign(view, s);
    if (!REDUCE) view.az += Math.sin(t * 0.12) * 4 + (s.ch === 'outro' ? t * 2 % 360 : 0);
    pose.mast = s.mast;
    pose.pan1 = REDUCE ? 0 : s.pan * Math.sin(t * 0.45) * 55;
    pose.pan2 = REDUCE ? 0 : -s.pan * Math.sin(t * 0.45 + 1) * 55;
    pose.tilt = s.pan * 8;
    pose.strobe = s.strobe * (REDUCE ? .4 : (0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 0.75)) ** 3);
    placeCamera(view);
    applyPose();
    updateRings(s.rings);
  } else {
    if (act.mastBackAt && now > act.mastBackAt) { act.mastTarget = 1; act.mastBackAt = 0; }
    pose.mast = clamp(pose.mast + clamp(act.mastTarget - pose.mast, -1 / 160, 1 / 160) * (REDUCE ? 20 : 1), 0, 1);
    if (now > act.sweepStart && now < act.sweepUntil) {
      const k = (now - act.sweepStart) / (act.sweepUntil - act.sweepStart), env = Math.sin(Math.PI * k);
      pose.pan1 = env * Math.sin(k * Math.PI * 3) * 70; pose.pan2 = -env * Math.sin(k * Math.PI * 3 + .8) * 70; pose.tilt = env * 10;
    } else { pose.pan1 *= .9; pose.pan2 *= .9; pose.tilt *= .9; }
    pose.strobe = now < act.strobeUntil ? (REDUCE ? .5 : (0.5 + 0.5 * Math.sin(now / 1000 * Math.PI * 2 * 1.2)) ** 3) : pose.strobe * .85;
    if (fly) {
      const k = easeIO(clamp((now - fly.t0) / fly.dur, 0, 1)), a = fly.from, b = fly.to;
      const v = { tx: 0, tz: 0, ty: lerp(a.ty, b.ty, k), az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k), d: lerp(a.d, b.d, k) };
      controls.target.set(0, v.ty, 0);
      camera.position.copy(camPos(v));
      if (k >= 1) fly = null;
    }
    controls.autoRotate = !REDUCE && !fly && now - lastInput > 9000;
    controls.update();
    if (camera.position.y < 0.3) camera.position.y = 0.3;
    applyPose();
    updateRings(1);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
applyPose(); measure();
loaderEl.classList.add('done');
document.body.classList.remove('loading');
requestAnimationFrame(frame);
window.__tower = { scene, camera, pose, rig, view, P, FEATURES, select, openIx };
