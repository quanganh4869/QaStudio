import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { CharacterConfig, Game, UserSession } from '../types'
import { bundledGames, uploadedGame, type CatalogGame } from '../data/games'
import { API_BASE, apiRequest, setAccessToken } from '../lib/api'
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  GENRE_LABELS,
  INPUT_LABELS,
  MOOD_LABELS,
  PLAYTIME_LABELS,
  type Language,
  type ThemeMode,
  UI_COPY,
} from '../i18n/translations'

export const DEFAULT_CHARACTER: CharacterConfig = {
  name: 'Kaelen',
  bodyType: 'athletic',
  face: 'sharp',
  hairstyle: 'swept',
  hairColor: '#1E1D21',
  skinTone: '#D4A582',
  eyes: 'focused',
  outfit: 'drifter-coat',
  accessory: 'vermilion-scarf',
}

const DEFAULT_SESSION: UserSession = {
  isAuthenticated: false,
  email: '',
  displayName: '',
  isAdmin: false,
  restrictedGames: [],
  hasCharacter: false,
  character: DEFAULT_CHARACTER,
  level: 1,
  xpPercent: 0,
  favorites: [],
  library: [],
  history: [],
}

interface AuthModalState {
  isOpen: boolean
  pendingRedirect: string | null
  reason: string | null
}

type Catalog = {
  items: CatalogGame[]
  flags: Record<string, boolean>
}

interface AppContextValue {
  games: Game[]
  authReady: boolean
  catalog: Catalog | null
  reloadCatalog: () => Promise<void>
  catalogError: boolean
  session: UserSession
  theme: ThemeMode
  language: Language
  t: (typeof UI_COPY)['en'] | (typeof UI_COPY)['vi']
  toggleTheme: () => void
  setLanguage: (lang: Language) => void
  toggleLanguage: () => void
  localizeGame: (game: Game) => { title: string; subtitle: string; shortDescription: string }
  localizeGenre: (genre: Game['genre']) => string
  localizeCategory: (cat: Game['categories'][number]) => string
  localizeMood: (mood: Game['moods'][number]) => string
  localizeDifficulty: (diff: Game['difficulty']) => string
  localizePlaytime: (pt: Game['playtimeBucket']) => string
  localizeInput: (inp: Game['inputMethods'][number]) => string
  authModal: AuthModalState
  openAuthModal: (options?: { pendingRedirect?: string; reason?: string }) => void
  closeAuthModal: () => void
  signInWithEmail: (email: string, password: string) => Promise<UserSession>
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<UserSession>
  signOut: () => void
  saveCharacter: (config: CharacterConfig) => void
  toggleFavorite: (gameId: string) => void
  addToLibrary: (gameId: string) => void
  recordPlaySession: (gameId: string, score?: number) => void
  updatePlayStats: (gameId: string, seconds: number, score?: number) => void
}

const THEME_KEY = 'sable_theme_v1'
const LANG_KEY = 'sable_lang_v1'

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession>(DEFAULT_SESSION)
  const [authReady, setAuthReady] = useState(false)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [catalogError, setCatalogError] = useState(false)
  const loadCatalog = async (signal?: AbortSignal) => {
    try {
      const data = await apiRequest<Catalog>('/games', { signal })
      if (signal?.aborted) return
      setCatalog((prev) => (JSON.stringify(prev) === JSON.stringify(data) ? prev : data))
      setCatalogError(false)
    } catch {
      if (!signal?.aborted) setCatalogError(true)
    }
  }
  const reloadCatalog = () => loadCatalog()

  useEffect(() => {
    const controller = new AbortController()
    const initial = window.setTimeout(() => void loadCatalog(controller.signal), 0)
    const timer = window.setInterval(() => {
      if (!document.hidden && !location.pathname.startsWith('/admin')) void reloadCatalog()
    }, 30000)
    window.addEventListener('focus', reloadCatalog)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
      controller.abort()
      window.removeEventListener('focus', reloadCatalog)
    }
  }, [])

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY)
      if (saved === 'light' || saved === 'dark') return saved
    } catch {
      // ignore
    }
    return 'light'
  })

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY)
      if (saved === 'vi' || saved === 'en') return saved
    } catch {
      // ignore
    }
    return navigator.language.startsWith('vi') ? 'vi' : 'en'
  })

  const [authModal, setAuthModal] = useState<AuthModalState>({
    isOpen: false,
    pendingRedirect: null,
    reason: null,
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // ignore
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    try {
      localStorage.setItem(LANG_KEY, language)
    } catch {
      // ignore
    }
  }, [language])

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  const setLanguage = (lang: Language) => setLanguageState(lang)
  const toggleLanguage = () => setLanguageState((prev) => (prev === 'en' ? 'vi' : 'en'))

  const games = useMemo(() => {
    const vi = language === 'vi'
    const bundled = bundledGames(vi)
    return (catalog?.items ?? []).flatMap<Game>((record) => {
      if (session.restrictedGames?.includes(record.id)) return []
      if (record.runtimeUrl?.startsWith('/runtime/')) {
        const cover = record.thumbnail.startsWith('/covers/')
          ? API_BASE + record.thumbnail
          : record.thumbnail
        return [uploadedGame(record, cover)]
      }
      const game = bundled.find((item) => item.id === record.id)
      if (!game) return []
      const localized = game.id === 'neo-arcadia' && record.title === 'NEON SKY FIGHTER'
      return [
        {
          ...game,
          studio: record.studio,
          subtitle: record.subtitle || game.subtitle,
          version: record.version,
          title: localized ? game.title : record.title,
        },
      ]
    })
  }, [language, catalog, session.restrictedGames])

  const localizeGame = (game: Game) => ({
    title: game.title,
    subtitle: game.subtitle,
    shortDescription: game.shortDescription,
  })

  const localizeGenre = (genre: Game['genre']) => GENRE_LABELS[language][genre]
  const localizeCategory = (cat: Game['categories'][number]) => CATEGORY_LABELS[language][cat]
  const localizeMood = (mood: Game['moods'][number]) => MOOD_LABELS[language][mood]
  const localizeDifficulty = (diff: Game['difficulty']) => (diff ? DIFFICULTY_LABELS[language][diff] : '')
  const localizePlaytime = (pt: Game['playtimeBucket']) => (pt ? PLAYTIME_LABELS[language][pt] : '')
  const localizeInput = (inp: Game['inputMethods'][number]) => INPUT_LABELS[language][inp]

  const openAuthModal = (options?: { pendingRedirect?: string; reason?: string }) => {
    setAuthModal({
      isOpen: true,
      pendingRedirect: options?.pendingRedirect ?? null,
      reason: options?.reason ?? null,
    })
  }

  const closeAuthModal = () => {
    setAuthModal({ isOpen: false, pendingRedirect: null, reason: null })
  }

  const mapBackendUser = (u: {
    email: string
    displayName?: string
    isAdmin?: boolean
    restrictedGames?: string[]
    hasCharacter?: boolean
    character?: CharacterConfig | null
    level?: number
    xpPercent?: number
    favorites?: string[]
    library?: string[]
    history?: UserSession['history']
  }): UserSession => ({
    isAuthenticated: true,
    email: u.email,
    displayName: u.displayName ?? '',
    isAdmin: Boolean(u.isAdmin),
    restrictedGames: u.restrictedGames ?? [],
    hasCharacter: Boolean(u.hasCharacter),
    character: u.character ?? DEFAULT_CHARACTER,
    level: u.level ?? 1,
    xpPercent: u.xpPercent ?? 0,
    favorites: u.favorites ?? [],
    library: u.library ?? [],
    history: u.history ?? [],
  })

  // Hydrate authenticated session from HttpOnly cookie on initial app mount
  useEffect(() => {
    let active = true
    apiRequest<Parameters<typeof mapBackendUser>[0]>('/auth/me')
      .then((user) => {
        if (active) setSession(mapBackendUser(user))
      })
      .catch(() => {
        if (active) setSession(DEFAULT_SESSION)
      })
      .finally(() => {
        if (active) setAuthReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  const signInWithEmail = async (email: string, password: string): Promise<UserSession> => {
    const res = await apiRequest<{
      accessToken: string
      user: Parameters<typeof mapBackendUser>[0]
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setAccessToken(res.accessToken)
    const next = mapBackendUser(res.user)
    setSession(next)
    return next
  }

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string,
  ): Promise<UserSession> => {
    const res = await apiRequest<{
      accessToken: string
      user: Parameters<typeof mapBackendUser>[0]
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, display_name: displayName }),
    })
    setAccessToken(res.accessToken)
    const next = mapBackendUser(res.user)
    setSession(next)
    return next
  }

  const signOut = () => {
    apiRequest('/auth/logout', { method: 'POST' })
      .catch(() => {})
      .finally(() => setAccessToken(null))
    setSession(DEFAULT_SESSION)
  }

  const saveCharacter = (config: CharacterConfig) => {
    setSession((prev) => ({
      ...prev,
      hasCharacter: true,
      character: config,
    }))
    if (session.isAuthenticated) {
      apiRequest('/profile/character', {
        method: 'PUT',
        body: JSON.stringify(config),
      }).catch(() => {})
    }
  }

  const toggleFavorite = (gameId: string) => {
    setSession((prev) => {
      const exists = prev.favorites.includes(gameId)
      return {
        ...prev,
        favorites: exists ? prev.favorites.filter((id) => id !== gameId) : [...prev.favorites, gameId],
      }
    })
    if (session.isAuthenticated) {
      apiRequest(`/profile/favorites/${encodeURIComponent(gameId)}`, {
        method: 'POST',
      }).catch(() => {})
    }
  }

  const addToLibrary = (gameId: string) => {
    setSession((prev) => {
      if (prev.library.includes(gameId)) return prev
      return {
        ...prev,
        library: [gameId, ...prev.library],
      }
    })
  }

  const recordPlaySession = (gameId: string, score?: number) => {
    setSession((prev) => {
      const existing = prev.history.find((h) => h.gameId === gameId)
      const updatedEntry = {
        ...existing,
        gameId,
        lastPlayed: new Date().toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US'),
        sessions: (existing?.sessions ?? 0) + 1,
        bestScore: score !== undefined ? Math.max(score, existing?.bestScore ?? 0) : existing?.bestScore,
      }
      const otherEntries = prev.history.filter((h) => h.gameId !== gameId)
      return {
        ...prev,
        library: prev.library.includes(gameId) ? prev.library : [gameId, ...prev.library],
        history: [updatedEntry, ...otherEntries],
      }
    })
    if (session.isAuthenticated) {
      apiRequest('/profile/history', {
        method: 'POST',
        body: JSON.stringify({ gameId, score: score ?? 0 }),
      }).catch(() => {})
    }
  }

  const updatePlayStats = (gameId: string, seconds: number, score?: number) => {
    setSession((prev) => ({
      ...prev,
      history: prev.history.map((entry) =>
        entry.gameId !== gameId
          ? entry
          : {
              ...entry,
              playSeconds: (entry.playSeconds ?? 0) + seconds,
              bestScore: score === undefined ? entry.bestScore : Math.max(entry.bestScore ?? 0, score),
            },
      ),
    }))
  }

  return (
    <AppContext.Provider
      value={{
        session,
        authReady,
        games,
        catalog,
        catalogError,
        reloadCatalog,
        theme,
        language,
        t: UI_COPY[language],
        toggleTheme,
        setLanguage,
        toggleLanguage,
        localizeGame,
        localizeGenre,
        localizeCategory,
        localizeMood,
        localizeDifficulty,
        localizePlaytime,
        localizeInput,
        authModal,
        openAuthModal,
        closeAuthModal,
        signInWithEmail,
        registerWithEmail,
        signOut,
        saveCharacter,
        toggleFavorite,
        addToLibrary,
        recordPlaySession,
        updatePlayStats,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
