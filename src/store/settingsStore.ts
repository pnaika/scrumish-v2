import { create } from 'zustand'
import type { PointingType } from '../types'

// ─── Accent colour palette ─────────────────────────────────────────────────
export type AccentColor = 'teal' | 'blue' | 'purple' | 'coral'

export const ACCENT_VALUES: Record<AccentColor, string> = {
  teal:   'oklch(0.72 0.14 168)',
  blue:   'oklch(0.62 0.195 253.83)',
  purple: 'oklch(0.66 0.22 290)',
  coral:  'oklch(0.68 0.18 30)',
}

export const ACCENT_LABELS: Record<AccentColor, string> = {
  teal:   'Teal',
  blue:   'Blue',
  purple: 'Purple',
  coral:  'Coral',
}

// ─── Settings state ────────────────────────────────────────────────────────
export interface SettingsState {
  // Appearance
  accentColor: AccentColor

  // Session defaults (used when creating a new poker session)
  defaultPointingType: PointingType
  defaultTotalCards: number
  showTimerOnStart: boolean

  // Retro
  compactBoard: boolean

  // Notifications (UI hints)
  notifyAllVoted: boolean

  // Actions
  setAccentColor: (c: AccentColor) => void
  setDefaultPointingType: (t: PointingType) => void
  setDefaultTotalCards: (n: number) => void
  setShowTimerOnStart: (v: boolean) => void
  setCompactBoard: (v: boolean) => void
  setNotifyAllVoted: (v: boolean) => void
  resetToDefaults: () => void
}

// ─── Persistence helpers ───────────────────────────────────────────────────
const KEY = 'scrumish-settings'

function load<T>(key: keyof SettingsState, fallback: T): T {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return key in parsed ? parsed[key] : fallback
  } catch {
    return fallback
  }
}

function persist(patch: Partial<SettingsState>) {
  try {
    const raw = localStorage.getItem(KEY)
    const current = raw ? JSON.parse(raw) : {}
    localStorage.setItem(KEY, JSON.stringify({ ...current, ...patch }))
  } catch { /* noop */ }
}

// Apply accent colour CSS variable immediately on load
function applyAccent(color: AccentColor) {
  document.documentElement.style.setProperty('--accent', ACCENT_VALUES[color])
}

const initialAccent = load<AccentColor>('accentColor', 'teal')
applyAccent(initialAccent)

const DEFAULTS = {
  accentColor:          initialAccent,
  defaultPointingType:  load<PointingType>('defaultPointingType', 'fibonacci'),
  defaultTotalCards:    load<number>('defaultTotalCards', 8),
  showTimerOnStart:     load<boolean>('showTimerOnStart', false),
  compactBoard:         load<boolean>('compactBoard', false),
  notifyAllVoted:       load<boolean>('notifyAllVoted', true),
}

export const useSettingsStore = create<SettingsState>((set) => ({
  ...DEFAULTS,

  setAccentColor: (accentColor) => {
    applyAccent(accentColor)
    persist({ accentColor })
    set({ accentColor })
  },

  setDefaultPointingType: (defaultPointingType) => {
    persist({ defaultPointingType })
    set({ defaultPointingType })
  },

  setDefaultTotalCards: (defaultTotalCards) => {
    persist({ defaultTotalCards })
    set({ defaultTotalCards })
  },

  setShowTimerOnStart: (showTimerOnStart) => {
    persist({ showTimerOnStart })
    set({ showTimerOnStart })
  },

  setCompactBoard: (compactBoard) => {
    persist({ compactBoard })
    set({ compactBoard })
  },

  setNotifyAllVoted: (notifyAllVoted) => {
    persist({ notifyAllVoted })
    set({ notifyAllVoted })
  },

  resetToDefaults: () => {
    const defaults = {
      accentColor:         'teal' as AccentColor,
      defaultPointingType: 'fibonacci' as PointingType,
      defaultTotalCards:    8,
      showTimerOnStart:     false,
      compactBoard:         false,
      notifyAllVoted:       true,
    }
    applyAccent(defaults.accentColor)
    persist(defaults)
    set(defaults)
  },
}))
