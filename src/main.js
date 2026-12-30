import './style.css';
import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const gbp = n => '£' + n.toLocaleString('en-GB');

/* ---------- Three.js light tunnel ---------- */
const canvas = $('#tunnel');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b0907, 8, 60);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 100);
camera.position.set(0, 1.4, 6);

const STREAKS = 220;
const geo = new THREE.BoxGeometry(0.035, 0.035, 1);
const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
const streaks = new THREE.InstancedMesh(geo, mat, STREAKS);
const palette = [new THREE.Color(0xff6a00), new THREE.Color(0xffb347), new THREE.Color(0xff3d00), new THREE.Color(0xfff1d6)];
const data = [];
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
for (let i = 0; i < STREAKS; i++) {
  const side = Math.random() < 0.5 ? -1 : 1;
  const d = {
    x: side * (2.2 + Math.random() * 6), y: -0.6 + Math.random() * 4.5,
    z: -60 + Math.random() * 66, len: 1.5 + Math.random() * 5, v: 0.6 + Math.random() * 0.8,
  };
  data.push(d);
  streaks.setColorAt(i, palette[i % palette.length]);
}
scene.add(streaks);

const grid = new THREE.GridHelper(120, 60, 0xff6a00, 0x3a1d08);
grid.position.y = -1.2;
grid.material.transparent = true; grid.material.opacity = 0.55;
scene.add(grid);

let speed = 1, target = 1, lastY = scrollY, mouseX = 0, mouseY = 0, visible = true;
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  speed += (target - speed) * 0.06;
  target += (1 - target) * 0.04;
  for (let i = 0; i < STREAKS; i++) {
    const d = data[i];
    d.z += d.v * speed * dt * 22;
    if (d.z > 8) d.z = -60;
    p.set(d.x, d.y, d.z); s.set(1, 1, d.len * (0.6 + speed * 0.5));
    m.compose(p, q, s); streaks.setMatrixAt(i, m);
  }
  streaks.instanceMatrix.needsUpdate = true;
  grid.position.z = (grid.position.z + speed * dt * 14) % 2;
  camera.position.x += (mouseX * 0.6 - camera.position.x) * 0.05;
  camera.position.y += (1.4 - mouseY * 0.3 - camera.position.y) * 0.05;
  camera.lookAt(0, 0.6, -10);
  renderer.render(scene, camera);
}
if (reduce) { renderer.render(scene, camera); } else tick();

/* ---------- hero car: mouse tilt, float, scroll drive ---------- */
const heroCar = $('#heroCar');
addEventListener('pointermove', e => {
  mouseX = e.clientX / innerWidth * 2 - 1; mouseY = e.clientY / innerHeight * 2 - 1;
});
function onScroll() {
  const y = scrollY;
  target = Math.min(6, 1 + Math.abs(y - lastY) * 0.08);
  lastY = y;
  $('#nav').classList.toggle('solid', y > 30);
  const h = innerHeight, k = Math.min(1, y / h);
  if (!reduce) heroCar.style.setProperty('--drive', k.toFixed(3));
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
(function carLoop() {
  if (!reduce) {
    heroCar.style.setProperty('--rx', (mouseY * -6).toFixed(2) + 'deg');
    heroCar.style.setProperty('--ry', (mouseX * 10).toFixed(2) + 'deg');
  }
  requestAnimationFrame(carLoop);
})();

/* ---------- count-up stats + reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  e.target.querySelectorAll('[data-count]').forEach(el => {
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now();
    if (reduce) return;
    const step = t => { const k = Math.min(1, (t - t0) / 1400); el.textContent = (end * (1 - Math.pow(1 - k, 3))).toFixed(dec); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  io.unobserve(e.target);
}), { threshold: 0.25 });
document.querySelectorAll('.stats, .bars, .card, .shot, .mini, .qs details').forEach(el => io.observe(el));

/* tilt on photos */
document.querySelectorAll('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--tx', ((e.clientY - r.top) / r.height - 0.5) * -8 + 'deg');
    el.style.setProperty('--ty', ((e.clientX - r.left) / r.width - 0.5) * 10 + 'deg');
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--tx', '0deg'); el.style.setProperty('--ty', '0deg'); });
});

/* ---------- configurator ---------- */
const PAINTS = [
  { id: 'solar', name: 'Solar orange', hex: '#ff6a00', f: 'none' },
  { id: 'ion', name: 'Ion blue', hex: '#2a8cff', f: 'hue-rotate(190deg) saturate(1.1)' },
  { id: 'verdant', name: 'Verdant green', hex: '#3fae5a', f: 'hue-rotate(95deg) saturate(.9)' },
  { id: 'orchid', name: 'Orchid', hex: '#c048c8', f: 'hue-rotate(265deg) saturate(.95)' },
  { id: 'graphite', name: 'Graphite', hex: '#5b5b5f', f: 'grayscale(1) brightness(.8) contrast(1.15)' },
];
const BATTERIES = [
  { id: 'std', name: 'Standard · 82 kWh', note: '480 km range', price: 68000 },
  { id: 'long', name: 'Long range · 108 kWh', note: '610 km range', price: 79500 },
];
const EXTRAS = { assist: 3200, wheels: 2400 };
const state = Object.assign({ paint: 'solar', battery: 'long', assist: false, wheels: false }, JSON.parse(localStorage.getItem('aurel-cfg') || '{}'));

const sw = $('#swatches'), bt = $('#batteries'), form = $('#cfg'), turn = $('#turn'), cfgCar = $('#cfgCar');
sw.innerHTML = PAINTS.map(pt => `<label class="sw" style="--c:${pt.hex}" title="${pt.name}"><input type="radio" name="paint" value="${pt.id}"><span class="sr">${pt.name}</span></label>`).join('');
bt.innerHTML = BATTERIES.map(b => `<label class="opt"><input type="radio" name="battery" value="${b.id}"><span><b>${b.name}</b><small>${b.note}</small></span><em>${gbp(b.price)}</em></label>`).join('');

function render(spin) {
  form.paint.value = state.paint; form.battery.value = state.battery;
  form.assist.checked = state.assist; form.wheels.checked = state.wheels;
  const pt = PAINTS.find(x => x.id === state.paint);
  $('#paintName').textContent = '· ' + pt.name;
  cfgCar.style.filter = pt.f;
  const total = BATTERIES.find(b => b.id === state.battery).price + (state.assist ? EXTRAS.assist : 0) + (state.wheels ? EXTRAS.wheels : 0);
  $('#total').textContent = gbp(total);
  localStorage.setItem('aurel-cfg', JSON.stringify(state));
  if (spin && !reduce) { turn.classList.remove('spin'); void turn.offsetWidth; turn.classList.add('spin'); }
  return total;
}
form.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'paint' || t.name === 'battery') state[t.name] = t.value;
  if (t.name in EXTRAS) state[t.name] = t.checked;
  render(t.name === 'paint');
});
render(false);

// drag to rotate the configured car in 3D
let drag = null, rot = 0;
const stage = $('#stage3d');
stage.addEventListener('pointerdown', e => { drag = e.clientX; stage.setPointerCapture(e.pointerId); turn.classList.remove('spin'); });
stage.addEventListener('pointermove', e => {
  if (drag === null) return;
  rot = Math.max(-35, Math.min(35, rot + (e.clientX - drag) * 0.25)); drag = e.clientX;
  turn.style.setProperty('--rot', rot + 'deg');
});
stage.addEventListener('pointerup', () => { drag = null; });

form.addEventListener('submit', e => {
  e.preventDefault();
  const err = msg => ($('#err').textContent = msg);
  if (form.elements.name.value.trim().length < 2) return err('Please add your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value)) return err('That email address looks incomplete.');
  err('');
  const total = render(false);
  const ref = 'AU-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const list = JSON.parse(localStorage.getItem('aurel-reservations') || '[]');
  list.push({ ref, name: form.elements.name.value, email: form.email.value, ...state, total, at: Date.now() });
  localStorage.setItem('aurel-reservations', JSON.stringify(list));
  const pt = PAINTS.find(x => x.id === state.paint), b = BATTERIES.find(x => x.id === state.battery);
  $('#reserve').hidden = true;
  const d = $('#done'); d.hidden = false;
  d.innerHTML = `<h3>Build slot reserved</h3><p>Reference <b>${ref}</b>: ${pt.name}, ${b.name}, ${gbp(total)}. We'll email ${form.email.value.replace(/</g, '&lt;')} the deposit link within one working day.</p><button type="button" class="btn ghost" id="again">Configure another</button>`;
  $('#again').onclick = () => { d.hidden = true; $('#reserve').hidden = false; form.elements.name.value = ''; form.email.value = ''; };
});
