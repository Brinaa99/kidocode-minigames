import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const POLYFORK = {
  muscle: 'https://polyfork.dev/cdn/muscle-car-60s-524d46.glb',
  coupe: 'https://polyfork.dev/cdn/wedge-coupe-80s-9f8b5e.glb',
  convertible: 'https://polyfork.dev/cdn/convertible-60s-b76f89.glb',
  sedan: 'https://polyfork.dev/cdn/boxy-sedan-70s-7d55f7.glb',
  truck: 'https://polyfork.dev/cdn/pickup-truck-70s-8c0080.glb',
  van: 'https://polyfork.dev/cdn/camper-van-8d10e2.glb',
  cone: 'https://polyfork.dev/cdn/traffic-cone-c421e4.glb',
  drum: 'https://polyfork.dev/cdn/oil-drum-386c30.glb',
  gas: 'https://polyfork.dev/cdn/gas-pump-5014a8.glb',
  lamp: 'https://polyfork.dev/cdn/street-lamp-b4fa26.glb',
  diner: 'https://polyfork.dev/cdn/diner-sign-ab5f0a.glb',
};

class SoundFX {
  constructor() { this.ctx = null; this.muted = false; }
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(f1, f2, dur, type = 'sawtooth', vol = 0.11) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  }
  crash() { this.tone(130, 30, 0.35, 'sawtooth', 0.2); }
  fuel() { this.tone(520, 980, 0.18, 'triangle', 0.14); }
  nearMiss() { this.tone(660, 1100, 0.12, 'sine', 0.1); }
}
const sfx = new SoundFX();

const canvas = document.querySelector('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1f112e);
scene.fog = new THREE.FogExp2(0x1f112e, 0.0095);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 180);
const baseCam = new THREE.Vector3(0, 4.4, 8.2);
camera.position.copy(baseCam);
camera.lookAt(0, 1.0, -12);

scene.add(new THREE.HemisphereLight(0xfdba74, 0x2e1065, 1.2));
const sun = new THREE.DirectionalLight(0xffedd5, 2.6);
sun.position.set(12, 18, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
const sc = sun.shadow.camera;
sc.near = 1; sc.far = 65; sc.left = -16; sc.right = 16; sc.top = 20; sc.bottom = -16;
scene.add(sun);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.4, 0.88));
composer.addPass(new OutputPass());

Object.assign(window, { renderer, scene, camera });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const sunDisc = new THREE.Mesh(
  new THREE.CircleGeometry(20, 32),
  new THREE.MeshBasicMaterial({ color: 0xfb923c, fog: false })
);
sunDisc.position.set(0, 15, -128);
scene.add(sunDisc);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(13.5, 240),
  new THREE.MeshStandardMaterial({ color: 0x1e1b29, roughness: 0.78 })
);
road.rotation.x = -Math.PI / 2;
road.position.z = -95;
road.receiveShadow = true;
scene.add(road);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240),
  new THREE.MeshStandardMaterial({ color: 0x181024, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.05, -95);
ground.receiveShadow = true;
scene.add(ground);

const laneDashes = [];
const dashGeo = new THREE.PlaneGeometry(0.2, 3.2);
const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
for (const lx of [-2.15, 2.15]) {
  for (let z = 10; z > -130; z -= 8) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx, 0.02, z);
    scene.add(d);
    laneDashes.push(d);
  }
}

const gltfLoader = new GLTFLoader();
const models = {};

function fallbackCar(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 3.8), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.4 }));
  body.position.y = 0.55; body.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.55, 1.8), new THREE.MeshStandardMaterial({ color: 0x181822, roughness: 0.2 }));
  cabin.position.set(0, 1.15, -0.15);
  g.add(body, cabin);
  return g;
}

function normalizeToFootprint(obj, targetLength) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  obj.scale.setScalar(targetLength / maxDim);
  const b2 = new THREE.Box3().setFromObject(obj);
  const center = b2.getCenter(new THREE.Vector3());
  obj.position.x -= center.x; obj.position.z -= center.z; obj.position.y -= b2.min.y;
  obj.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  const w = new THREE.Group();
  w.add(obj);
  return w;
}

async function preload() {
  const list = [
    ['muscle', POLYFORK.muscle, 3.9],
    ['coupe', POLYFORK.coupe, 3.9],
    ['convertible', POLYFORK.convertible, 3.9],
    ['sedan', POLYFORK.sedan, 3.7],
    ['truck', POLYFORK.truck, 4.1],
    ['van', POLYFORK.van, 4.3],
    ['cone', POLYFORK.cone, 1.1],
    ['drum', POLYFORK.drum, 1.3],
    ['gas', POLYFORK.gas, 2.0],
    ['lamp', POLYFORK.lamp, 5.4],
    ['diner', POLYFORK.diner, 5.0],
  ];
  await Promise.all(list.map(async ([k, url, len]) => {
    try {
      const gltf = await gltfLoader.loadAsync(url);
      models[k] = normalizeToFootprint(gltf.scene, len);
    } catch { /* fallback */ }
  }));
}

function makeMesh(k) {
  if (models[k]) return models[k].clone();
  if (k === 'muscle' || k === 'coupe' || k === 'convertible') return fallbackCar(0xf97316);
  if (k === 'sedan' || k === 'truck' || k === 'van') return fallbackCar(0x38bdf8);
  if (k === 'gas') return new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.9), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x166534 }));
  if (k === 'lamp') return new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 5, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
  return new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
}

const lamps = [];
for (let z = 0; z > -130; z -= 22) {
  for (const side of [-7.8, 7.8]) {
    const l = makeMesh('lamp');
    l.position.set(side, 0, z);
    if (side > 0) l.rotation.y = Math.PI;
    scene.add(l); lamps.push(l);
  }
}

const popupsEl = document.getElementById('popups');
function spawnPopup(worldPos, text, color = '#facc15') {
  const v = worldPos.clone().project(camera);
  if (v.z > 1) return;
  const x = (v.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const el = document.createElement('div');
  el.className = 'popup'; el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.color = color;
  popupsEl.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

const state = {
  running: false, paused: false, selectedCar: 'muscle',
  x: 0, vx: 0, distance: 0, score: 0,
  best: Number(localStorage.getItem('retrorally3d_best') || 0),
  speed: 28, nitro: 100, boosting: false, lives: 3, invuln: 0,
  spawnTimer: 0.6, trauma: 0,
};

let playerCar = makeMesh(state.selectedCar);
playerCar.rotation.y = Math.PI;
scene.add(playerCar);

function rebuildPlayerCar() {
  const pos = playerCar.position.clone();
  scene.remove(playerCar);
  playerCar = makeMesh(state.selectedCar);
  playerCar.position.copy(pos);
  playerCar.rotation.y = Math.PI;
  scene.add(playerCar);
}

document.querySelectorAll('.car-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.car-opt').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    state.selectedCar = btn.dataset.car;
    rebuildPlayerCar();
  });
});

const traffic = [], particles = [];

preload().then(() => {
  rebuildPlayerCar();
  if (models.lamp) {
    for (const l of lamps) scene.remove(l);
    lamps.length = 0;
    for (let z = 0; z > -130; z -= 22) {
      for (const side of [-7.8, 7.8]) {
        const l = makeMesh(Math.abs(z) % 44 === 0 && side < 0 && models.diner ? 'diner' : 'lamp');
        l.position.set(side, 0, z);
        if (side > 0) l.rotation.y = Math.PI;
        scene.add(l); lamps.push(l);
      }
    }
  }
});

const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && state.running) { togglePause(); return; }
  keys.add(e.code);
  if (e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

const scoreVal = document.getElementById('scoreVal');
const distVal = document.getElementById('distVal');
const speedVal = document.getElementById('speedVal');
const nitroFill = document.getElementById('nitroFill');
const livesVal = document.getElementById('livesVal');
const startOverlay = document.getElementById('startOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');

function togglePause() {
  if (!state.running) return;
  state.paused = !state.paused;
  pauseOverlay.classList.toggle('hidden', !state.paused);
}
document.getElementById('pauseBtn').addEventListener('click', togglePause);
document.getElementById('resumeBtn').addEventListener('click', togglePause);
document.getElementById('muteBtn').addEventListener('click', (e) => {
  sfx.muted = !sfx.muted;
  e.currentTarget.style.opacity = sfx.muted ? '0.45' : '1';
});

function updateHUD() {
  scoreVal.textContent = Math.floor(state.score).toLocaleString();
  distVal.textContent = Math.floor(state.distance).toLocaleString();
  speedVal.textContent = Math.round(state.speed * 3.8);
  nitroFill.style.width = `${Math.max(0, state.nitro)}%`;
  livesVal.textContent = '♥'.repeat(Math.max(0, state.lives)) || '—';
}

function spawnParticles(pos, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(pos); scene.add(m);
    particles.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 10, Math.random() * 8 + 2, (Math.random() - 0.5) * 10), life: 0.45 + Math.random() * 0.25 });
  }
}

function spawnTraffic() {
  const xPos = (Math.random() - 0.5) * 9.5;
  const roll = Math.random();
  let kind = 'sedan', halfZ = 1.9, speedOffset = 10;
  if (roll < 0.16) { kind = 'gas'; halfZ = 1.1; speedOffset = 0; }
  else if (roll < 0.36) { kind = Math.random() < 0.5 ? 'cone' : 'drum'; halfZ = 0.7; speedOffset = 0; }
  else if (roll < 0.65) { kind = 'truck'; halfZ = 2.0; speedOffset = 8; }
  else if (roll < 0.8) { kind = 'van'; halfZ = 2.1; speedOffset = 7; }

  const mesh = makeMesh(kind);
  mesh.position.set(xPos, 0, -125);
  if (kind === 'sedan' || kind === 'truck' || kind === 'van') mesh.rotation.y = Math.PI;
  scene.add(mesh);
  traffic.push({ mesh, kind, halfZ, speedOffset, passed: false });
}

function startGame() {
  sfx.init();
  for (const t of traffic) scene.remove(t.mesh);
  for (const p of particles) scene.remove(p.mesh);
  traffic.length = 0; particles.length = 0;

  Object.assign(state, {
    running: true, paused: false, x: 0, vx: 0, distance: 0, score: 0,
    speed: 28, nitro: 100, boosting: false, lives: 3, invuln: 0, spawnTimer: 0.5, trauma: 0,
  });
  playerCar.position.set(0, 0, 0); playerCar.visible = true;
  startOverlay.classList.add('hidden'); pauseOverlay.classList.add('hidden'); gameOverOverlay.classList.add('hidden');
  updateHUD();
}

function endGame() {
  state.running = false;
  const s = Math.floor(state.score);
  if (s > state.best) { state.best = s; localStorage.setItem('retrorally3d_best', String(state.best)); }
  document.getElementById('finalScore').textContent = s.toLocaleString();
  document.getElementById('bestScore').textContent = state.best.toLocaleString();
  gameOverOverlay.classList.remove('hidden');
}

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

const timer = new THREE.Timer();
timer.connect(document);

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  if (state.paused) { composer.render(); return; }

  const moveSpeed = state.running ? state.speed : 12;
  for (const d of laneDashes) { d.position.z += moveSpeed * dt; if (d.position.z > 14) d.position.z -= 136; }
  for (const l of lamps) { l.position.z += moveSpeed * dt; if (l.position.z > 14) l.position.z -= 132; }

  if (state.running) {
    const steer = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    state.vx = THREE.MathUtils.lerp(state.vx, steer * 13.5, 10 * dt);
    state.x = THREE.MathUtils.clamp(state.x + state.vx * dt, -5.2, 5.2);
    playerCar.position.x = state.x;
    playerCar.rotation.z = THREE.MathUtils.clamp(-state.vx * 0.018, -0.22, 0.22);
    playerCar.rotation.y = Math.PI - state.vx * 0.015;

    const wantsBoost = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ArrowUp') || keys.has('KeyW');
    state.boosting = wantsBoost && state.nitro > 2;
    state.nitro = state.boosting ? Math.max(0, state.nitro - 24 * dt) : Math.min(100, state.nitro + 6 * dt);

    const baseSpeed = 28 + Math.min(28, state.distance * 0.012);
    state.speed = THREE.MathUtils.lerp(state.speed, state.boosting ? baseSpeed * 1.45 : baseSpeed, 4 * dt);
    const step = state.speed * dt;
    state.distance += step; state.score += step;

    if (state.invuln > 0) { state.invuln -= dt; playerCar.visible = Math.floor(state.invuln * 14) % 2 === 0; }
    else { playerCar.visible = true; }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) { spawnTraffic(); state.spawnTimer = Math.max(0.35, 1.0 - (state.speed - 28) * 0.014); }

    for (let i = traffic.length - 1; i >= 0; i--) {
      const t = traffic[i];
      t.mesh.position.z += (state.speed - t.speedOffset) * dt;
      if (t.kind === 'gas') t.mesh.rotation.y += 2.2 * dt;

      const dz = Math.abs(t.mesh.position.z - playerCar.position.z);
      const dx = Math.abs(t.mesh.position.x - playerCar.position.x);

      if (!t.passed && t.kind !== 'gas' && t.mesh.position.z > playerCar.position.z + 2.2) {
        t.passed = true;
        if (dx < 3.4 && dx >= 1.35) {
          sfx.nearMiss(); state.score += 75;
          spawnPopup(playerCar.position, 'CLOSE CALL +75', '#facc15');
        }
      }

      if (dz < t.halfZ + 1.65 && dx < 1.35) {
        if (t.kind === 'gas') {
          sfx.fuel(); state.nitro = Math.min(100, state.nitro + 45); state.score += 100;
          spawnPopup(t.mesh.position, 'FUEL +100', '#4ade80');
          spawnParticles(t.mesh.position, 0x4ade80, 12);
          scene.remove(t.mesh); traffic.splice(i, 1); continue;
        } else if (state.invuln <= 0) {
          sfx.crash(); state.trauma = 0.8; state.lives -= 1; state.invuln = 1.6;
          spawnParticles(t.mesh.position, 0xfb7185, 16);
          scene.remove(t.mesh); traffic.splice(i, 1);
          if (state.lives <= 0) { updateHUD(); endGame(); break; }
          continue;
        }
      }
      if (t.mesh.position.z > 14) { scene.remove(t.mesh); traffic.splice(i, 1); }
    }

    camera.fov = THREE.MathUtils.lerp(camera.fov, state.boosting ? 72 : 60, 6 * dt);
    camera.updateProjectionMatrix();
    updateHUD();
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.01, p.life * 2));
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }

  state.trauma = Math.max(0, state.trauma - 2.0 * dt);
  const shake = state.trauma * state.trauma * 0.55;
  camera.position.set(baseCam.x + state.x * 0.35 + (Math.random() - 0.5) * shake, baseCam.y + (Math.random() - 0.5) * shake, baseCam.z);

  composer.render();
});
