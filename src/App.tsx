import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { useThemeStore } from './store/themeStore'
import { ToastProvider } from './components/ui/Toast'
import { Spinner } from '@heroui/react'
import { HomePage } from './components/HomePage'
import { Dashboard } from './components/Dashboard'
import { PokerSession } from './components/PokerSession'
import { RetroSession } from './components/RetroSession'
import { Settings } from './components/Settings'

// Auth-guarded route: redirects to / if not authenticated
const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = useAuthStore((s) => s.user)
  const loading = useAuthStore((s) => s.loading)
  const location = useLocation()

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner size="lg" color="accent" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/" state={{ from: location }} replace />
  }

  return <>{children}</>
}

// Smooth-scroll helper for homepage anchor links
function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth' })
}

// Global toolbar shown on all pages
const GlobalNav: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const signOut = useAuthStore((s) => s.signOut)
  const { dark, toggleTheme } = useThemeStore()
  const navigate = useNavigate()
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <nav className="toolbar">
      {/* Left: logo image — clickable, navigates home */}
      <button className="toolbar-logo" onClick={() => navigate('/')} aria-label="Go to home">
        <img src="/images/logo-white.png" alt="The Scrummish" className="toolbar-logo-img" />
      </button>

      {/* Centre: homepage nav links (only when not logged in on home route) */}
      {isHome && !user && (
        <div className="toolbar-nav-links">
          <button
            className="toolbar-btn"
            onClick={() => scrollToSection('how-it-works')}
          >
            HOW IT WORKS
          </button>
          <button
            className="toolbar-btn"
            onClick={() => scrollToSection('features')}
          >
            FEATURES
          </button>
          <button
            className="toolbar-btn"
            onClick={() => scrollToSection('faqs')}
          >
            FAQs
          </button>
        </div>
      )}

      {/* Right: theme + settings + user identity */}
      <div className="toolbar-right">
        <button
          className="toolbar-btn toolbar-btn--icon"
          onClick={toggleTheme}
          aria-label={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {dark ? '☀️' : '🌙'}
        </button>
        <button
          className="toolbar-btn toolbar-btn--icon"
          onClick={() => navigate('/settings')}
          aria-label="Settings"
          title="Settings"
        >
          ⚙️
        </button>
        {user && (
          <div className="toolbar-identity">
            {user.photoURL && (
              <img src={user.photoURL} alt={user.displayName ?? ''} className="toolbar-avatar" />
            )}
            <span className="toolbar-user">{user.displayName ?? user.email}</span>
            <button
              className="toolbar-btn toolbar-btn--outline"
              onClick={signOut}
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}

const AppRoutes: React.FC = () => {
  const init = useAuthStore((s) => s.init)

  useEffect(() => {
    const unsub = init()
    return unsub
  }, [init])

  return (
    <>
      <GlobalNav />
      <div className="page-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route path="/session/:id" element={<PokerSession />} />
          <Route path="/retro/:id" element={<RetroSession />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  )
}

const App: React.FC = () => {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
