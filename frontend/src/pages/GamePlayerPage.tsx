import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  ChevronUp,
  Flag,
  Keyboard,
  LogOut,
  Maximize2,
  Minimize2,
  MonitorOff,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react'
import { ApiError, apiRequest } from '../lib/api'
import { UploadedGame } from '../components/game/UploadedGame'
import { EmbeddedPlayer } from '../components/game/EmbeddedPlayer'
import { useApp } from '../context/AppContext'
import { CharacterAvatar } from '../components/character/CharacterAvatar'
import { Badge, Button, EmptyState, Modal } from '../components/ui/Primitives'
import { QuboMascot } from '../components/mascot/QuboMascot'
import { ControlsVisualGuide } from '../components/game/ControlsVisualGuide'

type PlayerState =
  | 'ready'
  | 'loading'
  | 'initializing'
  | 'playing'
  | 'paused'
  | 'reconnecting'
  | 'error'
  | 'unsupported'
  | 'expired'
  | 'completed'

export function GamePlayerPage() {
  const { slug } = useParams()
  const { games, session, language } = useApp()
  const game = games.find(g => g.slug === slug)
  const [checked, setChecked] = useState<{id: string; allowed: boolean; runtime?:string}>()
  const id = game?.id
  const verify = session.isAuthenticated && session.hasCharacter
  useEffect(() => {
    if (!id || !verify) return
    const controller = new AbortController()
    let checking = false
    const check = async () => {
      if (checking) return
      checking = true
      try {
        const res = await apiRequest<{runtime?:string}>('/profile/games/' + encodeURIComponent(id) + '/access', {signal:controller.signal})
        // Preserve the loaded iframe and unsaved progress when only the access ticket rotates.
        if (!controller.signal.aborted) setChecked(prev=>prev?.id===id && prev.allowed ? prev : {id,allowed:true,runtime:res.runtime})
      } catch (e) {
        if (controller.signal.aborted) return
        const revoked = e instanceof ApiError && [401,403,404,410].includes(e.status)
        setChecked(prev=>revoked || prev?.id!==id ? {id,allowed:false} : prev)
      } finally {
        checking = false
      }
    }
    void check()
    const timer = setInterval(check,15000)
    window.addEventListener('focus',check)
    return () => {
      controller.abort()
      clearInterval(timer)
      window.removeEventListener('focus',check)
    }
  }, [id, verify])

  if (game?.runtime) {
    if (verify && checked?.id !== game.id) return <div className="grid min-h-screen place-items-center">QAStudio…</div>
    if (verify && !checked?.allowed) {
      return <div className="grid min-h-screen place-content-center text-center gap-4">
        <p>{language === 'vi' ? 'Hiện bạn không thể mở game này.' : 'This game is currently unavailable.'}</p>
        <Link className="underline" to="/">{language === 'vi' ? 'Về trang chủ' : 'Back to home'}</Link>
      </div>
    }
    if (verify && checked?.runtime) return <UploadedGame key={slug} id={game.id} slug={game.slug} title={game.title} url={checked.runtime}/>
    return <EmbeddedPlayer key={slug} game={game} runtime={game.runtime} />
  }
  return <DemoPlayer />
}

function DemoPlayer() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { session, recordPlaySession } = useApp()

  const game = useApp().games.find(g => g.slug === slug)

  const [playerState, setPlayerState] = useState<PlayerState>(() =>
    game?.status === 'upcoming' ? 'error' : 'loading'
  )
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(70)
  const [score, setScore] = useState(0)
  const [runId, setRunId] = useState(0)

  const [controlsModalOpen, setControlsModalOpen] = useState(false)
  const [audioModalOpen, setAudioModalOpen] = useState(false)
  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [reportText, setReportText] = useState('')
  const [reportError, setReportError] = useState('')
  const [sending, setSending] = useState(false)
  const [reportSubmitted, setReportSubmitted] = useState(false)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const playTone = useCallback(
    (freq: number, dur = 0.08) => {
      if (muted || volume === 0) return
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
        gain.gain.value = (volume / 100) * 0.08
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
        osc.stop(ctx.currentTime + dur)
      } catch {
        // ignore audio context restrictions
      }
    },
    [muted, volume]
  )

  // Honest stage-based boot sequence (no fake percentage counter)
  useEffect(() => {
    if (!game || game.status === 'upcoming') {
      setPlayerState('error')
      return
    }
    setPlayerState('loading')
    const t1 = window.setTimeout(() => setPlayerState('initializing'), 420)
    const t2 = window.setTimeout(() => {
      setPlayerState('playing')
      recordPlaySession(game.id)
    }, 880)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.id, runId])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // Pause shortcut (isolated when modals are open)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (controlsModalOpen || audioModalOpen || reportModalOpen) return
      if (e.key === 'p' || e.key === 'P') {
        setPlayerState((prev) =>
          prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev
        )
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [controlsModalOpen, audioModalOpen, reportModalOpen])

  // Genre-Themed Playable Interactive Canvas Sandbox
  useEffect(() => {
    if (playerState !== 'playing' || !game) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 960
    const H = 540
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
    let health = 100
    let raf = 0
    let last = performance.now()

    const orbs = Array.from({ length: 5 }, (_, i) => ({
      x: 420 + i * 160,
      y: 90 + ((i * 97) % (H - 180)),
      r: hudStyle === 'cozy' ? 10 : 8,
      speed: hudStyle === 'cozy' ? 110 + i * 12 : hudStyle === 'racing' ? 260 + i * 20 : 175 + i * 18,
    }))

    const hazards =
      hudStyle === 'cozy'
        ? []
        : Array.from({ length: 3 }, (_, i) => ({
            x: 680 + i * 260,
            y: 80 + ((i * 143) % (H - 160)),
            w: 18,
            h: 72,
            speed: hudStyle === 'racing' ? 290 + i * 25 : 225 + i * 24,
          }))

    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsModalOpen || audioModalOpen || reportModalOpen) return
      keys.add(e.key.toLowerCase())
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) {
        e.preventDefault()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())

    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return
      const rect = canvas.getBoundingClientRect()
      const rx = ((e.clientX - rect.left) / rect.width) * W
      const ry = ((e.clientY - rect.top) / rect.height) * H
      px = Math.max(24, Math.min(W - 24, rx))
      py = Math.max(24, Math.min(H - 24, ry))
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerdown', onPointerMove)

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const moveSpeed = keys.has('shift') ? 450 : 300
      if (keys.has('w') || keys.has('arrowup')) py -= moveSpeed * dt
      if (keys.has('s') || keys.has('arrowdown')) py += moveSpeed * dt
      if (keys.has('a') || keys.has('arrowleft')) px -= moveSpeed * dt
      if (keys.has('d') || keys.has('arrowright')) px += moveSpeed * dt

      px = Math.max(28, Math.min(W - 28, px))
      py = Math.max(28, Math.min(H - 28, py))

      // Themed Canvas Background
      ctx.fillStyle = hudStyle === 'cozy' ? '#171A16' : '#121110'
      ctx.fillRect(0, 0, W, H)

      // Subtle background motif per HUD style
      ctx.strokeStyle = 'rgba(244,236,225,0.06)'
      ctx.lineWidth = 1
      const scrollRate = hudStyle === 'racing' ? 0.28 : 0.08
      const offset = (now * scrollRate) % 60
      for (let x = -offset; x < W; x += 60) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H)
        ctx.stroke()
      }
      if (hudStyle === 'racing') {
        ctx.strokeStyle = 'rgba(217,167,86,0.25)'
        ctx.setLineDash([28, 22])
        ctx.beginPath()
        ctx.moveTo(0, H / 2)
        ctx.lineTo(W, H / 2)
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Orbs / Fireflies / Checkpoints
      for (const orb of orbs) {
        orb.x -= orb.speed * dt
        if (orb.x < -20) {
          orb.x = W + 40 + Math.random() * 120
          orb.y = 60 + Math.random() * (H - 120)
        }
        const dist = Math.hypot(orb.x - px, orb.y - py)
        if (dist < orb.r + 18) {
          localScore += 50 * streak
          streak = Math.min(8, streak + 1)
          setScore(localScore)
          playTone(hudStyle === 'cozy' ? 440 + streak * 32 : 520 + streak * 45, 0.07)
          orb.x = W + 60 + Math.random() * 140
          orb.y = 60 + Math.random() * (H - 120)
        }

        ctx.fillStyle = secondary
        ctx.beginPath()
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = `${secondary}55`
        ctx.beginPath()
        ctx.arc(orb.x, orb.y, orb.r + 6, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Hazards (disabled in Cozy mode for stress-free vibe)
      for (const h of hazards) {
        h.x -= h.speed * dt
        if (h.x < -40) {
          h.x = W + 80 + Math.random() * 180
          h.y = 40 + Math.random() * (H - 120)
        }
        if (px + 12 > h.x && px - 12 < h.x + h.w && py + 12 > h.y && py - 12 < h.y + h.h) {
          streak = 1
          health = Math.max(20, health - 15)
          playTone(150, 0.14)
          h.x = W + 160
        }
        ctx.fillStyle = '#211E1B'
        ctx.fillRect(h.x, h.y, h.w, h.h)
        ctx.strokeStyle = accent
        ctx.strokeRect(h.x, h.y, h.w, h.h)
      }

      // Player Avatar / Craft
      ctx.strokeStyle = `${accent}BB`
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(px - 10, py)
      ctx.lineTo(px - 42, py + Math.sin(now * 0.02) * 5)
      ctx.stroke()
      ctx.lineWidth = 1

      ctx.fillStyle = '#F4ECE1'
      if (hudStyle === 'cozy') {
        ctx.beginPath()
        ctx.arc(px, py, 11, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.moveTo(px + 16, py)
        ctx.lineTo(px - 12, py - 11)
        ctx.lineTo(px - 7, py)
        ctx.lineTo(px - 12, py + 11)
        ctx.closePath()
        ctx.fill()
      }

      // Game-Specific HUD Overlay
      ctx.font = '600 13px "Nunito", sans-serif'
      if (hudStyle === 'racing') {
        const kmh = Math.round(142 + streak * 14 + (keys.has('shift') ? 38 : 0))
        ctx.fillStyle = '#F4ECE1'
        ctx.fillText(`SPEED ${kmh} KM/H   ·   LAP 1 / 3   ·   DRIFT x${streak}`, 22, 32)
      } else if (hudStyle === 'cozy') {
        ctx.fillStyle = '#C8DFB4'
        ctx.fillText(`LANTERN LIGHT ${localScore}   ·   PEACEFUL MODE`, 22, 32)
      } else if (hudStyle === 'survival') {
        ctx.fillStyle = '#F4ECE1'
        ctx.fillText(`INTEGRITY ${health}%   ·   SCORE ${localScore}   ·   STREAK x${streak}`, 22, 32)
        // Health bar
        ctx.fillStyle = 'rgba(244,236,225,0.14)'
        ctx.fillRect(22, 42, 130, 6)
        ctx.fillStyle = accent
        ctx.fillRect(22, 42, (130 * health) / 100, 6)
      } else {
        ctx.fillStyle = '#F4ECE1'
        ctx.fillText(`SCORE ${String(localScore).padStart(5, '0')}   ·   COMBO x${streak}`, 22, 32)
      }

      ctx.fillStyle = 'rgba(200,188,174,0.72)'
      ctx.font = '500 12px "Nunito", sans-serif'
      ctx.fillText('Move: WASD / Arrows / Drag  ·  Shift: Boost  ·  P: Pause', 22, H - 18)

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerdown', onPointerMove)
    }
  }, [playerState, game, playTone, runId, controlsModalOpen, audioModalOpen, reportModalOpen])

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current) {
        await stageRef.current.requestFullscreen()
      } else if (document.fullscreenElement) {
        await document.exitFullscreen()
      }
    } catch {
      // ignore
    }
  }

  const handleRestart = () => {
    setScore(0)
    setRunId((r) => r + 1)
  }

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!game || sending || reportText.trim().length < 5) return
    setSending(true)
    setReportError('')
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: JSON.stringify({ gameId: game.id, topic: 'game', message: reportText.trim() }),
      })
    } catch {
      setReportError('Unable to send the report. Please try again.')
      return
    } finally {
      setSending(false)
    }
    setReportSubmitted(true)
    window.setTimeout(() => {
      setReportSubmitted(false)
      setReportText('')
      setReportModalOpen(false)
    }, 1200)
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-[#121110] flex items-center justify-center p-6">
        <EmptyState
          mascotMood="searching"
          title="Playable Build Not Found"
          description="We could not locate this game title in the QAStudio library."
          action={
            <Link to="/explore">
              <Button variant="primary">Return to Explore</Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div
      ref={stageRef}
      data-theme="dark"
      style={
        {
          '--bg-base': '#121110',
          '--bg-surface': '#191715',
          '--bg-elevated': '#211E1B',
          '--text-primary': '#F4ECE1',
          '--text-secondary': '#C8BCAE',
          '--text-muted': '#9E9386',
          '--text-faint': '#7B7166',
          '--border-subtle': 'rgba(244, 236, 225, 0.12)',
          '--border-strong': 'rgba(244, 236, 225, 0.24)',
        } as React.CSSProperties
      }
      className="h-screen w-screen bg-[#0D0C0B] text-[#F4ECE1] flex flex-col overflow-hidden select-none"
    >
      {/* Collapsible Minimal Player Toolbar */}
      <div className="relative z-30 shrink-0">
        <AnimatePresence initial={false}>
          {!toolbarCollapsed && (
            <motion.header
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 52, opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden bg-[#161412] border-b border-[#F4ECE1]/10 px-3 sm:px-5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/game/${game.slug}`)}
                  iconLeft={<LogOut className="w-3.5 h-3.5 rotate-180" />}
                  className="text-xs px-2.5 text-[#C8BCAE] hover:text-[#F4ECE1]"
                >
                  <span className="hidden sm:inline">Back to Details</span>
                </Button>
                <div className="h-4 w-px bg-[#F4ECE1]/12 hidden sm:block" />
                <span className="font-display font-semibold text-sm text-[#F4ECE1] truncate">
                  {game.title}
                </span>
                <span className="hidden md:inline-flex shrink-0">
                  <Badge tone="neutral" className="capitalize whitespace-nowrap">
                    {game.theme.hudStyle} HUD
                  </Badge>
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5">
                {session.isAuthenticated && (
                  <div className="hidden xl:flex items-center gap-2 pr-2 mr-1 border-r border-[#F4ECE1]/10">
                    <div className="rounded-lg overflow-hidden bg-[#211E1B]">
                      <CharacterAvatar config={session.character} size="xs" />
                    </div>
                    <span className="text-xs text-[#92877A]">{session.character.name}</span>
                  </div>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setPlayerState((prev) =>
                      prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev
                    )
                  }
                  disabled={playerState === 'loading' || playerState === 'initializing'}
                  className="text-[#C8BCAE] hover:text-[#F4ECE1]"
                  iconLeft={
                    playerState === 'paused' ? (
                      <Play className="w-3.5 h-3.5 fill-current text-[#DF6A43]" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )
                  }
                >
                  <span className="hidden md:inline">
                    {playerState === 'paused' ? 'Resume' : 'Pause'}
                  </span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRestart}
                  className="text-[#C8BCAE] hover:text-[#F4ECE1]"
                  iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
                  title="Restart"
                >
                  <span className="hidden lg:inline">Restart</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setControlsModalOpen(true)}
                  className="text-[#C8BCAE] hover:text-[#F4ECE1]"
                  iconLeft={<Keyboard className="w-3.5 h-3.5" />}
                  title="Controls guide"
                >
                  <span className="hidden lg:inline">Controls</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAudioModalOpen(true)}
                  className="text-[#C8BCAE] hover:text-[#F4ECE1]"
                  iconLeft={
                    muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#DF6A43]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )
                  }
                  title="Audio settings"
                >
                  <span className="hidden xl:inline">Audio</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setReportModalOpen(true)}
                  className="text-[#C8BCAE] hover:text-[#F4ECE1]"
                  iconLeft={<Flag className="w-3.5 h-3.5" />}
                  title="Report issue"
                >
                  <span className="hidden xl:inline">Report</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleToggleFullscreen}
                  className="text-[#F4ECE1] border-[#F4ECE1]/20"
                  iconLeft={
                    isFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )
                  }
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                />
              </div>
            </motion.header>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setToolbarCollapsed((v) => !v)}
          aria-label={toolbarCollapsed ? 'Expand player toolbar' : 'Collapse player toolbar'}
          className="absolute left-1/2 -translate-x-1/2 -bottom-5 z-30 h-5 px-3 bg-[#191715] border border-t-0 border-[#F4ECE1]/15 rounded-b-lg text-[#92877A] hover:text-[#F4ECE1] flex items-center gap-1 text-[10px] cursor-pointer"
        >
          {toolbarCollapsed ? (
            <>
              <ChevronDown className="w-3 h-3" />
              <span>HUD</span>
            </>
          ) : (
            <ChevronUp className="w-3 h-3" />
          )}
        </button>
      </div>

      {/* Main Maximized Game Viewport */}
      <main className="relative flex-1 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div className="relative w-full h-full max-w-[1360px] max-h-[780px] aspect-[16/9] bg-[#121110] border border-[#F4ECE1]/12 rounded-xl overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className={`w-full h-full object-contain block ${
              playerState === 'playing' || playerState === 'paused' ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* GAME-SPECIFIC THEMED LOADING / INITIALIZING SCREEN */}
          <AnimatePresence>
            {(playerState === 'loading' || playerState === 'initializing') && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-[#121110] flex flex-col items-center justify-center p-6 text-center"
              >
                <QuboMascot mood={game.theme.mascotLoadingMood} size="md" className="mb-3" />
                <span
                  className="text-xs font-semibold mb-1"
                  style={{ color: game.theme.primaryAccent }}
                >
                  {playerState === 'loading'
                    ? 'Loading game...'
                    : 'Initializing controls & audio...'}
                </span>
                <h2 className="font-display font-semibold text-2xl text-[#F4ECE1] mb-3">
                  {game.title}
                </h2>
                <p className="text-xs text-[#C8BCAE] max-w-md bg-[#191715] border border-[#F4ECE1]/12 rounded-xl px-4 py-2.5 mb-5">
                  Tip: {game.loadingTip}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/game/${game.slug}`)}
                  className="text-xs text-[#92877A]"
                >
                  Cancel & Return
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* READY TO PLAY */}
          {playerState === 'ready' && (
            <div className="absolute inset-0 bg-[#121110]/90 flex flex-col items-center justify-center p-6 text-center">
              <QuboMascot mood="holding-gamepad" size="md" className="mb-3" />
              <h2 className="font-display font-semibold text-2xl text-[#F4ECE1] mb-2">
                {game.title} is Ready
              </h2>
              <p className="text-xs text-[#C8BCAE] max-w-md mb-5">{game.loadingTip}</p>
              <Button
                variant="primary"
                size="lg"
                onClick={() => setPlayerState('playing')}
                iconLeft={<Play className="w-4 h-4 fill-current" />}
              >
                Start Session
              </Button>
            </div>
          )}

          {/* PAUSED */}
          {playerState === 'paused' && (
            <div className="absolute inset-0 bg-[#121110]/84 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center">
              <span className="text-xs font-semibold text-[#D9A756] mb-1">Session Paused</span>
              <h2 className="font-display font-semibold text-3xl text-[#F4ECE1] mb-2">
                {game.title}
              </h2>
              <p className="text-xs text-[#92877A] mb-6">Current Score: {score}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setPlayerState('playing')}
                  iconLeft={<Play className="w-4 h-4 fill-current" />}
                >
                  Resume Play
                </Button>
                <Button variant="secondary" size="md" onClick={handleRestart}>
                  Restart
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => navigate(`/game/${game.slug}`)}
                  className="text-[#C8BCAE]"
                >
                  Exit
                </Button>
              </div>
            </div>
          )}

          {/* RECONNECTING */}
          {playerState === 'reconnecting' && (
            <div className="absolute inset-0 bg-[#121110]/92 flex flex-col items-center justify-center p-6 text-center">
              <QuboMascot mood="fixing" size="md" className="mb-3" />
              <WifiOff className="w-5 h-5 text-[#D9A756] mb-2" />
              <h2 className="font-display font-semibold text-xl text-[#F4ECE1] mb-1">
                Reconnecting Session
              </h2>
              <p className="text-xs text-[#92877A] max-w-sm mb-5">
                Network hiccup detected. Your local progress is safe while we restore the connection.
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setPlayerState('playing')}
                iconLeft={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Reconnect Now
              </Button>
            </div>
          )}

          {/* GAME ERROR / UNAVAILABLE */}
          {playerState === 'error' && (
            <div className="absolute inset-0 bg-[#121110] flex flex-col items-center justify-center p-6 text-center">
              <QuboMascot mood="error" size="md" className="mb-3" />
              <h2 className="font-display font-semibold text-2xl text-[#F4ECE1] mb-2">
                Game Build Unavailable
              </h2>
              <p className="text-sm text-[#92877A] max-w-md mb-6">
                {game.title} is scheduled for {game.releaseDate} or encountered a runtime error.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="primary" onClick={() => navigate(`/game/${game.slug}`)}>
                  Back to Details
                </Button>
                <Button variant="secondary" onClick={() => setPlayerState('playing')}>
                  Retry Launch
                </Button>
              </div>
            </div>
          )}

          {/* UNSUPPORTED DEVICE */}
          {playerState === 'unsupported' && (
            <div className="absolute inset-0 bg-[#121110] flex flex-col items-center justify-center p-6 text-center">
              <MonitorOff className="w-8 h-8 text-[#DF6A43] mb-3" />
              <h2 className="font-display font-semibold text-2xl text-[#F4ECE1] mb-2">
                Unsupported Input Device
              </h2>
              <p className="text-sm text-[#92877A] max-w-md mb-6">
                This title is tuned for {game.devices.join(' / ')} input. Connect a keyboard or gamepad, or continue with touch pointer emulation.
              </p>
              <div className="flex gap-3">
                <Button variant="primary" onClick={() => setPlayerState('playing')}>
                  Continue with Touch Controls
                </Button>
                <Button variant="secondary" onClick={() => navigate(`/game/${game.slug}`)}>
                  Exit
                </Button>
              </div>
            </div>
          )}

          {/* SESSION EXPIRED */}
          {playerState === 'expired' && (
            <div className="absolute inset-0 bg-[#121110]/94 flex flex-col items-center justify-center p-6 text-center">
              <QuboMascot mood="sleeping" size="md" className="mb-3" />
              <h2 className="font-display font-semibold text-xl text-[#F4ECE1] mb-2">
                Session Expired
              </h2>
              <p className="text-xs text-[#92877A] max-w-sm mb-5">
                Your play session timed out after inactivity. Resume to start a fresh session.
              </p>
              <Button variant="primary" size="md" onClick={handleRestart}>
                Start Fresh Session
              </Button>
            </div>
          )}

          {/* GAME COMPLETED / VICTORY */}
          {playerState === 'completed' && (
            <div className="absolute inset-0 bg-[#121110]/92 flex flex-col items-center justify-center p-6 text-center">
              <QuboMascot mood="celebrating" size="md" className="mb-3" />
              <span className="text-xs font-semibold text-[#98B47D] mb-1">Run Complete</span>
              <h2 className="font-display font-semibold text-3xl text-[#F4ECE1] mb-2">
                Well Played!
              </h2>
              <p className="text-sm text-[#C8BCAE] mb-6">
                Final Score: <strong className="text-[#F4ECE1]">{score}</strong>
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="primary" size="md" onClick={handleRestart}>
                  Play Again
                </Button>
                <Button variant="secondary" size="md" onClick={() => navigate('/explore')}>
                  Discover Next World
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Quick In-Game Visual Controls Modal */}
      <Modal
        isOpen={controlsModalOpen}
        onClose={() => setControlsModalOpen(false)}
        title="Controls Guide"
        maxWidthClass="max-w-lg"
      >
        <div className="p-6">
          <h3 className="font-display font-semibold text-lg text-[var(--text-primary)] mb-1">
            {game.title} Controls
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Use WASD or arrows to move, Shift to boost, P to pause, or drag on a touchscreen.
          </p>
          <ControlsVisualGuide game={game} compact />
        </div>
      </Modal>

      {/* Audio Settings Modal */}
      <Modal
        isOpen={audioModalOpen}
        onClose={() => setAudioModalOpen(false)}
        title="Audio Settings"
        maxWidthClass="max-w-sm"
      >
        <div className="p-6 space-y-5">
          <h3 className="font-display font-semibold text-lg text-[var(--text-primary)]">
            Audio Settings
          </h3>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Mute Game Audio</span>
            <Button
              variant={muted ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? 'Muted' : 'Active'}
            </Button>
          </div>
          <div>
            <div className="flex justify-between text-xs text-[var(--text-muted)] mb-2">
              <span>SFX Volume</span>
              <span>{muted ? 0 : volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false)
                setVolume(Number(e.target.value))
              }}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
          </div>
        </div>
      </Modal>

      {/* Report Issue Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Report Issue"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleReportSubmit} className="p-6 space-y-4">
          <h3 className="font-display font-semibold text-lg text-[var(--text-primary)]">
            Report Issue
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Describe any visual glitch, audio bug, or input problem.
          </p>
          {reportError && <p role="alert">{reportError}</p>}
          {reportSubmitted ? (
            <div className="p-4 bg-[var(--accent-sage)]/15 border border-[var(--accent-sage)]/35 rounded-xl text-xs text-[var(--accent-sage)]">
              Issue report received. Thank you for helping improve QAStudio.
            </div>
          ) : (
            <>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={2000}
                disabled={sending}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="What happened in the game viewport?"
                className="w-full p-3 text-sm bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setReportModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Submit Report
                </Button>
              </div>
            </>
          )}
        </form>
      </Modal>
    </div>
  )
}
