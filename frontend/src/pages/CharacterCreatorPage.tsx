import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Dices, RotateCcw, Shield, Sparkles, Undo2 } from 'lucide-react'
import type { CharacterConfig } from '../types'
import { DEFAULT_CHARACTER, useApp } from '../context/AppContext'
import { CharacterAvatar } from '../components/character/CharacterAvatar'
import { Badge, Button } from '../components/ui/Primitives'

const CHARACTER_PRESETS: { label: string; config: CharacterConfig }[] = [
  {
    label: 'Cozy Explorer',
    config: {
      name: 'Maren',
      bodyType: 'lean',
      face: 'calm',
      hairstyle: 'bob',
      hairColor: '#4B3226',
      skinTone: '#EAC7B1',
      eyes: 'amber',
      outfit: 'archivist-robe',
      accessory: 'vermilion-scarf',
    },
  },
  {
    label: 'Retro Adventurer',
    config: {
      name: 'Orin',
      bodyType: 'athletic',
      face: 'sharp',
      hairstyle: 'swept',
      hairColor: '#B8873D',
      skinTone: '#D4A582',
      eyes: 'focused',
      outfit: 'courier-jacket',
      accessory: 'brass-earring',
    },
  },
  {
    label: 'Urban Gamer',
    config: {
      name: 'Sora',
      bodyType: 'lean',
      face: 'calm',
      hairstyle: 'hooded',
      hairColor: '#1E1D21',
      skinTone: '#F2DAC9',
      eyes: 'cyber',
      outfit: 'pilot-suit',
      accessory: 'visor',
    },
  },
  {
    label: 'Fantasy Traveler',
    config: {
      name: 'Vesper',
      bodyType: 'athletic',
      face: 'calm',
      hairstyle: 'tied',
      hairColor: '#C7C3BA',
      skinTone: '#B8845E',
      eyes: 'amber',
      outfit: 'archivist-robe',
      accessory: 'monocle',
    },
  },
  {
    label: 'Arcade Hero',
    config: {
      name: 'Kaelen',
      bodyType: 'broad',
      face: 'sharp',
      hairstyle: 'cropped',
      hairColor: '#C84225',
      skinTone: '#D4A582',
      eyes: 'focused',
      outfit: 'drifter-coat',
      accessory: 'vermilion-scarf',
    },
  },
  {
    label: 'Wasteland Survivor',
    config: {
      name: 'Tala',
      bodyType: 'armored',
      face: 'masked',
      hairstyle: 'tied',
      hairColor: '#4A5568',
      skinTone: '#8F5B3C',
      eyes: 'narrow',
      outfit: 'drifter-coat',
      accessory: 'visor',
    },
  },
]

const BODY_TYPES: { id: CharacterConfig['bodyType']; label: string; desc: string }[] = [
  { id: 'lean', label: 'Lean', desc: 'Agile frame' },
  { id: 'athletic', label: 'Athletic', desc: 'Balanced stance' },
  { id: 'broad', label: 'Broad', desc: 'Sturdy build' },
  { id: 'armored', label: 'Armored', desc: 'Reinforced pauldrons' },
]

const FACES: { id: CharacterConfig['face']; label: string }[] = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'calm', label: 'Calm' },
  { id: 'scarred', label: 'Scarred' },
  { id: 'masked', label: 'Masked' },
]

const HAIRSTYLES: { id: CharacterConfig['hairstyle']; label: string }[] = [
  { id: 'cropped', label: 'Cropped' },
  { id: 'swept', label: 'Swept' },
  { id: 'bob', label: 'Bob' },
  { id: 'tied', label: 'Tied Back' },
  { id: 'hooded', label: 'Hooded' },
]

const HAIR_COLORS = [
  { label: 'Obsidian', hex: '#1E1D21' },
  { label: 'Ash Silver', hex: '#C7C3BA' },
  { label: 'Vermilion', hex: '#C84225' },
  { label: 'Ochre Gold', hex: '#B8873D' },
  { label: 'Umber', hex: '#4B3226' },
  { label: 'Slate', hex: '#4A5568' },
]

const SKIN_TONES = [
  { label: 'Alabaster', hex: '#EAC7B1' },
  { label: 'Sand', hex: '#D4A582' },
  { label: 'Ochre', hex: '#B8845E' },
  { label: 'Sienna', hex: '#8F5B3C' },
  { label: 'Umber', hex: '#633C28' },
  { label: 'Porcelain', hex: '#F2DAC9' },
]

const EYES: { id: CharacterConfig['eyes']; label: string }[] = [
  { id: 'focused', label: 'Focused' },
  { id: 'amber', label: 'Amber' },
  { id: 'cyber', label: 'Vermilion' },
  { id: 'narrow', label: 'Narrow' },
]

const OUTFITS: { id: CharacterConfig['outfit']; label: string; desc: string }[] = [
  { id: 'drifter-coat', label: 'Drifter Coat', desc: 'Charcoal & vermilion trim' },
  { id: 'courier-jacket', label: 'Courier Jacket', desc: 'Rust leather & ochre collar' },
  { id: 'archivist-robe', label: 'Archivist Robe', desc: 'Observatory wool cloak' },
  { id: 'pilot-suit', label: 'Pilot Suit', desc: 'Slate flight shell' },
]

const ACCESSORIES: { id: CharacterConfig['accessory']; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'vermilion-scarf', label: 'Vermilion Scarf' },
  { id: 'visor', label: 'Tactical Visor' },
  { id: 'brass-earring', label: 'Brass Ring' },
  { id: 'monocle', label: 'Brass Monocle' },
]

const DEMO_NAMES = ['Kaelen', 'Sora', 'Vesper', 'Maren', 'Orin', 'Tala', 'Nadir', 'Cinder']

type CreatorTab = 'identity' | 'head' | 'gear'

export function CharacterCreatorPage() {
  const { session, saveCharacter, t } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [draft, setDraft] = useState<CharacterConfig>(session.character)
  const [undoStack, setUndoStack] = useState<CharacterConfig[]>([])
  const [previewAdapter, setPreviewAdapter] = useState<'illustrated' | 'vintage' | 'cozy'>('illustrated')
  const [activeTab, setActiveTab] = useState<CreatorTab>('identity')
  const [savedToast, setSavedToast] = useState(false)

  const commitDraft = (next: CharacterConfig) => {
    setUndoStack((prev) => [...prev.slice(-14), draft])
    setDraft(next)
  }

  const updateField = <K extends keyof CharacterConfig>(key: K, value: CharacterConfig[K]) => {
    commitDraft({ ...draft, [key]: value })
  }

  const handleUndo = () => {
    if (undoStack.length === 0) return
    const previous = undoStack[undoStack.length - 1]
    setUndoStack((prev) => prev.slice(0, -1))
    setDraft(previous)
  }

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]
    commitDraft({
      name: pick(DEMO_NAMES),
      bodyType: pick(BODY_TYPES).id,
      face: pick(FACES).id,
      hairstyle: pick(HAIRSTYLES).id,
      hairColor: pick(HAIR_COLORS).hex,
      skinTone: pick(SKIN_TONES).hex,
      eyes: pick(EYES).id,
      outfit: pick(OUTFITS).id,
      accessory: pick(ACCESSORIES).id,
    })
  }

  const handleReset = () => {
    commitDraft(DEFAULT_CHARACTER)
  }

  const handleConfirm = () => {
    const cleanName = draft.name.trim() || 'Wanderer'
    saveCharacter({ ...draft, name: cleanName })
    setSavedToast(true)
    const nextUrl = searchParams.get('next')
    window.setTimeout(() => {
      navigate(nextUrl || '/profile')
    }, 380)
  }

  return (
    <div className="min-h-screen pt-20 pb-14 max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10">
      {/* Studio Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-8 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge tone="accent">{t.creator.badge}</Badge>
            <span className="text-xs text-[var(--text-muted)]">
              {t.creator.subtitle}
            </span>
          </div>
          <h1 className="font-display font-medium text-3xl sm:text-4xl text-[var(--text-primary)] tracking-tight">
            {t.creator.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            iconLeft={<Undo2 className="w-3.5 h-3.5" />}
          >
            {t.creator.undo}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRandomize}
            iconLeft={<Dices className="w-3.5 h-3.5 text-[var(--accent)]" />}
          >
            {t.creator.randomize}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
          >
            {t.creator.reset}
          </Button>
        </div>
      </div>

      {/* Character Presets Strip */}
      <div className="mb-6">
        <span className="text-xs font-medium text-[var(--text-muted)] block mb-2.5">
          {t.creator.presetsLabel}
        </span>
        <div className="flex flex-wrap gap-2">
          {CHARACTER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => commitDraft(preset.config)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent-ink)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Forge Layout: Left/Center Stage + Right Visual Selector Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Centerpiece Character Preview Pedestal */}
        <div className="lg:col-span-6 xl:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 relative overflow-hidden">
          {/* Studio framing + Art Style Adapter Preview Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] mb-4">
            <span>2D Studio Character</span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'illustrated', label: 'Illustrated' },
                  { id: 'vintage', label: 'Vintage Print' },
                  { id: 'cozy', label: 'Cozy Pastel' },
                ] as const
              ).map((ad) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => setPreviewAdapter(ad.id)}
                  className={`px-2 py-0.5 text-[11px] rounded-md border cursor-pointer transition-colors ${
                    previewAdapter === ad.id
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {ad.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`flex items-center justify-center py-4 sm:py-6 min-h-[340px] sm:min-h-[420px] transition-all ${
              previewAdapter === 'vintage'
                ? 'sepia-[0.35] contrast-[1.06]'
                : previewAdapter === 'cozy'
                  ? 'saturate-[0.85] brightness-[1.06]'
                  : ''
            }`}
          >
            <motion.div
              key={`${draft.bodyType}-${draft.outfit}-${draft.hairstyle}-${draft.accessory}`}
              initial={{ opacity: 0.85, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22 }}
              className="w-full flex items-center justify-center"
            >
              <CharacterAvatar config={draft} size="stage" showBackdrop={true} />
            </motion.div>
          </div>

          {/* Live Nameplate & Trait Summary */}
          <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] block">
                Callsign
              </span>
              <span className="font-display font-bold text-2xl text-[var(--text-primary)]">
                {draft.name.trim() || 'Unnamed Wanderer'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="neutral">{draft.bodyType}</Badge>
              <Badge tone="neutral">{draft.outfit.replace('-', ' ')}</Badge>
              {draft.accessory !== 'none' && (
                <Badge tone="ochre">{draft.accessory.replace('-', ' ')}</Badge>
              )}
            </div>
          </div>
        </div>

        {/* Customization Controls Panel */}
        <div className="lg:col-span-6 xl:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg flex flex-col">
          {/* Category Segmented Tabs */}
          <div className="grid grid-cols-3 border-b border-[var(--border-subtle)]">
            {(
              [
                { id: 'identity', label: t.creator.tabIdentity },
                { id: 'head', label: t.creator.tabHead },
                { id: 'gear', label: t.creator.tabGear },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-3.5 text-xs font-mono-tech uppercase tracking-wider transition-colors cursor-pointer ${
                    active ? 'text-[var(--text-primary)] bg-[var(--bg-elevated)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="creator-tab-line"
                      className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <div className="p-5 sm:p-6 min-h-[400px]">
            <AnimatePresence mode="wait">
              {activeTab === 'identity' && (
                <motion.div
                  key="tab-identity"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6"
                >
                  {/* Character Name */}
                  <div>
                    <label
                      htmlFor="char-name"
                      className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2"
                    >
                      Character Name
                    </label>
                    <input
                      id="char-name"
                      type="text"
                      maxLength={22}
                      value={draft.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Enter callsign..."
                      className="w-full h-11 px-3.5 bg-[var(--bg-base)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded-lg text-sm font-display font-bold text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>

                  {/* Body Type Visual Cards */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Body Type
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {BODY_TYPES.map((bt) => {
                        const selected = draft.bodyType === bt.id
                        return (
                          <button
                            key={bt.id}
                            type="button"
                            onClick={() => updateField('bodyType', bt.id)}
                            className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                              selected
                                ? 'bg-[var(--accent)]/12 border-[var(--accent)] text-[var(--text-primary)]'
                                : 'bg-[var(--bg-base)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#F4ECE1]/35'
                            }`}
                          >
                            <div className="font-display font-bold text-sm">{bt.label}</div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{bt.desc}</div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Skin Tone Swatches */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Skin Tone
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {SKIN_TONES.map((tone) => {
                        const selected = draft.skinTone === tone.hex
                        return (
                          <button
                            key={tone.hex}
                            type="button"
                            title={tone.label}
                            aria-label={`Skin tone ${tone.label}`}
                            onClick={() => updateField('skinTone', tone.hex)}
                            className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-transform cursor-pointer ${
                              selected
                                ? 'border-[var(--accent)] scale-105'
                                : 'border-[var(--border-subtle)] hover:border-[#F4ECE1]/50'
                            }`}
                            style={{ backgroundColor: tone.hex }}
                          >
                            {selected && <Check className="w-4 h-4 text-[#121110]" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'head' && (
                <motion.div
                  key="tab-head"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6"
                >
                  {/* Face */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Face Structure
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {FACES.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => updateField('face', f.id)}
                          className={`py-2.5 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            draft.face === f.id
                              ? 'bg-[var(--accent)] text-[#121110] border-[var(--accent)] font-semibold'
                              : 'bg-[var(--bg-base)]/60 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[#F4ECE1]/35'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hairstyle */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Hairstyle
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {HAIRSTYLES.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => updateField('hairstyle', h.id)}
                          className={`py-2.5 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            draft.hairstyle === h.id
                              ? 'bg-[#F4ECE1] text-[#121110] border-[#F4ECE1] font-semibold'
                              : 'bg-[var(--bg-base)]/60 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[#F4ECE1]/35'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hair Color */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Hair Color
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {HAIR_COLORS.map((c) => {
                        const selected = draft.hairColor === c.hex
                        return (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.label}
                            aria-label={`Hair color ${c.label}`}
                            onClick={() => updateField('hairColor', c.hex)}
                            className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-transform cursor-pointer ${
                              selected
                                ? 'border-[var(--accent)] scale-105'
                                : 'border-[var(--border-subtle)] hover:border-[#F4ECE1]/50'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {selected && (
                              <Check
                                className={`w-4 h-4 ${
                                  c.hex === '#C7C3BA' ? 'text-[#121110]' : 'text-[var(--text-primary)]'
                                }`}
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Eyes */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Eyes
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {EYES.map((eye) => (
                        <button
                          key={eye.id}
                          type="button"
                          onClick={() => updateField('eyes', eye.id)}
                          className={`py-2.5 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            draft.eyes === eye.id
                              ? 'bg-[var(--accent)] text-[#121110] border-[var(--accent)] font-semibold'
                              : 'bg-[var(--bg-base)]/60 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[#F4ECE1]/35'
                          }`}
                        >
                          {eye.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'gear' && (
                <motion.div
                  key="tab-gear"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6"
                >
                  {/* Outfit */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Outfit Preset
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {OUTFITS.map((o) => {
                        const selected = draft.outfit === o.id
                        return (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => updateField('outfit', o.id)}
                            className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[var(--accent)]/12 border-[var(--accent)] text-[var(--text-primary)]'
                                : 'bg-[var(--bg-base)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#F4ECE1]/35'
                            }`}
                          >
                            <div className="font-display font-bold text-sm">{o.label}</div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{o.desc}</div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Accessories */}
                  <div>
                    <span className="block text-[11px] font-mono-tech uppercase tracking-widest text-[var(--text-muted)] mb-2.5">
                      Accessories
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {ACCESSORIES.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => updateField('accessory', acc.id)}
                          className={`py-2.5 px-3 text-xs text-left font-medium rounded-lg border transition-colors cursor-pointer ${
                            draft.accessory === acc.id
                              ? 'bg-[#F4ECE1] text-[#121110] border-[#F4ECE1] font-semibold'
                              : 'bg-[var(--bg-base)]/60 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[#F4ECE1]/35'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Confirm Action Bar */}
          <div className="p-5 sm:p-6 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col gap-3">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleConfirm}
              iconLeft={savedToast ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            >
              {savedToast ? t.creator.confirmed : t.creator.confirm}
            </Button>
            <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-faint)]">
              <Shield className="w-3.5 h-3.5" />
              <span>{t.creator.localNote}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
