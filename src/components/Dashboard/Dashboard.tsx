import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ref as dbRef,
  onValue,
  set,
  remove,
} from 'firebase/database'
import { doc, setDoc, deleteDoc } from 'firebase/firestore'
import { Button, Input, Card, Spinner } from '@heroui/react'
import { db, firestore } from '../../lib/firebase'
import { useAuthStore } from '../../store/authStore'
import { useToast } from '../ui/Toast'
import {
  generateId,
  formatDate,
  copyToClipboard,
} from '../../lib/utils'
import type {
  SessionMeta,
  RetroMeta,
  PointingType,
  StoryDetail,
} from '../../types'
import { createPokerSessionDoc } from '../../hooks/usePokerSession'
import './Dashboard.css'

type TabId = 'poker' | 'retro'

export const Dashboard: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  const { toast } = useToast()

  const [pokerSessions, setPokerSessions] = useState<SessionMeta[]>([])
  const [retroSessions, setRetroSessions] = useState<RetroMeta[]>([])

  // Active tab
  const [activeTab, setActiveTab] = useState<TabId>('poker')

  // Paste-link navigation
  const [pastedLink, setPastedLink] = useState('')

  // Poker form state
  const [pokerForm, setPokerForm] = useState({
    sessionName: '',
    teamVelocity: 0,
    pointingType: 'fibonacci' as PointingType,
    totalCards: 8,
  })
  const [storyInput, setStoryInput] = useState('')
  const [stories, setStories] = useState<string[]>([])
  const [storiesPanelOpen, setStoriesPanelOpen] = useState(false)
  const [pokerLoading, setPokerLoading] = useState(false)
  const [createdPokerLink, setCreatedPokerLink] = useState<string | null>(null)

  // Retro form state
  const [retroName, setRetroName] = useState('')
  const [retroLoading, setRetroLoading] = useState(false)
  const [createdRetroLink, setCreatedRetroLink] = useState<string | null>(null)

  // Subscribe to poker sessions
  useEffect(() => {
    if (!user) return
    const r = dbRef(db, `sessions/${user.uid}`)
    const unsub = onValue(r, (snap) => {
      if (snap.exists()) {
        const data = snap.val() as Record<string, SessionMeta>
        setPokerSessions(Object.values(data).sort((a, b) => Number(b.createdOn ?? 0) - Number(a.createdOn ?? 0)))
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
        setRetroSessions(Object.values(data).sort((a, b) => Number(b.createdOn ?? 0) - Number(a.createdOn ?? 0)))
      } else {
        setRetroSessions([])
      }
    })
    return unsub
  }, [user])

  const navigateToPasted = () => {
    const link = pastedLink.trim()
    if (!link) return
    try {
      const url = new URL(link)
      navigate(url.pathname)
    } catch {
      toast('Invalid link.', 'error')
    }
  }

  const handleCreatePoker = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!pokerForm.sessionName.trim()) return
    if (pokerSessions.length >= 2) {
      toast('You can only have 2 story pointing sessions. Delete one first.', 'error')
      return
    }
    setPokerLoading(true)
    const id = generateId()
    const link = `${window.location.origin}/session/${id}`
    const meta: SessionMeta = {
      id,
      sessionName: pokerForm.sessionName.trim(),
      pointingType: pokerForm.pointingType,
      teamVelocity: pokerForm.teamVelocity,
      totalCards: pokerForm.totalCards,
      createdBy: user.displayName ?? user.email ?? 'Anonymous',
      createdOn: Date.now(),
      sessionLink: link,
    }
    const storyDetails: StoryDetail[] = stories.map((s) => ({
      id: generateId(),
      storyName: s,
      storyGroomed: false,
      note: '',
    }))
    try {
      await set(dbRef(db, `sessions/${user.uid}/${id}`), meta)
      await setDoc(doc(firestore, 'sessions', id), createPokerSessionDoc('', storyDetails))
      setCreatedPokerLink(link)
      toast('Session created!', 'success')
    } catch (err) {
      console.error('[handleCreatePoker] error:', err)
      const msg = err instanceof Error ? err.message : String(err)
      toast(`Error: ${msg.slice(0, 80)}`, 'error')
    } finally {
      setPokerLoading(false)
    }
  }

  const handleCreateRetro = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!retroName.trim()) return
    if (retroSessions.length >= 2) {
      toast('You can only have 2 retrospective sessions. Delete one first.', 'error')
      return
    }
    setRetroLoading(true)
    const id = generateId()
    const link = `${window.location.origin}/retro/${id}`
    const meta: RetroMeta = {
      id,
      sessionName: retroName.trim(),
      createdBy: user.displayName ?? user.email ?? 'Anonymous',
      createdOn: Date.now(),
      sessionLink: link,
    }
    const retroDoc = {
      sharedItems: {
        retroName: retroName.trim(),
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
    try {
      await set(dbRef(db, `retroSessionByUser/${user.uid}/${id}`), meta)
      await setDoc(doc(firestore, 'retro', id), retroDoc)
      setCreatedRetroLink(link)
      toast('Retro session created!', 'success')
    } catch (err) {
      console.error('[handleCreateRetro] error:', err)
      const msg = err instanceof Error ? err.message : String(err)
      toast(`Error: ${msg.slice(0, 80)}`, 'error')
    } finally {
      setRetroLoading(false)
    }
  }

  const deletePokerSession = async (s: SessionMeta) => {
    if (!user) return
    if (!confirm(`Delete "${s.sessionName}"? This cannot be undone.`)) return
    await remove(dbRef(db, `sessions/${user.uid}/${s.id}`))
    await deleteDoc(doc(firestore, 'sessions', s.id))
    if (createdPokerLink?.includes(s.id)) setCreatedPokerLink(null)
    toast('Session deleted.', 'info')
  }

  const deleteRetroSession = async (s: RetroMeta) => {
    if (!user) return
    if (!confirm(`Delete "${s.sessionName}"? This cannot be undone.`)) return
    await remove(dbRef(db, `retroSessionByUser/${user.uid}/${s.id}`))
    await deleteDoc(doc(firestore, 'retro', s.id))
    if (createdRetroLink?.includes(s.id)) setCreatedRetroLink(null)
    toast('Retro session deleted.', 'info')
  }

  const handleCopy = async (link: string) => {
    await copyToClipboard(link)
    toast('Link copied!', 'success')
  }

  const addStory = () => {
    if (!storyInput.trim()) return
    setStories((prev) => [...prev, storyInput.trim()])
    setStoryInput('')
  }

  const removeStory = (i: number) => {
    setStories((prev) => prev.filter((_, idx) => idx !== i))
  }

  // Poker form JSX
  const pokerForm_JSX = (
    <form className="create-session-form" onSubmit={handleCreatePoker}>
      <h3>Create Story Pointing Session</h3>

      <div className="form-field-mat">
        <label>SESSION NAME</label>
        <Input
          maxLength={30}
          value={pokerForm.sessionName}
          onChange={(e) => setPokerForm((f) => ({ ...f, sessionName: e.target.value }))}
          placeholder="Sprint 42 Planning"

        />
        <span className="form-hint">{pokerForm.sessionName.length}/30</span>
      </div>

      <div className="form-field-mat">
        <label>TEAM VELOCITY</label>
        <Input
          type="number"
          min={0}
          value={pokerForm.teamVelocity || ''}
          onChange={(e) => setPokerForm((f) => ({ ...f, teamVelocity: Number(e.target.value) }))}
          placeholder="0"

        />
      </div>

      <div className="form-field-mat">
        <label>POINTING TYPE</label>
        <select
          className="dashboard-select"
          value={pokerForm.pointingType}
          onChange={(e) => setPokerForm((f) => ({ ...f, pointingType: e.target.value as PointingType }))}
        >
          <option value="fibonacci">Fibonacci</option>
          <option value="semi-fibonacci">Semi-Fibonacci</option>
          <option value="sequence">Sequence</option>
          <option value="sequence-multiple">Sequence-Multiple</option>
        </select>
      </div>

      <div className="form-field-mat">
        <label>TOTAL NUMBER OF CARDS</label>
        <Input
          type="number"
          min={2}
          max={12}
          value={pokerForm.totalCards}
          onChange={(e) => setPokerForm((f) => ({ ...f, totalCards: Number(e.target.value) }))}

        />
      </div>

      {/* Add User Stories expansion panel */}
      <div className="stories-panel">
        <div
          className="stories-panel-header"
          onClick={() => setStoriesPanelOpen((o) => !o)}
        >
          <span>ADD USER STORIES</span>
          <span>{storiesPanelOpen ? '▲' : '▼'}</span>
        </div>
        {storiesPanelOpen && (
          <div className="stories-panel-body">
            <div className="stories-panel-input-row">
              <Input
                value={storyInput}
                onChange={(e) => setStoryInput(e.target.value)}
                placeholder="User story name…"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStory())}
              />
              <Button type="button" variant="ghost" size="sm" onPress={addStory} aria-label="Add story">＋</Button>
            </div>
            {stories.map((s, i) => (
              <div key={i} className="story-list-item">
                <span>{s}</span>
                <Button type="button" color="danger" variant="flat" size="sm" onClick={() => removeStory(i)}>✕</Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="create-session-btn-row">
        <Button
          type="submit"
          color="primary"
          isDisabled={!pokerForm.sessionName.trim() || pokerLoading}
        >
          {pokerLoading ? <Spinner size="sm" color="current" /> : 'CREATE SESSION'}
        </Button>
        {createdPokerLink && (
          <Button
            type="button"
            variant="bordered"
            onClick={() => {
              const url = new URL(createdPokerLink)
              navigate(url.pathname)
            }}
          >
            GO
          </Button>
        )}
      </div>

      {createdPokerLink && (
        <div className="share-link-row">
          <Input
            readOnly
            value={createdPokerLink}
            className="share-link-input"
          />
          <Button
            type="button"
            color="primary"
            size="sm"
            className="rounded-l-none"
            onClick={() => handleCopy(createdPokerLink)}
          >
            COPY
          </Button>
        </div>
      )}
    </form>
  )

  // Retro form JSX
  const retroForm_JSX = (
    <form className="create-session-form" onSubmit={handleCreateRetro}>
      <h3>Create Retrospective</h3>

      <div className="form-field-mat">
        <label>SESSION NAME</label>
        <Input
          maxLength={250}
          value={retroName}
          onChange={(e) => setRetroName(e.target.value)}
          placeholder="Q2 Sprint 10 Retrospective"

        />
        <span className="form-hint">{retroName.length}/250</span>
      </div>

      <div className="create-session-btn-row">
        <Button
          type="submit"
          color="primary"
          isDisabled={!retroName.trim() || retroLoading}
        >
          {retroLoading ? <Spinner size="sm" color="current" /> : 'CREATE SESSION'}
        </Button>
        {createdRetroLink && (
          <Button
            type="button"
            variant="bordered"
            onClick={() => {
              const url = new URL(createdRetroLink)
              navigate(url.pathname)
            }}
          >
            GO
          </Button>
        )}
      </div>

      {createdRetroLink && (
        <div className="share-link-row">
          <Input
            readOnly
            value={createdRetroLink}
            className="share-link-input"
          />
          <Button
            type="button"
            color="primary"
            size="sm"
            className="rounded-l-none"
            onClick={() => handleCopy(createdRetroLink)}
          >
            COPY
          </Button>
        </div>
      )}
    </form>
  )

  return (
    <div className="dashboard">
      {/* Paste link input */}
      <div className="input-paste">
        <Input
          placeholder="HAVE A LINK? PASTE IT HERE"
          value={pastedLink}
          onChange={(e) => setPastedLink(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && navigateToPasted()}
        />
        <Button color="primary" size="sm" onPress={navigateToPasted}>GO</Button>
      </div>

      {/* Custom tab bar */}
      <div className="tab-toggle-wrapper">
        <div className="dash-tabs" role="tablist">
          <button
            role="tab"
            className={`dash-tab ${activeTab === 'poker' ? 'dash-tab--active' : ''}`}
            onClick={() => setActiveTab('poker')}
            aria-selected={activeTab === 'poker'}
          >
            STORY POINTING
          </button>
          <button
            role="tab"
            className={`dash-tab ${activeTab === 'retro' ? 'dash-tab--active' : ''}`}
            onClick={() => setActiveTab('retro')}
            aria-selected={activeTab === 'retro'}
          >
            RETROSPECTIVE
            <span className="beta-badge">beta</span>
          </button>
        </div>

        {/* Poker panel */}
        {activeTab === 'poker' && (
          <div className="dashboard-container" style={{ marginTop: '24px' }}>
            {pokerForm_JSX}

            <div className="session-container">
              <h3>Story Pointing Sessions</h3>

              {pokerSessions.length >= 2 && (
                <p className="limit-note">Max 2 sessions reached. Delete one to create another.</p>
              )}

              {pokerSessions.length === 0 && (
                <div className="empty-state">No sessions yet. Create your first one.</div>
              )}

              {pokerSessions.map((s) => (
                <Card key={s.id} className="session-card">
                  <div className="session-card__info">
                    <span className="session-card__name">{s.sessionName}</span>
                    <span className="session-card__meta">
                      {s.pointingType && (
                        <span className="session-card__tag">{s.pointingType}</span>
                      )}
                      {formatDate(s.createdOn)}
                    </span>
                  </div>
                  <Input
                    readOnly
                    value={s.sessionLink}
                    className="session-card__link-input"
                  />
                  <div className="session-card__actions">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/session/${s.id}`)}>
                      GO →
                    </Button>
                    <Button color="primary" size="sm" onClick={() => handleCopy(s.sessionLink)}>
                      COPY
                    </Button>
                    <Button color="danger" variant="flat" size="sm" onClick={() => deletePokerSession(s)}>
                      DELETE
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Retro panel */}
        {activeTab === 'retro' && (
          <div className="dashboard-container" style={{ marginTop: '24px' }}>
            {retroForm_JSX}

            <div className="session-container">
              <h3>Retrospective Sessions</h3>

              {retroSessions.length >= 2 && (
                <p className="limit-note">Max 2 sessions reached. Delete one to create another.</p>
              )}

              {retroSessions.length === 0 && (
                <div className="empty-state">No retro sessions yet. Create your first one.</div>
              )}

              {retroSessions.map((s) => (
                <Card key={s.id} className="session-card">
                  <div className="session-card__info">
                    <span className="session-card__name">{s.sessionName}</span>
                    <span className="session-card__meta">{formatDate(s.createdOn)}</span>
                  </div>
                  <Input
                    readOnly
                    value={s.sessionLink}
                    className="session-card__link-input"
                  />
                  <div className="session-card__actions">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/retro/${s.id}`)}>
                      GO →
                    </Button>
                    <Button color="primary" size="sm" onClick={() => handleCopy(s.sessionLink)}>
                      COPY
                    </Button>
                    <Button color="danger" variant="flat" size="sm" onClick={() => deleteRetroSession(s)}>
                      DELETE
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
