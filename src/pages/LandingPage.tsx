import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react'
import { GAMES } from '../data/games'
import { useApp } from '../context/AppContext'
import { GameCard } from '../components/game/GameCard'
import { NetflixGenreRows } from '../components/game/NetflixGenreRows'
import { IndieDivider } from '../components/illustrations/IndieDividers'
import { QuboMascot } from '../components/mascot/QuboMascot'
import {
  DrawnUnderline,
  PushPin,
  StickyNote,
} from '../components/sketchbook/SketchbookProps'

// Strictly disjoint game slices — NO game ever appears twice on the Landing Page
const TRENDING_GAMES = GAMES.filter((g) => g.featuredIn === 'trending')
const NEW_RELEASES = GAMES.filter((g) => g.featuredIn === 'new')
const SHOWN_ABOVE_IDS = [...TRENDING_GAMES, ...NEW_RELEASES].map((g) => g.id)
const REMAINING_GAMES = GAMES.filter((g) => !SHOWN_ABOVE_IDS.includes(g.id))

export function LandingPage() {
  const { language, t } = useApp()
  const [parallax, setParallax] = useState({ x: 0, y: 0 })

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setParallax({ x: nx, y: ny })
  }

  return (
    <div className="min-h-screen doodle-bg">
      {/* ================= COMPACT HANDMADE NOTEBOOK HERO (Zero duplicate game cards) ================= */}
      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
        className="relative pt-24 pb-10 sm:pt-28 sm:pb-12 notebook-bg border-b-[2.5px] border-[var(--border-strong)] overflow-hidden"
      >
        <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-8 pl-3 sm:pl-6 lg:pl-8"
            >
              <span className="font-hand text-[20px] sm:text-[24px] font-bold text-[var(--accent)] block mb-1.5">
                {language === 'vi'
                  ? 'xin chào! ghé bàn làm game của QAStudio'
                  : 'xin chào! welcome to our indie desk'}
              </span>

              <h1 className="font-display font-bold text-3xl sm:text-5xl xl:text-[58px] text-[var(--text-primary)] leading-[1.12] tracking-[-0.015em]">
                {language === 'vi'
                  ? 'Thế giới game vẽ tay, chơi ngay trên web.'
                  : 'Handmade indie worlds, playable right here.'}
              </h1>

              <DrawnUnderline className="mt-1 mb-4" />

              <p className="text-[15px] sm:text-base text-[var(--text-secondary)] max-w-xl leading-[1.68] mb-6">
                {language === 'vi'
                  ? 'Di chuột vào bất kỳ tựa game nào để xem trước trailer, nhấp để mở và chơi trực tiếp ngay trên trình duyệt — không cần tải về.'
                  : 'Hover any game card to preview gameplay, click straight into the page, and play directly inside your browser—zero downloads.'}
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  to="/explore"
                  className="ink-btn inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-bold"
                >
                  <Compass className="w-4 h-4" />
                  <span>{t.nav.explore}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>

            {/* Right Parallax Mascot Desk Emblem (No repeated copy or game cards) */}
            <div className="lg:col-span-4 hidden lg:flex items-center justify-center">
              <div
                style={{
                  transform: `translate(${parallax.x * 12}px, ${parallax.y * -10}px) rotate(3deg)`,
                }}
                className="relative ink-card p-6 bg-[var(--bg-surface)] transition-transform duration-200 ease-out flex flex-col items-center text-center max-w-[260px]"
              >
                <div className="die-cut-sticker mb-2">
                  <QuboMascot mood="holding-gamepad" size="lg" />
                </div>
                <span className="font-hand text-xl font-bold text-[var(--text-primary)]">
                  Pip · QAStudio
                </span>
                <span className="font-pixel text-base text-[var(--accent)] mt-0.5">
                  {GAMES.length} {GAMES.length === 1 ? 'INDIE WORLD' : 'INDIE WORLDS'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 1. TRENDING / RELEASED — CORKBOARD ================= */}
      {TRENDING_GAMES.length > 0 && (
        <section className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-12 pb-6">
          <div className="relative corkboard-surface rounded-2xl border-[3px] border-[#26201b] shadow-[6px_7px_0_#26201b] px-5 pb-6 pt-9 sm:p-7">
            <PushPin color="#e05a38" className="absolute top-3 left-4" />
            <PushPin color="#3465a4" className="absolute top-3 right-4" />

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div className="inline-block bg-[var(--bg-surface)] border-2 border-[#26201b] shadow-[3px_4px_0_#26201b] px-4 py-2 rounded-xl -rotate-1">
                <h2 className="font-display font-bold text-2xl sm:text-[26px] text-[var(--text-primary)]">
                  {t.landing.trendingTitle}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TRENDING_GAMES.map((game, idx) => (
                <GameCard
                  key={game.id}
                  game={game}
                  rank={(idx + 1) as 1 | 2 | 3}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= 2. NEW RELEASES (Auto-hidden when empty) ================= */}
      {NEW_RELEASES.length > 0 && (
        <>
          <IndieDivider motif="arcade" />
          <section className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 pt-8">
            <div className="flex items-end justify-between gap-4 pb-4 mb-6 border-b-2 border-dashed border-[var(--border-subtle)]">
              <div className="flex items-center gap-3">
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
                  {t.landing.newTitle}
                </h2>
                <StickyNote tone="mint" className="hidden sm:inline-flex">
                  {t.landing.newEyebrow}
                </StickyNote>
              </div>
              <Link
                to="/explore?sort=newest"
                className="inline-flex items-center gap-1 font-hand text-lg font-bold text-[var(--accent)] hover:underline shrink-0"
              >
                <span>{t.landing.releaseLog}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {NEW_RELEASES.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        </>
      )}

      {/* ================= 3. EXPLORE BY GENRE — NETFLIX ROWS (Auto-hidden when empty) ================= */}
      {REMAINING_GAMES.length > 0 && (
        <>
          <IndieDivider motif="compass" />
          <section className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-4">
            <div className="pb-4 mb-6 border-b-2 border-dashed border-[var(--border-subtle)]">
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
                {t.landing.genreTitle}
              </h2>
            </div>

            <NetflixGenreRows excludeIds={SHOWN_ABOVE_IDS} />
          </section>
        </>
      )}
    </div>
  )
}
