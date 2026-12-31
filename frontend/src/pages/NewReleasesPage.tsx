import { Link } from 'react-router-dom'
import { ArrowUpRight, Calendar, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { UpcomingShowcase } from '../components/game/UpcomingShowcase'
import { TrailerVideo } from '../components/game/TrailerVideo'
import { DrawnUnderline, MaskingTape, StickyNote } from '../components/sketchbook/SketchbookProps'

export function NewReleasesPage() {
  const { language, localizeGenre } = useApp()
  const vi = language === 'vi'

  const { games } = useApp()
  const releases = [...games.filter(g=>g.runtime?.url.startsWith('/runtime/')).reverse(),
    ...games.filter(g=>!g.runtime?.url.startsWith('/runtime/'))]
  const latest = releases[0]
  const timeline = releases.slice(1)

  return (
    <div className="min-h-screen pt-24 pb-20 doodle-bg">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        {/* Editorial Release Header */}
        <header className="space-y-2">
          <StickyNote tone="mint">
            {vi ? 'Nhật ký phát hành · QAStudio' : 'Studio Release Log · QAStudio'}
          </StickyNote>
          <h1 className="font-display font-bold text-3xl sm:text-5xl text-[var(--text-primary)] leading-tight pt-1">
            {vi ? 'Mới ra mắt từ xưởng' : 'Fresh From The Studio'}
          </h1>
          <DrawnUnderline />
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl pt-1">
            {vi
              ? 'Theo dõi các bản phát hành mới nhất, điểm nhấn lối chơi và lịch sử cập nhật từng tựa game của QAStudio.'
              : 'Follow our latest playable releases, gameplay highlights, and version updates straight from the desk.'}
          </p>
        </header>

        {/* Latest Release Spotlight (Trailer + Launch Notes) */}
        {latest && (
          <section className="relative ink-card p-4 sm:p-6">
            <MaskingTape className="absolute -top-2.5 left-10" rotate="-2deg" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-7 aspect-video w-full overflow-hidden rounded-xl border-2 border-[#26201b] bg-[#14110f]">
                {latest.previewVideoUrl ? (
                  <TrailerVideo
                    src={latest.previewVideoUrl}
                    poster={latest.heroArt}
                    title={latest.title}
                  />
                ) : (
                  <img
                    src={latest.heroArt}
                    alt={latest.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{localizeGenre(latest.genre)}</span>
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{latest.releaseDate}</span>
                  </span>
                </div>

                <div>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)] leading-tight">
                    {latest.title}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                    {latest.shortDescription}
                  </p>
                </div>

                {latest.gameplayOverview.mechanics.length > 0 && (
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-secondary)] border-t-2 border-dashed border-[var(--border-subtle)] pt-3">
                    {latest.gameplayOverview.mechanics.slice(0, 3).map((m) => (
                      <li key={m} className="flex items-start gap-2">
                        <span className="text-[var(--accent)] font-bold">•</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <Link
                  to={`/game/${latest.slug}`}
                  className="ink-btn inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-bold"
                >
                  <span>{vi ? 'Mở trang trò chơi' : 'Open Game Page'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Chronological Release Timeline */}
        {timeline.length > 0 && (
          <section className="space-y-5">
            <h2 className="font-display font-bold text-2xl text-[var(--text-primary)]">
              {vi ? 'Các bản phát hành trước đó' : 'Previous Studio Releases'}
            </h2>

            <div className="relative pl-6 sm:pl-8 border-l-2 border-dashed border-[var(--border-strong)] space-y-6">
              {timeline.map((game) => (
                <article key={game.id} className="relative ink-card p-4 sm:p-5">
                  {/* Timeline node dot */}
                  <span
                    className="absolute -left-[33px] sm:-left-[41px] top-6 w-3.5 h-3.5 rounded-full bg-[var(--accent)] border-2 border-[#26201b]"
                    aria-hidden="true"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <Link
                      to={`/game/${game.slug}`}
                      className="md:col-span-4 aspect-[16/9] overflow-hidden rounded-xl border-2 border-[#26201b] bg-[#14110f] block group"
                    >
                      <img
                        src={game.thumbnail}
                        alt={game.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </Link>

                    <div className="md:col-span-8 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-primary)]">
                          {game.version}
                        </span>
                        <span>{game.releaseDate}</span>
                        <span>·</span>
                        <span className="font-semibold text-[var(--accent-blue)]">
                          {localizeGenre(game.genre)}
                        </span>
                      </div>

                      <Link
                        to={`/game/${game.slug}`}
                        className="inline-flex items-center gap-1.5 group"
                      >
                        <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {game.title}
                        </h3>
                        <ArrowUpRight className="w-4 h-4 text-[var(--accent)] opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </Link>

                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {game.shortDescription}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Upcoming Release Teaser + Countdown */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-10">
        <UpcomingShowcase />
      </div>
    </div>
  )
}
