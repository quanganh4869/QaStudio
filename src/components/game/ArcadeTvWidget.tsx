import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Gamepad2, Tv } from 'lucide-react'
import { GAMES } from '../../data/games'
import { useApp } from '../../context/AppContext'
import { InlinePlayableGame } from './InlinePlayableGame'
import { MaskingTape, StickyNote } from '../sketchbook/SketchbookProps'

const ARCADE_PLAYLIST = GAMES.filter((g) => g.status === 'playable').slice(0, 5)

/**
 * QAStudio Arcade TV — Upgrades Teu Studio's "Chairman TV" video widget into a LIVE PLAYABLE
 * indie desk console right on the homepage! Pick any cartridge on the right & play instantly.
 */
export function ArcadeTvWidget() {
  const { language, localizeGame, localizeGenre } = useApp()
  const [selectedId, setSelectedId] = useState(ARCADE_PLAYLIST[0].id)

  const activeGame = ARCADE_PLAYLIST.find((g) => g.id === selectedId) ?? ARCADE_PLAYLIST[0]

  return (
    <section className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 sm:pt-18">
      <div className="relative ink-card p-5 sm:p-8 bg-[var(--bg-surface)]">
        <MaskingTape className="absolute -top-2.5 left-10" rotate="-3deg" />
        <MaskingTape className="absolute -top-2.5 right-12 hidden sm:inline-block" rotate="4deg" />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b-2 border-dashed border-[var(--border-subtle)]">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <StickyNote tone="mustard">
                <Tv className="w-3.5 h-3.5" />
                <span>QAStudio Arcade TV</span>
              </StickyNote>
              <span className="font-pixel text-lg text-[var(--accent)]">
                &gt; PLAYABLE RIGHT HERE _
              </span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
              {language === 'vi'
                ? 'Chọn băng game & chơi thử ngay trên trang chủ'
                : 'Pick a cartridge & play right inside the page'}
            </h2>
          </div>

          <Link
            to={`/game/${activeGame.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-hand font-bold text-[var(--accent)] hover:underline shrink-0"
          >
            <span>
              {language === 'vi' ? `Xem hồ sơ ${activeGame.title}` : `Open ${activeGame.title} page`}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Interactive Desk Console Split: Left Playable Screen + Right Cartridge Playlist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <InlinePlayableGame key={activeGame.id} game={activeGame} />
          </div>

          <div className="lg:col-span-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)] px-1">
              <span className="inline-flex items-center gap-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{language === 'vi' ? 'Danh sách băng chơi thử' : 'Instant Play Cartridges'}</span>
              </span>
              <span className="font-pixel text-base">{ARCADE_PLAYLIST.length} CARTS</span>
            </div>

            <div className="space-y-2.5">
              {ARCADE_PLAYLIST.map((game) => {
                const isSelected = game.id === activeGame.id
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => setSelectedId(game.id)}
                    className={`w-full text-left p-2.5 rounded-xl border-2 transition-all flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-ochre)] text-[#26201b] border-[#26201b] shadow-[3px_4px_0_#26201b] -translate-y-0.5'
                        : 'bg-[var(--bg-base)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <img
                      src={game.thumbnail}
                      alt={game.title}
                      className="w-16 aspect-[16/9] object-cover rounded-lg border-2 border-[#26201b] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-sm truncate">{game.title}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? 'text-[#26201b]/80' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {localizeGenre(game.genre)} · {localizeGame(game).subtitle}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
