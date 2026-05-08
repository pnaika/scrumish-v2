# Scrumish

Real-time agile planning tools — Planning Poker and Retrospective Boards.

## Tech Stack

- React 18 + TypeScript + Vite 5
- Firebase v10 (Auth, Realtime Database, Firestore)
- Framer Motion for animations
- Zustand for auth state
- React Router v6

## Setup

### 1. Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com) and create a project.
2. Enable **Google** as a sign-in provider under Authentication → Sign-in method.
3. Create a **Realtime Database** (start in test mode or configure rules).
4. Create a **Firestore Database** (start in test mode or configure rules).
5. Register a Web app and copy the config.

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase values:

```bash
cp .env.example .env
```

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
```

### 3. Firebase Security Rules

**Realtime Database** (basic rules):
```json
{
  "rules": {
    "sessions": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "retroSessionByUser": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    }
  }
}
```

**Firestore** (basic rules):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /sessions/{sessionId} {
      allow read, write: if request.auth != null;
    }
    match /retro/{retroId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 4. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Routes

| Path | Description |
|------|-------------|
| `/` | Landing page (public) |
| `/dashboard` | Create & manage sessions (requires auth) |
| `/session/:id` | Planning Poker session (any signed-in user) |
| `/retro/:id` | Retrospective board (any signed-in user) |

## Features

### Planning Poker (`/session/:id`)
- Real-time participant cards (face-down by default)
- Pick a card from Fibonacci / Semi-Fibonacci / Sequence / Sequence-Multiple decks
- Reveal all cards simultaneously with a 3D flip animation
- Stats: average, min, max after reveal
- Count-up timer with start/pause/reset
- Pre-loaded story list — click to set current story, mark as groomed
- Notes per story
- Export stories to CSV

### Retrospective Board (`/retro/:id`)
- 4 columns: What Went Well, What Have You Learned, What To Improve, Action Items
- Add, edit (double-click), delete sticky notes
- 👍 👎 😕 reaction counts (click to increment)
- Drag notes between columns
- Editable retro name in the header

## Build

```bash
npm run build
npm run preview
```
