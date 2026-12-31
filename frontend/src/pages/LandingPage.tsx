import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Play, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { GameCard } from '../components/game/GameCard'
import { TrailerVideo } from '../components/game/TrailerVideo'
import { UpcomingShowcase } from '../components/game/UpcomingShowcase'
import { useLaunchGame } from '../components/game/useLaunchGame'
import { QuboMascot } from '../components/mascot/QuboMascot'

export function LandingPage() {
  const { games } = useApp()
  const playable = games.filter((game) => game.status === 'playable')
  const featured = playable.find((game) => game.previewVideoUrl) ?? playable[0]

  const { language, t, localizeGenre, localizeGame } = useApp()
  const vi = language === 'vi'
  const launch = useLaunchGame()
  const hero = featured && { ...featured, ...localizeGame(featured) }

  return (
    <div className="min-h-screen doodle-bg">
      <section className="studio-stage text-[#fff8e9]">
        <div className="max-w-[1560px] mx-auto px-5 sm:px-9 xl:px-20 pt-24 sm:pt-28 pb-10 sm:pb-14">
          {hero && (
            <div className="grid lg:grid-cols-[2fr_3fr] items-center gap-7 lg:gap-12">
              <div className="space-y-5">
                <div className="flex items-center gap-2 text-[#ffce69] text-xs tracking-[0.12em] uppercase font-bold">
                  <Sparkles size={16} aria-hidden />
                  {t.landing.featuredTitle} · {localizeGenre(hero.genre)}
                </div>
                <h1 className="font-display font-bold text-[clamp(2.15rem,4.6vw,4.65rem)] tracking-tight leading-[1.1] text-balance">
                  {vi && hero.id === 'neo-arcadia' ? hero.title.replace('KHÔNG CHIẾN', 'KHÔNG CHIẾN') : hero.title}
                </h1>
                <p className="max-w-lg text-[#e5dfdf] text-sm sm:text-base leading-relaxed">
                  {hero.shortDescription}
                </p>
                <div className="flex flex-wrap gap-5 sm:gap-7 items-center pt-1">
                  <button
                    type="button"
                    onClick={() => launch(hero)}
                    className="cursor-pointer inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#ffce69] text-[#231c22] font-bold shadow-[3px_4px_0_#ae5c36] hover:bg-[#ffdf96] transition-colors"
                  >
                    <Play size={17} fill="currentColor" /> {t.hero.playNow}
                  </button>
                  <Link to={`/game/${hero.slug}`} className="flex items-center gap-1 text-sm font-semibold hover:text-[#ffce69]">
                    {t.landing.gameDetails} <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
              <div className="aspect-video rounded-2xl overflow-hidden bg-black ring-2 ring-[#fff3d6] shadow-[6px_7px_0_#d66548]">
                {hero.previewVideoUrl ? (
                  <TrailerVideo src={hero.previewVideoUrl} poster={hero.heroArt} title={hero.title} />
                ) : (
                  <img src={hero.heroArt} alt={hero.title} className="h-full w-full object-cover" />
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-[1560px] mx-auto px-5 sm:px-9 xl:px-20">
        <Link to="/about" className="group flex items-center gap-3 sm:gap-5 py-5 border-b-2 border-dashed border-[var(--border-subtle)]">
          <QuboMascot mood="welcoming" size="sm" animate={false} className="shrink-0" />
          <div className="flex-1">
            <h2 className="font-display text-lg sm:text-xl font-bold">
              {vi ? 'Chào bạn, mình là người đứng sau QAStudio.' : 'Hi, I’m the creator of QAStudio.'}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {vi ? 'Mình làm những trò chơi nhỏ mà bạn có thể mở ngay trong trình duyệt.' : 'I make small games you can play right in your browser.'}
            </p>
          </div>
          <span className="font-semibold flex items-center gap-2 group-hover:underline underline-offset-4">
            <span className="hidden md:inline">{vi ? 'Về mình' : 'About me'}</span>
            <ArrowRight className="group-hover:translate-x-1 transition-transform" size={21} />
          </span>
        </Link>

        <section className="py-9 sm:py-12">
          <div className="flex items-center justify-between gap-3 mb-6">
            <h2 className="font-display font-bold text-2xl sm:text-3xl">
              {vi ? 'Game của mình' : 'My games'}
            </h2>
            <Link to="/explore" className="inline-flex items-center gap-1 text-sm font-semibold hover:underline underline-offset-4">
              {t.landing.browseAll} <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {playable.slice(0, 6).map((game) => <GameCard key={game.id} game={game} />)}
          </div>
        </section>
        <UpcomingShowcase />
      </div>
    </div>
  )
}
