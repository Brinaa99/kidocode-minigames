# Circuit Breakers (Phase 1)

A 2D retro-industrial automation puzzle game built with **Phaser 3.90**, **JavaScript**, **Vite**, and downloaded factory, Sci-Fi UI, and particle assets.

## Run

```bash
npm install
npm run dev
```

- Run unit tests: `npm test`
- Production build: `npm run build`

## Gameplay & Controls

Program **Unit-01** using the command palette (`Move Forward` [`W`/`↑`], `Turn Left` [`A`/`←`], `Turn Right` [`D`/`→`], `Pick Up` [`E`], `Deliver` [`Q`]) and press **RUN** (`Enter`) to collect the Energy Cell and deliver it to the Recharge Pad. Press **RESET** (`R`) to debug and **F** for fullscreen.

## Assets

- Factory tileset & sprites: *Pixel Platformer Factory and Industrial Tileset (16x16)* by reodesuxz (`public/assets/factory/`)
- Sci-Fi UI & Fonts: *Kenney UI Pack: Sci-Fi (2.0)* (`public/assets/ui/`, CC0 1.0)
- Particle effects: *Kenney Particle Pack (1.1)* (`public/assets/effects/`, CC0 1.0)
- Custom 4-directional player sprite sheet (`public/assets/custom/robot_player_sheet.png`) derived in the exact `reodesuxz` 16x16 palette.

## Phase 2 Roadmap

- Sectors 02–10 unlocked progressively on the schematic map
- Repeat loops (`REPEAT`), front/cargo sensors (`IF_SENSOR`), pressure switches, timed lasers, logic relays, and twin-robot coordination
