import React, { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Inbox, Loader2, X } from 'lucide-react'
import { type MascotMood, QuboMascot } from '../mascot/QuboMascot'

/* ================= BUTTON ================= */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  iconLeft?: React.ReactNode
  iconRight?: React.ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'ink-btn bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] font-bold',
  secondary:
    'ink-btn bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--accent-ochre)] hover:text-[#26201b] font-semibold',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--accent-ochre)]/25 font-semibold border-2 border-transparent',
  danger:
    'ink-btn bg-[var(--accent-danger)] text-[#fcf8ef] hover:brightness-110 font-bold',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm tracking-wide gap-2.5',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  iconLeft,
  iconRight,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-xl cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : iconLeft}
      {children}
      {!loading && iconRight}
    </button>
  )
}

/* ================= BADGE ================= */
export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode
  tone?: 'neutral' | 'accent' | 'live' | 'ochre'
  className?: string
}) {
  const tones = {
    neutral: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    accent: 'bg-[var(--accent)]/14 text-[var(--accent)] border-[var(--accent)]/35',
    live: 'bg-[var(--accent-sage)]/15 text-[var(--accent-sage)] border-[var(--accent-sage)]/35',
    ochre: 'bg-[var(--accent-ochre)]/15 text-[var(--accent-ochre)] border-[var(--accent-ochre)]/35',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium tracking-wide border rounded-lg ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

/* ================= MODAL ================= */
interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  maxWidthClass?: string
  children: React.ReactNode
}

export function Modal({
  isOpen,
  onClose,
  title,
  maxWidthClass = 'max-w-lg',
  children,
}: ModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Dialog'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#070709]/82 backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.div
            ref={containerRef}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-xl shadow-2xl`}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-3.5 right-3.5 z-20 p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--text-primary)]/8 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ================= SKELETON ================= */
export function GameCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[16/9] w-full rounded-lg skeleton-shimmer border border-[#F4ECE1]/8" />
      <div className="flex items-center justify-between gap-2">
        <div className="h-4 w-2/3 rounded-lg skeleton-shimmer" />
        <div className="h-3.5 w-14 rounded-lg skeleton-shimmer" />
      </div>
    </div>
  )
}

/* ================= EMPTY & ERROR STATES ================= */
export function EmptyState({
  title,
  description,
  action,
  mascotMood,
}: {
  title: string
  description: string
  action?: React.ReactNode
  mascotMood?: MascotMood
}) {
  return (
    <div className="border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/70 rounded-xl px-6 py-12 text-center flex flex-col items-center justify-center">
      {mascotMood ? (
        <QuboMascot mood={mascotMood} size="md" className="mb-3" />
      ) : (
        <div className="w-10 h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center mb-4 text-[var(--text-muted)]">
          <Inbox className="w-5 h-5" />
        </div>
      )}
      <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] mb-1.5">{title}</h3>
      <p className="text-sm text-[var(--text-muted)] max-w-md mb-5">{description}</p>
      {action}
    </div>
  )
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title: string
  description: string
  onRetry?: () => void
}) {
  return (
    <div className="border border-[#D63A3A]/35 bg-[#D63A3A]/8 rounded-lg px-6 py-8 text-center flex flex-col items-center justify-center">
      <AlertTriangle className="w-6 h-6 text-[#DF6A43] mb-3" />
      <h3 className="font-display text-base font-bold text-[#F4ECE1] mb-1">{title}</h3>
      <p className="text-sm text-[#C8BCAE]/80 max-w-md mb-4">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  )
}
