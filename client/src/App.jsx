import { useEffect, useMemo, useState } from 'react';
import { Candy, LogOut, Moon, Plus, Sun } from 'lucide-react';
import { useAuth } from './hooks/useAuth.js';
import { useNotes } from './hooks/useNotes.js';
import { useSyncStatus } from './hooks/useSyncStatus.js';
import { useOnline } from './hooks/useOnline.js';
import { db } from './db/db.js';
import {
  createNote,
  deleteNote,
  importGuestNotes,
  restoreNote,
  updateNote,
} from './db/notesRepo.js';
import {
  getOwnerUserId,
  setCursor,
  setMode,
  setOwnerUserId,
} from './db/outboxRepo.js';
import { requestSync, syncOnce } from './sync/syncEngine.js';
import { startSseClient, stopSseClient } from './sync/sseClient.js';
import { resolveKeepBoth, resolveKeepMine, resolveKeepTheirs } from './sync/conflicts.js';
import Login from './pages/Login.jsx';
import { Button } from './components/ui/Button.jsx';
import { Spinner } from './components/ui/Spinner.jsx';
import { Toast } from './components/ui/Toast.jsx';
import { SearchBar } from './components/SearchBar.jsx';
import { NoteList } from './components/NoteList.jsx';
import { NoteEditor } from './components/NoteEditor.jsx';
import { SyncStatus } from './components/SyncStatus.jsx';
import { ConflictDialog } from './components/ConflictDialog.jsx';

// Wipes all local IndexedDB data so one signed-in user's notes never leak
// into another account (or guest mode) on the same browser.
async function clearAllLocalData() {
  await db.notes.clear();
  await db.conflicts.clear();
  await db.outbox.clear();
  // The sync cursor is per-user on the server, so it must never carry over
  // to a different account — otherwise the new user's early notes (with
  // lower seq values) would be missed by the pull loop.
  await setCursor(0);
}

export default function App() {
  const { user, loading, logout } = useAuth();
  const [guest, setGuest] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [flavorFilter, setFlavorFilter] = useState('all');
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState(null);
  const [slowBoot, setSlowBoot] = useState(false);
  const [showImportPrompt, setShowImportPrompt] = useState(false);

  const { notes, conflicts } = useNotes();
  const syncStatus = useSyncStatus();
  const online = useOnline();

  const activeConflict = conflicts[0] || null;
  const activeConflictLocalNote = useMemo(
    () => (activeConflict ? notes.find((n) => n.noteId === activeConflict.noteId) || null : null),
    [activeConflict, notes]
  );

  useEffect(() => {
    const onOfflineReady = () => {
      setToast({ message: 'App ready to work offline' });
    };
    window.addEventListener('pwa:offline-ready', onOfflineReady);
    return () => window.removeEventListener('pwa:offline-ready', onOfflineReady);
  }, []);



  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    if (!loading) {
      setSlowBoot(false);
      return;
    }
    const timer = setTimeout(() => setSlowBoot(true), 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  // Sync lifecycle + local-data wipe on user change.
  //
  // The local IndexedDB has no user scoping, so the previous signed-in
  // user's notes would otherwise leak into the next account (or guest
  // mode) on the same browser. The wipe below runs only when the stored
  // owner actually changes — not on ordinary reloads — so guest notes
  // survive a refresh while not signed in, and a signed-in user's notes
  // survive a refresh as the same user.
  useEffect(() => {
    if (!user) {
      stopSseClient();
      getOwnerUserId()
        .then(async (previousOwner) => {
          if (previousOwner) {
            await clearAllLocalData();
            await setOwnerUserId(null);
          }
          await setMode('guest');
          setSelectedId(null);
          setShowImportPrompt(false);
        })
        .catch(() => {});
      return;
    }

    const userId = user._id || user.id;
    const startSync = () => {
      syncOnce();
      startSseClient();
    };

    getOwnerUserId()
      .then(async (previousOwner) => {
        if (previousOwner && previousOwner !== userId) {
          await clearAllLocalData();
        }
        await setOwnerUserId(userId ?? null);
        await setMode('user');
        setSelectedId(null);
        setShowImportPrompt(false);
        startSync();
      })
      .catch(() => {
        // If reading the previous owner fails, still start the sync so
        // the user isn't blocked.
        setMode('user');
        setSelectedId(null);
        setShowImportPrompt(false);
        startSync();
      });

    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncOnce();
    };
    const interval = setInterval(() => syncOnce(), 60000);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopSseClient();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user]);



  useEffect(() => {
    if (user && online) {
      syncOnce();
    }
  }, [user, online]);

  // Offer guest note import if user signs in and has unsynced local notes


  useEffect(() => {
    if (user && notes.some((n) => n.version === 0 && n.syncState !== 'synced')) {
      setShowImportPrompt(true);
    }
  }, [user, notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (flavorFilter !== 'all' && n.color !== flavorFilter) return false;
      if (!q) return true;
      return (
        (n.title || '').toLowerCase().includes(q) ||
        (n.content || '').toLowerCase().includes(q)
      );
    });
  }, [notes, query, flavorFilter]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.noteId === selectedId) || null,
    [notes, selectedId]
  );

  async function handleCreate() {
    const created = await createNote({ title: '', content: '', color: 'none' });
    setSelectedId(created.noteId);
    if (user) requestSync();
  }

  async function handleChange(noteId, patch) {
    await updateNote(noteId, patch);
    if (user) requestSync();
  }

  async function handleDelete(noteId) {
    await deleteNote(noteId);
    if (selectedId === noteId) setSelectedId(null);
    if (user) requestSync();
    setToast({
      message: 'Note deleted',
      actionLabel: 'Undo',
      onAction: async () => {
        await restoreNote(noteId);
        setSelectedId(noteId);
        if (user) requestSync();
        setToast(null);
      },
    });
  }

  async function handleImportGuestNotes() {
    await importGuestNotes();
    setShowImportPrompt(false);
    syncOnce();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 gap-3">
        <Spinner className="w-7 h-7 text-[#FF5FA2]" />
        <p className="text-sm opacity-75">
          {slowBoot ? 'Waking up the server...' : 'Loading Candy Notes...'}
        </p>
      </main>
    );
  }

  if (!user && !guest) {
    return <Login onGuest={() => setGuest(true)} />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-[var(--surface)] border-b border-[var(--border-soft)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Candy className="w-6 h-6 text-[#FF5FA2]" aria-hidden="true" />
          <span className="font-display text-xl font-bold text-[#FF5FA2]">Candy Notes</span>
        </div>

        <div className="flex items-center gap-2.5">
          <SyncStatus status={syncStatus} isGuest={!user} />

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>

          {user ? (
            <Button variant="secondary" size="sm" onClick={logout} aria-label="Sign out">
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={() => setGuest(false)}>
              Sign in
            </Button>
          )}
        </div>
      </header>

      {!user && (
        <div className="bg-[#FFD84D] text-[#3B2A2F] px-4 py-2 text-xs font-semibold text-center">
          Guest notes live only on this device. Sign in to sync across devices.
        </div>
      )}

      {showImportPrompt && (
        <div className="bg-[#3DDBA9] text-[#3B2A2F] px-4 py-2 text-xs font-semibold flex items-center justify-center gap-3">
          <span>You have local guest notes on this device.</span>
          <Button size="sm" variant="secondary" onClick={handleImportGuestNotes}>
            Import my guest notes
          </Button>
          <button
            type="button"
            onClick={() => setShowImportPrompt(false)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 max-w-6xl w-full mx-auto p-4 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-4">
        <aside className={`flex flex-col gap-3 ${selectedNote ? 'hidden md:flex' : 'flex'}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Your Jar</h2>
            <Button size="sm" onClick={handleCreate}>
              <Plus className="w-4 h-4" />
              <span>New</span>
            </Button>
          </div>

          <SearchBar
            query={query}
            onQueryChange={setQuery}
            flavorFilter={flavorFilter}
            onFlavorChange={setFlavorFilter}
          />

          <div className="flex-1 overflow-y-auto">
            <NoteList
              notes={filteredNotes}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onCreate={handleCreate}
            />
          </div>
        </aside>

        <section className={`min-h-[420px] ${selectedNote ? 'block' : 'hidden md:block'}`}>
          <NoteEditor
            note={selectedNote}
            onChange={handleChange}
            onDelete={handleDelete}
            onBack={() => setSelectedId(null)}
          />
        </section>
      </div>

      {!selectedNote && (
        <button
          type="button"
          onClick={handleCreate}
          aria-label="Create new note"
          className="md:hidden fixed bottom-6 right-6 w-14 h-14 rounded-full bg-[#FF5FA2] text-white shadow-lg flex items-center justify-center cursor-pointer active:scale-95 transition"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      <Toast
        message={toast?.message}
        actionLabel={toast?.actionLabel}
        onAction={toast?.onAction}
        onDismiss={() => setToast(null)}
      />

      <ConflictDialog
        open={Boolean(activeConflict)}
        localNote={activeConflictLocalNote}
        serverNote={activeConflict?.serverNote}
        onKeepMine={() => resolveKeepMine(activeConflict.noteId)}
        onKeepTheirs={() => resolveKeepTheirs(activeConflict.noteId)}
        onKeepBoth={() => resolveKeepBoth(activeConflict.noteId)}
      />
    </div>
  );
}
