# The Old Bramble: Alchemist's Workshop

A first-session crafting and workshop-management RPG built with Phaser 3.90, JavaScript, Vite, and HTML/CSS.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Production bundle: `npm run build`. Gameplay systems: `npm test`.

## First-session loop

1. Unlock the shop, then click ingredient sprites on the workbench gathering tray. The satchel opens from the top toolbar.
2. Drag two ingredients into the cauldron. Select the mortar, glass dropper, or alembic and adjust temperature in 5-degree steps.
3. Run the experiment. Wrong temperatures, tools, and unknown ingredient pairs produce feedback without consuming ingredients. A successful experiment consumes its inputs, produces a potion, and records its recipe in the journal. The lemon-juice and chalk experiment demonstrates real acid-carbonate fizzing; its bottled game result is explicitly marked not for drinking.
4. Open Customer Orders, make the requested potion, then deliver it for gold. Spend gold on visible workshop restoration upgrades.

On touch screens, inspect an ingredient and use **Add to Cauldron**; temperature and tool controls remain tappable. Fullscreen, pause, ambient sound, inventory capacity, and the field journal are included.

## Architecture

- `src/data/ingredients.js`, `recipes.js`: data-driven materials and hidden recipe definitions
- `src/systems/InventoryManager.js`: stack counts and bag capacity
- `src/systems/CraftingEngine.js`: matching and validation without leaking undiscovered recipes
- `src/systems/ReactionSystem.js`: age-friendly observation feedback
- `src/systems/OrderSystem.js`: three waiting customers and deliveries
- `src/systems/WorkshopProgression.js`: currency and repair purchases
- `src/systems/AssetLoader.js`, `AudioManager.js`: scene assets and synthesized ambience/chimes
- `src/main.js`: workshop scene, pointer collection, cauldron feedback, and interface wiring

## Art and licensing record

The scene decorations, pixel sprites, character portraits, equipment icons, potions, and reaction ripple in `public/assets/` were authored for this project. They are original in-project SVGs, 32x32 for ingredients, potions, and portraits, and use crisp pixel clusters with nearest-neighbor rendering. Asset dimensions and sources are recorded in `public/assets/manifest.json`.

The requested itch.io and GetAssetPack pages were reviewed. The two reodesuxz packs allow personal and commercial use without required attribution, while prohibiting resale/redistribution of the raw files; novusGem replied that Lab Assets may be used in any project. The environment's download endpoint returned HTML rather than the listed ZIP archives, so none of those third-party files were copied. Original assets are used in the playable build instead; do not attribute the custom sprites to those pack authors.

## Phase 2

Save/load and day progression; restockable gathering outside the workshop; deeper recipe chains, filtration and transfer steps; more customers and requests; ingredient quality/seasonality; persistence and real accessibility tuning; and replace/add licensed assets if their original archives can be obtained and reviewed.
