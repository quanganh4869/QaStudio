import { useMemo, useState } from 'react'
import { Eye, EyeOff, Search } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import type { IpRecord } from '../types'
import {
  AdminPageHeader,
  ConfirmActionModal,
  DemoBoundaryNotice,
  StatusPill,
} from '../components/AdminPrimitives'

export function IpManagementPage() {
  const {
    ipRecords,
    density,
    hasPermission,
    unmaskIps,
    setUnmaskIps,
    updateIpRestriction,
  } = useAdmin()

  const [query, setQuery] = useState('')
  const [pendingAction, setPendingAction] = useState<{
    ip: IpRecord
    nextRestriction: IpRecord['restriction']
  } | null>(null)

  const canReveal = hasPermission('ips.reveal')
  const canManage = hasPermission('ips.manage')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ipRecords.filter(
      (r) =>
        !q ||
        r.ipMasked.includes(q) ||
        (canReveal && unmaskIps && r.ipFull.includes(q)) ||
        r.asn.toLowerCase().includes(q) ||
        r.approxRegion.toLowerCase().includes(q)
    )
  }, [ipRecords, query, canReveal, unmaskIps])

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="IP Management Center"
        subtitle="Manage allowlists, rate-limits, and temporary restrictions. Shared NAT IPs are never automatically labeled as abuse."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'IP Management' }]}
        actions={
          <button
            type="button"
            disabled={!canReveal}
            onClick={() => setUnmaskIps(!unmaskIps)}
            className="h-8 px-3 text-xs rounded bg-[#171A21] border border-white/[0.1] text-zinc-200 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            {unmaskIps ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{unmaskIps ? 'Mask IPs' : 'Reveal Full IPs'}</span>
          </button>
        }
      />

      <DemoBoundaryNotice text="Privacy & Fairness Policy: Full IPs are masked by default and require ips.reveal permission. Multiple accounts sharing an IP (e.g., office/campus NAT) are never automatically flagged as fraud." />

      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search IP, CIDR prefix, region, or ASN..."
          className="w-full h-8 pl-8 pr-3 text-xs font-mono bg-[#111317] border border-white/[0.1] rounded text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse font-mono text-[11px]">
          <thead className="sticky top-0 bg-[#171A21] border-b border-white/[0.08] text-zinc-400">
            <tr>
              <th className="px-3 py-2">IP Address</th>
              <th className="px-3 py-2">Est. Region / ASN</th>
              <th className="px-3 py-2">Accounts</th>
              <th className="px-3 py-2">Requests / Failed Auth</th>
              <th className="px-3 py-2">Restriction</th>
              <th className="px-3 py-2 text-right">Rule Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((ip) => (
              <tr key={ip.id} className="hover:bg-white/[0.03]">
                <td className={`px-3 text-zinc-100 ${density === 'compact' ? 'py-2' : 'py-3'}`}>
                  <div>{unmaskIps && canReveal ? ip.ipFull : ip.ipMasked}</div>
                  <div className="text-[10px] text-zinc-500">{ip.version} · {ip.lastSeen}</div>
                </td>
                <td className="px-3 font-sans text-zinc-300">
                  <div>{ip.approxRegion}</div>
                  <div className="text-[10px] font-mono text-zinc-500">{ip.asn}</div>
                </td>
                <td className="px-3 text-zinc-300">{ip.associatedUserIds.join(', ')}</td>
                <td className="px-3 text-zinc-300">
                  {ip.requestCount} req ·{' '}
                  <span className={ip.failedAuthCount > 5 ? 'text-rose-400' : 'text-zinc-400'}>
                    {ip.failedAuthCount} failed
                  </span>
                </td>
                <td className="px-3">
                  <StatusPill
                    label={ip.restriction.replace('_', ' ')}
                    tone={
                      ip.restriction === 'allowlisted' || ip.restriction === 'none'
                        ? 'ok'
                        : ip.restriction === 'rate_limited'
                          ? 'warn'
                          : 'error'
                    }
                  />
                  {ip.ruleReason && (
                    <div className="text-[10px] font-sans text-zinc-500 mt-0.5 max-w-[200px] truncate">
                      {ip.ruleReason}
                    </div>
                  )}
                </td>
                <td className="px-3 text-right whitespace-nowrap">
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => setPendingAction({ ip, nextRestriction: 'allowlisted' })}
                      className="px-2 py-1 rounded border border-white/[0.1] text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-35 cursor-pointer"
                    >
                      Allow
                    </button>
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => setPendingAction({ ip, nextRestriction: 'temp_blocked' })}
                      className="px-2 py-1 rounded border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 disabled:opacity-35 cursor-pointer"
                    >
                      Temp Block
                    </button>
                    {ip.restriction !== 'none' && (
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() => setPendingAction({ ip, nextRestriction: 'none' })}
                        className="px-2 py-1 rounded border border-white/[0.1] text-zinc-400 hover:text-zinc-200 disabled:opacity-35 cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmActionModal
        isOpen={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        title={`Update IP rule for ${pendingAction?.ip.ipMasked}?`}
        description={`Change restriction to "${pendingAction?.nextRestriction}". All IP rules are reversible and written to the Audit Log.`}
        confirmLabel="Apply Rule"
        danger={pendingAction?.nextRestriction === 'temp_blocked'}
        onConfirm={(reason) => {
          if (pendingAction) {
            updateIpRestriction(
              pendingAction.ip.id,
              pendingAction.nextRestriction,
              reason,
              pendingAction.nextRestriction === 'temp_blocked' ? '24h TTL (Demo)' : undefined
            )
          }
        }}
      />
    </div>
  )
}
