'use client'

import { useEffect, useState } from 'react'

// Light, dark or system (whitespacelearning-lms WS-9). The choice is a cookie
// the layout reads on the server, so the first paint is already right; System
// leaves the attribute off and follows the device.

export type Theme = 'light' | 'dark' | 'system'
const NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }
const LABEL: Record<Theme, string> = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' }

function Icon({ theme }: { theme: Theme }) {
  if (theme === 'light')
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    )
  if (theme === 'dark')
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    )
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" strokeLinecap="round" />
    </svg>
  )
}

/** Apply and remember a theme; every switch on the page hears about it. */
export function applyTheme(next: Theme) {
  document.cookie = `ws-theme=${next}; path=/; max-age=31536000; samesite=lax`
  if (next === 'system') document.documentElement.removeAttribute('data-theme')
  else document.documentElement.setAttribute('data-theme', next)
  window.dispatchEvent(new CustomEvent<Theme>('ws:theme', { detail: next }))
}

/** The current theme, kept in step with any other switch on the page. */
export function useTheme(initial: Theme): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(initial)
  useEffect(() => {
    const on = (e: Event): void => setTheme((e as CustomEvent<Theme>).detail)
    window.addEventListener('ws:theme', on)
    return () => window.removeEventListener('ws:theme', on)
  }, [])
  return [theme, applyTheme]
}

export const THEME_ICON = Icon

export function ThemeSwitch({ initial }: { initial: Theme }) {
  const [theme, set] = useTheme(initial)
  const change = () => set(NEXT[theme])
  return (
    <button type="button" className="icon-btn" onClick={change} aria-label={`${LABEL[theme]} (change)`} title={`${LABEL[theme]} — click to change`}>
      <Icon theme={theme} />
    </button>
  )
}
