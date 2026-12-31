import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

interface TrailerVideoProps {
  src: string
  poster: string
  title: string
}

const MODERATE_VOLUME = 0.35

export function TrailerVideo({ src, poster, title }: TrailerVideoProps) {
  const ref = useRef<HTMLVideoElement>(null)
  const reducedMotion = useReducedMotion()
  const [failedSource, setFailedSource] = useState<string | null>(null)

  useEffect(() => {
    const video = ref.current
    if (!video || reducedMotion) return

    let active = true
    const playWithModerateAudio = async () => {
      if (!active || !video) return
      video.volume = MODERATE_VOLUME
      video.muted = false
      try {
        await video.play()
      } catch {
        // Browser blocked unmuted autoplay before first user gesture — autoplay muted, then unmute on first interaction
        video.muted = true
        await video.play().catch(() => {})
      }
    }

    const unlockAudio = () => {
      if (!video) return
      video.volume = MODERATE_VOLUME
      video.muted = false
      if (video.paused) void video.play().catch(() => {})
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.35) {
          void playWithModerateAudio()
        } else {
          video.pause()
        }
      },
      { threshold: 0.35 }
    )
    observer.observe(video)
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    window.addEventListener('keydown', unlockAudio, { once: true })

    return () => {
      active = false
      observer.disconnect()
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [src, reducedMotion])

  if (failedSource === src) {
    return <img src={poster} alt={title} className="w-full h-full object-contain" />
  }

  return (
    <video
      ref={ref}
      key={src}
      src={src}
      poster={poster}
      aria-label={`Trailer · ${title}`}
      autoPlay
      loop
      playsInline
      onError={() => setFailedSource(src)}
      className="block w-full h-full object-cover bg-black"
    />
  )
}
