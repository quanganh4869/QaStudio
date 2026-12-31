import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react'
import { GENRES } from '../../data/games'
import { useApp } from '../../context/AppContext'
import { CharacterAvatar } from '../character/CharacterAvatar'
import { Button } from '../ui/Primitives'
import { NavSquiggle } from '../sketchbook/SketchbookProps'

export function Navbar() {
  const {
    session,
    theme,
    language,
    t,
    toggleTheme,
    toggleLanguage,
    localizeGenre,
    openAuthModal,
    signOut,
  } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const [scrolled, setScrolled] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const categoriesRef = useRef<HTMLDivElement | null>(null)
  const profileRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setCategoriesOpen(false)
    setProfileOpen(false)
    setMobileMenuOpen(false)
    setSearchOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoriesOpen(false)
        setProfileOpen(false)
        setSearchOpen(false)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60)
    }
  }, [searchOpen])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore')
    setSearchOpen(false)
    setMobileMenuOpen(false)
  }

  const isNavActive = (path: string, queryCheck?: string) => {
    if (queryCheck) {
      return location.pathname === path && location.search.includes(queryCheck)
    }
    if (path === '/explore') {
      return location.pathname === '/explore' && !location.search.includes('sort=newest')
    }
    return location.pathname === path
  }

  const isHeroTransparent = location.pathname === '/' && !scrolled && !mobileMenuOpen

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        isHeroTransparent
          ? 'bg-transparent border-b border-transparent'
          : 'bg-[var(--bg-nav-scrolled)] backdrop-blur-md border-b-[2.5px] border-[var(--border-strong)] shadow-[0_3px_0_rgba(38,32,27,0.12)]'
      }`}
    >
      <div className="max-w-[1640px] mx-auto px-3 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Handmade Tilted Sticker Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 sm:gap-2.5 group shrink-0"
          aria-label="QAStudio Home"
        >
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full -rotate-6 group-hover:rotate-0 transition-transform bg-[var(--accent)] border-[2.5px] border-[#26201b] shadow-[2px_3px_0_#26201b] flex items-center justify-center text-[#fcf8ef] font-display font-bold text-xs sm:text-sm leading-none">
            QA
          </span>
          <div className="flex flex-col leading-none">
            <span
              className={`font-display font-bold tracking-tight text-base sm:text-lg transition-colors ${
                isHeroTransparent ? 'text-[#fcf8ef]' : 'text-[var(--text-primary)]'
              }`}
            >
              QAStudio
            </span>
            <span
              className={`hidden xl:inline-block font-pixel text-sm transition-colors ${
                isHeroTransparent ? 'text-[#f2b94b]' : 'text-[var(--accent)]'
              }`}
            >
              {t.brandSub}
            </span>
          </div>
        </Link>

        {/* Center Desktop Navigation — Patrick Hand + Drawn Active Squiggle */}
        <nav className="hidden lg:flex items-center gap-2" aria-label="Main navigation">
          {[
            { label: t.nav.home, to: '/', active: isNavActive('/') },
            { label: t.nav.explore, to: '/explore', active: isNavActive('/explore') },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`relative px-3 py-1 rounded-lg font-hand text-[20px] leading-none transition-all hover:-rotate-2 ${
                isHeroTransparent
                  ? item.active
                    ? 'text-[#fcf8ef] font-bold hover:bg-white/10'
                    : 'text-[#f6eedd]/80 hover:text-[#fcf8ef] hover:bg-white/10'
                  : item.active
                    ? 'text-[var(--text-primary)] font-bold hover:bg-[var(--accent-ochre)]/30'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--accent-ochre)]/30'
              }`}
            >
              {item.label}
              {item.active && <NavSquiggle />}
            </Link>
          ))}

          {/* Categories Dropdown */}
          <div ref={categoriesRef} className="relative">
            <button
              type="button"
              onClick={() => setCategoriesOpen((v) => !v)}
              aria-expanded={categoriesOpen}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-hand text-[20px] leading-none transition-all hover:-rotate-2 cursor-pointer ${
                isHeroTransparent
                  ? categoriesOpen
                    ? 'text-[#fcf8ef] font-bold bg-white/10'
                    : 'text-[#f6eedd]/80 hover:text-[#fcf8ef] hover:bg-white/10'
                  : categoriesOpen
                    ? 'text-[var(--text-primary)] font-bold bg-[var(--accent-ochre)]/30'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--accent-ochre)]/30'
              }`}
            >
              <span>{t.nav.categories}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  categoriesOpen ? 'rotate-180 text-[var(--accent)]' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {categoriesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 top-full mt-3 w-56 ink-card p-2 z-50"
                >
                  <div className="px-2.5 py-1.5 text-xs font-bold text-[var(--text-muted)] border-b-2 border-dashed border-[var(--border-subtle)] mb-1">
                    {t.nav.browseByGenre}
                  </div>
                  <div className="grid grid-cols-1 gap-0.5">
                    <Link
                      to="/categories"
                      className="flex items-center justify-between px-2.5 py-1.5 text-[13px] font-bold text-[var(--accent)] hover:bg-[var(--accent-ochre)]/30 rounded-lg transition-colors"
                    >
                      <span>{t.explore.allGenres}</span>
                      <span className="text-xs">›</span>
                    </Link>
                    {GENRES.map((genre) => (
                      <Link
                        key={genre}
                        to={`/categories?genre=${encodeURIComponent(genre)}`}
                        className="flex items-center justify-between px-2.5 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--accent-ochre)]/30 rounded-lg transition-colors"
                      >
                        <span>{localizeGenre(genre)}</span>
                        <span className="text-xs text-[var(--text-faint)]">›</span>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {[
            {
              label: t.nav.newReleases,
              to: '/new-releases',
              active: isNavActive('/new-releases'),
            },
            { label: t.nav.about, to: '/about', active: isNavActive('/about') },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`relative px-3 py-1 rounded-lg font-hand text-[20px] leading-none transition-all hover:-rotate-2 ${
                isHeroTransparent
                  ? item.active
                    ? 'text-[#fcf8ef] font-bold hover:bg-white/10'
                    : 'text-[#f6eedd]/80 hover:text-[#fcf8ef] hover:bg-white/10'
                  : item.active
                    ? 'text-[var(--text-primary)] font-bold hover:bg-[var(--accent-ochre)]/30'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--accent-ochre)]/30'
              }`}
            >
              {item.label}
              {item.active && <NavSquiggle />}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Search + Language + Theme + Auth/Profile + Mobile Hamburger */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Inline Expandable Search */}
          <div className="hidden sm:flex items-center">
            <AnimatePresence initial={false} mode="wait">
              {searchOpen ? (
                <motion.form
                  key="search-form"
                  initial={{ width: 36, opacity: 0.4 }}
                  animate={{ width: 200, opacity: 1 }}
                  exit={{ width: 36, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleSearchSubmit}
                  className="relative flex items-center overflow-hidden"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.nav.searchPlaceholder}
                    aria-label={t.nav.searchPlaceholder}
                    className="w-full h-8 pl-8 pr-7 text-xs bg-[var(--bg-surface)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="absolute right-1.5 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.form>
              ) : (
                <button
                  key="search-btn"
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Open search"
                  className={`h-8 w-8 inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    isHeroTransparent
                      ? 'text-[#f6eedd]/85 hover:text-[#fcf8ef] hover:bg-white/10'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--text-primary)]/6'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
            </AnimatePresence>
          </div>

          {/* Language Switcher (hidden on <380px topbar so 320px fits cleanly; available inside mobile drawer) */}
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Chuyển sang Tiếng Việt' : 'Switch to English'}
            title={language === 'en' ? 'Switch to Tiếng Việt' : 'Switch to English'}
            className="hidden min-[380px]:inline-flex ink-btn h-8 px-2.5 items-center gap-1 text-xs font-bold bg-[var(--accent-ochre)] text-[#26201b] rounded-lg cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{language.toUpperCase()}</span>
          </button>

          {/* Theme Switcher (hidden on <380px topbar; available inside mobile drawer) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.nav.themeLight : t.nav.themeDark}
            title={theme === 'dark' ? t.nav.themeLight : t.nav.themeDark}
            className="hidden min-[440px]:inline-flex ink-btn h-8 w-8 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-lg cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-[var(--accent-ochre)]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
            )}
          </button>

          {session.isAdmin && (
            <Link to="/admin" title="Admin" aria-label="Admin"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 h-8 bg-indigo-600 text-white font-semibold text-xs">
              <Shield size={15} /><span className="hidden xl:inline">Admin</span>
            </Link>
          )}
          {/* Guest Sign In vs Logged-in Avatar Menu */}
          {!session.isAuthenticated ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openAuthModal()}
              className="h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs rounded-xl whitespace-nowrap"
            >
              {t.nav.signIn}
            </Button>
          ) : (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                aria-label="Open player menu"
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <div className="rounded-lg overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  <CharacterAvatar config={session.character} size="xs" />
                </div>
                <span className={`hidden sm:inline ${session.isAdmin ? "lg:hidden 2xl:inline" : ""} text-xs font-medium text-[var(--text-primary)] max-w-[92px] truncate`}>
                  {session.character.name}
                </span>
                <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-full mt-2.5 w-56 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl p-1.5 shadow-2xl z-50"
                  >
                    <div className="px-2.5 py-2 border-b border-[var(--border-subtle)] mb-1">
                      <p className="text-xs font-display font-semibold text-[var(--text-primary)] truncate">
                        {session.character.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        LVL {session.level} · {session.isAdmin ? 'Admin' : 'User'}
                      </p>
                    </div>
                    <Link
                      to="/profile"
                      className="flex items-center gap-2.5 px-2.5 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--text-primary)]/6 rounded-lg transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span>{t.nav.playerProfile}</span>
                    </Link>
                    <Link
                      to="/character-creator"
                      className="flex items-center gap-2.5 px-2.5 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--text-primary)]/6 rounded-lg transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{t.nav.customizeChar}</span>
                    </Link>
                    {session.isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/10 rounded-lg transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Admin Console</span>
                      </Link>
                    )}
                    <div className="my-1 border-t border-[var(--border-subtle)]" />
                    <button
                      type="button"
                      onClick={() => {
                        signOut()
                        setProfileOpen(false)
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-danger)] hover:bg-[var(--accent-danger)]/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t.nav.signOut}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className={`lg:hidden p-2 border rounded-xl cursor-pointer ${
              isHeroTransparent
                ? 'text-[#fcf8ef] border-white/40 hover:bg-white/10'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
            }`}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden max-h-[calc(100vh-4rem)] overflow-y-auto bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]"
          >
            <div className="px-4 py-4 space-y-4">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.nav.searchMobilePlaceholder}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-faint)]"
                />
              </form>

              <div className="flex flex-col gap-1">
                {[
                  { label: t.nav.home, to: '/' },
                  { label: t.nav.explore, to: '/explore' },
                  { label: t.nav.categories, to: '/categories' },
                  { label: t.nav.newReleases, to: '/new-releases' },
                  { label: t.nav.about, to: '/about' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="px-2 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-b border-[var(--border-subtle)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div>
                <p className="text-xs font-medium text-[var(--text-muted)] mb-2">
                  {t.nav.browseByGenre}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {GENRES.map((g) => (
                    <Link
                      key={g}
                      to={`/explore?genre=${encodeURIComponent(g)}`}
                      className="px-2.5 py-1 text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-lg"
                    >
                      {localizeGenre(g)}
                    </Link>
                  ))}
                </div>
              </div>
              {/* Quick Language & Theme row for narrow mobile screens */}
              <div className="flex min-[380px]:hidden items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="ink-btn h-8 px-3 inline-flex items-center gap-1.5 text-xs font-bold bg-[var(--accent-ochre)] text-[#26201b] rounded-lg cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? 'EN → VI' : 'VI → EN'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="ink-btn h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold bg-[var(--bg-base)] text-[var(--text-primary)] rounded-lg cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-[var(--accent-ochre)]" />
                      <span>{t.nav.themeLight}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                      <span>{t.nav.themeDark}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
