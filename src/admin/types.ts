import type { CharacterConfig } from '../types'

export type AdminEnvironment = 'demo-sandbox' | 'staging-preview' | 'prod-readonly'
export type TableDensity = 'compact' | 'comfortable'
export type SeverityLevel = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL'

export type AdminRoleName =
  | 'Platform Owner'
  | 'Super Admin'
  | 'System Administrator'
  | 'Security Administrator'
  | 'Game Developer'
  | 'Content Manager'
  | 'Moderator'
  | 'Support Agent'
  | 'Analyst'
  | 'Read-only Auditor'

export type PermissionKey =
  | 'users.read'
  | 'users.suspend'
  | 'sessions.revoke'
  | 'ips.reveal'
  | 'ips.manage'
  | 'logs.read'
  | 'logs.export'
  | 'games.create'
  | 'games.publish'
  | 'games.rollback'
  | 'storage.read'
  | 'storage.delete'
  | 'security.manage'
  | 'backups.restore'
  | 'system.configure'

export interface AdminUser {
  id: string
  displayName: string
  email: string
  status: 'active' | 'suspended' | 'pending_deletion'
  provider: 'Google' | 'Demo'
  role: 'Player' | 'Beta Tester' | 'Creator' | 'Moderator'
  riskStatus: 'low' | 'elevated' | 'review'
  registeredAt: string
  lastLogin: string
  lastActivity: string
  activeSessionCount: number
  totalGameSessions: number
  characterId: string
  character: CharacterConfig
  notes: { id: string; author: string; date: string; text: string }[]
  moderationHistory: { id: string; date: string; action: string; reason: string; actor: string }[]
}

export interface AdminSession {
  id: string
  userId: string
  type: 'auth_web' | 'game_runtime'
  createdAt: string
  lastActivity: string
  expiresAt: string
  browser: string
  os: string
  deviceCategory: 'Desktop' | 'Tablet' | 'Mobile'
  ipMasked: string
  ipFull: string
  approxLocation: string
  status: 'active' | 'expired' | 'revoked' | 'anomalous'
  gameId?: string
  gameVersion?: string
}

export interface IpRecord {
  id: string
  ipMasked: string
  ipFull: string
  version: 'IPv4' | 'IPv6'
  firstSeen: string
  lastSeen: string
  associatedUserIds: string[]
  requestCount: number
  loginAttempts: number
  failedAuthCount: number
  approxRegion: string
  asn: string
  securityEvents: number
  rateLimitEvents: number
  restriction: 'none' | 'allowlisted' | 'rate_limited' | 'temp_blocked' | 'perm_blocked'
  ruleReason?: string
  ruleExpiresAt?: string
}

export type GamePublicationStatus =
  | 'Draft'
  | 'Processing'
  | 'Testing'
  | 'Ready'
  | 'Published'
  | 'Unlisted'
  | 'Maintenance'
  | 'Archived'
  | 'Failed'

export interface GameBuild {
  buildId: string
  gameId: string
  version: string
  sizeMb: number
  fileCount: number
  uploadedAt: string
  uploadedBy: string
  entryPoint: string
  validationStatus: 'passed' | 'warning' | 'failed'
  securityScan: 'clean' | 'scanning' | 'flagged'
  compatibility: 'verified' | 'partial'
  deploymentStatus: 'production' | 'staging' | 'private_preview' | 'archived'
  saveSchemaVersion: string
  changelog: string
  publishedAt?: string
}

export interface GameSaveRecord {
  saveId: string
  userId: string
  gameId: string
  gameVersion: string
  schemaVersion: string
  slot: string
  sizeKb: number
  createdAt: string
  updatedAt: string
  syncStatus: 'synced' | 'conflict' | 'pending'
  integrity: 'verified' | 'checksum_mismatch'
}

export type LogCategory =
  | 'Application'
  | 'Authentication'
  | 'User Activity'
  | 'Game Runtime'
  | 'Gameplay Event'
  | 'API Access'
  | 'API Error'
  | 'Database'
  | 'Storage'
  | 'CDN'
  | 'Network'
  | 'Upload'
  | 'Build Processing'
  | 'Background Worker'
  | 'Security'
  | 'Audit'
  | 'Deployment'
  | 'System'

export interface LogRecord {
  id: string
  timestamp: string
  severity: SeverityLevel
  category: LogCategory
  service: string
  environment: AdminEnvironment
  eventName: string
  message: string
  userId?: string
  sessionId?: string
  gameId?: string
  gameVersion?: string
  requestId: string
  traceId: string
  method?: string
  route?: string
  statusCode?: number
  durationMs?: number
  ipMasked?: string
  redactedFields?: string[]
  metadata: Record<string, string | number | boolean>
}

export interface UxEventRecord {
  eventId: string
  timestamp: string
  eventName: string
  route: string
  componentId: string
  userId?: string
  sessionId: string
  gameId?: string
  durationMs?: number
  outcome: 'ok' | 'aborted' | 'error'
}

export interface TrackedError {
  id: string
  fingerprint: string
  type: string
  message: string
  stackTrace: string
  service: string
  route: string
  gameId?: string
  version: string
  firstSeen: string
  lastSeen: string
  occurrences: number
  affectedUsers: number
  browser: string
  os: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'New' | 'Investigating' | 'Identified' | 'Monitoring' | 'Resolved' | 'Ignored'
  assignee: string
}

export interface IncidentRecord {
  id: string
  title: string
  severity: 'SEV-1' | 'SEV-2' | 'SEV-3'
  status: 'Investigating' | 'Identified' | 'Monitoring' | 'Resolved'
  affectedServices: string[]
  detectedAt: string
  resolvedAt?: string
  timeline: { time: string; note: string }[]
}

export interface ApiEndpointMetric {
  id: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  endpoint: string
  requests: number
  successRate: number
  errorRate: number
  avgMs: number
  p50Ms: number
  p95Ms: number
  p99Ms: number
  rateLimited: number
  timeouts: number
}

export interface TraceSpan {
  spanId: string
  service: string
  operation: string
  startMs: number
  durationMs: number
  status: 'ok' | 'warn' | 'error'
}

export interface SecurityAlert {
  id: string
  timestamp: string
  category: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  confidence: 'low' | 'medium' | 'high'
  entityType: 'user' | 'ip' | 'session' | 'upload'
  entityId: string
  source: string
  status: 'Open' | 'Investigating' | 'Mitigated' | 'Dismissed'
  summary: string
}

export interface AuditLogEntry {
  auditId: string
  actorId: string
  actorRole: AdminRoleName
  action: string
  targetResource: string
  targetId: string
  previousValue: string
  newValue: string
  reason: string
  timestamp: string
  requestId: string
  result: 'success' | 'denied'
}

export interface UserReportItem {
  id: string
  category:
    | 'Game bug'
    | 'UI/UX issue'
    | 'Performance issue'
    | 'Account issue'
    | 'Inappropriate content'
    | 'Security concern'
    | 'General feedback'
  reporterId: string
  gameId?: string
  description: string
  priority: 'low' | 'medium' | 'high'
  status: 'Open' | 'Triaged' | 'In Progress' | 'Resolved'
  assignee: string
  createdAt: string
  linkedErrorId?: string
}

export interface FeatureFlagItem {
  key: string
  label: string
  description: string
  enabled: boolean
  rolloutPct: number
  scope: string
}

export interface MaintenanceScope {
  id: string
  target: string
  active: boolean
  window: string
  message: string
}
