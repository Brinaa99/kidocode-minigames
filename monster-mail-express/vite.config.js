import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5181 },
  build: { chunkSizeWarningLimit: 1600 },
});
