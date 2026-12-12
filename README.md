# Candy Notes

> "Candy Notes - Your sweet little notebook"

A personal note app built as a **monorepo** (`candy-notes`) with two workspaces:

- **`server`** – Express API backed by MongoDB (Mongoose), SSE streams, session auth, helmet/morgan/rate-limit.
- **`client`** – React 18 + Vite frontend with Tailwind CSS, design tokens, PWA support, guest mode, and offline editing.

Version: **0.1.0** (private)

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Architecture Diagram](#architecture-diagram)
5. [Demo](#demo)
6. [Quick Start](#quick-start)
7. [Deployment (Render)](#deployment-render)
8. [Architecture (Phases)](#architecture-phase)
9. [Contributing](#contributing)

---

## Overview

This project ships as a monorepo with npm **workspaces** (`server`, `client`). It implements a note‑taking experience with sync between client and backend, Google OAuth2 session auth, version‑based conflict resolution, and optional guest import.

Key routes:

- `GET /api/health` → `{ ok: true, uptime }`
- SSE endpoints for push/pull/sync events
- Session protected routes via `requireAuth`

Environment variables (see `[config]` below):

| Key | Value | Sync |
|---|---|---|
| `NODE_ENV` | production | — |
| `MONGODB_URI` | … | false |
| `SESSION_SECRET` | auto‑generated | — |
| `GOOGLE_CLIENT_ID` | … | false |
| `GOOGLE_CLIENT_SECRET` | … | false |
| `PUBLIC_BASE_URL` | … | false |
| `GOOGLE_REDIRECT_URI` | … | false |

---

## Features

- **Note lifecycle** – create, edit, pin, search, flavor picker, delete, undo.
- **Sync engine** – outbox coalescing, version‑based conflict detection, tombstone restore/accept deletion, monotonic `seq`.
- **SSE streaming** – per‑user stream map, 20 s heartbeat, max 5 streams.
- **Conflict Dialog** – Keep mine / Keep theirs / Keep both (+ tombstone).
- **PWA** – `vite-plugin-pwa`: manifest, offline‑ready toast notifications.
- **Guest mode** – import notes without logging in.
- **Design tokens & styling** – Tailwind CSS, `@tailwindcss/vite`, custom `lib/flavors.js`.
- **Health check** – `/api/health` returning `{ ok: true, uptime }`.
- **Production serving** – SPA fallback, static file serving via `render.yaml` (free tier on Render).

---

## Tech Stack

| Layer | Tool |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Lucide icons, `fake-indexeddb`, jsdom |
| Backend | Express 4.21, MongoDB (mongoose), `connect-mongo`, `morgan`, `helmet`, `express-rate-limit` |
| Data | Dexie IndexedDB, Zod validation middleware |
| Auth | `google-auth-library`, `express-session`, CSRF guard |
| Testing | Vitest, Jest, `@testing-library/react`, `@testing-library/jest-dom` |
| Dev Tools | Concurrently, ESLint, Prettier |

---

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client (React + Vite + Tailwind)"]
        UI["UI Components\nNoteList, NoteEditor,\nFlavorPicker, SyncStatus,\nConflictDialog, Toast"]
        State["React Hooks\nuseNotes, useSyncStatus,\nuseOnline"]
        SyncEngine["Sync Engine\nsyncEngine.js"]
        SSEClient["SSE Client\nsseClient.js"]
        Dexie["Dexie IndexedDB\nnotes, outbox, conflicts"]
        PWA["PWA\nvite-plugin-pwa"]
    end

    subgraph Server["Server (Express + MongoDB)"]
        Auth["Auth\nGoogle OAuth2, Sessions,\nCSRF, Rate Limit"]
        SSE["SSE Service\nstream map, heartbeat"]
        SyncService["Sync Service\nconflict detection,\nidempotency, tombstones"]
        Models["Models\nNote, ProcessedChange,\nUser"]
        Static["Static Serving\nclient/dist (prod)"]
    end

    Browser["🌐 Browser\n(User)"]

    Browser -->|HTTPS| UI
    UI --> State
    State --> SyncEngine
    SyncEngine --> Dexie
    SyncEngine -->|outbox| SSEClient
    SSEClient <-->|SSE /api/sync/events| SSE
    SyncEngine <-->|REST /api/sync/push, /pull| SyncService
    SyncEngine <-->|Auth| Auth
    SyncService --> Models
    SSE --> Models
    Auth --> Models
    Static --> Browser
    PWA -.->|Offline| Browser

    classDef client fill:#e8f5e9,stroke:#2e7d32;
    classDef server fill:#e3f2fd,stroke:#1565c0;
    class Client,UI,State,SyncEngine,SSEClient,Dexie,PWA client;
    class Server,Auth,SSE,SyncService,Models,Static server;
```

**Data Flow Summary**

1. **User actions** → React UI → `useNotes` hook → Dexie (local-first) + outbox
2. **Outbox coalescing** → `syncEngine` batches & pushes via REST (`/api/sync/push`)
3. **Server** validates (Zod), detects conflicts via version field, writes `Note` + `ProcessedChange`
4. **SSE stream** (`/api/sync/events`) pushes changes to all user tabs in real time
5. **Conflict** → `ConflictDialog` (Keep mine / Keep theirs / Keep both)
6. **Offline** → Dexie persists; PWA caches shell; sync resumes on reconnect

---

## Demo

<!-- Replace this placeholder with a real demo video link when available -->
[![Candy Notes Demo](https://img.youtube.com/vi/REPLACE_WITH_VIDEO_ID/0.jpg)](https://www.youtube.com/watch?v=REPLACE_WITH_VIDEO_ID)

*Click the thumbnail above to watch the demo (replace `REPLACE_WITH_VIDEO_ID` with your actual YouTube video ID).*

**Alternatively**, host a short MP4/GIF in the repo (e.g., `docs/demo.mp4`) and link it directly:

```markdown
![Candy Notes Demo](docs/demo.mp4)
```

---

## Quick Start

```bash
# Install dependencies (workspace aware)
npm install

# Development – runs server + client concurrently
npm run dev   # → http://localhost:5173

# Build client only
npm run build

# Run tests (both workspaces)
npm test

# Lint
npm run lint
```

### Environment

Copy `.env.example` → `.env` and fill in real values (see **Deployment** section).

---

## Deployment (Render)

- Add the following keys in `.env`:

```env
NODE_ENV=production
MONGODB_URI=mongodb://<host>:<port>/<db>
SESSION_SECRET=<auto-generated>
GOOGLE_CLIENT_ID=<id>
GOOGLE_CLIENT_SECRET=<secret>
PUBLIC_BASE_URL=http://localhost:5173
GOOGLE_REDIRECT_URI=
```

- Use `render.yaml` for the free‑tier Render setup and verify the live URL including SSE.

---

## Architecture (Phases)

| Phase | Title | Highlights |
|---|---|---|
| 1 | Foundation | Monorepo structure, Express server, env validation, DB connection, health route, error handler, Zod validator, React/Vite/Tailwind, ESLint/Prettier |
| 2 | Auth | Google OAuth2 flow, Mongo sessions, `requireAuth`, CSRF guard, rate limiting |
| 3 | Sync backend | `Note`/`ProcessedChange` models, Zod sync validators, `sync.service.js` (conflict detection, idempotency, seq, tombstones), `sse.service.js` (stream map, heartbeat, max streams) |
| 4 | Client data layer & sync engine | Dexie indexes, outbox coalescing, `syncEngine.js`, `sseClient.js`, `conflicts.js`, hooks (`useNotes`, `useSyncStatus`, `useOnline`) |
| 5 | UI | Candy‑shop design tokens, reusable components (`Button`, `Card`, `Badge`, `Modal`, `Toast`, `Spinner`), note list/editor/flavors/search/pin/delete‑with‑undo, sync status pill, empty jar SVG, login screen, guest mode, import |
| 6 | Conflicts & PWA | `ConflictDialog`, PWA manifest & offline toast, tests |
| 7 | Deploy early‑version check | Production static serving, `render.yaml`, SSE verification |

---

## Contributing

- See `.github/workflows/ci.yml` for the CI pipeline (run `npm test --workspace=server && npm test --workspace=client`).
- Follow the phase order; each phase builds on the previous one.
- PR review recommended after each phase.

---

*Generated from commit history and repository overview.*