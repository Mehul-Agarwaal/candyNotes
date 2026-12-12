import Dexie from 'dexie';

export const db = new Dexie('candy-notes-db');

db.version(1).stores({
  notes: 'noteId, pinned, deleted, syncState, updatedLocallyAt',
  outbox: 'changeId, noteId, createdAt',
  conflicts: 'noteId, createdAt',
  meta: 'key',
});
