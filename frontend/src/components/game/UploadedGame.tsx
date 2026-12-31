import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Expand } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { API_BASE } from '../../lib/api'

export function UploadedGame({
  url,
  title,
  id,
  slug,
}: {
  url: string
  title: string
  id: string
  slug: string
}) {
  const frame = useRef<HTMLDivElement>(null)
  const counted = useRef(false)
  const { recordPlaySession } = useApp()
  useEffect(() => {
    if (!counted.current) {
      counted.current = true
      recordPlaySession(id)
    }
  }, [id, recordPlaySession])
  return (
    <div ref={frame} className="flex flex-col bg-slate-950 h-dvh w-full text-white">
      <div className="flex items-center gap-4 px-5 py-3">
        <Link to={'/game/' + slug} aria-label="Quay lại">
          <ArrowLeft size={20} />
        </Link>
        <strong className="flex-1 truncate">{title}</strong>
        <button
          type="button"
          aria-label="Toàn màn hình"
          onClick={() =>
            document.fullscreenElement ? document.exitFullscreen() : frame.current?.requestFullscreen()
          }
        >
          <Expand size={20} />
        </button>
      </div>
      <iframe
        title={title}
        src={API_BASE + url}
        sandbox="allow-scripts allow-pointer-lock"
        allow="autoplay; gamepad"
        referrerPolicy="no-referrer"
        className="w-full flex-1 border-0"
      />
    </div>
  )
}
