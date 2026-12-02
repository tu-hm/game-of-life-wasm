import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL('./src/lib', import.meta.url)),
      $wasm: fileURLToPath(new URL('./wasm/pkg', import.meta.url)),
    },
  },
  css: {
    preprocessorOptions: {
      scss: { loadPaths: [fileURLToPath(new URL('./src/styles', import.meta.url))] },
    },
  },
  server: {
    watch: { ignored: ['**/wasm/target/**'] },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
