/**
 * Crisp high-contrast 2D/3D shape toys, mechanical crane claw & sparks for Toybox Trouble.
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

export function generateToyTextures(scene) {
  const INK = '#081c2e';

  // 2D & 3D Toy Shape Sprites (88x88)
  makeTex(scene, 'shape_circle', 88, 88, (ctx) => {
    ctx.fillStyle = '#ff595e'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(44, 44, 33, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd6d6'; ctx.beginPath(); ctx.arc(33, 32, 7, 0, Math.PI * 2); ctx.fill();
  });

  makeTex(scene, 'shape_square', 88, 88, (ctx) => {
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(14, 14, 60, 60, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 2.5; ctx.strokeRect(22, 22, 44, 44);
  });

  makeTex(scene, 'shape_triangle', 88, 88, (ctx) => {
    ctx.fillStyle = '#facc15'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(44, 10); ctx.lineTo(78, 74); ctx.lineTo(10, 74); ctx.closePath(); ctx.fill(); ctx.stroke();
  });

  makeTex(scene, 'shape_rectangle', 88, 88, (ctx) => {
    ctx.fillStyle = '#2dd4bf'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(6, 22, 76, 44, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#99f6e4'; ctx.fillRect(14, 29, 60, 6);
  });

  makeTex(scene, 'shape_cube', 88, 88, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    // Top face
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath(); ctx.moveTo(44, 10); ctx.lineTo(76, 26); ctx.lineTo(44, 42); ctx.lineTo(12, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Left face
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.moveTo(12, 26); ctx.lineTo(44, 42); ctx.lineTo(44, 76); ctx.lineTo(12, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Right face
    ctx.fillStyle = '#0369a1';
    ctx.beginPath(); ctx.moveTo(76, 26); ctx.lineTo(44, 42); ctx.lineTo(44, 76); ctx.lineTo(76, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
  });

  makeTex(scene, 'shape_sphere', 88, 88, (ctx) => {
    const grad = ctx.createRadialGradient(32, 28, 6, 44, 44, 34);
    grad.addColorStop(0, '#fff5f5');
    grad.addColorStop(0.42, '#f43f5e');
    grad.addColorStop(1, '#881337');
    ctx.fillStyle = grad; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(44, 44, 33, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  makeTex(scene, 'shape_cylinder', 88, 88, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(20, 24); ctx.lineTo(20, 64);
    ctx.ellipse(44, 64, 24, 10, 0, Math.PI, 0, true);
    ctx.lineTo(68, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.ellipse(44, 24, 24, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  makeTex(scene, 'shape_cone', 88, 88, (ctx) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(44, 10); ctx.lineTo(72, 66);
    ctx.ellipse(44, 66, 28, 10, 0, 0, Math.PI, false);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath(); ctx.ellipse(44, 66, 28, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  // Mechanical Crane Claw Head (96x74)
  makeTex(scene, 'crane_claw', 96, 74, (ctx) => {
    ctx.strokeStyle = '#07131f'; ctx.lineWidth = 4;
    // Left & right hydraulic pincers
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.moveTo(26, 28); ctx.lineTo(10, 48); ctx.lineTo(24, 68); ctx.lineTo(32, 62); ctx.lineTo(22, 48); ctx.lineTo(36, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(70, 28); ctx.lineTo(86, 48); ctx.lineTo(72, 68); ctx.lineTo(64, 62); ctx.lineTo(74, 48); ctx.lineTo(60, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Main yellow-and-steel trolley head
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.roundRect(22, 8, 52, 26, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.arc(48, 21, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  // Backwards-compat tiny bouncy sprites for ambient motion
  makeTex(scene, 'toy_ball', 44, 44, (ctx) => {
    ctx.fillStyle = '#ff595e'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(22, 22, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  makeTex(scene, 'toy_block', 44, 44, (ctx) => {
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillRect(5, 5, 34, 34); ctx.strokeRect(5, 5, 34, 34);
  });
  makeTex(scene, 'toy_tri', 44, 44, (ctx) => {
    ctx.fillStyle = '#facc15'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(22, 5); ctx.lineTo(39, 39); ctx.lineTo(5, 39); ctx.closePath(); ctx.fill(); ctx.stroke();
  });
}
