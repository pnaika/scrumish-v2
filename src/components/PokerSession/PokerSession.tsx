import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ref as dbRef, onValue } from 'firebase/database'
import { db } from '../../lib/firebase'
import { motion, AnimatePresence } from 'framer-motion'
import { Button, Spinner } from '@heroui/react'
import { useAuthStore } from '../../store/authStore'
import { usePokerSession, getParticipants } from '../../hooks/usePokerSession'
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

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [timerRunning, setTimerRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Sidebar panel states
  const [storiesPanelOpen, setStoriesPanelOpen] = useState(true)
  const [notesPanelOpen, setNotesPanelOpen] = useState(false)
  const [scoresPanelOpen, setScoresPanelOpen] = useState(true)
  const [noteText, setNoteText] = useState('')

  // Load session meta from RTDB
  useEffect(() => {
    if (!id) return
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
        <Spinner size="lg" color="primary" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="session-loading">
        <p style={{ color: 'var(--muted)' }}>Session not found.</p>
        <Button variant="bordered" size="sm" onPress={() => navigate('/')}>
          Go Home
        </Button>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="session-loading">
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <p style={{ color: '#888', margin: 0 }}>Sign in to participate in this session.</p>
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

  // Discussion: highest and lowest voter
  const votedParticipants = participants.filter((p) => p.score !== null)
  const numericVotes = votedParticipants
    .map((p) => ({ ...p, num: Number(p.score) }))
    .filter((p) => !isNaN(p.num))
  const highestVoter = numericVotes.length > 0
    ? numericVotes.reduce((a, b) => a.num >= b.num ? a : b)
    : null
  const lowestVoter = numericVotes.length > 0
    ? numericVotes.reduce((a, b) => a.num <= b.num ? a : b)
    : null
  const allAgree = isRevealed && numericVotes.length > 1 &&
    numericVotes.every((p) => p.num === numericVotes[0].num)

  // My score color
  const myScoreNum = Number(myScore)
  let scoreColorClass = 'score-none'
  if (myScore !== null && !isNaN(myScoreNum)) {
    if (myScoreNum <= 5) scoreColorClass = 'score-low'
    else if (myScoreNum < 13) scoreColorClass = 'score-medium'
    else scoreColorClass = 'score-high'
  }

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

  const stories = session.storyDetails ?? []

  return (
    <div className="chat-container">
      {/* Top panel header */}
      <div className="panel-header">
        <StoryNameInput
          value={session.storyName ?? ''}
          onChange={setStoryName}
        />
        <div className="panel-header-actions">
          {!isRevealed ? (
            <Button
              color="primary"
              size="sm"
              onPress={handleReveal}
              isDisabled={participants.length === 0}
            >
              REVEAL
              {allVoted && <span className="badge-ready">All voted</span>}
            </Button>
          ) : (
            <Button variant="bordered" size="sm" onPress={hideCards}>
              HIDE
            </Button>
          )}
          <Button variant="bordered" size="sm" onPress={handleNextStory}>
            NEXT STORY
          </Button>
          <Button isIconOnly variant="ghost" size="sm" onPress={handleExportCsv} aria-label="Export CSV">
            📊
          </Button>
          <Button isIconOnly variant="ghost" size="sm" onPress={() => setTimerRunning((r) => !r)} aria-label="Timer">
            ⏱
          </Button>
          <Button isIconOnly variant="ghost" size="sm" onPress={handleCopyLink} aria-label="Share link">
            🔗
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <AnimatePresence>
        {isRevealed && stats && (
          <motion.div
            className="stats-row"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="stat-chip">
              <span className="stat-chip__label">Avg</span>
              <span className="stat-chip__value">{stats.average ?? '—'}</span>
            </div>
            <div className="stat-chip">
              <span className="stat-chip__label">Min</span>
              <span className="stat-chip__value">{stats.min ?? '—'}</span>
            </div>
            <div className="stat-chip">
              <span className="stat-chip__label">Max</span>
              <span className="stat-chip__value">{stats.max ?? '—'}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main container */}
      <div className="main-container">
        {/* Left: pointer-display */}
        <div className="pointer-display">
          {/* 1. My selection */}
          <div className="pointer-my-selection">
            <span style={{ fontSize: '0.72rem', color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              My Selection
            </span>
            <div className={`my-score-card ${scoreColorClass}`}>
              {myScore !== null ? String(myScore) : '?'}
            </div>
            {isRevealed && stats && (
              <span className="my-score-avg-label">
                Avg: {stats.average ?? '—'}
              </span>
            )}
          </div>

          {/* 2. Discussion panel */}
          <div className="pointer-discussion">
            <h4>Discussion</h4>
            {allAgree && (
              <p className="team-rocks">🎉 TEAM ROCKS!</p>
            )}
            {isRevealed && highestVoter && !allAgree && (
              <div>
                <p className="discussion-label">Highest</p>
                <div className="discussion-vote-row">
                  <div className="discussion-badge">{highestVoter.num}</div>
                  <span className="discussion-name">{highestVoter.name}</span>
                </div>
              </div>
            )}
            {isRevealed && lowestVoter && !allAgree && lowestVoter.uid !== highestVoter?.uid && (
              <div>
                <p className="discussion-label">Lowest</p>
                <div className="discussion-vote-row">
                  <div className="discussion-badge">{lowestVoter.num}</div>
                  <span className="discussion-name">{lowestVoter.name}</span>
                </div>
              </div>
            )}
            {!isRevealed && (
              <p style={{ fontSize: '0.85rem', color: '#aaa' }}>
                Cards will be revealed when the moderator clicks REVEAL.
              </p>
            )}
          </div>

          {/* 3. Team scores */}
          <div className="pointer-team-scores">
            <h4>Team Scores</h4>
            {participants.length === 0 && (
              <p className="participant-empty">Waiting for participants…</p>
            )}
            <div className="team-scores-row">
              <AnimatePresence>
                {participants.map((p) => (
                  <motion.div
                    key={p.uid}
                    className="flipper-wrapper"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <span className="flipper-name">{p.name.split(' ')[0]}</span>
                    <div className="flipper">
                      {isRevealed && p.score !== null
                        ? String(p.score)
                        : p.score !== null
                        ? '✓'
                        : '—'}
                    </div>
                    {p.avatar ? (
                      <img src={p.avatar} alt={p.name} className="flipper-avatar" />
                    ) : (
                      <div className="flipper-initial">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right: score-div sidebar */}
        <div className="score-div">
          {/* User Stories panel */}
          <div className="sidebar-panel">
            <div
              className="sidebar-panel-header chocolate-header"
              onClick={() => setStoriesPanelOpen((o) => !o)}
            >
              <span>USER STORIES ({stories.length})</span>
              <span>{storiesPanelOpen ? '▲' : '▼'}</span>
            </div>
            {storiesPanelOpen && (
              <div className="sidebar-panel-body">
                {stories.length === 0 && (
                  <p style={{ fontSize: '0.8rem', color: '#aaa', margin: 0 }}>
                    No pre-loaded stories.
                  </p>
                )}
                {stories.map((s) => (
                  <div key={s.id} className="sidebar-story-item">
                    <span
                      className="sidebar-story-name"
                      title={s.storyName}
                      style={{
                        cursor: 'pointer',
                        color: s.storyName === session.storyName ? 'var(--accent)' : 'var(--foreground)',
                        fontWeight: s.storyName === session.storyName ? 700 : 400,
                      }}
                      onClick={() => {
                        setStoryName(s.storyName)
                        resetScores()
                        resetTimer()
                      }}
                    >
                      {s.storyGroomed ? '✓ ' : ''}{s.storyName}
                    </span>
                    {s.note && (
                      <span className="sidebar-story-score">{s.note}</span>
                    )}
                    <Button
                      isIconOnly
                      color="danger"
                      variant="flat"
                      size="sm"
                      onPress={() => {
                        const updated = stories.filter((st) => st.id !== s.id)
                        setStoryDetails(updated)
                      }}
                      aria-label="Remove story"
                    >
                      ✕
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timer widget */}
          <div className="timer-widget">
            <div className="timer-display">{formatTimer(timerSeconds)}</div>
            <div className="timer-controls">
              <Button
                variant="bordered"
                size="sm"
                onPress={() => setTimerRunning((r) => !r)}
              >
                {timerRunning ? '⏸ Pause' : '▶ Start'}
              </Button>
              <Button variant="bordered" size="sm" onPress={resetTimer}>
                ↺ Reset
              </Button>
            </div>
          </div>

          {/* Notes panel */}
          <div className="sidebar-panel">
            <div
              className="sidebar-panel-header cornflower-header"
              onClick={() => setNotesPanelOpen((o) => !o)}
            >
              <span>NOTES</span>
              <span>{notesPanelOpen ? '▲' : '▼'}</span>
            </div>
            {notesPanelOpen && (
              <div className="sidebar-panel-body">
                <textarea
                  className="sidebar-note-textarea"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Session notes…"
                />
              </div>
            )}
          </div>

          {/* Score breakdown accordion */}
          <div className="sidebar-panel">
            <div
              className="sidebar-panel-header cornflower-header"
              onClick={() => setScoresPanelOpen((o) => !o)}
            >
              <span>SCORE BREAKDOWN</span>
              <span>{scoresPanelOpen ? '▲' : '▼'}</span>
            </div>
            {scoresPanelOpen && (
              <div className="sidebar-panel-body">
                {participants.length === 0 && (
                  <p style={{ fontSize: '0.8rem', color: '#aaa', margin: 0 }}>
                    No participants yet.
                  </p>
                )}
                {participants.map((p) => (
                  <div key={p.uid} className="sidebar-story-item">
                    <span className="sidebar-story-name">{p.name}</span>
                    <span className="sidebar-story-score">
                      {isRevealed && p.score !== null ? String(p.score) : (p.score !== null ? '✓' : '—')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fixed bottom card picker */}
      {!isRevealed && (
        <div className="fib-section">
          {cardValues.map((v) => (
            <div
              key={String(v)}
              className={`fib-seq${myScore === v ? ' card-selected' : ''}`}
              onClick={() => handleSelectCard(v)}
            >
              {v}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Story name input ─────────────────────────────────────────────────────────

const StoryNameInput: React.FC<{
  value: string
  onChange: (v: string) => void
}> = ({ value, onChange }) => {
  const [local, setLocal] = useState(value)
  useEffect(() => { setLocal(value) }, [value])

  return (
    <input
      className="story-name-field"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => onChange(local)}
      placeholder="Current story / ticket name…"
    />
  )
}
