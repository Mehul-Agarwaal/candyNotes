import { FLAVORS } from '../lib/flavors.js';

export function FlavorPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Note flavor">
      {FLAVORS.map((flavor) => {
        const selected = value === flavor.id;
        return (
          <button
            key={flavor.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={flavor.label}
            title={flavor.label}
            onClick={() => onChange(flavor.id)}
            style={{ backgroundColor: flavor.hex }}
            className={`w-6 h-6 rounded-full transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5FA2] ${
              selected ? 'ring-2 ring-[#3B2A2F] ring-offset-2 scale-110' : 'opacity-80 hover:opacity-100'
            }`}
          />
        );
      })}
    </div>
  );
}
