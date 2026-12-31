import { useCallback, useEffect, useState } from 'react'

export type ColorMode = 'light' | 'dark'

const STORAGE_KEY = 'theme'
/** Browser bar colour for each theme (the same as in the index.html script). */
const THEME_COLOR: Record<ColorMode, string> = { light: '#f4f5f9', dark: '#11141f' }

function initialMode(): ColorMode {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/** Light/dark theme through the `dark` class on <html>, as in PuniUI; the choice is kept in localStorage. */
export function useColorMode() {
  const [mode, setMode] = useState<ColorMode>(initialMode)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', mode === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode])
  }, [mode])

  const change = useCallback((next: ColorMode) => {
    setMode(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // private mode: applies only to this visit
    }
  }, [])

  return [mode, change] as const
}
