import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Compass, Sparkles } from 'lucide-react'
import { GENRES, MOODS } from '../data/games'
import type { GameGenre, GameMood } from '../types'
import { useApp } from '../context/AppContext'
import { GameCard } from '../components/game/GameCard'
import { DrawnUnderline } from '../components/sketchbook/SketchbookProps'

const GENRE_ACCENTS: Record<GameGenre, string> = {
  Action: '#e05a38',
  Adventure: '#4d8b63',
  Strategy: '#3465a4',
  Puzzle: '#d9a756',
  Racing: '#e05a38',
  Roguelike: '#8b5cf6',
  Survival: '#c6382b',
  Experimental: '#2b7a78',
}

export function CategoriesPage() {
  const { games } = useApp()
  const { language, localizeGenre, localizeMood } = useApp()
  const vi = language === 'vi'
  const [searchParams, setSearchParams] = useSearchParams()

  const initialGenre = (searchParams.get('genre') as GameGenre | null) ?? 'All'
  const [selectedGenre, setSelectedGenre] = useState<GameGenre | 'All'>(initialGenre)
  const [selectedMood, setSelectedMood] = useState<GameMood | 'All'>('All')

  useEffect(() => {
    const paramGenre = (searchParams.get('genre') as GameGenre | null) ?? 'All'
    setSelectedGenre(paramGenre)
  }, [searchParams])

  // Only display genres that currently have at least 1 released game
  const activeGenres = GENRES.map((genre) => {
    const gamesInGenre = games.filter((g) => g.genre === genre)
    return { genre, games: gamesInGenre, cover: gamesInGenre[0]?.heroArt ?? '' }
  }).filter((entry) => entry.games.length > 0)

  // Only display moods present across current released games
  const activeMoods = MOODS.filter((m) => games.some((g) => g.moods.includes(m)))

  const handleSelectGenre = (genre: GameGenre | 'All') => {
    setSelectedGenre(genre)
    setSelectedMood('All')
    const next = new URLSearchParams(searchParams)
    if (genre === 'All') next.delete('genre')
    else next.set('genre', genre)
    setSearchParams(next, { replace: true })
  }

  const shelvesToRender =
    selectedMood !== 'All'
      ? [
          {
            id: `mood-${selectedMood}`,
            title: localizeMood(selectedMood),
            games: games.filter((g) => g.moods.includes(selectedMood)),
          },
        ]
      : selectedGenre === 'All'
        ? activeGenres.map((entry) => ({
            id: `genre-${entry.genre}`,
            title: localizeGenre(entry.genre),
            games: entry.games,
          }))
        : [
            {
              id: `genre-${selectedGenre}`,
              title: localizeGenre(selectedGenre),
              games: games.filter((g) => g.genre === selectedGenre),
            },
          ]

  return (
    <div className="min-h-screen pt-24 pb-20 doodle-bg">
      <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        {/* Visual Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="font-hand text-xl font-bold text-[var(--accent)] block mb-1">
              {vi ? 'Chọn thế giới theo gu chơi' : 'Browse worlds by genre & vibe'}
            </span>
            <h1 className="font-display font-bold text-3xl sm:text-5xl text-[var(--text-primary)] leading-tight">
              {vi ? 'Thể loại trò chơi' : 'Game Categories'}
            </h1>
            <DrawnUnderline className="mt-1.5" />
          </div>

          <Link
            to="/explore"
            className="ink-btn inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-bold self-start md:self-auto"
          >
            <Compass className="w-4 h-4 text-[var(--accent)]" />
            <span>{vi ? 'Mở bộ lọc nâng cao' : 'Open Advanced Filter'}</span>
          </Link>
        </header>

        {/* Visual Genre Poster Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeGenres.map((entry) => {
            const isSelected = selectedGenre === entry.genre && selectedMood === 'All'
            const accent = GENRE_ACCENTS[entry.genre]
            return (
              <button
                key={entry.genre}
                type="button"
                onClick={() => handleSelectGenre(isSelected ? 'All' : entry.genre)}
                className={`group relative aspect-[21/9] w-full overflow-hidden rounded-2xl border-[2.5px] text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent)] shadow-[5px_6px_0_var(--accent)] -translate-y-0.5'
                    : 'border-[#26201b] shadow-[4px_5px_0_#26201b] hover:-translate-y-0.5'
                }`}
              >
                <img
                  src={entry.cover}
                  alt={localizeGenre(entry.genre)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#14110f]/90 via-[#14110f]/55 to-transparent" />
                <div className="absolute inset-0 p-5 flex flex-col justify-between">
                  <span
                    className="self-start px-2.5 py-0.5 rounded-full text-[11px] font-bold text-[#fcf8ef]"
                    style={{ backgroundColor: accent }}
                  >
                    {entry.games.length} {vi ? 'tựa game' : entry.games.length === 1 ? 'title' : 'titles'}
                  </span>
                  <div>
                    <h2 className="font-display font-bold text-2xl text-[#fcf8ef]">
                      {localizeGenre(entry.genre)}
                    </h2>
                  </div>
                </div>
              </button>
            )
          })}
        </section>

        {/* Mood Vibe Strip */}
        {activeMoods.length > 0 && (
          <section className="flex flex-wrap items-center gap-2 py-3 border-y-2 border-dashed border-[var(--border-subtle)]">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] mr-2">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{vi ? 'Hoặc chọn theo cảm giác:' : 'Or browse by mood:'}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedMood('All')
                handleSelectGenre('All')
              }}
              className={`px-3 py-1 rounded-full text-xs font-bold border-2 transition-colors cursor-pointer ${
                selectedGenre === 'All' && selectedMood === 'All'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[#26201b]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              {vi ? 'Tất cả' : 'All'}
            </button>
            {activeMoods.map((mood) => {
              const active = selectedMood === mood
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setSelectedMood(active ? 'All' : mood)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#26201b] text-[#f6eedd] border-[#26201b]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {localizeMood(mood)}
                </button>
              )
            })}
          </section>
        )}

        {/* Curated Genre Shelves */}
        <div className="space-y-10">
          {shelvesToRender.map((shelf) => (
            <section key={shelf.id} className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">
                  {shelf.title}
                </h2>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {shelf.games.length} {vi ? 'trò chơi' : shelf.games.length === 1 ? 'game' : 'games'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {shelf.games.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
