import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db.js';

export function useNotes() {
  const notes = useLiveQuery(async () => {
    const all = await db.notes.filter((n) => !n.deleted).toArray();
    return all.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedLocallyAt || 0) - (a.updatedLocallyAt || 0);
    });
  }, []);

  const conflicts = useLiveQuery(() => db.conflicts.toArray(), []);

  return {
    notes: notes ?? [],
    conflicts: conflicts ?? [],
    loading: notes === undefined,
  };
}
