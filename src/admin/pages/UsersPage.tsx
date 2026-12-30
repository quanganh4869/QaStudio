import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Search, ShieldOff, UserCheck } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import { CharacterAvatar } from '../../components/character/CharacterAvatar'
import type { AdminUser } from '../types'
import {
  AdminPageHeader,
  ConfirmActionModal,
  PermissionDeniedBanner,
  StatusPill,
} from '../components/AdminPrimitives'

export function UsersPage() {
  const { users, density, hasPermission, toggleUserSuspension } = useAdmin()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | AdminUser['status']>('all')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [confirmUser, setConfirmUser] = useState<AdminUser | null>(null)

  const canSuspend = hasPermission('users.suspend')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false
      if (q) {
        const hay = `${u.id} ${u.displayName} ${u.email} ${u.role}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [users, search, statusFilter])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleExportCsv = () => {
    const rows = [
      ['id', 'displayName', 'email', 'status', 'role', 'registeredAt', 'totalGameSessions'],
      ...filtered.map((u) => [
        u.id,
        u.displayName,
        u.email,
        u.status,
        u.role,
        u.registeredAt,
        String(u.totalGameSessions),
      ]),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'qastudio-users-demo.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="User Management"
        subtitle="Inspect player identities, session posture, moderation status, and open deep activity timelines."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Users' }]}
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-8 px-3 rounded text-xs font-medium bg-[#171A21] border border-white/[0.1] text-zinc-200 hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        }
      />

      {!canSuspend && <PermissionDeniedBanner requiredPermission="users.suspend" />}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by User ID, display name, email, or role..."
            className="w-full h-8 pl-8 pr-3 text-xs bg-[#111317] border border-white/[0.1] rounded text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          aria-label="Filter users by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AdminUser['status'])}
          className="h-8 px-2.5 text-xs bg-[#111317] border border-white/[0.1] rounded text-zinc-300 cursor-pointer"
        >
          <option value="all">All Statuses ({users.length})</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending_deletion">Pending Deletion</option>
        </select>
      </div>

      {selectedIds.length > 0 && (
        <div className="px-3.5 py-2 rounded bg-blue-500/10 border border-blue-500/30 flex items-center justify-between text-xs text-blue-300">
          <span>{selectedIds.length} user(s) selected</span>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-xs underline cursor-pointer"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* High-Density Data Table */}
      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-[#171A21] border-b border-white/[0.08] text-[11px] font-mono text-zinc-400">
            <tr>
              <th className="px-3 py-2 w-8">
                <input
                  type="checkbox"
                  aria-label="Select all users"
                  checked={selectedIds.length === filtered.length && filtered.length > 0}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((u) => u.id) : [])
                  }
                />
              </th>
              <th className="px-3 py-2 font-medium">User</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Role / Auth</th>
              <th className="px-3 py-2 font-medium">Sessions</th>
              <th className="px-3 py-2 font-medium">Last Activity</th>
              <th className="px-3 py-2 font-medium">Risk</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-xs">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.03] transition-colors">
                <td className={`px-3 ${density === 'compact' ? 'py-2' : 'py-3'}`}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${u.displayName}`}
                    checked={selectedIds.includes(u.id)}
                    onChange={() => toggleSelect(u.id)}
                  />
                </td>
                <td className="px-3">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded overflow-hidden bg-[#171A21] border border-white/[0.08] shrink-0">
                      <CharacterAvatar config={u.character} size="xs" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/admin/users/${u.id}`}
                        className="font-medium text-zinc-100 hover:text-blue-400 block truncate"
                      >
                        {u.displayName}
                      </Link>
                      <div className="text-[11px] font-mono text-zinc-500 truncate">
                        {u.id} · {u.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 whitespace-nowrap">
                  <StatusPill
                    label={u.status.replace('_', ' ')}
                    tone={
                      u.status === 'active'
                        ? 'ok'
                        : u.status === 'suspended'
                          ? 'error'
                          : 'warn'
                    }
                  />
                </td>
                <td className="px-3 whitespace-nowrap text-zinc-300">
                  <div>{u.role}</div>
                  <div className="text-[10px] font-mono text-zinc-500">{u.provider} OAuth</div>
                </td>
                <td className="px-3 whitespace-nowrap font-mono text-zinc-300">
                  {u.activeSessionCount} active · {u.totalGameSessions} plays
                </td>
                <td className="px-3 whitespace-nowrap font-mono text-[11px] text-zinc-400">
                  {u.lastActivity}
                </td>
                <td className="px-3 whitespace-nowrap">
                  <StatusPill
                    label={u.riskStatus}
                    tone={u.riskStatus === 'low' ? 'ok' : 'warn'}
                    dot={false}
                  />
                </td>
                <td className="px-3 whitespace-nowrap text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      to={`/admin/users/${u.id}`}
                      className="px-2 py-1 text-[11px] rounded bg-[#171A21] border border-white/[0.1] text-zinc-200 hover:border-blue-500"
                    >
                      Inspect
                    </Link>
                    <button
                      type="button"
                      disabled={!canSuspend}
                      onClick={() => setConfirmUser(u)}
                      className="px-2 py-1 text-[11px] rounded border border-white/[0.1] text-zinc-300 hover:text-rose-400 hover:border-rose-500/40 disabled:opacity-35 cursor-pointer inline-flex items-center gap-1"
                    >
                      {u.status === 'suspended' ? (
                        <>
                          <UserCheck className="w-3 h-3" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <ShieldOff className="w-3 h-3" />
                          <span>Suspend</span>
                        </>
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmActionModal
        isOpen={confirmUser !== null}
        onClose={() => setConfirmUser(null)}
        title={
          confirmUser?.status === 'suspended'
            ? `Restore Account ${confirmUser.id}?`
            : `Suspend Account ${confirmUser?.id}?`
        }
        description={
          confirmUser?.status === 'suspended'
            ? 'Restoring this account re-enables sign-in and game runtime access.'
            : 'Suspending this account blocks new sign-ins and flags active sessions for review.'
        }
        confirmLabel={confirmUser?.status === 'suspended' ? 'Restore Account' : 'Suspend Account'}
        danger={confirmUser?.status !== 'suspended'}
        onConfirm={(reason) => {
          if (confirmUser) toggleUserSuspension(confirmUser.id, reason)
        }}
      />
    </div>
  )
}
