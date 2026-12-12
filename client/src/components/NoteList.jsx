import { NoteCard } from './NoteCard.jsx';
import { EmptyJar } from './EmptyJar.jsx';

export function NoteList({ notes, selectedId, onSelect, onCreate }) {
  if (notes.length === 0) {
    return <EmptyJar onCreate={onCreate} />;
  }

  return (
    <div className="space-y-2.5">
      {notes.map((note) => (
        <NoteCard
          key={note.noteId}
          note={note}
          selected={note.noteId === selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
