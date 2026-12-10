import Phaser from 'phaser';
import { INGREDIENTS, STARTING_INVENTORY } from './data/ingredients.js';
import { RECIPES } from './data/recipes.js';
import { InventoryManager } from './systems/InventoryManager.js';
import { CraftingEngine } from './systems/CraftingEngine.js';
import { ReactionSystem } from './systems/ReactionSystem.js';
import { OrderSystem } from './systems/OrderSystem.js';
import { WorkshopProgression } from './systems/WorkshopProgression.js';
import { AssetLoader } from './systems/AssetLoader.js';
import { AudioManager } from './systems/AudioManager.js';
import './style.css';

const W = 960;
const H = 540;

class WorkshopScene extends Phaser.Scene {
  constructor() {
    super('workshop');
  }

  preload() {
    AssetLoader.preload(this);
  }

  create() {
    this.drawRoom();
    this.drawFixtures();
    this.pickups = [];
    this.createPickups();
    this.drawCauldron();

    this.input.on('gameobjectdown', (_pointer, obj) => {
      if (!obj.pickupId) return;
      this.game.events.emit('workshop:collect', {
        id: obj.pickupId,
        onCollected: () => {
          const pop = this.add
            .text(obj.x, obj.y - 16, `+1 ${INGREDIENTS[obj.pickupId].name}`, {
              fontFamily: 'system-ui, sans-serif',
              fontSize: '11px',
              fontStyle: 'bold',
              color: '#fef3c7',
              backgroundColor: '#2b1a12',
              padding: { x: 5, y: 2 },
            })
            .setOrigin(0.5)
            .setDepth(12);
          this.tweens.add({ targets: pop, y: pop.y - 28, alpha: 0, duration: 900, onComplete: () => pop.destroy() });
          obj.disableInteractive();
          obj.setAlpha(0.3);
          obj.clearTint();
          this.tweens.add({ targets: obj, y: obj.y - 8, alpha: 0.35, duration: 180 });
          this.checkRestockButton();
        },
      });
    });

    this.onReaction = (data) => this.react(data);
    this.onUpgrade = (id) => this.applyUpgrade(id);
    this.onRestock = () => this.restockPickups();

    this.game.events.on('workshop:reaction', this.onReaction);
    this.game.events.on('workshop:upgrade', this.onUpgrade);
    this.game.events.on('workshop:restock', this.onRestock);

    this.events.once('shutdown', () => {
      this.game.events.off('workshop:reaction', this.onReaction);
      this.game.events.off('workshop:upgrade', this.onUpgrade);
      this.game.events.off('workshop:restock', this.onRestock);
    });
  }

  checkRestockButton() {
    const remaining = this.pickups.filter((p) => p.input?.enabled).length;
    if (remaining === 0 && !this.restockBtn) {
      this.restockBtn = this.add
        .text(380, 486, '[ RESTOCK GATHERING TRAY ]', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#edcf95',
          backgroundColor: '#3a2b34',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .setDepth(8);
      this.restockBtn.on('pointerdown', () => this.restockPickups());
    }
  }

  restockPickups() {
    const baseY = { mooncap: 354, bitterroot: 354, glowmoss: 354, emberseed: 354 };
    for (const p of this.pickups) {
      p.setAlpha(1)
        .setY(baseY[p.pickupId] ?? 300)
        .setInteractive({ useHandCursor: true });
    }
    if (this.restockBtn) {
      this.restockBtn.destroy();
      this.restockBtn = null;
    }
  }

  drawRoom() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x573b41, 0x573b41, 0x342432, 0x342432, 1);
    g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 16) {
      g.fillStyle(x % 64 === 0 ? 0x68494c : 0x624348, 0.85);
      g.fillRect(x, 0, 13, 250);
      g.fillStyle(0x8b6053, 0.32);
      g.fillRect(x + 2, 1, 2, 247);
    }
    g.fillStyle(0x32232f);
    g.fillRect(0, 244, W, 18);
    g.fillStyle(0xa46b4d);
    g.fillRect(0, 245, W, 5);
    g.fillStyle(0x291d29);
    g.fillRect(0, 262, W, H - 262);
    for (let y = 264; y < H; y += 28) {
      g.fillStyle(y % 56 === 0 ? 0x513337 : 0x493039);
      g.fillRect(0, y, W, 25);
      g.lineStyle(1, 0x221a25, 0.6);
      for (let x = (y % 56) * -1; x < W; x += 92) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 25);
        g.strokePath();
      }
    }
    g.fillStyle(0x241c2a); g.fillRoundedRect(54, 44, 164, 190, 78);
    g.fillStyle(0x82ac9c); g.fillRoundedRect(64, 54, 144, 177, 67);
    g.fillStyle(0xc8d3a6, 0.45); g.fillRoundedRect(70, 61, 132, 164, 62);
    g.fillStyle(0xd7d29d, 0.4);
    g.fillRect(75, 74, 118, 4); g.fillRect(75, 106, 118, 3); g.fillRect(75, 141, 118, 4); g.fillRect(75, 181, 118, 3);
    g.fillRect(131, 64, 4, 164);
    g.fillStyle(0xd4a576); g.fillRoundedRect(43, 225, 186, 18, 3);
    g.fillStyle(0x7c4c43); g.fillRect(55, 237, 12, 15); g.fillRect(202, 237, 12, 15);
    g.fillStyle(0xd4a054, 0.11); g.fillEllipse(620, 204, 270, 155);
    g.lineStyle(2, 0x211a27); g.beginPath(); g.moveTo(620, 0); g.lineTo(620, 76); g.strokePath();
    g.fillStyle(0x352431); g.fillRoundedRect(597, 67, 46, 35, 5);
    g.fillStyle(0xf1c977); g.fillRect(604, 77, 32, 15);
    g.fillStyle(0xffe4a3, 0.3); g.fillEllipse(620, 104, 68, 26);

    this.dust = [];
    for (let i = 0; i < 28; i += 1) {
      const p = this.add.rectangle(250 + ((i * 97) % 440), 90 + ((i * 37) % 190), 2, 2, 0xf4d9a0, 0.55);
      this.dust.push({ p, base: p.y, phase: i * 0.73 });
    }
  }

  drawFixtures() {
    const g = this.add.graphics();
    g.fillStyle(0x372733); g.fillRoundedRect(274, 42, 294, 146, 5);
    g.fillStyle(0x98644c); g.fillRect(270, 48, 302, 10); g.fillRect(270, 104, 302, 9); g.fillRect(270, 162, 302, 10);
    g.fillStyle(0xd8ac6d); g.fillRect(276, 49, 290, 3); g.fillRect(276, 105, 290, 2); g.fillRect(276, 163, 290, 2);
    for (const [x, y, c] of [[299, 74, 0x8abb67], [335, 65, 0xd99f63], [371, 74, 0x8f76ae], [420, 63, 0xc7d6c5], [474, 72, 0x66b0a2], [526, 69, 0xe2bb69]]) {
      g.fillStyle(0x342632); g.fillRoundedRect(x, y, 24, 30, 4);
      g.fillStyle(c); g.fillRect(x + 5, y + 5, 14, 17);
      g.fillStyle(0xdcc89e); g.fillRect(x + 7, y - 4, 10, 6);
    }
    g.fillStyle(0x2d2029); g.fillRect(318, 340, 387, 116);
    g.fillStyle(0x9d6345); g.fillRoundedRect(296, 324, 430, 25, 4);
    g.fillStyle(0xc48a5d); g.fillRect(302, 326, 418, 5);
    g.fillStyle(0x64413b); g.fillRect(328, 348, 11, 91); g.fillRect(681, 348, 11, 91);
    g.fillStyle(0x3c282f); g.fillRect(353, 365, 304, 58);
    g.lineStyle(1, 0xd69c60, 0.35); g.strokeRoundedRect(352, 364, 306, 60, 3);
    g.fillStyle(0x362631); g.fillRoundedRect(752, 248, 169, 222, 8);
    g.fillStyle(0x855144); g.fillRoundedRect(762, 259, 149, 198, 6);
    g.fillStyle(0x372832); g.fillRoundedRect(778, 273, 116, 166, 4);
    g.fillStyle(0xb87048); g.fillRoundedRect(852, 218, 31, 76, 8);
    g.fillStyle(0x52333a); g.fillRect(856, 220, 21, 8);
    g.fillStyle(0x171821); g.fillRoundedRect(790, 431, 90, 22, 4);
    g.fillStyle(0xf4a957, 0.27); g.fillEllipse(835, 303, 104, 80);
    g.fillStyle(0x412934); g.fillRoundedRect(775, 188, 27, 59, 6);
    g.fillStyle(0x9c6b4b); g.fillRoundedRect(771, 181, 35, 12, 4);
    g.fillStyle(0xd1a75d, 0.45); g.fillRect(780, 192, 17, 3);
    g.fillStyle(0x69423a); g.fillRect(63, 376, 124, 77);
    g.lineStyle(3, 0x33242e); g.strokeRect(64, 377, 122, 76);
    g.lineStyle(2, 0xb27a50, 0.7);
    g.beginPath(); g.moveTo(68, 390); g.lineTo(181, 390); g.moveTo(68, 414); g.lineTo(181, 414); g.moveTo(68, 438); g.lineTo(181, 438); g.strokePath();
    g.fillStyle(0xd7ccac); g.fillRoundedRect(214, 271, 135, 44, 3);
    g.fillStyle(0x675251); g.fillRect(225, 279, 91, 3); g.fillRect(225, 287, 107, 2); g.fillRect(225, 294, 80, 2);
    g.fillStyle(0x527b68); g.fillRect(326, 279, 12, 23);
  }

  createPickups() {
    const pickups = [
      ['mooncap', 83, 354], ['bitterroot', 142, 354], ['glowmoss', 205, 354], ['emberseed', 268, 354],
      ['honey', 307, 300], ['riverSalt', 367, 300], ['quartz', 427, 300], ['sulfur', 487, 300],
      ['mint', 547, 300], ['dew', 607, 300], ['lemonJuice', 657, 300], ['chalk', 703, 300],
    ];
    for (const [id, x, y] of pickups) {
      const icon = this.add.image(x, y, `ingredient-${id}`).setDisplaySize(42, 42).setInteractive({ useHandCursor: true });
      icon.pickupId = id;
      icon.on('pointerover', () => {
        if (icon.input?.enabled) {
          icon.setTint(0xfff3c4);
          this.trayLabel.setText(`${INGREDIENTS[id].name.toUpperCase()} · CLICK TO GATHER`);
        }
      });
      icon.on('pointerout', () => {
        icon.clearTint();
        this.trayLabel.setText('GATHERING TRAY  ·  CLICK A MATERIAL TO COLLECT');
      });
      this.pickups.push(icon);
    }
    this.trayLabel = this.add
      .text(380, 466, 'GATHERING TRAY  ·  CLICK A MATERIAL TO COLLECT', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#dbb98d',
        letterSpacing: 1.1,
      })
      .setOrigin(0.5);
  }

  drawCauldron() {
    const g = this.add.graphics();
    g.fillStyle(0x201c28); g.fillEllipse(835, 372, 137, 31);
    g.fillStyle(0x765940); g.fillRoundedRect(782, 325, 106, 61, 22);
    g.fillStyle(0x3a353d); g.fillRoundedRect(788, 318, 94, 53, 21);
    g.fillStyle(0x877257); g.fillRoundedRect(785, 316, 100, 17, 8);
    g.fillStyle(0x4d8880); g.fillEllipse(835, 322, 79, 11);
    g.lineStyle(3, 0xb9945b); g.strokeEllipse(835, 321, 100, 20);
    g.lineStyle(5, 0x8d6943); g.beginPath(); g.moveTo(801, 365); g.lineTo(794, 397); g.moveTo(867, 365); g.lineTo(876, 397); g.strokePath();

    this.add.image(835, 352, 'workshop-cauldron').setScale(1.9).setDepth(3);
    this.potionGlow = this.add.ellipse(835, 319, 78, 12, 0x83d2a1, 0.2).setDepth(4);
    this.bubbles = [];
    for (let i = 0; i < 6; i += 1) {
      const b = this.add.circle(811 + i * 9, 320, 2 + (i % 2), 0xb9edcf, 0.65).setDepth(5);
      this.bubbles.push({ b, phase: i * 0.86 });
    }
    this.add.text(835, 411, 'COPPER CAULDRON', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#c99e65',
      letterSpacing: 1.4,
    }).setOrigin(0.5);
  }

  react(data) {
    const col = Phaser.Display.Color.HexStringToColor(data.color || '#9c80bd').color;
    this.potionGlow.setFillStyle(col, 0.5);
    this.tweens.add({ targets: this.potionGlow, alpha: 0.1, duration: 1200 });
    const ripple = this.add.image(835, 319, 'mixing-ripple').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8).setScale(0.1).setDepth(6);
    this.tweens.add({ targets: ripple, scale: 1.1, alpha: 0, duration: 750, onComplete: () => ripple.destroy() });
    for (const b of this.bubbles) {
      b.b.setFillStyle(col);
      this.tweens.add({
        targets: b.b,
        y: b.b.y - 28,
        alpha: 0,
        duration: 650,
        onComplete: () => b.b.setPosition(b.b.x, 319).setAlpha(0.65),
      });
    }
    this.cameras.main.shake(110, 0.0015);
    this.time.delayedCall(260, () => this.tweens.add({ targets: this.potionGlow, scaleX: 1.2, yoyo: true, duration: 220 }));
  }

  applyUpgrade(id) {
    const g = this.add.graphics().setDepth(6);
    if (id === 'shelves') {
      g.fillStyle(0x9f704d); g.fillRect(275, 191, 298, 7);
      g.fillStyle(0xd7a767); g.fillRect(279, 192, 290, 2);
      for (let i = 0; i < 5; i += 1) {
        const x = 300 + i * 49;
        g.fillStyle([0x93ae72, 0xb7a075, 0x7b9e91][i % 3]);
        g.fillRoundedRect(x, 168 + (i % 2) * 5, 19, 22, 4);
        g.fillStyle(0xddc28c);
        g.fillRect(x + 5, 163 + (i % 2) * 5, 9, 5);
      }
    } else if (id === 'stove') {
      g.fillStyle(0xe8814c, 0.45); g.fillEllipse(834, 302, 126, 75);
      g.fillStyle(0xf3be69, 0.5); g.fillEllipse(834, 302, 70, 48);
      g.fillStyle(0xe5bd74); g.fillRect(811, 457, 48, 4);
    } else if (id === 'greenhouse') {
      for (let i = 0; i < 7; i += 1) {
        const x = 74 + i * 18;
        g.lineStyle(2, 0x4c875b);
        g.beginPath(); g.moveTo(x, 217); g.lineTo(x + (i % 2 ? 4 : -3), 155 - (i % 3) * 11); g.strokePath();
        g.fillStyle(0x89b577); g.fillEllipse(x + (i % 2 ? 7 : -3), 171 - (i % 3) * 10, 12, 6);
        g.fillStyle(0xb6cf8f); g.fillRect(x - 2, 154 - (i % 3) * 10, 3, 3);
      }
    }
    this.tweens.add({ targets: g, alpha: 0.72, yoyo: true, duration: 600 });
  }

  update(time) {
    for (const d of this.dust) d.p.y = d.base + Math.sin(time / 850 + d.phase) * 4;
    for (const b of this.bubbles) b.b.y = 318 + Math.sin(time / 470 + b.phase) * 2;
  }
}

class AlchemistApp {
  constructor(game) {
    this.game = game;
    this.inventory = new InventoryManager(STARTING_INVENTORY);
    this.progress = new WorkshopProgression();
    this.crafting = new CraftingEngine(RECIPES);
    this.reactions = new ReactionSystem();
    this.orders = new OrderSystem();
    this.audio = new AudioManager();
    this.discovered = [];
    this.cauldron = [];
    this.tool = 'none';
    this.temperature = 22;
    this.panel = 'inventory';
    this.started = false;
    this.bind();
  }

  startSession() {
    if (this.started) return;
    this.started = true;
    document.querySelector('#menu-overlay').classList.add('hidden');
    this.audio.start();
    this.toast(
      'A QUIET BEGINNING',
      'The workbench is yours. Look over the materials on the tray.',
      'Click ingredients in the tray to collect them, or click + / drag from your Satchel into the cauldron.'
    );
  }

  bind() {
    // Bind on game.events (always initialized synchronously) instead of getScene()
    this.game.events.on('workshop:collect', ({ id, onCollected }) => {
      if (this.collect(id)) {
        onCollected?.();
      }
    });

    document.querySelector('#start-game').onclick = () => this.startSession();
    const openHowTo = () => document.querySelector('#howto-overlay').classList.remove('hidden');
    const closeHowTo = () => document.querySelector('#howto-overlay').classList.add('hidden');
    document.querySelector('#howto-button').onclick = openHowTo;
    document.querySelector('#menu-howto').onclick = openHowTo;
    document.querySelector('#close-howto').onclick = closeHowTo;
    document.querySelector('#howto-done').onclick = closeHowTo;
    document.querySelector('#howto-overlay').onclick = (e) => {
      if (e.target.id === 'howto-overlay') closeHowTo();
    };
    document.querySelectorAll('.tool-btn').forEach((b) => {
      b.onclick = () => this.openPanel(b.dataset.panel);
    });
    document.querySelector('#close-panel').onclick = () => {
      document.querySelector('#side-panel').classList.add('collapsed');
    };
    document.querySelector('#mix-button').onclick = () => this.mix();
    document.querySelector('#clear-mix').onclick = () => this.clearMix();
    document.querySelector('#heat-up').onclick = () => this.setTemp(this.temperature + 5);
    document.querySelector('#heat-down').onclick = () => this.setTemp(this.temperature - 5);
    document.querySelectorAll('.heat-preset').forEach((b) => {
      b.onclick = () => {
        this.setTemp(Number(b.dataset.temp));
        this.audio.chime(460);
      };
    });

    document.querySelectorAll('.lab-tool').forEach((b) => {
      b.onclick = () => {
        this.tool = b.dataset.tool;
        document.querySelectorAll('.lab-tool').forEach((x) => x.classList.toggle('selected', x === b));
        document.querySelector('#tool-label').textContent = `TOOL · ${this.tool.toUpperCase()}`;
      };
    });

    const drop = document.querySelector('#cauldron-drop');
    drop.ondragover = (e) => e.preventDefault();
    drop.ondrop = (e) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/ingredient');
      if (id) this.addToCauldron(id);
    };

    document.querySelector('#pause-button').onclick = () => {
      document.querySelector('#pause-overlay').classList.remove('hidden');
    };
    document.querySelector('#resume-button').onclick = document.querySelector('#resume-lower').onclick = () => {
      document.querySelector('#pause-overlay').classList.add('hidden');
    };
    document.querySelector('#sound-setting').onchange = (e) => {
      this.audio.setEnabled(e.target.checked);
    };
    document.querySelector('#fullscreen').onclick = () => {
      const frame = document.querySelector('#app');
      if (document.fullscreenElement) document.exitFullscreen?.();
      else frame.requestFullscreen?.();
    };

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.querySelector('#menu-overlay').classList.contains('hidden')) return;
        document.querySelector('#pause-overlay').classList.toggle('hidden');
      }
      if (e.key === 'Enter') {
        if (!document.querySelector('#menu-overlay').classList.contains('hidden')) {
          this.startSession();
        } else if (this.cauldron.length === 2) {
          this.mix();
        }
      }
    });
  }

  collect(id) {
    if (!this.started) return false;
    if (!this.inventory.add(id)) {
      this.toast('SATCHEL FULL', 'There is no room for more ingredients.', 'Use materials in the cauldron to free space.');
      return false;
    }
    this.audio.chime(490);
    this.refresh();
    this.toast('GATHERED', INGREDIENTS[id].name, 'Added to your satchel. Click + or drag it to the cauldron.');
    return true;
  }

  setTemp(value) {
    this.temperature = Math.max(10, Math.min(80, value));
    document.querySelector('#heat-readout').textContent = `${this.temperature}°`;
    document.querySelector('#heat-fill').style.width = `${((this.temperature - 10) / 70) * 100}%`;
    const warm = this.temperature > 45;
    document.querySelector('#heat-fill').style.background = warm ? '#eb9460' : '#82cda0';
  }

  addToCauldron(id) {
    if (this.cauldron.length >= 2 || !this.inventory.count(id) || this.cauldron.includes(id)) return;
    this.cauldron.push(id);
    this.refreshCauldron();
    this.audio.chime(520);
  }

  clearMix() {
    this.cauldron = [];
    this.refreshCauldron();
  }

  refreshCauldron() {
    const box = document.querySelector('#cauldron-slots');
    box.innerHTML = this.cauldron.length
      ? this.cauldron
          .map(
            (id) =>
              `<div class="mix-chip" data-id="${id}"><img src="${this.iconPath(INGREDIENTS[id])}" alt=""><span>${INGREDIENTS[id].name}</span><button aria-label="Remove">×</button></div>`
          )
          .join('')
      : '<span class="drop-hint">Drag or click + on ingredients to experiment</span>';
    box.querySelectorAll('.mix-chip button').forEach((b) => {
      b.onclick = () => {
        this.cauldron = this.cauldron.filter((x) => x !== b.closest('.mix-chip').dataset.id);
        this.refreshCauldron();
      };
    });
    document.querySelector('#mix-button').disabled = this.cauldron.length !== 2;
    this.updateCoach();
  }

  mix() {
    if (this.cauldron.length !== 2) return;
    const result = this.crafting.attempt({
      ingredients: this.cauldron,
      tool: this.tool,
      temperature: this.temperature,
      inventory: this.inventory,
      discovered: this.discovered,
    });
    const description = this.reactions.describe(result);
    this.game.events.emit('workshop:reaction', { color: result.recipe?.color || '#9c80bd' });
    if (result.kind === 'success') {
      if (result.first) this.discovered.push(result.recipe.id);
      this.inventory.add(`potion:${result.recipe.id}`);
      this.audio.chime(700);
      this.toast(description.title, result.recipe.name, description.body);
      if (result.first) this.progress.earn(2);
      this.cauldron = [];
      this.openPanel('journal');
    } else {
      this.audio.chime(result.kind === 'temperature' ? 340 : 220);
      this.toast(description.title, description.body, result.message || 'Try another careful combination.');
      if (result.kind === 'unknown') {
        this.cauldron = [];
      }
    }
    this.refreshCauldron();
    this.refresh();
  }

  deliver(orderId) {
    const order = this.orders.orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'waiting' || !this.inventory.count(`potion:${order.product}`)) return;
    this.inventory.remove(`potion:${order.product}`);
    const reward = this.orders.deliver(orderId, order.product, this.progress.coins);
    if (!reward) return;
    this.progress.coins = reward.coins;
    this.audio.chime(880);
    this.refresh();
    this.openPanel('orders');
    this.toast('ORDER COMPLETE', `+${order.reward} gold · ${order.customer}`, order.thanks);
  }

  buy(id) {
    const u = this.progress.buy(id);
    if (!u) {
      this.toast('NOT QUITE YET', 'You need a few more gold pieces.', 'Fill a customer order to earn more.');
      return;
    }
    this.game.events.emit('workshop:upgrade', id);
    this.refresh();
    this.openPanel('upgrades');
    this.toast('WORKSHOP RESTORED', u.label, 'A little more warmth in the old place.');
  }

  openPanel(name) {
    this.panel = name;
    document.querySelector('#side-panel').classList.remove('collapsed');
    document.querySelectorAll('.tool-btn').forEach((b) => b.classList.toggle('active', b.dataset.panel === name));
    const heads = {
      inventory: ['YOUR SATCHEL', 'Ingredients'],
      journal: ['FIELD JOURNAL', 'Discoveries'],
      orders: ['AT THE DOOR', 'Customer orders'],
      upgrades: ['RESTORATION', 'Make it yours'],
    };
    document.querySelector('#panel-kicker').textContent = heads[name][0];
    document.querySelector('#panel-title').textContent = heads[name][1];
    this.renderPanel();
  }

  renderPanel() {
    const root = document.querySelector('#panel-content');
    if (this.panel === 'inventory') root.innerHTML = this.renderInventory();
    if (this.panel === 'journal') root.innerHTML = this.renderJournal();
    if (this.panel === 'orders') root.innerHTML = this.renderOrders();
    if (this.panel === 'upgrades') root.innerHTML = this.renderUpgrades();
    root.querySelectorAll('[data-info]').forEach((e) => {
      e.onclick = () => this.inspect(e.dataset.info);
    });
    root.querySelectorAll('[data-quick-add]').forEach((e) => {
      e.onclick = (ev) => {
        ev.stopPropagation();
        this.addToCauldron(e.dataset.quickAdd);
      };
    });
    root.querySelectorAll('.ingredient-card').forEach((e) => {
      e.ondragstart = (ev) => ev.dataTransfer.setData('text/ingredient', e.dataset.ingredient);
    });
    root.querySelectorAll('[data-deliver]').forEach((e) => {
      e.onclick = () => this.deliver(e.dataset.deliver);
    });
    root.querySelectorAll('[data-buy]').forEach((e) => {
      e.onclick = () => this.buy(e.dataset.buy);
    });
  }

  renderInventory() {
    return `<div class="panel-intro">Ready for curious hands. <b>Drag an ingredient or click + to add it to the cauldron.</b></div><div class="item-grid">${
      Object.entries(this.inventory.snapshot())
        .filter(([id]) => !id.startsWith('potion:'))
        .map(([id, n]) => {
          const d = INGREDIENTS[id];
          return `<article class="ingredient-card" draggable="true" data-ingredient="${id}"><button type="button" class="quick-add-btn" data-quick-add="${id}" title="Add to cauldron">+</button><button class="item-art" data-info="${id}" title="Inspect ${d.name}"><img src="${this.iconPath(d)}" alt="${d.name}"></button><b>${d.name}</b><small>${d.type.toUpperCase()} · ${d.state}</small><i>×${n}</i></article>`;
        })
        .join('') || '<p class="empty-state">Your satchel is waiting to be filled. Gather ingredients from the workbench tray.</p>'
    }</div>${this.renderPotions()}`;
  }

  renderPotions() {
    const ps = Object.entries(this.inventory.snapshot()).filter(([id]) => id.startsWith('potion:'));
    return ps.length
      ? `<h3 class="section-label">BOTTLED</h3><div class="item-grid">${ps
          .map(([id, n]) => {
            const r = RECIPES.find((x) => x.id === id.slice(7));
            return `<article class="ingredient-card potion-card"><div class="item-art"><img src="./assets/potions/${r.icon}.svg" alt="${r.name}"></div><b>${r.name}</b><small>READY TO DELIVER</small><i>×${n}</i></article>`;
          })
          .join('')}</div>`
      : '';
  }

  renderJournal() {
    const discoveredHtml = this.discovered.length
      ? this.discovered
          .map((id) => {
            const r = RECIPES.find((x) => x.id === id);
            return `<article class="recipe-entry"><img src="./assets/potions/${r.icon}.svg" alt=""><div><small>DISCOVERED FORMULA</small><b>${r.name}</b><p>${r.ingredients.map((x) => INGREDIENTS[x].name).join(' + ')} · ${r.tool} · ${r.min}–${r.max}°</p><em>${r.note}</em></div></article>`;
          })
          .join('')
      : '';

    const clueHtml = RECIPES.filter((r) => !this.discovered.includes(r.id))
      .map((r) => {
        const orderFor = this.orders.open.find((o) => o.product === r.id);
        return `<article class="recipe-entry clue-card"><div class="journal-glyph">?</div><div><span class="clue-badge">${
          orderFor ? `NEEDED BY ${orderFor.customer.toUpperCase()}` : 'APPRENTICE CLUE'
        }</span><b>${r.name}</b><p>${r.clue}</p></div></article>`;
      })
      .join('');

    return `<div class="panel-intro">Use the <b>Apprentice Clues</b> below to brew remedies, then unlock their full science notes!</div><div class="journal-list">${discoveredHtml}${clueHtml}</div>`;
  }

  renderOrders() {
    return `<div class="panel-intro">Listen to what your neighbors need. Deliver a matching potion from your satchel for gold.</div><div class="order-list">${this.orders.orders
      .map(
        (o) =>
          `<article class="order-card ${o.status}"><img class="customer-portrait" src="./assets/characters/${o.id}.svg" alt="${o.customer}" /><div class="order-copy"><small>${
            o.status === 'served' ? 'SERVED' : 'NEIGHBOR · WAITING'
          }</small><b>${o.customer}</b><p>${o.request}</p><div class="request-tag">WANTS · ${
            RECIPES.find((r) => r.id === o.product).name
          }</div>${
            o.status === 'waiting'
              ? `<button data-deliver="${o.id}" ${
                  this.inventory.count(`potion:${o.product}`) ? '' : 'disabled'
                }>${
                  this.inventory.count(`potion:${o.product}`) ? 'DELIVER POTION' : 'MAKE THIS POTION'
                } <span>+${o.reward} G</span></button>`
              : '<em class="served-note">Thank you for your care.</em>'
          }</div></article>`
      )
      .join('')}</div>`;
  }

  renderUpgrades() {
    const xs = [
      ['shelves', 'Woven Ingredient Shelves', 'A place for each gathered material.', '15'],
      ['stove', 'Copper-Bellied Stove', 'A steadier flame for careful warming.', '18'],
      ['greenhouse', 'Repaired Glasshouse', 'New herbs begin to grow among the panes.', '24'],
    ];
    return `<div class="panel-intro">Small repairs make a home for good work. <b>You have ${this.progress.coins} gold.</b></div><div class="upgrade-list">${xs
      .map(
        ([id, title, desc, cost]) =>
          `<article class="upgrade-card ${this.progress.upgrades[id] ? 'restored' : ''}"><div class="upgrade-mark">${
            this.progress.upgrades[id] ? '✓' : '+'
          }</div><div><b>${title}</b><p>${desc}</p><small>${
            this.progress.upgrades[id] ? 'RESTORED' : `${cost} GOLD`
          }</small></div><button data-buy="${id}" ${
            this.progress.upgrades[id] || this.progress.coins < Number(cost) ? 'disabled' : ''
          }>${this.progress.upgrades[id] ? 'DONE' : 'RESTORE'}</button></article>`
      )
      .join(
        ''
      )}</div><div class="learning-note"><small>WORKSHOP NOTE</small><p>Heating can speed dissolving and diffusion, but it does not make every solid soluble. Observe each material before and after mixing.</p></div>`;
  }

  inspect(id) {
    const d = INGREDIENTS[id];
    if (!d) return;
    const root = document.querySelector('#panel-content');
    root.innerHTML = `<button class="back-link" id="back-to-list">← BACK TO SATCHEL</button><div class="inspection"><div class="inspect-art"><img src="${this.iconPath(
      d
    )}" alt=""></div><small>${d.type.toUpperCase()} · ${d.state.toUpperCase()} · ${d.rarity.toUpperCase()}</small><h3>${
      d.name
    }</h3><p>${d.lore}</p><div class="fact-box"><small>OBSERVATION / REAL-WORLD NOTE</small><p>${
      d.fact
    }</p></div><b class="inspect-count">IN SATCHEL · ${this.inventory.count(
      id
    )}</b><button class="primary-button" id="add-to-bowl">ADD TO CAULDRON</button></div>`;
    document.querySelector('#back-to-list').onclick = () => this.renderPanel();
    document.querySelector('#add-to-bowl').onclick = () => {
      this.addToCauldron(id);
      document.querySelector('#side-panel').classList.add('collapsed');
    };
  }

  iconPath(d) {
    return `./assets/ingredients/${d.file || `${d.icon}.svg`}`;
  }

  updateCoach() {
    const coachEl = document.querySelector('#coach-text');
    if (!coachEl) return;

    const readyOrder = this.orders.open.find((o) => this.inventory.count(`potion:${o.product}`) > 0);
    const ordersTab = document.querySelector('.tool-btn[data-panel="orders"]');
    if (ordersTab) ordersTab.classList.toggle('has-ready', Boolean(readyOrder));

    if (readyOrder) {
      const r = RECIPES.find((x) => x.id === readyOrder.product);
      coachEl.innerHTML = `You have <b>${r.name}</b>! Open <b>Orders</b> and click <b>DELIVER POTION</b> for ${readyOrder.customer} (+${readyOrder.reward}G).`;
      return;
    }

    if (this.cauldron.length === 2) {
      coachEl.innerHTML = 'Choose the matching <b>Tool</b> &amp; <b>Heat</b> (Cool/Warm/Hot), then click <b>BREW MIXTURE</b>!';
      return;
    }

    const nextOrder = this.orders.open[0];
    if (nextOrder) {
      const r = RECIPES.find((x) => x.id === nextOrder.product);
      coachEl.innerHTML = `<b>Goal (${nextOrder.customer}):</b> Brew <b>${r.name}</b> &mdash; ${r.clue}`;
      return;
    }

    coachEl.innerHTML = 'All neighbors served! Spend Gold in <b>Restore</b> or discover all 7 formulas in <b>Journal</b>.';
  }

  refresh() {
    document.querySelector('#coins').textContent = this.progress.coins;
    document.querySelector('#bag-count').textContent = `${this.inventory.used}/${this.inventory.capacity}`;
    document.querySelector('#recipe-count').textContent = this.discovered.length;
    document.querySelector('#order-count').textContent = this.orders.open.length;
    if (this.panel) this.renderPanel();
    this.updateCoach();
  }

  toast(kicker, title, body) {
    document.querySelector('#toast-kicker').textContent = kicker;
    document.querySelector('#toast-title').textContent = title;
    document.querySelector('#toast-body').textContent = body;
    const t = document.querySelector('#toast');
    t.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('visible'), 5200);
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#372832',
  pixelArt: true,
  antialias: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [WorkshopScene],
});

const app = new AlchemistApp(game);
app.setTemp(22);
app.refresh();
window.workshopGame = game;
window.workshopApp = app;
