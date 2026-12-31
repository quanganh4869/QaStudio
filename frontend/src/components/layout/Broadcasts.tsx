import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Megaphone, X } from 'lucide-react'
import { apiRequest } from '../../lib/api'

export type Broadcast = {
  id: string
  title: string
  message: string
  level: string
  starts: string
  ends: string
  updated: string
  state: string
}

export function Broadcasts() {
  const [items, setItems] = useState<Broadcast[]>([])
  const [hidden, setHidden] = useState<string[]>([])
  const [root, setRoot] = useState<Element>(document.fullscreenElement ?? document.body)
  useEffect(() => {
    let alive = true
    let pending = false
    const refresh = async () => {
      if (pending || document.hidden) return
      pending = true
      try {
        const list = await apiRequest<Broadcast[]>('/broadcasts')
        if (alive) setItems(list)
      } catch {
        if (alive) setItems((old) => old.filter((m) => Date.parse(m.ends) > Date.now()))
      } finally {
        pending = false
      }
    }
    const move = () => setRoot(document.fullscreenElement ?? document.body)
    void refresh()
    const timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    document.addEventListener('fullscreenchange', move)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      document.removeEventListener('fullscreenchange', move)
    }
  }, [])
  return createPortal(
    <div
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] w-[min(92vw,600px)] max-h-[40vh] space-y-2 overflow-auto pointer-events-none"
    >
      {items.map((m) => {
        const key = m.id + m.updated
        if (hidden.includes(key)) return null
        return (
          <article
            key={key}
            className="flex gap-3 p-4 rounded-2xl text-white shadow-xl pointer-events-auto"
            style={{
              background:
                m.level === 'critical' ? '#a02042' : m.level === 'warning' ? '#904312' : '#4338ac',
            }}
          >
            <Megaphone size={21} className="shrink-0" />
            <div className="min-w-0 flex-1 break-words">
              <strong>{m.title}</strong>
              <p className="text-sm whitespace-pre-wrap">{m.message}</p>
            </div>
            <button
              className="self-start cursor-pointer"
              aria-label="Đóng thông báo"
              onClick={() => setHidden((h) => [...h, key])}
            >
              <X size={19} />
            </button>
          </article>
        )
      })}
    </div>,
    root,
  )
}
