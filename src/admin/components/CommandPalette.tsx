import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Database,
  FileCode2,
  Gamepad2,
  Globe,
  Search,
  Shield,
  Terminal,
  User,
  X,
} from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import { GAMES } from '../../data/games'

const ADMIN_ROUTES = [
  { label: 'Command Center Overview', to: '/admin', group: 'Pages' },
  { label: 'Live Operations Center', to: '/admin/live', group: 'Pages' },
  { label: 'User Management', to: '/admin/users', group: 'Pages' },
  { label: 'Sessions & Devices', to: '/admin/sessions', group: 'Pages' },
  { label: 'IP Management Center', to: '/admin/ip-center', group: 'Pages' },
  { label: 'Character Management', to: '/admin/characters', group: 'Pages' },
  { label: 'Developer Studio & Game Library', to: '/admin/games', group: 'Pages' },
  { label: 'Centralized Log Explorer', to: '/admin/logs', group: 'Pages' },
  { label: 'Event Explorer & UX Telemetry', to: '/admin/events', group: 'Pages' },
  { label: 'Error Tracking & Incidents', to: '/admin/errors', group: 'Pages' },
  { label: 'API Monitoring & Tracing', to: '/admin/api', group: 'Pages' },
  { label: 'Infrastructure Management', to: '/admin/infrastructure', group: 'Pages' },
  { label: 'Security Operations Center', to: '/admin/security', group: 'Pages' },
  { label: 'Roles, Permissions & Audit Logs', to: '/admin/rbac', group: 'Pages' },
  { label: 'CMS & User Reports', to: '/admin/cms', group: 'Pages' },
  { label: 'Alerts, Backups, Flags & Settings', to: '/admin/ops', group: 'Pages' },
]

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen, users, sessions, ipRecords, logs, incidents } =
    useAdmin()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!commandPaletteOpen) {
      setQ('')
      return
    }
    window.setTimeout(() => inputRef.current?.focus(), 40)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandPaletteOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [commandPaletteOpen, setCommandPaletteOpen])

  const results = useMemo(() => {
    const query = q.trim().toLowerCase()
    const items: { id: string; group: string; label: string; meta: string; to: string; icon: typeof Search }[] = []

    ADMIN_ROUTES.forEach((r) => {
      if (!query || r.label.toLowerCase().includes(query)) {
        items.push({ id: r.to, group: 'Navigation', label: r.label, meta: r.to, to: r.to, icon: Terminal })
      }
    })

    users.forEach((u) => {
      if (
        !query ||
        u.id.toLowerCase().includes(query) ||
        u.displayName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query)
      ) {
        items.push({
          id: u.id,
          group: 'Users',
          label: `${u.displayName} (${u.id})`,
          meta: u.email,
          to: `/admin/users/${u.id}`,
          icon: User,
        })
      }
    })

    GAMES.forEach((g) => {
      if (!query || g.title.toLowerCase().includes(query) || g.id.toLowerCase().includes(query)) {
        items.push({
          id: g.id,
          group: 'Games',
          label: g.title,
          meta: `${g.id} · ${g.version}`,
          to: `/admin/games/${g.id}`,
          icon: Gamepad2,
        })
      }
    })

    if (query) {
      sessions
        .filter((s) => s.id.toLowerCase().includes(query) || s.ipMasked.includes(query))
        .forEach((s) =>
          items.push({
            id: s.id,
            group: 'Sessions',
            label: s.id,
            meta: `${s.userId} · ${s.ipMasked}`,
            to: '/admin/sessions',
            icon: Activity,
          })
        )
      ipRecords
        .filter((ip) => ip.ipMasked.includes(query) || ip.asn.toLowerCase().includes(query))
        .forEach((ip) =>
          items.push({
            id: ip.id,
            group: 'IP Records',
            label: ip.ipMasked,
            meta: ip.asn,
            to: '/admin/ip-center',
            icon: Globe,
          })
        )
      logs
        .filter(
          (l) =>
            l.requestId.toLowerCase().includes(query) ||
            l.traceId.toLowerCase().includes(query) ||
            l.message.toLowerCase().includes(query)
        )
        .slice(0, 5)
        .forEach((l) =>
          items.push({
            id: l.id,
            group: 'Logs & Traces',
            label: `${l.requestId} · ${l.eventName}`,
            meta: l.message,
            to: `/admin/logs?q=${encodeURIComponent(l.requestId)}`,
            icon: FileCode2,
          })
        )
      incidents
        .filter((inc) => inc.id.toLowerCase().includes(query) || inc.title.toLowerCase().includes(query))
        .forEach((inc) =>
          items.push({
            id: inc.id,
            group: 'Incidents',
            label: `${inc.id} · ${inc.title}`,
            meta: inc.status,
            to: '/admin/errors',
            icon: Shield,
          })
        )
    }

    return items.slice(0, 14)
  }, [q, users, sessions, ipRecords, logs, incidents])

  if (!commandPaletteOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/70" onClick={() => setCommandPaletteOpen(false)} />
      <div className="relative z-10 w-full max-w-xl bg-[#111317] border border-white/[0.14] rounded-md shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to page, user ID, game, session, IP, request ID, trace ID..."
            className="flex-1 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 text-zinc-500 hover:text-zinc-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-1.5 divide-y divide-white/[0.04]">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 flex flex-col items-center gap-2">
              <Database className="w-4 h-4" />
              <span>No matching entities or routes</span>
            </div>
          ) : (
            results.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={`${item.group}-${item.id}`}
                  type="button"
                  onClick={() => {
                    navigate(item.to)
                    setCommandPaletteOpen(false)
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left rounded hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-zinc-200 truncate">{item.label}</div>
                      <div className="text-[11px] font-mono text-zinc-500 truncate">{item.meta}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">{item.group}</span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
