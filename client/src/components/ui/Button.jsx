export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-full transition active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5FA2] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const variants = {
    primary: 'bg-[#FF5FA2] text-white hover:brightness-105 shadow-sm',
    mint: 'bg-[#3DDBA9] text-[#3B2A2F] hover:brightness-105 shadow-sm',
    grape: 'bg-[#8B5CF6] text-white hover:brightness-105 shadow-sm',
    secondary:
      'bg-[var(--surface)] text-[var(--text-chocolate)] border border-[var(--border-soft)] hover:bg-[var(--surface-muted)]',
    ghost: 'bg-transparent text-[var(--text-chocolate)] hover:bg-[var(--surface-muted)]',
    danger: 'bg-[#FF5FA2] text-white hover:brightness-95',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
    icon: 'p-2.5 text-sm',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}
