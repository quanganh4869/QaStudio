import type { CharacterConfig } from '../../types'

interface CharacterAvatarProps {
  config: CharacterConfig
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'stage'
  className?: string
  showBackdrop?: boolean
}

const sizeMap = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-16 h-16',
  lg: 'w-28 h-28',
  stage: 'w-full h-full max-w-[340px] max-h-[420px]',
}

export function CharacterAvatar({
  config,
  size = 'md',
  className = '',
  showBackdrop = false,
}: CharacterAvatarProps) {
  const shoulderWidth =
    config.bodyType === 'lean'
      ? 68
      : config.bodyType === 'athletic'
        ? 80
        : config.bodyType === 'broad'
          ? 94
          : 98

  const outfitPrimary =
    config.outfit === 'drifter-coat'
      ? '#252429'
      : config.outfit === 'courier-jacket'
        ? '#3B231E'
        : config.outfit === 'archivist-robe'
          ? '#2C2A24'
          : '#1F262C'

  const outfitAccent =
    config.outfit === 'drifter-coat'
      ? '#DF6A43'
      : config.outfit === 'courier-jacket'
        ? '#D9A756'
        : config.outfit === 'archivist-robe'
          ? '#C8BCAE'
          : '#98B47D'

  const eyeColor =
    config.eyes === 'amber'
      ? '#D9A756'
      : config.eyes === 'cyber'
        ? '#DF6A43'
        : '#18181B'

  const isSmall = size === 'xs' || size === 'sm'

  return (
    <div
      className={`relative overflow-hidden select-none flex items-center justify-center ${sizeMap[size]} ${className}`}
    >
      <svg
        viewBox={isSmall ? '42 26 116 116' : '0 0 200 240'}
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`${config.name} avatar`}
      >
        {showBackdrop && (
          <>
            <rect width="200" height="240" fill="#131316" />
            <circle cx="100" cy="96" r="64" stroke="#F4ECE1" strokeOpacity="0.08" strokeWidth="1" />
            <circle cx="100" cy="96" r="46" stroke="#DF6A43" strokeOpacity="0.22" strokeWidth="1" />
            <line x1="20" y1="212" x2="180" y2="212" stroke="#F4ECE1" strokeOpacity="0.14" />
            <ellipse cx="100" cy="216" rx="48" ry="6" fill="#09090B" />
          </>
        )}

        {/* Back hair for longer styles */}
        {config.hairstyle === 'bob' && (
          <path
            d="M66 78 C64 108 68 122 76 126 L124 126 C132 122 136 108 134 78 Z"
            fill={config.hairColor}
          />
        )}
        {config.hairstyle === 'tied' && (
          <path
            d="M126 70 C142 74 146 98 138 118 C132 110 128 96 124 84 Z"
            fill={config.hairColor}
          />
        )}
        {config.hairstyle === 'hooded' && (
          <path
            d="M58 126 C56 68 72 42 100 42 C128 42 144 68 142 126 Z"
            fill="#1D1D22"
            stroke="#F4ECE1"
            strokeOpacity="0.16"
            strokeWidth="1.5"
          />
        )}

        {/* Torso / Outfit */}
        <path
          d={`M${100 - shoulderWidth / 2} 142 Q100 126 ${100 + shoulderWidth / 2} 142 L${100 + shoulderWidth / 2 + 6} 214 L${100 - shoulderWidth / 2 - 6} 214 Z`}
          fill={outfitPrimary}
          stroke="#F4ECE1"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />

        {/* Armored shoulder pads */}
        {config.bodyType === 'armored' && (
          <>
            <path d="M48 140 L72 132 L68 156 L46 154 Z" fill="#2E2E35" stroke={outfitAccent} strokeWidth="1.2" />
            <path d="M152 140 L128 132 L132 156 L154 154 Z" fill="#2E2E35" stroke={outfitAccent} strokeWidth="1.2" />
          </>
        )}

        {/* Outfit lapels / structural detail */}
        <path d="M84 136 L100 170 L116 136" stroke={outfitAccent} strokeWidth="2.2" fill="none" />
        <line x1="100" y1="170" x2="100" y2="214" stroke="#F4ECE1" strokeOpacity="0.14" strokeWidth="1.2" />

        {/* Neck */}
        <rect x="90" y="114" width="20" height="22" rx="4" fill={config.skinTone} />
        <path d="M90 122 Q100 128 110 122 L110 116 L90 116 Z" fill="#000000" fillOpacity="0.18" />

        {/* Ears */}
        <ellipse cx="69" cy="86" rx="4.5" ry="7" fill={config.skinTone} />
        <ellipse cx="131" cy="86" rx="4.5" ry="7" fill={config.skinTone} />

        {/* Accessory: Brass Earring */}
        {config.accessory === 'brass-earring' && (
          <circle cx="69" cy="95" r="3.5" stroke="#D9A756" strokeWidth="1.8" />
        )}

        {/* Head */}
        <path
          d={
            config.face === 'sharp'
              ? 'M70 76 C70 54 84 48 100 48 C116 48 130 54 130 76 C130 98 118 114 100 119 C82 114 70 98 70 76 Z'
              : 'M71 78 C71 54 84 48 100 48 C116 48 129 54 129 78 C129 102 116 117 100 118 C84 117 71 102 71 78 Z'
          }
          fill={config.skinTone}
        />

        {/* Face details: Scar */}
        {config.face === 'scarred' && (
          <path d="M111 72 L120 92" stroke="#8C3B2B" strokeWidth="1.8" strokeLinecap="round" />
        )}

        {/* Eyebrows */}
        <path d="M81 74 L93 76" stroke={config.hairColor} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M119 74 L107 76" stroke={config.hairColor} strokeWidth="2.4" strokeLinecap="round" />

        {/* Eyes */}
        {config.eyes === 'narrow' ? (
          <>
            <line x1="82" y1="83" x2="92" y2="83" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" />
            <line x1="108" y1="83" x2="118" y2="83" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <rect x="83" y="80" width="8" height="6" rx="2" fill={eyeColor} />
            <rect x="109" y="80" width="8" height="6" rx="2" fill={eyeColor} />
            <circle cx="85.5" cy="82" r="1.2" fill="#F4ECE1" />
            <circle cx="111.5" cy="82" r="1.2" fill="#F4ECE1" />
          </>
        )}

        {/* Nose & Mouth / Mask */}
        <path d="M100 84 L98 94 L102 95" stroke="#000000" strokeOpacity="0.24" strokeWidth="1.4" strokeLinecap="round" />
        {config.face === 'masked' ? (
          <path
            d="M73 94 Q100 100 127 94 L122 114 Q100 122 78 114 Z"
            fill="#1A1A1E"
            stroke="#DF6A43"
            strokeOpacity="0.7"
            strokeWidth="1.2"
          />
        ) : (
          <path
            d={config.face === 'calm' ? 'M93 103 Q100 106 107 103' : 'M93 104 L107 103'}
            stroke="#3B2B26"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}

        {/* Accessory: Visor */}
        {config.accessory === 'visor' && (
          <path
            d="M73 77 L127 77 L124 89 L76 89 Z"
            fill="#DF6A43"
            fillOpacity="0.28"
            stroke="#DF6A43"
            strokeWidth="1.6"
          />
        )}

        {/* Accessory: Monocle */}
        {config.accessory === 'monocle' && (
          <>
            <circle cx="113" cy="83" r="8.5" stroke="#D9A756" strokeWidth="1.6" fill="#D9A756" fillOpacity="0.1" />
            <path d="M121 86 Q126 106 122 126" stroke="#D9A756" strokeWidth="1" strokeDasharray="2 2" />
          </>
        )}

        {/* Front Hair */}
        {config.hairstyle === 'cropped' && (
          <path
            d="M68 74 C68 50 82 43 100 43 C118 43 132 50 132 74 C124 62 114 58 100 58 C86 58 76 62 68 74 Z"
            fill={config.hairColor}
          />
        )}
        {config.hairstyle === 'swept' && (
          <path
            d="M67 78 C66 48 84 40 104 41 C124 42 135 54 132 76 C125 63 114 58 98 60 C84 62 76 68 67 78 Z"
            fill={config.hairColor}
          />
        )}
        {config.hairstyle === 'bob' && (
          <path
            d="M66 80 C66 46 82 40 100 40 C118 40 134 46 134 80 C124 65 114 60 100 60 C86 60 76 65 66 80 Z"
            fill={config.hairColor}
          />
        )}
        {config.hairstyle === 'tied' && (
          <path
            d="M69 72 C70 48 84 42 100 42 C116 42 130 48 131 72 C122 60 112 56 100 56 C88 56 78 60 69 72 Z"
            fill={config.hairColor}
          />
        )}

        {/* Accessory: Vermilion Scarf */}
        {config.accessory === 'vermilion-scarf' && (
          <>
            <path d="M76 126 Q100 140 124 126 L128 144 Q100 154 72 144 Z" fill="#DF6A43" />
            <path d="M112 138 L124 186 L108 182 L100 142 Z" fill="#C93A1B" />
          </>
        )}
      </svg>
    </div>
  )
}
