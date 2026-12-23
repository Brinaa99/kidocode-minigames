/**
 * Generates crisp 16-bit pixel-art prop textures matching Ansimuz's Underwater Diving palette
 * (deep ocean navy #0f2940, reef teal #1a5869, bright cyan #6ee8f5, warm gold #ffd166).
 */

function makePixel(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  tex.refresh();
}

export function generateGameTextures(scene) {
  // 1. Crisp 16-bit Pixel Pearl (12x12)
  makePixel(scene, 'pearl', 12, 12, (ctx) => {
    const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
    // Outline
    for (let i = 4; i <= 7; i++) { px(i, 1, '#0f2940'); px(i, 10, '#0f2940'); px(1, i, '#0f2940'); px(10, i, '#0f2940'); }
    [[2,3],[3,2],[8,2],[9,3],[2,8],[3,9],[8,9],[9,8]].forEach(([x,y]) => px(x,y,'#0f2940'));
    // Body fill
    ctx.fillStyle = '#d9e8f5'; ctx.fillRect(3, 3, 6, 6);
    ctx.fillStyle = '#a3c6e3'; ctx.fillRect(4, 8, 5, 2); ctx.fillRect(8, 4, 2, 5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(3, 3, 3, 3); px(6, 3, '#fff7e6'); px(4, 2, '#f0f8ff'); px(5, 2, '#f0f8ff');
  });

  // 2. Crisp 16-bit Golden Bonus Pearl (14x14)
  makePixel(scene, 'pearl_gold', 14, 14, (ctx) => {
    ctx.fillStyle = '#3b200d';
    ctx.fillRect(4, 1, 6, 12); ctx.fillRect(2, 3, 10, 8); ctx.fillRect(1, 4, 12, 6);
    ctx.fillStyle = '#f2a93b';
    ctx.fillRect(4, 2, 6, 10); ctx.fillRect(2, 4, 10, 6);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(3, 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 4, 2, 2);
  });

  // 3. Crisp 16-bit Pixel Bubble Cage (36x36)
  makePixel(scene, 'bubble_cage', 36, 36, (ctx) => {
    const cx = 18; const cy = 18; const r = 15;
    for (let y = 0; y < 36; y++) {
      for (let x = 0; x < 36; x++) {
        const d = Math.hypot(x - cx + 0.5, y - cy + 0.5);
        if (d >= r - 1.3 && d <= r + 0.6) {
          ctx.fillStyle = '#9ef5ff';
          ctx.fillRect(x, y, 1, 1);
        } else if (d < r - 1.3) {
          ctx.fillStyle = 'rgba(92, 225, 245, 0.22)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // Pixel shine arc
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 8, 4, 2); ctx.fillRect(8, 10, 2, 3);
    ctx.fillRect(23, 25, 2, 2);
  });

  // 4. Crisp 16-bit Coral-Rock Ledge (64x18) matching Ansimuz midground teal-rock palette!
  makePixel(scene, 'reef_ledge', 64, 18, (ctx) => {
    // Dark underwater rock base
    ctx.fillStyle = '#0d2638';
    ctx.fillRect(3, 2, 58, 12); ctx.fillRect(6, 14, 52, 3); ctx.fillRect(1, 4, 62, 8);
    // Mid reef teal stone
    ctx.fillStyle = '#184b5c';
    ctx.fillRect(4, 3, 56, 10); ctx.fillRect(8, 13, 48, 2);
    // Lit coral-moss top rim
    ctx.fillStyle = '#2d7d8a';
    ctx.fillRect(4, 2, 56, 4);
    ctx.fillStyle = '#52b8b5';
    ctx.fillRect(6, 2, 52, 2);
    // Pixel coral details
    ctx.fillStyle = '#ff7d7d'; ctx.fillRect(10, 1, 4, 2); ctx.fillRect(48, 1, 5, 2);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(28, 1, 3, 2);
    // Rock pixel texture dots
    ctx.fillStyle = '#0f3347';
    [12, 22, 35, 44, 52].forEach((x) => ctx.fillRect(x, 8, 3, 2));
  });

  // 5. Pixel Mechanism Pedestal (20x20)
  const drawPed = (ctx, solved) => {
    ctx.fillStyle = '#0d2638'; ctx.fillRect(2, 10, 16, 9);
    ctx.fillStyle = '#2d6878'; ctx.fillRect(3, 11, 14, 7);
    ctx.fillStyle = '#52b8b5'; ctx.fillRect(4, 11, 12, 2);
    // Glowing pixel crystal orb on top
    ctx.fillStyle = '#0d2638'; ctx.fillRect(6, 2, 8, 8);
    ctx.fillStyle = solved ? '#4de3a4' : '#ffd166'; ctx.fillRect(7, 3, 6, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(8, 4, 2, 2);
  };
  makePixel(scene, 'mech_pedestal', 20, 20, (ctx) => drawPed(ctx, false));
  makePixel(scene, 'mech_pedestal_done', 20, 20, (ctx) => drawPed(ctx, true));

  // 6. Pixel Checkpoint Crystal Beacon (16x24)
  const drawLantern = (ctx, lit) => {
    ctx.fillStyle = '#0d2638'; ctx.fillRect(5, 11, 6, 12);
    ctx.fillStyle = '#265c6e'; ctx.fillRect(6, 12, 4, 10);
    ctx.fillStyle = '#0d2638'; ctx.fillRect(4, 2, 8, 9);
    ctx.fillStyle = lit ? '#4de3a4' : '#7ac7e0'; ctx.fillRect(5, 3, 6, 7);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(6, 4, 2, 3);
  };
  makePixel(scene, 'checkpoint_off', 16, 24, (ctx) => drawLantern(ctx, false));
  makePixel(scene, 'checkpoint_on', 16, 24, (ctx) => drawLantern(ctx, true));

  // 7. Pixel Exit Whirlpool Portal (32x32)
  makePixel(scene, 'exit_portal', 32, 32, (ctx) => {
    const cx = 16; const cy = 16;
    for (let r = 14; r >= 4; r -= 3) {
      ctx.fillStyle = r === 14 ? '#2d8fa8' : r === 11 ? '#52d6e0' : r === 8 ? '#a3f7ff' : '#fff8cc';
      for (let a = 0; a < 36; a++) {
        const ang = (a / 36) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 2, 2);
      }
    }
  });
}
