import React from 'react'

/**
 * Hand-drawn self-drawing SVG double-stroke underline (inspired by indie zine sketchbook ink).
 */
export function DrawnUnderline({
  color = 'var(--accent)',
  className = '',
}: {
  color?: string
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 260 18"
      fill="none"
      className={`w-full max-w-[260px] h-4 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <path
        d="M3 10 Q72 2 145 9 T257 7"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        pathLength={1}
        className="svg-draw-stroke"
      />
      <path
        d="M14 15 Q110 9 242 13"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.65"
        pathLength={1}
        className="svg-draw-stroke"
      />
    </svg>
  )
}

/**
 * Hand-drawn active nav squiggle.
 */
export function NavSquiggle() {
  return (
    <svg
      viewBox="0 0 72 8"
      fill="none"
      className="w-full h-2 absolute left-0 -bottom-1.5 pointer-events-none"
      aria-hidden="true"
    >
      <path
        d="M2 5 Q18 1 36 5 T70 4"
        stroke="var(--accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
        pathLength={1}
        className="svg-draw-stroke"
      />
    </svg>
  )
}

/**
 * Translucent masking tape strip placed on polaroid corners or card tops.
 */
export function MaskingTape({
  className = '',
  rotate = '-3deg',
}: {
  className?: string
  rotate?: string
}) {
  return (
    <span
      aria-hidden="true"
      style={{ transform: `rotate(${rotate})` }}
      className={`pointer-events-none inline-block h-5 w-20 tape-strip rounded-[2px] ${className}`}
    />
  )
}

/**
 * 3D Tactile Pushpin for corkboard cards & headers.
 */
export function PushPin({
  color = '#e05a38',
  className = '',
}: {
  color?: string
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-[#26201b] shadow-[2px_2px_0_#26201b] ${className}`}
      style={{ backgroundColor: color }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-white/75 -translate-x-0.5 -translate-y-0.5" />
    </span>
  )
}

/**
 * Sticky Note badge/callout with hard ink shadow.
 */
export function StickyNote({
  children,
  tone = 'mustard',
  className = '',
}: {
  children: React.ReactNode
  tone?: 'mustard' | 'mint' | 'terracotta'
  className?: string
}) {
  const bg =
    tone === 'mint'
      ? 'bg-[#c9ebd3] text-[#1f2922]'
      : tone === 'terracotta'
        ? 'bg-[#ffd8cc] text-[#26201b]'
        : 'bg-[#f8d775] text-[#26201b]'

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-hand text-[15px] leading-tight font-bold border-2 border-[#26201b] shadow-[2.5px_3px_0_#26201b] rounded-[4px] ${bg} ${className}`}
    >
      {children}
    </span>
  )
}

/**
 * Hand-drawn curved annotation arrow SVG.
 */
export function DrawnArrow({
  flip = false,
  className = '',
}: {
  flip?: boolean
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 64 42"
      fill="none"
      className={`w-12 h-8 text-[var(--text-primary)] ${flip ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M6 8 C22 4 42 12 52 34 M42 31 L53 35 L56 23"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="svg-draw-stroke"
      />
    </svg>
  )
}
