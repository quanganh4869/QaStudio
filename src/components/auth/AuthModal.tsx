import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Button, Modal } from '../ui/Primitives'
import { QuboMascot } from '../mascot/QuboMascot'

export function AuthModal() {
  const { authModal, closeAuthModal, signInDemo, t } = useApp()
  const navigate = useNavigate()
  const [loadingMode, setLoadingMode] = useState<'new' | 'returning' | null>(null)
  const [simulatedError, setSimulatedError] = useState<string | null>(null)

  const handleContinueGoogle = (asNewUser: boolean) => {
    setSimulatedError(null)
    setLoadingMode(asNewUser ? 'new' : 'returning')

    window.setTimeout(() => {
      signInDemo(asNewUser)
      const target = authModal.pendingRedirect
      setLoadingMode(null)
      closeAuthModal()

      if (asNewUser) {
        navigate(target ? `/character-creator?next=${encodeURIComponent(target)}` : '/character-creator')
      } else if (target) {
        navigate(target)
      }
    }, 680)
  }

  const handleSimulateError = () => {
    setLoadingMode(null)
    setSimulatedError('Sign-in window was interrupted. Please try again.')
  }

  return (
    <Modal
      isOpen={authModal.isOpen}
      onClose={() => {
        setSimulatedError(null)
        setLoadingMode(null)
        closeAuthModal()
      }}
      title={t.auth.enterTitle}
      maxWidthClass="max-w-2xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Left Atmospheric Gaming Artwork Column (always dark backdrop for artwork readability) */}
        <div className="relative md:col-span-5 min-h-[160px] md:min-h-[420px] overflow-hidden border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[#121110]">
          <img
            src="/art/hollow_meridian.jpg"
            alt="SABLE Universe Artwork"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/45 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <span className="inline-block px-2 py-0.5 text-[11px] bg-[#DF6A43] text-[#121110] font-semibold rounded-lg mb-2">
              {t.auth.passBadge}
            </span>
            <p className="font-display font-medium text-base text-[#F4ECE1] leading-snug">
              {t.auth.passHeadline}
            </p>
          </div>
        </div>

        {/* Right Interactive Auth Content */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-6 h-5 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[var(--accent-ink)] font-display font-semibold text-[10px]">
                  QA
                </span>
                <span className="font-display font-semibold tracking-[0.04em] text-xs text-[var(--text-primary)]">
                  QAStudio
                </span>
              </div>
              <QuboMascot mood="welcoming" size="sm" className="w-11 h-11" />
            </div>

            <h2 className="font-display text-2xl font-medium text-[var(--text-primary)] tracking-tight mb-2">
              {t.auth.enterTitle}
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {authModal.reason || t.auth.defaultReason}
            </p>

            <div className="mt-5 p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-ochre)] shrink-0 mt-0.5" />
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.auth.sharedNotice}
              </p>
            </div>

            {simulatedError && (
              <div
                role="alert"
                className="mt-4 p-3 bg-[var(--accent-danger)]/12 border border-[var(--accent-danger)]/40 rounded-xl flex items-start gap-2 text-xs text-[var(--accent-danger)]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{simulatedError}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <Button
              variant="primary"
              size="lg"
              className="w-full rounded-xl"
              loading={loadingMode === 'new'}
              disabled={loadingMode !== null}
              onClick={() => handleContinueGoogle(true)}
              iconRight={<ArrowRight className="w-4 h-4" />}
            >
              {t.auth.continueFirstTime}
            </Button>

            <Button
              variant="secondary"
              size="md"
              className="w-full rounded-xl"
              loading={loadingMode === 'returning'}
              disabled={loadingMode !== null}
              onClick={() => handleContinueGoogle(false)}
            >
              {t.auth.continueReturning}
            </Button>

            <div className="pt-2 flex items-center justify-between gap-3 text-[11px] text-[var(--text-faint)]">
              <span className="truncate">{t.auth.simNote}</span>
              <button
                type="button"
                onClick={handleSimulateError}
                className="text-[var(--text-muted)] hover:text-[var(--accent)] underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.auth.testError}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
