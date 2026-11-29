import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const POLYFORK = {
  sloop: 'https://polyfork.dev/cdn/pirate-sloop-d8ead0.glb',
  brigantine: 'https://polyfork.dev/cdn/pirate-brigantine-c29c57.glb',
  chest: 'https://polyfork.dev/cdn/treasure-chest-c2ac4f.glb',
  barrel: 'https://polyfork.dev/cdn/barrel-8d63c4.glb',
  seaStack: 'https://polyfork.dev/cdn/sea-stack-369791.glb',
  palm: 'https://polyfork.dev/cdn/palm-tree-a307da.glb',
  tower: 'https://polyfork.dev/cdn/lookout-watchtower-f1a5ce.glb',
  tavern: 'https://polyfork.dev/cdn/cove-tavern-5861a6.glb',
};

class SoundFX {
  constructor() { this.ctx = null; this.muted = false; }
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(f1, f2, dur, type = 'sine', vol = 0.13) {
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
  cannon() { this.tone(160, 35, 0.24, 'sawtooth', 0.16); }
  chest() { this.tone(523, 1046, 0.22, 'triangle', 0.15); }
  splash() { this.tone(240, 70, 0.2, 'triangle', 0.14); }
}
const sfx = new SoundFX();

const canvas = document.querySelector('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x52b6d9);
scene.fog = new THREE.FogExp2(0x52b6d9, 0.0055);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

// Fernwood-style elevated 3/4 angled camera
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 17, 17);

scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e3a5f, 1.25));
const sun = new THREE.DirectionalLight(0xfffbeb, 2.7);
sun.position.set(24, 36, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
const sc = sun.shadow.camera;
sc.near = 2; sc.far = 110; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45;
scene.add(sun);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.4, 0.9));
composer.addPass(new OutputPass());

Object.assign(window, { renderer, scene, camera });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const oceanGeo = new THREE.PlaneGeometry(240, 240, 52, 52);
oceanGeo.rotateX(-Math.PI / 2);
const oceanMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.25, metalness: 0.12, flatShading: true });
const ocean = new THREE.Mesh(oceanGeo, oceanMat);
ocean.receiveShadow = true;
scene.add(ocean);

const gltfLoader = new GLTFLoader();
const models = {};

function normalizeModel(obj, targetSize) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  obj.scale.setScalar(targetSize / maxDim);
  const b2 = new THREE.Box3().setFromObject(obj);
  const center = b2.getCenter(new THREE.Vector3());
  obj.position.x -= center.x; obj.position.z -= center.z; obj.position.y -= b2.min.y;
  obj.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  const w = new THREE.Group();
  w.add(obj);
  return w;
}

function fallbackShip(color) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 4.0), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
  hull.position.y = 0.45;
  const sail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.12), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  sail.position.set(0, 2.0, 0);
  g.add(hull, sail);
  return g;
}

function makeMesh(k) {
  if (models[k]) return models[k].clone();
  if (k === 'sloop') return fallbackShip(0xfef3c7);
  if (k === 'brigantine') return fallbackShip(0xe11d48);
  if (k === 'chest') return new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.0), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x713f12 }));
  if (k === 'barrel') return new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x92400e }));
  if (k === 'seaStack') return new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.5, 6), new THREE.MeshStandardMaterial({ color: 0x64748b, flatShading: true }));
  return new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
}

const islands = [
  { x: -24, z: -22, r: 7 },
  { x: 26, z: -18, r: 6.5 },
  { x: -20, z: 24, r: 6 },
  { x: 22, z: 25, r: 7.5 },
];
for (const isl of islands) {
  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(isl.r * 0.82, isl.r, 1.4, 10),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9, flatShading: true })
  );
  sand.position.set(isl.x, 0.2, isl.z);
  sand.receiveShadow = true;
  scene.add(sand);
}

async function preload() {
  const specs = [
    ['sloop', POLYFORK.sloop, 5.2],
    ['brigantine', POLYFORK.brigantine, 6.8],
    ['chest', POLYFORK.chest, 1.9],
    ['barrel', POLYFORK.barrel, 1.4],
    ['seaStack', POLYFORK.seaStack, 6.2],
    ['palm', POLYFORK.palm, 5.2],
    ['tower', POLYFORK.tower, 6.8],
    ['tavern', POLYFORK.tavern, 6.2],
  ];
  await Promise.all(specs.map(async ([k, url, sz]) => {
    try {
      const gltf = await gltfLoader.loadAsync(url);
      models[k] = normalizeModel(gltf.scene, sz);
    } catch { /* fallback */ }
  }));

  for (let idx = 0; idx < islands.length; idx++) {
    const isl = islands[idx];
    const propKey = idx === 0 ? 'tavern' : idx === 1 ? 'tower' : 'palm';
    if (models[propKey]) {
      const prop = models[propKey].clone();
      prop.position.set(isl.x, 0.8, isl.z);
      scene.add(prop);
    }
    if (models.palm) {
      const p2 = models.palm.clone();
      p2.position.set(isl.x + 2.5, 0.8, isl.z - 2.0);
      scene.add(p2);
    }
  }
}

const popupsEl = document.getElementById('popups');
function spawnPopup(worldPos, text, color = '#facc15') {
  const v = worldPos.clone().project(camera);
  if (v.z > 1) return;
  const x = (v.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const el = document.createElement('div');
  el.className = 'popup';
  el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.color = color;
  popupsEl.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

const ARENA = 46;
const state = {
  running: false,
  paused: false,
  score: 0,
  chests: 0,
  brigs: 0,
  barrels: 0,
  best: Number(localStorage.getItem('piratecove3d_best') || 0),
  time: 60,
  heading: Math.PI,
  fireCd: 0,
  trauma: 0,
};

let playerShip = makeMesh('sloop');
scene.add(playerShip);

const chests = [];
const hazards = [];
const cannonballs = [];
const particles = [];

preload().then(() => {
  if (models.sloop) {
    const pos = playerShip.position.clone();
    const rot = playerShip.rotation.clone();
    scene.remove(playerShip);
    playerShip = makeMesh('sloop');
    playerShip.position.copy(pos);
    playerShip.rotation.copy(rot);
    scene.add(playerShip);
  }
});

// --- Input ---
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && state.running) { togglePause(); return; }
  keys.add(e.code);
  if (e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

let clicking = false;
canvas.addEventListener('pointerdown', () => { if (state.running && !state.paused) clicking = true; });
window.addEventListener('pointerup', () => { clicking = false; });

// --- UI Refs ---
const scoreVal = document.getElementById('scoreVal');
const timeVal = document.getElementById('timeVal');
const statusText = document.getElementById('statusText');
const wpArrow = document.getElementById('wpArrow');
const wpDist = document.getElementById('wpDist');
const mmCtx = document.getElementById('minimap').getContext('2d');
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
  scoreVal.textContent = state.score.toLocaleString();
  timeVal.textContent = `${Math.ceil(state.time)}s`;

  const t1Done = state.chests >= 5;
  const t2Done = state.brigs >= 2;
  const t3Done = state.barrels >= 3;
  document.getElementById('t1').classList.toggle('done', t1Done);
  document.getElementById('t2').classList.toggle('done', t2Done);
  document.getElementById('t3').classList.toggle('done', t3Done);
  document.getElementById('t1Val').textContent = `${Math.min(5, state.chests)} / 5`;
  document.getElementById('t2Val').textContent = `${Math.min(2, state.brigs)} / 2`;
  document.getElementById('t3Val').textContent = `${Math.min(3, state.barrels)} / 3`;
  const doneCount = (t1Done ? 1 : 0) + (t2Done ? 1 : 0) + (t3Done ? 1 : 0);
  document.getElementById('tasksDoneCount').textContent = `${doneCount} / 3 Done`;

  // Waypoint to nearest chest (screen-relative since camera is top-down 3/4)
  if (chests.length > 0) {
    let nearest = chests[0];
    let minD = Infinity;
    for (const c of chests) {
      const d = c.position.distanceToSquared(playerShip.position);
      if (d < minD) { minD = d; nearest = c; }
    }
    const dx = nearest.position.x - playerShip.position.x;
    const dz = nearest.position.z - playerShip.position.z;
    wpDist.textContent = `${Math.round(Math.sqrt(minD))} m`;
    const deg = THREE.MathUtils.radToDeg(Math.atan2(dx, -dz));
    wpArrow.style.transform = `rotate(${deg}deg)`;
  }

  // Minimap
  mmCtx.clearRect(0, 0, 104, 104);
  for (const isl of islands) {
    mmCtx.fillStyle = 'rgba(253, 230, 138, 0.35)';
    mmCtx.beginPath(); mmCtx.arc(52 + isl.x, 52 + isl.z, isl.r, 0, Math.PI * 2); mmCtx.fill();
  }
  for (const c of chests) {
    mmCtx.fillStyle = '#facc15';
    mmCtx.beginPath(); mmCtx.arc(52 + c.position.x, 52 + c.position.z, 3, 0, Math.PI * 2); mmCtx.fill();
  }
  for (const h of hazards) {
    if (h.kind === 'brigantine') {
      mmCtx.fillStyle = '#fb7185';
      mmCtx.beginPath(); mmCtx.arc(52 + h.mesh.position.x, 52 + h.mesh.position.z, 3, 0, Math.PI * 2); mmCtx.fill();
    }
  }
  mmCtx.fillStyle = '#38bdf8';
  mmCtx.beginPath(); mmCtx.arc(52 + playerShip.position.x, 52 + playerShip.position.z, 4, 0, Math.PI * 2); mmCtx.fill();
}

function spawnParticles(pos, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(pos);
    scene.add(m);
    particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 9, Math.random() * 6 + 2, (Math.random() - 0.5) * 9),
      life: 0.45 + Math.random() * 0.25,
    });
  }
}

function randomWaterPos(minDistFromCenter = 8) {
  for (let tries = 0; tries < 20; tries++) {
    const x = (Math.random() - 0.5) * ARENA * 1.6;
    const z = (Math.random() - 0.5) * ARENA * 1.6;
    if (Math.hypot(x, z) < minDistFromCenter) continue;
    const onIsland = islands.some((isl) => Math.hypot(x - isl.x, z - isl.z) < isl.r + 3);
    if (!onIsland) return new THREE.Vector3(x, 0, z);
  }
  return new THREE.Vector3(12, 0, 12);
}

function spawnChest() {
  const m = makeMesh('chest');
  m.position.copy(randomWaterPos(6));
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.45, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.2;
  m.add(halo);
  scene.add(m);
  chests.push(m);
}

function spawnHazard(kind) {
  const m = makeMesh(kind);
  m.position.copy(randomWaterPos(10));
  scene.add(m);
  hazards.push({
    mesh: m, kind,
    hp: kind === 'brigantine' ? 2 : 1,
    radius: kind === 'seaStack' ? 2.6 : kind === 'brigantine' ? 2.5 : 1.0,
    angle: Math.random() * Math.PI * 2,
  });
}

function fireCannon() {
  sfx.cannon();
  state.trauma = Math.min(1, state.trauma + 0.16);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 })
  );
  const dir = new THREE.Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
  ball.position.copy(playerShip.position).addScaledVector(dir, 2.5);
  ball.position.y = 1.0;
  scene.add(ball);
  spawnParticles(ball.position, 0xfacc15, 6);
  cannonballs.push({ mesh: ball, vel: dir.multiplyScalar(36), life: 1.5 });
}

function startGame() {
  sfx.init();
  for (const list of [chests, cannonballs, particles]) {
    for (const item of list) scene.remove(item.mesh || item);
    list.length = 0;
  }
  for (const h of hazards) scene.remove(h.mesh);
  hazards.length = 0;

  Object.assign(state, {
    running: true, paused: false, score: 0, chests: 0, brigs: 0, barrels: 0,
    time: 60, heading: Math.PI, fireCd: 0, trauma: 0,
  });
  playerShip.position.set(0, 0, 0);
  playerShip.rotation.set(0, state.heading, 0);

  for (let i = 0; i < 6; i++) spawnChest();
  for (let i = 0; i < 4; i++) spawnHazard('seaStack');
  for (let i = 0; i < 5; i++) spawnHazard('barrel');
  for (let i = 0; i < 3; i++) spawnHazard('brigantine');

  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  updateHUD();
}

function endGame() {
  state.running = false;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('piratecove3d_best', String(state.best));
  }
  document.getElementById('finalScore').textContent = state.score.toLocaleString();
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

  const t = performance.now() * 0.001;
  const oPos = oceanGeo.attributes.position;
  for (let i = 0; i < oPos.count; i++) {
    const x = oPos.getX(i), z = oPos.getZ(i);
    oPos.setY(i, Math.sin(x * 0.16 + t * 2.0) * 0.22 + Math.cos(z * 0.14 + t * 1.6) * 0.22);
  }
  oPos.needsUpdate = true;

  if (state.running) {
    state.time -= dt;
    if (state.time <= 0) { state.time = 0; updateHUD(); endGame(); }

    // Camera-relative omnidirectional controls (like Fernwood!)
    const ix = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const iz = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0);
    const dash = keys.has('ShiftLeft') || keys.has('ShiftRight');
    statusText.textContent = dash ? 'Wind Dash' : 'Trade Winds';

    if (ix !== 0 || iz !== 0) {
      const targetHeading = Math.atan2(ix, iz);
      // Shortest angle lerp
      let diff = targetHeading - state.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.heading += diff * Math.min(1, 10 * dt);

      const spd = dash ? 21 : 14;
      const len = Math.hypot(ix, iz);
      playerShip.position.x = THREE.MathUtils.clamp(playerShip.position.x + (ix / len) * spd * dt, -ARENA, ARENA);
      playerShip.position.z = THREE.MathUtils.clamp(playerShip.position.z + (iz / len) * spd * dt, -ARENA, ARENA);

      if (Math.random() < 0.55) {
        const foam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
        foam.position.set(
          playerShip.position.x - Math.sin(state.heading) * 2.3 + (Math.random() - 0.5) * 0.7,
          0.1,
          playerShip.position.z - Math.cos(state.heading) * 2.3 + (Math.random() - 0.5) * 0.7
        );
        scene.add(foam);
        particles.push({ mesh: foam, vel: new THREE.Vector3(0, 0.2, 0), life: 0.42 });
      }
    }

    playerShip.position.y = Math.sin(t * 2.4) * 0.14;
    playerShip.rotation.y = state.heading;

    for (const isl of islands) {
      const dx = playerShip.position.x - isl.x, dz = playerShip.position.z - isl.z;
      const d = Math.hypot(dx, dz);
      if (d < isl.r + 1.8 && d > 0.01) {
        playerShip.position.x = isl.x + (dx / d) * (isl.r + 1.8);
        playerShip.position.z = isl.z + (dz / d) * (isl.r + 1.8);
      }
    }

    state.fireCd -= dt;
    if ((keys.has('Space') || clicking) && state.fireCd <= 0) {
      fireCannon();
      state.fireCd = 0.4;
    }

    for (let i = cannonballs.length - 1; i >= 0; i--) {
      const b = cannonballs[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      let hit = false;
      for (let j = hazards.length - 1; j >= 0; j--) {
        const h = hazards[j];
        if (h.kind === 'seaStack') continue;
        if (b.mesh.position.distanceTo(h.mesh.position) < h.radius + 0.65) {
          h.hp -= 1; hit = true;
          spawnParticles(b.mesh.position, 0xfacc15, 8);
          if (h.hp <= 0) {
            sfx.splash();
            if (h.kind === 'brigantine') state.brigs += 1;
            else state.barrels += 1;
            const pts = h.kind === 'brigantine' ? 200 : 75;
            state.score += pts;
            spawnPopup(h.mesh.position, `+${pts} SUNK`, '#facc15');
            spawnParticles(h.mesh.position, 0xe0f2fe, 14);
            const kind = h.kind;
            scene.remove(h.mesh); hazards.splice(j, 1); spawnHazard(kind);
          }
          break;
        }
      }
      if (hit || b.life <= 0) { scene.remove(b.mesh); cannonballs.splice(i, 1); }
    }

    for (let i = chests.length - 1; i >= 0; i--) {
      const c = chests[i];
      c.rotation.y += 1.6 * dt;
      c.position.y = 0.15 + Math.sin(t * 3 + i) * 0.2;
      if (c.position.distanceTo(playerShip.position) < 2.8) {
        sfx.chest();
        state.score += 100; state.chests += 1;
        state.time = Math.min(90, state.time + 4);
        spawnPopup(c.position, '+100 GOLD · +4s', '#facc15');
        spawnParticles(c.position, 0xfacc15, 16);
        scene.remove(c); chests.splice(i, 1); spawnChest();
      }
    }

    for (const h of hazards) {
      if (h.kind === 'brigantine') {
        h.angle += 0.35 * dt;
        h.mesh.position.x += Math.sin(h.angle) * 5.5 * dt;
        h.mesh.position.z += Math.cos(h.angle) * 5.5 * dt;
        h.mesh.rotation.y = h.angle;
      }
      if (h.mesh.position.distanceTo(playerShip.position) < h.radius + 1.5) {
        sfx.splash(); state.trauma = 0.5;
        const push = playerShip.position.clone().sub(h.mesh.position).setY(0).normalize();
        playerShip.position.addScaledVector(push, 1.5);
      }
    }

    updateHUD();
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.01, p.life * 2));
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }

  state.trauma = Math.max(0, state.trauma - 2.0 * dt);
  const shake = state.trauma * state.trauma * 0.45;
  const camTarget = new THREE.Vector3(playerShip.position.x, 16, playerShip.position.z + 16);
  camera.position.lerp(camTarget, 5 * dt);
  camera.position.x += (Math.random() - 0.5) * shake;
  camera.position.y += (Math.random() - 0.5) * shake;
  camera.lookAt(playerShip.position.x, 0.8, playerShip.position.z);

  composer.render();
});
