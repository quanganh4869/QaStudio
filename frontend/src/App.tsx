import { Suspense, lazy, useEffect } from 'react'
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AppProvider, useApp } from './context/AppContext'
import { PreviewProvider } from './context/PreviewContext'
import { Broadcasts } from './components/layout/Broadcasts'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { AuthModal } from './components/auth/AuthModal'
import { AmbientMarginArt } from './components/illustrations/AmbientMarginArt'
import { LandingPage } from './pages/LandingPage'
import { ExplorePage } from './pages/ExplorePage'
import { CategoriesPage } from './pages/CategoriesPage'
import { NewReleasesPage } from './pages/NewReleasesPage'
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
  const { session, authReady, catalog, catalogError, reloadCatalog, language } = useApp()
  const location = useLocation()
  const isPlayerRoute = location.pathname.startsWith('/play/')
  const isAdminRoute = location.pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  if (!authReady) return <div className="grid min-h-screen place-items-center">QAStudio…</div>

  if (isAdminRoute) {
    if (!session.isAuthenticated || !session.isAdmin) {
      return <Navigate to="/" replace />
    }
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

  const gamePage =
    isPlayerRoute ||
    location.pathname.startsWith('/game/') ||
    ['/', '/explore', '/new-releases', '/categories'].includes(location.pathname)
  const vi = language === 'vi'
  const maintenance = catalog?.flags.maintenance_mode
  if (gamePage && (!catalog || maintenance)) {
    return (
      <>
        <Broadcasts />
        <Navbar />
        <AuthModal />
        <main className="grid min-h-screen place-content-center gap-5 px-6 text-center">
          <h1 className="text-xl font-bold">
            {maintenance
              ? vi
                ? 'Kho game đang bảo trì'
                : 'Games are under maintenance'
              : catalogError
                ? vi
                  ? 'Không thể tải kho game'
                  : 'Cannot load games'
                : 'QAStudio…'}
          </h1>
          {(maintenance || catalogError) && (
            <button className="cursor-pointer underline" onClick={reloadCatalog}>
              {vi ? 'Thử lại' : 'Try again'}
            </button>
          )}
        </main>
      </>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      <Broadcasts />
      <div className="grain-overlay" aria-hidden="true" />
      {!isPlayerRoute && <AmbientMarginArt />}
      {!isPlayerRoute && <Navbar />}
      <AuthModal />

      <div className="flex-1">
        <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}>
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
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/new-releases" element={<NewReleasesPage />} />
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

const router = createBrowserRouter([{ path: '*', element: <AppShell /> }])

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <PreviewProvider>
          <RouterProvider router={router} />
        </PreviewProvider>
      </AppProvider>
    </MotionConfig>
  )
}
