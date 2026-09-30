import { useEffect } from 'react'
import { useStore } from '../../store/store'

/** Applies the theme preference to <html data-theme> and the browser chrome colour. */
export function ThemeSync() {
  const pref = useStore((s) => s.settings.theme)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'system' && media.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151411' : '#f3efe6')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [pref])

  return null
}
