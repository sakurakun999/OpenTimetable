import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'open-timetable',
    compatibilityDate: '2026-12-30',
    entrypoint: 'src/index.ts',
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: [
        '/*',
        '!/assets/*',
        '!/sw.js',
        '!/workbox-*.js',
        '!/manifest.webmanifest',
        '!/*.png',
        '!/*.svg',
        '!/*.ico',
        '!/robots.txt',
      ],
    },
    // 独自ドメインで公開する場合はコメントアウトを外して設定してください
    // domains: ['timetable.example.com'],
    env: {
      ASSETS: bindings.assets(),
      SUPABASE_URL: bindings.secret(),
      SUPABASE_ANON_KEY: bindings.secret(),
    },
  },
});
