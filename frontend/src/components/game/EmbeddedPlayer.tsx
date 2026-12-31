import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Keyboard, Maximize, Minimize, Pause, Volume2, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { daNang } from '../../data/daNang'
import { chieuNayDaBong } from '../../data/chieuNayDaBong'
import { neoArcadia } from '../../data/neoArcadia'
import type { Game } from '../../types'

type Runtime = NonNullable<Game['runtime']>
type Phase = 'loading' | 'ready' | 'playing' | 'paused' | 'error'

function checkDevice(runtime: Runtime) {
  if (matchMedia('(pointer: coarse) and (hover: none)').matches) return false
  if (runtime.requiresPointerLock && !document.body.requestPointerLock) return false
  if (!runtime.requiresWebGL2) return true
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return Boolean(gl)
}

export function EmbeddedPlayer({game, runtime}: {game: Game, runtime: Runtime}) {
  const { session, language, recordPlaySession, updatePlayStats, localizeGame, t } = useApp()
  const displayTitle = localizeGame(game).title
  const navigate = useNavigate()
  const vi = language === 'vi'
  const detail = '/game/' + game.slug
  const [supported] = useState(() => checkDevice(runtime))
  const [phase, setPhase] = useState<Phase>('loading')
  const [attempt, setAttempt] = useState(0)
  const [volume, setVolume] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [controls, setControls] = useState(false)
  const [slow, setSlow] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const playing = useRef(false)
  const startedAt = useRef<number | null>(null)
  const startSession = useEffectEvent(() => recordPlaySession(game.id))
  const flushStats = useEffectEvent((score?: number) => {
    if (!playing.current) return
    const seconds = startedAt.current === null ? 0 : Math.round((performance.now() - startedAt.current) / 1000)
    startedAt.current = null
    if (seconds || score !== undefined) updatePlayStats(game.id, seconds, score)
  })
  const [url] = useState(() => {
    if (!URL.canParse(runtime.url, location.origin)) return null
    const src = new URL(runtime.url, location.origin)
    if (!['http:', 'https:'].includes(src.protocol)) return null
    src.searchParams.set('lang', language)
    return src
  })
  const origin = url?.origin
  const active = supported && url && phase !== 'error'

  useEffect(() => {
    function changed() { setFullscreen(document.fullscreenElement === stage.current) }
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])

  useEffect(() => {
    if (phase !== 'loading') return
    const timer = window.setTimeout(() => setSlow(true), 15000)
    const timeout = window.setTimeout(() => setPhase('error'), loaded ? 5000 : 120000)
    return () => {
      clearTimeout(timer)
      clearTimeout(timeout)
    }
  }, [attempt, phase, loaded])

  useEffect(() => {
    if (!origin) return
    function receive(event: MessageEvent) {
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== origin) return
      switch (event.data?.type) {
        case 'GAME_LOADING': setPhase('loading'); break
        case 'GAME_READY':
          flushStats()
          playing.current = false
          setPhase('ready')
          break
        case 'GAME_STARTED':
          if (!playing.current) startSession()
          startedAt.current ??= performance.now()
          playing.current = true
          setPhase('playing')
          break
        case 'GAME_PAUSED':
          flushStats()
          setPhase('paused')
          break
        case 'GAME_RESUMED':
          startedAt.current ??= performance.now()
          setPhase('playing')
          break
        case 'GAME_OVER':
          flushStats(Number.isSafeInteger(event.data.score) ? event.data.score : undefined)
          playing.current = false
          setPhase('ready')
          break
        case 'GAME_EXIT': navigate(detail); break
        case 'GAME_ERROR':
          flushStats()
          setPhase('error')
          break
      }
    }
    window.addEventListener('message', receive)
    return () => {
      window.removeEventListener('message', receive)
      flushStats()
    }
  }, [detail, navigate, origin])

  useEffect(() => {
    if (origin && phase !== 'loading') {
      frame.current?.contentWindow?.postMessage({type: 'SET_VOLUME', value: volume}, origin)
    }
  }, [origin, volume, phase])

  if (!session.isAuthenticated) return <Navigate replace to={detail} />
  if (!session.hasCharacter) return <Navigate replace to={'/character-creator?next=/play/' + game.slug} />

  function pause() {
    if (origin) frame.current?.contentWindow?.postMessage({type: 'PAUSE_GAME'}, origin)
  }
  function retry() {
    playing.current = false
    setLoaded(false)
    setSlow(false)
    setPhase('loading')
    setAttempt(n => n + 1)
  }
  const bindings =
    vi && game.id === 'neo-arcadia'
      ? neoArcadia(true).controls
      : vi && game.id === 'da-nang-3586'
        ? daNang(true).controls
        : vi && game.id === 'chieu-nay-da-bong'
          ? chieuNayDaBong(true).controls
          : game.controls
  const retryLabel = vi ? 'Thử lại' : 'Retry'
  const exitLabel = vi ? 'Thoát game' : 'Exit game'
  const helpLabel = vi ? 'Điều khiển' : 'Controls'
  const barVisible = phase !== 'playing' || controls

  return (
    <div ref={stage} className="relative h-screen w-screen overflow-hidden bg-[#101214] text-[#f4ece1]">
      {active && <iframe
        key={attempt}
        ref={frame}
        title={game.title}
        src={url.href}
        allow="fullscreen; autoplay"
        sandbox="allow-scripts allow-same-origin allow-pointer-lock"
        onLoad={() => setLoaded(true)}
        onError={() => setPhase('error')}
        className="absolute inset-0 h-full w-full border-0"
      />}
      {(!active || phase === 'loading') && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[#101214] px-6 text-center">
          <h1 className="font-display text-3xl">{displayTitle}</h1>
          {!supported ? <p>{vi ? 'Cần máy tính có WebGL 2, bàn phím và chuột.' : 'Requires desktop WebGL 2, keyboard and mouse.'}</p>
            : !url || phase === 'error' ? <p>{vi ? 'Không thể kết nối với game.' : 'Could not connect to the game.'}</p>
            : <p>{vi ? 'Đang khởi tạo game…' : 'Starting game…'}</p>}
          {supported && url && (phase === 'error' || slow) &&
            <button className="rounded-lg bg-[#df6a43] px-5 py-3 text-black" onClick={retry}>{retryLabel}</button>}
          <Link to={detail} className="underline">{t.landing.gameDetails}</Link>
        </div>
      )}
      <header className={'absolute inset-x-0 top-0 flex items-center gap-3 bg-black/85 px-4 py-2 text-sm transition-transform focus-within:translate-y-0 [&_button]:cursor-pointer [&_button]:p-2 ' +
        (barVisible ? '' : '-translate-y-full hover:translate-y-0')}>
        <Link to={detail} className="flex items-center gap-2 py-2"><ArrowLeft size={17}/>{exitLabel}</Link>
        <span className="mr-auto hidden sm:block">{displayTitle} · {game.version}</span>
        {active && <>
          <Volume2 size={16}/>
          <input aria-label={vi ? 'Âm lượng' : 'Volume'} className="w-20 accent-orange-500" type="range" min="0" max="1" step=".05" value={volume} onChange={e => setVolume(e.target.valueAsNumber)}/>
          <button aria-label={helpLabel} onClick={() => {pause(); setControls(!controls)}}><Keyboard size={19}/></button>
          {phase === 'playing' && <button aria-label={vi ? 'Tạm dừng' : 'Pause'} onClick={pause}><Pause size={18}/></button>}
          {document.fullscreenEnabled && <button aria-label={vi ? 'Toàn màn hình' : 'Fullscreen'} onClick={() => {
            const change = fullscreen ? document.exitFullscreen() : stage.current?.requestFullscreen()
            void change?.catch(() => setFullscreen(Boolean(document.fullscreenElement)))
          }}>{fullscreen ? <Minimize size={18}/> : <Maximize size={18}/>}</button>}
        </>}
      </header>
      {controls && <aside className="absolute right-4 top-16 max-h-[75vh] w-72 overflow-auto rounded-xl bg-zinc-950 p-5 shadow-xl">
        <button className="float-right" aria-label={vi ? 'Đóng' : 'Close'} onClick={() => {setControls(false); frame.current?.focus()}}><X size={18}/></button>
        <h2 className="mb-4 font-semibold">{helpLabel}</h2>
        {bindings.map(binding => <p className="mb-2 flex justify-between gap-3 text-sm" key={binding.action}>
          <kbd className="text-orange-300">{binding.keys.join(' ')}</kbd>{binding.action}
        </p>)}
      </aside>}
    </div>
  )
}
