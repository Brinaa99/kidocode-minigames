# Echoes of the Deep

A Phaser 3.90 + Vite exploration slice. Walk the sunken garden with **WASD / arrow keys**, then press **E** near a glowing marker to add an illustrated field note to the expedition journal. The current slice has four discoveries covering marine life, ecosystems, volcanic geology, and conservation-minded observation.

## Run

```sh
npm install
npm run dev
```

Use the fullscreen button in the top bar to expand the playfield. The canvas scales to the browser while the DOM expedition HUD remains crisp at different window sizes.

## Project layout

- `src/main.js` — Phaser scene, movement, environment, fish, scanning, and browser UI events
- `src/state.js` — small renderer-independent discovery state
- `src/world.js` — level dimensions and discovery data
- `public/assets/maps/sunken-garden.tmj` — Tiled-compatible orthogonal map with parallax layer metadata and discovery objects
- `public/assets/` — original SVG sprites and a format/dimension manifest

The diver, fish, coral, light ray, and level art are original project assets and may be reused under CC0. Kenney's CC0 Particle Pack is also integrated: its 512×512 `light_01.png` is used for the colored discovery glows, with the original `License.txt` kept beside it. The underwater GetAssetPack page could not be inspected; itch.io entries carry separate licenses, so no files were selected from those listings.
