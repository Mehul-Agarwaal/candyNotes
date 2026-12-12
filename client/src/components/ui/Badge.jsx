export function Badge({ tone = 'neutral', className = '', children }) {
  const tones = {
    neutral: 'bg-[var(--surface-muted)] text-[var(--text-chocolate)]',
    mint: 'bg-[#3DDBA9] text-[#3B2A2F]',
    pink: 'bg-[#FF5FA2] text-white',
    grape: 'bg-[#8B5CF6] text-white',
    orange: 'bg-[#FF9F45] text-[#3B2A2F]',
    lemon: 'bg-[#FFD84D] text-[#3B2A2F]',
    blueberry: 'bg-[#4DA3FF] text-white',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
