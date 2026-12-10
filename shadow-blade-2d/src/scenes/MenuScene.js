import Phaser from 'phaser';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
    this.diorama = null;
    this.runner = null;
    this.bat = null;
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

    const { width, height } = this.scale;
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0xcff2f7);
    this.diorama.add(bg);

    // Horizon clouds and hills from Kenney background tiles
    const bgSize = 72;
    const cols = Math.ceil(width / bgSize) + 1;
    const horizonY = height - bgSize * 2.2;
    for (let c = 0; c < cols; c += 1) {
      const topTile = this.add.image(c * bgSize + bgSize / 2, horizonY, 'bg_tiles', c % 4).setDisplaySize(bgSize, bgSize);
      const midTile = this.add.image(c * bgSize + bgSize / 2, horizonY + bgSize, 'bg_tiles', 8 + (c % 4)).setDisplaySize(bgSize, bgSize);
      const lowTile = this.add.image(c * bgSize + bgSize / 2, horizonY + bgSize * 2, 'bg_tiles', 16 + (c % 4)).setDisplaySize(bgSize, bgSize);
      this.diorama.add([topTile, midTile, lowTile]);
    }

    // Grass ground strip
    const ts = 54;
    const groundCols = Math.ceil(width / ts) + 1;
    const groundY = height - ts * 1.5;
    for (let c = 0; c < groundCols; c += 1) {
      const grass = this.add.image(c * ts + ts / 2, groundY, 'tiles', 2).setDisplaySize(ts, ts);
      const dirt = this.add.image(c * ts + ts / 2, groundY + ts, 'tiles', 24).setDisplaySize(ts, ts);
      this.diorama.add([grass, dirt]);
    }

    // Coins & Goal Flag
    for (let i = 0; i < 4; i += 1) {
      const coin = this.add
        .sprite(width * 0.25 + i * 74, groundY - ts * 1.1, 'tiles', 151)
        .setDisplaySize(38, 38)
        .play('coin-spin');
      this.diorama.add(coin);
    }

    const flag = this.add.sprite(width * 0.85, groundY - ts, 'tiles', 111).setDisplaySize(ts, ts).play('flag-wave');
    this.diorama.add(flag);

    const store = this.registry.get('store');
    const suit = store?.getSuitId() || 'green';
    this.runner = this.add.sprite(width * 0.15, groundY - ts * 0.9, 'chars', 0).setDisplaySize(48, 48).play(`hero-walk-${suit}`);
    this.runnerDir = 1;
    this.diorama.add(this.runner);

    this.bat = this.add.sprite(width * 0.72, height * 0.28, 'chars', 24).setDisplaySize(44, 44).play('bat-fly');
    this.diorama.add(this.bat);
  }

  update(time, delta) {
    const dt = delta / 1000;
    const { width } = this.scale;
    if (this.runner) {
      this.runner.x += this.runnerDir * 145 * dt;
      if (this.runner.x > width * 0.82) {
        this.runnerDir = -1;
        this.runner.setFlipX(true);
      } else if (this.runner.x < width * 0.14) {
        this.runnerDir = 1;
        this.runner.setFlipX(false);
      }
    }
    if (this.bat) {
      this.bat.x = width * 0.72 + Math.cos(time * 0.0012) * 90;
      this.bat.y += Math.sin(time * 0.004) * 24 * dt;
    }
  }
}
