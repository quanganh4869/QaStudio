import { useState } from 'react'
import { Check, Lock, Monitor, Smartphone, Tablet } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import { ROLE_PERMISSIONS } from '../data/mockControlCenter'
import type { AdminRoleName, PermissionKey, UserReportItem } from '../types'
import {
  AdminPageHeader,
  ConfirmActionModal,
  DemoBoundaryNotice,
  StatusPill,
} from '../components/AdminPrimitives'

/* ================= RBAC & APPEND-ONLY AUDIT LOGS ================= */
export function RbacAuditPage() {
  const { auditLogs, activeRole } = useAdmin()
  const [tab, setTab] = useState<'audit' | 'rbac'>('audit')

  const roles = Object.keys(ROLE_PERMISSIONS) as AdminRoleName[]
  const keyPerms: PermissionKey[] = [
    'users.suspend',
    'sessions.revoke',
    'ips.reveal',
    'ips.manage',
    'games.publish',
    'games.rollback',
    'security.manage',
    'backups.restore',
    'system.configure',
  ]

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Roles, Permissions & Audit Logs"
        subtitle={`Active simulated role: ${activeRole}. Audit logs are append-only and cannot be deleted by standard administrators.`}
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'RBAC & Audit' }]}
      />

      <div className="flex gap-1 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${
            tab === 'audit' ? 'border-blue-500 text-zinc-100' : 'border-transparent text-zinc-500'
          }`}
        >
          Administrative Audit Logs ({auditLogs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('rbac')}
          className={`px-3 py-2 text-xs font-medium border-b-2 cursor-pointer ${
            tab === 'rbac' ? 'border-blue-500 text-zinc-100' : 'border-transparent text-zinc-500'
          }`}
        >
          10-Role Permission Matrix
        </button>
      </div>

      {tab === 'audit' ? (
        <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead className="bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
              <tr>
                <th className="px-3 py-2">Audit ID / Time</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Action & Target</th>
                <th className="px-3 py-2">Redacted Diff</th>
                <th className="px-3 py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {auditLogs.map((a) => (
                <tr key={a.auditId} className="hover:bg-white/[0.03]">
                  <td className="px-3 py-2 whitespace-nowrap text-zinc-400">
                    <div className="text-zinc-200">{a.auditId}</div>
                    <div className="text-[10px]">{a.timestamp}</div>
                  </td>
                  <td className="px-3 whitespace-nowrap text-zinc-300">{a.actorRole}</td>
                  <td className="px-3 whitespace-nowrap">
                    <span className="text-blue-400">{a.action}</span> · {a.targetId}
                  </td>
                  <td className="px-3 text-zinc-400 max-w-xs truncate">
                    {a.previousValue} → <span className="text-emerald-400">{a.newValue}</span>
                  </td>
                  <td className="px-3 font-sans text-zinc-300 max-w-sm truncate">{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead className="bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
              <tr>
                <th className="px-3 py-2">Role</th>
                {keyPerms.map((p) => (
                  <th key={p} className="px-2 py-2 text-center">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {roles.map((role) => (
                <tr key={role} className={role === activeRole ? 'bg-blue-500/8' : ''}>
                  <td className="px-3 py-2 font-sans font-medium text-zinc-200 whitespace-nowrap">
                    {role}
                  </td>
                  {keyPerms.map((p) => {
                    const granted = ROLE_PERMISSIONS[role].includes(p)
                    return (
                      <td key={p} className="px-2 py-2 text-center">
                        {granted ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 mx-auto" />
                        ) : (
                          <span className="text-zinc-700">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ================= CMS & USER REPORTS ================= */
export function CmsModerationPage() {
  const { reports, updateReportStatus } = useAdmin()
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Content Management & User Reports"
        subtitle="Manage landing sections, announcements, and triage incoming player bug/UX reports."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'CMS & Reports' }]}
      />

      {/* CMS Section Overview + Responsive Preview Switcher */}
      <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-zinc-100">
            Landing Page CMS Sections (Draft / Published)
          </h2>
          <div className="inline-flex items-center gap-1 bg-[#0B0C0E] p-0.5 rounded border border-white/[0.08]">
            {(
              [
                ['desktop', Monitor],
                ['tablet', Tablet],
                ['mobile', Smartphone],
              ] as const
            ).map(([dev, Icon]) => (
              <button
                key={dev}
                type="button"
                onClick={() => setPreviewDevice(dev)}
                className={`p-1 rounded cursor-pointer ${
                  previewDevice === dev ? 'bg-blue-600 text-white' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
          {[
            { name: 'Hero Spotlight', state: 'Published', meta: '3 flagship worlds' },
            { name: 'Trending & New Releases', state: 'Published', meta: '3-col aligned grid' },
            { name: 'Cozy Corner + Pip Mascot', state: 'Published', meta: 'EN / VI localized' },
            { name: 'Netflix Genre Carousels', state: 'Published', meta: '8 genres + 3 rows' },
          ].map((sec) => (
            <div key={sec.name} className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
              <div className="font-medium text-zinc-200">{sec.name}</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">{sec.meta} · {previewDevice}</div>
              <div className="mt-2">
                <StatusPill label={sec.state} tone="ok" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* User Reports Triage */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400">
          Player Reports & Moderation Queue
        </h2>
        <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#171A21] border-b border-white/[0.08] font-mono text-[11px] text-zinc-400">
              <tr>
                <th className="px-3 py-2">Report</th>
                <th className="px-3 py-2">Category / Priority</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03]">
                  <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-300">
                    <div>{r.id}</div>
                    <div className="text-zinc-500">{r.reporterId} {r.gameId ? `· ${r.gameId}` : ''}</div>
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    <div className="text-zinc-200">{r.category}</div>
                    <StatusPill label={r.priority} tone={r.priority === 'high' ? 'error' : 'info'} dot={false} />
                  </td>
                  <td className="px-3 text-zinc-300 max-w-md">{r.description}</td>
                  <td className="px-3">
                    <select
                      aria-label={`Status for ${r.id}`}
                      value={r.status}
                      onChange={(e) =>
                        updateReportStatus(r.id, e.target.value as UserReportItem['status'])
                      }
                      className="h-7 px-2 text-[11px] font-mono bg-[#0B0C0E] border border-white/[0.1] rounded text-zinc-200"
                    >
                      {(['Open', 'Triaged', 'In Progress', 'Resolved'] as const).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ================= ALERTS, BACKUPS, FLAGS, PRIVACY & SYSTEM SETTINGS ================= */
export function OpsGovernancePage() {
  const { featureFlags, maintenance, hasPermission, toggleFeatureFlag, toggleMaintenance } =
    useAdmin()
  const [confirmToggle, setConfirmToggle] = useState<{
    kind: 'flag' | 'maintenance' | 'backup'
    id: string
    label: string
  } | null>(null)

  const canConfig = hasPermission('system.configure')

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Operations, Feature Flags, Backups & Governance"
        subtitle="Centralized alert rules, disaster recovery backups, feature rollouts, maintenance scopes, retention policies, and system configuration."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Ops & Config' }]}
      />

      {/* Feature Flags & Maintenance Mode */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-3">
          <h2 className="text-xs font-semibold text-zinc-100">Feature Flags</h2>
          <div className="divide-y divide-white/[0.06] text-xs">
            {featureFlags.map((fl) => (
              <div key={fl.key} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-zinc-200">{fl.label}</div>
                  <div className="text-[11px] text-zinc-500">
                    {fl.description} · Rollout {fl.rolloutPct}%
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canConfig}
                  onClick={() => setConfirmToggle({ kind: 'flag', id: fl.key, label: fl.label })}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer disabled:opacity-35 ${
                    fl.enabled
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-zinc-800 text-zinc-400 border-white/[0.1]'
                  }`}
                >
                  {fl.enabled ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-3">
          <h2 className="text-xs font-semibold text-zinc-100">Maintenance Mode Scopes</h2>
          <div className="divide-y divide-white/[0.06] text-xs">
            {maintenance.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-zinc-200">{m.target}</div>
                  <div className="text-[11px] text-zinc-500">{m.message}</div>
                </div>
                <button
                  type="button"
                  disabled={!canConfig}
                  onClick={() => setConfirmToggle({ kind: 'maintenance', id: m.id, label: m.target })}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer disabled:opacity-35 ${
                    m.active
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                      : 'bg-[#0B0C0E] text-zinc-400 border-white/[0.1]'
                  }`}
                >
                  {m.active ? 'MAINTENANCE' : 'NORMAL'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Backups, Retention & Masked Secrets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-2.5">
          <h2 className="font-semibold text-zinc-100">Backup & Disaster Recovery</h2>
          <div className="font-mono text-[11px] text-zinc-400 space-y-1">
            <div>bkp_pg_20261226 · 18.4 GB · Verified ✓</div>
            <div>Retention: 30 days · Next: 02:00 UTC</div>
          </div>
          <button
            type="button"
            disabled={!hasPermission('backups.restore')}
            onClick={() => setConfirmToggle({ kind: 'backup', id: 'bkp_pg_20261226', label: 'Staging Dry-Run Restore' })}
            className="h-7 px-3 rounded border border-amber-500/35 bg-amber-500/10 text-amber-300 text-[11px] disabled:opacity-35 cursor-pointer"
          >
            Test Staging Restore (Dry-Run)
          </button>
        </div>

        <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-2">
          <h2 className="font-semibold text-zinc-100">Privacy & Data Retention</h2>
          <dl className="font-mono text-[11px] text-zinc-400 space-y-1">
            <div className="flex justify-between"><dt>Debug Logs</dt><dd className="text-zinc-200">7 days</dd></div>
            <div className="flex justify-between"><dt>UX Telemetry Events</dt><dd className="text-zinc-200">90 days</dd></div>
            <div className="flex justify-between"><dt>Security & IP History</dt><dd className="text-zinc-200">180 days</dd></div>
            <div className="flex justify-between"><dt>Admin Audit Logs</dt><dd className="text-zinc-200">365 days</dd></div>
          </dl>
        </div>

        <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] space-y-2">
          <div className="flex items-center gap-1.5 font-semibold text-zinc-100">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>System Secrets & Alert Rules</span>
          </div>
          <dl className="font-mono text-[11px] text-zinc-400 space-y-1">
            <div className="flex justify-between"><dt>OAUTH_CLIENT_SECRET</dt><dd className="text-zinc-500">••••••••••••</dd></div>
            <div className="flex justify-between"><dt>STORAGE_SIGNING_KEY</dt><dd className="text-zinc-500">••••••••••••</dd></div>
            <div className="flex justify-between"><dt>Alert Cooldown</dt><dd className="text-zinc-200">15 min (anti-fatigue)</dd></div>
          </dl>
        </div>
      </div>

      <DemoBoundaryNotice text="All system secrets are masked and never bundled into frontend code. Production configuration mutations require backend validation & approval workflows." />

      <ConfirmActionModal
        isOpen={confirmToggle !== null}
        onClose={() => setConfirmToggle(null)}
        title={`Confirm ${confirmToggle?.label}?`}
        description="System-level operational changes require an explicit reason and are logged to the immutable Audit Trail."
        confirmLabel="Apply Change"
        danger={confirmToggle?.kind !== 'flag'}
        onConfirm={(reason) => {
          if (!confirmToggle) return
          if (confirmToggle.kind === 'flag') toggleFeatureFlag(confirmToggle.id, reason)
          if (confirmToggle.kind === 'maintenance') toggleMaintenance(confirmToggle.id, reason)
        }}
      />
    </div>
  )
}
