import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5182 },
  build: { chunkSizeWarningLimit: 1600 },
});
