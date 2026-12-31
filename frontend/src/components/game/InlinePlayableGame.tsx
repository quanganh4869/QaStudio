import { useLaunchGame } from './useLaunchGame'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Film, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import type { Game } from '../../types'
import { useApp } from '../../context/AppContext'

interface InlinePlayableGameProps {
  game: Game
  autoStart?: boolean
}

/**
 * Embedded Playable HTML5 Canvas Stage — lets users play any QAStudio game RIGHT INSIDE
 * the Landing Page TV widget or Game Detail page without leaving the page!
 */
export function InlinePlayableGame({ game, autoStart = false }: InlinePlayableGameProps) {
  const { language, recordPlaySession, t } = useApp()
  const launch = useLaunchGame()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const [state, setState] = useState<'idle' | 'playing' | 'paused'>(autoStart ? 'playing' : 'idle')
  const [watchingTrailer, setWatchingTrailer] = useState(false)
  const [muted, setMuted] = useState(false)
  const [score, setScore] = useState(0)
  const [runId, setRunId] = useState(0)

  const playBeep = useCallback(
    (freq: number, dur = 0.07) => {
      if (muted) return
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx()
        const ctx = audioCtxRef.current
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.value = freq
        gain.gain.value = 0.055
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
        osc.stop(ctx.currentTime + dur)
      } catch {
        // ignore audio autoplay restrictions
      }
    },
    [muted]
  )

  // Reset when switching games in Arcade TV
  useEffect(() => {
    setState(autoStart ? 'playing' : 'idle')
    setWatchingTrailer(false)
    setScore(0)
  }, [game.id, autoStart])

  useEffect(() => {
    if (game.runtime || state !== 'playing') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 800
    const H = 450
    canvas.width = W
    canvas.height = H

    const hudStyle = game.theme.hudStyle
    const accent = game.theme.primaryAccent
    const secondary = game.theme.secondaryAccent

    const keys = new Set<string>()
    let px = W * 0.22
    let py = H * 0.5
    let localScore = 0
    let streak = 1
    let raf = 0
    let last = performance.now()

    const orbs = Array.from({ length: 5 }, (_, i) => ({
      x: 340 + i * 135,
      y: 75 + ((i * 83) % (H - 150)),
      r: hudStyle === 'cozy' ? 10 : 8,
      speed: hudStyle === 'cozy' ? 105 + i * 10 : hudStyle === 'racing' ? 235 + i * 16 : 165 + i * 14,
    }))

    const hazards =
      hudStyle === 'cozy'
        ? []
        : Array.from({ length: 3 }, (_, i) => ({
            x: 560 + i * 220,
            y: 65 + ((i * 119) % (H - 140)),
            w: 16,
            h: 64,
            speed: hudStyle === 'racing' ? 255 + i * 20 : 200 + i * 20,
          }))

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      const k = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        keys.add(k)
        if (k.startsWith('arrow')) e.preventDefault()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())

    const onPointer = (e: PointerEvent) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return
      const rect = canvas.getBoundingClientRect()
      px = Math.max(24, Math.min(W - 24, ((e.clientX - rect.left) / rect.width) * W))
      py = Math.max(24, Math.min(H - 24, ((e.clientY - rect.top) / rect.height) * H))
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    canvas.addEventListener('pointermove', onPointer)
    canvas.addEventListener('pointerdown', onPointer)

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const spd = keys.has('shift') ? 390 : 265
      if (keys.has('w') || keys.has('arrowup')) py -= spd * dt
      if (keys.has('s') || keys.has('arrowdown')) py += spd * dt
      if (keys.has('a') || keys.has('arrowleft')) px -= spd * dt
      if (keys.has('d') || keys.has('arrowright')) px += spd * dt

      px = Math.max(26, Math.min(W - 26, px))
      py = Math.max(26, Math.min(H - 26, py))

      ctx.fillStyle = hudStyle === 'cozy' ? '#19211c' : '#181412'
      ctx.fillRect(0, 0, W, H)

      // Subtle sketch grid
      ctx.strokeStyle = 'rgba(246,238,221,0.06)'
      const offset = (now * (hudStyle === 'racing' ? 0.24 : 0.08)) % 52
      for (let x = -offset; x < W; x += 52) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H)
        ctx.stroke()
      }

      if (hudStyle === 'racing') {
        ctx.strokeStyle = 'rgba(242,185,75,0.28)'
        ctx.setLineDash([24, 18])
        ctx.beginPath()
        ctx.moveTo(0, H / 2)
        ctx.lineTo(W, H / 2)
        ctx.stroke()
        ctx.setLineDash([])
      }

      for (const orb of orbs) {
        orb.x -= orb.speed * dt
        if (orb.x < -20) {
          orb.x = W + 30 + Math.random() * 100
          orb.y = 55 + Math.random() * (H - 110)
        }
        if (Math.hypot(orb.x - px, orb.y - py) < orb.r + 17) {
          localScore += 50 * streak
          streak = Math.min(8, streak + 1)
          setScore(localScore)
          playBeep(460 + streak * 40, 0.06)
          orb.x = W + 50 + Math.random() * 120
          orb.y = 55 + Math.random() * (H - 110)
        }
        ctx.fillStyle = secondary
        ctx.beginPath()
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2)
        ctx.fill()
      }

      for (const h of hazards) {
        h.x -= h.speed * dt
        if (h.x < -30) {
          h.x = W + 60 + Math.random() * 160
          h.y = 36 + Math.random() * (H - 105)
        }
        if (px + 12 > h.x && px - 12 < h.x + h.w && py + 12 > h.y && py - 12 < h.y + h.h) {
          streak = 1
          playBeep(150, 0.12)
          h.x = W + 140
        }
        ctx.fillStyle = '#26201b'
        ctx.fillRect(h.x, h.y, h.w, h.h)
        ctx.strokeStyle = accent
        ctx.lineWidth = 2
        ctx.strokeRect(h.x, h.y, h.w, h.h)
        ctx.lineWidth = 1
      }

      // Player craft / lantern orb
      ctx.strokeStyle = `${accent}cc`
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(px - 8, py)
      ctx.lineTo(px - 36, py + Math.sin(now * 0.02) * 4)
      ctx.stroke()
      ctx.lineWidth = 1

      ctx.fillStyle = '#f6eedd'
      if (hudStyle === 'cozy') {
        ctx.beginPath()
        ctx.arc(px, py, 10, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.moveTo(px + 14, py)
        ctx.lineTo(px - 10, py - 10)
        ctx.lineTo(px - 6, py)
        ctx.lineTo(px - 10, py + 10)
        ctx.closePath()
        ctx.fill()
      }

      ctx.fillStyle = '#f6eedd'
      ctx.font = '700 13px "Be Vietnam Pro", sans-serif'
      const hudText =
        hudStyle === 'racing'
          ? `SPEED ${140 + streak * 14} KM/H  ·  DRIFT x${streak}  ·  SCORE ${localScore}`
          : hudStyle === 'cozy'
            ? `LANTERN LIGHT ${localScore}  ·  PEACEFUL MODE`
            : `SCORE ${String(localScore).padStart(5, '0')}  ·  COMBO x${streak}`
      ctx.fillText(hudText, 18, 28)

      ctx.fillStyle = 'rgba(246,238,221,0.68)'
      ctx.font = '500 11px "Be Vietnam Pro", sans-serif'
      ctx.fillText('WASD / Arrows / Drag to play right here · Shift to boost', 18, H - 14)

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('pointermove', onPointer)
      canvas.removeEventListener('pointerdown', onPointer)
    }
  }, [state, game, playBeep, runId])

  const handleStart = () => {
    setWatchingTrailer(false)
    if (game.runtime) return launch(game)
    setState('playing')
    recordPlaySession(game.id)
  }

  return (
    <div className="space-y-2.5">
      {/* Embedded Playable Frame */}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border-[2.5px] border-[#26201b] bg-[#181412] shadow-[4px_5px_0_#26201b]">
        <canvas
          ref={canvasRef}
          className={`w-full h-full object-contain block touch-none ${
            state === 'idle' ? 'opacity-0' : 'opacity-100'
          }`}
        />

        {state === 'idle' && watchingTrailer && game.previewVideoUrl && (
          <div className="absolute inset-0 bg-black flex items-center justify-center">
            <video
              src={game.previewVideoUrl}
              poster={game.heroArt}
              aria-label={`Trailer · ${game.title}`}
              autoPlay
              loop
              playsInline
              ref={(el) => {
                if (el) {
                  el.volume = 0.35
                }
              }}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {state === 'idle' && !watchingTrailer && (
          <div className="absolute inset-0">
            <img
              src={game.heroArt}
              alt={game.title}
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#181412]/80 via-[#181412]/25 to-transparent flex flex-col items-center justify-center p-5 text-center">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleStart}
                  className="ink-btn inline-flex items-center gap-2.5 h-12 px-7 rounded-xl bg-[#e05a38] text-[#fcf8ef] font-bold text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {game.runtime ? t.hero.playNow : language === 'vi' ? 'Chơi ngay tại đây' : 'Play Right Here'}
                  </span>
                </button>
                {game.previewVideoUrl && (
                  <button
                    type="button"
                    onClick={() => setWatchingTrailer(true)}
                    className="ink-btn inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-[#181412]/90 text-[#fcf8ef] border-2 border-[#f6eedd]/40 font-bold text-sm cursor-pointer hover:bg-[#26201b]"
                  >
                    <Film className="w-4 h-4 text-[#f2b94b]" />
                    <span>{language === 'vi' ? 'Xem Trailer' : 'Watch Trailer'}</span>
                  </button>
                )}
              </div>
              <span className="mt-2.5 text-xs text-[#f6eedd]/85 drop-shadow">
                {game.runtime ? game.browserReq : language === 'vi'
                  ? 'Không cần tải về · Dùng WASD, phím mũi tên hoặc kéo chuột'
                  : 'Zero download · Use WASD, Arrows, or click & drag'}
              </span>
            </div>
          </div>
        )}

        {state === 'paused' && (
          <div className="absolute inset-0 bg-[#181412]/80 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <span className="font-pixel text-2xl text-[#f2b94b]">PAUSED</span>
            <p className="text-xs text-[#d4c8b8]">
              {language === 'vi' ? `Điểm hiện tại: ${score}` : `Current Score: ${score}`}
            </p>
            <button
              type="button"
              onClick={() => setState('playing')}
              className="ink-btn h-9 px-5 rounded-lg bg-[#e05a38] text-[#fcf8ef] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{language === 'vi' ? 'Chơi tiếp' : 'Resume'}</span>
            </button>
          </div>
        )}
      </div>

      {watchingTrailer && (
        <div className="flex justify-between items-center gap-2 pt-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setWatchingTrailer(false)}
            className="inline-flex items-center gap-1 py-2 cursor-pointer"
          >
            <X size={16} /> {language === 'vi' ? 'Đóng trailer' : 'Close trailer'}
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="ink-btn inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#ffce69] text-[#26201b] cursor-pointer"
          >
            <Play size={14} fill="currentColor" /> {t.hero.playNow}
          </button>
        </div>
      )}

      {!game.runtime && state !== 'idle' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setState((s) => (s === 'playing' ? 'paused' : 'playing'))}
              className="ink-btn h-8 px-3 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {state === 'playing' ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span>
                {state === 'playing'
                  ? language === 'vi'
                    ? 'Tạm dừng'
                    : 'Pause'
                  : language === 'vi'
                    ? 'Tiếp tục'
                    : 'Resume'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setScore(0)
                setRunId((r) => r + 1)
                setState('playing')
              }}
              className="ink-btn h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
              title={language === 'vi' ? 'Chơi lại' : 'Restart'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="ink-btn h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
              title={
                muted
                  ? language === 'vi'
                    ? 'Bật tiếng'
                    : 'Unmute'
                  : language === 'vi'
                    ? 'Tắt tiếng'
                    : 'Mute'
              }
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-[var(--accent)]" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
          <span className="font-pixel text-base text-[var(--text-muted)]">
            {language === 'vi' ? 'ĐIỂM' : 'SCORE'} {score}
          </span>
        </div>
      )}
    </div>
  )
}
