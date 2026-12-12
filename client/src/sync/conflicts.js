import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/db.js';
import { syncOnce } from './syncEngine.js';

export async function resolveKeepMine(noteId) {
  await db.transaction('rw', db.notes, db.outbox, db.conflicts, async () => {
    const conflict = await db.conflicts.get(noteId);
    const outboxEntry = await db.outbox.where('noteId').equals(noteId).first();
    if (!conflict || !outboxEntry) return;

    const serverVersion = conflict.serverNote?.version ?? 0;
    await db.outbox.update(outboxEntry.changeId, {
      changeId: uuidv4(),
      baseVersion: serverVersion,
    });
    await db.notes.update(noteId, {
      version: serverVersion,
      syncState: 'pending',
    });
    await db.conflicts.delete(noteId);
  });

  return syncOnce();
}

export async function resolveKeepTheirs(noteId) {
  await db.transaction('rw', db.notes, db.outbox, db.conflicts, async () => {
    const conflict = await db.conflicts.get(noteId);
    if (!conflict) return;

    const serverNote = conflict.serverNote;
    if (serverNote) {
      await db.notes.put({
        noteId: serverNote.noteId,
        title: serverNote.title,
        content: serverNote.content,
        color: serverNote.color,
        pinned: serverNote.pinned,
        version: serverNote.version,
        deleted: serverNote.deleted,
        updatedLocallyAt: Date.now(),
        syncState: 'synced',
      });
    }

    await db.outbox.where('noteId').equals(noteId).delete();
    await db.conflicts.delete(noteId);
  });
}

export async function resolveKeepBoth(noteId) {
  await db.transaction('rw', db.notes, db.outbox, db.conflicts, async () => {
    const conflict = await db.conflicts.get(noteId);
    const localNote = await db.notes.get(noteId);
    if (!conflict || !localNote) return;

    const serverNote = conflict.serverNote;
    if (serverNote) {
      await db.notes.put({
        noteId: serverNote.noteId,
        title: serverNote.title,
        content: serverNote.content,
        color: serverNote.color,
        pinned: serverNote.pinned,
        version: serverNote.version,
        deleted: serverNote.deleted,
        updatedLocallyAt: Date.now(),
        syncState: 'synced',
      });
    }

    await db.outbox.where('noteId').equals(noteId).delete();
    await db.conflicts.delete(noteId);

    // Create a new note with local fields
    const copyId = uuidv4();
    const copyTitle = localNote.title ? `${localNote.title} (conflict copy)` : '(conflict copy)';
    const copyNote = {
      noteId: copyId,
      title: copyTitle.slice(0, 200),
      content: localNote.content,
      color: localNote.color,
      pinned: localNote.pinned,
      version: 0,
      deleted: false,
      updatedLocallyAt: Date.now(),
      syncState: 'pending',
    };

    await db.notes.put(copyNote);
    await db.outbox.add({
      changeId: uuidv4(),
      noteId: copyId,
      type: 'upsert',
      baseVersion: 0,
      fields: {
        title: copyNote.title,
        content: copyNote.content,
        color: copyNote.color,
        pinned: copyNote.pinned,
      },
      createdAt: Date.now(),
    });
  });

  return syncOnce();
}
