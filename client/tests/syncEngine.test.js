import { beforeEach, describe, expect, test, vi } from 'vitest';
import { db } from '../src/db/db.js';
import { createNote, updateNote } from '../src/db/notesRepo.js';
import { setCursor, setMode } from '../src/db/outboxRepo.js';
import { syncOnce } from '../src/sync/syncEngine.js';
import { resolveKeepBoth, resolveKeepMine, resolveKeepTheirs } from '../src/sync/conflicts.js';
import * as api from '../src/lib/api.js';

beforeEach(async () => {
  await db.notes.clear();
  await db.outbox.clear();
  await db.conflicts.clear();
  await db.meta.clear();
  await setMode('user');
  await setCursor(0);
  vi.restoreAllMocks();
});

describe('Client sync engine & outbox', () => {
  test('outbox coalescing keeps the original baseVersion', async () => {
    await db.notes.put({
      noteId: 'n1',
      title: 'Initial',
      content: 'v2',
      color: 'none',
      pinned: false,
      version: 2,
      deleted: false,
      updatedLocallyAt: 100,
      syncState: 'synced',
    });

    await updateNote('n1', { title: 'Edit 1' });
    await updateNote('n1', { title: 'Edit 2', content: 'Updated' });

    const outbox = await db.outbox.toArray();
    expect(outbox).toHaveLength(1);
    expect(outbox[0].baseVersion).toBe(2);
    expect(outbox[0].fields.title).toBe('Edit 2');
  });

  test('syncOnce marks notes synced on applied and conflict on conflict', async () => {
    const noteA = await createNote({ title: 'Note A', content: 'A' });
    const noteB = await createNote({ title: 'Note B', content: 'B' });

    const outbox = await db.outbox.toArray();
    const changeA = outbox.find((e) => e.noteId === noteA.noteId);
    const changeB = outbox.find((e) => e.noteId === noteB.noteId);

    vi.spyOn(api, 'apiFetch').mockImplementation(async (url) => {
      if (url === '/api/sync/push') {
        return {
          results: [
            {
              changeId: changeA.changeId,
              status: 'applied',
              note: { ...noteA, version: 1, seq: 1 },
            },
            {
              changeId: changeB.changeId,
              status: 'conflict',
              serverNote: { ...noteB, title: 'Server B', version: 2, seq: 2 },
            },
          ],
          cursor: 2,
        };
      }
      return { notes: [], cursor: 2, hasMore: false };
    });

    await syncOnce();

    const localA = await db.notes.get(noteA.noteId);
    const localB = await db.notes.get(noteB.noteId);
    expect(localA.syncState).toBe('synced');
    expect(localA.version).toBe(1);
    expect(localB.syncState).toBe('conflict');

    const remainingOutbox = await db.outbox.toArray();
    expect(remainingOutbox).toHaveLength(1);
    expect(remainingOutbox[0].noteId).toBe(noteB.noteId);
  });

  test('pulled note does not overwrite a pending local note', async () => {
    const local = await createNote({ title: 'Local Pending', content: 'Mine' });

    vi.spyOn(api, 'apiFetch').mockImplementation(async (url) => {
      if (url === '/api/sync/push') {
        return { results: [], cursor: 0 };
      }
      return {
        notes: [
          {
            noteId: local.noteId,
            title: 'Remote',
            content: 'Theirs',
            color: 'none',
            pinned: false,
            version: 3,
            deleted: false,
            seq: 5,
          },
        ],
        cursor: 5,
        hasMore: false,
      };
    });

    // Clear outbox so push is a no-op, while note remains syncState: 'pending'
    await db.outbox.clear();
    await syncOnce();

    const after = await db.notes.get(local.noteId);
    expect(after.title).toBe('Local Pending');
    expect(after.syncState).toBe('pending');
  });

  test('conflict resolutions (Keep mine, Keep theirs, Keep both) produce expected state', async () => {
    vi.spyOn(api, 'apiFetch').mockResolvedValue({ results: [], cursor: 0 });

    // 1. Keep mine
    const n1 = await createNote({ title: 'Mine 1', content: 'C1' });
    await db.notes.update(n1.noteId, { syncState: 'conflict' });
    await db.conflicts.put({
      noteId: n1.noteId,
      serverNote: { ...n1, title: 'Theirs 1', version: 4 },
      createdAt: Date.now(),
    });
    await resolveKeepMine(n1.noteId);
    const out1 = await db.outbox.where('noteId').equals(n1.noteId).first();
    expect(out1.baseVersion).toBe(4);
    expect(await db.conflicts.get(n1.noteId)).toBeUndefined();

    // 2. Keep theirs
    const n2 = await createNote({ title: 'Mine 2', content: 'C2' });
    await db.notes.update(n2.noteId, { syncState: 'conflict' });
    await db.conflicts.put({
      noteId: n2.noteId,
      serverNote: { ...n2, title: 'Theirs 2', version: 5, deleted: false },
      createdAt: Date.now(),
    });
    await resolveKeepTheirs(n2.noteId);
    const local2 = await db.notes.get(n2.noteId);
    expect(local2.title).toBe('Theirs 2');
    expect(local2.syncState).toBe('synced');
    expect(await db.outbox.where('noteId').equals(n2.noteId).first()).toBeUndefined();

    // 3. Keep both
    const n3 = await createNote({ title: 'Mine 3', content: 'C3' });
    await db.notes.update(n3.noteId, { syncState: 'conflict' });
    await db.conflicts.put({
      noteId: n3.noteId,
      serverNote: { ...n3, title: 'Theirs 3', version: 6, deleted: false },
      createdAt: Date.now(),
    });
    await resolveKeepBoth(n3.noteId);
    const allNotes = await db.notes.toArray();
    const copy = allNotes.find((n) => n.title === 'Mine 3 (conflict copy)');
    expect(copy).toBeDefined();
    expect(copy.syncState).toBe('pending');
    const orig3 = await db.notes.get(n3.noteId);
    expect(orig3.title).toBe('Theirs 3');
  });
});
