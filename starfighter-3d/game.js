import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const POLYFORK = {
  player: 'https://polyfork.dev/cdn/agile-starfighter-89805f.glb',
  raider: 'https://polyfork.dev/cdn/alien-raider-98249f.glb',
  interceptor: 'https://polyfork.dev/cdn/interceptor-9d2289.glb',
  asteroidLg: 'https://polyfork.dev/cdn/large-asteroid-391721.glb',
  asteroidMd: 'https://polyfork.dev/cdn/medium-asteroid-ba674f.glb',
  crate: 'https://polyfork.dev/cdn/supply-crate-57aa8d.glb',
  warpGate: 'https://polyfork.dev/cdn/warp-gate-b507bf.glb',
};

class SoundFX {
  constructor() { this.ctx = null; this.muted = false; }
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(f1, f2, dur, type = 'sawtooth', vol = 0.1) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur);
  }
  laser() { this.tone(780, 220, 0.09, 'square', 0.06); }
  boom() { this.tone(150, 30, 0.28, 'sawtooth', 0.16); }
  hit() { this.tone(240, 55, 0.2, 'triangle', 0.18); }
  pickup() { this.tone(440, 990, 0.18, 'sine', 0.14); }
  warp() { this.tone(330, 1320, 0.26, 'triangle', 0.15); }
}
const sfx = new SoundFX();

const canvas = document.querySelector('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070c18);
scene.fog = new THREE.FogExp2(0x070c18, 0.009);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 200);
const baseCamPos = new THREE.Vector3(0, 4.2, 11.5);
camera.position.copy(baseCamPos);
camera.lookAt(0, 0.4, -12);

scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 1.1));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
keyLight.position.set(10, 16, 12);
scene.add(keyLight);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.4, 0.85));
composer.addPass(new OutputPass());

Object.assign(window, { renderer, scene, camera });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const planet = new THREE.Mesh(
  new THREE.SphereGeometry(18, 32, 24),
  new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.35, roughness: 0.85 })
);
planet.position.set(-34, 18, -110);
scene.add(planet);

const starCount = 1000;
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPos[i * 3] = (Math.random() - 0.5) * 100;
  starPos[i * 3 + 1] = (Math.random() - 0.5) * 65;
  starPos[i * 3 + 2] = -Math.random() * 145 + 12;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.22, transparent: true, opacity: 0.85 })));

const gltfLoader = new GLTFLoader();
const modelTemplates = {};

function makeFallbackShip(color = 0x38bdf8) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.6 }));
  body.rotation.x = -Math.PI / 2;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
  g.add(body, wing);
  return g;
}

function normalizeModel(obj, targetSize) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  obj.scale.setScalar(targetSize / maxDim);
  const center = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
  obj.position.sub(center);
  const w = new THREE.Group();
  w.add(obj);
  return w;
}

async function preloadModels() {
  const specs = [
    ['player', POLYFORK.player, 2.7],
    ['raider', POLYFORK.raider, 2.5],
    ['interceptor', POLYFORK.interceptor, 2.3],
    ['asteroidLg', POLYFORK.asteroidLg, 3.0],
    ['asteroidMd', POLYFORK.asteroidMd, 1.8],
    ['crate', POLYFORK.crate, 1.4],
    ['warpGate', POLYFORK.warpGate, 5.2],
  ];
  await Promise.all(specs.map(async ([k, url, sz]) => {
    try {
      const gltf = await gltfLoader.loadAsync(url);
      modelTemplates[k] = normalizeModel(gltf.scene, sz);
    } catch { /* fallback */ }
  }));
}

function spawnMesh(key) {
  if (modelTemplates[key]) return modelTemplates[key].clone();
  if (key === 'player') return makeFallbackShip(0x38bdf8);
  if (key === 'raider' || key === 'interceptor') return makeFallbackShip(0xfb7185);
  if (key === 'crate') return new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x166534 }));
  if (key === 'warpGate') return new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.22, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  return new THREE.Mesh(new THREE.DodecahedronGeometry(key === 'asteroidLg' ? 1.4 : 0.85, 0), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, flatShading: true }));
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

const state = {
  running: false, paused: false, score: 0,
  best: Number(localStorage.getItem('starfighter3d_best') || 0),
  hull: 100, wave: 1, combo: 1, comboTimer: 0,
  rapidTimer: 0, shieldTimer: 0, fireCooldown: 0,
  spawnTimer: 0.4, gateTimer: 5, trauma: 0, playerX: 0, playerY: 0,
};

let playerObj = spawnMesh('player');
scene.add(playerObj);
const shieldMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.85, 18, 14),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.35 })
);
shieldMesh.visible = false;
playerObj.add(shieldMesh);

const bullets = [], enemyBullets = [], enemies = [], gates = [], particles = [];

preloadModels().then(() => {
  if (modelTemplates.player) {
    const pos = playerObj.position.clone(), rot = playerObj.rotation.clone();
    scene.remove(playerObj);
    playerObj = spawnMesh('player');
    playerObj.position.copy(pos); playerObj.rotation.copy(rot);
    playerObj.add(shieldMesh);
    scene.add(playerObj);
  }
});

const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && state.running) { togglePause(); return; }
  keys.add(e.code);
  if (e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

let mouseFiring = false;
canvas.addEventListener('pointerdown', () => { if (state.running && !state.paused) mouseFiring = true; });
window.addEventListener('pointerup', () => { mouseFiring = false; });

const scoreVal = document.getElementById('scoreVal');
const comboVal = document.getElementById('comboVal');
const hullFill = document.getElementById('hullFill');
const waveVal = document.getElementById('waveVal');
const powerPill = document.getElementById('powerPill');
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
  comboVal.textContent = `x${state.combo}`;
  hullFill.style.width = `${Math.max(0, state.hull)}%`;
  waveVal.textContent = `Sector ${state.wave}`;
  powerPill.classList.toggle('active', state.rapidTimer > 0 || state.shieldTimer > 0);
}

function spawnParticles(pos, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(pos); scene.add(m);
    particles.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12), life: 0.4 + Math.random() * 0.25 });
  }
}

function fireLasers() {
  sfx.laser();
  const offsets = state.rapidTimer > 0 ? [-0.9, 0, 0.9] : [-0.72, 0.72];
  for (const ox of offsets) {
    const bolt = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.95, 4, 6), new THREE.MeshBasicMaterial({ color: state.rapidTimer > 0 ? 0xfacc15 : 0x38bdf8 }));
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(state.playerX + ox, state.playerY, -1.3);
    scene.add(bolt); bullets.push({ mesh: bolt });
  }
}

function spawnEntity() {
  const roll = Math.random();
  let kind = 'asteroidMd', hp = 1, radius = 1.0, speed = 17 + state.wave * 1.6;
  if (roll < 0.13) { kind = 'crate'; radius = 1.1; speed = 14; }
  else if (roll < 0.42) { kind = Math.random() < 0.5 ? 'raider' : 'interceptor'; hp = 2; radius = 1.25; speed = 20 + state.wave * 2; }
  else if (roll < 0.66) { kind = 'asteroidLg'; hp = 3; radius = 1.5; speed = 14 + state.wave * 1.3; }

  const mesh = spawnMesh(kind);
  mesh.position.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 8, -100);
  if (kind === 'raider' || kind === 'interceptor') mesh.rotation.y = Math.PI;
  scene.add(mesh);
  enemies.push({ mesh, kind, hp, radius, speed, shotCd: 1.2 + Math.random() * 1.4, spinX: (Math.random() - 0.5) * 1.6, spinY: (Math.random() - 0.5) * 1.6 });
}

function spawnWarpGate() {
  const mesh = spawnMesh('warpGate');
  mesh.position.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 4, -105);
  scene.add(mesh); gates.push({ mesh });
}

function startGame() {
  sfx.init();
  for (const list of [enemies, bullets, enemyBullets, gates, particles]) {
    for (const item of list) scene.remove(item.mesh);
    list.length = 0;
  }
  Object.assign(state, {
    running: true, paused: false, score: 0, hull: 100, wave: 1, combo: 1, comboTimer: 0,
    rapidTimer: 0, shieldTimer: 0, fireCooldown: 0, spawnTimer: 0.4, gateTimer: 5, trauma: 0, playerX: 0, playerY: 0,
  });
  playerObj.position.set(0, 0, 0);
  startOverlay.classList.add('hidden'); pauseOverlay.classList.add('hidden'); gameOverOverlay.classList.add('hidden');
  updateHUD();
}

function endGame() {
  state.running = false;
  if (state.score > state.best) { state.best = state.score; localStorage.setItem('starfighter3d_best', String(state.best)); }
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

  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const posAttr = starGeo.attributes.position;
  for (let i = 0; i < starCount; i++) {
    let z = posAttr.getZ(i) + dt * (state.running ? (boost ? 64 : 38) : 10);
    if (z > 14) z = -132;
    posAttr.setZ(i, z);
  }
  posAttr.needsUpdate = true;

  if (state.running) {
    const mx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const my = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
    const spdMult = boost ? 1.45 : 1.0;

    state.playerX = THREE.MathUtils.clamp(state.playerX + mx * 15 * spdMult * dt, -8.5, 8.5);
    state.playerY = THREE.MathUtils.clamp(state.playerY + my * 10.5 * spdMult * dt, -4.5, 4.5);

    playerObj.position.x = THREE.MathUtils.lerp(playerObj.position.x, state.playerX, 0.25);
    playerObj.position.y = THREE.MathUtils.lerp(playerObj.position.y, state.playerY, 0.25);
    playerObj.rotation.z = THREE.MathUtils.lerp(playerObj.rotation.z, -mx * 0.48, 0.18);
    playerObj.rotation.x = THREE.MathUtils.lerp(playerObj.rotation.x, my * 0.24, 0.18);

    camera.fov = THREE.MathUtils.lerp(camera.fov, boost ? 68 : 58, 6 * dt);
    camera.updateProjectionMatrix();

    state.fireCooldown -= dt;
    state.rapidTimer = Math.max(0, state.rapidTimer - dt);
    state.shieldTimer = Math.max(0, state.shieldTimer - dt);
    shieldMesh.visible = state.shieldTimer > 0;
    if (shieldMesh.visible) shieldMesh.rotation.y += 2.5 * dt;

    if ((keys.has('Space') || mouseFiring) && state.fireCooldown <= 0) {
      fireLasers();
      state.fireCooldown = state.rapidTimer > 0 ? 0.085 : 0.16;
    }

    if (state.comboTimer > 0) { state.comboTimer -= dt; if (state.comboTimer <= 0) state.combo = 1; }
    const targetWave = 1 + Math.floor(state.score / 1000);
    if (targetWave > state.wave) state.wave = targetWave;

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) { spawnEntity(); state.spawnTimer = Math.max(0.26, 0.85 - state.wave * 0.06); }

    state.gateTimer -= dt;
    if (state.gateTimer <= 0) { spawnWarpGate(); state.gateTimer = 8 + Math.random() * 4; }

    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].mesh.position.z -= 82 * dt;
      if (bullets[i].mesh.position.z < -110) { scene.remove(bullets[i].mesh); bullets.splice(i, 1); }
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.mesh.position.addScaledVector(eb.vel, dt);
      if (eb.mesh.position.distanceTo(playerObj.position) < 1.25) {
        scene.remove(eb.mesh); enemyBullets.splice(i, 1);
        if (state.shieldTimer <= 0) {
          sfx.hit(); state.trauma = Math.min(1, state.trauma + 0.5); state.hull -= 15; state.combo = 1;
          if (state.hull <= 0) { updateHUD(); endGame(); break; }
        }
        continue;
      }
      if (eb.mesh.position.z > 14) { scene.remove(eb.mesh); enemyBullets.splice(i, 1); }
    }

    for (let i = gates.length - 1; i >= 0; i--) {
      const g = gates[i];
      g.mesh.position.z += 22 * dt; g.mesh.rotation.z += 1.2 * dt;
      if (Math.abs(g.mesh.position.z - playerObj.position.z) < 1.3 &&
          Math.hypot(g.mesh.position.x - playerObj.position.x, g.mesh.position.y - playerObj.position.y) < 2.6) {
        sfx.warp(); state.score += 300;
        spawnPopup(playerObj.position, 'WARP +300', '#facc15');
        spawnParticles(playerObj.position, 0xfacc15, 16);
        scene.remove(g.mesh); gates.splice(i, 1); continue;
      }
      if (g.mesh.position.z > 14) { scene.remove(g.mesh); gates.splice(i, 1); }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.mesh.position.z += e.speed * dt;
      if (e.kind === 'raider' || e.kind === 'interceptor') {
        e.shotCd -= dt;
        if (e.shotCd <= 0 && e.mesh.position.z > -75 && e.mesh.position.z < -12) {
          e.shotCd = 2.3;
          const eb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
          eb.position.copy(e.mesh.position);
          scene.add(eb);
          enemyBullets.push({ mesh: eb, vel: playerObj.position.clone().sub(e.mesh.position).normalize().multiplyScalar(36) });
        }
      } else { e.mesh.rotation.x += e.spinX * dt; e.mesh.rotation.y += e.spinY * dt; }

      let destroyed = false;
      if (e.kind !== 'crate') {
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.mesh.position.distanceTo(e.mesh.position) < e.radius + 0.55) {
            scene.remove(b.mesh); bullets.splice(j, 1);
            e.hp -= 1; spawnParticles(b.mesh.position, 0x38bdf8, 5);
            if (e.hp <= 0) {
              sfx.boom(); state.trauma = Math.min(1, state.trauma + 0.22);
              const pts = (e.kind === 'raider' || e.kind === 'interceptor' ? 120 : 60) * state.combo;
              state.score += pts; state.combo = Math.min(8, state.combo + 1); state.comboTimer = 3.0;
              spawnPopup(e.mesh.position, `+${pts}`, '#38bdf8');
              spawnParticles(e.mesh.position, 0xfacc15, 14);
              scene.remove(e.mesh); enemies.splice(i, 1); destroyed = true; break;
            }
          }
        }
      }
      if (destroyed) continue;

      if (e.mesh.position.distanceTo(playerObj.position) < e.radius + 1.0) {
        if (e.kind === 'crate') {
          sfx.pickup(); state.hull = Math.min(100, state.hull + 20);
          state.rapidTimer = 7.0; state.shieldTimer = 6.0; state.score += 150;
          spawnPopup(e.mesh.position, 'OVERDRIVE +150', '#4ade80');
          spawnParticles(e.mesh.position, 0x4ade80, 14);
        } else if (state.shieldTimer <= 0) {
          sfx.hit(); state.trauma = Math.min(1, state.trauma + 0.6); state.hull -= 25; state.combo = 1;
          spawnParticles(e.mesh.position, 0xfb7185, 16);
        }
        scene.remove(e.mesh); enemies.splice(i, 1);
        if (state.hull <= 0) { updateHUD(); endGame(); break; }
        continue;
      }
      if (e.mesh.position.z > 14) { scene.remove(e.mesh); enemies.splice(i, 1); }
    }
    updateHUD();
  } else {
    playerObj.rotation.y = Math.sin(performance.now() * 0.0008) * 0.25;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.01, p.life * 2));
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }

  state.trauma = Math.max(0, state.trauma - 1.8 * dt);
  const shake = state.trauma * state.trauma * 0.6;
  camera.position.set(baseCamPos.x + (Math.random() - 0.5) * shake, baseCamPos.y + (Math.random() - 0.5) * shake, baseCamPos.z);

  composer.render();
});
