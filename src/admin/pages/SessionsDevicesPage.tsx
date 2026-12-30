import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Trash2 } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import type { AdminSession } from '../types'
import {
  AdminPageHeader,
  ConfirmActionModal,
  DemoBoundaryNotice,
  StatusPill,
} from '../components/AdminPrimitives'

export function SessionsDevicesPage() {
  const {
    sessions,
    density,
    hasPermission,
    unmaskIps,
    setUnmaskIps,
    revokeSession,
  } = useAdmin()

  const [statusFilter, setStatusFilter] = useState<'all' | AdminSession['status']>('all')
  const [confirmSession, setConfirmSession] = useState<AdminSession | null>(null)

  const canRevealIp = hasPermission('ips.reveal')
  const canRevoke = hasPermission('sessions.revoke')

  const filtered = useMemo(
    () => sessions.filter((s) => statusFilter === 'all' || s.status === statusFilter),
    [sessions, statusFilter]
  )

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Sessions & Devices"
        subtitle="Inspect active web and game runtime sessions. Approximate IP locations are estimated (not GPS); raw tokens are never exposed."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Sessions & Devices' }]}
        actions={
          <button
            type="button"
            disabled={!canRevealIp}
            onClick={() => setUnmaskIps(!unmaskIps)}
            className="h-8 px-3 text-xs rounded bg-[#171A21] border border-white/[0.1] text-zinc-200 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            {unmaskIps ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{unmaskIps ? 'Mask IPs' : 'Reveal Full IPs'}</span>
          </button>
        }
      />

      <DemoBoundaryNotice text="Session tokens and cookies are never stored or displayed in the Admin Console. Geographic regions are approximate IP-ASN estimates." />

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'active', 'anomalous', 'revoked', 'expired'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-2.5 py-1 text-xs rounded border capitalize cursor-pointer ${
              statusFilter === st
                ? 'bg-blue-500/15 text-blue-400 border-blue-500/35'
                : 'bg-[#111317] text-zinc-400 border-white/[0.08] hover:text-zinc-200'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-[11px]">
          <thead className="sticky top-0 bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
            <tr>
              <th className="px-3 py-2">Session ID</th>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Type / Game</th>
              <th className="px-3 py-2">Device / Browser</th>
              <th className="px-3 py-2">IP & Est. Location</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-white/[0.03]">
                <td className={`px-3 text-zinc-200 ${density === 'compact' ? 'py-2' : 'py-3'}`}>{s.id}</td>
                <td className="px-3">
                  <Link to={`/admin/users/${s.userId}`} className="text-blue-400 hover:underline">
                    {s.userId}
                  </Link>
                </td>
                <td className="px-3 text-zinc-300">
                  {s.type} {s.gameId ? `· ${s.gameId} (${s.gameVersion})` : ''}
                </td>
                <td className="px-3 text-zinc-400 font-sans">
                  {s.deviceCategory} · {s.browser} · {s.os}
                </td>
                <td className="px-3 text-zinc-300">
                  <div>{unmaskIps && canRevealIp ? s.ipFull : s.ipMasked}</div>
                  <div className="text-[10px] text-zinc-500 font-sans">{s.approxLocation}</div>
                </td>
                <td className="px-3">
                  <StatusPill
                    label={s.status}
                    tone={
                      s.status === 'active'
                        ? 'ok'
                        : s.status === 'anomalous'
                          ? 'error'
                          : s.status === 'revoked'
                            ? 'warn'
                            : 'inactive'
                    }
                  />
                </td>
                <td className="px-3 text-right">
                  {s.status === 'active' || s.status === 'anomalous' ? (
                    <button
                      type="button"
                      disabled={!canRevoke}
                      onClick={() => setConfirmSession(s)}
                      className="px-2 py-1 rounded border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 disabled:opacity-35 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Revoke</span>
                    </button>
                  ) : (
                    <span className="text-zinc-600">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmActionModal
        isOpen={confirmSession !== null}
        onClose={() => setConfirmSession(null)}
        title={`Revoke session ${confirmSession?.id}?`}
        description="Immediately terminates this demo session and writes an entry to the Administrative Audit Log."
        confirmLabel="Revoke Session"
        onConfirm={(reason) => {
          if (confirmSession) revokeSession(confirmSession.id, reason)
        }}
      />
    </div>
  )
}
