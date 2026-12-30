import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { QuboMascot } from '../components/mascot/QuboMascot'
import { Button } from '../components/ui/Primitives'
import { MaskingTape } from '../components/sketchbook/SketchbookProps'
import { useApp } from '../context/AppContext'

export function NotFoundPage() {
  const { t } = useApp()
  return (
    <div className="min-h-[78vh] pt-24 pb-16 px-4 flex flex-col items-center justify-center doodle-bg">
      <div className="relative ink-card p-8 sm:p-10 max-w-md w-full text-center flex flex-col items-center">
        <MaskingTape className="absolute -top-2.5 left-1/2 -translate-x-1/2" rotate="-1deg" />
        <div className="die-cut-sticker mb-3">
          <QuboMascot mood="exploring" size="lg" />
        </div>
        <span className="font-pixel text-base text-[var(--accent)] mb-1">{t.notFound.badge}</span>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)] mb-2">
          {t.notFound.title}
        </h1>
        <p className="text-sm text-[var(--text-muted)] mb-6 leading-relaxed">
          {t.notFound.desc}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="primary" size="md" iconLeft={<ArrowLeft className="w-4 h-4" />}>
              {t.notFound.backHome}
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="secondary" size="md" iconLeft={<Compass className="w-4 h-4" />}>
              {t.notFound.exploreGames}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
