import React, { createContext, useContext, useEffect, useState } from 'react'
import type { CharacterConfig, Game, UserSession } from '../types'
import { daNang } from '../data/daNang'
import { chieuNayDaBong } from '../data/chieuNayDaBong'
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  GAME_VI_COPY,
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
  hasCharacter: false,
  character: DEFAULT_CHARACTER,
  level: 7,
  xpPercent: 64,
  favorites: ['da-nang-3586'],
  library: ['da-nang-3586'],
  history: [
    { gameId: 'da-nang-3586', lastPlayed: 'Today', sessions: 1, bestScore: 0 },
  ],
}

interface AuthModalState {
  isOpen: boolean
  pendingRedirect: string | null
  reason: string | null
}

interface AppContextValue {
  session: UserSession
  theme: ThemeMode
  language: Language
  t: (typeof UI_COPY)['en'] | (typeof UI_COPY)['vi']
  toggleTheme: () => void
  setLanguage: (lang: Language) => void
  toggleLanguage: () => void
  localizeGame: (game: Game) => { subtitle: string; shortDescription: string }
  localizeGenre: (genre: Game['genre']) => string
  localizeCategory: (cat: Game['categories'][number]) => string
  localizeMood: (mood: Game['moods'][number]) => string
  localizeDifficulty: (diff: Game['difficulty']) => string
  localizePlaytime: (pt: Game['playtimeBucket']) => string
  localizeInput: (inp: Game['inputMethods'][number]) => string
  authModal: AuthModalState
  openAuthModal: (options?: { pendingRedirect?: string; reason?: string }) => void
  closeAuthModal: () => void
  signInDemo: (asNewUser?: boolean) => void
  signOut: () => void
  saveCharacter: (config: CharacterConfig) => void
  toggleFavorite: (gameId: string) => void
  addToLibrary: (gameId: string) => void
  recordPlaySession: (gameId: string, score?: number) => void
  updatePlayStats: (gameId: string, seconds: number, score?: number) => void
}

const STORAGE_KEY = 'sable_demo_session_v1'
const THEME_KEY = 'sable_theme_v1'
const LANG_KEY = 'sable_lang_v1'

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        return { ...DEFAULT_SESSION, ...JSON.parse(saved) }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SESSION
  })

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
    return 'en'
  })

  const [authModal, setAuthModal] = useState<AuthModalState>({
    isOpen: false,
    pendingRedirect: null,
    reason: null,
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      // ignore storage errors
    }
  }, [session])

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

  const localizeGame = (game: Game) => {
    if (language === 'vi' && game.id === 'da-nang-3586') return daNang(true)
    if (language === 'vi' && game.id === 'chieu-nay-da-bong') return chieuNayDaBong(true)
    if (language === 'vi' && GAME_VI_COPY[game.id]) {
      return GAME_VI_COPY[game.id]
    }
    return {
      subtitle: game.subtitle,
      shortDescription: game.shortDescription,
    }
  }

  const localizeGenre = (genre: Game['genre']) => GENRE_LABELS[language][genre]
  const localizeCategory = (cat: Game['categories'][number]) => CATEGORY_LABELS[language][cat]
  const localizeMood = (mood: Game['moods'][number]) => MOOD_LABELS[language][mood]
  const localizeDifficulty = (diff: Game['difficulty']) => DIFFICULTY_LABELS[language][diff]
  const localizePlaytime = (pt: Game['playtimeBucket']) => PLAYTIME_LABELS[language][pt]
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

  const signInDemo = (asNewUser = true) => {
    setSession((prev) => ({
      ...prev,
      isAuthenticated: true,
      email: 'player@qastudio.play',
      hasCharacter: asNewUser ? false : prev.hasCharacter || true,
    }))
  }

  const signOut = () => {
    setSession((prev) => ({
      ...prev,
      isAuthenticated: false,
      email: '',
    }))
  }

  const saveCharacter = (config: CharacterConfig) => {
    setSession((prev) => ({
      ...prev,
      hasCharacter: true,
      character: config,
    }))
  }

  const toggleFavorite = (gameId: string) => {
    setSession((prev) => {
      const exists = prev.favorites.includes(gameId)
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== gameId)
          : [...prev.favorites, gameId],
      }
    })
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
        bestScore:
          score !== undefined
            ? Math.max(score, existing?.bestScore ?? 0)
            : existing?.bestScore,
      }
      const otherEntries = prev.history.filter((h) => h.gameId !== gameId)
      return {
        ...prev,
        library: prev.library.includes(gameId) ? prev.library : [gameId, ...prev.library],
        history: [updatedEntry, ...otherEntries],
      }
    })
  }

  const updatePlayStats = (gameId: string, seconds: number, score?: number) => {
    setSession(prev => ({
      ...prev,
      history: prev.history.map(entry => entry.gameId !== gameId ? entry : {
        ...entry,
        playSeconds: (entry.playSeconds ?? 0) + seconds,
        bestScore: score === undefined ? entry.bestScore : Math.max(entry.bestScore ?? 0, score),
      }),
    }))
  }

  return (
    <AppContext.Provider
      value={{
        session,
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
        signInDemo,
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
