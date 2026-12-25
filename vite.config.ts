import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { cpSync, existsSync, mkdirSync } from 'node:fs';

// Keep legacy URL paths intact in production without moving source folders.
function preserveLegacyRuntimeAssets(): Plugin {
  let outDir = resolve(__dirname, 'dist');
  return {
    name: 'preserve-legacy-runtime-assets',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      for (const directory of ['js', 'css', 'data', 'assets']) {
        const source = resolve(__dirname, directory);
        if (existsSync(source)) {
          cpSync(source, resolve(outDir, directory), { recursive: true, force: true });
        }
      }
      // Classic script loaded by index.html outside js/.
      const loader = resolve(__dirname, 'data-loader.js');
      if (existsSync(loader)) {
        cpSync(loader, resolve(outDir, 'data-loader.js'), { force: true });
      }
    },
  };
}

export default defineConfig({
  base: './',
  server: { port: 5173 },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        diagnostic: resolve(__dirname, 'diagnostic.html'),
      },
    },
  },
  plugins: [react(), preserveLegacyRuntimeAssets()],
});
