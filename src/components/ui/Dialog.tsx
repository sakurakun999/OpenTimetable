import React, { useEffect, useId, useRef } from 'react';
import { lockBodyScroll, unlockBodyScroll } from './scrollLock';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  descriptionId?: string;
  children: React.ReactNode;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  closable?: boolean;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getVisibleFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

export function Dialog({
  isOpen,
  onClose,
  title,
  descriptionId,
  children,
  initialFocusRef,
  maxWidth = 'md',
  closable = true,
}: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const initialFocusRefRef = useRef(initialFocusRef);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    initialFocusRefRef.current = initialFocusRef;
  }, [initialFocusRef]);

  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
        lockBodyScroll();

        const timer = setTimeout(() => {
          const targetEl = initialFocusRefRef.current?.current;
          if (targetEl) {
            targetEl.focus();
            if (targetEl instanceof HTMLInputElement || targetEl instanceof HTMLTextAreaElement) {
              targetEl.select();
            }
          } else if (dialogRef.current) {
            const focusable = getVisibleFocusableElements(dialogRef.current);
            if (focusable.length > 0) {
              focusable[0].focus();
            }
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
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (closable) {
          onCloseRef.current();
        }
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusableElements = getVisibleFocusableElements(dialogRef.current);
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
  }, [isOpen, closable]);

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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overscroll-contain">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 animate-fade-in"
        onClick={closable ? onClose : undefined}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={`relative w-full ${
          maxWidth === '2xl'
            ? 'max-w-2xl'
            : maxWidth === 'xl'
              ? 'max-w-xl'
              : maxWidth === 'lg'
                ? 'max-w-lg'
                : maxWidth === 'sm'
                  ? 'max-w-sm'
                  : 'max-w-md'
        } max-h-[90dvh] sm:max-h-[calc(100dvh-2rem)] rounded-t-2xl rounded-b-none sm:rounded-2xl bg-card border-t sm:border border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:p-6 shadow-2xl transition-all duration-300 animate-slide-up sm:animate-zoom-in text-foreground flex flex-col sm:my-auto overflow-hidden`}
      >
        {closable && (
          <div
            aria-hidden="true"
            className="sm:hidden mx-auto mb-2.5 h-1 w-10 rounded-full bg-border shrink-0"
          />
        )}
        <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4 shrink-0">
          <h3 id={titleId} className="text-base sm:text-lg font-semibold tracking-tight">
            {title}
          </h3>
          {closable && (
            <button
              type="button"
              onClick={onClose}
              aria-label="閉じる"
              className="size-10 inline-flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
            >
              <svg
                className="size-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 pr-0.5">{children}</div>
      </div>
    </div>
  );
}
