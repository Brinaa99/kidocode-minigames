/**
 * Crisp 16-bit pixel-art bakery props, stations, floor tiles, knife, flour sacks,
 * herb planters, copper tea kettle, gold coins, and split cake fraction sprites.
 */

function makePixelTex(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  tex.refresh();
}

function drawPixelCake(ctx, cx, cy, r, denom, filled, splitOffset = 0) {
  // Pan base
  ctx.fillStyle = '#3b1e16';
  ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7c5c4c';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

  if (filled > 0) {
    const wedgeStep = (Math.PI * 2) / denom;
    for (let i = 0; i < filled; i++) {
      const a0 = -Math.PI / 2 + i * wedgeStep;
      const a1 = a0 + wedgeStep;
      const midA = (a0 + a1) / 2;
      const ox = splitOffset > 0 && denom >= 2 ? Math.cos(midA) * splitOffset : 0;
      const oy = splitOffset > 0 && denom >= 2 ? Math.sin(midA) * splitOffset : 0;

      ctx.fillStyle = '#d98a4e';
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy); ctx.arc(cx + ox, cy + oy, r - 1, a0, a1); ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#ff9ebb';
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy); ctx.arc(cx + ox, cy + oy, r - 5, a0, a1); ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#fff0f5';
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy); ctx.arc(cx + ox, cy + oy, r - 11, a0 + 0.14, Math.max(a0 + 0.22, a1 - 0.14)); ctx.closePath(); ctx.fill();

      // Cute red berry dot on each wedge
      const bx = cx + ox + Math.cos(midA) * (r * 0.52);
      const by = cy + oy + Math.sin(midA) * (r * 0.52);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 4, 4);

      ctx.strokeStyle = '#3b1e16';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy); ctx.arc(cx + ox, cy + oy, r - 1, a0, a1); ctx.closePath(); ctx.stroke();
    }
  }
}

export function generateBakeryTextures(scene) {
  // Checkered warm patisserie tile (64x64)
  makePixelTex(scene, 'px_kitchen_floor', 64, 64, (ctx) => {
    ctx.fillStyle = '#f5e1c3'; ctx.fillRect(0, 0, 32, 32); ctx.fillRect(32, 32, 32, 32);
    ctx.fillStyle = '#e7c79f'; ctx.fillRect(32, 0, 32, 32); ctx.fillRect(0, 32, 32, 32);
    ctx.fillStyle = '#d4ad82';
    ctx.fillRect(0, 31, 64, 1); ctx.fillRect(0, 63, 64, 1);
    ctx.fillRect(31, 0, 1, 64); ctx.fillRect(63, 0, 1, 64);
  });

  // Pixel Chef Hat (16x12)
  makePixelTex(scene, 'px_chef_hat', 16, 12, (ctx) => {
    ctx.fillStyle = '#2d1914'; ctx.fillRect(2, 2, 12, 9); ctx.fillRect(4, 0, 8, 11);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(3, 3, 10, 6); ctx.fillRect(5, 1, 6, 8);
    ctx.fillStyle = '#dce8f2'; ctx.fillRect(3, 8, 10, 2);
    ctx.fillStyle = '#e63946'; ctx.fillRect(3, 9, 10, 1);
  });

  // Pixel Chef Knife (for animated cake slicing!)
  makePixelTex(scene, 'px_knife', 32, 32, (ctx) => {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(4, 4, 18, 10);
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(6, 6, 14, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(6, 6, 12, 2);
    ctx.fillStyle = '#5c3317'; ctx.fillRect(20, 7, 10, 6);
    ctx.fillStyle = '#facc15'; ctx.fillRect(22, 9, 2, 2); ctx.fillRect(26, 9, 2, 2);
  });

  // Golden Bakery Coin (20x20)
  makePixelTex(scene, 'px_coin', 20, 20, (ctx) => {
    ctx.fillStyle = '#5c3317'; ctx.beginPath(); ctx.arc(10, 10, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(10, 10, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(9, 9, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b45309'; ctx.fillRect(9, 6, 2, 8);
  });

  // Cozy Kitchen Props: Flour Sack, Milk & Eggs, Herb Planter, Copper Tea Kettle
  makePixelTex(scene, 'prop_flour', 40, 44, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(6, 10, 28, 30); ctx.fillRect(10, 4, 20, 8);
    ctx.fillStyle = '#f4ebd9'; ctx.fillRect(9, 12, 22, 25); ctx.fillRect(12, 6, 16, 6);
    ctx.fillStyle = '#c8824e'; ctx.fillRect(9, 12, 22, 4);
    ctx.fillStyle = '#b33247'; ctx.fillRect(14, 21, 12, 6);
  });

  makePixelTex(scene, 'prop_milk_eggs', 44, 36, (ctx) => {
    // Milk bottle
    ctx.fillStyle = '#2d1810'; ctx.fillRect(4, 6, 14, 26);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(6, 12, 10, 18);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(6, 17, 10, 6);
    ctx.fillStyle = '#d9485f'; ctx.fillRect(7, 7, 8, 4);
    // Egg basket
    ctx.fillStyle = '#2d1810'; ctx.fillRect(20, 14, 22, 18);
    ctx.fillStyle = '#a46032'; ctx.fillRect(22, 20, 18, 10);
    ctx.fillStyle = '#fff8eb';
    ctx.fillRect(24, 15, 5, 6); ctx.fillRect(30, 14, 5, 7); ctx.fillRect(35, 16, 4, 5);
  });

  makePixelTex(scene, 'prop_herbs', 44, 48, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(10, 24, 24, 20);
    ctx.fillStyle = '#c25934'; ctx.fillRect(12, 26, 20, 16);
    ctx.fillStyle = '#e07a52'; ctx.fillRect(10, 24, 24, 5);
    // Lush green pixel leaves
    ctx.fillStyle = '#15803d'; ctx.fillRect(8, 10, 28, 16);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(12, 6, 20, 14);
    ctx.fillStyle = '#fef08a'; ctx.fillRect(14, 10, 4, 4); ctx.fillRect(26, 14, 4, 4);
  });

  makePixelTex(scene, 'prop_kettle', 40, 36, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(8, 10, 24, 22);
    ctx.fillStyle = '#d97706'; ctx.fillRect(10, 12, 20, 18);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(12, 14, 12, 8);
    ctx.fillStyle = '#2d1810'; ctx.fillRect(30, 14, 8, 5); ctx.fillRect(12, 4, 16, 6);
  });

  // Wooden Bakery Crate (48x48)
  makePixelTex(scene, 'st_crate', 48, 48, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(0, 0, 48, 48);
    ctx.fillStyle = '#9c5a32'; ctx.fillRect(3, 3, 42, 42);
    ctx.fillStyle = '#c47b47'; ctx.fillRect(5, 5, 38, 10); ctx.fillRect(5, 19, 38, 10); ctx.fillRect(5, 33, 38, 10);
    ctx.fillStyle = '#6e3b1e'; ctx.fillRect(5, 15, 38, 4); ctx.fillRect(5, 29, 38, 4);
    ctx.fillStyle = '#e0a26b'; ctx.fillRect(5, 5, 38, 3);
  });

  // Mixing Bowl Station (56x56)
  makePixelTex(scene, 'st_bowl', 56, 56, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(2, 2, 52, 52);
    ctx.fillStyle = '#d49a6a'; ctx.fillRect(5, 5, 46, 46);
    ctx.fillStyle = '#edd0b0'; ctx.fillRect(7, 7, 42, 6);
    ctx.fillStyle = '#263859'; ctx.beginPath(); ctx.arc(28, 30, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ea8de'; ctx.beginPath(); ctx.arc(28, 30, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5d6'; ctx.beginPath(); ctx.arc(28, 30, 11, 0, Math.PI * 2); ctx.fill();
  });

  // Cutting Board Station (56x56)
  makePixelTex(scene, 'st_board', 56, 56, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(2, 2, 52, 52);
    ctx.fillStyle = '#d49a6a'; ctx.fillRect(5, 5, 46, 46);
    ctx.fillStyle = '#5c3317'; ctx.fillRect(9, 11, 38, 34);
    ctx.fillStyle = '#f5d7a8'; ctx.fillRect(11, 13, 34, 30);
    ctx.fillStyle = '#e6bd83'; ctx.fillRect(11, 38, 34, 5);
  });

  // Brick Hearth Oven (Idle, Lit, & Turbo Blue-Gold Flame!)
  ['idle', 'lit', 'turbo'].forEach((mode) => {
    const key = mode === 'idle' ? 'st_oven' : mode === 'lit' ? 'st_oven_lit' : 'st_oven_turbo';
    makePixelTex(scene, key, 72, 72, (ctx) => {
      ctx.fillStyle = '#2b1414'; ctx.fillRect(0, 0, 72, 72);
      ctx.fillStyle = '#9c3d2d'; ctx.fillRect(4, 4, 64, 64);
      ctx.fillStyle = '#ba4d38';
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          const ox = r % 2 === 0 ? 6 : 14;
          ctx.fillRect(ox + c * 20, 6 + r * 15, 16, 11);
        }
      }
      ctx.fillStyle = '#1f0d0d';
      ctx.beginPath(); ctx.arc(36, 46, 20, Math.PI, 0); ctx.lineTo(56, 62); ctx.lineTo(16, 62); ctx.closePath(); ctx.fill();
      ctx.fillStyle = mode === 'turbo' ? '#38bdf8' : mode === 'lit' ? '#ff6b1a' : '#7a2915';
      ctx.beginPath(); ctx.ellipse(36, 56, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mode === 'turbo' ? '#fef08a' : mode === 'lit' ? '#ffe066' : '#c95c22';
      ctx.beginPath(); ctx.ellipse(36, 57, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    });
  });

  // Golden Serving Bell (56x56)
  makePixelTex(scene, 'st_bell', 56, 56, (ctx) => {
    ctx.fillStyle = '#2d1810'; ctx.fillRect(2, 2, 52, 52);
    ctx.fillStyle = '#733c24'; ctx.fillRect(5, 5, 46, 46);
    ctx.fillStyle = '#ff6b81'; ctx.fillRect(8, 8, 40, 40);
    ctx.fillStyle = '#fff5f7'; ctx.fillRect(14, 14, 28, 28);
    ctx.fillStyle = '#3b1e16'; ctx.beginPath(); ctx.arc(28, 30, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(28, 29, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7cc'; ctx.fillRect(24, 24, 5, 4);
  });

  // Trash Bin (48x48)
  makePixelTex(scene, 'st_trash', 48, 48, (ctx) => {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(6, 4, 36, 40);
    ctx.fillStyle = '#64748b'; ctx.fillRect(9, 10, 30, 31);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(6, 6, 36, 8);
    ctx.fillStyle = '#334155'; ctx.fillRect(14, 16, 4, 20); ctx.fillRect(22, 16, 4, 20); ctx.fillRect(30, 16, 4, 20);
  });

  // Cake fraction sprites (52x52) with crisp separated wedges on cut cakes!
  makePixelTex(scene, 'cake_whole', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 19, 1, 1, 0));
  makePixelTex(scene, 'cake_cut_2', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 18, 2, 2, 2.4));
  makePixelTex(scene, 'cake_cut_4', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 18, 4, 4, 2.6));
  makePixelTex(scene, 'cake_1_2', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 19, 2, 1, 1.5));
  makePixelTex(scene, 'cake_1_4', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 19, 4, 1, 1.5));
  makePixelTex(scene, 'cake_2_4', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 19, 4, 2, 1.5));
  makePixelTex(scene, 'cake_3_4', 52, 52, (ctx) => drawPixelCake(ctx, 26, 26, 19, 4, 3, 1.5));

  // Baked Golden Box icon (40x40)
  makePixelTex(scene, 'baked_box', 40, 40, (ctx) => {
    ctx.fillStyle = '#3b1e16'; ctx.fillRect(3, 6, 34, 30);
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(6, 9, 28, 24);
    ctx.fillStyle = '#ff6b81'; ctx.fillRect(17, 9, 6, 24); ctx.fillRect(6, 18, 28, 6);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(15, 16, 10, 10);
  });

  // Sparkle particle (12x12)
  makePixelTex(scene, 'sparkle', 12, 12, (ctx) => {
    ctx.fillStyle = '#fff5b8'; ctx.fillRect(5, 1, 2, 10); ctx.fillRect(1, 5, 10, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(5, 5, 2, 2);
  });
}
