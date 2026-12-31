import { useEffect, useState } from 'react'
import { Bell, BellRing, CalendarClock } from 'lucide-react'
import { UPCOMING_PROJECTS, type UpcomingProject } from '../../data/upcoming'
import { useApp } from '../../context/AppContext'
import { TrailerVideo } from './TrailerVideo'
import { MaskingTape } from '../sketchbook/SketchbookProps'

interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function getCountdown(targetIso: string): CountdownParts {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now())
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { days, hours, minutes, seconds }
}

function UpcomingCard({ project }: { project: UpcomingProject }) {
  const { language, localizeGenre } = useApp()
  const vi = language === 'vi'

  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getCountdown(project.releaseAtIso)
  )
  const [reminded, setReminded] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`qastudio_notify_${project.id}`) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(project.releaseAtIso))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [project.releaseAtIso])

  const handleToggleNotify = () => {
    setReminded((prev) => {
      const next = !prev
      try {
        localStorage.setItem(`qastudio_notify_${project.id}`, next ? '1' : '0')
      } catch {
        // ignore
      }
      return next
    })
  }

  const timeUnits = [
    { value: String(countdown.days).padStart(2, '0'), label: vi ? 'Ngày' : 'Days' },
    { value: String(countdown.hours).padStart(2, '0'), label: vi ? 'Giờ' : 'Hrs' },
    { value: String(countdown.minutes).padStart(2, '0'), label: vi ? 'Phút' : 'Min' },
    { value: String(countdown.seconds).padStart(2, '0'), label: vi ? 'Giây' : 'Sec' },
  ]

  return (
    <article className="relative ink-card p-4 sm:p-6">
      <MaskingTape className="absolute -top-2.5 left-10" rotate="-2deg" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-7 relative aspect-[16/9] w-full overflow-hidden rounded-xl border-2 border-[#26201b] bg-[#14110f]">
          <TrailerVideo
            src={project.trailerUrl}
            poster={project.poster}
            title={vi ? project.titleVi : project.title}
          />
        </div>

        {/* Right 5 Columns: Exact Launch Date + Live Countdown + Notify */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--accent)]">
            <span>{localizeGenre(project.genre)}</span>
            <span className="text-[var(--text-faint)]">·</span>
            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
              <CalendarClock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{vi ? project.releaseDateLabelVi : project.releaseDateLabel}</span>
            </span>
          </div>

          <div>
            <h3 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)] leading-tight">
              {vi ? project.titleVi : project.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
              {vi ? project.descriptionVi : project.description}
            </p>
          </div>

          {/* Live Countdown Timer */}
          <div className="grid grid-cols-4 gap-2.5 pt-1">
            {timeUnits.map((unit) => (
              <div
                key={unit.label}
                className="rounded-xl bg-[var(--bg-base)] border-2 border-[var(--border-strong)] py-2.5 px-2 text-center shadow-[2px_3px_0_var(--ink)]"
              >
                <div className="font-display font-bold text-xl sm:text-2xl text-[var(--text-primary)] tabular-nums leading-none">
                  {unit.value}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-muted)] mt-1">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleNotify}
              className={`ink-btn inline-flex items-center gap-2 h-10 px-5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                reminded
                  ? 'bg-[var(--accent-sage)] text-[#fcf8ef]'
                  : 'bg-[var(--accent)] text-[var(--accent-ink)]'
              }`}
            >
              {reminded ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              <span>
                {reminded
                  ? vi
                    ? 'Đã bật nhắc lịch ra mắt'
                    : 'Launch Reminder Set'
                  : vi
                    ? 'Nhắc tôi khi ra mắt'
                    : 'Notify Me on Launch'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export function UpcomingShowcase() {
  const { language } = useApp()
  const vi = language === 'vi'

  if (UPCOMING_PROJECTS.length === 0) return null

  return (
    <section className="pt-6 pb-6 space-y-6">
      <div className="flex items-end justify-between gap-4 pb-4 border-b-2 border-dashed border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
            {vi ? 'Chuẩn bị ra mắt' : 'Coming Soon'}
          </h2>
        </div>
      </div>

      <div className="space-y-6">
        {UPCOMING_PROJECTS.map((project) => (
          <UpcomingCard key={project.id} project={project} />
        ))}
      </div>
    </section>
  )
}
