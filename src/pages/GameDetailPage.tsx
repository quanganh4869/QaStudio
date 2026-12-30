import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Gamepad2,
  Heart,
  History,
  Lightbulb,
  Maximize2,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react'
import { GAMES, getGameBySlug } from '../data/games'
import { daNang } from '../data/daNang'
import { chieuNayDaBong } from '../data/chieuNayDaBong'
import { useApp } from '../context/AppContext'
import { Badge, Button, EmptyState } from '../components/ui/Primitives'
import { GameCard } from '../components/game/GameCard'
import { ControlsVisualGuide } from '../components/game/ControlsVisualGuide'
import { InlinePlayableGame } from '../components/game/InlinePlayableGame'
import { MaskingTape } from '../components/sketchbook/SketchbookProps'

/**
 * Tight, Zero-Duplication Game Detail Page:
 * - Every piece of information (title, cover art, genre, version, description, tips) appears ONCE.
 * - Top stage IS the playable game viewport + unified specs sidebar (no redundant hero banner above another play box).
 * - Gallery automatically excludes images already used as the cover art.
 */
export function GameDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const {
    language,
    session,
    t,
    localizeGame,
    localizeGenre,
    localizeMood,
    localizeDifficulty,
    openAuthModal,
    toggleFavorite,
  } = useApp()

  const game =
    slug === 'da-nang-3586'
      ? daNang(language === 'vi')
      : slug === 'chieu-nay-da-bong'
        ? chieuNayDaBong(language === 'vi')
        : slug
          ? getGameBySlug(slug)
          : undefined
  const [galleryIndex, setGalleryIndex] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [spoilerRevealed, setSpoilerRevealed] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setGalleryIndex(0)
    setLightboxIndex(null)
    setSpoilerRevealed(false)
  }, [slug])

  // Only show gallery images that are NOT identical to the main hero/cover image
  const extraShots = game
    ? game.screenshots.filter((s) => s.src !== game.heroArt)
    : []

  useEffect(() => {
    if (lightboxIndex === null || extraShots.length === 0) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % extraShots.length))
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + extraShots.length) % extraShots.length
        )
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [lightboxIndex, extraShots.length])

  if (!game) {
    return (
      <div className="min-h-screen pt-28 max-w-2xl mx-auto px-4">
        <EmptyState
          mascotMood="searching"
          title={t.detail.notFoundTitle}
          description={t.detail.notFoundDesc}
          action={
            <Link to="/explore">
              <Button variant="primary">{t.detail.returnExplore}</Button>
            </Link>
          }
        />
      </div>
    )
  }

  const isFavorite = session.isAuthenticated && session.favorites.includes(game.id)
  const localized = localizeGame(game)

  const handleOpenTheater = () => {
    if (game.status === 'upcoming') return
    if (!session.isAuthenticated) {
      openAuthModal({
        pendingRedirect: `/play/${game.slug}`,
        reason: `Sign in to play ${game.title} with your QAStudio player identity.`,
      })
      return
    }
    if (!session.hasCharacter) {
      navigate(`/character-creator?next=/play/${game.slug}`)
      return
    }
    navigate(`/play/${game.slug}`)
  }

  const relatedGames = GAMES.filter((g) => g.id !== game.id && g.status === 'playable')
    .sort((a, b) => {
      const score = (x: typeof a) =>
        (x.genre === game.genre ? 3 : 0) +
        (x.artStyle === game.artStyle ? 2 : 0) +
        x.moods.filter((m) => game.moods.includes(m)).length
      return score(b) - score(a)
    })
    .slice(0, 3)

  const renderDeviceIcon = (device: string) => {
    if (device === 'Desktop') return <Monitor className="w-3.5 h-3.5" />
    if (device === 'Tablet') return <Tablet className="w-3.5 h-3.5" />
    if (device === 'Touch') return <Smartphone className="w-3.5 h-3.5" />
    return <Gamepad2 className="w-3.5 h-3.5" />
  }

  return (
    <div className="min-h-screen pt-22 pb-16 doodle-bg">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        {/* ================= 1. COMPACT TITLE BAR (Title appears ONCE on the page) ================= */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b-2 border-dashed border-[var(--border-subtle)]">
          <div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 font-hand text-base font-bold text-[var(--accent)] hover:underline mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.detail.backCatalog}</span>
            </Link>
            <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[46px] text-[var(--text-primary)] leading-tight">
              {game.title}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-1 max-w-2xl">
              {localized.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {game.status === 'playable' && !game.runtime && (
              <Button
                variant="primary"
                size="md"
                onClick={handleOpenTheater}
                iconLeft={<Maximize2 className="w-4 h-4" />}
              >
                {language === 'vi' ? 'Chơi toàn màn hình' : 'Fullscreen Theater'}
              </Button>
            )}
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                if (!session.isAuthenticated) {
                  openAuthModal({
                    reason: 'Sign in to save favorites to your QAStudio player profile.',
                  })
                  return
                }
                toggleFavorite(game.id)
              }}
              iconLeft={
                <Heart
                  className={`w-4 h-4 ${isFavorite ? 'fill-[#e05a38] text-[#e05a38]' : ''}`}
                />
              }
            >
              {isFavorite ? t.detail.saved : t.detail.favorite}
            </Button>
          </div>
        </header>

        {/* ================= 2. PLAYABLE STAGE + SINGLE SPECS SIDEBAR ================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Direct Playable Game Viewport */}
          <div className="lg:col-span-8">
            <div className="relative ink-card p-3 sm:p-4">
              <MaskingTape className="absolute -top-2.5 left-10" rotate="-2deg" />
              {game.status === 'playable' ? (
                <InlinePlayableGame game={game} />
              ) : (
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border-2 border-[#26201b] bg-[#181412]">
                  <img
                    src={game.heroArt}
                    alt={game.title}
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute bottom-4 left-4 px-3.5 py-1.5 rounded-lg bg-[#f2b94b] text-[#26201b] border-2 border-[#26201b] font-bold text-xs">
                    {t.detail.inDev} · {game.releaseDate}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Single Technical Dossier (No metadata repeated elsewhere) */}
          <aside className="lg:col-span-4 ink-card p-5 space-y-5">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)] pb-2 border-b-2 border-dashed border-[var(--border-subtle)]">
              {t.detail.dossierTitle}
            </h2>
            <dl className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm">
              {[
                { k: t.detail.studio, v: game.studio },
                { k: t.detail.genre, v: localizeGenre(game.genre) },
                { k: t.detail.artStyle, v: game.artStyle },
                { k: t.detail.release, v: `${game.releaseDate} (${game.version})` },
                { k: t.detail.difficulty, v: localizeDifficulty(game.difficulty) },
                { k: t.detail.sessionLength, v: game.durationNote },
                { k: t.detail.languages, v: game.languages.join(', ') },
              ].map((row) => (
                <div key={row.k} className="py-2 flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">{row.k}</dt>
                  <dd className="text-[var(--text-primary)] font-semibold text-right">{row.v}</dd>
                </div>
              ))}
            </dl>

            <div>
              <span className="block text-xs font-bold text-[var(--text-muted)] mb-2">
                {t.detail.devices}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {game.devices.map((dev) => (
                  <span
                    key={dev}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-secondary)]"
                  >
                    {renderDeviceIcon(dev)}
                    <span>{dev}</span>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[var(--text-muted)] mb-2">
                {t.detail.moodExperience}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {game.moods.map((m) => (
                  <Link
                    key={m}
                    to={`/explore?mood=${encodeURIComponent(m)}`}
                    className="px-2.5 py-1 text-xs font-medium rounded-full bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {localizeMood(m)}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </section>

        {/* ================= 3. ABOUT + HOW TO PLAY + CONTROLS (Focused, Zero Fluff) ================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* About & Quick How-To */}
          <div className="lg:col-span-6 ink-card p-6 space-y-5">
            <div>
              <h2 className="font-display font-bold text-xl text-[var(--text-primary)] mb-2.5">
                {t.detail.overview}
              </h2>
              <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                {game.fullDescription.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>

            {game.howToPlay.length > 0 && (
              <div className="pt-4 border-t-2 border-dashed border-[var(--border-subtle)]">
                <h3 className="font-display font-bold text-base text-[var(--text-primary)] mb-3">
                  {t.detail.howToPlay}
                </h3>
                <ul className="space-y-2.5 text-sm">
                  {game.howToPlay.map((step) => (
                    <li key={step.title} className="text-[var(--text-secondary)] leading-relaxed">
                      <strong className="text-[var(--text-primary)]">{step.title}:</strong> {step.detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Interactive Controls Guide */}
          <div className="lg:col-span-6 ink-card p-6">
            <h2 className="font-display font-bold text-xl text-[var(--text-primary)] mb-4">
              {t.detail.controlsGuide}
            </h2>
            <ControlsVisualGuide game={game} />
          </div>
        </section>

        {/* ================= 4. SCREENSHOT CAROUSEL (1 large image + Prev/Next) ================= */}
        {extraShots.length > 0 && (() => {
          const activeIdx = galleryIndex % extraShots.length
          const currentShot = extraShots[activeIdx]
          const goPrev = () =>
            setGalleryIndex((i) => (i - 1 + extraShots.length) % extraShots.length)
          const goNext = () => setGalleryIndex((i) => (i + 1) % extraShots.length)

          return (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">
                  {t.detail.visualArchive}
                </h2>
                <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                  {activeIdx + 1} / {extraShots.length}
                </span>
              </div>

              <div className="ink-card p-3 sm:p-4 space-y-3">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border-2 border-[#26201b] bg-[#181412] group">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(activeIdx)}
                    className="block w-full h-full cursor-zoom-in focus-visible:outline-none"
                    aria-label={`View ${currentShot.caption} fullscreen`}
                  >
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={currentShot.id}
                        src={currentShot.src}
                        alt={currentShot.caption}
                        initial={{ opacity: 0, scale: 1.015 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="w-full h-full object-cover"
                      />
                    </AnimatePresence>
                  </button>

                  <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-bold rounded-md bg-[#181412]/85 text-[#f6eedd] capitalize pointer-events-none">
                    {currentShot.kind === 'concept' ? 'Concept Art' : currentShot.kind}
                  </span>

                  {extraShots.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label={language === 'vi' ? 'Ảnh trước' : 'Previous image'}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#181412]/80 hover:bg-[#181412] border border-[#f6eedd]/25 text-[#f6eedd] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label={language === 'vi' ? 'Ảnh tiếp theo' : 'Next image'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#181412]/80 hover:bg-[#181412] border border-[#f6eedd]/25 text-[#f6eedd] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Caption + Quick Thumbnail Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    {currentShot.caption}
                  </span>

                  {extraShots.length > 1 && (
                    <div className="flex items-center gap-2">
                      {extraShots.map((shot, idx) => {
                        const selected = idx === activeIdx
                        return (
                          <button
                            key={shot.id}
                            type="button"
                            onClick={() => setGalleryIndex(idx)}
                            aria-label={`${shot.caption} (${idx + 1})`}
                            className={`relative w-16 aspect-[16/9] rounded-md overflow-hidden border-2 transition-all cursor-pointer ${
                              selected
                                ? 'border-[var(--accent)] opacity-100 scale-105'
                                : 'border-[var(--border-subtle)] opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={shot.src}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )
        })()}

        {/* ================= 5. TIPS & CHANGELOG (Compact row, auto-hidden if empty) ================= */}
        {(game.tips || (game.changelog && game.changelog.length > 0)) && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {game.tips && (
              <div className="ink-card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
                  <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                    {t.detail.tipsTricks}
                  </h2>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-secondary)] list-disc list-inside leading-relaxed">
                  {game.tips.beginner.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                  {game.tips.advanced.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
                {game.tips.spoilerTip && (
                  <div className="pt-2 border-t border-dashed border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-muted)]">
                      {spoilerRevealed ? game.tips.spoilerTip : t.detail.spoilerHidden}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSpoilerRevealed((v) => !v)}
                      iconLeft={spoilerRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    >
                      {spoilerRevealed ? t.detail.hideTip : t.detail.revealTip}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {game.changelog && game.changelog.length > 0 && (
              <div className="ink-card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[var(--accent-blue)]" />
                  <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                    {t.detail.changelogTitle}
                  </h2>
                </div>
                <div className="space-y-3">
                  {game.changelog.map((entry) => (
                    <div key={entry.version} className="text-xs sm:text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge tone="accent">{entry.version}</Badge>
                        <span className="text-xs text-[var(--text-muted)]">{entry.date}</span>
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
                        {entry.notes.map((n) => (
                          <li key={n}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================= 6. RELATED WORLDS (Auto-hidden when empty) ================= */}
        {relatedGames.length > 0 && (
          <section className="pt-8 border-t-2 border-dashed border-[var(--border-subtle)]">
            <h2 className="font-display font-bold text-2xl text-[var(--text-primary)] mb-5">
              {t.detail.relatedWorlds}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedGames.map((rel) => (
                <GameCard key={rel.id} game={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && extraShots[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0d0c0b]/95 flex flex-col items-center justify-center p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label="Screenshot gallery lightbox"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-5 right-5 p-2 text-[#e6ddd0] hover:text-white bg-[#211d1a] border border-white/20 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative w-full max-w-5xl flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              {extraShots.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + extraShots.length) % extraShots.length)
                  }
                  aria-label="Previous screenshot"
                  className="hidden sm:inline-flex p-2.5 bg-[#211d1a] border border-white/20 text-white rounded-lg cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <div className="w-full flex-1 max-w-4xl">
                <img
                  src={extraShots[lightboxIndex].src}
                  alt={extraShots[lightboxIndex].caption}
                  className="w-full max-h-[68vh] sm:max-h-[74vh] object-contain rounded-xl border border-white/20 bg-[#121110]"
                />
                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#d4c8b8]">
                  <span className="truncate">{extraShots[lightboxIndex].caption}</span>
                  <span className="shrink-0">
                    {lightboxIndex + 1} / {extraShots.length}
                  </span>
                </div>
                {extraShots.length > 1 && (
                  <div className="flex sm:hidden items-center justify-center gap-3 mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex - 1 + extraShots.length) % extraShots.length)
                      }
                      aria-label="Previous screenshot"
                      className="p-2 bg-[#211d1a] border border-white/20 text-white rounded-lg cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex((lightboxIndex + 1) % extraShots.length)}
                      aria-label="Next screenshot"
                      className="p-2 bg-[#211d1a] border border-white/20 text-white rounded-lg cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
              {extraShots.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % extraShots.length)}
                  aria-label="Next screenshot"
                  className="hidden sm:inline-flex p-2.5 bg-[#211d1a] border border-white/20 text-white rounded-lg cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
