import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Lock,
  X,
} from 'lucide-react'
import type { SeverityLevel } from '../types'

/* ================= STATUS PILL ================= */
export type StatusTone = 'ok' | 'warn' | 'error' | 'inactive' | 'info'

const TONE_MAP: Record<StatusTone, string> = {
  ok: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
  warn: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
  error: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
  inactive: 'bg-zinc-500/12 text-zinc-400 border-zinc-500/25',
  info: 'bg-blue-500/12 text-blue-400 border-blue-500/25',
}

export function StatusPill({
  label,
  tone = 'inactive',
  dot = true,
}: {
  label: string
  tone?: StatusTone
  dot?: boolean
}) {
  const dotColor =
    tone === 'ok'
      ? 'bg-emerald-500'
      : tone === 'warn'
        ? 'bg-amber-500'
        : tone === 'error'
          ? 'bg-rose-500'
          : tone === 'info'
            ? 'bg-blue-500'
            : 'bg-slate-400'

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full border whitespace-nowrap ${TONE_MAP[tone]}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />}
      <span>{label}</span>
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: SeverityLevel }) {
  const tone: StatusTone =
    severity === 'FATAL' || severity === 'ERROR'
      ? 'error'
      : severity === 'WARN'
        ? 'warn'
        : severity === 'INFO'
          ? 'info'
          : 'inactive'
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-md border ${TONE_MAP[tone]}`}
    >
      {severity}
    </span>
  )
}

/* ================= PAGE HEADER ================= */
export function AdminPageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: {
  title: string
  subtitle?: string
  breadcrumbs: { label: string; to?: string }[]
  actions?: React.ReactNode
  lastUpdated?: string
}) {
  return (
    <div className="pb-5 mb-6 border-b border-[var(--adm-border)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-1">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1 text-xs text-[var(--adm-muted)]"
        >
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={b.label}>
              {i > 0 && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
              {b.to ? (
                <Link to={b.to} className="hover:text-[var(--adm-text)] transition-colors">
                  {b.label}
                </Link>
              ) : (
                <span className="text-[var(--adm-text-2)] font-medium">{b.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
        <h1 className="text-xl sm:text-2xl font-semibold text-[var(--adm-text)] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[var(--adm-muted)]">{subtitle}</p>}
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

/* ================= METRIC TILE ================= */
export function MetricTile({
  label,
  value,
  sub,
  tone = 'inactive',
  to,
}: {
  label: string
  value: string | number
  sub?: string
  tone?: StatusTone
  source?: string
  to?: string
}) {
  const accent =
    tone === 'ok'
      ? 'text-emerald-600'
      : tone === 'warn'
        ? 'text-amber-600'
        : tone === 'error'
          ? 'text-rose-600'
          : 'text-[var(--adm-text)]'

  const content = (
    <div className="adm-card adm-card-hover p-4 sm:p-5 h-full flex flex-col justify-between gap-2">
      <div className="text-xs font-medium text-[var(--adm-muted)]">{label}</div>
      <div className={`text-2xl font-semibold tracking-tight tabular-nums ${accent}`}>{value}</div>
      {sub && <div className="text-xs text-[var(--adm-muted)] truncate">{sub}</div>}
    </div>
  )

  return to ? (
    <Link to={to} className="block h-full">
      {content}
    </Link>
  ) : (
    content
  )
}

/* ================= DETAIL DRAWER ================= */
export function DetailDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  rawJson,
  children,
}: {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  rawJson?: unknown
  children: React.ReactNode
}) {
  const [showJson, setShowJson] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setShowJson(false)
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  const handleCopyJson = () => {
    if (!rawJson) return
    navigator.clipboard?.writeText(JSON.stringify(rawJson, null, 2))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl bg-[var(--adm-surface)] border-l border-[var(--adm-border)] h-full flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-[var(--adm-border)] flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-[var(--adm-text)] truncate">{title}</h2>
                {subtitle && (
                  <p className="text-xs text-[var(--adm-muted)] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {rawJson !== undefined && (
                  <button
                    type="button"
                    onClick={() => setShowJson((v) => !v)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      showJson
                        ? 'bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] border-blue-200'
                        : 'text-[var(--adm-muted)] border-[var(--adm-border)] hover:text-[var(--adm-text)]'
                    }`}
                  >
                    {showJson ? 'Dạng bảng' : 'JSON'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close detail drawer"
                  className="p-1.5 text-[var(--adm-muted)] hover:text-[var(--adm-text)] rounded-lg hover:bg-[var(--adm-hover)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-xs">
              {showJson && rawJson !== undefined ? (
                <div className="space-y-2.5">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--adm-subtle)] border border-[var(--adm-border)] text-[var(--adm-text)] hover:bg-[var(--adm-hover)] cursor-pointer"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? 'Đã sao chép' : 'Sao chép JSON'}</span>
                    </button>
                  </div>
                  <pre className="p-4 rounded-xl bg-[var(--adm-subtle)] border border-[var(--adm-border)] font-mono text-xs text-[var(--adm-text-2)] overflow-x-auto leading-relaxed">
                    {JSON.stringify(rawJson, null, 2)}
                  </pre>
                </div>
              ) : (
                children
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ================= CONFIRM AUDIT ACTION MODAL ================= */
export function ConfirmActionModal({
  isOpen,
  onClose,
  title,
  description,
  confirmLabel,
  danger = true,
  onConfirm,
}: {
  isOpen: boolean
  onClose: () => void
  title: string
  description: string
  confirmLabel: string
  danger?: boolean
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!isOpen) setReason('')
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-[var(--adm-surface)] border border-[var(--adm-border)] rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-lg border ${
              danger
                ? 'bg-rose-500/10 border-rose-500/25 text-rose-600'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-600'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--adm-text)]">{title}</h3>
            <p className="text-xs text-[var(--adm-muted)] mt-1 leading-relaxed">{description}</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--adm-text-2)] mb-1.5">
            Lý do thực hiện (lưu vào lịch sử quản trị)
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập lý do ngắn gọn..."
            className="w-full h-9 px-3 text-xs bg-[var(--adm-subtle)] border border-[var(--adm-border)] rounded-lg text-[var(--adm-text)] placeholder:text-[var(--adm-faint)] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--adm-border)]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 text-xs font-medium rounded-lg border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-hover)] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={reason.trim().length < 3}
            onClick={() => {
              onConfirm(reason.trim())
              onClose()
            }}
            className={`h-9 px-4 text-xs font-medium rounded-lg text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
              danger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-blue-600 hover:bg-blue-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ================= PERMISSION DENIED STATE ================= */
export function PermissionDeniedBanner({ requiredPermission }: { requiredPermission: string }) {
  return (
    <div className="p-4 rounded-xl bg-rose-500/8 border border-rose-500/25 flex items-center gap-3 text-xs text-rose-600">
      <Lock className="w-4 h-4 shrink-0" />
      <div>
        <span className="font-semibold">Không đủ quyền:</span> Vai trò hiện tại chưa có quyền{' '}
        <code className="font-mono px-1.5 py-0.5 rounded bg-[var(--adm-subtle)]">
          {requiredPermission}
        </code>
        . Đổi vai trò trong menu tài khoản góc phải trên cùng.
      </div>
    </div>
  )
}

/* Kept as clean no-op so subpages don't show noisy AI/demo warning banners */
export function DemoBoundaryNotice(_props: { text: string }) {
  return null
}
