import { useEffect, useRef, useState } from 'react'
import type { PreviewTheme } from '../../types'

interface GameplayPreviewCanvasProps {
  theme: PreviewTheme
  videoUrl?: string
  isActive: boolean
  onProgress?: (pct: number) => void
  onFallbackError?: () => void
}

const LOOP_DURATION_MS = 7500

export function GameplayPreviewCanvas({
  theme,
  videoUrl,
  isActive,
  onProgress,
  onFallbackError,
}: GameplayPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [videoFailed, setVideoFailed] = useState(false)

  useEffect(() => {
    if (!isActive || (videoUrl && !videoFailed)) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    const startTime = performance.now()
    const width = 480
    const height = 270
    canvas.width = width
    canvas.height = height

    const render = (now: number) => {
      const elapsed = now - startTime
      const t = elapsed / 1000
      const progress = ((elapsed % LOOP_DURATION_MS) / LOOP_DURATION_MS) * 100
      onProgress?.(progress)

      // Dark studio base
      ctx.fillStyle = '#0F0F12'
      ctx.fillRect(0, 0, width, height)

      if (theme === 'velvet' || theme === 'ashfall' || theme === 'redline') {
        // Kinetic horizon + scrolling architectural silhouettes + runner/drift particle trail
        const speed = theme === 'redline' ? 190 : 120
        const accent = theme === 'redline' ? '#DF6A43' : '#D9A756'

        // Sky gradient
        const grad = ctx.createLinearGradient(0, 0, 0, height)
        grad.addColorStop(0, '#161418')
        grad.addColorStop(0.65, '#251916')
        grad.addColorStop(1, '#121110')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, width, height)

        // Parallax brutalist towers
        for (let i = 0; i < 9; i++) {
          const bx = ((i * 86 - t * speed * 0.4) % (width + 120) + width + 120) % (width + 120) - 60
          const bh = 65 + ((i * 37) % 90)
          ctx.fillStyle = i % 2 === 0 ? '#18171B' : '#1E1B1E'
          ctx.fillRect(bx, height - 62 - bh, 52, bh)
          ctx.fillStyle = 'rgba(232,74,39,0.22)'
          ctx.fillRect(bx + 8, height - 62 - bh + 12, 36, 2)
        }

        // Ground deck
        ctx.fillStyle = '#0A0A0C'
        ctx.fillRect(0, height - 62, width, 62)
        ctx.strokeStyle = 'rgba(242,239,233,0.22)'
        ctx.beginPath()
        ctx.moveTo(0, height - 62)
        ctx.lineTo(width, height - 62)
        ctx.stroke()

        // Moving obstacles / light gates
        for (let i = 0; i < 4; i++) {
          const ox = ((i * 150 - t * speed) % (width + 120) + width + 120) % (width + 120) - 40
          ctx.fillStyle = accent
          ctx.fillRect(ox, height - 88, 6, 26)
        }

        // Player silhouette vaulting
        const jumpY = Math.abs(Math.sin(t * 3.4)) * 34
        const px = 110
        const py = height - 80 - jumpY
        ctx.fillStyle = '#F4ECE1'
        ctx.fillRect(px, py, 12, 18)
        // Flowing vermilion scarf / taillight streak
        ctx.strokeStyle = '#DF6A43'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(px, py + 6)
        ctx.quadraticCurveTo(px - 26, py + 4 + Math.sin(t * 14) * 5, px - 52, py + 11)
        ctx.stroke()
        ctx.lineWidth = 1
      } else if (theme === 'signal' || theme === 'echo') {
        // Oscilloscope / acoustic standing wave simulation
        ctx.strokeStyle = 'rgba(242,239,233,0.06)'
        for (let x = 0; x < width; x += 40) {
          ctx.beginPath()
          ctx.moveTo(x, 0)
          ctx.lineTo(x, height)
          ctx.stroke()
        }
        for (let y = 0; y < height; y += 45) {
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
          ctx.stroke()
        }

        // Concentric radar / sound rings
        for (let r = 0; r < 4; r++) {
          const radius = ((t * 45 + r * 48) % 190) + 12
          ctx.strokeStyle = `rgba(217, 160, 67, ${Math.max(0, 0.45 - radius / 420)})`
          ctx.beginPath()
          ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2)
          ctx.stroke()
        }

        // Live waveform
        ctx.strokeStyle = '#DF6A43'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        for (let x = 0; x <= width; x += 4) {
          const amp = 32 + Math.sin(t * 2.1 + x * 0.02) * 24
          const y =
            height / 2 +
            Math.sin(x * 0.045 - t * 6.5) * amp * Math.sin((x / width) * Math.PI)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
        ctx.lineWidth = 1
      } else {
        // Atmospheric world camera pan + floating ember/lantern motes + astrolabe/colossus motion
        const grad = ctx.createRadialGradient(
          width * (0.45 + Math.sin(t * 0.6) * 0.12),
          height * 0.4,
          10,
          width * 0.5,
          height * 0.5,
          260
        )
        grad.addColorStop(0, 'rgba(217, 160, 67, 0.24)')
        grad.addColorStop(0.55, 'rgba(232, 74, 39, 0.08)')
        grad.addColorStop(1, '#121110')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, width, height)

        // Rotating geometric astrolabe / architectural monolith
        ctx.save()
        ctx.translate(width * 0.54, height * 0.46)
        ctx.rotate(t * 0.35)
        ctx.strokeStyle = 'rgba(242, 239, 233, 0.25)'
        ctx.lineWidth = 1.5
        ctx.strokeRect(-48, -48, 96, 96)
        ctx.rotate(t * 0.25)
        ctx.strokeStyle = 'rgba(232, 74, 39, 0.6)'
        ctx.beginPath()
        ctx.arc(0, 0, 62, 0, Math.PI * 1.45)
        ctx.stroke()
        ctx.restore()

        // Drifting ember particles
        for (let i = 0; i < 24; i++) {
          const ex = ((i * 53 + t * (16 + (i % 5) * 6)) % width)
          const ey = ((i * 37 - t * (12 + (i % 4) * 5)) % height + height) % height
          ctx.fillStyle = i % 3 === 0 ? '#DF6A43' : '#D9A756'
          ctx.fillRect(ex, ey, 2.5, 2.5)
        }

        // Foreground silhouette horizon
        ctx.fillStyle = '#0A0A0D'
        ctx.beginPath()
        ctx.moveTo(0, height)
        ctx.lineTo(0, height - 48)
        ctx.lineTo(150, height - 62)
        ctx.lineTo(310, height - 40)
        ctx.lineTo(width, height - 56)
        ctx.lineTo(width, height)
        ctx.closePath()
        ctx.fill()
      }

      // Subtle CRT/Editorial HUD corner telemetry (bottom-left to avoid top badges)
      ctx.fillStyle = 'rgba(242,239,233,0.48)'
      ctx.font = '10px "Space Mono", monospace'
      ctx.fillText(`LIVE PREVIEW // 60 FPS`, 12, height - 14)

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [isActive, theme, videoUrl, videoFailed, onProgress])

  if (videoUrl && !videoFailed) {
    return (
      <video
        src={videoUrl}
        muted
        playsInline
        autoPlay
        loop
        onTimeUpdate={(e) => {
          const el = e.currentTarget
          if (el.duration > 0) {
            onProgress?.((el.currentTime / el.duration) * 100)
          }
        }}
        onError={() => {
          setVideoFailed(true)
          onFallbackError?.()
        }}
        className="w-full h-full object-cover"
      />
    )
  }

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-cover block"
      aria-hidden="true"
    />
  )
}
