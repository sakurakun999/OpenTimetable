import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { cloudflare } from '@cloudflare/vite-plugin';
import { buildPWA } from './scripts/build-pwa.ts';

function pwaServiceWorkerPlugin(): Plugin {
  return {
    name: 'opentimetable-pwa-sw',
    apply: 'build',
    async closeBundle() {
      if (this.environment?.name !== 'client') return;
      const outDir = path.resolve(
        this.environment.config.root,
        this.environment.config.build.outDir,
      );
      await buildPWA(outDir);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(),
    pwaServiceWorkerPlugin(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-router')) {
              return 'vendor-router';
            }
            if (id.includes('@supabase') || id.includes('websocket')) {
              return 'vendor-supabase';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            return 'vendor';
          }
        },
      },
    },
  },
});
