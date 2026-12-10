import Phaser from 'phaser';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
    this.diorama = null;
    this.runner = null;
    this.runnerShadow = null;
    this.bat = null;
    this.clouds = [];
  }

  create() {
    this.buildBackdrop();
    this.onResize = () => {
      if (this.scene.isActive('MenuScene')) this.buildBackdrop();
    };
    this.scale.on('resize', this.onResize);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize));
  }

  buildBackdrop() {
    if (this.diorama) this.diorama.destroy(true);
    this.diorama = this.add.container(0, 0);
    this.clouds = [];

    const { width, height } = this.scale;

    // Multi-stop daytime sky gradient
    const skyGfx = this.add.graphics();
    skyGfx.fillGradientStyle(0x60a5fa, 0x60a5fa, 0xdff6fc, 0xdff6fc, 1);
    skyGfx.fillRect(0, 0, width, height * 0.72);
    skyGfx.fillGradientStyle(0xdff6fc, 0xdff6fc, 0xbfe9f2, 0xbfe9f2, 1);
    skyGfx.fillRect(0, height * 0.7, width, height * 0.35);
    this.diorama.add(skyGfx);

    // Warm sun + atmospheric halo
    const sunX = width * 0.78;
    const sunY = height * 0.2;
    const halo = this.add.image(sunX, sunY, 'fx_light').setDisplaySize(260, 260).setAlpha(0.45).setTint(0xfef08a).setBlendMode(Phaser.BlendModes.ADD);
    const sunDisc = this.add.circle(sunX, sunY, 34, 0xfef9c3, 0.9);
    this.diorama.add([halo, sunDisc]);

    // Soft drifting clouds made from cloud platform tiles
    for (let i = 0; i < 4; i += 1) {
      const cx = width * (0.14 + i * 0.26);
      const cy = height * (0.16 + (i % 2) * 0.11);
      const cloud = this.add.container(cx, cy).setAlpha(0.75);
      const c1 = this.add.image(-38, 0, 'tiles', 153).setDisplaySize(44, 44);
      const c2 = this.add.image(0, 0, 'tiles', 154).setDisplaySize(44, 44);
      const c3 = this.add.image(38, 0, 'tiles', 155).setDisplaySize(44, 44);
      cloud.add([c1, c2, c3]);
      cloud.driftSpeed = 8 + i * 3;
      this.clouds.push(cloud);
      this.diorama.add(cloud);
    }

    // Distant hills and trees from Kenney background tiles
    const bgSize = 76;
    const cols = Math.ceil(width / bgSize) + 1;
    const horizonY = height - bgSize * 2.25;
    for (let c = 0; c < cols; c += 1) {
      const topTile = this.add.image(c * bgSize + bgSize / 2, horizonY, 'bg_tiles', c % 4).setDisplaySize(bgSize, bgSize).setAlpha(0.95);
      const midTile = this.add.image(c * bgSize + bgSize / 2, horizonY + bgSize, 'bg_tiles', 8 + (c % 4)).setDisplaySize(bgSize, bgSize).setAlpha(0.95);
      const lowTile = this.add.image(c * bgSize + bgSize / 2, horizonY + bgSize * 2, 'bg_tiles', 16 + (c % 4)).setDisplaySize(bgSize, bgSize).setAlpha(0.95);
      this.diorama.add([topTile, midTile, lowTile]);
    }

    // Grass ground strip + scenic props
    const ts = 54;
    const groundCols = Math.ceil(width / ts) + 1;
    const groundY = height - ts * 1.5;
    for (let c = 0; c < groundCols; c += 1) {
      const gx = c * ts + ts / 2;
      const grass = this.add.image(gx, groundY, 'tiles', 2).setDisplaySize(ts, ts);
      const dirt = this.add.image(gx, groundY + ts, 'tiles', 24).setDisplaySize(ts, ts);
      this.diorama.add([grass, dirt]);

      if (c % 5 === 1) {
        const fern = this.add.image(gx, groundY - ts * 0.85, 'tiles', c % 2 === 0 ? 124 : 125).setDisplaySize(ts * 0.85, ts * 0.85);
        this.diorama.add(fern);
      } else if (c % 7 === 3) {
        const fence = this.add.image(gx, groundY - ts * 0.85, 'tiles', 105).setDisplaySize(ts * 0.9, ts * 0.9);
        this.diorama.add(fence);
      } else if (c % 11 === 5) {
        const shroom = this.add.image(gx, groundY - ts * 0.82, 'tiles', 128).setDisplaySize(ts * 0.75, ts * 0.75);
        this.diorama.add(shroom);
      }
    }

    const sign = this.add.image(width * 0.1, groundY - ts * 0.85, 'tiles', 88).setDisplaySize(ts * 0.9, ts * 0.9);
    this.diorama.add(sign);

    // Coins & Goal Flag with subtle glow
    for (let i = 0; i < 4; i += 1) {
      const cx = width * 0.25 + i * 74;
      const cy = groundY - ts * 1.15;
      const glow = this.add.image(cx, cy, 'fx_light').setDisplaySize(54, 54).setAlpha(0.28).setTint(0xfde047).setBlendMode(Phaser.BlendModes.ADD);
      const coin = this.add.sprite(cx, cy, 'tiles', 151).setDisplaySize(38, 38).play('coin-spin');
      this.diorama.add([glow, coin]);
    }

    const flag = this.add.sprite(width * 0.85, groundY - ts, 'tiles', 111).setDisplaySize(ts, ts).play('flag-wave');
    this.diorama.add(flag);

    const store = this.registry.get('store');
    const suit = store?.getSuitId() || 'green';
    const heroY = groundY - ts * 0.9;
    this.runnerShadow = this.add.ellipse(width * 0.15, groundY - ts * 0.45, 32, 9, 0x0f172a, 0.28);
    this.runner = this.add.sprite(width * 0.15, heroY, 'chars', 0).setDisplaySize(48, 48).play(`hero-walk-${suit}`);
    this.runnerDir = 1;
    this.diorama.add([this.runnerShadow, this.runner]);

    this.bat = this.add.sprite(width * 0.72, height * 0.28, 'chars', 24).setDisplaySize(44, 44).play('bat-fly');
    this.diorama.add(this.bat);
  }

  update(time, delta) {
    const dt = delta / 1000;
    const { width } = this.scale;
    for (const cloud of this.clouds) {
      cloud.x += cloud.driftSpeed * dt;
      if (cloud.x > width + 90) cloud.x = -90;
    }
    if (this.runner) {
      this.runner.x += this.runnerDir * 145 * dt;
      if (this.runner.x > width * 0.82) {
        this.runnerDir = -1;
        this.runner.setFlipX(true);
      } else if (this.runner.x < width * 0.14) {
        this.runnerDir = 1;
        this.runner.setFlipX(false);
      }
      if (this.runnerShadow) {
        this.runnerShadow.x = this.runner.x;
      }
    }
    if (this.bat) {
      this.bat.x = width * 0.72 + Math.cos(time * 0.0012) * 90;
      this.bat.y += Math.sin(time * 0.004) * 24 * dt;
    }
  }
}
