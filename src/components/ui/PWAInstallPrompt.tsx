import { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare } from 'lucide-react';
import type { BeforeInstallPromptEvent } from '../../main';
import { safeStorageGet, safeStorageSet } from '../../lib/storage';

interface PWAInstallPromptProps {
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstallClick: () => void;
}

export function PWAInstallPrompt({ deferredPrompt, onInstallClick }: PWAInstallPromptProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    const dismissed = safeStorageGet('opentimetable_pwa_prompt_dismissed');
    if (dismissed) return;

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isMobileDevice =
      /iphone|ipad|ipod|android|mobile/.test(userAgent) ||
      (window.matchMedia('(max-width: 768px)').matches &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0));

    if (!isMobileDevice) return;

    const isIosDevice =
      /iphone|ipad|ipod/.test(userAgent) &&
      !(window as Window & { MSStream?: unknown }).MSStream;

    const timer = setTimeout(() => {
      setIsIOS(isIosDevice);
      setIsOpen(true);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    safeStorageSet('opentimetable_pwa_prompt_dismissed', 'true');
    setIsOpen(false);
  };

  const handleInstall = () => {
    if (isIOS) {
      setShowIOSGuide(true);
    } else if (deferredPrompt) {
      onInstallClick();
      handleDismiss();
    } else {
      setShowIOSGuide(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-safe left-4 right-4 z-50 md:hidden animate-slide-up">
      <div className="rounded-2xl border border-blue-500/30 bg-card/95 glass p-4 shadow-xl shadow-blue-500/10 backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              width="44"
              height="44"
              className="w-11 h-11 rounded-xl shadow-md shrink-0 object-contain"
            />
            <div>
              <h2 className="text-base font-black text-foreground leading-tight">
                ホーム画面に追加
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                アプリのように素早く時間割を確認できます
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="text-muted-foreground hover:text-foreground p-2 rounded-xl hover:bg-secondary/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
            aria-label="閉じる"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showIOSGuide ? (
          <div className="mt-3.5 pt-3 border-t border-border/60 text-xs text-foreground space-y-2 animate-fade-in">
            <p className="font-bold flex items-center gap-1.5 text-blue-600 dark:text-blue-400 text-sm">
              <Share className="w-4 h-4" />
              <span>ブラウザの共有メニューから追加</span>
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground pl-0.5 text-xs">
              <li>
                画面下の共有ボタン <Share className="inline w-3.5 h-3.5 mx-0.5 text-foreground" />{' '}
                をタップ
              </li>
              <li>
                「<PlusSquare className="inline w-3.5 h-3.5 mx-0.5 text-foreground" />{' '}
                ホーム画面に追加」を選択
              </li>
            </ol>
            <button
              type="button"
              onClick={handleDismiss}
              className="w-full mt-2.5 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-bold text-sm transition-colors border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              閉じる
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 mt-3.5">
            <button
              type="button"
              onClick={handleInstall}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-all shadow-md shadow-blue-600/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Download className="w-4 h-4" />
              <span>ホーム画面に追加</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="py-2.5 px-4 rounded-xl bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground font-bold text-sm transition-colors border border-border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              あとで
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
