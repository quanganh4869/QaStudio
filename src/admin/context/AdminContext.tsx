import React, { createContext, useContext, useEffect, useState } from 'react'
import type {
  AdminEnvironment,
  AdminRoleName,
  AdminSession,
  AdminUser,
  AuditLogEntry,
  FeatureFlagItem,
  GameBuild,
  GamePublicationStatus,
  GameSaveRecord,
  IncidentRecord,
  IpRecord,
  LogRecord,
  MaintenanceScope,
  PermissionKey,
  SecurityAlert,
  TableDensity,
  TrackedError,
  UserReportItem,
} from '../types'
import {
  INITIAL_ADMIN_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BUILDS,
  INITIAL_ERRORS,
  INITIAL_FEATURE_FLAGS,
  INITIAL_GAME_STATUSES,
  INITIAL_INCIDENTS,
  INITIAL_IP_RECORDS,
  INITIAL_LOGS,
  INITIAL_MAINTENANCE,
  INITIAL_REPORTS,
  INITIAL_SAVES,
  INITIAL_SECURITY_ALERTS,
  INITIAL_SESSIONS,
  ROLE_PERMISSIONS,
} from '../data/mockControlCenter'

interface AdminContextValue {
  environment: AdminEnvironment
  setEnvironment: (env: AdminEnvironment) => void
  density: TableDensity
  toggleDensity: () => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void
  activeRole: AdminRoleName
  setActiveRole: (role: AdminRoleName) => void
  hasPermission: (perm: PermissionKey) => boolean
  unmaskIps: boolean
  setUnmaskIps: (val: boolean) => void

  users: AdminUser[]
  sessions: AdminSession[]
  ipRecords: IpRecord[]
  gameStatuses: Record<string, GamePublicationStatus>
  builds: GameBuild[]
  saves: GameSaveRecord[]
  logs: LogRecord[]
  errors: TrackedError[]
  incidents: IncidentRecord[]
  securityAlerts: SecurityAlert[]
  auditLogs: AuditLogEntry[]
  reports: UserReportItem[]
  featureFlags: FeatureFlagItem[]
  maintenance: MaintenanceScope[]

  // Audited Admin Actions (Demo State)
  toggleUserSuspension: (userId: string, reason: string) => void
  addUserNote: (userId: string, text: string) => void
  revokeSession: (sessionId: string, reason: string) => void
  revokeAllUserSessions: (userId: string, reason: string) => void
  updateIpRestriction: (
    ipId: string,
    restriction: IpRecord['restriction'],
    reason: string,
    expiresAt?: string
  ) => void
  updateGameStatus: (gameId: string, status: GamePublicationStatus, reason: string) => void
  addDemoBuild: (build: GameBuild, reason: string) => void
  resolveSaveConflict: (saveId: string, reason: string) => void
  updateErrorStatus: (errorId: string, status: TrackedError['status']) => void
  updateSecurityAlertStatus: (alertId: string, status: SecurityAlert['status'], reason: string) => void
  updateReportStatus: (reportId: string, status: UserReportItem['status']) => void
  toggleFeatureFlag: (key: string, reason: string) => void
  toggleMaintenance: (id: string, reason: string) => void
  appendLiveLog: (log: LogRecord) => void
}

const AdminContext = createContext<AdminContextValue | null>(null)

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironment] = useState<AdminEnvironment>('demo-sandbox')
  const [density, setDensity] = useState<TableDensity>(() => {
    try {
      const saved = localStorage.getItem('qastudio_admin_density')
      if (saved === 'compact' || saved === 'comfortable') return saved
    } catch {
      // ignore
    }
    return 'compact'
  })
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('qastudio_admin_sidebar') === 'collapsed'
    } catch {
      return false
    }
  })
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [activeRole, setActiveRole] = useState<AdminRoleName>('Platform Owner')
  const [unmaskIps, setUnmaskIps] = useState(false)

  const [users, setUsers] = useState<AdminUser[]>(INITIAL_ADMIN_USERS)
  const [sessions, setSessions] = useState<AdminSession[]>(INITIAL_SESSIONS)
  const [ipRecords, setIpRecords] = useState<IpRecord[]>(INITIAL_IP_RECORDS)
  const [gameStatuses, setGameStatuses] =
    useState<Record<string, GamePublicationStatus>>(INITIAL_GAME_STATUSES)
  const [builds, setBuilds] = useState<GameBuild[]>(INITIAL_BUILDS)
  const [saves, setSaves] = useState<GameSaveRecord[]>(INITIAL_SAVES)
  const [logs, setLogs] = useState<LogRecord[]>(INITIAL_LOGS)
  const [errors, setErrors] = useState<TrackedError[]>(INITIAL_ERRORS)
  const [incidents] = useState<IncidentRecord[]>(INITIAL_INCIDENTS)
  const [securityAlerts, setSecurityAlerts] = useState<SecurityAlert[]>(INITIAL_SECURITY_ALERTS)
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS)
  const [reports, setReports] = useState<UserReportItem[]>(INITIAL_REPORTS)
  const [featureFlags, setFeatureFlags] = useState<FeatureFlagItem[]>(INITIAL_FEATURE_FLAGS)
  const [maintenance, setMaintenance] = useState<MaintenanceScope[]>(INITIAL_MAINTENANCE)

  useEffect(() => {
    try {
      localStorage.setItem('qastudio_admin_density', density)
    } catch {
      // ignore
    }
  }, [density])

  useEffect(() => {
    try {
      localStorage.setItem('qastudio_admin_sidebar', sidebarCollapsed ? 'collapsed' : 'expanded')
    } catch {
      // ignore
    }
  }, [sidebarCollapsed])

  // Global Cmd+K / Ctrl+K shortcut inside Admin Console
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const hasPermission = (perm: PermissionKey) => ROLE_PERMISSIONS[activeRole].includes(perm)

  const recordAudit = (entry: Omit<AuditLogEntry, 'auditId' | 'timestamp' | 'requestId' | 'actorId' | 'actorRole'>) => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
    const newEntry: AuditLogEntry = {
      ...entry,
      auditId: `aud_${Math.floor(9000 + Math.random() * 90000)}`,
      actorId: 'adm_current',
      actorRole: activeRole,
      timestamp: now,
      requestId: `req_${Math.random().toString(16).slice(2, 10)}`,
    }
    setAuditLogs((prev) => [newEntry, ...prev])
  }

  const toggleDensity = () => setDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'))
  const toggleSidebar = () => setSidebarCollapsed((c) => !c)

  const toggleUserSuspension = (userId: string, reason: string) => {
    const target = users.find((u) => u.id === userId)
    if (!target) return
    const nextStatus = target.status === 'suspended' ? 'active' : 'suspended'
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              status: nextStatus,
              moderationHistory: [
                {
                  id: `mod_${Date.now()}`,
                  date: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
                  action: nextStatus === 'suspended' ? 'Account Suspended' : 'Account Restored',
                  reason,
                  actor: activeRole,
                },
                ...u.moderationHistory,
              ],
            }
          : u
      )
    )
    recordAudit({
      action: nextStatus === 'suspended' ? 'users.suspend' : 'users.restore',
      targetResource: 'user',
      targetId: userId,
      previousValue: JSON.stringify({ status: target.status }),
      newValue: JSON.stringify({ status: nextStatus }),
      reason,
      result: 'success',
    })
  }

  const addUserNote = (userId: string, text: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              notes: [
                {
                  id: `nt_${Date.now()}`,
                  author: activeRole,
                  date: new Date().toISOString().slice(0, 10),
                  text,
                },
                ...u.notes,
              ],
            }
          : u
      )
    )
  }

  const revokeSession = (sessionId: string, reason: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: 'revoked' } : s))
    )
    recordAudit({
      action: 'sessions.revoke',
      targetResource: 'session',
      targetId: sessionId,
      previousValue: '{"status":"active"}',
      newValue: '{"status":"revoked"}',
      reason,
      result: 'success',
    })
  }

  const revokeAllUserSessions = (userId: string, reason: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.userId === userId && s.status === 'active' ? { ...s, status: 'revoked' } : s))
    )
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, activeSessionCount: 0 } : u))
    )
    recordAudit({
      action: 'sessions.revoke_all',
      targetResource: 'user',
      targetId: userId,
      previousValue: '{"activeSessions":">0"}',
      newValue: '{"activeSessions":0}',
      reason,
      result: 'success',
    })
  }

  const updateIpRestriction = (
    ipId: string,
    restriction: IpRecord['restriction'],
    reason: string,
    expiresAt?: string
  ) => {
    const prevRec = ipRecords.find((r) => r.id === ipId)
    setIpRecords((prev) =>
      prev.map((r) =>
        r.id === ipId ? { ...r, restriction, ruleReason: reason, ruleExpiresAt: expiresAt } : r
      )
    )
    recordAudit({
      action: 'ips.manage',
      targetResource: 'ip_rule',
      targetId: ipId,
      previousValue: JSON.stringify({ restriction: prevRec?.restriction ?? 'none' }),
      newValue: JSON.stringify({ restriction, expiresAt: expiresAt ?? 'none' }),
      reason,
      result: 'success',
    })
  }

  const updateGameStatus = (gameId: string, status: GamePublicationStatus, reason: string) => {
    const prevStatus = gameStatuses[gameId] ?? 'Draft'
    setGameStatuses((prev) => ({ ...prev, [gameId]: status }))
    recordAudit({
      action: 'games.status_update',
      targetResource: 'game',
      targetId: gameId,
      previousValue: JSON.stringify({ status: prevStatus }),
      newValue: JSON.stringify({ status }),
      reason,
      result: 'success',
    })
  }

  const addDemoBuild = (build: GameBuild, reason: string) => {
    setBuilds((prev) => [build, ...prev])
    recordAudit({
      action: 'games.upload_build',
      targetResource: 'game_build',
      targetId: build.buildId,
      previousValue: '{}',
      newValue: JSON.stringify({ gameId: build.gameId, version: build.version }),
      reason,
      result: 'success',
    })
  }

  const resolveSaveConflict = (saveId: string, reason: string) => {
    setSaves((prev) =>
      prev.map((s) => (s.saveId === saveId ? { ...s, syncStatus: 'synced' } : s))
    )
    recordAudit({
      action: 'saves.resolve_conflict',
      targetResource: 'game_save',
      targetId: saveId,
      previousValue: '{"syncStatus":"conflict"}',
      newValue: '{"syncStatus":"synced"}',
      reason,
      result: 'success',
    })
  }

  const updateErrorStatus = (errorId: string, status: TrackedError['status']) => {
    setErrors((prev) => prev.map((e) => (e.id === errorId ? { ...e, status } : e)))
  }

  const updateSecurityAlertStatus = (
    alertId: string,
    status: SecurityAlert['status'],
    reason: string
  ) => {
    setSecurityAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, status } : a)))
    recordAudit({
      action: 'security.triage_alert',
      targetResource: 'security_alert',
      targetId: alertId,
      previousValue: '{"status":"Open"}',
      newValue: JSON.stringify({ status }),
      reason,
      result: 'success',
    })
  }

  const updateReportStatus = (reportId: string, status: UserReportItem['status']) => {
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)))
  }

  const toggleFeatureFlag = (key: string, reason: string) => {
    const prevFlag = featureFlags.find((f) => f.key === key)
    setFeatureFlags((prev) =>
      prev.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f))
    )
    recordAudit({
      action: 'system.feature_flag',
      targetResource: 'feature_flag',
      targetId: key,
      previousValue: JSON.stringify({ enabled: prevFlag?.enabled }),
      newValue: JSON.stringify({ enabled: !prevFlag?.enabled }),
      reason,
      result: 'success',
    })
  }

  const toggleMaintenance = (id: string, reason: string) => {
    const prevScope = maintenance.find((m) => m.id === id)
    setMaintenance((prev) =>
      prev.map((m) => (m.id === id ? { ...m, active: !m.active } : m))
    )
    recordAudit({
      action: 'system.maintenance_toggle',
      targetResource: 'maintenance_scope',
      targetId: id,
      previousValue: JSON.stringify({ active: prevScope?.active }),
      newValue: JSON.stringify({ active: !prevScope?.active }),
      reason,
      result: 'success',
    })
  }

  const appendLiveLog = (log: LogRecord) => {
    setLogs((prev) => [log, ...prev.slice(0, 149)])
  }

  return (
    <AdminContext.Provider
      value={{
        environment,
        setEnvironment,
        density,
        toggleDensity,
        sidebarCollapsed,
        toggleSidebar,
        commandPaletteOpen,
        setCommandPaletteOpen,
        activeRole,
        setActiveRole,
        hasPermission,
        unmaskIps,
        setUnmaskIps,
        users,
        sessions,
        ipRecords,
        gameStatuses,
        builds,
        saves,
        logs,
        errors,
        incidents,
        securityAlerts,
        auditLogs,
        reports,
        featureFlags,
        maintenance,
        toggleUserSuspension,
        addUserNote,
        revokeSession,
        revokeAllUserSessions,
        updateIpRestriction,
        updateGameStatus,
        addDemoBuild,
        resolveSaveConflict,
        updateErrorStatus,
        updateSecurityAlertStatus,
        updateReportStatus,
        toggleFeatureFlag,
        toggleMaintenance,
        appendLiveLog,
      }}
    >
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider')
  return ctx
}
