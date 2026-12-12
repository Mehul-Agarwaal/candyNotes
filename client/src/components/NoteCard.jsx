import { Pin } from 'lucide-react';
import { getFlavor } from '../lib/flavors.js';

export function NoteCard({ note, selected, onSelect }) {
  const flavor = getFlavor(note.color);
  const syncLabel =
    note.syncState === 'conflict'
      ? 'Conflict'
      : note.syncState === 'pending'
        ? 'Pending'
        : 'Synced';

  const syncDotColor =
    note.syncState === 'conflict'
      ? 'bg-[#FF9F45]'
      : note.syncState === 'pending'
        ? 'bg-[#FF5FA2]'
        : 'bg-[#3DDBA9]';

  return (
    <button
      type="button"
      onClick={() => onSelect(note.noteId)}
      className={`w-full text-left rounded-[16px] bg-[var(--surface)] border transition overflow-hidden flex cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5FA2] ${
        selected
          ? 'border-[#FF5FA2] shadow-md'
          : 'border-[var(--border-soft)] hover:shadow-sm'
      }`}
    >
      <div className="w-2 shrink-0" style={{ backgroundColor: flavor.hex }} />
      <div className="p-3.5 flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-sm truncate">
            {note.title?.trim() || 'Untitled sweet'}
          </h3>
          {note.pinned && (
            <Pin className="w-3.5 h-3.5 text-[#FF5FA2] shrink-0 fill-current" aria-label="Pinned" />
          )}
        </div>
        <p className="text-xs opacity-70 line-clamp-2 min-h-[2rem]">
          {note.content?.trim() || 'No content yet...'}
        </p>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] opacity-70">
          <span className={`w-2 h-2 rounded-full ${syncDotColor}`} aria-hidden="true" />
          <span>{syncLabel}</span>
        </div>
      </div>
    </button>
  );
}
