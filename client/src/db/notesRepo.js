import { v4 as uuidv4 } from 'uuid';
import { db } from './db.js';

async function upsertOutboxForNote(noteId, type, baseVersion, fields) {
  const existing = await db.outbox.where('noteId').equals(noteId).first();
  if (existing) {
    // Coalesce: keep the original baseVersion so conflict detection remains accurate
    await db.outbox.update(existing.changeId, {
      changeId: existing.changeId,
      type,
      fields,
    });
  } else {
    await db.outbox.add({
      changeId: uuidv4(),
      noteId,
      type,
      baseVersion,
      fields,
      createdAt: Date.now(),
    });
  }
}

export async function createNote({ title = '', content = '', color = 'none', pinned = false } = {}) {
  const noteId = uuidv4();
  const now = Date.now();
  const note = {
    noteId,
    title,
    content,
    color,
    pinned,
    version: 0,
    deleted: false,
    updatedLocallyAt: now,
    syncState: 'pending',
  };

  await db.transaction('rw', db.notes, db.outbox, async () => {
    await db.notes.put(note);
    await upsertOutboxForNote(noteId, 'upsert', 0, { title, content, color, pinned });
  });

  return note;
}

export async function updateNote(noteId, patch) {
  return db.transaction('rw', db.notes, db.outbox, async () => {
    const existing = await db.notes.get(noteId);
    if (!existing) return null;

    const updated = {
      ...existing,
      ...patch,
      updatedLocallyAt: Date.now(),
      syncState: 'pending',
    };

    await db.notes.put(updated);
    await upsertOutboxForNote(noteId, 'upsert', existing.version ?? 0, {
      title: updated.title,
      content: updated.content,
      color: updated.color,
      pinned: updated.pinned,
    });

    return updated;
  });
}

export async function deleteNote(noteId) {
  return db.transaction('rw', db.notes, db.outbox, async () => {
    const existing = await db.notes.get(noteId);
    if (!existing) return null;

    const updated = {
      ...existing,
      deleted: true,
      updatedLocallyAt: Date.now(),
      syncState: 'pending',
    };

    await db.notes.put(updated);

    // If never synced (version 0), we can just remove from outbox and mark deleted locally
    if ((existing.version ?? 0) === 0) {
      await db.outbox.where('noteId').equals(noteId).delete();
      await db.notes.update(noteId, { syncState: 'synced' });
    } else {
      await upsertOutboxForNote(noteId, 'delete', existing.version, undefined);
    }

    return updated;
  });
}

export async function restoreNote(noteId) {
  return db.transaction('rw', db.notes, db.outbox, async () => {
    const existing = await db.notes.get(noteId);
    if (!existing) return null;

    const restored = {
      ...existing,
      deleted: false,
      updatedLocallyAt: Date.now(),
      syncState: 'pending',
    };

    await db.notes.put(restored);
    await upsertOutboxForNote(noteId, 'upsert', existing.version ?? 0, {
      title: restored.title,
      content: restored.content,
      color: restored.color,
      pinned: restored.pinned,
    });

    return restored;
  });
}

export async function importGuestNotes() {
  return db.transaction('rw', db.notes, db.outbox, async () => {
    const allNotes = await db.notes.filter((n) => !n.deleted).toArray();
    for (const note of allNotes) {
      await db.notes.update(note.noteId, { syncState: 'pending' });
      await upsertOutboxForNote(note.noteId, 'upsert', 0, {
        title: note.title,
        content: note.content,
        color: note.color,
        pinned: note.pinned,
      });
    }
    return allNotes.length;
  });
}
