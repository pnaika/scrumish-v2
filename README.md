# The Scrummish

> Real-time agile planning tools for distributed teams — Planning Poker and Retrospective Boards.

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite)](https://vitejs.dev)
[![HeroUI](https://img.shields.io/badge/HeroUI-v3-000)](https://heroui.com)
[![Firebase](https://img.shields.io/badge/Firebase-v10-ffca28?logo=firebase)](https://firebase.google.com)

---

## What is this?

The Scrummish helps agile teams run faster, more focused ceremonies. No configuration, no account wall for participants — just create a session and share the link.

- **Planning Poker** — real-time story pointing with simultaneous reveal to eliminate anchoring bias
- **Retrospective Board** — 4-column retro with sticky notes, reactions, drag-and-drop, and inline editing
- **Real-time sync** — powered by Firebase; every vote, note, and reaction appears instantly for all participants

---

## Tech Stack

| Layer | Tech |
|-------|------|
| UI Framework | React 19 + TypeScript |
| Component Library | HeroUI v3 |
| Styling | Tailwind CSS v4 |
| Build Tool | Vite 6 |
| Backend / Auth | Firebase v10 (Auth, Realtime Database, Firestore) |
| Animations | Framer Motion |
| State | Zustand |
| Routing | React Router v6 |

---

## Features

### Planning Poker (`/session/:id`)
- Real-time participant cards (face-down by default)
- Fibonacci / Semi-Fibonacci / Sequence / Sequence-Multiple decks
- Simultaneous card reveal with 3D flip animation
- Stats after reveal: average, min, max
- Count-up timer with start / pause / reset
- Story list with click-to-set and mark-as-groomed
- Notes per story
- Export stories to CSV

### Retrospective Board (`/retro/:id`)
- 4 columns: What Went Well · What Have You Learned · What To Improve · Action Items
- Add, inline-edit, and delete sticky notes
- 👍 👎 😕 reaction counts
- Drag notes between columns
- Editable retro session name

### App-wide
- Dark / Light mode toggle (persisted)
- Accent colour picker: Teal · Blue · Purple · Coral
- Settings page: pointing scale defaults, compact board toggle
- Fully keyboard-accessible HeroUI components

---

## Getting Started

### 1. Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com) and create a project.
2. Enable **Google** sign-in under Authentication → Sign-in method.
3. Create a **Realtime Database** (start in test mode).
4. Create a **Firestore Database** (start in test mode).
5. Register a Web app and copy the config values.

### 2. Environment Variables

```bash
cp .env.example .env
```

Fill in your Firebase values:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
```

### 3. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Firebase Security Rules

**Realtime Database:**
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

**Firestore:**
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

---

## Routes

| Path | Description |
|------|-------------|
| `/` | Landing page (public) |
| `/dashboard` | Create & manage sessions (requires auth) |
| `/session/:id` | Planning Poker session |
| `/retro/:id` | Retrospective board |
| `/settings` | User preferences |

---

## Build

```bash
npm run build
npm run preview
```

---

## About

Built by [Prashanth Naika](https://github.com/pnaika) — a software engineer passionate about making agile ceremonies more effective for distributed teams.

Originally started in 2018 with Angular + Firebase. Rebuilt in 2025 with React 19, HeroUI v3, and Tailwind CSS v4.
