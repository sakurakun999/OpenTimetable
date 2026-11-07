import { useEffect, useState } from 'react'

export function useDarkMode() {
  const [isDark, setIsDark] = useState(() => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const themeParam = params?.get('theme');
    if (themeParam === 'light') return false;
    if (themeParam === 'dark') return true;
    const saved = localStorage.getItem('theme')
    if (saved) return saved === 'dark'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    const root = window.document.documentElement
    const themeColor = isDark ? '#09090b' : '#ffffff'
    
    if (isDark) {
      root.classList.add('dark')
      root.style.colorScheme = 'dark'
      localStorage.setItem('theme', 'dark')
    } else {
      root.classList.remove('dark')
      root.style.colorScheme = 'light'
      localStorage.setItem('theme', 'light')
    }

    // <meta name="theme-color"> の動的更新（モバイルブラウザのUIと完全同期）
    let metaThemeColor = document.querySelector('meta[name="theme-color"]:not([media])') as HTMLMetaElement | null
    if (!metaThemeColor) {
      metaThemeColor = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null
    }
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', themeColor)
    }
  }, [isDark])

  const toggleDarkMode = () => setIsDark(!isDark)

  return { isDark, toggleDarkMode }
}
