import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ref as dbRef,
  onValue,
  set,
  remove,
} from 'firebase/database'
import { doc, setDoc, deleteDoc } from 'firebase/firestore'
import { db, firestore } from '../../lib/firebase'
import { useAuthStore } from '../../store/authStore'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import {
  generateId,
  formatDate,
  copyToClipboard,
} from '../../lib/utils'
import type {
  SessionMeta,
  RetroMeta,
  CreatePokerForm,
  CreateRetroForm,
  PointingType,
  StoryDetail,
} from '../../types'
import { createPokerSessionDoc } from '../../hooks/usePokerSession'
import './Dashboard.css'

type Tab = 'poker' | 'retro'

export const Dashboard: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const signOut = useAuthStore((s) => s.signOut)
  const navigate = useNavigate()
  const { toast } = useToast()

  const [tab, setTab] = useState<Tab>('poker')
  const [pokerSessions, setPokerSessions] = useState<SessionMeta[]>([])
  const [retroSessions, setRetroSessions] = useState<RetroMeta[]>([])

  const [showPokerModal, setShowPokerModal] = useState(false)
  const [showRetroModal, setShowRetroModal] = useState(false)
  const [showLinkModal, setShowLinkModal] = useState(false)
  const [newLink, setNewLink] = useState('')
  const [newLinkLabel, setNewLinkLabel] = useState('')

  // Subscribe to poker sessions
  useEffect(() => {
    if (!user) return
    const r = dbRef(db, `sessions/${user.uid}`)
    const unsub = onValue(r, (snap) => {
      if (snap.exists()) {
        const data = snap.val() as Record<string, SessionMeta>
        setPokerSessions(Object.values(data).sort((a, b) => b.createdOn - a.createdOn))
      } else {
        setPokerSessions([])
      }
    })
    return unsub
  }, [user])

  // Subscribe to retro sessions
  useEffect(() => {
    if (!user) return
    const r = dbRef(db, `retroSessionByUser/${user.uid}`)
    const unsub = onValue(r, (snap) => {
      if (snap.exists()) {
        const data = snap.val() as Record<string, RetroMeta>
        setRetroSessions(Object.values(data).sort((a, b) => b.createdOn - a.createdOn))
      } else {
        setRetroSessions([])
      }
    })
    return unsub
  }, [user])

  const handleCreatePoker = async (form: CreatePokerForm) => {
    if (!user) return
    if (pokerSessions.length >= 2) {
      toast('You can only have 2 story pointing sessions. Delete one first.', 'error')
      return
    }
    const id = generateId()
    const link = `${window.location.origin}/session/${id}`
    const meta: SessionMeta = {
      id,
      sessionName: form.sessionName,
      pointingType: form.pointingType,
      teamVelocity: form.teamVelocity,
      totalCards: form.totalCards,
      createdBy: user.displayName ?? user.email ?? 'Anonymous',
      createdOn: Date.now(),
      sessionLink: link,
    }
    // Parse pre-added stories
    const storyDetails: StoryDetail[] = form.stories
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({
        id: generateId(),
        storyName: s,
        storyGroomed: false,
        note: '',
      }))

    await set(dbRef(db, `sessions/${user.uid}/${id}`), meta)
    await setDoc(doc(firestore, 'sessions', id), createPokerSessionDoc('', storyDetails))

    setShowPokerModal(false)
    setNewLink(link)
    setNewLinkLabel(form.sessionName)
    setShowLinkModal(true)
    toast('Session created!', 'success')
  }

  const handleCreateRetro = async (form: CreateRetroForm) => {
    if (!user) return
    if (retroSessions.length >= 2) {
      toast('You can only have 2 retrospective sessions. Delete one first.', 'error')
      return
    }
    const id = generateId()
    const link = `${window.location.origin}/retro/${id}`
    const meta: RetroMeta = {
      id,
      sessionName: form.sessionName,
      createdBy: user.displayName ?? user.email ?? 'Anonymous',
      createdOn: Date.now(),
      sessionLink: link,
    }
    const retroDoc = {
      sharedItems: {
        retroName: form.sessionName,
        columnSettings: {
          aaa1whatWentWell: { color: '#21ba98' },
          aaa2whatHaveYouLearned: { color: '#c9a84c' },
          aaa3whatToImprove: { color: '#4a9eff' },
          zzz4actionItems: { color: '#e05585' },
        },
      },
      aaa1whatWentWell: [],
      aaa2whatHaveYouLearned: [],
      aaa3whatToImprove: [],
      zzz4actionItems: [],
    }
    await set(dbRef(db, `retroSessionByUser/${user.uid}/${id}`), meta)
    await setDoc(doc(firestore, 'retro', id), retroDoc)

    setShowRetroModal(false)
    setNewLink(link)
    setNewLinkLabel(form.sessionName)
    setShowLinkModal(true)
    toast('Retro session created!', 'success')
  }

  const deletePokerSession = async (s: SessionMeta) => {
    if (!user) return
    if (!confirm(`Delete "${s.sessionName}"? This cannot be undone.`)) return
    await remove(dbRef(db, `sessions/${user.uid}/${s.id}`))
    await deleteDoc(doc(firestore, 'sessions', s.id))
    toast('Session deleted.', 'info')
  }

  const deleteRetroSession = async (s: RetroMeta) => {
    if (!user) return
    if (!confirm(`Delete "${s.sessionName}"? This cannot be undone.`)) return
    await remove(dbRef(db, `retroSessionByUser/${user.uid}/${s.id}`))
    await deleteDoc(doc(firestore, 'retro', s.id))
    toast('Retro session deleted.', 'info')
  }

  const handleCopy = async (link: string) => {
    await copyToClipboard(link)
    toast('Link copied!', 'success')
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <span className="dashboard-brand"><em>Scrumish</em></span>
        <div className="dashboard-header__right">
          {user?.photoURL && (
            <img src={user.photoURL} alt={user.displayName ?? ''} className="dashboard-avatar" />
          )}
          <span className="dashboard-username">{user?.displayName ?? user?.email}</span>
          <Button variant="ghost" size="sm" onClick={signOut}>Sign out</Button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-tabs">
          <button
            className={`dashboard-tab ${tab === 'poker' ? 'dashboard-tab--active' : ''}`}
            onClick={() => setTab('poker')}
          >
            🃏 Story Pointing
          </button>
          <button
            className={`dashboard-tab ${tab === 'retro' ? 'dashboard-tab--active' : ''}`}
            onClick={() => setTab('retro')}
          >
            📋 Retrospective
          </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === 'poker' && (
            <motion.div
              key="poker"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.15 }}
            >
              <div className="section-header">
                <h2 className="section-title">Story Pointing Sessions</h2>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowPokerModal(true)}
                  disabled={pokerSessions.length >= 2}
                >
                  + New Session
                </Button>
              </div>
              {pokerSessions.length >= 2 && (
                <p className="limit-note">Max 2 sessions reached. Delete one to create another.</p>
              )}
              {pokerSessions.length === 0 ? (
                <EmptyState message="No sessions yet. Create your first one." />
              ) : (
                <div className="session-list">
                  {pokerSessions.map((s) => (
                    <SessionCard
                      key={s.id}
                      name={s.sessionName}
                      date={s.createdOn}
                      tag={s.pointingType}
                      onGo={() => navigate(`/session/${s.id}`)}
                      onCopy={() => handleCopy(s.sessionLink)}
                      onDelete={() => deletePokerSession(s)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {tab === 'retro' && (
            <motion.div
              key="retro"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              <div className="section-header">
                <h2 className="section-title">Retrospective Sessions</h2>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowRetroModal(true)}
                  disabled={retroSessions.length >= 2}
                >
                  + New Retro
                </Button>
              </div>
              {retroSessions.length >= 2 && (
                <p className="limit-note">Max 2 sessions reached. Delete one to create another.</p>
              )}
              {retroSessions.length === 0 ? (
                <EmptyState message="No retro sessions yet. Create your first one." />
              ) : (
                <div className="session-list">
                  {retroSessions.map((s) => (
                    <SessionCard
                      key={s.id}
                      name={s.sessionName}
                      date={s.createdOn}
                      onGo={() => navigate(`/retro/${s.id}`)}
                      onCopy={() => handleCopy(s.sessionLink)}
                      onDelete={() => deleteRetroSession(s)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Create Poker Session Modal */}
      <Modal
        open={showPokerModal}
        onClose={() => setShowPokerModal(false)}
        title="New Story Pointing Session"
      >
        <CreatePokerForm
          onSubmit={handleCreatePoker}
          onCancel={() => setShowPokerModal(false)}
        />
      </Modal>

      {/* Create Retro Modal */}
      <Modal
        open={showRetroModal}
        onClose={() => setShowRetroModal(false)}
        title="New Retrospective Session"
      >
        <CreateRetroFormComp
          onSubmit={handleCreateRetro}
          onCancel={() => setShowRetroModal(false)}
        />
      </Modal>

      {/* Share link modal */}
      <Modal
        open={showLinkModal}
        onClose={() => setShowLinkModal(false)}
        title="Share this link"
      >
        <div className="link-modal">
          <p className="link-modal__name">{newLinkLabel}</p>
          <div className="link-modal__row">
            <code className="link-modal__link">{newLink}</code>
            <Button variant="primary" size="sm" onClick={() => handleCopy(newLink)}>Copy</Button>
          </div>
          <Button variant="secondary" onClick={() => setShowLinkModal(false)}>Close</Button>
        </div>
      </Modal>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const EmptyState: React.FC<{ message: string }> = ({ message }) => (
  <div className="empty-state">
    <span>{message}</span>
  </div>
)

const SessionCard: React.FC<{
  name: string
  date: number
  tag?: string
  onGo: () => void
  onCopy: () => void
  onDelete: () => void
}> = ({ name, date, tag, onGo, onCopy, onDelete }) => (
  <div className="session-card">
    <div className="session-card__info">
      <span className="session-card__name">{name}</span>
      <span className="session-card__meta">
        {tag && <span className="session-card__tag">{tag}</span>}
        {formatDate(date)}
      </span>
    </div>
    <div className="session-card__actions">
      <Button variant="primary" size="sm" onClick={onGo}>GO →</Button>
      <Button variant="ghost" size="sm" onClick={onCopy}>Copy Link</Button>
      <Button variant="danger" size="sm" onClick={onDelete}>Delete</Button>
    </div>
  </div>
)

// ─── Forms ────────────────────────────────────────────────────────────────────

const POINTING_TYPES: PointingType[] = ['fibonacci', 'semi-fibonacci', 'sequence', 'sequence-multiple']

const CreatePokerForm: React.FC<{
  onSubmit: (f: CreatePokerForm) => void
  onCancel: () => void
}> = ({ onSubmit, onCancel }) => {
  const [form, setForm] = useState<CreatePokerForm>({
    sessionName: '',
    teamVelocity: 0,
    pointingType: 'fibonacci',
    totalCards: 8,
    stories: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.sessionName.trim()) return
    setLoading(true)
    await onSubmit(form)
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="create-form">
      <div className="form-field">
        <label className="form-label">Session Name <span className="form-required">*</span></label>
        <input
          className="form-input"
          maxLength={30}
          required
          value={form.sessionName}
          onChange={(e) => setForm((f) => ({ ...f, sessionName: e.target.value }))}
          placeholder="Sprint 42 Planning"
        />
        <span className="form-hint">{form.sessionName.length}/30</span>
      </div>

      <div className="form-row">
        <div className="form-field">
          <label className="form-label">Pointing Type</label>
          <select
            className="form-input"
            value={form.pointingType}
            onChange={(e) => setForm((f) => ({ ...f, pointingType: e.target.value as PointingType }))}
          >
            {POINTING_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Total Cards (2–12)</label>
          <input
            className="form-input"
            type="number"
            min={2}
            max={12}
            value={form.totalCards}
            onChange={(e) => setForm((f) => ({ ...f, totalCards: Number(e.target.value) }))}
          />
        </div>
      </div>

      <div className="form-field">
        <label className="form-label">Team Velocity (optional)</label>
        <input
          className="form-input"
          type="number"
          min={0}
          value={form.teamVelocity || ''}
          onChange={(e) => setForm((f) => ({ ...f, teamVelocity: Number(e.target.value) }))}
          placeholder="0"
        />
      </div>

      <div className="form-field">
        <label className="form-label">Pre-add Stories (one per line)</label>
        <textarea
          className="form-input form-textarea"
          value={form.stories}
          onChange={(e) => setForm((f) => ({ ...f, stories: e.target.value }))}
          placeholder="User can log in&#10;User can reset password&#10;..."
          rows={4}
        />
      </div>

      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading} disabled={!form.sessionName.trim()}>
          Create Session
        </Button>
      </div>
    </form>
  )
}

const CreateRetroFormComp: React.FC<{
  onSubmit: (f: CreateRetroForm) => void
  onCancel: () => void
}> = ({ onSubmit, onCancel }) => {
  const [sessionName, setSessionName] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sessionName.trim()) return
    setLoading(true)
    await onSubmit({ sessionName: sessionName.trim() })
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="create-form">
      <div className="form-field">
        <label className="form-label">Session Name <span className="form-required">*</span></label>
        <input
          className="form-input"
          maxLength={250}
          required
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          placeholder="Q2 Sprint 10 Retrospective"
        />
        <span className="form-hint">{sessionName.length}/250</span>
      </div>
      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading} disabled={!sessionName.trim()}>
          Create Retro
        </Button>
      </div>
    </form>
  )
}
