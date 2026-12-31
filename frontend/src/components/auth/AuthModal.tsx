import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Modal } from '../ui/Primitives'
import { QuboMascot } from '../mascot/QuboMascot'
import { DrawnUnderline, MaskingTape } from '../sketchbook/SketchbookProps'
import { apiRequest } from '../../lib/api'

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1'

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
      />
    </svg>
  )
}

export function AuthModal() {
  const { authModal, closeAuthModal, language, t } = useApp()
  const vi = language === 'vi'

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleClose = () => {
    setErrorMsg(null)
    setLoading(false)
    closeAuthModal()
  }

  const handleContinueWithGoogle = async () => {
    setErrorMsg(null)
    setLoading(true)

    try {
      const status = await apiRequest<{ configured: boolean }>('/auth/google/status')
      if (!status.configured) {
        setLoading(false)
        setErrorMsg(
          vi
            ? 'Đăng nhập Google hiện tạm thời chưa sẵn sàng. Vui lòng thử lại sau.'
            : 'Google sign-in is temporarily unavailable. Please try again later.'
        )
        return
      }

      const nextPath = authModal.pendingRedirect || window.location.pathname || '/'
      window.location.href = `${API_BASE}/auth/google/login?next=${encodeURIComponent(nextPath)}`
    } catch {
      setLoading(false)
      setErrorMsg(
        vi
          ? 'Không thể kết nối máy chủ. Vui lòng thử lại sau.'
          : 'Unable to connect to the server. Please try again.'
      )
    }
  }

  return (
    <Modal
      isOpen={authModal.isOpen}
      onClose={handleClose}
      title={t.auth.enterTitle}
      maxWidthClass="max-w-sm"
    >
      <div className="relative p-6 sm:p-8 notebook-bg space-y-6">
        <MaskingTape className="absolute -top-2.5 left-1/2 -translate-x-1/2" rotate="-1deg" />

        <div className="flex flex-col items-center text-center pt-1">
          <div className="die-cut-sticker mb-3">
            <QuboMascot mood="welcoming" size="md" />
          </div>

          <h2 className="font-display font-bold text-2xl text-[var(--text-primary)] leading-tight">
            {vi ? 'Chào mừng đến QAStudio' : 'Welcome to QAStudio'}
          </h2>
          <DrawnUnderline className="mt-1 mb-3 mx-auto" />

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {authModal.reason ||
              (vi
                ? 'Đăng nhập bằng tài khoản Google để chơi game và lưu tiến trình của bạn.'
                : 'Sign in with Google to play and save your progress.')}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 bg-[var(--accent-danger)]/12 border border-[var(--accent-danger)]/40 rounded-xl flex items-start gap-2 text-xs text-[var(--accent-danger)] leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleContinueWithGoogle}
          disabled={loading}
          className="ink-btn w-full h-12 px-5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] font-display font-bold text-sm inline-flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
        >
          <GoogleIcon />
          <span>
            {loading
              ? vi
                ? 'Đang chuyển tới Google...'
                : 'Connecting to Google...'
              : vi
                ? 'Tiếp tục với Google'
                : 'Continue with Google'}
          </span>
        </button>
      </div>
    </Modal>
  )
}
