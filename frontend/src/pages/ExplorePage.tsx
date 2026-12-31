import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  ChevronDown,
  Filter,
  LayoutGrid,
  List,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { ART_STYLES, GENRES, MOODS } from '../data/games'
import { useApp } from '../context/AppContext'
import type {
  GameArtStyle,
  GameDifficulty,
  GameGenre,
  GameMood,
  InputMethod,
  PlaytimeBucket,
} from '../types'
import { GameCard } from '../components/game/GameCard'
import { Badge, Button, EmptyState, GameCardSkeleton } from '../components/ui/Primitives'

type SortOption = 'featured' | 'newest' | 'az' | 'playable'
type ViewMode = 'grid' | 'list'

const DIFFICULTIES: GameDifficulty[] = ['Relaxed', 'Balanced', 'Challenging']
const PLAYTIMES: PlaytimeBucket[] = ['Short Session', 'Medium', 'Long Journey']
const INPUTS: InputMethod[] = ['Keyboard', 'Mouse', 'Gamepad', 'Touch']

export function ExplorePage() {
  const { games } = useApp()
  const {
    t,
    localizeGenre,
    localizeGame,
    localizeMood,
    localizeDifficulty,
    localizePlaytime,
    localizeInput,
  } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()

  const SORT_OPTIONS: { value: SortOption; label: string }[] = [
    { value: 'featured', label: t.explore.sortCurated },
    { value: 'newest', label: t.explore.sortNewest },
    { value: 'az', label: t.explore.sortAZ },
    { value: 'playable', label: t.explore.sortPlayable },
  ]

  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [selectedGenre, setSelectedGenre] = useState<GameGenre | 'All'>(
    (searchParams.get('genre') as GameGenre | null) ?? 'All'
  )
  const [selectedMood, setSelectedMood] = useState<GameMood | 'All'>(
    (searchParams.get('mood') as GameMood | null) ?? 'All'
  )
  const [selectedArtStyle, setSelectedArtStyle] = useState<GameArtStyle | 'All'>('All')
  const [selectedDifficulty, setSelectedDifficulty] = useState<GameDifficulty | 'All'>('All')
  const [selectedPlaytime, setSelectedPlaytime] = useState<PlaytimeBucket | 'All'>(
    (searchParams.get('playtime') as PlaytimeBucket | null) ?? 'All'
  )
  const [selectedInput, setSelectedInput] = useState<InputMethod | 'All'>('All')
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption | null) ?? 'featured'
  )
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [isFiltering, setIsFiltering] = useState(false)
  const sortRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '')
    setSelectedGenre((searchParams.get('genre') as GameGenre | null) ?? 'All')
    setSelectedMood((searchParams.get('mood') as GameMood | null) ?? 'All')
    setSelectedPlaytime((searchParams.get('playtime') as PlaytimeBucket | null) ?? 'All')
    setSortBy((searchParams.get('sort') as SortOption | null) ?? 'featured')
  }, [searchParams])

  const updateParams = (next: {
    q?: string
    genre?: string
    mood?: string
    playtime?: string
    sort?: string
  }) => {
    const params = new URLSearchParams(searchParams)
    const setOrDel = (key: string, val?: string, def = 'All') => {
      if (val === undefined) return
      if (val && val !== def) params.set(key, val)
      else params.delete(key)
    }
    setOrDel('q', next.q, '')
    setOrDel('genre', next.genre, 'All')
    setOrDel('mood', next.mood, 'All')
    setOrDel('playtime', next.playtime, 'All')
    setOrDel('sort', next.sort, 'featured')
    setSearchParams(params, { replace: true })
  }

  const triggerBriefTransition = () => {
    setIsFiltering(true)
    window.setTimeout(() => setIsFiltering(false), 140)
  }

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = games.filter((game) => {
      if (selectedGenre !== 'All' && game.genre !== selectedGenre) return false
      if (selectedMood !== 'All' && !game.moods.includes(selectedMood)) return false
      if (selectedArtStyle !== 'All' && game.artStyle !== selectedArtStyle) return false
      if (selectedDifficulty !== 'All' && game.difficulty !== selectedDifficulty) return false
      if (selectedPlaytime !== 'All' && game.playtimeBucket !== selectedPlaytime) return false
      if (selectedInput !== 'All' && !game.inputMethods.includes(selectedInput)) return false
      if (sortBy === 'playable' && game.status !== 'playable') return false
      if (q) {
        const loc = localizeGame(game)
        const hay =
          `${game.title} ${loc.title} ${game.studio} ${game.genre} ${game.artStyle ?? ''} ${game.moods.join(' ')} ${game.shortDescription} ${loc.shortDescription}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'az') return a.title.localeCompare(b.title)
      if (sortBy === 'newest') return b.releaseYear - a.releaseYear || a.title.localeCompare(b.title)
      return 0
    })
  }, [
    games,
    query,
    selectedGenre,
    selectedMood,
    selectedArtStyle,
    selectedDifficulty,
    selectedPlaytime,
    selectedInput,
    sortBy,
  ])

  const advancedCount = [
    selectedArtStyle !== 'All',
    selectedDifficulty !== 'All',
    selectedPlaytime !== 'All',
    selectedInput !== 'All',
  ].filter(Boolean).length

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedGenre !== 'All' ||
    selectedMood !== 'All' ||
    advancedCount > 0 ||
    sortBy !== 'featured'

  const clearFilters = () => {
    setQuery('')
    setSelectedGenre('All')
    setSelectedMood('All')
    setSelectedArtStyle('All')
    setSelectedDifficulty('All')
    setSelectedPlaytime('All')
    setSelectedInput('All')
    setSortBy('featured')
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="min-h-screen pt-24 pb-16 max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <span className="text-xs font-medium text-[var(--accent)] block mb-1">
            {t.explore.eyebrow}
          </span>
          <h1 className="font-display font-semibold text-3xl sm:text-4xl lg:text-[44px] text-[var(--text-primary)] tracking-[-0.015em] leading-tight">
            {t.explore.title}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[var(--text-muted)]">
            {t.explore.showing}{' '}
            <span className="text-[var(--text-primary)] font-semibold">{filteredGames.length}</span>{' '}
            {t.explore.of} {games.length} {t.explore.curatedTitles}
          </span>
          {/* Grid / List View Switcher */}
          <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Compact list view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="py-5 space-y-4 border-b border-[var(--border-subtle)]">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                updateParams({ q: e.target.value })
              }}
              placeholder={t.explore.searchPlaceholder}
              aria-label={t.explore.searchPlaceholder}
              className="w-full h-10 pl-9 pr-9 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  updateParams({ q: '' })
                }}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 min-w-0">
            {/* Advanced Filters Toggle */}
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className={`h-10 px-3.5 inline-flex items-center gap-2 text-[13px] font-medium rounded-xl border transition-colors cursor-pointer ${
                advancedOpen || advancedCount > 0
                  ? 'bg-[var(--accent)]/14 border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.explore.filters}{advancedCount > 0 ? ` (${advancedCount})` : ''}</span>
            </button>

            {/* Custom Sort Dropdown */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)] hidden sm:block" />
              <div ref={sortRef} className="relative">
                <button
                  type="button"
                  id="sort-select"
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  onClick={() => setSortOpen((v) => !v)}
                  className="h-10 px-3 sm:px-3.5 inline-flex items-center justify-between gap-2 sm:gap-3 min-w-[148px] sm:min-w-[172px] text-[13px] font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] rounded-xl text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span>{SORT_OPTIONS.find((o) => o.value === sortBy)?.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[var(--text-muted)] transition-transform duration-150 ${
                      sortOpen ? 'rotate-180 text-[var(--accent)]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {sortOpen && (
                    <motion.ul
                      role="listbox"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-1.5 w-52 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl p-1 shadow-2xl z-30"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const active = sortBy === opt.value
                        return (
                          <li key={opt.value}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => {
                                setSortBy(opt.value)
                                updateParams({ sort: opt.value })
                                setSortOpen(false)
                                triggerBriefTransition()
                              }}
                              className={`w-full text-left px-3 py-2 text-[13px] rounded-lg transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--text-primary)]/6'
                              }`}
                            >
                              {opt.label}
                            </button>
                          </li>
                        )
                      })}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="md"
                onClick={clearFilters}
                iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
                className="text-xs rounded-xl"
              >
                {t.explore.clear}
              </Button>
            )}
          </div>
        </div>

        {/* Genre Chips */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Genre filter">
          <button
            type="button"
            onClick={() => {
              setSelectedGenre('All')
              updateParams({ genre: 'All' })
              triggerBriefTransition()
            }}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
              selectedGenre === 'All'
                ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {t.explore.allGenres}
          </button>
          {GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setSelectedGenre(g)
                updateParams({ genre: g })
                triggerBriefTransition()
              }}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                selectedGenre === g
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              {localizeGenre(g)}
            </button>
          ))}
        </div>

        {/* Mood & Experience Chips */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Mood filter">
          <span className="text-xs font-medium text-[var(--text-muted)] mr-1">{t.explore.moodLabel}</span>
          {MOODS.map((mood) => {
            const active = selectedMood === mood
            return (
              <button
                key={mood}
                type="button"
                onClick={() => {
                  const next = active ? 'All' : mood
                  setSelectedMood(next)
                  updateParams({ mood: next })
                  triggerBriefTransition()
                }}
                className={`px-2.5 py-1 text-xs rounded-full border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--bg-base)] border-[var(--text-primary)] font-semibold'
                    : 'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {localizeMood(mood)}
              </button>
            )
          })}
        </div>

        {/* Collapsible Advanced Filters (Art Style, Difficulty, Playtime, Input) */}
        <AnimatePresence>
          {advancedOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div>
                  <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.explore.artStyle}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ART_STYLES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSelectedArtStyle(selectedArtStyle === st ? 'All' : st)}
                        className={`px-2.5 py-1 text-[11px] rounded-lg border cursor-pointer ${
                          selectedArtStyle === st
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                            : 'bg-[var(--bg-base)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.explore.difficulty}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDifficulty(selectedDifficulty === d ? 'All' : d)}
                        className={`px-2.5 py-1 text-[11px] rounded-lg border cursor-pointer ${
                          selectedDifficulty === d
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                            : 'bg-[var(--bg-base)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {localizeDifficulty(d)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.explore.sessionLength}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYTIMES.map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => {
                          const next = selectedPlaytime === pt ? 'All' : pt
                          setSelectedPlaytime(next)
                          updateParams({ playtime: next })
                        }}
                        className={`px-2.5 py-1 text-[11px] rounded-lg border cursor-pointer ${
                          selectedPlaytime === pt
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                            : 'bg-[var(--bg-base)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {localizePlaytime(pt)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.explore.inputMethod}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {INPUTS.map((inp) => (
                      <button
                        key={inp}
                        type="button"
                        onClick={() => setSelectedInput(selectedInput === inp ? 'All' : inp)}
                        className={`px-2.5 py-1 text-[11px] rounded-lg border cursor-pointer ${
                          selectedInput === inp
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-semibold'
                            : 'bg-[var(--bg-base)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {localizeInput(inp)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Results Area */}
      <div className="pt-8">
        {isFiltering ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
            {Array.from({ length: 6 }).map((_, i) => (
              <GameCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredGames.length === 0 ? (
          <EmptyState
            mascotMood="searching"
            title={t.explore.emptyTitle}
            description={t.explore.emptyDesc}
            action={
              <Button variant="secondary" size="md" onClick={clearFilters}>
                {t.explore.resetFilters}
              </Button>
            }
          />
        ) : viewMode === 'grid' ? (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9"
          >
            <AnimatePresence mode="popLayout">
              {filteredGames.map((game) => (
                <motion.div
                  key={game.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                >
                  <GameCard game={game} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)] overflow-hidden">
            {filteredGames.map((game) => (
              <div
                key={game.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Link to={`/game/${game.slug}`} className="shrink-0">
                    <img
                      src={game.thumbnail}
                      alt={game.title}
                      className="w-28 aspect-[16/9] object-cover rounded-lg border border-[var(--border-subtle)]"
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      to={`/game/${game.slug}`}
                      className="font-display font-semibold text-base text-[var(--text-primary)] hover:text-[var(--accent)] truncate block"
                    >
                      {localizeGame(game).title}
                    </Link>
                    <p className="text-xs text-[var(--text-muted)] line-clamp-1 mt-0.5">
                      {localizeGame(game).subtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <Badge tone="neutral">{localizeGenre(game.genre)}</Badge>
                      {game.artStyle && <Badge tone="neutral">{game.artStyle}</Badge>}
                      {game.playtimeBucket && <Badge tone="ochre">{game.playtimeBucket}</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {game.status === 'playable' && (
                    <Link to={`/play/${game.slug}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        iconLeft={<Play className="w-3 h-3 fill-current" />}
                      >
                        {t.landing.play}
                      </Button>
                    </Link>
                  )}
                  <Link to={`/game/${game.slug}`}>
                    <Button variant="secondary" size="sm" iconRight={<ArrowUpRight className="w-3.5 h-3.5" />}>
                      {t.hero.dossier}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
