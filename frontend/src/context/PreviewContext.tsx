import React, { createContext, useCallback, useContext, useRef, useState } from 'react'

interface PreviewContextValue {
  activePreviewId: string | null
  schedulePreview: (id: string, delayMs?: number) => void
  activatePreviewImmediate: (id: string) => void
  stopPreview: (id?: string) => void
}

const PreviewContext = createContext<PreviewContextValue | null>(null)

export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)
  const pendingIdRef = useRef<string | null>(null)

  const clearPending = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    pendingIdRef.current = null
  }, [])

  const schedulePreview = useCallback(
    (id: string, delayMs = 460) => {
      clearPending()
      pendingIdRef.current = id
      timerRef.current = window.setTimeout(() => {
        if (pendingIdRef.current === id) {
          setActivePreviewId(id)
          timerRef.current = null
        }
      }, delayMs)
    },
    [clearPending]
  )

  const activatePreviewImmediate = useCallback(
    (id: string) => {
      clearPending()
      setActivePreviewId((prev) => (prev === id ? null : id))
    },
    [clearPending]
  )

  const stopPreview = useCallback(
    (id?: string) => {
      if (!id || pendingIdRef.current === id) {
        clearPending()
      }
      setActivePreviewId((prev) => {
        if (!id || prev === id) return null
        return prev
      })
    },
    [clearPending]
  )

  return (
    <PreviewContext.Provider
      value={{
        activePreviewId,
        schedulePreview,
        activatePreviewImmediate,
        stopPreview,
      }}
    >
      {children}
    </PreviewContext.Provider>
  )
}

export function usePreview() {
  const ctx = useContext(PreviewContext)
  if (!ctx) throw new Error('usePreview must be used inside PreviewProvider')
  return ctx
}
