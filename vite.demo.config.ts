import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const rootDir = import.meta.dirname;
const srcDir = path.resolve(rootDir, 'src');
const demoDir = path.resolve(rootDir, 'demo');

const MOCK_MAP = new Map<string, string>([
  [path.resolve(srcDir, 'hooks/usePublicLessons'), path.resolve(demoDir, 'mocks/usePublicLessons.ts')],
  [path.resolve(srcDir, 'hooks/useLessons'), path.resolve(demoDir, 'mocks/useLessons.ts')],
  [path.resolve(srcDir, 'hooks/useAuth'), path.resolve(demoDir, 'mocks/useAuth.ts')],
  [path.resolve(srcDir, 'hooks/useTimetableTime'), path.resolve(demoDir, 'mocks/useTimetableTime.ts')],
  [path.resolve(srcDir, 'lib/supabase'), path.resolve(demoDir, 'mocks/supabase.ts')],
]);

function normalizeModuleTarget(source: string, importer: string): string | null {
  let candidate: string | null = null;
  if (source.startsWith('@/')) {
    candidate = path.resolve(srcDir, source.slice(2));
  } else if (source.startsWith('.')) {
    candidate = path.resolve(path.dirname(importer), source);
  }
  if (!candidate) return null;
  return candidate.replace(/\.(ts|tsx|js|jsx)$/, '');
}

function opentimetableDemoPlugin(): Plugin {
  return {
    name: 'opentimetable-demo-mocks',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer) return null;
      const normalizedImporter = path.resolve(importer.split('?')[0]);
      if (normalizedImporter.startsWith(path.resolve(demoDir, 'mocks'))) {
        return null;
      }
      const target = normalizeModuleTarget(source, normalizedImporter);
      if (!target) return null;
      return MOCK_MAP.get(target) ?? null;
    },
    transform(code, id) {
      const cleanId = path.resolve(id.split('?')[0]);
      if (!cleanId.startsWith(srcDir)) return null;
      if (!/\.(ts|tsx)$/.test(cleanId)) return null;
      if (!code.includes('"/favicon.svg"')) return null;
      return {
        code: code.replaceAll('"/favicon.svg"', '"./favicon.svg"'),
        map: null,
      };
    },
  };
}

export default defineConfig({
  root: demoDir,
  publicDir: path.resolve(rootDir, 'public'),
  base: './',
  plugins: [opentimetableDemoPlugin(), react(), tailwindcss()],
  resolve: {
    alias: {
      '@': srcDir,
    },
  },
  server: {
    fs: {
      allow: [rootDir],
    },
  },
  build: {
    outDir: path.resolve(rootDir, 'dist-demo'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-router')) {
              return 'vendor-router';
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
