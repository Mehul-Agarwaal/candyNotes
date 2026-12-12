import { Button } from './ui/Button.jsx';

export function EmptyJar({ onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <svg
        width="88"
        height="100"
        viewBox="0 0 88 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-4"
      >
        <rect x="24" y="6" width="40" height="10" rx="5" fill="#FF5FA2" />
        <rect
          x="14"
          y="18"
          width="60"
          height="74"
          rx="18"
          fill="#FFFFFF"
          stroke="#3B2A2F"
          strokeWidth="3"
        />
        <circle cx="34" cy="64" r="7" fill="#3DDBA9" opacity="0.85" />
        <circle cx="52" cy="70" r="8" fill="#FFD84D" opacity="0.9" />
        <circle cx="45" cy="52" r="6" fill="#8B5CF6" opacity="0.8" />
      </svg>
      <p className="font-display text-lg font-semibold mb-1">Your jar is empty</p>
      <p className="text-xs opacity-70 mb-4">Drop your first sweet note into the jar.</p>
      {onCreate && (
        <Button size="sm" onClick={onCreate}>
          New note
        </Button>
      )}
    </div>
  );
}
