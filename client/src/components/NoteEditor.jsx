import { ArrowLeft, Pin, Trash2 } from 'lucide-react';
import { FlavorPicker } from './FlavorPicker.jsx';
import { Button } from './ui/Button.jsx';

export function NoteEditor({ note, onChange, onDelete, onBack }) {
  if (!note) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-65">
        <p className="font-display text-lg mb-1">Pick a sweet note</p>
        <p className="text-sm">Select a note from the list or create a new one.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--surface)] rounded-[20px] border border-[var(--border-soft)] shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-soft)]">
        <div className="flex items-center gap-2">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              aria-label="Back to notes"
              className="md:hidden"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <FlavorPicker
            value={note.color}
            onChange={(color) => onChange(note.noteId, { color })}
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={note.pinned ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onChange(note.noteId, { pinned: !note.pinned })}
            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
          >
            <Pin className="w-3.5 h-3.5" />
            <span>{note.pinned ? 'Pinned' : 'Pin'}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(note.noteId)}
            aria-label="Delete note"
            className="text-[#FF5FA2]"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex flex-col p-5 gap-3 overflow-y-auto">
        <input
          type="text"
          value={note.title}
          maxLength={200}
          onChange={(e) => onChange(note.noteId, { title: e.target.value })}
          placeholder="Note title..."
          aria-label="Note title"
          className="font-display text-2xl font-bold bg-transparent focus:outline-none placeholder:opacity-40"
        />
        <textarea
          value={note.content}
          maxLength={100000}
          onChange={(e) => onChange(note.noteId, { content: e.target.value })}
          placeholder="Write something sweet..."
          aria-label="Note content"
          className="flex-1 w-full resize-none bg-transparent text-sm leading-relaxed focus:outline-none placeholder:opacity-40 min-h-[260px]"
        />
      </div>
    </div>
  );
}
