import { motion } from 'framer-motion'

export type MascotMood =
  | 'playing'
  | 'holding-gamepad'
  | 'exploring'
  | 'sleeping'
  | 'loading'
  | 'fixing'
  | 'searching'
  | 'celebrating'
  | 'error'
  | 'welcoming'

interface QuboMascotProps {
  mood?: MascotMood
  size?: 'sm' | 'md' | 'lg'
  className?: string
  animate?: boolean
}

const SIZE_CLASSES = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-36 h-36',
}

/**
 * Pip — QAStudio's original hand-drawn indie cartridge-fox mascot.
 * Consistent ink weight, warm cream/terracotta/sage palette, 10 expressive moods.
 */
export function QuboMascot({
  mood = 'welcoming',
  size = 'md',
  className = '',
  animate = true,
}: QuboMascotProps) {
  const floatAnim =
    !animate
      ? undefined
      : mood === 'sleeping'
        ? { y: [0, 2, 0] }
        : mood === 'celebrating'
          ? { y: [0, -6, 0], rotate: [0, -3, 3, 0] }
          : mood === 'loading'
            ? { y: [0, -3, 0] }
            : { y: [0, -2.5, 0] }

  const transition =
    mood === 'celebrating'
      ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const }
      : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const }

  return (
    <motion.div
      animate={floatAnim}
      transition={transition}
      className={`inline-flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Pip mascot (${mood})`}
      >
        {/* Ground shadow */}
        <ellipse cx="60" cy="108" rx="30" ry="5" fill="currentColor" fillOpacity="0.14" />

        {/* Cozy fox ears (hand-drawn silhouette) */}
        <path
          d="M34 42 L26 17 C25 14 29 12 32 14 L49 31 Z"
          fill="#DF6A43"
          stroke="#1F1B18"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M34 36 L30 22 L42 32 Z" fill="#F4ECE1" />
        <path
          d="M86 42 L94 17 C95 14 91 12 88 14 L71 31 Z"
          fill="#DF6A43"
          stroke="#1F1B18"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M86 36 L90 22 L78 32 Z" fill="#F4ECE1" />

        {/* Cartridge-shaped cozy body */}
        <rect
          x="28"
          y="30"
          width="64"
          height="68"
          rx="18"
          fill="#F4ECE1"
          stroke="#1F1B18"
          strokeWidth="2.6"
        />

        {/* Warm terracotta scarf */}
        <path
          d="M30 76 Q60 86 90 76 L92 86 Q60 95 28 86 Z"
          fill="#DF6A43"
          stroke="#1F1B18"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M72 84 L82 99 L71 98 L65 86 Z"
          fill="#C24E2B"
          stroke="#1F1B18"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Little feet */}
        <ellipse cx="46" cy="99" rx="8" ry="5" fill="#2A2622" stroke="#1F1B18" strokeWidth="2" />
        <ellipse cx="74" cy="99" rx="8" ry="5" fill="#2A2622" stroke="#1F1B18" strokeWidth="2" />

        {/* Rosy indie cheeks */}
        <ellipse cx="41" cy="63" rx="4.5" ry="2.6" fill="#DF6A43" fillOpacity="0.35" />
        <ellipse cx="79" cy="63" rx="4.5" ry="2.6" fill="#DF6A43" fillOpacity="0.35" />

        {/* Eyes by Mood */}
        {mood === 'sleeping' ? (
          <>
            <path d="M42 56 Q47 60 52 56" stroke="#1F1B18" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M68 56 Q73 60 78 56" stroke="#1F1B18" strokeWidth="2.4" strokeLinecap="round" />
            <text x="86" y="30" fill="#D9A756" fontSize="12" fontWeight="700">
              z
            </text>
            <text x="95" y="21" fill="#D9A756" fontSize="15" fontWeight="700">
              Z
            </text>
          </>
        ) : mood === 'error' ? (
          <>
            <path d="M43 52 L51 60 M51 52 L43 60" stroke="#C9534B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M69 52 L77 60 M77 52 L69 60" stroke="#C9534B" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : mood === 'celebrating' ? (
          <>
            <path d="M42 58 Q47 51 52 58" stroke="#1F1B18" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M68 58 Q73 51 78 58" stroke="#1F1B18" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="20" cy="28" r="3" fill="#D9A756" />
            <circle cx="101" cy="25" r="3.5" fill="#98B47D" />
            <circle cx="98" cy="44" r="2.5" fill="#DF6A43" />
          </>
        ) : (
          <>
            <circle cx="47" cy="56" r="4" fill="#1F1B18" />
            <circle cx="45.6" cy="54.6" r="1.4" fill="#F4ECE1" />
            <circle cx="73" cy="56" r="4" fill="#1F1B18" />
            <circle cx="71.6" cy="54.6" r="1.4" fill="#F4ECE1" />
          </>
        )}

        {/* Mouth by Mood */}
        {mood === 'error' ? (
          <path d="M54 68 Q60 63 66 68" stroke="#1F1B18" strokeWidth="2.2" strokeLinecap="round" />
        ) : mood === 'sleeping' ? (
          <circle cx="60" cy="66" r="2.2" fill="#1F1B18" />
        ) : (
          <path d="M55 64 Q60 69 65 64" stroke="#1F1B18" strokeWidth="2.2" strokeLinecap="round" />
        )}

        {/* Mood-specific Props */}
        {(mood === 'playing' || mood === 'holding-gamepad') && (
          <g transform="translate(36, 70)">
            <rect x="4" y="4" width="40" height="20" rx="9" fill="#2A2622" stroke="#1F1B18" strokeWidth="2.2" />
            <path d="M14 14 H20 M17 11 V17" stroke="#F4ECE1" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="32" cy="12" r="2.2" fill="#DF6A43" />
            <circle cx="36" cy="16" r="2.2" fill="#98B47D" />
          </g>
        )}

        {mood === 'searching' && (
          <g transform="translate(76, 54)">
            <circle cx="12" cy="12" r="10" fill="#D9A756" fillOpacity="0.25" stroke="#1F1B18" strokeWidth="2.4" />
            <line x1="19" y1="19" x2="27" y2="27" stroke="#1F1B18" strokeWidth="3.2" strokeLinecap="round" />
          </g>
        )}

        {mood === 'exploring' && (
          <g transform="translate(12, 46)">
            <rect x="2" y="10" width="12" height="16" rx="3" fill="#D9A756" stroke="#1F1B18" strokeWidth="2" />
            <circle cx="8" cy="18" r="3.5" fill="#FFF7DF" />
            <path d="M4 10 Q8 3 12 10" stroke="#1F1B18" strokeWidth="2" fill="none" />
          </g>
        )}

        {mood === 'fixing' && (
          <g transform="translate(80, 48) rotate(22)">
            <rect x="6" y="10" width="6" height="24" rx="2" fill="#9E9386" stroke="#1F1B18" strokeWidth="2" />
            <path d="M3 10 A6 6 0 1 1 15 10 L11 10 L11 6 L7 6 L7 10 Z" fill="#9E9386" stroke="#1F1B18" strokeWidth="2" />
          </g>
        )}

        {mood === 'loading' && (
          <g transform="translate(46, 8)">
            <circle cx="6" cy="8" r="3" fill="#DF6A43" />
            <circle cx="14" cy="8" r="3" fill="#D9A756" />
            <circle cx="22" cy="8" r="3" fill="#98B47D" />
          </g>
        )}

        {mood === 'welcoming' && (
          <path
            d="M90 66 Q104 54 100 42"
            stroke="#1F1B18"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </svg>
    </motion.div>
  )
}
