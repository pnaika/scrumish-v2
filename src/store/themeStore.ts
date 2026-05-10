import { create } from 'zustand'

interface ThemeState {
  dark: boolean
  toggleTheme: () => void
}

const stored = localStorage.getItem('scrumish-theme')
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
const initialDark = stored ? stored === 'dark' : prefersDark

if (initialDark) {
  document.documentElement.classList.add('dark')
} else {
  document.documentElement.classList.remove('dark')
}

export const useThemeStore = create<ThemeState>((set) => ({
  dark: initialDark,
  toggleTheme: () =>
    set((s) => {
      const next = !s.dark
      if (next) {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
      localStorage.setItem('scrumish-theme', next ? 'dark' : 'light')
      return { dark: next }
    }),
}))
