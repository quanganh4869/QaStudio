import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play, Radio, Search } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import type { LogRecord } from '../types'
import {
  AdminPageHeader,
  DemoBoundaryNotice,
  DetailDrawer,
  SeverityBadge,
} from '../components/AdminPrimitives'

const LIVE_EVENT_TEMPLATES: Omit<LogRecord, 'id' | 'timestamp' | 'requestId' | 'traceId'>[] = [
  {
    severity: 'INFO',
    category: 'Game Runtime',
    service: 'runtime-gateway',
    environment: 'demo-sandbox',
    eventName: 'game_session_started',
    message: 'Player launched hollow-meridian v1.2.0 in WebGL2 sandbox',
    userId: 'usr_02',
    sessionId: 'sess_903',
    gameId: 'hollow-meridian',
    gameVersion: 'v1.2.0',
    ipMasked: '172.58.***.19',
    metadata: { coldStart: false, loadMs: 840 },
  },
  {
    severity: 'INFO',
    category: 'User Activity',
    service: 'web-telemetry',
    environment: 'demo-sandbox',
    eventName: 'gameplay_preview_started',
    message: 'Hover preview triggered on GameCard for cinder-bloom',
    userId: 'usr_01',
    sessionId: 'sess_901',
    gameId: 'cinder-bloom',
    metadata: { delayMs: 460, muted: true },
  },
  {
    severity: 'INFO',
    category: 'Storage',
    service: 'save-sync-worker',
    environment: 'demo-sandbox',
    eventName: 'game_save_created',
    message: 'Cloud save slot_primary synced (42.8 KB, checksum verified)',
    userId: 'usr_01',
    sessionId: 'sess_901',
    gameId: 'velvet-circuit',
    gameVersion: 'v1.4.2',
    metadata: { sizeKb: 42.8, schema: 'schema_v2' },
  },
  {
    severity: 'WARN',
    category: 'Security',
    service: 'waf-edge',
    environment: 'demo-sandbox',
    eventName: 'security_alert_triggered',
    message: 'Elevated burst rate detected on /api/v1/scores/submit',
    userId: 'usr_04',
    sessionId: 'sess_905',
    gameId: 'redline-zero',
    ipMasked: '185.220.***.104',
    metadata: { count60s: 142, action: 'throttled' },
  },
  {
    severity: 'INFO',
    category: 'Authentication',
    service: 'auth-edge',
    environment: 'demo-sandbox',
    eventName: 'character_updated',
    message: 'Player updated shared avatar outfit preset to archivist-robe',
    userId: 'usr_05',
    sessionId: 'sess_906',
    metadata: { characterId: 'chr_105' },
  },
]

export function LiveOperationsPage() {
  const { logs, appendLiveLog, density } = useAdmin()
  const [paused, setPaused] = useState(false)
  const [eventFilter, setEventFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<LogRecord | null>(null)

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      const tpl = LIVE_EVENT_TEMPLATES[Math.floor(Math.random() * LIVE_EVENT_TEMPLATES.length)]
      appendLiveLog({
        ...tpl,
        id: `log_${Math.floor(5000 + Math.random() * 90000)}`,
        timestamp: new Date().toISOString(),
        requestId: `req_${Math.random().toString(16).slice(2, 10)}`,
        traceId: `trc_${Math.random().toString(16).slice(2, 10)}`,
      })
    }, 3200)
    return () => window.clearInterval(timer)
  }, [paused, appendLiveLog])

  const eventNames = useMemo(
    () => Array.from(new Set(logs.map((l) => l.eventName))),
    [logs]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((l) => {
      if (eventFilter !== 'all' && l.eventName !== eventFilter) return false
      if (q) {
        const hay = `${l.id} ${l.eventName} ${l.message} ${l.userId ?? ''} ${l.gameId ?? ''} ${l.sessionId ?? ''} ${l.requestId}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [logs, eventFilter, search])

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Live Operations Center"
        subtitle="Real-time simulated platform event stream. Pause anytime to inspect historical records without scroll interruption."
        breadcrumbs={[
          { label: 'Control Center', to: '/admin' },
          { label: 'Live Operations' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className={`h-8 px-3 rounded text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
              paused
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
            }`}
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{paused ? 'Resume Stream' : 'Pause Stream'}</span>
          </button>
        }
      />

      <DemoBoundaryNotice text="Simulated Live Event Stream: New demo events are emitted every ~3.2s while active. No scroll hijacking occurs while inspecting rows." />

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by event, user ID, game ID, session ID, or request ID..."
            className="w-full h-8 pl-8 pr-3 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          aria-label="Filter by event type"
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="h-8 px-2.5 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-300 cursor-pointer"
        >
          <option value="all">All Event Types ({logs.length})</option>
          {eventNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded bg-[#111317] border border-white/[0.08] text-[11px] font-mono text-zinc-400">
          <Radio className={`w-3.5 h-3.5 ${paused ? 'text-zinc-500' : 'text-emerald-400 animate-pulse'}`} />
          <span>{paused ? 'PAUSED' : 'STREAMING'}</span>
        </div>
      </div>

      {/* High-Density Stream Table */}
      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-[#171A21] border-b border-white/[0.08] text-[11px] font-mono text-zinc-400">
            <tr>
              <th className="px-3 py-2 font-medium">Timestamp</th>
              <th className="px-3 py-2 font-medium">Sev</th>
              <th className="px-3 py-2 font-medium">Event</th>
              <th className="px-3 py-2 font-medium">Message</th>
              <th className="px-3 py-2 font-medium">Entity</th>
              <th className="px-3 py-2 font-medium">Request ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-xs font-mono">
            {filtered.map((ev) => (
              <tr
                key={ev.id}
                onClick={() => setSelectedEvent(ev)}
                className="hover:bg-white/[0.04] cursor-pointer transition-colors"
              >
                <td className={`px-3 whitespace-nowrap text-zinc-400 ${density === 'compact' ? 'py-1.5' : 'py-2.5'}`}>
                  {ev.timestamp.slice(11, 23)}
                </td>
                <td className="px-3 whitespace-nowrap">
                  <SeverityBadge severity={ev.severity} />
                </td>
                <td className="px-3 whitespace-nowrap text-blue-400">{ev.eventName}</td>
                <td className="px-3 text-zinc-200 font-sans max-w-md truncate">{ev.message}</td>
                <td className="px-3 whitespace-nowrap text-zinc-400">
                  {ev.userId && <span className="mr-2">{ev.userId}</span>}
                  {ev.gameId && <span className="text-amber-300">{ev.gameId}</span>}
                </td>
                <td className="px-3 whitespace-nowrap text-zinc-500">{ev.requestId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Contextual Detail Drawer */}
      <DetailDrawer
        isOpen={selectedEvent !== null}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.eventName ?? 'Event Detail'}
        subtitle={selectedEvent ? `${selectedEvent.id} · ${selectedEvent.timestamp}` : undefined}
        rawJson={selectedEvent}
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={selectedEvent.severity} />
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#171A21] text-zinc-300">
                {selectedEvent.service}
              </span>
              <span className="font-mono text-[11px] text-zinc-500">{selectedEvent.category}</span>
            </div>
            <p className="text-sm text-zinc-100 leading-relaxed">{selectedEvent.message}</p>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2.5 rounded bg-[#0B0C0E] border border-white/[0.06]">
                <span className="text-zinc-500 block">Request ID</span>
                <span className="text-zinc-200">{selectedEvent.requestId}</span>
              </div>
              <div className="p-2.5 rounded bg-[#0B0C0E] border border-white/[0.06]">
                <span className="text-zinc-500 block">Trace ID</span>
                <span className="text-zinc-200">{selectedEvent.traceId}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.08]">
              {selectedEvent.userId && (
                <Link
                  to={`/admin/users/${selectedEvent.userId}`}
                  className="px-2.5 py-1.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 text-xs"
                >
                  Open User {selectedEvent.userId}
                </Link>
              )}
              {selectedEvent.gameId && (
                <Link
                  to={`/admin/games/${selectedEvent.gameId}`}
                  className="px-2.5 py-1.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs"
                >
                  Open Game {selectedEvent.gameId}
                </Link>
              )}
              <Link
                to={`/admin/logs?q=${encodeURIComponent(selectedEvent.requestId)}`}
                className="px-2.5 py-1.5 rounded bg-[#171A21] text-zinc-300 border border-white/[0.1] text-xs"
              >
                Inspect in Log Explorer
              </Link>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  )
}
