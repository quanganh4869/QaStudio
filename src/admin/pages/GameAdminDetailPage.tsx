import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Pause, Play, RotateCcw, UploadCloud, X } from 'lucide-react'
import { GAMES } from '../../data/games'
import { useAdmin } from '../context/AdminContext'
import type { GamePublicationStatus } from '../types'
import {
  AdminPageHeader,
  ConfirmActionModal,
  DemoBoundaryNotice,
  MetricTile,
  StatusPill,
} from '../components/AdminPrimitives'

const STUDIO_TABS = [
  'Overview',
  'Content',
  'Artwork & Media',
  'Gameplay & Controls',
  'Builds & Upload',
  'Versions & Release',
  'Runtime Settings',
  'Analytics',
  'Player Sessions',
  'Game Saves',
  'Error Logs',
  'Release History',
] as const

type StudioTab = (typeof STUDIO_TABS)[number]

const UPLOAD_PIPELINE_STAGES = [
  '1. Preparing upload (Presigned Multipart URL)',
  '2. Uploading chunks to object storage',
  '3. Upload checksum verification',
  '4. Security & malware scanning',
  '5. Archive extraction',
  '6. Build manifest validation',
  '7. Runtime compatibility check',
  '8. Private preview deployment',
  '9. Ready to publish',
  '10. Published to production CDN',
]

export function GameAdminDetailPage() {
  const { gameId } = useParams<{ gameId: string }>()
  const [searchParams] = useSearchParams()
  const {
    gameStatuses,
    builds,
    saves,
    sessions,
    errors,
    hasPermission,
    updateGameStatus,
    addDemoBuild,
    resolveSaveConflict,
  } = useAdmin()

  const game = GAMES.find((g) => g.id === gameId)
  const initialTab = (searchParams.get('tab') as StudioTab | null) ?? 'Overview'
  const [activeTab, setActiveTab] = useState<StudioTab>(
    STUDIO_TABS.includes(initialTab) ? initialTab : 'Overview'
  )

  const [pendingStatus, setPendingStatus] = useState<GamePublicationStatus | null>(null)
  const [pendingSaveId, setPendingSaveId] = useState<string | null>(null)

  // Demo Large Multipart Upload State (clearly marked as Demo Simulation)
  const [uploadState, setUploadState] = useState<'idle' | 'running' | 'paused' | 'done'>('idle')
  const [pipelineStage, setPipelineStage] = useState(0)
  const [selectedFileName, setSelectedFileName] = useState('velvet-circuit-v1.4.3-webgl.zip (1.84 GB Demo)')

  if (!game) {
    return (
      <div className="p-8 text-center text-xs text-zinc-400">
        Game not found.{' '}
        <Link to="/admin/games" className="text-blue-400 underline">
          Return to Game Library
        </Link>
      </div>
    )
  }

  const currentStatus = gameStatuses[game.id] ?? 'Draft'
  const gameBuilds = builds.filter((b) => b.gameId === game.id)
  const gameSaves = saves.filter((s) => s.gameId === game.id)
  const gameSessions = sessions.filter((s) => s.gameId === game.id)
  const gameErrors = errors.filter((e) => e.gameId === game.id)

  const startDemoUpload = () => {
    setUploadState('running')
    setPipelineStage(1)
    let step = 1
    const timer = window.setInterval(() => {
      step += 1
      setPipelineStage(step)
      if (step >= 9) {
        window.clearInterval(timer)
        setUploadState('done')
        addDemoBuild(
          {
            buildId: `bld_${Date.now().toString().slice(-5)}`,
            gameId: game.id,
            version: 'v1.4.3-demo',
            sizeMb: 1840,
            fileCount: 412,
            uploadedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            uploadedBy: 'adm_current',
            entryPoint: 'index.html',
            validationStatus: 'passed',
            securityScan: 'clean',
            compatibility: 'verified',
            deploymentStatus: 'private_preview',
            saveSchemaVersion: 'schema_v2',
            changelog: 'Demo multipart upload pipeline verification build.',
          },
          'Demo multipart build upload completed'
        )
      }
    }, 350)
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={`Studio: ${game.title}`}
        subtitle={`${game.id} · ${game.version} · ${game.studio} · Current lifecycle: ${currentStatus}`}
        breadcrumbs={[
          { label: 'Control Center', to: '/admin' },
          { label: 'Game Library', to: '/admin/games' },
          { label: game.title },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <StatusPill
              label={currentStatus}
              tone={currentStatus === 'Published' ? 'ok' : currentStatus === 'Testing' ? 'warn' : 'inactive'}
            />
            <select
              aria-label="Change publication status"
              disabled={!hasPermission('games.publish')}
              value={currentStatus}
              onChange={(e) => setPendingStatus(e.target.value as GamePublicationStatus)}
              className="h-8 px-2.5 text-xs bg-[#171A21] border border-white/[0.12] rounded text-zinc-200 cursor-pointer disabled:opacity-40"
            >
              {(['Draft', 'Processing', 'Testing', 'Ready', 'Published', 'Unlisted', 'Maintenance', 'Archived'] as const).map(
                (st) => (
                  <option key={st} value={st}>
                    Set: {st}
                  </option>
                )
              )}
            </select>
          </div>
        }
      />

      {/* 12-Tab Studio Navigation */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-white/[0.08]">
        {STUDIO_TABS.map((tab) => (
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
      <div className="p-4 rounded-md bg-[#111317] border border-white/[0.08] text-xs space-y-4">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MetricTile label="Lifecycle Status" value={currentStatus} tone={currentStatus === 'Published' ? 'ok' : 'warn'} source="registry" />
            <MetricTile label="Active Builds" value={gameBuilds.length} source="object-storage" />
            <MetricTile label="Active Sessions" value={gameSessions.length} tone="info" source="runtime-gw" />
            <MetricTile label="Open Errors" value={gameErrors.length} tone={gameErrors.length > 0 ? 'warn' : 'ok'} source="error-tracker" />
          </div>
        )}

        {activeTab === 'Content' && (
          <div className="space-y-3 max-w-3xl">
            <div className="text-zinc-400">Structured content fields powering the Game Detail Microsite:</div>
            <div className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
              <div className="text-[11px] font-mono text-zinc-500">Short Description</div>
              <p className="text-zinc-200 mt-1">{game.shortDescription}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
                <div className="text-[11px] font-mono text-zinc-500">Role</div>
                <p className="text-zinc-300 mt-1">{game.about.role}</p>
              </div>
              <div className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
                <div className="text-[11px] font-mono text-zinc-500">Core Loop</div>
                <p className="text-zinc-300 mt-1">{game.gameplayOverview.loop}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Artwork & Media' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-2.5 rounded bg-[#0B0C0E] border border-white/[0.08]">
              <img src={game.heroArt} alt={game.title} className="aspect-[16/9] w-full object-cover rounded mb-2" />
              <div className="font-mono text-[11px] text-zinc-400">Hero / Cover · {game.heroArt}</div>
            </div>
            {game.screenshots.map((s) => (
              <div key={s.id} className="p-2.5 rounded bg-[#0B0C0E] border border-white/[0.08]">
                <img src={s.src} alt={s.caption} className="aspect-[16/9] w-full object-cover rounded mb-2" />
                <div className="font-mono text-[11px] text-zinc-400">{s.kind} · {s.caption}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Gameplay & Controls' && (
          <div className="space-y-2 font-mono text-[11px]">
            <div className="text-zinc-400 font-sans">Inputs: {game.inputMethods.join(', ')} · HUD Theme: {game.theme.hudStyle}</div>
            {game.controls.map((c, idx) => (
              <div key={idx} className="p-2.5 rounded bg-[#0B0C0E] border border-white/[0.06] flex justify-between">
                <span className="text-zinc-300">[{c.group}] {c.action}</span>
                <span className="text-blue-400">{c.keys.join(' + ')}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Builds & Upload' && (
          <div className="space-y-4">
            <DemoBoundaryNotice text="Demo Upload Simulator: UI prepared for Direct Presigned Multipart & Resumable Uploads (MB to tens of GB) to Object Storage. Builds are never committed to frontend source code." />

            <div className="p-5 rounded-md border border-dashed border-white/[0.18] bg-[#0B0C0E] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <UploadCloud className="w-6 h-6 text-blue-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-zinc-100">
                    Drag & drop game build archive (.zip / .tar.zst)
                  </div>
                  <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                    Selected: {selectedFileName} · Multipart 16MB chunks
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="h-8 px-3 rounded border border-white/[0.12] bg-[#171A21] text-zinc-200 inline-flex items-center cursor-pointer">
                  <span>Browse</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) setSelectedFileName(`${f.name} (${(f.size / 1024 / 1024).toFixed(2)} MB)`)
                    }}
                  />
                </label>
                {uploadState === 'idle' || uploadState === 'done' ? (
                  <button
                    type="button"
                    onClick={startDemoUpload}
                    className="h-8 px-3.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3 h-3" />
                    <span>Run Demo Pipeline</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setUploadState((s) => (s === 'running' ? 'paused' : 'running'))}
                      className="h-8 px-2.5 rounded border border-white/[0.12] text-zinc-300 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadState('idle')
                        setPipelineStage(0)
                      }}
                      className="h-8 px-2.5 rounded border border-rose-500/30 text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 10-Stage Build Processing Pipeline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {UPLOAD_PIPELINE_STAGES.map((stage, idx) => {
                const done = pipelineStage > idx
                const active = pipelineStage === idx + 1 && uploadState === 'running'
                return (
                  <div
                    key={stage}
                    className={`p-2.5 rounded border font-mono text-[10px] flex items-center gap-1.5 ${
                      done
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : active
                          ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                          : 'bg-[#0B0C0E] border-white/[0.06] text-zinc-500'
                    }`}
                  >
                    <CheckCircle2 className={`w-3 h-3 shrink-0 ${done ? 'text-emerald-400' : 'text-zinc-600'}`} />
                    <span className="truncate">{stage}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {(activeTab === 'Versions & Release' || activeTab === 'Release History') && (
          <div className="space-y-2.5">
            <DemoBoundaryNotice text="Production builds are immutable and never overwritten in-place. Rollback checks save schema compatibility before switching pointers." />
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-[11px]">
                <thead className="text-zinc-500 border-b border-white/[0.08]">
                  <tr>
                    <th className="py-2 pr-3">Build ID</th>
                    <th className="py-2 pr-3">Version</th>
                    <th className="py-2 pr-3">Size / Files</th>
                    <th className="py-2 pr-3">Save Schema</th>
                    <th className="py-2 pr-3">Security / Validation</th>
                    <th className="py-2">Deployment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {gameBuilds.map((b) => (
                    <tr key={b.buildId}>
                      <td className="py-2 pr-3 text-zinc-200">{b.buildId}</td>
                      <td className="py-2 pr-3 text-blue-400">{b.version}</td>
                      <td className="py-2 pr-3 text-zinc-400">{b.sizeMb} MB · {b.fileCount} files</td>
                      <td className="py-2 pr-3 text-zinc-300">{b.saveSchemaVersion}</td>
                      <td className="py-2 pr-3">
                        <StatusPill label={`${b.securityScan} / ${b.validationStatus}`} tone={b.validationStatus === 'passed' ? 'ok' : 'warn'} />
                      </td>
                      <td className="py-2">
                        <StatusPill label={b.deploymentStatus} tone={b.deploymentStatus === 'production' ? 'ok' : 'info'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'Runtime Settings' && (
          <dl className="divide-y divide-white/[0.06] max-w-xl font-mono text-[11px]">
            {[
              ['Browser Requirement', game.browserReq],
              ['Sandbox Isolation', 'iframe sandbox + strict CSP + cross-origin isolated'],
              ['Pointer Lock Policy', 'User gesture required'],
              ['HUD Theme Adapter', game.theme.hudStyle],
            ].map(([k, v]) => (
              <div key={k} className="py-2 flex justify-between gap-4">
                <dt className="text-zinc-500">{k}</dt>
                <dd className="text-zinc-200 text-right">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {activeTab === 'Analytics' && (
          <div className="space-y-4">
            <DemoBoundaryNotice text="Telemetry Boundary: Impressions, detail views, and preview events are website-recorded. In-game completion rate is omitted unless game SDK telemetry is integrated." />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <MetricTile label="Impressions (7d)" value="12,480" source="web-analytics" />
              <MetricTile label="Hover Previews" value="4,190" sub="33.5% hover rate" source="web-analytics" />
              <MetricTile label="Play Clicks" value="1,820" sub="43.4% from preview" source="web-analytics" />
              <MetricTile label="Launch Success" value="99.6%" tone="ok" sub="Avg load 0.88s" source="runtime-gw" />
            </div>
            <div className="p-3.5 rounded bg-[#0B0C0E] border border-white/[0.06] space-y-2">
              <div className="text-zinc-300 font-medium">Discovery → Play Conversion Funnel (Demo)</div>
              {[
                { step: '1. Card Impression', count: 12480, pct: 100 },
                { step: '2. Hover Preview Started', count: 4190, pct: 34 },
                { step: '3. Play Button Clicked', count: 1820, pct: 15 },
                { step: '4. Auth Completed & Launched', count: 1640, pct: 13 },
              ].map((row) => (
                <div key={row.step} className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] text-zinc-400">
                    <span>{row.step}</span>
                    <span>{row.count.toLocaleString()} ({row.pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-[#171A21] rounded overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'Player Sessions' && (
          <div className="space-y-2 font-mono text-[11px]">
            {gameSessions.length === 0 ? (
              <p className="text-zinc-500">No active sessions for this game in demo dataset.</p>
            ) : (
              gameSessions.map((s) => (
                <div key={s.id} className="p-2.5 rounded bg-[#0B0C0E] border border-white/[0.06] flex justify-between">
                  <span>{s.id} · {s.userId} · {s.browser}</span>
                  <StatusPill label={s.status} tone={s.status === 'active' ? 'ok' : 'warn'} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'Game Saves' && (
          <div className="space-y-2 font-mono text-[11px]">
            {gameSaves.length === 0 ? (
              <p className="text-zinc-500">No cloud save records for this game.</p>
            ) : (
              gameSaves.map((sv) => (
                <div key={sv.saveId} className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-zinc-200">{sv.saveId}</span> · {sv.userId} · {sv.slot} ({sv.schemaVersion}, {sv.sizeKb} KB)
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill label={sv.syncStatus} tone={sv.syncStatus === 'synced' ? 'ok' : 'warn'} />
                    {sv.syncStatus === 'conflict' && (
                      <button
                        type="button"
                        onClick={() => setPendingSaveId(sv.saveId)}
                        className="px-2 py-1 rounded bg-blue-600 text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Resolve Conflict</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'Error Logs' && (
          <div className="space-y-2">
            {gameErrors.length === 0 ? (
              <p className="text-zinc-500">No tracked errors for this title.</p>
            ) : (
              gameErrors.map((err) => (
                <div key={err.id} className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06]">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-rose-400">{err.type} ({err.occurrences}x)</span>
                    <StatusPill label={err.status} tone="warn" />
                  </div>
                  <p className="text-zinc-300 mt-1">{err.message}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <ConfirmActionModal
        isOpen={pendingStatus !== null}
        onClose={() => setPendingStatus(null)}
        title={`Change ${game.title} lifecycle status to ${pendingStatus}?`}
        description="Status changes are logged to the Administrative Audit Log."
        confirmLabel="Update Status"
        danger={pendingStatus === 'Archived' || pendingStatus === 'Maintenance'}
        onConfirm={(reason) => {
          if (pendingStatus) updateGameStatus(game.id, pendingStatus, reason)
        }}
      />

      <ConfirmActionModal
        isOpen={pendingSaveId !== null}
        onClose={() => setPendingSaveId(null)}
        title={`Resolve cloud save conflict ${pendingSaveId}?`}
        description="Restores the verified primary snapshot and writes an audit record."
        confirmLabel="Resolve & Sync"
        danger={false}
        onConfirm={(reason) => {
          if (pendingSaveId) resolveSaveConflict(pendingSaveId, reason)
        }}
      />
    </div>
  )
}
