import { db } from '../db/db.js';
import {
  deleteOutboxEntry,
  getCursor,
  getDeviceId,
  getMode,
  getOutboxCount,
  getOutboxEntries,
  setCursor,
} from '../db/outboxRepo.js';
import { apiFetch } from '../lib/api.js';

const BATCH_SIZE = 100;
const DEBOUNCE_MS = 800;
const MAX_BACKOFF_MS = 60000;

let syncInFlight = false;
let debounceTimer = null;
let retryTimer = null;
let backoffMs = 1000;

const listeners = new Set();
let currentStatus = {
  state: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced',
  pendingCount: 0,
  lastError: null,
};

function emitStatus(patch) {
  currentStatus = { ...currentStatus, ...patch };
  for (const fn of listeners) {
    fn(currentStatus);
  }
}

export function subscribeSyncStatus(fn) {
  listeners.add(fn);
  fn(currentStatus);
  return () => listeners.delete(fn);
}

export function getSyncStatus() {
  return currentStatus;
}

export async function refreshPendingCount() {
  const pendingCount = await getOutboxCount();
  emitStatus({ pendingCount });
  return pendingCount;
}

export async function syncOnce() {
  if (syncInFlight) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const pendingCount = await getOutboxCount();
    emitStatus({ state: 'offline', pendingCount });
    return;
  }

  const mode = await getMode();
  if (mode !== 'user') {
    return;
  }

  syncInFlight = true;
  emitStatus({ state: 'syncing', lastError: null });

  try {
    const deviceId = await getDeviceId();

    // 1. Push outbox entries in batches
    const entries = await getOutboxEntries();
    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      const batch = entries.slice(i, i + BATCH_SIZE);
      const payload = {
        deviceId,
        changes: batch.map((e) => ({
          changeId: e.changeId,
          noteId: e.noteId,
          type: e.type,
          baseVersion: e.baseVersion,
          ...(e.type === 'upsert' ? { fields: e.fields } : {}),
        })),
      };

      const res = await apiFetch('/api/sync/push', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      await db.transaction('rw', db.notes, db.outbox, db.conflicts, async () => {
        for (const item of res.results) {
          if (item.status === 'applied' || item.status === 'duplicate') {
            if (item.note) {
              await db.notes.put({
                noteId: item.note.noteId,
                title: item.note.title,
                content: item.note.content,
                color: item.note.color,
                pinned: item.note.pinned,
                version: item.note.version,
                deleted: item.note.deleted,
                updatedLocallyAt: Date.now(),
                syncState: 'synced',
              });
            }
            await deleteOutboxEntry(item.changeId);
            const matchingEntry = batch.find((b) => b.changeId === item.changeId);
            if (matchingEntry) {
              await db.conflicts.delete(matchingEntry.noteId);
            }
          } else if (item.status === 'conflict') {
            const matchingEntry = batch.find((b) => b.changeId === item.changeId);
            if (matchingEntry) {
              await db.notes.update(matchingEntry.noteId, { syncState: 'conflict' });
              await db.conflicts.put({
                noteId: matchingEntry.noteId,
                serverNote: item.serverNote,
                createdAt: Date.now(),
              });
            }
          }
        }
      });
    }

    // 2. Pull from cursor until hasMore is false
    let cursor = await getCursor();
    let hasMore = true;

    while (hasMore) {
      const pullRes = await apiFetch(`/api/sync/pull?since=${cursor}&limit=200`);
      await db.transaction('rw', db.notes, async () => {
        for (const remote of pullRes.notes) {
          const local = await db.notes.get(remote.noteId);
          // Never overwrite pending or conflicted local notes
          if (local && (local.syncState === 'pending' || local.syncState === 'conflict')) {
            continue;
          }
          await db.notes.put({
            noteId: remote.noteId,
            title: remote.title,
            content: remote.content,
            color: remote.color,
            pinned: remote.pinned,
            version: remote.version,
            deleted: remote.deleted,
            updatedLocallyAt: Date.now(),
            syncState: 'synced',
          });
        }
      });

      cursor = pullRes.cursor;
      await setCursor(cursor);
      hasMore = pullRes.hasMore;
    }

    backoffMs = 1000;
    const pendingCount = await getOutboxCount();
    emitStatus({ state: 'synced', pendingCount, lastError: null });
  } catch (err) {
    const pendingCount = await getOutboxCount();
    emitStatus({ state: 'error', pendingCount, lastError: err.message });
    scheduleRetry();
  } finally {
    syncInFlight = false;
  }
}

function scheduleRetry() {
  if (retryTimer) clearTimeout(retryTimer);
  const delay = backoffMs;
  backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
  retryTimer = setTimeout(() => {
    syncOnce();
  }, delay);
}

export function requestSync() {
  refreshPendingCount();
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    syncOnce();
  }, DEBOUNCE_MS);
}
