import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { SITE_CONFIG } from './config/site';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __opentimetableDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

// サイトタイトルと任意フォント設定の反映
document.title = SITE_CONFIG.pageTitle;
if (SITE_CONFIG.customFontStylesheetUrl) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = SITE_CONFIG.customFontStylesheetUrl;
  document.head.appendChild(link);
}

// React マウント前に発火する beforeinstallprompt を早期捕捉
window.addEventListener('beforeinstallprompt', (e: Event) => {
  e.preventDefault();
  window.__opentimetableDeferredInstallPrompt = e as BeforeInstallPromptEvent;
});

window.addEventListener('appinstalled', () => {
  window.__opentimetableDeferredInstallPrompt = null;
});

// 本番ビルド時は Workbox 生成の Service Worker を登録
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service Worker registration failed:', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
