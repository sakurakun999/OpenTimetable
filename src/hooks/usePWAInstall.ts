import { useState, useEffect, useCallback } from 'react';
import type { BeforeInstallPromptEvent } from '../main';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? (window.__opentimetableDeferredInstallPrompt ?? null) : null,
  );
  const [showInstallBtn, setShowInstallBtn] = useState(() => Boolean(deferredPrompt));

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      const installPromptEvent = e as BeforeInstallPromptEvent;
      installPromptEvent.preventDefault();
      window.__opentimetableDeferredInstallPrompt = installPromptEvent;
      setDeferredPrompt(installPromptEvent);
      setShowInstallBtn(true);
    };

    const handleAppInstalled = () => {
      window.__opentimetableDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setShowInstallBtn(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = useCallback(async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      // 既に消費済み・キャンセル等の例外を吸収
    } finally {
      window.__opentimetableDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setShowInstallBtn(false);
    }
  }, [deferredPrompt]);

  return { showInstallBtn, handleInstallClick, deferredPrompt };
}
