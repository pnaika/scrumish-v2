import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getDatabase } from 'firebase/database'
import { getFirestore } from 'firebase/firestore'

const REQUIRED_ENV_VARS = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_DATABASE_URL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
} as const

const missing = Object.entries(REQUIRED_ENV_VARS)
  .filter(([, v]) => !v)
  .map(([k]) => k)

if (missing.length > 0) {
  throw new Error(
    `Missing required Firebase environment variables:\n  ${missing.join('\n  ')}\n` +
    `Copy .env.example to .env.local and fill in your Firebase project credentials.`
  )
}

const firebaseConfig = {
  apiKey: REQUIRED_ENV_VARS.VITE_FIREBASE_API_KEY,
  authDomain: REQUIRED_ENV_VARS.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: REQUIRED_ENV_VARS.VITE_FIREBASE_DATABASE_URL,
  projectId: REQUIRED_ENV_VARS.VITE_FIREBASE_PROJECT_ID,
  storageBucket: REQUIRED_ENV_VARS.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: REQUIRED_ENV_VARS.VITE_FIREBASE_MESSAGING_SENDER_ID,
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getDatabase(app)
export const firestore = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()
