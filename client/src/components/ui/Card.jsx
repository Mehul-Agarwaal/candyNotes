export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`bg-[var(--surface)] rounded-[18px] border border-[var(--border-soft)] shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
