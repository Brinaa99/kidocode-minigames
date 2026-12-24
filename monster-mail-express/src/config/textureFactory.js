/**
 * Rich illustrated top-down town sprites for Monster Mail Express:
 * Hero Delivery Van, AI traffic cars, Post Office HQ, detailed houses with yards, park fountain, trees, parcels & cones.
 */

function makeTex(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawFn(ctx, w, h);
  tex.refresh();
}

export function generateMailTextures(scene) {
  // Detailed Express Mail Van (facing RIGHT, 78x52)
  makeTex(scene, 'mail_van', 78, 52, (ctx) => {
    // Soft ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath(); ctx.roundRect(7, 12, 66, 36, 12); ctx.fill();
    // Wheels
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(15, 4, 15, 8); ctx.fillRect(49, 4, 15, 8);
    ctx.fillRect(15, 40, 15, 8); ctx.fillRect(49, 40, 15, 8);
    // Side mirrors
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(49, 2, 5, 7); ctx.fillRect(49, 43, 5, 7);
    // Van body
    ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(7, 8, 64, 36, 10); ctx.fill(); ctx.stroke();
    // Roof cargo panel + express racing stripe
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath(); ctx.roundRect(12, 12, 34, 28, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(12, 23, 34, 6);
    ctx.fillStyle = '#facc15'; ctx.fillRect(16, 24.5, 22, 3);
    // Windshield with diagonal glass glint
    ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(49, 12, 15, 28, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(52, 14); ctx.lineTo(59, 14); ctx.lineTo(52, 25); ctx.closePath(); ctx.fill();
    // Headlights & taillights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(68, 12, 4, 7); ctx.fillRect(68, 33, 4, 7);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(6, 13, 3, 6); ctx.fillRect(6, 33, 3, 6);
  });

  // Town AI Traffic Cars (Taxi & Teal Hatchback, 58x38)
  [
    { key: 'car_taxi', body: '#facc15', roof: '#fef08a', stripe: '#1e293b' },
    { key: 'car_teal', body: '#14b8a6', roof: '#5eead4', stripe: '#0f766e' },
  ].forEach((c) => {
    makeTex(scene, c.key, 58, 38, (ctx) => {
      ctx.fillStyle = 'rgba(15,23,42,0.24)'; ctx.beginPath(); ctx.roundRect(5, 8, 49, 27, 9); ctx.fill();
      ctx.fillStyle = c.body; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(4, 5, 50, 28, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.roof; ctx.beginPath(); ctx.roundRect(14, 9, 23, 20, 6); ctx.fill();
      ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.roundRect(38, 9, 10, 20, 4); ctx.fill();
      ctx.fillStyle = c.stripe; ctx.fillRect(22, 16, 7, 6);
      ctx.fillStyle = '#fef08a'; ctx.fillRect(52, 9, 3, 5); ctx.fillRect(52, 24, 3, 5);
    });
  });

  // Illustrated Post Office HQ with Striped Awning & Golden Emblem (124x96)
  makeTex(scene, 'post_office', 124, 96, (ctx) => {
    ctx.fillStyle = 'rgba(15,23,42,0.22)'; ctx.beginPath(); ctx.roundRect(10, 16, 106, 74, 12); ctx.fill();
    // Main cream civic building
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(8, 28, 108, 58, 9); ctx.fill(); ctx.stroke();
    // Royal blue roof with skylight trim
    ctx.fillStyle = '#2563eb';
    ctx.beginPath(); ctx.roundRect(4, 8, 116, 26, 7); ctx.fill(); ctx.stroke();
    // Striped postal awning
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.fillRect(14 + i * 16, 34, 16, 9);
    }
    // Golden envelope sign on roof
    ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(44, 13, 36, 16, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(45, 14); ctx.lineTo(62, 23); ctx.lineTo(79, 14); ctx.stroke();
    // Door & windows
    ctx.fillStyle = '#1e3a8a'; ctx.beginPath(); ctx.roundRect(51, 56, 22, 30, 4); ctx.fill();
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(18, 52, 22, 18); ctx.fillRect(84, 52, 22, 18);
    // Little blue mailbox outside
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(114, 68, 8, 14);
  });

  // Kraft Mail Parcel Crate with Express Stamp (54x54)
  makeTex(scene, 'mail_parcel', 54, 54, (ctx) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)'; ctx.beginPath(); ctx.roundRect(7, 10, 42, 40, 8); ctx.fill();
    ctx.fillStyle = '#df9f64'; ctx.strokeStyle = '#4a2c16'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(5, 5, 44, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f6d6a8'; ctx.fillRect(22, 7, 10, 40);
    ctx.fillStyle = '#e63946'; ctx.fillRect(9, 37, 11, 5);
    ctx.fillStyle = '#2563eb'; ctx.fillRect(34, 37, 11, 5);
  });

  // Detailed Sunny Town Cottages with Chimneys, Windows & Shrubs (94x86)
  const roofs = {
    house_red: { roof: '#e76f51', hi: '#f4a261', wall: '#fff8eb', trim: '#9a3412' },
    house_blue: { roof: '#3b82f6', hi: '#60a5fa', wall: '#f8fafc', trim: '#1e3a8a' },
    house_green: { roof: '#2a9d8f', hi: '#52b788', wall: '#fffbeb', trim: '#115e59' },
    house_gold: { roof: '#f59e0b', hi: '#fbbf24', wall: '#fff7ed', trim: '#92400e' },
  };
  Object.entries(roofs).forEach(([k, p]) => {
    makeTex(scene, k, 94, 86, (ctx) => {
      // Shadow
      ctx.fillStyle = 'rgba(15,23,42,0.22)'; ctx.beginPath(); ctx.roundRect(10, 16, 76, 62, 10); ctx.fill();
      // Front walkway
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(40, 68, 14, 14);
      // Walls
      ctx.fillStyle = p.wall; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(12, 36, 70, 38, 6); ctx.fill(); ctx.stroke();
      // Door & warm glowing windows
      ctx.fillStyle = '#7c4a27'; ctx.beginPath(); ctx.roundRect(40, 52, 14, 22, 3); ctx.fill();
      ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2;
      ctx.fillRect(19, 48, 14, 13); ctx.strokeRect(19, 48, 14, 13);
      ctx.fillRect(61, 48, 14, 13); ctx.strokeRect(61, 48, 14, 13);
      // Chimney
      ctx.fillStyle = p.trim; ctx.fillRect(64, 14, 10, 18);
      // Pitched Roof
      ctx.fillStyle = p.roof; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(5, 42); ctx.lineTo(47, 8); ctx.lineTo(89, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.hi;
      ctx.beginPath(); ctx.moveTo(16, 38); ctx.lineTo(47, 14); ctx.lineTo(78, 38); ctx.closePath(); ctx.fill();
      // Garden bushes
      ctx.fillStyle = '#2d6a4f';
      ctx.beginPath(); ctx.arc(14, 72, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(80, 72, 7, 0, Math.PI * 2); ctx.fill();
    });
  });

  // Town Park Fountain (72x72)
  makeTex(scene, 'park_fountain', 72, 72, (ctx) => {
    ctx.fillStyle = 'rgba(15,23,42,0.18)'; ctx.beginPath(); ctx.arc(38, 40, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(36, 36, 29, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(36, 36, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(33, 33, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(36, 36, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  // Orange Traffic Cone Roadblock (48x48)
  makeTex(scene, 'road_cone', 48, 48, (ctx) => {
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(8, 34, 32, 10, 4); ctx.fill();
    ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(24, 6); ctx.lineTo(36, 36); ctx.lineTo(12, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(17, 21, 14, 6);
  });

  // Multi-Layered Lush Park Tree (54x54)
  makeTex(scene, 'town_tree', 54, 54, (ctx) => {
    ctx.fillStyle = 'rgba(15,23,42,0.22)'; ctx.beginPath(); ctx.arc(30, 32, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e5631'; ctx.strokeStyle = '#143d22'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(27, 27, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#388e3c';
    ctx.beginPath(); ctx.arc(23, 22, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#74c69d';
    ctx.beginPath(); ctx.arc(20, 18, 7, 0, Math.PI * 2); ctx.fill();
  });

  // Soft Drifting Cloud Shadow (180x90)
  makeTex(scene, 'cloud_shadow', 180, 90, (ctx) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.beginPath();
    ctx.arc(60, 48, 34, 0, Math.PI * 2);
    ctx.arc(100, 40, 40, 0, Math.PI * 2);
    ctx.arc(134, 50, 28, 0, Math.PI * 2);
    ctx.fill();
  });

  makeTex(scene, 'sparkle', 16, 16, (ctx) => {
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(8, 8, 6, 0, Math.PI * 2); ctx.fill();
  });
}
