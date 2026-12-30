import { useState } from 'react'
import { Gamepad2, Keyboard, Mouse, Smartphone } from 'lucide-react'
import type { ControlGroup, Game, InputMethod } from '../../types'

interface ControlsVisualGuideProps {
  game: Game
  compact?: boolean
}

const INPUT_ICONS: Record<InputMethod, typeof Keyboard> = {
  Keyboard,
  Mouse,
  Gamepad: Gamepad2,
  Touch: Smartphone,
}

export function ControlsVisualGuide({ game, compact = false }: ControlsVisualGuideProps) {
  const availableInputs = game.inputMethods.length > 0 ? game.inputMethods : (['Keyboard'] as InputMethod[])
  const [activeInput, setActiveInput] = useState<InputMethod>(availableInputs[0])

  // Group controls by function
  const grouped = game.controls.reduce<Record<string, typeof game.controls>>((acc, item) => {
    const key = item.group || 'Interaction'
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {})

  const groups = Object.keys(grouped) as ControlGroup[]

  return (
    <div className="space-y-4">
      {/* Input Method Tabs */}
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Input methods">
        {availableInputs.map((method) => {
          const Icon = INPUT_ICONS[method]
          const active = activeInput === method
          return (
            <button
              key={method}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveInput(method)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{method}</span>
            </button>
          )
        })}
      </div>

      {/* Keyboard View — Realistic Tactile Keycaps Grouped by Function */}
      {activeInput === 'Keyboard' && (
        <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-3`}>
          {groups.map((grp) => (
            <div
              key={grp}
              className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5"
            >
              <span className="text-[11px] font-semibold text-[var(--accent)] block">
                {grp}
              </span>
              <ul className="space-y-2">
                {grouped[grp].map((ctrl, idx) => (
                  <li key={idx} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-secondary)]">{ctrl.action}</span>
                    <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                      {ctrl.keys.map((k) => (
                        <kbd
                          key={k}
                          className="min-w-[26px] text-center px-2 py-1 text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-md text-[var(--text-primary)] shadow-[0_2px_0_var(--border-strong)]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Mouse Visual Diagram */}
      {activeInput === 'Mouse' && (
        <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center gap-5">
          <svg
            viewBox="0 0 110 130"
            className="w-24 h-28 shrink-0"
            fill="none"
            aria-label="Mouse control diagram"
          >
            <rect
              x="22"
              y="12"
              width="66"
              height="104"
              rx="32"
              fill="var(--bg-elevated)"
              stroke="var(--border-strong)"
              strokeWidth="2"
            />
            <path
              d="M22 48 H88 M55 12 V48"
              stroke="var(--border-strong)"
              strokeWidth="1.8"
            />
            {/* Highlight Left Click */}
            <path
              d="M24 46 V38 C24 23 36 14 54 14 V46 H24 Z"
              fill="var(--accent)"
              fillOpacity="0.32"
            />
            {/* Scroll Wheel */}
            <rect x="51" y="24" width="8" height="16" rx="4" fill="var(--accent)" />
          </svg>
          <div className="space-y-2 text-xs flex-1 w-full">
            <div className="flex justify-between gap-3 py-1 border-b border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">Left Click</span>
              <span className="text-[var(--text-secondary)]">Primary interact / select / aim action</span>
            </div>
            <div className="flex justify-between gap-3 py-1 border-b border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">Mouse Move</span>
              <span className="text-[var(--text-secondary)]">Direct pointer / aim / inspect</span>
            </div>
            <div className="flex justify-between gap-3 py-1">
              <span className="font-semibold text-[var(--text-primary)]">Scroll / Drag</span>
              <span className="text-[var(--text-secondary)]">Pan camera or rotate scene</span>
            </div>
          </div>
        </div>
      )}

      {/* Gamepad Visual Diagram */}
      {activeInput === 'Gamepad' && (
        <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center gap-5">
          <svg
            viewBox="0 0 180 110"
            className="w-40 h-24 shrink-0"
            fill="none"
            aria-label="Gamepad diagram"
          >
            <path
              d="M42 28 H138 C154 28 164 42 162 64 L156 86 C153 96 142 98 134 90 L118 76 H62 L46 90 C38 98 27 96 24 86 L18 64 C16 42 26 28 42 28 Z"
              fill="var(--bg-elevated)"
              stroke="var(--border-strong)"
              strokeWidth="2"
            />
            {/* D-Pad */}
            <path d="M46 54 H64 M55 45 V63" stroke="var(--text-primary)" strokeWidth="4" strokeLinecap="round" />
            {/* Face buttons */}
            <circle cx="126" cy="48" r="4" fill="var(--accent-ochre)" />
            <circle cx="136" cy="56" r="4" fill="var(--accent)" />
            <circle cx="126" cy="64" r="4" fill="var(--accent-sage)" />
            <circle cx="116" cy="56" r="4" fill="var(--text-primary)" />
            {/* Bumpers */}
            <rect x="34" y="18" width="28" height="6" rx="3" fill="var(--accent)" />
            <rect x="118" y="18" width="28" height="6" rx="3" fill="var(--accent)" />
          </svg>
          <div className="space-y-2 text-xs flex-1 w-full">
            <div className="flex justify-between gap-3 py-1 border-b border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">Left Stick / D-Pad</span>
              <span className="text-[var(--text-secondary)]">Movement & steering</span>
            </div>
            <div className="flex justify-between gap-3 py-1 border-b border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">A / B / X / Y</span>
              <span className="text-[var(--text-secondary)]">Jump, interact & primary action</span>
            </div>
            <div className="flex justify-between gap-3 py-1">
              <span className="font-semibold text-[var(--text-primary)]">LB / RB</span>
              <span className="text-[var(--text-secondary)]">Dash, camera rotate or special ability</span>
            </div>
          </div>
        </div>
      )}

      {/* Touch Controls Diagram */}
      {activeInput === 'Touch' && (
        <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center gap-5">
          <div className="w-36 h-22 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] relative flex items-center justify-between px-4 shrink-0">
            <div className="w-10 h-10 rounded-full border-2 border-dashed border-[var(--accent)] flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-[var(--accent)]" />
            </div>
            <div className="flex gap-1.5">
              <span className="w-6 h-6 rounded-full bg-[var(--accent)]/25 border border-[var(--accent)]" />
              <span className="w-6 h-6 rounded-full bg-[var(--accent-sage)]/25 border border-[var(--accent-sage)]" />
            </div>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <p className="font-semibold text-[var(--text-primary)]">Touch & Gesture Ready</p>
            <p>Drag anywhere on the left side for virtual movement, and tap objects or right-hand action pads to interact directly on phones and tablets.</p>
          </div>
        </div>
      )}
    </div>
  )
}
