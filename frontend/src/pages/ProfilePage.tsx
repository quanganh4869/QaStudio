import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Clock,
  Heart,
  Library,
  LogOut,
  Play,
  Settings,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { CharacterAvatar } from '../components/character/CharacterAvatar'
import { GameCard } from '../components/game/GameCard'
import { Badge, Button, EmptyState } from '../components/ui/Primitives'

type ProfileTab = 'library' | 'history' | 'favorites' | 'achievements' | 'settings'

const PROFILE_BACKDROPS = [
  { id: 'banner', label: 'Hải Châu', src: '/games/da-nang-3586/banner.webp' },
  { id: 'map', label: 'City Map', src: '/games/da-nang-3586/map.webp' },
  { id: 'title', label: 'Đà Nẵng', src: '/games/da-nang-3586/title.webp' },
]

export function ProfilePage() {
  const { games } = useApp()
  const { session, t, language, openAuthModal, signOut } = useApp()
  const vi = language === 'vi'
  const [activeTab, setActiveTab] = useState<ProfileTab>('library')
  const [backdropId, setBackdropId] = useState('banner')
  const [audioMutedDefault, setAudioMutedDefault] = useState(false)

  const activeBackdrop = PROFILE_BACKDROPS.find((b) => b.id === backdropId) ?? PROFILE_BACKDROPS[0]

  if (!session.isAuthenticated) {
    return (
      <div className="min-h-screen pt-28 pb-16 max-w-2xl mx-auto px-4">
        <EmptyState
          title={t.profile.signInTitle}
          description={t.profile.signInDesc}
          action={
            <Button
              variant="primary"
              onClick={() => openAuthModal({ pendingRedirect: '/profile' })}
            >
              {t.profile.signInBtn}
            </Button>
          }
        />
      </div>
    )
  }

  const libraryGames = games.filter((g) => session.library.includes(g.id))
  const favoriteGames = games.filter((g) => session.favorites.includes(g.id))
  const achievements = [
    {
      id: 'first-play',
      title: vi ? 'Ván đầu tiên' : 'First launch',
      game: 'QAStudio',
      desc: vi ? 'Chơi game đầu tiên trên QAStudio.' : 'Play your first game on QAStudio.',
      unlocked: session.history.length > 0,
    },
    {
      id: 'character',
      title: vi ? 'Dấu ấn riêng' : 'Your own look',
      game: 'Character Studio',
      desc: vi ? 'Tạo nhân vật đại diện của bạn.' : 'Create your character.',
      unlocked: session.hasCharacter,
    },
    {
      id: 'favorite',
      title: vi ? 'Game ruột' : 'A favorite',
      game: 'QAStudio',
      desc: vi ? 'Lưu một game vào danh sách yêu thích.' : 'Save a game to your favorites.',
      unlocked: favoriteGames.length > 0,
    },
  ]

  return (
    <div className="min-h-screen pt-22 pb-16 max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10">
      {/* Player Personal Space Banner with Selectable Indie Backdrop */}
      <section className="relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl mb-8">
        <div className="relative h-32 sm:h-40 w-full overflow-hidden bg-[#121110]">
          <img
            src={activeBackdrop.src}
            alt={activeBackdrop.label}
            className="w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/35 to-transparent" />
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {PROFILE_BACKDROPS.map((bp) => (
              <button
                key={bp.id}
                type="button"
                onClick={() => setBackdropId(bp.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border cursor-pointer transition-colors ${
                  backdropId === bp.id
                    ? 'bg-[#DF6A43] text-[#121110] border-[#DF6A43] font-semibold'
                    : 'bg-[#121110]/75 text-[#E6DDD0] border-[#F4ECE1]/20 hover:border-[#F4ECE1]/50'
                }`}
              >
                {bp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5 sm:gap-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-base)] shrink-0">
              <CharacterAvatar config={session.character} size="lg" showBackdrop={true} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Badge tone="accent">Level {session.level}</Badge>
              </div>
              <h1 className="font-display font-semibold text-3xl sm:text-4xl text-[var(--text-primary)] tracking-tight">
                {session.character.name}
              </h1>
              <p className="text-xs font-mono-tech text-[var(--text-muted)] mt-1">
                {session.email} · {session.library.length} Library Titles · {session.favorites.length} Favorites
              </p>

              {/* Subtle XP bar */}
              <div className="mt-3 max-w-xs">
                <div className="flex justify-between text-[10px] font-mono-tech text-[var(--text-faint)] mb-1">
                  <span>SEASON PROGRESS</span>
                  <span>{session.xpPercent}%</span>
                </div>
                <div className="h-1.5 w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{ width: `${session.xpPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/character-creator">
              <Button
                variant="secondary"
                size="md"
                iconLeft={<Sparkles className="w-4 h-4 text-[var(--accent)]" />}
              >
                Customize Character
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="md"
              onClick={signOut}
              iconLeft={<LogOut className="w-4 h-4" />}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </section>

      {/* Profile Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[var(--border-subtle)] mb-8">
        {(
          [
            { id: 'library', label: t.profile.library, icon: Library, count: libraryGames.length },
            { id: 'history', label: t.profile.history, icon: Clock, count: session.history.length },
            { id: 'favorites', label: t.profile.favorites, icon: Heart, count: favoriteGames.length },
            { id: 'achievements', label: t.profile.achievements, icon: Award, count: achievements.filter((a) => a.unlocked).length },
            { id: 'settings', label: t.profile.settings, icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-mono-tech uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {'count' in tab && (
                <span className="text-[10px] text-[var(--text-faint)]">({tab.count})</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'library' && (
        <div>
          {libraryGames.length === 0 ? (
            <EmptyState
              title="Your library is empty"
              description="Launch any playable title from the Explore catalog to add it to your personal library."
              action={
                <Link to="/explore">
                  <Button variant="primary">Explore Games</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {libraryGames.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          {session.history.length === 0 ? (
            <EmptyState
              title="No play sessions recorded yet"
              description="Play history updates automatically whenever you launch a game."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-lg">
              {session.history.map((entry) => {
                const game = games.find((g) => g.id === entry.gameId)
                if (!game) return null
                return (
                  <div
                    key={entry.gameId}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={game.thumbnail}
                        alt={game.title}
                        className="w-24 aspect-[16/9] object-cover rounded-lg border border-[var(--border-subtle)] shrink-0"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/game/${game.slug}`}
                          className="font-display font-bold text-base text-[var(--text-primary)] hover:text-[var(--accent)] truncate block"
                        >
                          {game.title}
                        </Link>
                        <div className="text-xs font-mono-tech text-[var(--text-muted)] mt-0.5">
                          Last played: {entry.lastPlayed} · {entry.sessions} sessions
                          {entry.playSeconds !== undefined && ` · ${Math.floor(entry.playSeconds / 60)}m ${entry.playSeconds % 60}s`}
                          {entry.bestScore !== undefined && ` · Best Score: ${entry.bestScore}`}
                        </div>
                      </div>
                    </div>
                    <Link to={`/play/${game.slug}`} className="shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        iconLeft={<Play className="w-3 h-3 fill-current text-[var(--accent)]" />}
                      >
                        Resume
                      </Button>
                    </Link>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'favorites' && (
        <div>
          {favoriteGames.length === 0 ? (
            <EmptyState
              title="No favorite worlds saved"
              description="Click the Favorite button on any game dossier to pin it here."
              action={
                <Link to="/explore">
                  <Button variant="secondary">Browse Catalog</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favoriteGames.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'achievements' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-5 rounded-lg border ${
                  ach.unlocked
                    ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <Award
                    className={`w-5 h-5 ${ach.unlocked ? 'text-[var(--accent-ochre)]' : 'text-[var(--text-faint)]'}`}
                  />
                  <Badge tone={ach.unlocked ? 'live' : 'neutral'}>
                    {ach.unlocked ? (vi ? 'Đã đạt' : 'Unlocked') : (vi ? 'Chưa đạt' : 'Locked')}
                  </Badge>
                </div>
                <h3 className="font-display font-bold text-base text-[var(--text-primary)]">{ach.title}</h3>
                <p className="text-[11px] font-mono-tech text-[var(--text-muted)] mt-0.5">{ach.game}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">{ach.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)]">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-medium text-[var(--text-primary)]">Start game viewport muted</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Preference saved to your player profile.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={audioMutedDefault}
              onClick={() => setAudioMutedDefault((v) => !v)}
              className={`w-11 h-6 rounded-lg border transition-colors p-0.5 cursor-pointer ${
                audioMutedDefault
                  ? 'bg-[var(--accent)] border-[var(--accent)]'
                  : 'bg-[var(--bg-base)] border-[#F4ECE1]/20'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-[#F4ECE1] transition-transform ${
                  audioMutedDefault ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-medium text-[var(--text-primary)]">Player Session</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Signed in as {session.email}.
              </p>
            </div>
            <Button variant="danger" size="sm" onClick={signOut}>
              Sign Out
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
