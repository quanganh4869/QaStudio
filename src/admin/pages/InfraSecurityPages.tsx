import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import type { SecurityAlert } from '../types'
import {
  AdminPageHeader,
  ConfirmActionModal,
  DemoBoundaryNotice,
  MetricTile,
  StatusPill,
} from '../components/AdminPrimitives'

/* ================= INFRASTRUCTURE MANAGEMENT ================= */
export function InfrastructurePage() {
  const [tab, setTab] = useState<'services' | 'database' | 'storage' | 'cdn' | 'queues' | 'cost'>(
    'services'
  )
  const [retriedJob, setRetriedJob] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Infrastructure Management"
        subtitle="Services, PostgreSQL telemetry, Object Storage buckets, CDN edge POPs, worker queues, and cost governance."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Infrastructure' }]}
      />

      <div className="flex flex-wrap gap-1 border-b border-white/[0.08]">
        {(
          [
            ['services', 'Servers & Services'],
            ['database', 'Database'],
            ['storage', 'Object Storage'],
            ['cdn', 'CDN & Bandwidth'],
            ['queues', 'Queues & Workers'],
            ['cost', 'Resource & Cost'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${
              tab === id
                ? 'border-blue-500 text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'services' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { name: 'api-gateway-01', ver: 'v2.8.4', cpu: '26%', mem: '58%', uptime: '42d 11h', tone: 'ok' as const },
            { name: 'auth-edge-01', ver: 'v1.9.1', cpu: '14%', mem: '41%', uptime: '42d 11h', tone: 'ok' as const },
            { name: 'runtime-gateway-02', ver: 'v3.1.0', cpu: '38%', mem: '66%', uptime: '19d 04h', tone: 'ok' as const },
            { name: 'save-sync-worker-01', ver: 'v1.5.2', cpu: '49%', mem: '72%', uptime: '7d 18h', tone: 'warn' as const },
          ].map((s) => (
            <div key={s.name} className="p-3.5 rounded-md bg-[#111317] border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-zinc-100">{s.name}</span>
                <StatusPill label={s.tone === 'ok' ? 'Healthy' : 'High Load'} tone={s.tone} />
              </div>
              <div className="font-mono text-[11px] text-zinc-400">
                Release {s.ver} · Uptime {s.uptime}
              </div>
              <div className="font-mono text-[11px] text-zinc-300">
                CPU {s.cpu} · Memory {s.mem}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'database' && (
        <div className="space-y-4">
          <DemoBoundaryNotice text="Production Safety: Unrestricted raw SQL execution is disabled in the Admin Console. Read-only telemetry & slow-query metrics shown below." />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricTile label="Database Size" value="18.4 GB" source="postgres" />
            <MetricTile label="Active Connections" value="34 / 100" tone="ok" source="pgbouncer" />
            <MetricTile label="P95 Query Latency" value="19.2 ms" tone="ok" source="pg-stat" />
            <MetricTile label="Last Verified Backup" value="4h ago" tone="ok" source="pg-backup" />
          </div>
        </div>
      )}

      {tab === 'storage' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricTile label="Game Builds Bucket" value="3.94 GB" sub="5 active builds" source="object-storage" />
          <MetricTile label="Media & Artwork" value="420 MB" sub="Thumbnails & trailers" source="object-storage" />
          <MetricTile label="Cloud Saves" value="186 MB" sub="Compressed JSON" source="object-storage" />
          <MetricTile label="Orphaned Temp Chunks" value="28 MB" tone="warn" sub="Auto-GC scheduled" source="lifecycle" />
        </div>
      )}

      {tab === 'cdn' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricTile label="Cache Hit Rate" value="96.4%" tone="ok" source="edge-cdn" />
          <MetricTile label="24h Bandwidth" value="412 GB" source="edge-cdn" />
          <MetricTile label="Origin Requests" value="3.6%" tone="ok" source="edge-cdn" />
          <MetricTile label="Delivery Errors" value="0.04%" tone="ok" sub="SIN-02 recovered" source="edge-cdn" />
        </div>
      )}

      {tab === 'queues' && (
        <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-zinc-300">job_build_audit_095 · Failed (transient timeout)</span>
            <button
              type="button"
              onClick={() => setRetriedJob('job_build_audit_095')}
              className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{retriedJob ? 'Queued for Retry (Demo)' : 'Safe Retry'}</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'cost' && (
        <div className="space-y-3">
          <DemoBoundaryNotice text="Cost Breakdown distinguishes billed actuals from projected monthly estimates (demo figures)." />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricTile label="MTD Actual Spend" value="$142.80" source="billing-api (demo)" />
            <MetricTile label="Projected Monthly" value="$196.00" tone="ok" sub="Under $300 budget" source="estimator" />
            <MetricTile label="Object Storage + CDN" value="$48.20" source="r2 + edge" />
            <MetricTile label="Compute + Postgres" value="$94.60" source="cloud-infra" />
          </div>
        </div>
      )}
    </div>
  )
}

/* ================= SECURITY OPERATIONS CENTER ================= */
export function SecurityCenterPage() {
  const { securityAlerts, hasPermission, updateSecurityAlertStatus } = useAdmin()
  const [pendingAlert, setPendingAlert] = useState<{
    alert: SecurityAlert
    nextStatus: SecurityAlert['status']
  } | null>(null)

  const canManage = hasPermission('security.manage')

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Security Operations Center"
        subtitle="Monitor authentication anomalies, rate-limit violations, and build advisories with auditable investigation states."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Security SOC' }]}
      />

      <DemoBoundaryNotice text="Evidence-Based Triage: Alerts never auto-label users as malicious based on a single signal. All mitigations require reason & audit logging." />

      <div className="space-y-2.5">
        {securityAlerts.map((al) => (
          <div
            key={al.id}
            className="p-4 rounded-md bg-[#111317] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-zinc-400">{al.id}</span>
                <StatusPill
                  label={`${al.severity} sev · ${al.confidence} conf`}
                  tone={al.severity === 'high' ? 'error' : al.severity === 'medium' ? 'warn' : 'info'}
                />
                <StatusPill label={al.status} tone={al.status === 'Mitigated' ? 'ok' : 'warn'} dot={false} />
                <span className="font-mono text-[11px] text-zinc-500">
                  {al.source} · {al.entityType}:{al.entityId}
                </span>
              </div>
              <div className="font-semibold text-zinc-100">{al.category}</div>
              <p className="text-zinc-400">{al.summary}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!canManage}
                onClick={() => setPendingAlert({ alert: al, nextStatus: 'Mitigated' })}
                className="px-2.5 py-1.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 disabled:opacity-35 cursor-pointer"
              >
                Mark Mitigated
              </button>
              <button
                type="button"
                disabled={!canManage}
                onClick={() => setPendingAlert({ alert: al, nextStatus: 'Dismissed' })}
                className="px-2.5 py-1.5 rounded border border-white/[0.1] text-zinc-400 hover:text-zinc-200 disabled:opacity-35 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmActionModal
        isOpen={pendingAlert !== null}
        onClose={() => setPendingAlert(null)}
        title={`Update Security Alert ${pendingAlert?.alert.id} → ${pendingAlert?.nextStatus}`}
        description="Provide investigation notes for the immutable Audit Log."
        confirmLabel="Record Triage"
        danger={false}
        onConfirm={(reason) => {
          if (pendingAlert) {
            updateSecurityAlertStatus(pendingAlert.alert.id, pendingAlert.nextStatus, reason)
          }
        }}
      />
    </div>
  )
}
