import { useState } from 'react'
import { useAdmin } from '../context/AdminContext'
import {
  INITIAL_API_ENDPOINTS,
  INITIAL_UX_EVENTS,
  SAMPLE_TRACE_SPANS,
} from '../data/mockControlCenter'
import type { TrackedError } from '../types'
import {
  AdminPageHeader,
  DemoBoundaryNotice,
  DetailDrawer,
  StatusPill,
} from '../components/AdminPrimitives'

/* ================= EVENT EXPLORER & UX TELEMETRY ================= */
export function EventExplorerPage() {
  const { density } = useAdmin()
  const [filter, setFilter] = useState('all')

  const filtered = INITIAL_UX_EVENTS.filter((e) => filter === 'all' || e.eventName === filter)

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Event Explorer & UX Telemetry"
        subtitle="Purpose-scoped product interaction telemetry. No raw keystrokes, form contents, or unconsented session replay."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Event Telemetry' }]}
      />

      <DemoBoundaryNotice text="Privacy-First Telemetry: Only intentional navigation & gameplay UX milestones are captured in batched payloads. Zero raw mouse/keystroke recording." />

      <div className="flex flex-wrap gap-1.5">
        {['all', 'game_loaded', 'play_button_clicked', 'game_preview_started', 'filter_changed', 'character_creation_completed'].map(
          (ev) => (
            <button
              key={ev}
              type="button"
              onClick={() => setFilter(ev)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded border cursor-pointer ${
                filter === ev
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/35'
                  : 'bg-[#111317] text-zinc-400 border-white/[0.08]'
              }`}
            >
              {ev}
            </button>
          )
        )}
      </div>

      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-[11px]">
          <thead className="bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
            <tr>
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Event Name</th>
              <th className="px-3 py-2">Route / Component</th>
              <th className="px-3 py-2">Session / Game</th>
              <th className="px-3 py-2">Duration</th>
              <th className="px-3 py-2">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((ev) => (
              <tr key={ev.eventId} className="hover:bg-white/[0.03]">
                <td className={`px-3 text-zinc-500 ${density === 'compact' ? 'py-2' : 'py-3'}`}>{ev.timestamp}</td>
                <td className="px-3 text-blue-400">{ev.eventName}</td>
                <td className="px-3 text-zinc-300">{ev.route} · {ev.componentId}</td>
                <td className="px-3 text-zinc-400">{ev.sessionId} {ev.gameId ? `· ${ev.gameId}` : ''}</td>
                <td className="px-3 text-zinc-400">{ev.durationMs ? `${ev.durationMs}ms` : '—'}</td>
                <td className="px-3"><StatusPill label={ev.outcome} tone="ok" dot={false} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ================= ERROR TRACKING & INCIDENTS (SENTRY-STYLE) ================= */
export function ErrorsIncidentsPage() {
  const { errors, incidents, updateErrorStatus } = useAdmin()
  const [selectedError, setSelectedError] = useState<TrackedError | null>(null)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Error Tracking & Incident Management"
        subtitle="Fingerprinted runtime & API error groups with safe stack traces and service incident timelines."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Errors & Incidents' }]}
      />

      {/* Fingerprinted Errors */}
      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-[#171A21] border-b border-white/[0.08] font-mono text-[11px] text-zinc-400">
            <tr>
              <th className="px-3 py-2">Error Group</th>
              <th className="px-3 py-2">Service / Version</th>
              <th className="px-3 py-2">Events / Users</th>
              <th className="px-3 py-2">Severity</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {errors.map((err) => (
              <tr
                key={err.id}
                onClick={() => setSelectedError(err)}
                className="hover:bg-white/[0.03] cursor-pointer"
              >
                <td className="px-3 py-2.5">
                  <div className="font-mono text-rose-400 font-medium">{err.type}</div>
                  <div className="text-zinc-300 truncate max-w-md mt-0.5">{err.message}</div>
                </td>
                <td className="px-3 font-mono text-[11px] text-zinc-400">
                  {err.service} · {err.version}
                </td>
                <td className="px-3 font-mono text-[11px] text-zinc-200">
                  {err.occurrences}x · {err.affectedUsers} users
                </td>
                <td className="px-3">
                  <StatusPill
                    label={err.severity}
                    tone={err.severity === 'high' || err.severity === 'critical' ? 'error' : 'warn'}
                  />
                </td>
                <td className="px-3" onClick={(e) => e.stopPropagation()}>
                  <select
                    aria-label={`Triage status for ${err.id}`}
                    value={err.status}
                    onChange={(e) =>
                      updateErrorStatus(err.id, e.target.value as TrackedError['status'])
                    }
                    className="h-7 px-2 text-[11px] font-mono bg-[#0B0C0E] border border-white/[0.1] rounded text-zinc-200"
                  >
                    {(['New', 'Investigating', 'Identified', 'Monitoring', 'Resolved', 'Ignored'] as const).map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      )
                    )}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Incident Timelines */}
      <div className="space-y-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400">
          Incident Management Timelines
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {incidents.map((inc) => (
            <div key={inc.id} className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  {inc.id} · {inc.severity}
                </span>
                <StatusPill label={inc.status} tone={inc.status === 'Resolved' ? 'ok' : 'warn'} />
              </div>
              <h3 className="text-sm font-semibold text-zinc-100">{inc.title}</h3>
              <div className="space-y-1.5 border-l border-white/[0.1] pl-3 text-xs">
                {inc.timeline.map((step) => (
                  <div key={step.time}>
                    <span className="font-mono text-[10px] text-zinc-500 mr-2">{step.time}</span>
                    <span className="text-zinc-300">{step.note}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <DetailDrawer
        isOpen={selectedError !== null}
        onClose={() => setSelectedError(null)}
        title={selectedError?.type ?? 'Error Detail'}
        subtitle={selectedError ? `${selectedError.id} · ${selectedError.fingerprint}` : undefined}
        rawJson={selectedError}
      >
        {selectedError && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-100">{selectedError.message}</p>
            <div>
              <div className="text-[11px] font-mono text-zinc-500 mb-1">Sanitized Stack Trace</div>
              <pre className="p-3 rounded bg-[#0B0C0E] border border-white/[0.08] font-mono text-[11px] text-rose-300 overflow-x-auto">
                {selectedError.stackTrace}
              </pre>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  )
}

/* ================= API MONITORING & DISTRIBUTED TRACING ================= */
export function ApiTracingPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="API Monitoring & Distributed Tracing"
        subtitle="Endpoint latency percentiles (P50 / P95 / P99), error rates, and OpenTelemetry-ready trace waterfall."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'API & Tracing' }]}
      />

      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-[11px]">
          <thead className="bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
            <tr>
              <th className="px-3 py-2">Endpoint</th>
              <th className="px-3 py-2">Requests (24h)</th>
              <th className="px-3 py-2">Success / Error</th>
              <th className="px-3 py-2">P50 / P95 / P99</th>
              <th className="px-3 py-2">Rate-Limited</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {INITIAL_API_ENDPOINTS.map((ep) => (
              <tr key={ep.id} className="hover:bg-white/[0.03]">
                <td className="px-3 py-2.5 text-zinc-200">
                  <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 mr-2">
                    {ep.method}
                  </span>
                  {ep.endpoint}
                </td>
                <td className="px-3 text-zinc-300">{ep.requests.toLocaleString()}</td>
                <td className="px-3">
                  <span className="text-emerald-400">{ep.successRate}%</span> /{' '}
                  <span className={ep.errorRate > 1 ? 'text-rose-400' : 'text-zinc-400'}>
                    {ep.errorRate}%
                  </span>
                </td>
                <td className="px-3 text-zinc-300">
                  {ep.p50Ms}ms / {ep.p95Ms}ms / {ep.p99Ms}ms
                </td>
                <td className="px-3 text-amber-400">{ep.rateLimited}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Distributed Trace Waterfall */}
      <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold text-zinc-100">
              Distributed Trace Waterfall · <code className="font-mono text-blue-400">trc_9921bc04</code>
            </h2>
            <p className="text-[11px] text-zinc-500">
              POST /api/v1/sessions/launch · Total duration 62ms (Request/response bodies redacted)
            </p>
          </div>
          <StatusPill label="200 OK" tone="ok" />
        </div>

        <div className="space-y-2 font-mono text-[11px]">
          {SAMPLE_TRACE_SPANS.map((span) => (
            <div key={span.spanId} className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-4 truncate text-zinc-300">
                <span className="text-zinc-500">{span.service}</span> · {span.operation}
              </div>
              <div className="col-span-7 h-5 bg-[#0B0C0E] rounded relative overflow-hidden border border-white/[0.05]">
                <div
                  className="absolute top-0.5 bottom-0.5 rounded bg-blue-500/75"
                  style={{
                    left: `${(span.startMs / 65) * 100}%`,
                    width: `${Math.max(4, (span.durationMs / 65) * 100)}%`,
                  }}
                />
              </div>
              <div className="col-span-1 text-right text-zinc-400">{span.durationMs}ms</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
