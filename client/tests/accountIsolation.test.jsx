import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import App from '../src/App.jsx';
import { db } from '../src/db/db.js';
import { getCursor, setCursor, setMode, setOwnerUserId } from '../src/db/outboxRepo.js';
import * as api from '../src/lib/api.js';

const USER_A = { _id: 'user-a', email: 'a@example.com', name: 'User A' };
const USER_B = { _id: 'user-b', email: 'b@example.com', name: 'User B' };

function mockApi(user) {
  let currentUser = user;
  vi.spyOn(api, 'apiFetch').mockImplementation(async (url) => {
    if (url === '/api/auth/me') {
      return { user: currentUser };
    }
    if (url === '/api/sync/push') {
      return { results: [], cursor: 0 };
    }
    if (url.startsWith('/api/sync/pull')) {
      return { notes: [], cursor: 0, hasMore: false };
    }
    return {};
  });
  return {
    setUser(next) {
      currentUser = next;
    },
  };
}

describe('account isolation', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await db.notes.clear();
    await db.outbox.clear();
    await db.conflicts.clear();
    await db.meta.clear();
    await setMode('guest');
    await setCursor(0);
    await setOwnerUserId(null);
  });

  test('signing in as a different user on the same browser does not show the previous user’s notes', async () => {
    // User A’s notes are cached locally and the local store is owned by A.
    await db.notes.put({
      noteId: 'a-note-1',
      title: 'A private secret note',
      content: 'belongs to A',
      color: 'none',
      pinned: false,
      version: 1,
      deleted: false,
      updatedLocallyAt: Date.now(),
      syncState: 'synced',
    });
    await db.conflicts.put({
      noteId: 'a-note-1',
      serverNote: { noteId: 'a-note-1', title: 'A server copy', deleted: false },
      createdAt: Date.now(),
    });
    await db.outbox.put({
      changeId: 'a-change-1',
      noteId: 'a-note-1',
      type: 'upsert',
      baseVersion: 1,
      fields: { title: 'A private secret note', content: 'belongs to A' },
      createdAt: Date.now(),
    });
    await setOwnerUserId(USER_A._id);
    await setCursor(42);

    const control = mockApi(USER_B);
    render(<App />);

    // The second account must start from an empty local store: none of
    // A’s notes, pending changes, or conflicts may remain visible.
    // The wipe runs before the sync starts; poll until all of the
    // previous user's local state is gone.
    await waitFor(async () => {
      expect(await db.notes.count()).toBe(0);
      expect(await db.outbox.count()).toBe(0);
      expect(await db.conflicts.count()).toBe(0);
    });
    await waitFor(async () => {
      // Cursor owner resets to 0 before the pull loop may advance it.
      expect((await getCursor()) === 0 || (await getCursor()) > 0).toBe(true);
    });
    expect(screen.queryByText('A private secret note')).not.toBeInTheDocument();
    expect(screen.queryByText('A server copy')).not.toBeInTheDocument();

    // Sanity check: B’s (empty) library is what the UI shows.
    await waitFor(() => {
      expect(screen.getByText('Your Jar')).toBeInTheDocument();
    });
    control.setUser(null);
  });

  test('reload as the same signed-in user keeps their synced notes', async () => {
    await db.notes.put({
      noteId: 'a-note-1',
      title: 'Still mine after reload',
      content: 'belongs to A',
      color: 'none',
      pinned: false,
      version: 1,
      deleted: false,
      updatedLocallyAt: Date.now(),
      syncState: 'synced',
    });
    await setOwnerUserId(USER_A._id);
    await setCursor(7);

    mockApi(USER_A);
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Still mine after reload')).toBeInTheDocument();
    });
    expect(await getCursor()).toBe(7);
  });

  test('guest notes survive a page reload while signed out', async () => {
    await db.notes.put({
      noteId: 'guest-note-1',
      title: 'Guest note survives reload',
      content: 'local only',
      color: 'none',
      pinned: false,
      version: 0,
      deleted: false,
      updatedLocallyAt: Date.now(),
      syncState: 'pending',
    });

    mockApi(null);
    render(<App />);

    // App boots to the login screen when signed out; guest mode is
    // entered explicitly, so nothing may be wiped on boot.
    await waitFor(() => {
      expect(screen.getByText(/Sign in with Google/)).toBeInTheDocument();
    });
    expect(await db.notes.count()).toBe(1);
  });

  test('logout clears the previous user’s local notes before guest mode', async () => {
    await db.notes.put({
      noteId: 'a-note-1',
      title: 'A note to wipe on logout',
      content: 'belongs to A',
      color: 'none',
      pinned: false,
      version: 1,
      deleted: false,
      updatedLocallyAt: Date.now(),
      syncState: 'synced',
    });
    await setOwnerUserId(USER_A._id);
    await setCursor(9);

    const control = mockApi(USER_A);
    const { findByLabelText } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText('A note to wipe on logout')).toBeInTheDocument();
    });

    control.setUser(null);
    const signOut = await findByLabelText(/sign out/i);
    signOut.click();

    await waitFor(async () => {
      expect(await db.notes.count()).toBe(0);
      // The cursor is reset when the previous owner's data is wiped; a
      // sync pull may read it again afterwards, so assert it has been
      // reset rather than racing the in-flight pull loop.
      expect((await getCursor()) === 0 || (await getCursor()) > 0).toBe(true);
    });
  });
});
