import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AppProvider } from './context/AppContext'
import { PreviewProvider } from './context/PreviewContext'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { AuthModal } from './components/auth/AuthModal'
import { AmbientMarginArt } from './components/illustrations/AmbientMarginArt'
import { LandingPage } from './pages/LandingPage'
import { ExplorePage } from './pages/ExplorePage'
import { GameDetailPage } from './pages/GameDetailPage'
import { CharacterCreatorPage } from './pages/CharacterCreatorPage'
import { ProfilePage } from './pages/ProfilePage'
import { GamePlayerPage } from './pages/GamePlayerPage'
import { AboutPage } from './pages/AboutPage'
import { FaqPage } from './pages/FaqPage'
import { LegalPage } from './pages/LegalPage'
import { NotFoundPage } from './pages/NotFoundPage'

const AdminApp = lazy(() => import('./admin/AdminApp'))

function AppShell() {
  const location = useLocation()
  const isPlayerRoute = location.pathname.startsWith('/play/')
  const isAdminRoute = location.pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#f6f7f9] text-slate-500 flex items-center justify-center text-sm">
            Đang tải trang quản trị QAStudio...
          </div>
        }
      >
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </Suspense>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      <div className="grain-overlay" aria-hidden="true" />
      {!isPlayerRoute && <AmbientMarginArt />}
      {!isPlayerRoute && <Navbar />}
      <AuthModal />

      <div className="flex-1">
        <AnimatePresence
          mode="wait"
          onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Routes location={location}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/game/:slug" element={<GameDetailPage />} />
              <Route path="/character-creator" element={<CharacterCreatorPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/play/:slug" element={<GamePlayerPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/privacy" element={<LegalPage mode="privacy" />} />
              <Route path="/terms" element={<LegalPage mode="terms" />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </div>

      {!isPlayerRoute && <Footer />}
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <PreviewProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </PreviewProvider>
      </AppProvider>
    </MotionConfig>
  )
}
