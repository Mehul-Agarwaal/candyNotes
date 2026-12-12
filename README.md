# Candy Notes

> Your sweet little notebook

Candy Notes is a personal note‑taking app that feels like opening a candy jar — colorful, playful, and always within reach. It’s built as a **monorepo** (`candy-notes`) with two workspaces:

- **`server`** — an Express API backed by MongoDB, with Google sign‑in, SSE real‑time updates, and production‑ready static serving.
- **`client`** — a React + Vite frontend styled with Tailwind CSS, working offline through IndexedDB and syncing across tabs.

Version **0.1.0** (private).

---

## Features and functionality

- **Notes you can play with** — create, edit, pin, search, and delete notes, with undo so nothing is lost by mistake.
- **Candy‑shop look** — flavor‑themed colors, reusable cards and buttons, and an empty‑jar illustration when there are no notes yet.
- **Guest mode** — start writing notes right away, no account required. Import your guest notes when you sign in later.
- **Real‑time sync** — open the app in two tabs and watch changes appear instantly across both, powered by server‑sent events.
- **Works offline** — write and edit without an internet connection; changes save locally and sync back when you’re online again.
- **Smart conflict handling** — if the same note is edited in two places, you choose whose version to keep (yours, theirs, or both).
- **Installable app** — Progressive Web App support means you can add Candy Notes to your home screen and use it like a native app.
- **Google sign‑in** — sign in with your Google account to keep your notes private and synced across devices.
- **Health check** — a simple `/api/health` endpoint confirms the server is running.

---

## Technologies used

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Lucide icons |
| Offline data | Dexie (IndexedDB) |
| Backend | Express, MongoDB (Mongoose) |
| Real time | Server‑sent events (SSE) |
| Sign‑in | Google OAuth, Express sessions |
| Validation | Zod |
| Testing | Vitest, Jest, Testing Library |
| Deployment | Render (free tier), `render.yaml` |
| Dev tooling | ESLint, Prettier, Concurrently |

---

## Application architecture

```mermaid
flowchart TB
    subgraph Client["Candy Notes app (browser)"]
        UI["Flavor-themed UI\nNote list · editor · search · undo"]
        Hooks["React hooks\nuseNotes · useSyncStatus · useOnline"]
        Sync["Sync engine\nbatches changes, resolves conflicts"]
        Dexie["IndexedDB\nsaves notes locally, offline-first"]
        PWA["PWA\ninstallable, offline shell"]
    end

    subgraph Server["Candy Notes server (Express + MongoDB)"]
        Auth["Google sign‑in\nsessions, CSRF protection"]
        SSE["SSE streams\npushes updates to tabs"]
        SyncSvc["Sync service\nconflict detection, version tracking"]
        Models["Database\nnotes, users, processed changes"]
        Static["Production serving\nclient dist + SPA fallback"]
    end

    You["👤 You"] -->|open app| UI
    UI --> Hooks
    Hooks --> Dexie
    Hooks --> Sync
    Sync -->|send changes| SyncSvc
    Sync <-->|live updates| SSE
    SyncSvc --> Models
    Auth --> Models
    Static --> You
    PWA -.->|works without internet| You

    classDef client fill:#f9f4ff,stroke:#7e57c2;
    classDef server fill:#e3f2fd,stroke:#1565c0;
    class Client,UI,Hooks,Sync,Dexie,PWA client;
    class Server,Auth,SSE,SyncSvc,Models,Static server;
```

**How data flows**

1. You write a note → it’s saved locally in IndexedDB right away.
2. The sync engine bundles the change and sends it to the server.
3. The server checks for conflicts, saves the note, and pushes the update to your other open tabs via SSE.
4. If you’re offline, changes wait in IndexedDB and sync automatically when you reconnect.

---

## Setup and installation

1. Clone the repository:

```bash
git clone https://github.com/Mehul-Agarwaal/candyNotes.git
cd candyNotes
```

2. Install dependencies for both workspaces:

```bash
npm install
```

3. Prepare environment variables:

```bash
cp .env.example .env
```

Then open `.env` and fill in:

| Variable | What it is |
|---|---|
| `NODE_ENV` | Set to `production` when deploying, `development` locally |
| `MONGODB_URI` | Your MongoDB connection string |
| `SESSION_SECRET` | A random secret for signing sessions |
| `GOOGLE_CLIENT_ID` | From Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | From Google Cloud Console |
| `PUBLIC_BASE_URL` | Your app’s public URL (e.g., `http://localhost:5173`) |
| `GOOGLE_REDIRECT_URI` | OAuth redirect URL from Google Cloud Console |

---

## Instructions to run the application

### Local development

Run the server and client together:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend health check: http://localhost:3000/api/health

### Build for production

```bash
npm run build
```

### Run tests

```bash
npm test
```

### Lint

```bash
npm run lint
```

---

## Screenshots or short demonstration

### Screenshots

<!-- Replace the placeholder images below with real screenshots of the app -->

| Screen | Screenshot |
|---|---|
| Home / empty jar | ![Empty jar](client/public/icon.svg) |
| Note editor | ![Note editor](./docs/screenshots/editor.png) |
| Login screen | ![Login](./docs/screenshots/login.png) |

_Coming soon: add your screenshots under `docs/screenshots/` and update the links above._

### Demo video

<!-- Replace with your actual demo video link -->

[![Watch the Candy Notes demo](https://img.youtube.com/vi/REPLACE_WITH_VIDEO_ID/0.jpg)](https://www.youtube.com/watch?v=REPLACE_WITH_VIDEO_ID)

_Coming soon: replace `REPLACE_WITH_VIDEO_ID` with your YouTube video ID, or embed an MP4/GIF from the repo._

---

## AI development experience — how I used Code0

Code0 helped me shape Candy Notes from the ground up, acting as a coding partner across the whole project. Instead of doing everything by hand, I used it to:

1. **Set up the project skeleton** — got the monorepo structure, server foundation, and React/Vite client running together so we had a working starting point.
2. **Add sign‑in with Google** — connected Google OAuth and session handling so users can log in and keep their notes private.
3. **Make notes sync across tabs** — built the background engine that pushes changes between open windows and handles what happens when two edits collide.
4. **Give it a playful look** — designed the candy‑shop color scheme, reusable components, and the empty‑jar illustration that give the app its character.
5. **Make it work offline and ship it** — added Progressive Web App support and prepared everything for launch on Render.

Each of these steps matches a phase in the commit history — from laying the foundation to the final production deployment — and Code0 was there to write code, catch details, and keep things moving.

### Debugging story — when notes leaked between accounts

After the app was working, I hit a serious problem while testing with two different Gmail accounts on the same browser: **after signing in with a second account, I could still see the first account’s notes.** That was a privacy bug — one person’s notes showing up in someone else’s jar.

I brought the issue to Code0 and we traced it together:

1. **Reproduced it in a test first** — we wrote a test that seeds the browser’s local database with one user’s notes, then signs in as a different user, and asserts that none of the old notes remain. That test failed before the fix, which confirmed the bug.
2. **Traced the cause** — the server was correctly separating every account’s notes, but the app kept all notes in one shared local store (IndexedDB) and never cleaned it when the signed‑in user changed. So the second account inherited the first account’s cached notes.
3. **Fixed it at the source** — Code0 helped add a small safeguard: the app now remembers which account owns the local data, and when the owner changes (sign‑out, or signing in with a different Google account) it wipes the local notes, outbox, and sync cursor before syncing the new account’s data. Reloading as the *same* user or staying in guest mode keeps your notes untouched.
4. **Kept it from coming back** — four regression tests now cover: switching accounts wipes the old notes, reloading as the same user keeps them, guest notes survive a refresh, and signing out clears local data.

This is a good example of how I used Code0 beyond writing features: spinning up small failing tests to prove a bug, tracing where the wrong state first appears, fixing the cause rather than the symptom, and landing tests so the bug can’t quietly return.

**Scope note:** the fix works in a single browser profile. Opening the app in two *different* browsers or devices still shows each account’s own notes as before — the leak only happened when two accounts shared one browser’s local storage.

---

## Deployment

Candy Notes is ready to deploy on Render using `render.yaml` (free tier). Set the environment variables listed in **Setup and installation** in your Render dashboard, connect this repository, and deploy.

---

*Built with Code0 — your AI coding partner.*