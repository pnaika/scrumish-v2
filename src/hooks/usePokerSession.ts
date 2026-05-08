import { useEffect, useState, useCallback } from 'react'
import {
  doc,
  onSnapshot,
  updateDoc,
  setDoc,
  getDoc,
} from 'firebase/firestore'
import { firestore } from '../lib/firebase'
import type {
  PokerSessionDoc,
  Participant,
  StoryDetail,
  ToggleInformation,
} from '../types'
import type { AppUser } from '../types'

export function usePokerSession(sessionId: string, user: AppUser | null) {
  const [session, setSession] = useState<PokerSessionDoc | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!sessionId) return
    const ref = doc(firestore, 'sessions', sessionId)
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        setSession(snap.data() as PokerSessionDoc)
      }
      setLoading(false)
    })
    return unsub
  }, [sessionId])

  // Join session: write participant info
  useEffect(() => {
    if (!user || !sessionId) return
    const ref = doc(firestore, 'sessions', sessionId)
    getDoc(ref).then((snap) => {
      if (snap.exists()) {
        const data = snap.data() as PokerSessionDoc
        // Only set participant if not already there with a score
        const existing = data[user.uid] as Participant | undefined
        if (!existing) {
          updateDoc(ref, {
            [user.uid]: {
              name: user.displayName ?? user.email ?? 'Anonymous',
              score: null,
              uid: user.uid,
              avatar: user.photoURL ?? null,
            } satisfies Participant,
          })
        }
      }
    })
  }, [user, sessionId])

  const setScore = useCallback(
    async (score: string | number | null) => {
      if (!user || !sessionId) return
      const ref = doc(firestore, 'sessions', sessionId)
      await updateDoc(ref, {
        [`${user.uid}.score`]: score,
      })
    },
    [user, sessionId]
  )

  const revealCards = useCallback(
    async (revealerName: string, revealerUid: string) => {
      if (!sessionId) return
      const ref = doc(firestore, 'sessions', sessionId)
      const toggle: ToggleInformation = {
        isScoreShowed: true,
        scoreShowedBy: revealerName,
        scoreShowedByUid: revealerUid,
      }
      await updateDoc(ref, { toggleInformation: toggle })
    },
    [sessionId]
  )

  const hideCards = useCallback(async () => {
    if (!sessionId) return
    const ref = doc(firestore, 'sessions', sessionId)
    const toggle: ToggleInformation = {
      isScoreShowed: false,
      scoreShowedBy: '',
      scoreShowedByUid: '',
    }
    await updateDoc(ref, { toggleInformation: toggle })
  }, [sessionId])

  const resetScores = useCallback(async () => {
    if (!sessionId || !session) return
    const ref = doc(firestore, 'sessions', sessionId)
    const participants = getParticipants(session)
    const updates: Record<string, null> = {}
    participants.forEach((p) => {
      updates[`${p.uid}.score`] = null
    })
    const toggle: ToggleInformation = {
      isScoreShowed: false,
      scoreShowedBy: '',
      scoreShowedByUid: '',
    }
    await updateDoc(ref, { ...updates, toggleInformation: toggle })
  }, [sessionId, session])

  const setStoryName = useCallback(
    async (name: string) => {
      if (!sessionId) return
      const ref = doc(firestore, 'sessions', sessionId)
      await updateDoc(ref, { storyName: name })
    },
    [sessionId]
  )

  const updateStory = useCallback(
    async (storyId: string, updates: Partial<StoryDetail>) => {
      if (!sessionId || !session) return
      const ref = doc(firestore, 'sessions', sessionId)
      const details = [...(session.storyDetails ?? [])]
      const idx = details.findIndex((s) => s.id === storyId)
      if (idx === -1) return
      details[idx] = { ...details[idx], ...updates }
      await updateDoc(ref, { storyDetails: details })
    },
    [sessionId, session]
  )

  const setStoryDetails = useCallback(
    async (details: StoryDetail[]) => {
      if (!sessionId) return
      const ref = doc(firestore, 'sessions', sessionId)
      await updateDoc(ref, { storyDetails: details })
    },
    [sessionId]
  )

  return {
    session,
    loading,
    setScore,
    revealCards,
    hideCards,
    resetScores,
    setStoryName,
    updateStory,
    setStoryDetails,
  }
}

export function getParticipants(session: PokerSessionDoc): Participant[] {
  const reserved = new Set([
    'storyName',
    'storyDetails',
    'toggleInformation',
    'timerState',
  ])
  return Object.entries(session)
    .filter(([key]) => !reserved.has(key))
    .map(([, val]) => val as Participant)
    .filter((v) => v && typeof v === 'object' && 'uid' in v)
}

export function createPokerSessionDoc(
  storyName: string,
  storyDetails: StoryDetail[]
): PokerSessionDoc {
  return {
    storyName,
    storyDetails,
    toggleInformation: {
      isScoreShowed: false,
      scoreShowedBy: '',
      scoreShowedByUid: '',
    },
  }
}
