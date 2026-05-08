import { create } from 'zustand'
import {
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { auth, googleProvider } from '../lib/firebase'
import type { AppUser } from '../types'

interface AuthState {
  user: AppUser | null
  loading: boolean
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  init: () => () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,

  signIn: async () => {
    await signInWithPopup(auth, googleProvider)
  },

  signOut: async () => {
    await firebaseSignOut(auth)
    set({ user: null })
  },

  init: () => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        set({
          user: {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
          },
          loading: false,
        })
      } else {
        set({ user: null, loading: false })
      }
    })
    return unsub
  },
}))
