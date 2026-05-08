import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ref as dbRef, onValue } from 'firebase/database'
import { db } from '../../lib/firebase'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../../store/authStore'
import { usePokerSession, getParticipants } from '../../hooks/usePokerSession'
import { PokerCard, SelectableCard } from '../ui/PokerCard'
import { Button } from '../ui/Button'
import { Spinner } from '../ui/Spinner'
import { useToast } from '../ui/Toast'
import { GoogleSignInButton } from '../Auth'
import { getCardValues, calculateStats } from '../../lib/sequences'
import { copyToClipboard, exportToCsv, formatTimer } from '../../lib/utils'
import type { SessionMeta, StoryDetail, PointingType } from '../../types'
import './PokerSession.css'

export const PokerSession: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const authLoading = useAuthStore((s) => s.loading)
  const navigate = useNavigate()
  const { toast } = useToast()

  const [meta, setMeta] = useState<SessionMeta | null>(null)
  const [metaLoading, setMetaLoading] = useState(true)

  const {
    session,
    loading,
    setScore,
    revealCards,
    hideCards,
    resetScores,
    setStoryName,
    updateStory,
    setStoryDetails,
  } = usePokerSession(id, user)

  // Timer state (local, synced via Firestore if desired)
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [timerRunning, setTimerRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Load session meta from RTDB (any uid's node) — we search all users
  // For simplicity, meta might only be available to the session creator via RTDB
  // Participants without an account in RTDB still see the Firestore doc
  useEffect(() => {
    if (!id) return
    // Try to find meta from any user — we store it per-uid, so if user created it, load it
    if (!user) {
      setMetaLoading(false)
      return
    }
    const r = dbRef(db, `sessions/${user.uid}/${id}`)
    const unsub = onValue(r, (snap) => {
      if (snap.exists()) {
        setMeta(snap.val() as SessionMeta)
      }
      setMetaLoading(false)
    }, { onlyOnce: true })
    return unsub
  }, [id, user])

  // Timer
  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setTimerSeconds((s) => s + 1)
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [timerRunning])

  const resetTimer = () => {
    setTimerRunning(false)
    setTimerSeconds(0)
  }

  if (authLoading || loading) {
    return (
      <div className="session-loading">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="session-loading">
        <p style={{ color: 'var(--text-dim)' }}>Session not found.</p>
        <Button variant="ghost" onClick={() => navigate('/')}>Go Home</Button>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="session-loading">
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <p style={{ color: 'var(--text-dim)', margin: 0 }}>Sign in to participate in this session.</p>
          <GoogleSignInButton />
        </div>
      </div>
    )
  }

  const pointingType: PointingType = meta?.pointingType ?? 'fibonacci'
  const totalCards: number = meta?.totalCards ?? 8
  const cardValues = getCardValues(pointingType, totalCards)
  const participants = getParticipants(session)
  const myParticipant = participants.find((p) => p.uid === user.uid)
  const myScore = myParticipant?.score ?? null
  const isRevealed = session.toggleInformation?.isScoreShowed ?? false

  const allVoted = participants.length > 0 && participants.every((p) => p.score !== null)
  const stats = isRevealed
    ? calculateStats(participants.map((p) => p.score as string | number))
    : null

  const handleReveal = () => {
    revealCards(user.displayName ?? user.email ?? 'Anonymous', user.uid)
  }

  const handleNextStory = () => {
    resetScores()
    resetTimer()
  }

  const handleSelectCard = (val: string | number) => {
    if (isRevealed) return
    setScore(myScore === val ? null : val)
  }

  const handleExportCsv = () => {
    const stories = session.storyDetails ?? []
    if (stories.length === 0) {
      toast('No stories to export.', 'info')
      return
    }
    exportToCsv(
      stories.map((s) => ({
        Story: s.storyName,
        Groomed: s.storyGroomed ? 'Yes' : 'No',
        Note: s.note,
      })),
      `${meta?.sessionName ?? 'session'}-stories.csv`
    )
  }

  const handleCopyLink = async () => {
    await copyToClipboard(window.location.href)
    toast('Link copied!', 'success')
  }

  return (
    <div className="poker-session">
      <PokerHeader
        sessionName={meta?.sessionName ?? 'Planning Session'}
        onBack={() => navigate('/dashboard')}
        onCopyLink={handleCopyLink}
        onExport={handleExportCsv}
      />

      <div className="poker-layout">
        {/* Left: story list */}
        <aside className="poker-sidebar">
          <StoryList
            stories={session.storyDetails ?? []}
            currentStory={session.storyName}
            onSelectStory={(s) => {
              setStoryName(s.storyName)
              resetScores()
              resetTimer()
            }}
            onUpdateStory={updateStory}
            onSetStories={setStoryDetails}
          />
        </aside>

        {/* Center: main action area */}
        <main className="poker-main">
          {/* Story name */}
          <StoryNameInput
            value={session.storyName ?? ''}
            onChange={setStoryName}
          />

          {/* Timer */}
          <div className="poker-timer">
            <span className="poker-timer__display">{formatTimer(timerSeconds)}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? '⏸ Pause' : '▶ Start'}
            </Button>
            <Button variant="ghost" size="sm" onClick={resetTimer}>↺ Reset</Button>
          </div>

          {/* Participant cards */}
          <div className="participant-area">
            <AnimatePresence>
              {participants.map((p) => (
                <motion.div
                  key={p.uid}
                  className="participant-slot"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <PokerCard
                    value={p.score !== null ? (p.score as string | number) : '?'}
                    revealed={isRevealed && p.score !== null}
                    score={p.score as string | number | null}
                    size="md"
                  />
                  <div className="participant-info">
                    {p.avatar && (
                      <img src={p.avatar} alt={p.name} className="participant-avatar" />
                    )}
                    <span className="participant-name">{p.name}</span>
                    {p.score !== null && !isRevealed && (
                      <span className="participant-voted">✓</span>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {participants.length === 0 && (
              <p className="participant-empty">Waiting for participants…</p>
            )}
          </div>

          {/* Stats after reveal */}
          <AnimatePresence>
            {isRevealed && stats && (
              <motion.div
                className="stats-row"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <StatChip label="Avg" value={stats.average ?? '—'} />
                <StatChip label="Min" value={stats.min ?? '—'} />
                <StatChip label="Max" value={stats.max ?? '—'} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          <div className="poker-actions">
            {!isRevealed ? (
              <Button
                variant="primary"
                onClick={handleReveal}
                disabled={participants.length === 0}
              >
                Reveal Cards
                {allVoted && <span className="badge-ready">All voted</span>}
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={hideCards}>Re-hide</Button>
                <Button variant="primary" onClick={handleNextStory}>Next Story →</Button>
              </>
            )}
          </div>

          {/* Card picker */}
          {!isRevealed && (
            <div className="card-picker">
              <p className="card-picker__label">Your pick</p>
              <div className="card-picker__row">
                {cardValues.map((v) => (
                  <SelectableCard
                    key={String(v)}
                    value={v}
                    selected={myScore === v}
                    onClick={() => handleSelectCard(v)}
                  />
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const PokerHeader: React.FC<{
  sessionName: string
  onBack: () => void
  onCopyLink: () => void
  onExport: () => void
}> = ({ sessionName, onBack, onCopyLink, onExport }) => (
  <header className="poker-header">
    <Button variant="ghost" size="sm" onClick={onBack}>← Dashboard</Button>
    <h1 className="poker-header__name">{sessionName}</h1>
    <div className="poker-header__actions">
      <Button variant="ghost" size="sm" onClick={onCopyLink}>Share Link</Button>
      <Button variant="ghost" size="sm" onClick={onExport}>Export CSV</Button>
    </div>
  </header>
)

const StoryNameInput: React.FC<{
  value: string
  onChange: (v: string) => void
}> = ({ value, onChange }) => {
  const [local, setLocal] = useState(value)
  useEffect(() => { setLocal(value) }, [value])

  return (
    <div className="story-name-input">
      <input
        className="story-name-field"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => onChange(local)}
        placeholder="Current story / ticket name…"
      />
    </div>
  )
}

const StatChip: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div className="stat-chip">
    <span className="stat-chip__label">{label}</span>
    <span className="stat-chip__value">{value}</span>
  </div>
)

const StoryList: React.FC<{
  stories: StoryDetail[]
  currentStory: string
  onSelectStory: (s: StoryDetail) => void
  onUpdateStory: (id: string, updates: Partial<StoryDetail>) => void
  onSetStories: (stories: StoryDetail[]) => void
}> = ({ stories, currentStory, onSelectStory, onUpdateStory }) => {
  const [editingNote, setEditingNote] = useState<string | null>(null)
  const [noteVal, setNoteVal] = useState('')

  if (stories.length === 0) {
    return (
      <div className="story-list">
        <p className="story-list__empty">No pre-loaded stories.</p>
      </div>
    )
  }

  return (
    <div className="story-list">
      <p className="story-list__title">Stories</p>
      {stories.map((s) => (
        <div
          key={s.id}
          className={`story-item ${s.storyName === currentStory ? 'story-item--active' : ''} ${s.storyGroomed ? 'story-item--groomed' : ''}`}
        >
          <div
            className="story-item__name"
            onClick={() => onSelectStory(s)}
            title="Click to set as current story"
          >
            {s.storyGroomed && <span className="story-groomed-badge">✓</span>}
            {s.storyName}
          </div>
          <div className="story-item__actions">
            <button
              className="story-action-btn"
              title="Toggle groomed"
              onClick={() => onUpdateStory(s.id, { storyGroomed: !s.storyGroomed })}
            >
              {s.storyGroomed ? '✓' : '○'}
            </button>
            <button
              className="story-action-btn"
              title="Add note"
              onClick={() => {
                setEditingNote(s.id)
                setNoteVal(s.note ?? '')
              }}
            >
              📝
            </button>
          </div>
          {editingNote === s.id && (
            <div className="story-note-editor">
              <textarea
                className="story-note-textarea"
                value={noteVal}
                onChange={(e) => setNoteVal(e.target.value)}
                placeholder="Story note…"
                rows={2}
                autoFocus
              />
              <div className="story-note-actions">
                <button
                  className="story-action-btn"
                  onClick={() => {
                    onUpdateStory(s.id, { note: noteVal })
                    setEditingNote(null)
                  }}
                >
                  Save
                </button>
                <button
                  className="story-action-btn"
                  onClick={() => setEditingNote(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {s.note && editingNote !== s.id && (
            <p className="story-note-preview">{s.note}</p>
          )}
        </div>
      ))}
    </div>
  )
}
