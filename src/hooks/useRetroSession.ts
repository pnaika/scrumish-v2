import { useEffect, useState, useCallback } from 'react'
import {
  doc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore'
import { firestore } from '../lib/firebase'
import type { RetroSessionDoc, RetroNote, RetroColumn } from '../types'
import { generateId } from '../lib/utils'

export function useRetroSession(retroId: string) {
  const [session, setSession] = useState<RetroSessionDoc | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!retroId) return
    const ref = doc(firestore, 'retro', retroId)
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setSession(snap.data() as RetroSessionDoc)
        }
        setLoading(false)
      },
      (error) => {
        console.error('[useRetroSession] snapshot error:', error)
        setLoading(false)
      }
    )
    return unsub
  }, [retroId])

  const addNote = useCallback(
    async (column: RetroColumn, text: string, authorName: string) => {
      if (!retroId || !session) return
      const ref = doc(firestore, 'retro', retroId)
      const note: RetroNote = {
        id: generateId(),
        notes: text,
        upVote: { totalVotes: 0 },
        downVote: { totalVotes: 0 },
        confused: { totalVotes: 0 },
        columnName: column,
        editedBy: authorName,
      }
      const existing: RetroNote[] = session[column] ?? []
      await updateDoc(ref, { [column]: [...existing, note] })
    },
    [retroId, session]
  )

  const updateNote = useCallback(
    async (column: RetroColumn, noteId: string, text: string, authorName: string) => {
      if (!retroId || !session) return
      const ref = doc(firestore, 'retro', retroId)
      const notes = (session[column] ?? []).map((n: RetroNote) =>
        n.id === noteId ? { ...n, notes: text, editedBy: authorName } : n
      )
      await updateDoc(ref, { [column]: notes })
    },
    [retroId, session]
  )

  const deleteNote = useCallback(
    async (column: RetroColumn, noteId: string) => {
      if (!retroId || !session) return
      const ref = doc(firestore, 'retro', retroId)
      const notes = (session[column] ?? []).filter((n: RetroNote) => n.id !== noteId)
      await updateDoc(ref, { [column]: notes })
    },
    [retroId, session]
  )

  const react = useCallback(
    async (
      column: RetroColumn,
      noteId: string,
      reaction: 'upVote' | 'downVote' | 'confused'
    ) => {
      if (!retroId || !session) return
      const ref = doc(firestore, 'retro', retroId)
      const notes = (session[column] ?? []).map((n: RetroNote) => {
        if (n.id !== noteId) return n
        return {
          ...n,
          [reaction]: { totalVotes: (n[reaction]?.totalVotes ?? 0) + 1 },
        }
      })
      await updateDoc(ref, { [column]: notes })
    },
    [retroId, session]
  )

  const moveNote = useCallback(
    async (
      fromColumn: RetroColumn,
      toColumn: RetroColumn,
      noteId: string
    ) => {
      if (!retroId || !session || fromColumn === toColumn) return
      const ref = doc(firestore, 'retro', retroId)
      const fromNotes = session[fromColumn] ?? []
      const note = fromNotes.find((n: RetroNote) => n.id === noteId)
      if (!note) return
      const updatedNote = { ...note, columnName: toColumn }
      const newFrom = fromNotes.filter((n: RetroNote) => n.id !== noteId)
      const newTo = [...(session[toColumn] ?? []), updatedNote]
      await updateDoc(ref, {
        [fromColumn]: newFrom,
        [toColumn]: newTo,
      })
    },
    [retroId, session]
  )

  const updateRetroName = useCallback(
    async (name: string) => {
      if (!retroId || !session) return
      const ref = doc(firestore, 'retro', retroId)
      await updateDoc(ref, {
        'sharedItems.retroName': name,
      })
    },
    [retroId, session]
  )

  return {
    session,
    loading,
    addNote,
    updateNote,
    deleteNote,
    react,
    moveNote,
    updateRetroName,
  }
}
