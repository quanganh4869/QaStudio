interface IndieDividerProps {
  motif?: 'hills' | 'arcade' | 'compass' | 'stars'
  className?: string
}

/**
 * Hand-drawn editorial SVG section dividers to transition organically between Landing Page zones.
 */
export function IndieDivider({ motif = 'hills', className = '' }: IndieDividerProps) {
  return (
    <div
      className={`max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 flex items-center gap-4 text-[var(--text-faint)] ${className}`}
      aria-hidden="true"
    >
      <div className="h-px flex-1 bg-[var(--border-subtle)]" />
      <div className="shrink-0 opacity-75">
        {motif === 'hills' && (
          <svg width="72" height="20" viewBox="0 0 72 20" fill="none">
            <path
              d="M2 16 Q18 4 34 14 T70 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="52" cy="6" r="3" fill="var(--accent-ochre)" />
          </svg>
        )}
        {motif === 'arcade' && (
          <svg width="56" height="20" viewBox="0 0 56 20" fill="none">
            <rect x="10" y="4" width="36" height="12" rx="6" stroke="currentColor" strokeWidth="1.5" />
            <path d="M18 10 H24 M21 7 V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="34" cy="9" r="1.6" fill="var(--accent)" />
            <circle cx="38" cy="11.5" r="1.6" fill="var(--accent-sage)" />
          </svg>
        )}
        {motif === 'compass' && (
          <svg width="44" height="20" viewBox="0 0 44 20" fill="none">
            <circle cx="22" cy="10" r="7" stroke="currentColor" strokeWidth="1.4" />
            <path d="M22 4 L24.5 10 L22 16 L19.5 10 Z" fill="var(--accent)" />
          </svg>
        )}
        {motif === 'stars' && (
          <svg width="64" height="20" viewBox="0 0 64 20" fill="none">
            <circle cx="12" cy="10" r="1.8" fill="currentColor" />
            <path d="M32 3 L34 8.5 L39.5 10 L34 11.5 L32 17 L30 11.5 L24.5 10 L30 8.5 Z" fill="var(--accent-ochre)" />
            <circle cx="52" cy="10" r="1.8" fill="currentColor" />
          </svg>
        )}
      </div>
      <div className="h-px flex-1 bg-[var(--border-subtle)]" />
    </div>
  )
}
