import { generateSW } from 'workbox-build';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface PrecacheEntry {
  url: string;
  revision: string;
  size: number;
}

const PRECACHE_EXTS = new Set(['.js', '.css', '.html', '.ico', '.png', '.svg', '.webmanifest']);
const EXCLUDE_PATTERNS = [
  /^assets\/AdminScreen-.*\.js$/,
  /^assets\/vendor-supabase-.*\.js$/,
  /^sw\.js$/,
  /^workbox-.*\.js$/,
];

function collectPrecacheEntries(dir: string, baseDir = dir): PrecacheEntry[] {
  const entries: PrecacheEntry[] = [];
  for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, dirent.name);
    if (dirent.isDirectory()) {
      entries.push(...collectPrecacheEntries(fullPath, baseDir));
      continue;
    }
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
    const ext = path.extname(relPath).toLowerCase();
    if (!PRECACHE_EXTS.has(ext)) continue;
    if (EXCLUDE_PATTERNS.some((re) => re.test(relPath))) continue;

    const buf = fs.readFileSync(fullPath);
    const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
    entries.push({
      url: `/${relPath}`,
      revision: hash,
      size: buf.byteLength,
    });
  }
  return entries;
}

export async function buildPWA(clientDir: string): Promise<void> {
  const collected = collectPrecacheEntries(clientDir);
  const additionalManifestEntries = collected.map(({ url, revision }) => ({ url, revision }));
  const totalBytes = collected.reduce((sum, e) => sum + e.size, 0);

  const { warnings } = await generateSW({
    cacheId: 'opentimetable-v2.0.0',
    swDest: path.join(clientDir, 'sw.js'),
    skipWaiting: true,
    clientsClaim: true,
    cleanupOutdatedCaches: true,
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/api\//],
    additionalManifestEntries,
    runtimeCaching: [
      {
        urlPattern: /\/assets\/(AdminScreen|vendor-supabase)-.*\.js$/i,
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'opentimetable-admin-v2',
          expiration: {
            maxEntries: 8,
            maxAgeSeconds: 60 * 60 * 24 * 30,
          },
        },
      },
      {
        urlPattern: /\/api\/lessons$/i,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'opentimetable-lessons-api-v2',
          networkTimeoutSeconds: 3,
          expiration: {
            maxEntries: 4,
            maxAgeSeconds: 60 * 60 * 24,
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
    ],
  });

  if (warnings.length > 0) {
    console.warn('[build-pwa] warnings:', warnings.join('\n'));
  }
  console.log(`[build-pwa] Generated sw.js: precached ${collected.length} files (${(totalBytes / 1024).toFixed(1)} KB)`);
}
