export const ASSET_PATHS = {
  workshopCauldron: './assets/workshop/copper-cauldron.svg',
  effectRipple: './assets/effects/mixing-ripple.svg',
  ingredients: {
    mint: './assets/ingredients/mint.svg',
    mooncap: './assets/ingredients/mooncap.svg',
    bitterroot: './assets/ingredients/bitterroot.svg',
    glowmoss: './assets/ingredients/glowmoss.svg',
    emberseed: './assets/ingredients/emberseed.svg',
    riverSalt: './assets/ingredients/river-salt.svg',
    quartz: './assets/ingredients/quartz.svg',
    sulfur: './assets/ingredients/sulfur.svg',
    dew: './assets/ingredients/dew.svg',
    honey: './assets/ingredients/honey.svg',
    lemonJuice: './assets/ingredients/lemon-juice.svg',
    chalk: './assets/ingredients/chalk.svg',
  },
  potions: {
    'spring-tonic': './assets/potions/spring-tonic.svg',
    'quieting-balm': './assets/potions/quieting-balm.svg',
    'root-elixir': './assets/potions/root-elixir.svg',
    'ember-elixir': './assets/potions/ember-elixir.svg',
    'mineral-ward': './assets/potions/mineral-ward.svg',
    'lunar-sleep': './assets/potions/lunar-sleep.svg',
    'citrus-fizz': './assets/potions/citrus-fizz.svg',
  },
};

export class AssetLoader {
  static preload(scene) {
    scene.load.image('workshop-cauldron', ASSET_PATHS.workshopCauldron);
    scene.load.image('mixing-ripple', ASSET_PATHS.effectRipple);
    Object.entries(ASSET_PATHS.ingredients).forEach(([id, path]) => scene.load.image(`ingredient-${id}`, path));
    Object.entries(ASSET_PATHS.potions).forEach(([id, path]) => scene.load.image(`potion-${id}`, path));
  }
}
