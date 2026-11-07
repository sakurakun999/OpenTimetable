import React, { useEffect, useRef } from 'react'

interface DialogProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  initialFocusRef?: React.RefObject<HTMLElement | null>
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
}

export function Dialog({ isOpen, onClose, title, children, initialFocusRef, maxWidth = 'md' }: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const initialFocusRefRef = useRef(initialFocusRef)
  initialFocusRefRef.current = initialFocusRef
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        previousFocusRef.current = document.activeElement as HTMLElement
        document.body.style.overflow = 'hidden'

        // ダイアログ表示時の初期フォーカス（initialFocusRef があれば優先、なければ最初のフォーカス可能要素）
        const timer = setTimeout(() => {
          if (initialFocusRefRef.current?.current) {
            initialFocusRefRef.current.current.focus()
            if (initialFocusRefRef.current.current instanceof HTMLInputElement) {
              initialFocusRefRef.current.current.select()
            }
          } else if (dialogRef.current) {
            const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
              'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
            )
            if (focusable.length > 0) {
              focusable[0].focus()
            }
          }
        }, 50)

        wasOpenRef.current = true
        return () => clearTimeout(timer)
      }
    } else {
      if (wasOpenRef.current) {
        document.body.style.overflow = ''
        previousFocusRef.current?.focus()
        wasOpenRef.current = false
      }
    }
  }, [isOpen])

  // キーボード操作（Escapeキー & フォーカストラップ）
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current()
        return
      }

      // フォーカストラップ
      if (e.key === 'Tab' && dialogRef.current) {
        const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusableElements.length === 0) return

        const firstElement = focusableElements[0]
        const lastElement = focusableElements[focusableElements.length - 1]

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault()
          lastElement.focus()
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault()
          firstElement.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  // アンマウント時の body overflow 解除保証
  useEffect(() => {
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 animate-fade-in"
        onClick={onClose}
      />
      {/* Dialog content */}
      <div 
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`relative w-full ${
          maxWidth === '2xl' ? 'max-w-2xl' :
          maxWidth === 'xl' ? 'max-w-xl' :
          maxWidth === 'lg' ? 'max-w-lg' :
          maxWidth === 'sm' ? 'max-w-sm' :
          'max-w-md'
        } max-h-[calc(100dvh-2rem)] rounded-2xl bg-card border border-border p-4 sm:p-6 shadow-2xl transition-all duration-300 animate-zoom-in text-foreground flex flex-col my-auto overflow-hidden`}
      >
        <div className="flex items-center justify-between mb-3 sm:mb-4 shrink-0">
          <h3 id="dialog-title" className="text-base sm:text-lg font-semibold tracking-tight">{title}</h3>
          <button 
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 pr-0.5">
          {children}
        </div>
      </div>
    </div>
  )
}
