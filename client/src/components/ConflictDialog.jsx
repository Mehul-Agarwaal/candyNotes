import { Modal } from './ui/Modal.jsx';
import { Button } from './ui/Button.jsx';

export function ConflictDialog({
  open,
  localNote,
  serverNote,
  onKeepMine,
  onKeepTheirs,
  onKeepBoth,
}) {
  if (!open || !localNote || !serverNote) return null;

  const isTombstone = Boolean(serverNote.deleted);
  const localTime = localNote.updatedLocallyAt
    ? new Date(localNote.updatedLocallyAt).toLocaleString()
    : 'Just now';
  const serverTime = serverNote.updatedAt
    ? new Date(serverNote.updatedAt).toLocaleString()
    : 'Unknown time';

  return (
    <Modal open={open} title="Two versions, one note" maxWidth="max-w-3xl">
      <p className="text-sm opacity-75 mb-4">
        {isTombstone
          ? 'This note was deleted on another device while you edited it here.'
          : 'This note was edited on another device. Choose which version to keep.'}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-muted)] p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-display font-bold text-sm text-[#FF5FA2]">Yours</span>
            <span className="text-[11px] opacity-65">{localTime}</span>
          </div>
          <h3 className="font-semibold text-sm mb-1">{localNote.title || 'Untitled sweet'}</h3>
          <p className="text-xs opacity-80 whitespace-pre-wrap max-h-40 overflow-y-auto">
            {localNote.content || '(Empty)'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-muted)] p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-display font-bold text-sm text-[#8B5CF6]">Theirs</span>
            <span className="text-[11px] opacity-65">
              {serverTime}
              {serverNote.updatedBy ? ` · ${serverNote.updatedBy.slice(0, 6)}` : ''}
            </span>
          </div>
          {isTombstone ? (
            <p className="text-xs italic opacity-75">Deleted on another device.</p>
          ) : (
            <>
              <h3 className="font-semibold text-sm mb-1">{serverNote.title || 'Untitled sweet'}</h3>
              <p className="text-xs opacity-80 whitespace-pre-wrap max-h-40 overflow-y-auto">
                {serverNote.content || '(Empty)'}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {isTombstone ? (
          <>
            <Button variant="secondary" onClick={onKeepTheirs}>
              Accept deletion
            </Button>
            <Button variant="primary" onClick={onKeepMine}>
              Restore my version
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onKeepTheirs}>
              Keep theirs
            </Button>
            <Button variant="mint" onClick={onKeepBoth}>
              Keep both
            </Button>
            <Button variant="primary" onClick={onKeepMine}>
              Keep mine
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
