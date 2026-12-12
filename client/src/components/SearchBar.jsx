import { Search, X } from 'lucide-react';
import { FLAVORS } from '../lib/flavors.js';

export function SearchBar({ query, onQueryChange, flavorFilter, onFlavorChange }) {
  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search notes..."
          aria-label="Search notes"
          className="w-full pl-9 pr-8 py-2 rounded-full bg-[var(--surface)] border border-[var(--border-soft)] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5FA2]"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onFlavorChange('all')}
          className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
            flavorFilter === 'all'
              ? 'bg-[#3B2A2F] text-[#FFF8F0]'
              : 'bg-[var(--surface)] border border-[var(--border-soft)] hover:bg-[var(--surface-muted)]'
          }`}
        >
          All
        </button>
        {FLAVORS.filter((f) => f.id !== 'none').map((f) => {
          const active = flavorFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFlavorChange(active ? 'all' : f.id)}
              style={
                active
                  ? { backgroundColor: f.hex, color: f.textDark ? '#3B2A2F' : '#FFFFFF' }
                  : undefined
              }
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                active
                  ? 'shadow-sm'
                  : 'bg-[var(--surface)] border border-[var(--border-soft)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
