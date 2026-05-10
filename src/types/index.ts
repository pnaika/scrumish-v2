// ─── Auth ────────────────────────────────────────────────────────────────────

export interface AppUser {
  uid: string
  displayName: string | null
  email: string | null
  photoURL: string | null
}

// ─── Story Pointing ───────────────────────────────────────────────────────────

export type PointingType =
  | 'fibonacci'
  | 'semi-fibonacci'
  | 'sequence'
  | 'sequence-multiple'

export interface StoryDetail {
  id: string
  storyName: string
  storyGroomed: boolean
  note: string
}

export interface Participant {
  name: string
  score: string | number | null
  uid: string
  avatar: string | null
}

export interface ToggleInformation {
  isScoreShowed: boolean
  scoreShowedBy: string
  scoreShowedByUid: string
}

/** Firestore doc at sessions/:sessionId */
export interface PokerSessionDoc {
  storyName: string
  storyDetails: StoryDetail[]
  toggleInformation: ToggleInformation
  timerState?: {
    running: boolean
    elapsed: number
    startedAt: number | null
  }
  [uid: string]: unknown
}

/** RTDB node at /sessions/:uid/:sessionId */
export interface SessionMeta {
  id: string
  sessionName: string
  pointingType: PointingType
  teamVelocity: number
  totalCards: number
  createdBy: string
  createdOn: number | string | null
  sessionLink: string
}

// ─── Retro ────────────────────────────────────────────────────────────────────

export type RetroColumn =
  | 'aaa1whatWentWell'
  | 'aaa2whatHaveYouLearned'
  | 'aaa3whatToImprove'
  | 'zzz4actionItems'

export interface RetroReaction {
  totalVotes: number
}

export interface RetroNote {
  id: string
  notes: string
  upVote: RetroReaction
  downVote: RetroReaction
  confused: RetroReaction
  columnName: RetroColumn
  editedBy: string
}

export interface ColumnSettings {
  color: string
}

export interface RetroSharedItems {
  retroName: string
  columnSettings: {
    aaa1whatWentWell: ColumnSettings
    aaa2whatHaveYouLearned: ColumnSettings
    aaa3whatToImprove: ColumnSettings
    zzz4actionItems: ColumnSettings
  }
}

/** Firestore doc at retro/:retroId */
export interface RetroSessionDoc {
  sharedItems: RetroSharedItems
  aaa1whatWentWell: RetroNote[]
  aaa2whatHaveYouLearned: RetroNote[]
  aaa3whatToImprove: RetroNote[]
  zzz4actionItems: RetroNote[]
}

/** RTDB node at /retroSessionByUser/:uid/:retroId */
export interface RetroMeta {
  id: string
  sessionName: string
  createdBy: string
  createdOn: number | string | null
  sessionLink: string
}

// ─── Dashboard form ───────────────────────────────────────────────────────────

export interface CreatePokerForm {
  sessionName: string
  teamVelocity: number
  pointingType: PointingType
  totalCards: number
  stories: string
}

export interface CreateRetroForm {
  sessionName: string
}
