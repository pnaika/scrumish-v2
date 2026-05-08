import React, { useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../../store/authStore'
import { useRetroSession } from '../../hooks/useRetroSession'
import { Button } from '../ui/Button'
import { Spinner } from '../ui/Spinner'
import { useToast } from '../ui/Toast'
import { GoogleSignInButton } from '../Auth'
import { copyToClipboard } from '../../lib/utils'
import type { RetroColumn, RetroNote } from '../../types'
import './RetroSession.css'

const COLUMNS: { key: RetroColumn; label: string; emoji: string }[] = [
  { key: 'aaa1whatWentWell', label: 'What Went Well', emoji: '🌟' },
  { key: 'aaa2whatHaveYouLearned', label: 'What Have You Learned', emoji: '💡' },
  { key: 'aaa3whatToImprove', label: 'What To Improve', emoji: '🔧' },
  { key: 'zzz4actionItems', label: 'Action Items', emoji: '✅' },
]

const COLUMN_COLORS: Record<RetroColumn, string> = {
  aaa1whatWentWell: '#21ba98',
  aaa2whatHaveYouLearned: '#c9a84c',
  aaa3whatToImprove: '#4a9eff',
  zzz4actionItems: '#e05585',
}

export const RetroSession: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const authLoading = useAuthStore((s) => s.loading)
  const navigate = useNavigate()
  const { toast } = useToast()

  const { session, loading, addNote, updateNote, deleteNote, react, moveNote, updateRetroName } =
    useRetroSession(id)

  const [dragNote, setDragNote] = useState<{ noteId: string; fromColumn: RetroColumn } | null>(null)
  const [draggingOver, setDraggingOver] = useState<RetroColumn | null>(null)

  const handleCopyLink = async () => {
    await copyToClipboard(window.location.href)
    toast('Link copied!', 'success')
  }

  if (authLoading || loading) {
    return (
      <div className="retro-loading">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="retro-loading">
        <p style={{ color: 'var(--text-dim)' }}>Retro session not found.</p>
        <Button variant="ghost" onClick={() => navigate('/')}>Go Home</Button>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="retro-loading">
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <p style={{ color: 'var(--text-dim)', margin: 0 }}>Sign in to participate in this retro.</p>
          <GoogleSignInButton />
        </div>
      </div>
    )
  }

  const authorName = user.displayName ?? user.email ?? 'Anonymous'

  const handleDragStart = (noteId: string, fromColumn: RetroColumn) => {
    setDragNote({ noteId, fromColumn })
  }

  const handleDrop = async (toColumn: RetroColumn) => {
    if (!dragNote) return
    if (dragNote.fromColumn !== toColumn) {
      await moveNote(dragNote.fromColumn, toColumn, dragNote.noteId)
    }
    setDragNote(null)
    setDraggingOver(null)
  }

  return (
    <div className="retro-session">
      <header className="retro-header">
        <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>← Dashboard</Button>
        <RetroNameEditor
          name={session.sharedItems?.retroName ?? 'Retrospective'}
          onSave={updateRetroName}
        />
        <Button variant="ghost" size="sm" onClick={handleCopyLink}>Share Link</Button>
      </header>

      <div className="retro-board">
        {COLUMNS.map((col) => (
          <RetroColumn
            key={col.key}
            colKey={col.key}
            label={col.label}
            emoji={col.emoji}
            color={COLUMN_COLORS[col.key]}
            notes={session[col.key] ?? []}
            authorName={authorName}
            isDraggingOver={draggingOver === col.key}
            onAddNote={(text) => addNote(col.key, text, authorName)}
            onUpdateNote={(noteId, text) => updateNote(col.key, noteId, text, authorName)}
            onDeleteNote={(noteId) => deleteNote(col.key, noteId)}
            onReact={(noteId, reaction) => react(col.key, noteId, reaction)}
            onDragStart={(noteId) => handleDragStart(noteId, col.key)}
            onDragOver={() => setDraggingOver(col.key)}
            onDragLeave={() => setDraggingOver(null)}
            onDrop={() => handleDrop(col.key)}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Retro name editor ────────────────────────────────────────────────────────

const RetroNameEditor: React.FC<{ name: string; onSave: (name: string) => void }> = ({
  name,
  onSave,
}) => {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(name)

  const commit = () => {
    setEditing(false)
    if (val.trim() && val !== name) onSave(val.trim())
  }

  if (editing) {
    return (
      <input
        className="retro-name-input"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        autoFocus
      />
    )
  }

  return (
    <h1 className="retro-name" onClick={() => { setVal(name); setEditing(true) }} title="Click to edit">
      {name}
      <span className="retro-name__edit">✎</span>
    </h1>
  )
}

// ─── Column ───────────────────────────────────────────────────────────────────

interface RetroColumnProps {
  colKey: RetroColumn
  label: string
  emoji: string
  color: string
  notes: RetroNote[]
  authorName: string
  isDraggingOver: boolean
  onAddNote: (text: string) => void
  onUpdateNote: (noteId: string, text: string) => void
  onDeleteNote: (noteId: string) => void
  onReact: (noteId: string, reaction: 'upVote' | 'downVote' | 'confused') => void
  onDragStart: (noteId: string) => void
  onDragOver: () => void
  onDragLeave: () => void
  onDrop: () => void
}

const RetroColumn: React.FC<RetroColumnProps> = ({
  colKey,
  label,
  emoji,
  color,
  notes,
  authorName,
  isDraggingOver,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onReact,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
}) => {
  const [newText, setNewText] = useState('')
  const [adding, setAdding] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleAdd = () => {
    if (!newText.trim()) return
    onAddNote(newText.trim())
    setNewText('')
    setAdding(false)
  }

  return (
    <div
      className={`retro-col ${isDraggingOver ? 'retro-col--drag-over' : ''}`}
      style={{ '--col-color': color } as React.CSSProperties}
      onDragOver={(e) => { e.preventDefault(); onDragOver() }}
      onDragLeave={onDragLeave}
      onDrop={(e) => { e.preventDefault(); onDrop() }}
    >
      <div className="retro-col__header">
        <span className="retro-col__emoji">{emoji}</span>
        <span className="retro-col__label">{label}</span>
        <span className="retro-col__count">{notes.length}</span>
      </div>

      <div className="retro-col__notes">
        <AnimatePresence>
          {notes.map((note) => (
            <StickyNote
              key={note.id}
              note={note}
              color={color}
              onUpdate={(text) => onUpdateNote(note.id, text)}
              onDelete={() => onDeleteNote(note.id)}
              onReact={(r) => onReact(note.id, r)}
              onDragStart={() => onDragStart(note.id)}
            />
          ))}
        </AnimatePresence>
      </div>

      {adding ? (
        <div className="retro-add-form">
          <textarea
            ref={textareaRef}
            className="retro-add-textarea"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Type your note…"
            rows={3}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAdd()
              if (e.key === 'Escape') { setAdding(false); setNewText('') }
            }}
          />
          <div className="retro-add-actions">
            <Button variant="primary" size="sm" onClick={handleAdd} disabled={!newText.trim()}>Add Note</Button>
            <Button variant="ghost" size="sm" onClick={() => { setAdding(false); setNewText('') }}>Cancel</Button>
          </div>
        </div>
      ) : (
        <button className="retro-add-btn" onClick={() => setAdding(true)} style={{ borderColor: color }}>
          + Add note
        </button>
      )}
    </div>
  )
}

// ─── Sticky Note ──────────────────────────────────────────────────────────────

interface StickyNoteProps {
  note: RetroNote
  color: string
  onUpdate: (text: string) => void
  onDelete: () => void
  onReact: (r: 'upVote' | 'downVote' | 'confused') => void
  onDragStart: () => void
}

const StickyNote: React.FC<StickyNoteProps> = ({
  note,
  color,
  onUpdate,
  onDelete,
  onReact,
  onDragStart,
}) => {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(note.notes)

  const commit = () => {
    setEditing(false)
    if (val.trim() && val !== note.notes) onUpdate(val.trim())
  }

  return (
    <motion.div
      className="sticky-note"
      style={{ '--note-color': color } as React.CSSProperties}
      initial={{ opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.15 }}
      draggable
      onDragStart={onDragStart}
      layout
    >
      <div className="sticky-note__drag-handle" title="Drag to move">⠿</div>

      {editing ? (
        <textarea
          className="sticky-note__editor"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit()
            if (e.key === 'Escape') { setVal(note.notes); setEditing(false) }
          }}
          autoFocus
          rows={3}
        />
      ) : (
        <p className="sticky-note__text" onDoubleClick={() => { setVal(note.notes); setEditing(true) }}>
          {note.notes}
        </p>
      )}

      {note.editedBy && (
        <span className="sticky-note__author">{note.editedBy}</span>
      )}

      <div className="sticky-note__footer">
        <div className="sticky-note__reactions">
          <ReactionBtn
            emoji="👍"
            count={note.upVote?.totalVotes ?? 0}
            onClick={() => onReact('upVote')}
          />
          <ReactionBtn
            emoji="👎"
            count={note.downVote?.totalVotes ?? 0}
            onClick={() => onReact('downVote')}
          />
          <ReactionBtn
            emoji="😕"
            count={note.confused?.totalVotes ?? 0}
            onClick={() => onReact('confused')}
          />
        </div>
        <div className="sticky-note__actions">
          <button
            className="sticky-note__action-btn"
            onClick={() => { setVal(note.notes); setEditing(true) }}
            title="Edit"
          >
            ✎
          </button>
          <button
            className="sticky-note__action-btn sticky-note__action-btn--danger"
            onClick={onDelete}
            title="Delete"
          >
            ✕
          </button>
        </div>
      </div>
    </motion.div>
  )
}

const ReactionBtn: React.FC<{ emoji: string; count: number; onClick: () => void }> = ({
  emoji,
  count,
  onClick,
}) => (
  <button className="reaction-btn" onClick={onClick}>
    <span>{emoji}</span>
    {count > 0 && <span className="reaction-btn__count">{count}</span>}
  </button>
)
