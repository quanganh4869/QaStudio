import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bookmark, Download, Search, ShieldCheck } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import type { LogRecord, SeverityLevel } from '../types'
import {
  AdminPageHeader,
  DemoBoundaryNotice,
  DetailDrawer,
  SeverityBadge,
} from '../components/AdminPrimitives'

const SAVED_QUERIES = [
  { label: 'All Errors & Warnings', severity: 'WARN_UP', q: '' },
  { label: 'Auth & Security Events', severity: 'ALL', q: 'auth' },
  { label: 'Save Conflicts (409)', severity: 'ALL', q: '409' },
  { label: 'CDN / Origin Timeouts', severity: 'ALL', q: 'timeout' },
]

export function LogExplorerPage() {
  const { logs, density, hasPermission } = useAdmin()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [severity, setSeverity] = useState<'ALL' | 'WARN_UP' | SeverityLevel>('ALL')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [timeRange, setTimeRange] = useState('24h')
  const [selectedLog, setSelectedLog] = useState<LogRecord | null>(null)

  const services = useMemo(() => Array.from(new Set(logs.map((l) => l.service))), [logs])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return logs.filter((l) => {
      if (severity === 'WARN_UP' && !['WARN', 'ERROR', 'FATAL'].includes(l.severity)) return false
      if (severity !== 'ALL' && severity !== 'WARN_UP' && l.severity !== severity) return false
      if (serviceFilter !== 'all' && l.service !== serviceFilter) return false
      if (q) {
        const hay = `${l.id} ${l.category} ${l.service} ${l.eventName} ${l.message} ${l.requestId} ${l.traceId} ${l.userId ?? ''} ${l.gameId ?? ''} ${l.statusCode ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [logs, query, severity, serviceFilter])

  const handleExportSanitized = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'qastudio-logs-sanitized.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Centralized Log Explorer"
        subtitle="Structured log search across Application, Auth, Game Runtime, API, Storage, CDN, Security, and Audit streams."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Log Explorer' }]}
        actions={
          <button
            type="button"
            disabled={!hasPermission('logs.export')}
            onClick={handleExportSanitized}
            className="h-8 px-3 rounded text-xs font-medium bg-[#171A21] border border-white/[0.1] text-zinc-200 hover:bg-white/[0.08] disabled:opacity-35 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Sanitized JSON</span>
          </button>
        }
      />

      <DemoBoundaryNotice text="Automatic Secret Redaction Active: Passwords, OAuth tokens, cookies, and Authorization headers are stripped before ingestion. Prepared for cursor-based server pagination." />

      {/* Saved Queries */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-mono text-zinc-500 inline-flex items-center gap-1 mr-1">
          <Bookmark className="w-3 h-3" />
          Saved:
        </span>
        {SAVED_QUERIES.map((sq) => (
          <button
            key={sq.label}
            type="button"
            onClick={() => {
              setQuery(sq.q)
              setSeverity(sq.severity as 'ALL' | 'WARN_UP')
            }}
            className="px-2 py-0.5 text-[11px] rounded bg-[#111317] border border-white/[0.08] text-zinc-300 hover:border-blue-500/40 cursor-pointer"
          >
            {sq.label}
          </button>
        ))}
      </div>

      {/* Query Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
        <div className="relative md:col-span-6">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Full-text search, requestId (req_...), traceId (trc_...), userId, status..."
            className="w-full h-8 pl-8 pr-3 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          aria-label="Filter severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value as 'ALL' | 'WARN_UP' | SeverityLevel)}
          className="md:col-span-2 h-8 px-2 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-300"
        >
          <option value="ALL">Sev: ALL</option>
          <option value="WARN_UP">Sev: WARN+</option>
          {(['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'] as const).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter service"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="md:col-span-2 h-8 px-2 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-300"
        >
          <option value="all">Service: All</option>
          {services.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Time range"
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="md:col-span-2 h-8 px-2 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-300"
        >
          <option value="15m">Last 15m</option>
          <option value="1h">Last 1h</option>
          <option value="24h">Last 24h</option>
          <option value="7d">Last 7d</option>
        </select>
      </div>

      {/* Monospace Log Stream */}
      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-[11px]">
          <thead className="sticky top-0 bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
            <tr>
              <th className="px-3 py-2">Timestamp</th>
              <th className="px-3 py-2">Sev</th>
              <th className="px-3 py-2">Service / Cat</th>
              <th className="px-3 py-2">Message</th>
              <th className="px-3 py-2">Request / Trace</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((l) => (
              <tr
                key={l.id}
                onClick={() => setSelectedLog(l)}
                className="hover:bg-white/[0.04] cursor-pointer"
              >
                <td className={`px-3 whitespace-nowrap text-zinc-500 ${density === 'compact' ? 'py-1.5' : 'py-2.5'}`}>
                  {l.timestamp.replace('T', ' ').slice(5, 23)}
                </td>
                <td className="px-3 whitespace-nowrap">
                  <SeverityBadge severity={l.severity} />
                </td>
                <td className="px-3 whitespace-nowrap text-zinc-400">
                  <span className="text-zinc-200">{l.service}</span> · {l.category}
                </td>
                <td className="px-3 text-zinc-200 max-w-lg truncate">
                  {l.statusCode && (
                    <span className={`mr-1.5 ${l.statusCode >= 400 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      [{l.statusCode}]
                    </span>
                  )}
                  {l.message}
                </td>
                <td className="px-3 whitespace-nowrap text-zinc-500">
                  {l.requestId} · {l.traceId}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DetailDrawer
        isOpen={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title={selectedLog?.eventName ?? 'Log Record'}
        subtitle={selectedLog ? `${selectedLog.id} · ${selectedLog.timestamp}` : undefined}
        rawJson={selectedLog}
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selectedLog.severity} />
              <span className="font-mono text-zinc-300">{selectedLog.service}</span>
              <span className="font-mono text-zinc-500">{selectedLog.category}</span>
            </div>
            <p className="text-sm text-zinc-100">{selectedLog.message}</p>
            {selectedLog.redactedFields && selectedLog.redactedFields.length > 0 && (
              <div className="p-2.5 rounded bg-emerald-500/8 border border-emerald-500/25 flex items-center gap-2 text-[11px] text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Redacted sensitive fields: {selectedLog.redactedFields.join(', ')}</span>
              </div>
            )}
            <pre className="p-3 rounded bg-[#0B0C0E] border border-white/[0.08] font-mono text-[11px] text-zinc-300 overflow-x-auto">
              {JSON.stringify(selectedLog.metadata, null, 2)}
            </pre>
          </div>
        )}
      </DetailDrawer>
    </div>
  )
}
