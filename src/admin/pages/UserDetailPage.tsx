import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShieldOff, UserCheck } from 'lucide-react'
import { useAdmin } from '../context/AdminContext'
import { CharacterAvatar } from '../../components/character/CharacterAvatar'
import {
  AdminPageHeader,
  ConfirmActionModal,
  SeverityBadge,
  StatusPill,
} from '../components/AdminPrimitives'

const TABS = [
  'Overview',
  'Identity',
  'Character',
  'Sessions',
  'Devices',
  'IP History',
  'Game History',
  'Activity Timeline',
  'Saves & Progress',
  'Achievements',
  'Security Events',
  'Moderation History',
  'Administrative Notes',
] as const

type UserTab = (typeof TABS)[number]

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>()
  const {
    users,
    sessions,
    ipRecords,
    logs,
    saves,
    securityAlerts,
    hasPermission,
    toggleUserSuspension,
    revokeAllUserSessions,
    addUserNote,
  } = useAdmin()

  const user = users.find((u) => u.id === userId)
  const [activeTab, setActiveTab] = useState<UserTab>('Overview')
  const [timelineSeverity, setTimelineSeverity] = useState('ALL')
  const [noteInput, setNoteInput] = useState('')
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'revoke_all' | null>(null)

  if (!user) {
    return (
      <div className="p-8 text-center text-xs text-zinc-400">
        User not found.{' '}
        <Link to="/admin/users" className="text-blue-400 underline">
          Return to Users
        </Link>
      </div>
    )
  }

  const userSessions = sessions.filter((s) => s.userId === user.id)
  const userIps = ipRecords.filter((ip) => ip.associatedUserIds.includes(user.id))
  const userLogs = logs.filter((l) => l.userId === user.id)
  const userSaves = saves.filter((sv) => sv.userId === user.id)
  const userAlerts = securityAlerts.filter(
    (al) => al.entityId === user.id || userIps.some((ip) => ip.id === al.entityId)
  )

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={user.displayName}
        subtitle={`${user.id} · ${user.email} · No raw passwords, OAuth tokens, or session secrets are accessible.`}
        breadcrumbs={[
          { label: 'Control Center', to: '/admin' },
          { label: 'Users', to: '/admin/users' },
          { label: user.id },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPermission('sessions.revoke')}
              onClick={() => setConfirmAction('revoke_all')}
              className="h-8 px-3 text-xs rounded border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 disabled:opacity-40 cursor-pointer"
            >
              Revoke All Sessions
            </button>
            <button
              type="button"
              disabled={!hasPermission('users.suspend')}
              onClick={() => setConfirmAction('suspend')}
              className="h-8 px-3 text-xs rounded border border-rose-500/30 bg-rose-500/12 text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
            >
              {user.status === 'suspended' ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Restore Account</span>
                </>
              ) : (
                <>
                  <ShieldOff className="w-3.5 h-3.5" />
                  <span>Suspend Account</span>
                </>
              )}
            </button>
          </div>
        }
      />

      {/* 13-Tab Navigation Strip */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-white/[0.08]">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              activeTab === tab
                ? 'border-blue-500 text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] text-xs">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 rounded bg-[#0B0C0E] border border-white/[0.06] space-y-2">
              <div className="text-zinc-400 font-medium">Account Status</div>
              <StatusPill
                label={user.status}
                tone={user.status === 'active' ? 'ok' : user.status === 'suspended' ? 'error' : 'warn'}
              />
              <div className="font-mono text-[11px] text-zinc-400 pt-1">
                Registered: {user.registeredAt}
              </div>
              <div className="font-mono text-[11px] text-zinc-400">
                Last Login: {user.lastLogin}
              </div>
            </div>
            <div className="p-3.5 rounded bg-[#0B0C0E] border border-white/[0.06] space-y-1.5">
              <div className="text-zinc-400 font-medium">Activity Summary</div>
              <div className="font-mono text-zinc-200">{userSessions.length} recorded sessions</div>
              <div className="font-mono text-zinc-200">{user.totalGameSessions} total game launches</div>
              <div className="font-mono text-zinc-200">{userSaves.length} cloud save slots</div>
            </div>
            <div className="p-3.5 rounded bg-[#0B0C0E] border border-white/[0.06] flex items-center gap-3">
              <div className="rounded bg-[#171A21] p-1">
                <CharacterAvatar config={user.character} size="md" />
              </div>
              <div>
                <div className="font-semibold text-zinc-100">{user.character.name}</div>
                <div className="font-mono text-[11px] text-zinc-500">{user.characterId}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5 capitalize">
                  {user.character.outfit.replace('-', ' ')}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Identity' && (
          <dl className="divide-y divide-white/[0.06] max-w-xl font-mono text-[11px]">
            {[
              ['User ID', user.id],
              ['Display Name', user.displayName],
              ['Email', user.email],
              ['Auth Provider', `${user.provider} OAuth 2.0`],
              ['Role', user.role],
              ['Access / Refresh Tokens', '[REDACTED — Never stored or exposed in Admin UI]'],
            ].map(([k, v]) => (
              <div key={k} className="py-2 flex justify-between gap-4">
                <dt className="text-zinc-500">{k}</dt>
                <dd className="text-zinc-200 text-right">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {activeTab === 'Character' && (
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="p-3 rounded bg-[#0B0C0E] border border-white/[0.08]">
              <CharacterAvatar config={user.character} size="lg" showBackdrop />
            </div>
            <pre className="flex-1 p-3 rounded bg-[#0B0C0E] border border-white/[0.08] font-mono text-[11px] text-zinc-300 overflow-x-auto">
              {JSON.stringify({ characterId: user.characterId, ...user.character }, null, 2)}
            </pre>
          </div>
        )}

        {(activeTab === 'Sessions' || activeTab === 'Devices') && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead className="text-zinc-500 border-b border-white/[0.08]">
                <tr>
                  <th className="py-2 pr-3">Session ID</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Device / Browser</th>
                  <th className="py-2 pr-3">IP (Masked) / Est. Region</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {userSessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 text-zinc-200">{s.id}</td>
                    <td className="py-2 pr-3 text-zinc-400">{s.type}</td>
                    <td className="py-2 pr-3 text-zinc-300">
                      {s.deviceCategory} · {s.browser} · {s.os}
                    </td>
                    <td className="py-2 pr-3 text-zinc-400">
                      {s.ipMasked} · {s.approxLocation}
                    </td>
                    <td className="py-2">
                      <StatusPill
                        label={s.status}
                        tone={s.status === 'active' ? 'ok' : s.status === 'anomalous' ? 'error' : 'inactive'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'IP History' && (
          <div className="space-y-2 font-mono text-[11px]">
            {userIps.map((ip) => (
              <div
                key={ip.id}
                className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06] flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="text-zinc-200 mr-2">{ip.ipMasked}</span>
                  <span className="text-zinc-500">{ip.approxRegion} · {ip.asn}</span>
                </div>
                <StatusPill label={ip.restriction} tone={ip.restriction === 'none' ? 'ok' : 'warn'} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Game History' && (
          <div className="space-y-2">
            {userSessions
              .filter((s) => s.gameId)
              .map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06] flex items-center justify-between"
                >
                  <div>
                    <Link to={`/admin/games/${s.gameId}`} className="font-semibold text-blue-400 hover:underline">
                      {s.gameId}
                    </Link>
                    <span className="ml-2 font-mono text-[11px] text-zinc-500">{s.gameVersion}</span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">{s.lastActivity}</span>
                </div>
              ))}
          </div>
        )}

        {activeTab === 'Activity Timeline' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">
                Scoped to operational, security & gameplay events (zero private keystroke/clipboard capture).
              </span>
              <select
                value={timelineSeverity}
                onChange={(e) => setTimelineSeverity(e.target.value)}
                className="h-7 px-2 bg-[#0B0C0E] border border-white/[0.1] rounded font-mono text-[11px] text-zinc-300"
              >
                <option value="ALL">All Severities</option>
                <option value="INFO">INFO</option>
                <option value="WARN">WARN</option>
                <option value="ERROR">ERROR</option>
              </select>
            </div>
            <div className="divide-y divide-white/[0.06] font-mono text-[11px]">
              {userLogs
                .filter((l) => timelineSeverity === 'ALL' || l.severity === timelineSeverity)
                .map((l) => (
                  <div key={l.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500">{l.timestamp}</span>
                      <SeverityBadge severity={l.severity} />
                      <span className="text-blue-400">{l.eventName}</span>
                      <span className="font-sans text-zinc-200">{l.message}</span>
                    </div>
                    <span className="text-zinc-500">{l.sessionId ?? l.requestId}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeTab === 'Saves & Progress' && (
          <div className="space-y-2 font-mono text-[11px]">
            {userSaves.length === 0 ? (
              <p className="text-zinc-500">No cloud saves recorded for this user in demo dataset.</p>
            ) : (
              userSaves.map((sv) => (
                <div
                  key={sv.saveId}
                  className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06] flex justify-between"
                >
                  <span>
                    {sv.saveId} · {sv.gameId} ({sv.slot}) · {sv.sizeKb} KB
                  </span>
                  <StatusPill label={sv.syncStatus} tone={sv.syncStatus === 'synced' ? 'ok' : 'warn'} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'Achievements' && (
          <p className="text-zinc-400">
            Demo telemetry shows 2 platform achievements unlocked (First Launch, Identity Forged).
          </p>
        )}

        {activeTab === 'Security Events' && (
          <div className="space-y-2">
            {userAlerts.length === 0 ? (
              <p className="text-zinc-500">No security alerts linked to this account.</p>
            ) : (
              userAlerts.map((al) => (
                <div key={al.id} className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
                  <div className="font-semibold text-amber-400">{al.category} ({al.id})</div>
                  <p className="text-zinc-400 mt-0.5">{al.summary}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'Moderation History' && (
          <div className="space-y-2">
            {user.moderationHistory.length === 0 ? (
              <p className="text-zinc-500">Clean moderation record.</p>
            ) : (
              user.moderationHistory.map((m) => (
                <div key={m.id} className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
                  <div className="font-semibold text-rose-400">{m.action} · {m.date}</div>
                  <p className="text-zinc-300 mt-0.5">{m.reason}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'Administrative Notes' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!noteInput.trim()) return
                addUserNote(user.id, noteInput.trim())
                setNoteInput('')
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add internal administrative note..."
                className="flex-1 h-8 px-3 bg-[#0B0C0E] border border-white/[0.1] rounded text-zinc-100"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium cursor-pointer"
              >
                Save Note
              </button>
            </form>
            <div className="space-y-2">
              {user.notes.map((n) => (
                <div key={n.id} className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
                  <div className="text-[11px] font-mono text-zinc-500">
                    {n.author} · {n.date}
                  </div>
                  <p className="text-zinc-200 mt-1">{n.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <ConfirmActionModal
        isOpen={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction === 'revoke_all'
            ? `Revoke all active sessions for ${user.id}?`
            : user.status === 'suspended'
              ? `Restore ${user.id}?`
              : `Suspend ${user.id}?`
        }
        description="This action requires a documented reason and is permanently recorded in the Audit Log."
        confirmLabel="Confirm Action"
        onConfirm={(reason) => {
          if (confirmAction === 'revoke_all') revokeAllUserSessions(user.id, reason)
          else toggleUserSuspension(user.id, reason)
        }}
      />
    </div>
  )
}
