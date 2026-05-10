import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '@heroui/react'
import { useThemeStore } from '../../store/themeStore'
import {
  useSettingsStore,
  ACCENT_VALUES,
  ACCENT_LABELS,
  type AccentColor,
} from '../../store/settingsStore'
import { useAuthStore } from '../../store/authStore'
import type { PointingType } from '../../types'
import './Settings.css'

const POINTING_OPTIONS: { value: PointingType; label: string; description: string }[] = [
  { value: 'fibonacci',          label: 'Fibonacci',        description: '1, 2, 3, 5, 8, 13, 21…' },
  { value: 'semi-fibonacci',     label: 'Semi-Fibonacci',   description: '1, 2, 3, 5, 8, 13…' },
  { value: 'sequence',           label: 'Sequential',       description: '1, 2, 3, 4, 5, 6…' },
  { value: 'sequence-multiple',  label: 'Multiples of 3',   description: '3, 6, 9, 12, 15…' },
]

const THEME_OPTIONS = [
  { key: 'light', label: 'Light', icon: '☀️', description: 'Clean white background' },
  { key: 'dark',  label: 'Dark',  icon: '🌙', description: 'Easy on the eyes at night' },
  { key: 'system', label: 'System', icon: '💻', description: 'Follows your OS setting' },
] as const

export const Settings: React.FC = () => {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const signOut = useAuthStore((s) => s.signOut)
  const { dark, toggleTheme } = useThemeStore()

  const {
    accentColor,
    defaultPointingType,
    defaultTotalCards,
    showTimerOnStart,
    compactBoard,
    notifyAllVoted,
    setAccentColor,
    setDefaultPointingType,
    setDefaultTotalCards,
    setShowTimerOnStart,
    setCompactBoard,
    setNotifyAllVoted,
    resetToDefaults,
  } = useSettingsStore()

  const currentTheme = dark ? 'dark' : 'light'

  const handleThemeSelect = (key: 'light' | 'dark' | 'system') => {
    if (key === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      if (prefersDark !== dark) toggleTheme()
    } else if (key === 'dark' && !dark) {
      toggleTheme()
    } else if (key === 'light' && dark) {
      toggleTheme()
    }
  }

  return (
    <div className="settings-page">
      {/* ── Page header ── */}
      <div className="settings-topbar">
        <Button variant="bordered" size="sm" onPress={() => navigate(-1)}>
          ← Back
        </Button>
        <h1 className="settings-title">Settings</h1>
        <Button variant="bordered" size="sm" onPress={resetToDefaults}>
          Reset Defaults
        </Button>
      </div>

      <div className="settings-body">
        {/* ── Profile card ── */}
        {user && (
          <Card className="settings-card">
            <div className="settings-section-label">Profile</div>
            <div className="settings-profile-row">
              {user.photoURL
                ? <img src={user.photoURL} alt={user.displayName ?? ''} className="settings-avatar" />
                : <div className="settings-avatar settings-avatar--placeholder">
                    {(user.displayName ?? user.email ?? '?')[0].toUpperCase()}
                  </div>
              }
              <div className="settings-profile-info">
                <span className="settings-profile-name">{user.displayName ?? 'Anonymous'}</span>
                <span className="settings-profile-email">{user.email}</span>
              </div>
              <Button color="danger" variant="flat" size="sm" onPress={signOut}>
                Sign Out
              </Button>
            </div>
          </Card>
        )}

        {/* ── Appearance ── */}
        <Card className="settings-card">
          <div className="settings-section-label">Appearance</div>

          {/* Theme */}
          <div className="settings-field">
            <label className="settings-field__label">Theme</label>
            <div className="settings-theme-grid">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.key}
                  className={`settings-theme-btn ${
                    (t.key === 'system' ? currentTheme : t.key) === currentTheme && t.key !== 'system'
                      ? 'settings-theme-btn--active'
                      : t.key === 'system' ? '' : ''
                  } ${
                    t.key === 'system' ? 'settings-theme-btn--system' : ''
                  }`}
                  onClick={() => handleThemeSelect(t.key)}
                >
                  <span className="settings-theme-icon">{t.icon}</span>
                  <span className="settings-theme-name">{t.label}</span>
                  <span className="settings-theme-desc">{t.description}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Accent colour */}
          <div className="settings-field">
            <label className="settings-field__label">Accent Color</label>
            <div className="settings-accent-row">
              {(Object.keys(ACCENT_VALUES) as AccentColor[]).map((c) => (
                <button
                  key={c}
                  className={`settings-accent-swatch ${accentColor === c ? 'settings-accent-swatch--active' : ''}`}
                  style={{ '--swatch-color': ACCENT_VALUES[c] } as React.CSSProperties}
                  onClick={() => setAccentColor(c)}
                  aria-label={ACCENT_LABELS[c]}
                  title={ACCENT_LABELS[c]}
                >
                  {accentColor === c && <span className="settings-accent-check">✓</span>}
                </button>
              ))}
              <span className="settings-accent-label">
                {ACCENT_LABELS[accentColor]}
              </span>
            </div>
          </div>
        </Card>

        {/* ── Session Defaults ── */}
        <Card className="settings-card">
          <div className="settings-section-label">Poker Session Defaults</div>

          <div className="settings-field">
            <label className="settings-field__label">Pointing Scale</label>
            <div className="settings-pointing-grid">
              {POINTING_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`settings-pointing-btn ${defaultPointingType === opt.value ? 'settings-pointing-btn--active' : ''}`}
                  onClick={() => setDefaultPointingType(opt.value)}
                >
                  <span className="settings-pointing-name">{opt.label}</span>
                  <span className="settings-pointing-desc">{opt.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="settings-field settings-field--row">
            <div className="settings-field__label-group">
              <label className="settings-field__label">Default Card Count</label>
              <span className="settings-field__hint">Number of cards dealt per round</span>
            </div>
            <div className="settings-stepper">
              <button
                className="settings-stepper__btn"
                onClick={() => setDefaultTotalCards(Math.max(2, defaultTotalCards - 1))}
                aria-label="Decrease"
              >−</button>
              <span className="settings-stepper__value">{defaultTotalCards}</span>
              <button
                className="settings-stepper__btn"
                onClick={() => setDefaultTotalCards(Math.min(20, defaultTotalCards + 1))}
                aria-label="Increase"
              >+</button>
            </div>
          </div>

          <div className="settings-field settings-field--row">
            <div className="settings-field__label-group">
              <label className="settings-field__label">Show Timer on Start</label>
              <span className="settings-field__hint">Auto-expand the timer panel when a session opens</span>
            </div>
            <Toggle value={showTimerOnStart} onChange={setShowTimerOnStart} />
          </div>
        </Card>

        {/* ── Retro ── */}
        <Card className="settings-card">
          <div className="settings-section-label">Retrospective</div>

          <div className="settings-field settings-field--row">
            <div className="settings-field__label-group">
              <label className="settings-field__label">Compact Board</label>
              <span className="settings-field__hint">Reduce padding on sticky notes for denser boards</span>
            </div>
            <Toggle value={compactBoard} onChange={setCompactBoard} />
          </div>
        </Card>

        {/* ── Notifications ── */}
        <Card className="settings-card">
          <div className="settings-section-label">Notifications</div>

          <div className="settings-field settings-field--row">
            <div className="settings-field__label-group">
              <label className="settings-field__label">All Voted Alert</label>
              <span className="settings-field__hint">Show a toast when everyone in the room has voted</span>
            </div>
            <Toggle value={notifyAllVoted} onChange={setNotifyAllVoted} />
          </div>
        </Card>

        {/* ── Keyboard shortcuts ── */}
        <Card className="settings-card">
          <div className="settings-section-label">Keyboard Shortcuts</div>
          <div className="settings-shortcuts">
            {[
              ['Enter', 'Submit vote / confirm input'],
              ['Escape', 'Cancel edit or dismiss'],
              ['Cmd/Ctrl + Enter', 'Save note in retro editor'],
              ['← →', 'Navigate stories in poker session'],
            ].map(([keys, desc]) => (
              <div key={keys} className="settings-shortcut-row">
                <kbd className="settings-kbd">{keys}</kbd>
                <span className="settings-shortcut-desc">{desc}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* ── About ── */}
        <Card className="settings-card settings-card--about">
          <div className="settings-section-label">About</div>
          <div className="settings-about-body">
            <span className="settings-about-logo">The Scrummish</span>
            <span className="settings-about-tagline">Agile ceremonies, simplified.</span>
            <span className="settings-about-version">v1.0.0</span>
          </div>
        </Card>
      </div>
    </div>
  )
}

// ─── Reusable toggle switch ───────────────────────────────────────────────────

const Toggle: React.FC<{ value: boolean; onChange: (v: boolean) => void }> = ({
  value,
  onChange,
}) => (
  <button
    role="switch"
    aria-checked={value}
    className={`settings-toggle ${value ? 'settings-toggle--on' : ''}`}
    onClick={() => onChange(!value)}
  >
    <span className="settings-toggle__thumb" />
  </button>
)
