import { useEffect, useId, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { lockBodyScroll, unlockBodyScroll } from './scrollLock';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = '実行する',
  cancelLabel = 'キャンセル',
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCancelRef = useRef(onCancel);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
        lockBodyScroll();
        const timer = setTimeout(() => {
          if (variant === 'danger' || variant === 'warning') {
            cancelBtnRef.current?.focus();
          } else {
            confirmBtnRef.current?.focus();
          }
        }, 50);
        wasOpenRef.current = true;
        return () => clearTimeout(timer);
      }
    } else if (wasOpenRef.current) {
      unlockBodyScroll();
      previousFocusRef.current?.focus();
      wasOpenRef.current = false;
    }
  }, [isOpen, variant]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancelRef.current();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusableElements = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusableElements.length === 0) {
          e.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !dialogRef.current.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? lastElement : firstElement).focus();
          return;
        }

        if (e.shiftKey && active === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && active === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (wasOpenRef.current) {
        unlockBodyScroll();
        previousFocusRef.current?.focus();
        wasOpenRef.current = false;
      }
    };
  }, []);

  if (!isOpen) return null;

  const variantStyles = {
    danger: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/20',
    warning: 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950/20',
    primary: 'bg-primary hover:bg-primary/90 text-primary-foreground',
  };

  const iconColors = {
    danger: 'text-rose-600 bg-rose-500/10 border-rose-500/20',
    warning: 'text-amber-600 bg-amber-500/10 border-amber-500/20',
    primary: 'text-primary bg-primary/10 border-primary/20',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 animate-fade-in"
        onClick={onCancel}
      />

      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] rounded-2xl bg-card border border-border p-4 sm:p-6 shadow-2xl transition-all duration-300 animate-zoom-in text-foreground flex flex-col my-auto overflow-hidden"
      >
        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 pr-0.5">
          <div className="flex items-start gap-3.5 mb-4">
            <div className={`p-2.5 rounded-xl border ${iconColors[variant]} shrink-0`}>
              <AlertCircle className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h3
                id={titleId}
                className="text-base sm:text-lg font-bold tracking-tight text-foreground"
              >
                {title}
              </h3>
              <p id={messageId} className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                {message}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border/40 shrink-0">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 min-h-[40px] rounded-xl text-sm font-bold shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${variantStyles[variant]}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
