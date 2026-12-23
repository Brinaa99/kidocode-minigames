/**
 * The Number Detective — Bright Storybook 10-Scene Visualizer
 * Renders 10 colorful, kid-friendly illustrated locations, interactive hotspots,
 * friendly animated detective, and celebratory sparkles.
 */

class DetectiveVisualizer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.time = 0;
    this.running = false;
    this.animId = null;
    this.currentScene = 'office';
    this.activeStageIndex = 0;

    this.width = 640;
    this.height = 330;
    this.mouse = { x: -100, y: -100, inside: false };
    this.hoveredHotspot = null;

    this.sparkles = [];
    this.particles = [];
    this.hotspots = [];
    this.onHotspotClick = null;

    this.celebrateTimer = 0;
    this.errorFlashTimer = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.initAmbient();

    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
      this.hoveredHotspot = null;
      this.canvas.style.cursor = 'pointer';
    });
    this.canvas.addEventListener('click', (e) => this.handleClick(e));
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || 640));
    const h = Math.max(220, Math.round(rect.height || 330));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
  }

  initAmbient() {
    this.sparkles = [];
    for (let i = 0; i < 16; i++) {
      this.sparkles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.7,
        r: 1.5 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  setScene(sceneName, hotspotsList = []) {
    this.currentScene = sceneName || 'office';
    this.activeStageIndex = 0;
    this.particles = [];
    this.resize();

    this.hotspots = hotspotsList.map((h, idx) => {
      const nx = typeof h.nx === 'number'
        ? h.nx
        : Math.min(0.86, Math.max(0.28, (h.x || (280 + idx * 170)) / 800));
      const ny = typeof h.ny === 'number'
        ? h.ny
        : Math.min(0.76, Math.max(0.28, (h.y || 200) / 310));
      return {
        ...h,
        nx,
        ny,
        radius: h.radius || 18,
        inspected: false
      };
    });

    const locMap = {
      office: '📍 Office',
      alley: '📍 Subway',
      warehouse: '📍 Harbor',
      lineup: '📍 Lineup',
      museum: '📍 Museum',
      vault: '📍 Vault',
      clocktower: '📍 Clock Tower',
      lab: '📍 Gear Lab',
      telegraph: '📍 Computer Room',
      cityhall: '📍 City Hall'
    };
    const labelEl = document.getElementById('scene-location-label');
    if (labelEl) {
      labelEl.textContent = locMap[this.currentScene] || '📍 Scene';
    }
  }

  setActiveStage(index) {
    this.activeStageIndex = index;
  }

  getHotspotPos(h) {
    return { x: h.nx * this.width, y: h.ny * this.height };
  }

  triggerSuccessBurst() {
    this.celebrateTimer = 1.0;
    const active = this.hotspots[this.activeStageIndex];
    const origin = active ? this.getHotspotPos(active) : { x: this.width * 0.5, y: this.height * 0.5 };
    this.spawnParticles(origin.x, origin.y, 26, ['#f59e0b', '#22c55e', '#38bdf8', '#f43f5e']);
  }

  triggerErrorFlash() {
    this.errorFlashTimer = 0.45;
  }

  spawnParticles(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.8 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 1.0,
        decay: 0.022 + Math.random() * 0.02,
        size: 3 + Math.random() * 3.5,
        color: colors[i % colors.length]
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.update();
      this.draw();
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
  }

  update() {
    this.time += 0.025;
    if (this.celebrateTimer > 0) this.celebrateTimer = Math.max(0, this.celebrateTimer - 0.025);
    if (this.errorFlashTimer > 0) this.errorFlashTimer = Math.max(0, this.errorFlashTimer - 0.03);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.09;
      p.life -= p.decay;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    switch (this.currentScene) {
      case 'alley': this.drawSubwayScene(ctx, w, h); break;
      case 'warehouse': this.drawWarehouseScene(ctx, w, h); break;
      case 'lineup': this.drawLineupScene(ctx, w, h); break;
      case 'museum': this.drawMuseumScene(ctx, w, h); break;
      case 'vault': this.drawVaultScene(ctx, w, h); break;
      case 'clocktower': this.drawClockTowerScene(ctx, w, h); break;
      case 'lab': this.drawLabScene(ctx, w, h); break;
      case 'telegraph': this.drawServerScene(ctx, w, h); break;
      case 'cityhall': this.drawCityHallScene(ctx, w, h); break;
      default: this.drawOfficeScene(ctx, w, h); break;
    }

    // Gentle sunny sparkles
    for (let s of this.sparkles) {
      const a = 0.25 + Math.sin(this.time * 2.5 + s.phase) * 0.2;
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive hotspots
    this.drawHotspots(ctx);

    // Friendly Detective Character
    const hop = this.celebrateTimer > 0 ? Math.abs(Math.sin(this.celebrateTimer * Math.PI * 3)) * 16 : 0;
    const bob = Math.sin(this.time * 2.4) * 2;
    this.drawDetective(ctx, w * 0.14, h * 0.72 - hop + bob);

    // Particles
    for (let p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.errorFlashTimer > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${this.errorFlashTimer * 0.22})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* ================= 10 BRIGHT DAYTIME SCENES ================= */

  drawWallGradient(ctx, w, h, top, bot) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  drawCloud(ctx, x, y, scale) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 12 * scale, 0, Math.PI * 2);
    ctx.arc(x + 12 * scale, y - 4 * scale, 14 * scale, 0, Math.PI * 2);
    ctx.arc(x + 24 * scale, y, 11 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  drawOfficeScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#fef3c7', '#fde68a');

    // Sunny Window
    const wx = w * 0.34, wy = 24, ww = w * 0.28, wh = h * 0.42;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(wx, wy, ww, wh);
    // Sun & drifting cloud
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(wx + ww * 0.75, wy + 28, 16, 0, Math.PI * 2); ctx.fill();
    this.drawCloud(ctx, wx + 20 + Math.sin(this.time * 0.5) * 10, wy + 40, 0.75);
    // Green hills
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(wx, wy + wh * 0.72, ww, wh * 0.28);
    // Window frame
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 5;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    ctx.fillRect(wx, wy + wh / 2 - 2, ww, 4);

    // Colorful Corkboard
    const bx = w * 0.67, by = 26, bw = w * 0.28, bh = h * 0.44;
    ctx.fillStyle = '#b45309';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(bx + 6, by + 6, bw - 12, bh - 12);

    const pts = [
      { x: bx + 14, y: by + 16, c: '#fef9c3' },
      { x: bx + bw - 42, y: by + 20, c: '#bae6fd' },
      { x: bx + bw * 0.44, y: by + bh - 44, c: '#bbf7d0' }
    ];
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 13, pts[0].y + 3);
    ctx.lineTo(pts[2].x + 13, pts[2].y + 3);
    ctx.lineTo(pts[1].x + 13, pts[1].y + 3);
    ctx.stroke();

    pts.forEach(p => {
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, 26, 28);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(p.x + 13, p.y + 3, 3.5, 0, Math.PI * 2); ctx.fill();
    });

    // Warm Wooden Desk
    const deskY = h * 0.68;
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, deskY, w, h - deskY);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, deskY, w, 8);

    // Mint Desk Mat
    ctx.fillStyle = '#10b981';
    ctx.fillRect(w * 0.3, deskY + 14, w * 0.56, h * 0.22);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.3, deskY + 14, w * 0.56, h * 0.22);

    // Cute Desk Lamp
    const lx = w * 0.36, ly = deskY - 24;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(lx - 9, deskY - 4, 18, 6);
    ctx.fillRect(lx - 2, ly + 12, 4, deskY - ly - 16);
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.roundRect(lx - 18, ly, 36, 14, 6);
    ctx.fill();
  }

  drawSubwayScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#e0f2fe', '#bae6fd');
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 24; y < h * 0.65; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, h * 0.65); ctx.stroke();
    }
    // Bright subway line stripe
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, h * 0.24, w, 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, h * 0.24 + 12, w, 5);
    // Platform
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, h * 0.66, w, 8);
  }

  drawWarehouseScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#bae6fd', '#e0f2fe');
    // Sunny harbor sky + clouds
    this.drawCloud(ctx, w * 0.35 + Math.sin(this.time * 0.4) * 14, 42, 0.9);
    this.drawCloud(ctx, w * 0.72 - Math.sin(this.time * 0.3) * 10, 36, 0.8);
    // Blue harbor water strip
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, h * 0.56, w, h * 0.16);
    // Wooden pier floor
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, h * 0.70, w, h * 0.30);

    // Colorful Crates
    const drawCrate = (x, y, s, num, color) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(x, y, s, s, 6); ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(num, x + s / 2, y + s / 2 + 5);
    };
    drawCrate(w * 0.34, h * 0.45, 58, '24', '#f59e0b');
    drawCrate(w * 0.46, h * 0.49, 52, '6', '#fb923c');
    drawCrate(w * 0.72, h * 0.43, 62, '30', '#38bdf8');
    drawCrate(w * 0.61, h * 0.51, 50, '8', '#4ade80');
  }

  drawLineupScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#f8fafc', '#e2e8f0');
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const y = 45 + i * 36;
      ctx.beginPath(); ctx.moveTo(w * 0.22, y); ctx.lineTo(w * 0.94, y); ctx.stroke();
    }
    const colors = ['#f97316', '#8b5cf6', '#0ea5e9', '#10b981'];
    [0.34, 0.50, 0.66, 0.82].forEach((rx, idx) => {
      const sx = w * rx;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(sx, h * 0.42, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors[idx];
      ctx.beginPath(); ctx.roundRect(sx - 20, h * 0.48, 40, 66, 10); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 12, h * 0.60, 24, 16);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 11px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`#${idx + 1}`, sx, h * 0.60 + 12);
    });
  }

  drawMuseumScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#fdf2f8', '#fce7f3');
    // Marble pedestals + shining gold coins
    [0.36, 0.58, 0.80].forEach((rx, i) => {
      const px = w * rx;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(px - 24, h * 0.58, 48, h * 0.34);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fillRect(px - 22, h * 0.36, 44, h * 0.22);
      ctx.strokeRect(px - 22, h * 0.36, 44, h * 0.22);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(px, h * 0.47 + Math.sin(this.time * 3 + i) * 3, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
  }

  drawVaultScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#e0e7ff', '#c7d2fe');
    const cx = w * 0.58, cy = h * 0.50, r = Math.min(w, h) * 0.35;
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.time * 0.45);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r * 0.65), Math.sin(a) * (r * 0.65));
      ctx.stroke();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawClockTowerScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#dbeafe', '#bfdbfe');
    const cx = w * 0.56, cy = h * 0.48, r = Math.min(w, h) * 0.36;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r * 0.8), cy + Math.sin(a) * (r * 0.8));
      ctx.lineTo(cx + Math.cos(a) * (r * 0.92), cy + Math.sin(a) * (r * 0.92));
      ctx.stroke();
    }
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(this.time * 0.3) * (r * 0.52), cy + Math.sin(this.time * 0.3) * (r * 0.52));
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(this.time * 1.5) * (r * 0.74), cy + Math.sin(this.time * 1.5) * (r * 0.74));
    ctx.stroke();
  }

  drawLabScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#fef3c7', '#ffedd5');
    this.drawGear(ctx, w * 0.42, h * 0.44, 46, 10, this.time * 0.7, '#f59e0b');
    this.drawGear(ctx, w * 0.58, h * 0.52, 36, 8, -this.time * 0.9, '#0ea5e9');
    this.drawGear(ctx, w * 0.75, h * 0.40, 42, 9, this.time * 0.75, '#10b981');
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
  }

  drawGear(ctx, cx, cy, r, teeth, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < teeth; i++) {
      ctx.rotate((Math.PI * 2) / teeth);
      ctx.fillRect(-5, -r - 8, 10, 12);
    }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawServerScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#ecfeff', '#cffafe');
    for (let rack = 0; rack < 4; rack++) {
      const rx = w * (0.28 + rack * 0.17);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(rx, 32, w * 0.13, h * 0.64, 8); ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      for (let row = 0; row < 6; row++) {
        const blink = Math.sin(this.time * 4 + rack * 2 + row * 1.5) > 0;
        ctx.fillStyle = blink ? '#22c55e' : '#cbd5e1';
        ctx.beginPath(); ctx.arc(rx + 14, 52 + row * 26, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = !blink ? '#f59e0b' : '#cbd5e1';
        ctx.beginPath(); ctx.arc(rx + 28, 52 + row * 26, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  drawCityHallScene(ctx, w, h) {
    this.drawWallGradient(ctx, w, h, '#e0f2fe', '#fef9c3');
    [0.28, 0.48, 0.68, 0.88].forEach(rx => {
      const cx = w * rx;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 14, 28, 28, h * 0.64);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cx - 18, 22, 36, 8);
    });
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }

  /* ================= FRIENDLY DETECTIVE & HOTSPOTS ================= */

  drawDetective(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 26, 22, 6, 0, 0, Math.PI * 2); ctx.fill();

    // Cheerful tan trench coat
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.roundRect(-16, -20, 32, 46, 8); ctx.fill();
    // Belt & gold buckle
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-16, 1, 32, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-4, 0, 8, 7);

    // Smiling face
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath(); ctx.arc(0, -30, 13, 0, Math.PI * 2); ctx.fill();

    // Happy eyes tracking mouse
    const lookX = this.mouse.inside ? Math.max(-1.5, Math.min(2, (this.mouse.x - x) / 140)) : 1;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(-4 + lookX, -32, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 + lookX, -32, 2.2, 0, Math.PI * 2); ctx.fill();
    // Smile
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0.5, -28, 5, 0.2, Math.PI - 0.2); ctx.stroke();

    // Detective Hat
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.roundRect(-20, -44, 40, 6, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-13, -55, 26, 13, 5); ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-13, -47, 26, 4);

    // Magnifying glass
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(28, -10, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.7)';
    ctx.beginPath(); ctx.arc(28, -10, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(21, -3); ctx.lineTo(14, 4); ctx.stroke();

    ctx.restore();
  }

  drawHotspots(ctx) {
    const t = this.time;
    this.hotspots.forEach((h, idx) => {
      const pos = this.getHotspotPos(h);
      const isHovered = this.hoveredHotspot === h;
      const isActive = idx === this.activeStageIndex;
      const pulse = Math.sin(t * 4.5 + idx * 1.3) * 3;
      const r = (isHovered ? 24 : 19) + pulse;

      // White halo
      ctx.fillStyle = h.inspected ? 'rgba(34, 197, 94, 0.25)' : 'rgba(245, 158, 11, 0.28)';
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r + 6, 0, Math.PI * 2); ctx.fill();

      // Dashed ring
      ctx.strokeStyle = h.inspected ? '#16a34a' : '#d97706';
      ctx.lineWidth = isHovered || isActive ? 3 : 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Solid circle
      ctx.fillStyle = h.inspected ? '#22c55e' : '#f59e0b';
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.inspected ? '✓' : '?', pos.x, pos.y + 0.5);

      // Clean white pill label
      if (h.label) {
        ctx.font = '700 11px Fredoka, sans-serif';
        const textW = ctx.measureText(h.label).width;
        const pw = textW + 16;
        const ph = 22;
        const px = Math.max(8, Math.min(this.width - pw - 8, pos.x - pw / 2));
        const py = Math.max(38, pos.y - 40);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 11); ctx.fill();
        ctx.strokeStyle = h.inspected ? '#22c55e' : '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#1e293b';
        ctx.fillText(h.label, px + pw / 2, py + ph / 2 + 0.5);
      }
    });
  }

  handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = e.clientX - rect.left;
    this.mouse.y = e.clientY - rect.top;
    this.mouse.inside = true;

    let found = null;
    for (let h of this.hotspots) {
      const pos = this.getHotspotPos(h);
      if (Math.hypot(this.mouse.x - pos.x, this.mouse.y - pos.y) < 30) {
        found = h;
        break;
      }
    }
    this.hoveredHotspot = found;
    this.canvas.style.cursor = found ? 'pointer' : 'default';
  }

  handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let h of this.hotspots) {
      const pos = this.getHotspotPos(h);
      if (Math.hypot(x - pos.x, y - pos.y) < 32) {
        const wasInspected = h.inspected;
        h.inspected = true;
        this.spawnParticles(pos.x, pos.y, 16, ['#f59e0b', '#22c55e', '#38bdf8']);
        if (window.soundCtrl) window.soundCtrl.playInspect();
        if (this.onHotspotClick) this.onHotspotClick(h, !wasInspected, e.clientX, e.clientY);
        break;
      }
    }
  }
}

window.DetectiveVisualizer = DetectiveVisualizer;
