const INK = '#2b1238';

function makeCanvas(scene, key, w, h, fn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  fn(ctx, w, h);
  tex.refresh();
}

export function generateCarnivalTextures(scene) {
  // Illuminated Ferris Wheel (rotates in scene!)
  makeCanvas(scene, 'ferris_wheel', 256, 256, (ctx) => {
    const cx = 128; const cy = 128; const r = 100;
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
      // Glowing spoke fairy bulbs
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r * 0.55), cy + Math.sin(a) * (r * 0.55), 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();

    const cols = ['#ff595e', '#ffca3a', '#8ac926', '#38bdf8'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const gx = cx + Math.cos(a) * r;
      const gy = cy + Math.sin(a) * r;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.roundRect(gx - 13, gy - 11, 26, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(gx - 8, gy - 6, 16, 6);
    }
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  });

  // Striped Big-Top Circus Tent with Pennants
  makeCanvas(scene, 'big_top', 236, 192, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    // Flagpole & flag
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(118, 12); ctx.lineTo(152, 22); ctx.lineTo(118, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Main striped canopy
    ctx.fillStyle = '#d62828';
    ctx.beginPath(); ctx.moveTo(118, 28); ctx.lineTo(220, 108); ctx.lineTo(16, 108); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.moveTo(118, 28); ctx.lineTo(152, 108); ctx.lineTo(84, 108); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Scalloped awning valence
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#d62828';
      ctx.beginPath(); ctx.arc(29 + i * 25.5, 108, 13, 0, Math.PI); ctx.fill(); ctx.stroke();
    }
    // Base tent wall
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(30, 114, 176, 68); ctx.strokeRect(30, 114, 176, 68);
    // Warm glowing entrance arch
    ctx.fillStyle = '#4a1535';
    ctx.beginPath(); ctx.arc(118, 182, 32, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.beginPath(); ctx.arc(118, 182, 22, Math.PI, 0); ctx.closePath(); ctx.fill();
  });

  // Illustrated Wooden Carnival Ticket Booth (210x196)
  makeCanvas(scene, 'ticket_booth', 210, 196, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    // Wooden booth base
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath(); ctx.roundRect(18, 112, 174, 78, 6); ctx.fill(); ctx.stroke();
    // Decorative gold molding panel
    ctx.fillStyle = '#9a3412'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(30, 124, 150, 54, 5); ctx.fill(); ctx.stroke();
    // Ticket window frame
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillStyle = '#2b0f26';
    ctx.fillRect(28, 52, 154, 62); ctx.strokeRect(28, 52, 154, 62);
    // Warm counter ledge
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.roundRect(10, 106, 190, 14, 5); ctx.fill(); ctx.stroke();
    // Striped red & cream booth canopy roof
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#fff8e6';
      ctx.fillRect(14 + i * 30.3, 18, 30.3, 34);
      ctx.strokeRect(14 + i * 30.3, 18, 30.3, 34);
    }
    // Roof trim & fairy lights
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(10, 10, 190, 10); ctx.strokeRect(10, 10, 190, 10);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath(); ctx.arc(32 + i * 36, 54, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Vintage Brass & Mahogany Carnival Cash Register (320x172)
  makeCanvas(scene, 'brass_register', 320, 172, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    // Mahogany base & brass trim
    ctx.fillStyle = '#4a192c';
    ctx.beginPath(); ctx.roundRect(12, 56, 296, 108, 12); ctx.fill(); ctx.stroke();
    // Brass top crown housing the LCD display
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.roundRect(36, 10, 248, 56, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.roundRect(44, 16, 232, 44, 7); ctx.fill();
    // Glowing emerald numeric LCD
    ctx.fillStyle = '#072216'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(52, 22, 216, 32, 5); ctx.fill(); ctx.stroke();
    // Open sliding Cash Drawer recess
    ctx.fillStyle = '#240b18'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(26, 76, 268, 76, 8); ctx.fill(); ctx.stroke();
    // Brass drawer handle
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.roundRect(130, 156, 60, 8, 4); ctx.fill();
  });

  // Carnival Balloon
  makeCanvas(scene, 'balloon_red', 48, 72, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, 48); ctx.quadraticCurveTo(18, 58, 24, 70); ctx.stroke();
    ctx.fillStyle = '#ff595e';
    ctx.beginPath(); ctx.ellipse(24, 24, 18, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd6d6';
    ctx.beginPath(); ctx.ellipse(17, 17, 4, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  });
}
