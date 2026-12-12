import { Button } from './Button.jsx';

export function Toast({ message, actionLabel, onAction, onDismiss }) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#3B2A2F] text-[#FFF8F0] shadow-lg text-sm animate-candy-in"
    >
      <span>{message}</span>
      {actionLabel && onAction && (
        <Button size="sm" variant="mint" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-xs opacity-75 hover:opacity-100 cursor-pointer px-1"
        >
          ✕
        </button>
      )}
    </div>
  );
}
