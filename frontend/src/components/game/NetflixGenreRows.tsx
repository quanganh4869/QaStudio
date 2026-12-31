import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { GENRES } from '../../data/games'
import type { Game, GameGenre } from '../../types'
import { useApp } from '../../context/AppContext'
import { GameCard } from './GameCard'

interface GenreRowProps {
  title: string
  genreLink: string
  games: Game[]
  exploreLabel: string
}

function NetflixRow({ title, genreLink, games, exploreLabel }: GenreRowProps) {
  const rowRef = useRef<HTMLDivElement | null>(null)

  const scrollRow = (dir: -1 | 1) => {
    const el = rowRef.current
    if (!el) return
    el.scrollBy({ left: dir * 420, behavior: 'smooth' })
  }

  if (games.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <Link
          to={genreLink}
          className="group/title inline-flex items-baseline gap-2.5 text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
        >
          <h3 className="font-display font-bold text-xl sm:text-[22px] tracking-tight">
            {title}
          </h3>
          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--accent)] opacity-85 group-hover/title:opacity-100 group-hover/title:translate-x-0.5 transition-all">
            <span>{exploreLabel}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        {games.length > 3 && (
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollRow(-1)}
              aria-label={`Scroll ${title} left`}
              className="ink-btn w-8 h-8 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRow(1)}
              aria-label={`Scroll ${title} right`}
              className="ink-btn w-8 h-8 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={rowRef}
        className="flex gap-5 overflow-x-auto no-scrollbar pb-3 snap-x snap-mandatory scroll-smooth"
      >
        {games.map((game) => (
          <div
            key={game.id}
            className="snap-start shrink-0 w-[82vw] sm:w-[340px] lg:w-[380px]"
          >
            <GameCard game={game} />
          </div>
        ))}
      </div>
    </div>
  )
}

interface NetflixGenreRowsProps {
  /** Game IDs already shown higher on the Landing Page — excluded in "All" mode so zero games repeat on the page */
  excludeIds?: string[]
}

export function NetflixGenreRows({ excludeIds = [] }: NetflixGenreRowsProps) {
  const { games } = useApp()
  const { t, localizeGenre } = useApp()
  const [activeGenre, setActiveGenre] = useState<GameGenre | 'All'>('All')

  // Remaining games not shown above — strictly zero duplicate titles on the Landing Page
  const remainingGames = games.filter((g) => !excludeIds.includes(g.id))

  const curatedRows: { id: string; title: string; link: string; games: Game[] }[] = [
    {
      id: 'adventure-strategy-row',
      title: `${localizeGenre('Adventure')} & ${localizeGenre('Strategy')}`,
      link: '/explore?genre=Adventure',
      games: remainingGames.filter((g) => g.genre === 'Adventure' || g.genre === 'Strategy'),
    },
    {
      id: 'action-racing-survival-row',
      title: `${localizeGenre('Action')}, ${localizeGenre('Racing')} & ${localizeGenre('Survival')}`,
      link: '/explore?genre=Action',
      games: remainingGames.filter(
        (g) => g.genre === 'Action' || g.genre === 'Racing' || g.genre === 'Survival' || g.genre === 'Experimental'
      ),
    },
  ].filter((r) => r.games.length > 0)

  const activeGenreGames =
    activeGenre === 'All' ? [] : games.filter((g) => g.genre === activeGenre)

  return (
    <div className="space-y-8">
      {/* Netflix-style Genre Pill Bar */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Genres">
        <button
          type="button"
          role="tab"
          aria-selected={activeGenre === 'All'}
          onClick={() => setActiveGenre('All')}
          className={`px-3.5 py-1.5 text-xs font-bold rounded-full border-2 transition-all cursor-pointer ${
            activeGenre === 'All'
              ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[#26201b] shadow-[2px_2px_0_#26201b]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t.explore.allGenres}
        </button>
        {GENRES.map((genre) => {
          const selected = activeGenre === genre
          return (
            <button
              key={genre}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveGenre(genre)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-full border-2 transition-all cursor-pointer ${
                selected
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[#26201b] shadow-[2px_2px_0_#26201b]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {localizeGenre(genre)}
            </button>
          )
        })}
      </div>

      {activeGenre === 'All' ? (
        <div className="space-y-10">
          {curatedRows.map((row) => (
            <NetflixRow
              key={row.id}
              title={row.title}
              genreLink={row.link}
              games={row.games}
              exploreLabel={t.landing.exploreAll}
            />
          ))}
        </div>
      ) : (
        <NetflixRow
          title={localizeGenre(activeGenre)}
          genreLink={`/explore?genre=${encodeURIComponent(activeGenre)}`}
          games={activeGenreGames}
          exploreLabel={t.landing.exploreAll}
        />
      )}
    </div>
  )
}
