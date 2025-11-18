import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import topLevelAwait from 'vite-plugin-top-level-await';
import wasm from 'vite-plugin-wasm';

import { getMidnightViteConfig } from '@openzeppelin/ui-builder-adapter-midnight/vite-config';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Import adapter Vite configuration
  // Required for adapter-specific build requirements (WASM, module deduplication, etc.)
  const midnightConfig = getMidnightViteConfig({ wasm, topLevelAwait });
  return {
    plugins: [
    ...(midnightConfig.plugins || []),
    react(),
    tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        // Node.js polyfills for browser compatibility
        buffer: 'buffer/',
        events: 'events/',
      },
    dedupe: [...(midnightConfig.resolve?.dedupe || [])],
    },
    define: {
      'process.env': {},
      // Some transitive dependencies referenced by wallet stacks expect Node's `global` in the browser.
      // In particular, chains of imports like randombytes -> @near-js/crypto -> @hot-wallet/sdk
      // can throw "ReferenceError: global is not defined" during runtime without this alias.
      // Mapping `global` to `globalThis` provides a safe browser shim for exported apps.
      global: 'globalThis',
    },
    optimizeDeps: {
      esbuildOptions: {
        define: {
          global: 'globalThis',
        },
      },
    include: [...(midnightConfig.optimizeDeps?.include || [])],
    exclude: [...(midnightConfig.optimizeDeps?.exclude || [])],
    },
    build: {
      outDir: 'dist',
      sourcemap: true,
      minify: 'esbuild',
      esbuild: mode === 'development' ? {} : { drop: ['console', 'debugger'] },
    },
    server: {
      port: 3000,
      open: true,
    },
  };
});
