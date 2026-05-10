import React, { useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Button, Card, Spinner } from '@heroui/react'
import { useAuthStore } from '../../store/authStore'
import { useRetroSession } from '../../hooks/useRetroSession'
import { useToast } from '../ui/Toast'
import { GoogleSignInButton } from '../Auth'
import { copyToClipboard } from '../../lib/utils'
import type { RetroColumn, RetroNote } from '../../types'
import './RetroSession.css'

const COLUMNS: { key: RetroColumn; label: string }[] = [
  { key: 'aaa1whatWentWell', label: 'What Went Well' },
  { key: 'aaa2whatHaveYouLearned', label: 'What Have You Learned' },
  { key: 'aaa3whatToImprove', label: 'What To Improve' },
  { key: 'zzz4actionItems', label: 'Action Items' },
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
        <Spinner size="lg" color="primary" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="retro-loading">
        <p style={{ color: 'var(--muted)' }}>Retro session not found.</p>
        <Button variant="bordered" size="sm" onPress={() => navigate('/')}>Go Home</Button>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="retro-loading">
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <p style={{ color: '#888', margin: 0 }}>Sign in to participate in this retro.</p>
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
    <div className="main-container-retro">
      <header className="retro-header">
        <Button variant="bordered" size="sm" onPress={() => navigate('/dashboard')}>
          ← Dashboard
        </Button>
        <RetroNameEditor
          name={session.sharedItems?.retroName ?? 'Retrospective'}
          onSave={updateRetroName}
        />
        <Button variant="bordered" size="sm" onPress={handleCopyLink}>
          Share Link
        </Button>
      </header>

      <div className="retro-board">
        {COLUMNS.map((col) => (
          <RetroColumnComponent
            key={col.key}
            colKey={col.key}
            label={col.label}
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

const RetroColumnComponent: React.FC<RetroColumnProps> = ({
  colKey,
  label,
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
  const inputRef = useRef<HTMLInputElement>(null)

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
        <span className="retro-col__dot" />
        <span className="retro-col__label">{label}</span>
        <span className="retro-col__count">{notes.length}</span>
      </div>

      <div className="retro-col__notes">
        <AnimatePresence>
          {notes.map((note) => (
            <StickyNoteCard
              key={note.id}
              note={note}
              onUpdate={(text) => onUpdateNote(note.id, text)}
              onDelete={() => onDeleteNote(note.id)}
              onReact={(r) => onReact(note.id, r)}
              onDragStart={() => onDragStart(note.id)}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Add note input at bottom */}
      {adding ? (
        <div className="retro-add-form">
          <div className="retro-add-row">
            <input
              ref={inputRef}
              className="retro-add-input"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Type your note…"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd()
                if (e.key === 'Escape') { setAdding(false); setNewText('') }
              }}
            />
            <Button isIconOnly variant="ghost" size="sm" onPress={handleAdd} aria-label="Add note" className="retro-add-btn-icon">
              ⏎
            </Button>
          </div>
          <div className="retro-add-actions">
            <Button
              color="primary"
              size="sm"
              onPress={handleAdd}
              isDisabled={!newText.trim()}
            >
              Add Note
            </Button>
            <Button
              variant="bordered"
              size="sm"
              onPress={() => { setAdding(false); setNewText('') }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <button
          className="retro-add-btn-text"
          onClick={() => setAdding(true)}
          style={{ borderColor: color }}
        >
          + Add note
        </button>
      )}
    </div>
  )
}

// ─── Sticky Note Card (retro-card) ────────────────────────────────────────────

interface StickyNoteCardProps {
  note: RetroNote
  onUpdate: (text: string) => void
  onDelete: () => void
  onReact: (r: 'upVote' | 'downVote' | 'confused') => void
  onDragStart: () => void
}

const StickyNoteCard: React.FC<StickyNoteCardProps> = ({
  note,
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

  const startEdit = () => {
    setVal(note.notes)
    setEditing(true)
  }

  return (
    <motion.div
      className="retro-card"
      initial={{ opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.15 }}
      draggable
      onDragStart={onDragStart}
      layout
    >
      <Card className="sticky-note-card">
        {editing ? (
          <textarea
            className="note-editor-textarea"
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
          <>
            <span className="notes">{note.notes}</span>
            <button className="edit-icon" onClick={startEdit} aria-label="Edit note">✏️</button>
          </>
        )}

        {note.editedBy && (
          <span className="note-author">{note.editedBy}</span>
        )}

        <div className="icon-set">
          <span onClick={() => onReact('upVote')}>
            <span className="close-icon">{note.upVote?.totalVotes ?? 0}</span>
            <span className="love-it">👍</span>
          </span>
          <span onClick={() => onReact('downVote')}>
            <span className="close-icon">{note.downVote?.totalVotes ?? 0}</span>
            <span className="hate-it">👎</span>
          </span>
          <span onClick={() => onReact('confused')}>
            <span className="close-icon">{note.confused?.totalVotes ?? 0}</span>
            😕
          </span>
          <Button
            isIconOnly
            size="sm"
            color="danger"
            variant="flat"
            onPress={onDelete}
            aria-label="Delete note"
            className="sticky-note-delete"
          >
            🗑
          </Button>
        </div>
      </Card>
    </motion.div>
  )
}
