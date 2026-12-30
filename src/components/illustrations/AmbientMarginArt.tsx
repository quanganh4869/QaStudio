/**
 * Subtle hand-drawn indie editorial margin accents visible only on wide desktop viewports (xl+).
 * Keeps ultrawide/1920px screens feeling framed like a curated indie zine without distracting from games.
 */
export function AmbientMarginArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 hidden xl:block overflow-hidden"
    >
      {/* Left Margin Vertical Framing Line & Delicate Doodles */}
      <div className="absolute left-5 top-24 bottom-12 w-10 flex flex-col items-center justify-between text-[var(--text-faint)] opacity-40">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3 L13.8 9.2 L20 11 L13.8 12.8 L12 19 L10.2 12.8 L4 11 L10.2 9.2 Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>

        <div className="w-px flex-1 my-4 bg-gradient-to-b from-transparent via-[var(--border-strong)] to-transparent" />

        <span
          className="text-[10px] font-medium tracking-[0.26em] uppercase select-none py-3"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          QAStudio · Indie Arcade
        </span>

        <div className="w-px flex-1 my-4 bg-gradient-to-b from-transparent via-[var(--border-strong)] to-transparent" />

        {/* Mini hand-drawn gamepad icon */}
        <svg width="26" height="18" viewBox="0 0 26 18" fill="none">
          <rect x="2" y="3" width="22" height="12" rx="6" stroke="currentColor" strokeWidth="1.3" />
          <path d="M7 9 H11 M9 7 V11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="17" cy="8" r="1.2" fill="var(--accent)" />
          <circle cx="19.5" cy="10" r="1.2" fill="var(--accent-ochre)" />
        </svg>
      </div>

      {/* Right Margin Vertical Framing Line & Delicate Doodles */}
      <div className="absolute right-5 top-24 bottom-12 w-10 flex flex-col items-center justify-between text-[var(--text-faint)] opacity-40">
        {/* Mini crescent / lantern motif */}
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="11" cy="11" r="2" fill="var(--accent-ochre)" />
        </svg>

        <div className="w-px flex-1 my-4 bg-gradient-to-b from-transparent via-[var(--border-strong)] to-transparent" />

        <span
          className="text-[10px] font-medium tracking-[0.26em] uppercase select-none py-3"
          style={{ writingMode: 'vertical-rl' }}
        >
          Handcrafted Worlds
        </span>

        <div className="w-px flex-1 my-4 bg-gradient-to-b from-transparent via-[var(--border-strong)] to-transparent" />

        {/* Mini leaf / cozy sprout */}
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <path
            d="M11 19 V9 M11 13 C7 13 5 10 5 6 C9 6 11 8 11 13 Z M11 11 C15 11 17 8 17 4 C13 4 11 6 11 11 Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}
