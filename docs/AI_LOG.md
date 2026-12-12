# AI Development Log

## Phase 1: Foundation
- **Task:** Set up monorepo structure, Express server foundation (env validation, DB connection, health route, error handler, Zod validation middleware), React + Vite + Tailwind client, ESLint/Prettier, and CI skeleton.
- **What the AI generated:** Root `package.json` with npm workspaces, `.gitignore`, `.env.example`, `eslint.config.js`, `.prettierrc`, `.github/workflows/ci.yml`, `server/src/` (`env.js`, `db.js`, `AppError.js`, `validate.js`, `errorHandler.js`, `health.routes.js`, `app.js`, `server.js`), and `client/src/` (`App.jsx`, `main.jsx`, `styles/index.css`, `vite.config.js`).
- **What I need to verify:** Run `npm run dev`, visit `http://localhost:5173`, and confirm `/api/health` returns `{ ok: true, uptime }`.
- **Bugs found:** None yet.

## Phase 2: Auth
- **Task:** Implement Google OAuth authorization code flow, Mongo-backed sessions, `requireAuth`, `csrfGuard`, auth rate limiting, backend auth tests, and minimal client login/auth state.
- **What the AI generated:** `User.js`, `auth.service.js`, `auth.controller.js`, `auth.routes.js`, `requireAuth.js`, `csrfGuard.js`, `rateLimit.js`, `server/tests/auth.test.js`, `client/src/lib/api.js`, `client/src/hooks/useAuth.js`, `client/src/pages/Login.jsx`, and updated `app.js` and `App.jsx`.
- **What I need to verify:** Configure Google OAuth credentials in `.env` and test signing in and out locally; run `npm test --workspace=server`.
- **Bugs found:** None yet.

## Phase 3: Sync backend
- **Task:** Implement `Note` and `ProcessedChange` models, Zod sync validators, `sync.service.js` (version-based conflict detection, idempotency, monotonic `seq`, tombstones), `sse.service.js` (per-user stream map, 20s heartbeat, max 5 streams), sync controller/routes, and full backend test suite.
- **What the AI generated:** `Note.js`, `ProcessedChange.js`, `sync.schemas.js`, `sse.service.js`, `sync.service.js`, `sync.controller.js`, `sync.routes.js`, `testHelpers.js`, `sync.push.test.js`, `sync.pull.test.js`, `sync.conflict.test.js`, `sync.idempotency.test.js`, and wired routes + shutdown into `app.js` and `server.js`.
- **What I need to verify:** Run `npm test --workspace=server` and optionally exercise `/api/sync/push`, `/api/sync/pull`, and `/api/sync/events` with curl.
- **Bugs found:** None yet.

## Phase 4: Client data layer and sync engine
- **Task:** Implement Dexie IndexedDB schema, repositories with outbox coalescing, `syncEngine.js`, `sseClient.js`, `conflicts.js`, React hooks (`useNotes`, `useSyncStatus`, `useOnline`), and Vitest unit tests.
- **What the AI generated:** `db.js`, `outboxRepo.js`, `notesRepo.js`, `syncEngine.js`, `sseClient.js`, `conflicts.js`, `useNotes.js`, `useSyncStatus.js`, `useOnline.js`, `vitest.config.js`, `tests/setup.js`, and `tests/syncEngine.test.js`.
- **What I need to verify:** Run `npm test --workspace=client` and verify two browser tabs sync a note once UI is wired in Phase 5.
- **Bugs found:** None yet.

## Phase 5: UI
- **Task:** Implement candy-shop design tokens, reusable UI components (`Button`, `Card`, `Badge`, `Modal`, `Toast`, `Spinner`), note list/editor/flavors/search/pin/delete-with-undo, sync status pill, empty jar SVG, login screen, guest mode, and guest note import.
- **What the AI generated:** `index.html`, `styles/index.css`, `lib/flavors.js`, `components/ui/*`, `FlavorPicker.jsx`, `SearchBar.jsx`, `NoteCard.jsx`, `NoteList.jsx`, `NoteEditor.jsx`, `SyncStatus.jsx`, `EmptyJar.jsx`, `Login.jsx`, `App.jsx`, and `tests/syncStatus.test.jsx`.
- **What I need to verify:** Run `npm run dev`, test creating/editing/pinning/searching/deleting notes (and Undo), guest mode, and multi-tab sync.
- **Bugs found:** None yet.

## Phase 6: Conflicts and PWA
- **Task:** Implement `ConflictDialog` (Keep mine / Keep theirs / Keep both + tombstone Restore/Accept deletion), configure `vite-plugin-pwa` with manifest and offline-ready toast, and add `ConflictDialog` tests.
- **What the AI generated:** `ConflictDialog.jsx`, `client/public/icon.svg`, updated `vite.config.js`, `main.jsx`, `App.jsx`, and `tests/conflictDialog.test.jsx`.
- **What I need to verify:** Run the demo script (two windows live sync, offline edit + conflict resolution, delete + Undo, offline reload, guest mode).
- **Bugs found:** None yet.

## Phase 7: Deploy early-version check
- **Task:** Configure Express to serve `client/dist` in production with SPA fallback, add `render.yaml` for Render free-tier deployment, and verify production build serving locally.
- **What the AI generated:** Updated `server/src/app.js` for production static serving and created `render.yaml`.
- **What I need to verify:** Push to GitHub, connect to Render (using `render.yaml` or manual settings), set env vars (`MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `PUBLIC_BASE_URL`, `GOOGLE_REDIRECT_URI`), and verify the live URL including SSE.
- **Bugs found:** None yet.
