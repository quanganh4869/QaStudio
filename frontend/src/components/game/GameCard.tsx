import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown, Play, Square, VolumeX } from 'lucide-react'
import type { Game } from '../../types'
import { usePreview } from '../../context/PreviewContext'
import { useApp } from '../../context/AppContext'
import { GameplayPreviewCanvas } from './GameplayPreviewCanvas'

interface GameCardProps {
  game: Game
  variant?: 'default' | 'featured' | 'compact'
  rank?: 1 | 2 | 3
}

/**
 * Clean Handmade Polaroid GameCard:
 * - Zero Play button or arrow icon clutter over the artwork.
 * - Hover (460ms) smoothly crossfades into muted live gameplay trailer preview.
 * - Click anywhere on the card navigates directly to the game page to play.
 */
export function GameCard({ game, rank }: GameCardProps) {
  const { activePreviewId, schedulePreview, activatePreviewImmediate, stopPreview } = usePreview()
  const { t, catalog, localizeGame, localizeGenre } = useApp()
  const displayTitle = localizeGame(game).title
  const [progress, setProgress] = useState(0)

  const canPreview = catalog?.flags.enable_hover_preview !== false && Boolean(game.previewVideoUrl && game.previewTheme)
  const isPreviewing = canPreview && activePreviewId === game.id

  const handleMouseEnter = () => {
    if (!canPreview) return
    schedulePreview(game.id, 460)
  }

  const handleMouseLeave = () => {
    stopPreview(game.id)
    setProgress(0)
  }

  const handleMobilePreviewToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!canPreview) return
    activatePreviewImmediate(game.id)
  }

  const rankStyles: Record<1 | 2 | 3, string> = {
    1: 'bg-[#f2b94b] text-[#26201b]',
    2: 'bg-[#e8dfd1] text-[#26201b]',
    3: 'bg-[#e07a52] text-[#fcf8ef]',
  }

  return (
    <article
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative flex flex-col ink-card ink-card-hover p-2.5"
    >
      {rank && (
        <div
          className={`absolute -top-2.5 -left-2 z-20 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border-2 border-[#26201b] shadow-[2px_3px_0_#26201b] font-display font-bold text-xs tracking-wide -rotate-3 pointer-events-none ${rankStyles[rank]}`}
        >
          {rank === 1 && <Crown className="w-3.5 h-3.5 fill-current" />}
          <span>TOP {rank}</span>
        </div>
      )}
      <Link
        to={`/game/${game.slug}`}
        className="block focus-visible:outline-none"
      >
        {/* Aspect-locked 16:9 Polaroid Media Frame — zero size shift on hover */}
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#181412] border-2 border-[var(--border-strong)]">
          <img
            src={game.thumbnail}
            alt={displayTitle}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-500 ease-out will-change-transform ${
              isPreviewing ? 'scale-[1.03] opacity-20' : 'group-hover:scale-[1.03] opacity-100'
            }`}
          />

          {/* Smooth Crossfade Live Trailer Preview */}
          {canPreview && game.previewTheme && (
            <div
              className={`absolute inset-0 transition-opacity duration-300 pointer-events-none ${
                isPreviewing ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {isPreviewing && (
                <GameplayPreviewCanvas
                  theme={game.previewTheme}
                  videoUrl={game.previewVideoUrl}
                  isActive={isPreviewing}
                  onProgress={setProgress}
                  onFallbackError={handleMouseLeave}
                />
              )}
            </div>
          )}

          {/* Only show release date pill for upcoming titles */}
          {game.status === 'upcoming' && !isPreviewing && (
            <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 text-[11px] font-bold bg-[#181412]/88 text-[#f2b94b] border border-[#f2b94b]/45 rounded-md pointer-events-none">
              {game.releaseDate}
            </span>
          )}

          {/* Subtle muted indicator only while preview is playing */}
          {isPreviewing && (
            <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#181412]/85 border border-[#f6eedd]/20 text-[10px] font-medium text-[#f6eedd] pointer-events-none">
              <VolumeX className="w-3 h-3 text-[#e05a38]" />
              <span>{t.landing.muted}</span>
            </div>
          )}

          {/* Touch-only Preview toggle for mobile (no hover on phones) */}
          {canPreview && (
            <button
              type="button"
              onClick={handleMobilePreviewToggle}
              aria-label={
                isPreviewing
                  ? `${t.landing.stop} ${game.title}`
                  : `${t.landing.preview} ${game.title}`
              }
              className="md:hidden absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#181412]/90 border border-[#f6eedd]/25 text-[11px] font-semibold text-[#f6eedd] cursor-pointer"
            >
              {isPreviewing ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current text-[#e05a38]" />
                  <span>{t.landing.stop}</span>
                </>
              ) : (
                <>
                  <Play className="w-2.5 h-2.5 fill-current text-[#e05a38]" />
                  <span>{t.landing.preview}</span>
                </>
              )}
            </button>
          )}

          {/* Thin Preview Progress Bar */}
          <div
            className={`absolute bottom-0 inset-x-0 h-[3px] bg-[#f6eedd]/20 transition-opacity duration-200 ${
              isPreviewing ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div
              className="h-full bg-[#e05a38]"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>

        {/* Minimal Polaroid Caption — Title + Primary Genre only */}
        <div className="pt-3 px-1 pb-0.5 flex items-baseline justify-between gap-3">
          <h3 className="font-display font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate text-[16px] leading-snug">
            {displayTitle}
          </h3>
          <span className="shrink-0 font-hand text-[16px] leading-none font-bold text-[var(--accent-blue)]">
            {localizeGenre(game.genre)}
          </span>
        </div>
      </Link>
    </article>
  )
}
